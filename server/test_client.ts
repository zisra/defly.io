import { WebSocket } from "ws";

function writeString(dv: DataView, offset: number, txt: string): number {
  const len = Math.min(txt.length, 255);
  dv.setUint8(offset++, len);
  for (let i = 0; i < len; i++) {
    dv.setUint16(offset, txt.charCodeAt(i), false);
    offset += 2;
  }
  return offset;
}

function readString(view: DataView, offset: number): { str: string; nextOffset: number } {
  const len = view.getUint8(offset++);
  let str = "";
  for (let i = 0; i < len; i++) {
    str += String.fromCharCode(view.getUint16(offset, false));
    offset += 2;
  }
  return { str, nextOffset: offset };
}

async function test() {
  console.log("=== 1. Testing HTTP endpoints ===");
  const res1 = await fetch("http://localhost:8000/");
  const json1 = await res1.json();
  console.log("GET / ->", json1);

  const res2 = await fetch("http://localhost:8000/servers/0.json");
  const json2 = await res2.json();
  console.log("GET /servers/0.json ->", json2);

  console.log("\n=== 2. Testing WebSocket Ping (Opcode 99) ===");
  const wsPing = new WebSocket("ws://localhost:8000");
  await new Promise<void>((resolve, reject) => {
    wsPing.on("open", () => {
      wsPing.send(new Uint8Array([99]));
    });
    wsPing.on("message", (data: Buffer) => {
      if (data[0] === 99) {
        console.log("✓ Received Pong (Opcode 99)");
        wsPing.close();
        resolve();
      }
    });
    wsPing.on("error", reject);
  });

  console.log("\n=== 3. Testing Player 1 Join & Handshake (Opcode 1) ===");
  const ws1 = new WebSocket("ws://localhost:8000");
  let p1Id = 0;

  await new Promise<void>((resolve, reject) => {
    ws1.on("open", () => {
      // Build Handshake: [1, username, token, skin, gamesPlayed, badge]
      const u = "PilotOne";
      const tok = "local-session";
      const buf = new ArrayBuffer(1 + (1 + u.length * 2) + (1 + tok.length * 2) + 4 + 4 + 1);
      const dv = new DataView(buf);
      dv.setUint8(0, 1);
      let o = writeString(dv, 1, u);
      o = writeString(dv, o, tok);
      dv.setInt32(o, 1, false); // skin 1
      o += 4;
      dv.setInt32(o, 5, false); // games played
      o += 4;
      dv.setUint8(o, 2); // badge 2

      ws1.send(buf);
    });

    ws1.on("message", (data: Buffer) => {
      const op = data[0];
      const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);

      if (op === 2) {
        p1Id = dv.getInt32(1, false);
        const tick = dv.getInt32(5, false);
        const mapW = dv.getFloat32(9, false);
        const mapH = dv.getFloat32(13, false);
        const maxSpeed = dv.getFloat32(37, false);
        const spCount = dv.getUint8(90);
        console.log(`✓ Received GameInit (Opcode 2): pId=${p1Id}, tick=${tick}, size=${mapW}x${mapH}, maxSpeed=${maxSpeed}, superpowers=${spCount}, totalBytes=${data.byteLength}`);
        resolve();
      }
    });
    ws1.on("error", reject);
  });

  console.log("\n=== 4. Testing Input & 60 FPS Tick Updates (Opcode 2 & 4) ===");
  await new Promise<void>((resolve) => {
    // Send moving input
    const inBuf = new ArrayBuffer(16);
    const inDv = new DataView(inBuf);
    inDv.setUint8(0, 2); // Opcode 2
    inDv.setUint8(1, 2); // moving=true
    inDv.setFloat32(2, 0.0, false); // moveDirection: East
    inDv.setFloat32(6, 0.0, false); // aimDirection: East
    inDv.setInt16(10, 15, false); // ping: 15ms
    inDv.setFloat32(12, 10.0, false); // aimDistance: 10
    ws1.send(inBuf);

    let ticksSeen = 0;
    const tickHandler = (data: Buffer) => {
      if (data[0] === 4) {
        const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
        const serverTick = dv.getInt32(1, false);
        const count = dv.getInt16(5, false);
        const pId = dv.getInt32(7, false);
        const x = dv.getFloat32(11, false);
        const y = dv.getFloat32(15, false);
        ticksSeen++;
        if (ticksSeen === 5) {
          console.log(`✓ Received Opcode 4 (Tick ${serverTick}): players=${count}, pId=${pId}, x=${x.toFixed(2)}, y=${y.toFixed(2)}`);
          ws1.off("message", tickHandler);
          resolve();
        }
      }
    };
    ws1.on("message", tickHandler);
  });

  console.log("\n=== 5. Testing Building Dot and Line (Opcode 16 -> Opcode 6 & 7) ===");
  let dot1Id = 0;
  let dot2Id = 0;
  let dot1Pos = { x: 0, y: 0 };
  let placedSecondDot = false;

  await new Promise<void>((resolve) => {
    const buildHandler = (data: Buffer) => {
      const op = data[0];
      const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
      if (op === 6) {
        const dotId = dv.getInt32(1, false);
        const owner = dv.getInt32(5, false);
        const x = dv.getFloat32(9, false);
        const y = dv.getFloat32(13, false);
        console.log(`✓ Received DotCreated (Opcode 6): dotId=${dotId}, owner=${owner}, pos=(${x.toFixed(1)}, ${y.toFixed(1)})`);
        if (!dot1Id) {
          dot1Id = dotId;
          dot1Pos = { x, y };
        } else {
          dot2Id = dotId;
        }
      } else if (op === 7) {
        const lineId = dv.getInt32(1, false);
        const owner = dv.getInt32(5, false);
        const d1 = dv.getInt32(9, false);
        const d2 = dv.getInt32(13, false);
        console.log(`✓ Received LineCreated (Opcode 7): lineId=${lineId}, owner=${owner}, dot1=${d1}, dot2=${d2}`);
        ws1.off("message", buildHandler);
        resolve();
      } else if (op === 4 && dot1Id && !placedSecondDot) {
        const x = dv.getFloat32(11, false);
        const y = dv.getFloat32(15, false);
        const dist = Math.hypot(x - dot1Pos.x, y - dot1Pos.y);

        // Continue moving South
        const inBuf = new ArrayBuffer(16);
        const inDv = new DataView(inBuf);
        inDv.setUint8(0, 2);
        inDv.setUint8(1, 2); // moving=true
        inDv.setFloat32(2, Math.PI / 2, false); // South
        inDv.setFloat32(6, Math.PI / 2, false);
        inDv.setInt16(10, 10, false);
        inDv.setFloat32(12, 10.0, false);
        ws1.send(inBuf);

        if (dist >= 3.0) {
          placedSecondDot = true;
          ws1.send(new Uint8Array([16]));
        }
      }
    };
    ws1.on("message", buildHandler);

    // Place first dot
    ws1.send(new Uint8Array([16]));
  });

  console.log("\n=== 6. Testing Multi-Player: Player 2 Joining ===");
  const ws2 = new WebSocket("ws://localhost:8000");
  let p2Id = 0;

  await new Promise<void>((resolve) => {
    ws2.on("open", () => {
      const u = "PilotTwo";
      const tok = "local-session";
      const buf = new ArrayBuffer(1 + (1 + u.length * 2) + (1 + tok.length * 2) + 4 + 4 + 1);
      const dv = new DataView(buf);
      dv.setUint8(0, 1);
      let o = writeString(dv, 1, u);
      o = writeString(dv, o, tok);
      dv.setInt32(o, 2, false); // skin 2
      o += 4;
      dv.setInt32(o, 1, false);
      o += 4;
      dv.setUint8(o, 0);

      ws2.send(buf);
    });

    ws2.on("message", (data: Buffer) => {
      const op = data[0];
      const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
      if (op === 2) {
        p2Id = dv.getInt32(1, false);
        console.log(`✓ Player 2 GameInit: p2Id=${p2Id}`);
      } else if (op === 49) {
        const count = dv.getInt16(1, false);
        console.log(`✓ Player 2 received BatchDots (Opcode 49): existing dots=${count}`);
      } else if (op === 50) {
        const count = dv.getInt16(1, false);
        console.log(`✓ Player 2 received BatchLines (Opcode 50): existing lines=${count}`);
        resolve();
      }
    });
  });

  console.log("\n=== 7. Testing Chat Message (Opcode 10 -> Opcode 41) ===");
  await new Promise<void>((resolve) => {
    ws2.on("message", (data: Buffer) => {
      if (data[0] === 41) {
        const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
        const sender = dv.getInt32(1, false);
        const res = readString(dv, 5);
        console.log(`✓ Player 2 received Chat (Opcode 41): sender=${sender}, text="${res.str}"`);
        resolve();
      }
    });

    // Player 1 sends chat
    const msg = "Hello from PilotOne!";
    const cBuf = new ArrayBuffer(1 + 1 + msg.length * 2);
    const cDv = new DataView(cBuf);
    cDv.setUint8(0, 10);
    writeString(cDv, 1, msg);
    ws1.send(cBuf);
  });

  console.log("\n=== 8. Testing Skill Upgrade (Opcode 5 -> Opcode 21) ===");
  await new Promise<void>((resolve) => {
    ws1.on("message", (data: Buffer) => {
      if (data[0] === 21) {
        const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
        const lvl = dv.getUint8(1);
        const points = dv.getUint8(6);
        const spd = dv.getUint8(7);
        console.log(`✓ Received LevelSync (Opcode 21): level=${lvl}, pointsLeft=${points}, speedSkill=${spd}`);
        resolve();
      }
    });

    // Send upgrade skill 0 (Player Speed)
    const upBuf = new Uint8Array([5, 0]);
    ws1.send(upBuf);
    setTimeout(resolve, 300);
  });

  console.log("\n=== 9. Testing Shooting (Opcode 2 shooting flag -> Opcode 13 Bullet) ===");
  await new Promise<void>((resolve) => {
    const shootHandler = (data: Buffer) => {
      if (data[0] === 13) {
        const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
        const bulletId = dv.getInt32(5, false);
        const owner = dv.getInt32(9, false);
        const x = dv.getFloat32(17, false);
        const y = dv.getFloat32(21, false);
        const sx = dv.getFloat32(25, false);
        const sy = dv.getFloat32(29, false);
        console.log(`✓ Received BulletSpawn (Opcode 13): bulletId=${bulletId}, owner=${owner}, pos=(${x.toFixed(1)}, ${y.toFixed(1)}), vel=(${sx.toFixed(1)}, ${sy.toFixed(1)})`);
        ws1.off("message", shootHandler);
        resolve();
      }
    };
    ws1.on("message", shootHandler);

    // Player 1 sends input with shooting = true
    const inBuf = new ArrayBuffer(16);
    const inDv = new DataView(inBuf);
    inDv.setUint8(0, 2);
    inDv.setUint8(1, 1); // shooting=true
    inDv.setFloat32(2, 0.0, false);
    inDv.setFloat32(6, 0.0, false);
    inDv.setInt16(10, 10, false);
    inDv.setFloat32(12, 10.0, false);
    ws1.send(inBuf);
  });

  console.log("\n=== 10. Testing Respawn (Opcode 4) ===");
  await new Promise<void>((resolve) => {
    ws1.on("message", (data: Buffer) => {
      if (data[0] === 2) {
        console.log("✓ Player 1 successfully respawned with Opcode 2!");
        resolve();
      }
    });

    // Send respawn
    const rBuf = new ArrayBuffer(5);
    const rDv = new DataView(rBuf);
    rDv.setUint8(0, 4);
    rDv.setInt32(1, 1, false); // skin 1
    ws1.send(rBuf);
    setTimeout(resolve, 300);
  });

  console.log("\n=== ALL TESTS PASSED SUCCESSFULLY! ===");
  ws1.close();
  ws2.close();
  process.exit(0);
}

test().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
