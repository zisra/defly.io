import WebSocket from "ws";

function writeString(dv: DataView, offset: number, str: string): number {
  dv.setUint8(offset++, str.length);
  for (let i = 0; i < str.length; i++) {
    dv.setUint16(offset, str.charCodeAt(i), false);
    offset += 2;
  }
  return offset;
}

async function testTerritory() {
  console.log("=== Testing 3-Tower Territory Cycle Capture (Opcode 8 & 31) ===");
  const ws = new WebSocket("ws://localhost:8000");

  let pId = 0;
  let dotsBuilt: number[] = [];
  let dotsPos: { x: number; y: number }[] = [];
  let linesBuilt: number[] = [];
  let zoneCaptured = false;
  let minimapReceived = false;

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Timeout waiting for territory capture"));
    }, 8000);

    ws.on("open", () => {
      const u = "TerritoryBuilder";
      const tok = "tok-1";
      const buf = new ArrayBuffer(1 + (1 + u.length * 2) + (1 + tok.length * 2) + 4 + 4 + 1);
      const dv = new DataView(buf);
      dv.setUint8(0, 1);
      let o = writeString(dv, 1, u);
      o = writeString(dv, o, tok);
      dv.setInt32(o, 1, false);
      o += 4;
      dv.setInt32(o, 0, false);
      o += 4;
      dv.setUint8(o, 0);
      ws.send(buf);
    });

    let currentStep = 0;
    let stepOrigin = { x: 0, y: 0 };

    ws.on("message", (data: Buffer) => {
      const op = data[0];
      const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);

      if (op === 2 && currentStep === 0) {
        pId = dv.getInt32(1, false);
        console.log(`✓ Joined as player ${pId}`);
        currentStep = 1;
        // Step 1: Place first dot
        setTimeout(() => {
          ws.send(new Uint8Array([16]));
        }, 100);
      } else if (op === 6) {
        const dotId = dv.getInt32(1, false);
        const x = dv.getFloat32(9, false);
        const y = dv.getFloat32(13, false);
        dotsBuilt.push(dotId);
        dotsPos.push({ x, y });
        console.log(`✓ Dot #${dotsBuilt.length} created: id=${dotId} at (${x.toFixed(1)}, ${y.toFixed(1)})`);
        stepOrigin = { x, y };
      } else if (op === 7) {
        const lineId = dv.getInt32(1, false);
        const d1 = dv.getInt32(9, false);
        const d2 = dv.getInt32(13, false);
        linesBuilt.push(lineId);
        console.log(`✓ Line #${linesBuilt.length} created: id=${lineId} connecting ${d1} <-> ${d2}`);

        if (linesBuilt.length === 2) {
          // After building line 2 (connecting dot 2 to dot 3), we need to close triangle back to dot 1
          currentStep = 4;
        }
      } else if (op === 8) {
        const zoneId = dv.getInt32(1, false);
        const owner = dv.getInt32(5, false);
        const area = dv.getFloat32(9, false);
        const lineCount = dv.getInt16(13, false);
        console.log(`★ SUCCESS: ZoneCreated (Opcode 8)! zoneId=${zoneId}, owner=${owner}, lines=${lineCount}, area=${area.toFixed(1)}`);
        zoneCaptured = true;
        if (minimapReceived) {
          clearTimeout(timer);
          resolve();
        }
      } else if (op === 31) {
        const count = dv.getInt32(1, false);
        console.log(`★ SUCCESS: Minimap Territory Spans (Opcode 31)! spanCount=${count}`);
        minimapReceived = true;
        if (zoneCaptured) {
          clearTimeout(timer);
          resolve();
        }
      } else if (op === 4) {
        // Position update
        const x = dv.getFloat32(11, false);
        const y = dv.getFloat32(15, false);

        if (currentStep === 1 && dotsBuilt.length === 1) {
          // Move East to place dot 2
          const dist = Math.hypot(x - stepOrigin.x, y - stepOrigin.y);
          sendInput(ws, 0.0, 10.0); // East
          if (dist >= 4.0) {
            currentStep = 2;
            ws.send(new Uint8Array([16])); // Place dot 2
          }
        } else if (currentStep === 2 && dotsBuilt.length === 2 && linesBuilt.length === 1) {
          // Move South to place dot 3
          const dist = Math.hypot(x - stepOrigin.x, y - stepOrigin.y);
          sendInput(ws, Math.PI / 2, 10.0); // South
          if (dist >= 4.0) {
            currentStep = 3;
            ws.send(new Uint8Array([16])); // Place dot 3
          }
        } else if (currentStep === 4) {
          currentStep = 5;
          // Fly North-West towards Dot 1
          const dir = Math.atan2(dotsPos[0].y - y, dotsPos[0].x - x);
          sendInput(ws, dir, 10.0);
        } else if (currentStep === 5) {
          const distToDot1 = Math.hypot(x - dotsPos[0].x, y - dotsPos[0].y);
          const dir = Math.atan2(dotsPos[0].y - y, dotsPos[0].x - x);
          sendInput(ws, dir, 10.0);

          if (distToDot1 <= 0.4) {
            currentStep = 6;
            // Snaps to Dot 1 and closes the cycle!
            ws.send(new Uint8Array([16]));
          }
        }
      }
    });
  });

  ws.close();
  console.log("=== Territory Capture test completed successfully! ===");
}

function sendInput(ws: WebSocket, dir: number, aimDist: number) {
  const buf = new ArrayBuffer(16);
  const dv = new DataView(buf);
  dv.setUint8(0, 2);
  dv.setUint8(1, 2); // moving=true
  dv.setFloat32(2, dir, false);
  dv.setFloat32(6, dir, false);
  dv.setInt16(10, 10, false);
  dv.setFloat32(12, aimDist, false);
  ws.send(buf);
}

testTerritory().catch((err) => {
  console.error("Territory test failed:", err);
  process.exit(1);
});
