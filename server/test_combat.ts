import WebSocket from "ws";

function writeString(dv: DataView, offset: number, str: string): number {
  dv.setUint8(offset++, str.length);
  for (let i = 0; i < str.length; i++) {
    dv.setUint16(offset, str.charCodeAt(i), false);
    offset += 2;
  }
  return offset;
}

function sendLogin(ws: WebSocket, username: string) {
  const tok = "test-session";
  const buf = new ArrayBuffer(1 + (1 + username.length * 2) + (1 + tok.length * 2) + 4 + 4 + 1);
  const dv = new DataView(buf);
  dv.setUint8(0, 1); // Handshake
  let o = writeString(dv, 1, username);
  o = writeString(dv, o, tok);
  dv.setInt32(o, 1, false); // Skin 1
  o += 4;
  dv.setInt32(o, 0, false);
  o += 4;
  dv.setUint8(o, 0);
  ws.send(buf);
}

async function testCombat() {
  console.log("=== Testing Combat, Tower Damage, Player Kill, & Respawn ===");

  const shooter = new WebSocket("ws://localhost:8000");
  const target = new WebSocket("ws://localhost:8000");

  let shooterId = 0;
  let targetId = 0;
  let shooterPos = { x: 0, y: 0 };
  let targetPos = { x: 0, y: 0 };

  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Combat test timed out")), 10000);

    let shooterReady = false;
    let targetReady = false;
    let targetDead = false;
    let targetRespawned = false;

    // Connect Shooter
    shooter.on("open", () => sendLogin(shooter, "ShooterBot"));
    shooter.on("message", (data: Buffer) => {
      const op = data[0];
      const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);

      if (op === 2 && !shooterReady) {
        shooterId = dv.getInt32(1, false);
        shooterPos = { x: dv.getFloat32(65, false), y: dv.getFloat32(69, false) };
        console.log(`✓ Shooter joined: id=${shooterId} at (${shooterPos.x.toFixed(1)}, ${shooterPos.y.toFixed(1)})`);
        shooterReady = true;
        if (targetReady) startCombatPhase();
      }
    });

    // Connect Target
    target.on("open", () => sendLogin(target, "TargetBot"));
    target.on("message", (data: Buffer) => {
      const op = data[0];
      const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);

      if (op === 2 && !targetReady) {
        targetId = dv.getInt32(1, false);
        targetPos = { x: dv.getFloat32(65, false), y: dv.getFloat32(69, false) };
        console.log(`✓ Target joined: id=${targetId} at (${targetPos.x.toFixed(1)}, ${targetPos.y.toFixed(1)})`);
        targetReady = true;
        if (shooterReady) startCombatPhase();
      } else if (op === 10) {
        // Player Death
        const victimId = dv.getInt32(1, false);
        const cause = dv.getUint8(5);
        const killerId = dv.getInt32(6, false);
        console.log(`★ Target received Death (Opcode 10): victim=${victimId}, killer=${killerId}, cause=${cause}`);
        targetDead = true;

        // Immediately request respawn
        const rBuf = new ArrayBuffer(5);
        const rDv = new DataView(rBuf);
        rDv.setUint8(0, 4); // Respawn
        rDv.setInt32(1, 1, false); // Skin 1
        target.send(rBuf);
      } else if (op === 2 && targetDead && !targetRespawned) {
        targetRespawned = true;
        console.log(`★ Target successfully respawned (Opcode 2)!`);
        clearTimeout(timeout);
        resolve();
      }
    });

    function startCombatPhase() {
      console.log("\n--- Starting Combat Phase ---");
      // Have Shooter fly towards Target and continuously fire
      const shootInterval = setInterval(() => {
        if (targetDead) {
          clearInterval(shootInterval);
          return;
        }

        // Aim angle from shooter to target
        const angle = Math.atan2(targetPos.y - shooterPos.y, targetPos.x - shooterPos.x);

        // Move towards target and shoot
        const buf = new ArrayBuffer(16);
        const dv = new DataView(buf);
        dv.setUint8(0, 2);
        dv.setUint8(1, 3); // moving=true, shooting=true
        dv.setFloat32(2, angle, false); // moveDirection
        dv.setFloat32(6, angle, false); // aimDirection
        dv.setInt16(10, 10, false);
        dv.setFloat32(12, 10.0, false);
        shooter.send(buf);
      }, 50);

      // Listen to Opcode 4 to update current positions
      shooter.on("message", (data: Buffer) => {
        if (data[0] === 4) {
          const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
          const count = dv.getInt16(5, false);
          for (let i = 0; i < count; i++) {
            const offset = 7 + i * 25;
            const pId = dv.getInt32(offset, false);
            const x = dv.getFloat32(offset + 4, false);
            const y = dv.getFloat32(offset + 8, false);
            if (pId === shooterId) shooterPos = { x, y };
            if (pId === targetId) targetPos = { x, y };
          }
        }
      });
    }
  });

  shooter.close();
  target.close();
  console.log("=== Combat and Respawn test passed! ===");
}

testCombat().catch((err) => {
  console.error("Combat test failed:", err);
  process.exit(1);
});
