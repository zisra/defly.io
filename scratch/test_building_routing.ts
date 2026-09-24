import { BuildingManager } from "../server/game/building";
import type { Player } from "../server/constants/types";

function createDummyPlayer(id: number): Player {
  return {
    playerId: id,
    username: `Player${id}`,
    x: 10,
    y: 10,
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
    aimDistance: 10,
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

async function testUserScenario() {
  console.log("=== Testing User Scenario in BuildingManager ===");
  const bm = new BuildingManager();
  const player = createDummyPlayer(2);

  const broadcastPackets: ArrayBuffer[] = [];
  const broadcast = (buf: ArrayBuffer) => {
    broadcastPackets.push(buf);
  };

  const playerPackets: ArrayBuffer[] = [];
  const sendToPlayer = (buf: ArrayBuffer) => {
    playerPackets.push(buf);
  };

  const onScoreEarned = (pid: number, pts: number, xp: number) => {};

  // 1. Build Dot A at (10, 10)
  player.x = 5;
  player.y = 10;
  player.aimDirection = 0; // East
  player.aimDistance = 5;  // target = (10, 10)
  bm.handleBuild(player, 0, broadcast, sendToPlayer, onScoreEarned);

  console.log(`Placed Dot A. Total dots: ${bm.dots.size}, Active anchor: ${player.activeAnchorDotId}`);
  const dotA = Array.from(bm.dots.values())[0];
  if (player.activeAnchorDotId !== dotA.dotId) throw new Error("Anchor should be Dot A");

  // 2. Build Dot B at (20, 10) (to the right of A)
  player.x = 15;
  player.y = 10;
  player.aimDirection = 0;
  player.aimDistance = 5; // target = (20, 10)
  bm.handleBuild(player, 1, broadcast, sendToPlayer, onScoreEarned);

  console.log(`Placed Dot B. Total dots: ${bm.dots.size}, Total lines: ${bm.lines.size}, Active anchor: ${player.activeAnchorDotId}`);
  const dotB = Array.from(bm.dots.values())[1];
  if (bm.lines.size !== 1) throw new Error("Expected 1 line between A and B");
  if (player.activeAnchorDotId !== dotB.dotId) throw new Error("Anchor should be Dot B");

  // 3. User re-connects anchor to A!
  // Player clicks on Dot A to make A the active anchor
  player.activeAnchorDotId = dotA.dotId;
  console.log(`Anchor manually set back to Dot A (id: ${dotA.dotId})`);

  // 4. User tries to build C at (30, 10) to the right of B!
  player.x = 25;
  player.y = 10;
  player.aimDirection = 0;
  player.aimDistance = 5; // target = (30, 10)
  bm.handleBuild(player, 2, broadcast, sendToPlayer, onScoreEarned);

  console.log(`After building C to the right of B with anchor at A:`);
  console.log(`  Total dots: ${bm.dots.size}`);
  console.log(`  Total lines: ${bm.lines.size}`);
  console.log(`  Active anchor: ${player.activeAnchorDotId}`);

  if (bm.dots.size !== 3) {
    throw new Error(`Expected 3 dots, got ${bm.dots.size}`);
  }
  if (bm.lines.size !== 2) {
    throw new Error(`Expected 2 lines (A-B and B-C), got ${bm.lines.size}`);
  }

  const dotC = Array.from(bm.dots.values())[2];
  if (player.activeAnchorDotId !== dotC.dotId) {
    throw new Error(`Expected active anchor to be Dot C (id: ${dotC.dotId}), got ${player.activeAnchorDotId}`);
  }

  // Check lines
  const lineArray = Array.from(bm.lines.values());
  console.log(`Line 1: ${lineArray[0].dot1Id} <-> ${lineArray[0].dot2Id}`);
  console.log(`Line 2: ${lineArray[1].dot1Id} <-> ${lineArray[1].dot2Id}`);

  console.log("\n*** SUCCESS! User scenario works 100% as intended according to OLD-SENSE rules! ***");
}

testUserScenario().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
