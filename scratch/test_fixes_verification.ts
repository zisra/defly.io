import { PlayerManager } from "../server/game/player";
import { GameWorld } from "../server/game/world";
import { BuildingManager } from "../server/game/building";
import { SuperpowerType, DeathCause, ServerOpcode } from "../server/constants/types";
import { SPEED_BOOST_MULTIPLIER, STARTING_LEVEL } from "../server/constants/game";
import { parseInputPacket } from "../server/network/packets";

function runTests() {
  console.log("=== Testing Defly Fixes ===");

  // Test 1: Starting level and upgrade points
  console.log("\n--- Test 1: Starting Level & Upgrade Points ---");
  const pm = new PlayerManager(50, 30);
  const p1 = pm.createPlayer(2, "TestPlayer", "sess-1", 1, 0, 0);
  console.log(`Starting Level: ${p1.level}, Upgrade Points: ${p1.upgradePoints}`);
  if (p1.level === STARTING_LEVEL && p1.upgradePoints === STARTING_LEVEL) {
    console.log("✓ PASS: Starting level and upgrade points are equal (e.g. 20 -> 20)");
  } else {
    throw new Error(`FAIL: Level ${p1.level} != Upgrade points ${p1.upgradePoints}`);
  }

  // Test respawn
  p1.level = 25;
  p1.upgradePoints = 5;
  p1.score = 5000;
  pm.respawnPlayer(p1, 1);
  if (p1.level === STARTING_LEVEL && p1.upgradePoints === STARTING_LEVEL && p1.score === 0) {
    console.log("✓ PASS: Respawn resets to STARTING_LEVEL with equal upgrade points and 0 score");
  } else {
    throw new Error(`FAIL: Respawn did not reset correctly`);
  }

  // Test 2: Shield activation & permanence under input
  console.log("\n--- Test 2: Shield Activation & Input Protection ---");
  const world = new GameWorld();
  const player = world.playerManager.createPlayer(10, "ShieldGuy", "sess-2", 1, 0, 0);
  world.players.set(10, player);

  // Select shield
  world.playerManager.selectSuperpower(player, SuperpowerType.Shield, () => {});
  // Use shield
  world.playerManager.useSuperpower(
    player,
    0,
    0,
    1,
    () => {},
    () => {},
    world.combat,
    world.players,
  );
  if (!player.superpowerActive) {
    throw new Error("FAIL: Shield should be active after use");
  }
  console.log(`✓ Shield active immediately after use: ${player.superpowerActive}`);

  // Simulate incoming input packet from client with flags = 2 (moving only, sV = 0)
  const inputBuffer = new ArrayBuffer(16);
  const inputView = new DataView(inputBuffer);
  inputView.setUint8(0, 2); // Input opcode
  inputView.setUint8(1, 2); // flags: moving = true, shooting = false, sV = 0
  inputView.setFloat32(2, 0.0, false);
  inputView.setFloat32(6, 0.0, false);
  inputView.setInt16(10, 50, false);
  inputView.setFloat32(12, 10.0, false);

  // Fake WebSocket
  const fakeWs: any = {
    readyState: 1,
    send: () => {},
  };
  world.wsToPlayer.set(fakeWs, player);
  world.playerToWs.set(10, fakeWs);

  // Process input
  world.handleMessage(fakeWs, Buffer.from(inputBuffer));
  if (!player.superpowerActive) {
    throw new Error("FAIL: Incoming client input packet should NOT turn off superpowerActive!");
  }
  console.log("✓ PASS: Client input packet did NOT turn off shield superpowerActive!");

  // Step 10 ticks and verify it stays active
  for (let i = 0; i < 10; i++) {
    world.tick();
  }
  if (!player.superpowerActive || player.superpowerDurationTicks !== 590) {
    throw new Error(`FAIL: Shield duration ticks expected 590, got ${player.superpowerDurationTicks}`);
  }
  console.log(`✓ PASS: Shield duration ticks decremented properly (590 ticks left, active=${player.superpowerActive})`);

  // Test 3: Clone movement (Parallel when shooting, Opposite when not shooting, no building pause)
  console.log("\n--- Test 3: Clone Movement & Color Disguise Packet ---");
  const clonePlayer = world.playerManager.createPlayer(20, "CloneMaster", "sess-3", 1, 0, 0);
  world.players.set(20, clonePlayer);
  const cloneWs: any = { readyState: 1, send: () => {} };
  world.wsToPlayer.set(cloneWs, clonePlayer);
  world.playerToWs.set(20, cloneWs);

  world.playerManager.selectSuperpower(clonePlayer, SuperpowerType.Clone, () => {});
  
  let disguisePacketSent = false;
  let metadataPacketSent = false;
  const mockBroadcast = (buf: ArrayBuffer) => {
    const dv = new DataView(buf);
    const opcode = dv.getUint8(0);
    if (opcode === ServerOpcode.PlayerDisguise) {
      disguisePacketSent = true;
      const targetId = dv.getInt32(1, false);
      const sourceId = dv.getInt32(5, false);
      if (targetId === 100020 && sourceId === 20) {
        console.log("✓ PASS: PlayerDisguise opcode 25 broadcast correctly with target=100020, source=20");
      }
    }
    if (opcode === ServerOpcode.PlayerMetadata) {
      metadataPacketSent = true;
    }
  };

  world.playerManager.useSuperpower(
    clonePlayer,
    0,
    0,
    1,
    () => {},
    mockBroadcast,
    world.combat,
    world.players,
  );

  if (!disguisePacketSent) {
    throw new Error("FAIL: Disguise packet was not sent upon clone spawn");
  }

  const clone = world.players.get(clonePlayer.cloneEntityId!);
  if (!clone) throw new Error("FAIL: Clone entity not found in world");

  // A) Test Clone movement when owner is moving and NOT shooting
  clonePlayer.moving = true;
  clonePlayer.shooting = false;
  clonePlayer.moveDirection = 0; // East
  world.tick();
  console.log(`Owner moving East, shooting OFF: Clone moving=${clone.moving}, moveDirection=${clone.moveDirection}`);
  const angleDiffOpposite = Math.abs(clone.moveDirection - Math.PI);
  if (angleDiffOpposite > 0.01) {
    throw new Error(`FAIL: Clone should move opposite (PI), got ${clone.moveDirection}`);
  }
  console.log("✓ PASS: Clone moves in OPPOSITE direction when not shooting");

  // B) Test Clone movement when owner is moving and SHOOTING
  clonePlayer.shooting = true;
  clonePlayer.moveDirection = Math.PI / 4; // 45 deg
  world.tick();
  console.log(`Owner moving 45 deg, shooting ON: Clone moving=${clone.moving}, moveDirection=${clone.moveDirection}`);
  const angleDiffParallel = Math.abs(clone.moveDirection - Math.PI / 4);
  if (angleDiffParallel > 0.01) {
    throw new Error(`FAIL: Clone should move parallel (PI/4), got ${clone.moveDirection}`);
  }
  console.log("✓ PASS: Clone moves in PARALLEL / SAME direction when shooting");

  // C) Test Clone movement when owner is building
  clonePlayer.activeAnchorDotId = 999;
  clonePlayer.shooting = false;
  clonePlayer.moving = true;
  clonePlayer.moveDirection = 0;
  world.tick();
  if (!clone.moving) {
    throw new Error("FAIL: Clone movement should NOT be paused during building!");
  }
  console.log("✓ PASS: Clone movement is NOT paused when owner is building");

  // Test 4: Clone despawns on timer expiry
  console.log("\n--- Test 4: Clone Expiry on Timer Expiration ---");
  clonePlayer.superpowerDurationTicks = 1; // 1 tick remaining
  world.tick();
  if (clonePlayer.cloneEntityId !== undefined || world.players.has(100020)) {
    throw new Error("FAIL: Clone should despawn when superpowerDurationTicks reaches 0");
  }
  console.log("✓ PASS: Clone cleanly despawns when timer expires");

  // Test 5: Speed Boost multiplier
  console.log("\n--- Test 5: Speed Boost Multiplier ---");
  const speedPlayer = world.playerManager.createPlayer(30, "Speedy", "sess-4", 1, 0, 0);
  world.players.set(30, speedPlayer);
  world.playerManager.selectSuperpower(speedPlayer, SuperpowerType.SpeedBoost, () => {});
  world.playerManager.useSuperpower(
    speedPlayer,
    0,
    0,
    1,
    () => {},
    () => {},
    world.combat,
    world.players,
  );

  // Check speed with speed boost
  speedPlayer.moving = true;
  speedPlayer.moveDirection = 0;
  world.playerManager.stepPlayerKinematics(speedPlayer);
  const boostedSpeed = Math.hypot(speedPlayer.sx, speedPlayer.sy);
  
  // Compare with unboosted player
  const normalPlayer = world.playerManager.createPlayer(31, "Normal", "sess-5", 1, 0, 0);
  normalPlayer.moving = true;
  normalPlayer.moveDirection = 0;
  world.playerManager.stepPlayerKinematics(normalPlayer);
  const normalSpeed = Math.hypot(normalPlayer.sx, normalPlayer.sy);

  console.log(`Normal speed: ${normalSpeed.toFixed(2)}, Boosted speed: ${boostedSpeed.toFixed(2)}`);
  const ratio = boostedSpeed / normalSpeed;
  console.log(`Boost ratio: ${ratio.toFixed(2)}x (Expected ~${SPEED_BOOST_MULTIPLIER}x)`);
  if (Math.abs(ratio - SPEED_BOOST_MULTIPLIER) > 0.05) {
    throw new Error(`FAIL: Boost ratio was ${ratio}, expected ${SPEED_BOOST_MULTIPLIER}`);
  }
  console.log("✓ PASS: Speed boost applies full 1.5x multiplier noticeably");

  // Test 6: Building on map edges and right next to admin walls/dots
  console.log("\n--- Test 6: Building on Map Edges & Admin Walls/Dots ---");
  const bm = new BuildingManager(50, 30);
  const pEdge = world.playerManager.createPlayer(40, "EdgeBuilder", "sess-6", 1, 0, 0);
  pEdge.skills[4] = 0; // Build at current position on map edge
  pEdge.aimDistance = 0.0;

  let lastSentError = 0;
  const sendToPlayer = (buf: ArrayBuffer) => {
    const v = new DataView(buf);
    if (v.getUint8(0) === 5) {
      lastSentError = v.getUint8(1);
    }
  };
  const broadcast = (buf: ArrayBuffer) => {};
  const onScoreEarned = () => {};

  // Standing at circle edge x = 0, y = 25
  pEdge.x = 0.0;
  pEdge.y = 25.0;
  pEdge.aimDirection = 0;
  pEdge.aimDistance = 0.0;

  bm.handleBuild(pEdge, 1, broadcast, sendToPlayer, onScoreEarned);
  const edgeDot = bm.dots.get(pEdge.activeAnchorDotId!);
  if (!edgeDot) throw new Error("FAIL: Did not create edge dot");
  if (edgeDot.x !== 0.0) throw new Error(`FAIL: Expected edgeDot.x to be 0.0, got ${edgeDot.x}`);
  console.log(`✓ PASS: Tower built directly at map edge x = ${edgeDot.x}`);

  // Test building right next to admin/map wall and dot
  const adminDot1 = bm.createNewDot(1, 20.0, 10.0, 0, 0, 1);
  const adminDot2 = bm.createNewDot(1, 20.0, 20.0, 0, 0, 1);
  bm.dots.set(adminDot1.dotId, adminDot1);
  bm.dots.set(adminDot2.dotId, adminDot2);
  const adminLine = {
    lineId: bm.nextLineId++,
    ownerId: 1,
    dot1Id: adminDot1.dotId,
    dot2Id: adminDot2.dotId,
    leftZoneId: 0,
    rightZoneId: 0,
  };
  bm.lines.set(adminLine.lineId, adminLine);

  // Unanchor player to place new first dot
  pEdge.activeAnchorDotId = null;

  // Aim right next to admin wall (20.08, 15.0) - dist is only 0.08
  pEdge.x = 20.08;
  pEdge.y = 15.0;
  pEdge.aimDistance = 0.01;
  pEdge.aimDirection = 0;
  lastSentError = 0;
  bm.handleBuild(pEdge, 2, broadcast, sendToPlayer, onScoreEarned);
  if (lastSentError !== 0) throw new Error(`FAIL: Building next to admin wall errored with code ${lastSentError}`);
  console.log("✓ PASS: Successfully built directly next to admin wall (distance < 0.1)!");

  // Unanchor
  pEdge.activeAnchorDotId = null;

  // Aim right next to admin dot (20.08, 10.0) - dist is only 0.08
  pEdge.x = 20.08;
  pEdge.y = 10.0;
  pEdge.aimDistance = 0.01;
  pEdge.aimDirection = 0;
  lastSentError = 0;
  bm.handleBuild(pEdge, 3, broadcast, sendToPlayer, onScoreEarned);
  if (lastSentError !== 0) throw new Error(`FAIL: Building next to admin dot errored with code ${lastSentError}`);
  console.log("✓ PASS: Successfully built directly next to admin dot (distance < 0.1)!");

  // Verify normal player dot STILL enforces DOT_MIN_DIST = 2.0
  pEdge.activeAnchorDotId = null;
  const playerDot = bm.createNewDot(2, 35.0, 15.0, 0, 0, 1);
  bm.dots.set(playerDot.dotId, playerDot);
  pEdge.x = 36.0;
  pEdge.y = 15.0;
  pEdge.aimDistance = 0.01;
  pEdge.aimDirection = 0;
  lastSentError = 0;
  bm.handleBuild(pEdge, 10, broadcast, sendToPlayer, onScoreEarned);
  if (lastSentError !== 2) throw new Error(`FAIL: Expected error 2 when too close to player dot, got ${lastSentError}`);
  console.log("✓ PASS: Normal player dots still enforce DOT_MIN_DIST (error 2 triggered)!");

  console.log("\n==========================================");
  console.log("  ALL TESTS PASSED SUCCESSFULLY! (6/6)");
  console.log("==========================================");
}

runTests();
