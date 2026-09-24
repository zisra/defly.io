import { BuildingManager } from "../server/game/building";
import type { Player, Dot, Line } from "../server/constants/types";

function createDummyPlayer(id: number): Player {
  return {
    playerId: id,
    username: `Player${id}`,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    speed: 1,
    skin: 0,
    badge: 0,
    alive: true,
    score: 0,
    level: 1,
    xp: 0,
    hp: 1,
    maxHP: 1,
    skills: [0, 0, 0, 0, 80, 0, 0], // build range skill
    superpower: 0,
    superpowerCharge: 0,
    superpowerActive: false,
    activeAnchorDotId: null,
    aimDirection: 0,
    aimDistance: 5,
    shooting: false,
    moving: false,
    leftMouseDown: false,
    rightMouseDown: false,
    keys: { w: false, a: false, s: false, d: false },
    lastShotTick: 0,
    superpowerTimer: 0,
    shieldTicks: 0,
  } as unknown as Player;
}

async function runAllTests() {
  console.log("=== Testing 5 Building Requirements ===");

  const broadcastPackets: ArrayBuffer[] = [];
  const broadcast = (buf: ArrayBuffer) => broadcastPackets.push(buf);
  const playerPackets: ArrayBuffer[] = [];
  const sendToPlayer = (buf: ArrayBuffer) => playerPackets.push(buf);
  const onScoreEarned = (pid: number, pts: number, xp: number) => {};

  // -------------------------------------------------------------
  // TEST 1 & 3: Flying over friendly dot switches anchor and attempts connection
  // -------------------------------------------------------------
  console.log("\n--- TEST 1 & 3: Pass over friendly dot ---");
  const bm1 = new BuildingManager();
  const p1 = createDummyPlayer(2);

  // Setup Dot A at (10, 10) and Dot B at (15, 10) - unconnected
  const dotA: Dot = { dotId: 1, ownerId: 2, x: 10, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const dotB: Dot = { dotId: 2, ownerId: 2, x: 15, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  bm1.dots.set(1, dotA);
  bm1.dots.set(2, dotB);

  // Player is anchored to Dot A
  p1.activeAnchorDotId = 1;
  p1.x = 10;
  p1.y = 10;

  // Player flies over Dot B at (15, 10)
  p1.x = 15;
  p1.y = 10;
  bm1.checkPlayerPassOverDots(p1, broadcast, sendToPlayer, onScoreEarned);

  console.log(`After flying over Dot B:`);
  console.log(`  Lines count: ${bm1.lines.size}`);
  console.log(`  Active anchor: ${p1.activeAnchorDotId}`);

  if (bm1.lines.size !== 1) throw new Error("Expected 1 line connecting Dot A and Dot B!");
  if (p1.activeAnchorDotId !== 2) throw new Error("Expected anchor to switch to Dot B!");
  console.log("PASS: Requirement 1 & 3 passed!");

  // -------------------------------------------------------------
  // TEST 2: Enemy wall between anchor and target creates a lone dot and anchors to it
  // -------------------------------------------------------------
  console.log("\n--- TEST 2: Enemy wall blocks connection -> creates lone dot ---");
  const bm2 = new BuildingManager();
  const p2 = createDummyPlayer(2);

  const myDotA: Dot = { dotId: 10, ownerId: 2, x: 10, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  bm2.dots.set(10, myDotA);
  p2.activeAnchorDotId = 10;

  // Enemy wall between (10, 10) and (20, 10) at x=15
  const enemyD1: Dot = { dotId: 91, ownerId: 3, x: 15, y: 0, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const enemyD2: Dot = { dotId: 92, ownerId: 3, x: 15, y: 20, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  bm2.dots.set(91, enemyD1);
  bm2.dots.set(92, enemyD2);
  bm2.lines.set(901, { lineId: 901, ownerId: 3, dot1Id: 91, dot2Id: 92, leftZoneId: 0, rightZoneId: 0 });

  // Player at (18, 10) tries to build at (20, 10)
  p2.x = 18;
  p2.y = 10;
  p2.aimDirection = 0; // East
  p2.aimDistance = 2;  // Target = (20, 10)

  bm2.handleBuild(p2, 1, broadcast, sendToPlayer, onScoreEarned);

  console.log(`After building with enemy wall in between:`);
  console.log(`  Total dots: ${bm2.dots.size}`);
  console.log(`  Player lines: ${[...bm2.lines.values()].filter(l => l.ownerId === 2).length}`);
  console.log(`  Active anchor: ${p2.activeAnchorDotId}`);

  const loneDot = [...bm2.dots.values()].find(d => d.ownerId === 2 && d.dotId !== 10);
  if (!loneDot) throw new Error("Expected a new lone dot created!");
  if ([...bm2.lines.values()].filter(l => l.ownerId === 2).length !== 0) throw new Error("Expected 0 player lines!");
  if (p2.activeAnchorDotId !== loneDot.dotId) throw new Error("Expected anchor to switch to the new lone dot!");
  console.log("PASS: Requirement 2 passed!");

  // -------------------------------------------------------------
  // TEST 4 & 5: Building past longest line distance creates a lone dot and anchors to it
  // -------------------------------------------------------------
  console.log("\n--- TEST 4 & 5: Past longest line distance -> creates lone dot ---");
  const bm3 = new BuildingManager();
  const p3 = createDummyPlayer(2);

  const startDot: Dot = { dotId: 50, ownerId: 2, x: 10, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  bm3.dots.set(50, startDot);
  p3.activeAnchorDotId = 50;

  // Player flew far away to (40, 10) (distance 30 > LENGTH_OF_LINE 20)
  p3.x = 40;
  p3.y = 10;
  p3.aimDirection = 0;
  p3.aimDistance = 5; // Target = (45, 10)

  bm3.handleBuild(p3, 2, broadcast, sendToPlayer, onScoreEarned);

  console.log(`After building past longest line distance:`);
  console.log(`  Total dots: ${bm3.dots.size}`);
  console.log(`  Total lines: ${bm3.lines.size}`);
  console.log(`  Active anchor: ${p3.activeAnchorDotId}`);

  const farDot = [...bm3.dots.values()].find(d => d.dotId !== 50);
  if (!farDot) throw new Error("Expected new lone dot created at far location!");
  if (bm3.lines.size !== 0) throw new Error("Expected 0 lines (no line to far anchor)!");
  if (p3.activeAnchorDotId !== farDot.dotId) throw new Error("Expected anchor to switch to far dot!");
  console.log("PASS: Requirement 4 & 5 passed!");

  // -------------------------------------------------------------
  // TEST 6: Building too close to anchor or another dot produces Error 2 and preserves anchor
  // -------------------------------------------------------------
  console.log("\n--- TEST 6: Building too close to dot -> Error 2, anchor preserved ---");
  const bm4 = new BuildingManager();
  const p4 = createDummyPlayer(2);

  const anchorDot: Dot = { dotId: 70, ownerId: 2, x: 20, y: 20, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  bm4.dots.set(70, anchorDot);
  p4.activeAnchorDotId = 70;

  // Player at (20.5, 20) aims at (20.8, 20) -> distance to anchor is 0.8 < DOT_MIN_DIST (2.0)
  p4.x = 20.5;
  p4.y = 20;
  p4.aimDirection = 0;
  p4.aimDistance = 0.3; // Target = (20.8, 20)

  let sentErrorPacket: DataView | null = null;
  const sendToP4 = (buf: ArrayBuffer) => {
    const dv = new DataView(buf);
    if (dv.getUint8(0) === 5) { // BuildingError opcode
      sentErrorPacket = dv;
    }
  };

  bm4.handleBuild(p4, 3, broadcast, sendToP4, onScoreEarned);

  if (!sentErrorPacket) throw new Error("Expected Opcode 5 (BuildingError) to be sent!");
  if ((sentErrorPacket as DataView).getUint8(1) !== 2) throw new Error(`Expected Error Code 2 ("too close"), got ${(sentErrorPacket as DataView).getUint8(1)}`);
  if (p4.activeAnchorDotId !== 70) throw new Error(`Expected active anchor to remain 70, but got ${p4.activeAnchorDotId}!`);
  console.log("PASS: Building too close to anchor sent Error 2 and preserved anchor!");

  console.log("\nALL REQUIREMENTS PASSED WITH 100% SUCCESS!");
}

runAllTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
