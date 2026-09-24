import { GameWorld } from "../server/game/world";
import { SuperpowerType, DeathCause, type Dot, type Line, type Zone } from "../server/constants/types";
import { DOT_RADIUS, BULLET_RADIUS } from "../server/constants/game";
import { isDotShieldActive } from "../server/game/combat";

function runTests() {
  console.log("=== Testing 5 New Requirements ===");

  const world = new GameWorld();

  // Test 1: Surrounding another player's territory renders it non-existent until no longer surrounded
  console.log("\n--- Test 1: Surrounding Territory & Revival ---");
  const p1 = world.playerManager.createPlayer(10, "Player1", "s1", 1, 0, 0);
  const p2 = world.playerManager.createPlayer(20, "Player2", "s2", 1, 0, 0);
  world.players.set(10, p1);
  world.players.set(20, p2);

  // Player 1 creates a small triangle zone at (10, 10), (12, 10), (11, 12)
  const d1 = { dotId: 101, ownerId: 10, x: 10, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d2 = { dotId: 102, ownerId: 10, x: 12, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d3 = { dotId: 103, ownerId: 10, x: 11, y: 12, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  world.building.dots.set(101, d1);
  world.building.dots.set(102, d2);
  world.building.dots.set(103, d3);

  const l1 = { lineId: 201, ownerId: 10, dot1Id: 101, dot2Id: 102, leftZoneId: 0, rightZoneId: 0 };
  const l2 = { lineId: 202, ownerId: 10, dot1Id: 102, dot2Id: 103, leftZoneId: 0, rightZoneId: 0 };
  const l3 = { lineId: 203, ownerId: 10, dot1Id: 103, dot2Id: 101, leftZoneId: 0, rightZoneId: 0 };
  world.building.lines.set(201, l1);
  world.building.lines.set(202, l2);
  world.building.lines.set(203, l3);

  const z1: Zone = {
    zoneId: 301,
    ownerId: 10,
    areaScore: 2,
    lines: [{ lineId: 201, side: 0 }, { lineId: 202, side: 0 }, { lineId: 203, side: 0 }],
    dotIds: [101, 102, 103],
  };
  world.building.zones.set(301, z1);
  console.log(`Initial: Player 1 zone 301 exists in active zones: ${world.building.zones.has(301)}`);

  // Player 2 builds a larger triangle surrounding Player 1's zone: (5, 5), (20, 5), (11, 20)
  const d4 = { dotId: 104, ownerId: 20, x: 5, y: 5, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d5 = { dotId: 105, ownerId: 20, x: 20, y: 5, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d6 = { dotId: 106, ownerId: 20, x: 11, y: 20, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  world.building.dots.set(104, d4);
  world.building.dots.set(105, d5);
  world.building.dots.set(106, d6);

  const l4 = { lineId: 204, ownerId: 20, dot1Id: 104, dot2Id: 105, leftZoneId: 0, rightZoneId: 0 };
  const l5 = { lineId: 205, ownerId: 20, dot1Id: 105, dot2Id: 106, leftZoneId: 0, rightZoneId: 0 };
  const l6 = { lineId: 206, ownerId: 20, dot1Id: 106, dot2Id: 104, leftZoneId: 0, rightZoneId: 0 };
  world.building.lines.set(204, l4);
  world.building.lines.set(205, l5);
  world.building.lines.set(206, l6);

  // Trigger cycle check / zone creation for Player 2
  world.building.checkForCycles(p2, 106, 104, l6, () => {}, () => {});

  if (!world.building.zones.has(301) && world.building.submergedZones.has(301)) {
    console.log("✓ PASS: Player 1's zone is rendered non-existent (submerged) when surrounded by Player 2");
  } else {
    throw new Error("FAIL: Player 1 zone was not submerged when surrounded!");
  }

  // Destroy one of Player 2's dots (e.g. 106)
  world.building.destroyDot(106, () => {});
  if (world.building.zones.has(301) && !world.building.submergedZones.has(301)) {
    console.log("✓ PASS: Player 1's zone came back (revived) when no longer surrounded!");
  } else {
    throw new Error("FAIL: Player 1 zone did not revive after enclosing zone destroyed!");
  }

  // Test 2: Surrounding removes shield & tower health, restored when no longer surrounded
  console.log("\n--- Test 2: Surrounding Removes Tower Shield & Health, Restores on Release ---");
  // Set up dot with 5 maxHP and 0.50 shield
  d1.maxHP = 5;
  d1.hp = 5;
  d1.shieldAppear = 0.5;
  d1.baseMaxHP = 5;
  d1.baseShieldAppear = 0.5;
  d1.isSurrounded = false;

  // Player 2 reconstructs enclosing zone
  world.building.dots.set(106, d6);
  world.building.lines.set(205, l5);
  world.building.lines.set(206, l6);
  world.building.checkForCycles(p2, 106, 104, l6, () => {}, () => {});

  if (d1.isSurrounded && d1.maxHP === 1 && d1.hp === 1 && d1.shieldAppear === 0.0) {
    console.log("✓ PASS: Surrounded dot has shield removed (0.0) and health reduced to 1 HP");
  } else {
    throw new Error(`FAIL: Surrounded dot state incorrect: hp=${d1.hp}, maxHP=${d1.maxHP}, shield=${d1.shieldAppear}`);
  }

  // Destroy enclosing zone
  world.building.destroyDot(106, () => {});
  if (!d1.isSurrounded && d1.maxHP === 5 && d1.hp === 5 && d1.shieldAppear === 0.5) {
    console.log("✓ PASS: Dot regained full 5 HP and 0.5 shield rotation when no longer surrounded!");
  } else {
    throw new Error(`FAIL: Dot state not restored after release: hp=${d1.hp}, maxHP=${d1.maxHP}, shield=${d1.shieldAppear}`);
  }

  // Test 3: Tower health does NOT auto-regenerate, only heals on manual click
  console.log("\n--- Test 3: Manual Tower Health Repair (No Auto-Heal) ---");
  d1.hp = 2; // Damaged to 2 HP out of 5
  // Simulate 120 ticks
  for (let t = 0; t < 120; t++) {
    world.tick();
  }
  if (d1.hp !== 2) {
    throw new Error(`FAIL: Dot auto-healed unexpectedly to ${d1.hp}`);
  }
  console.log("✓ PASS: Dot did NOT auto-heal over 120 ticks (remained 2 HP)");

  // Player 1 moves over d1 and clicks
  p1.x = d1.x;
  p1.y = d1.y;
  p1.activeAnchorDotId = null;
  world.building.handleBuild(p1, world.serverTick, () => {}, () => {}, () => {});
  if (d1.hp === 5) {
    console.log("✓ PASS: Clicking dot with copter repaired health back to 100% (5 HP)!");
  } else {
    throw new Error(`FAIL: Dot health was ${d1.hp}, expected 5`);
  }

  // Test 4: Unanchor when anchored dot breaks
  console.log("\n--- Test 4: Unanchor on Broken Dot ---");
  p1.activeAnchorDotId = d1.dotId;
  d1.shieldAppear = 0; // Unshielded so bullet can destroy it
  d1.hp = 1;

  // Bullet from p2 hits d1
  const bullet = {
    bulletId: 9999,
    ownerId: 20,
    creatorId: 20,
    initialTurn: world.serverTick,
    x: d1.x - 0.1,
    y: d1.y,
    sx: 20,
    sy: 0,
    lifetime: 50,
  };
  world.combat.bullets.set(9999, bullet);

  let unanchorPacketSent = false;
  world.combat.updateBullets(
    world.players,
    world.building,
    () => {},
    () => {},
    () => {},
    world.serverTick,
    (p, buf) => {
      const dv = new DataView(buf);
      if (dv.getUint8(0) === 12 && dv.getInt32(1, false) === 0) {
        unanchorPacketSent = true;
      }
    }
  );

  if (p1.activeAnchorDotId === null && unanchorPacketSent) {
    console.log("✓ PASS: Player unanchored and Opcode 12 (anchor 0) sent when dot destroyed!");
  } else {
    throw new Error(`FAIL: Player was not unanchored (activeAnchorDotId=${p1.activeAnchorDotId}, packetSent=${unanchorPacketSent})`);
  }

  // Test 5: Tower shield rotation & invincibility reflection
  console.log("\n--- Test 5: Tower Shield Rotation & Bullet Bounce ---");
  const shieldedDot: Dot = {
    dotId: 500,
    ownerId: 30,
    x: 30,
    y: 15,
    hp: 3,
    maxHP: 3,
    shieldAppear: 0.5, // 50% shielded (first 150 ticks of each 300-tick cycle)
    creationTick: 0,
    baseMaxHP: 3,
    baseShieldAppear: 0.5,
  };
  world.building.dots.set(500, shieldedDot);

  // Tick 50: within [0, 150) -> SHIELD IS ACTIVE!
  const activeAt50 = isDotShieldActive(shieldedDot, 50);
  if (!activeAt50) throw new Error("FAIL: Shield should be active at tick 50");
  console.log("✓ Shield is active at tick 50 (within 50% window)");

  // Fire bullet at shielded dot at tick 50
  const bounceBullet = {
    bulletId: 8888,
    ownerId: 10,
    creatorId: 10,
    initialTurn: 50,
    x: 29.5,
    y: 15,
    sx: 20, // moving East (+X)
    sy: 0,
    lifetime: 50,
  };
  world.combat.bullets.set(8888, bounceBullet);

  world.combat.updateBullets(
    world.players,
    world.building,
    () => {},
    () => {},
    () => {},
    50,
  );

  // Bullet should NOT be removed and should reflect backwards (sx < 0)
  if (world.combat.bullets.has(8888) && bounceBullet.sx < 0 && shieldedDot.hp === 3) {
    console.log(`✓ PASS: Bullet bounced off invincible tower shield! (sx reflected to ${bounceBullet.sx.toFixed(1)}, dot hp still 3)`);
  } else {
    throw new Error(`FAIL: Bullet did not bounce off shield (sx=${bounceBullet.sx}, hp=${shieldedDot.hp})`);
  }

  // Tick 200: within [150, 300) -> SHIELD IS OFF!
  const activeAt200 = isDotShieldActive(shieldedDot, 200);
  if (activeAt200) throw new Error("FAIL: Shield should be OFF at tick 200");
  console.log("✓ Shield is OFF at tick 200 (outside 50% window)");

  // Fire bullet at unshielded dot at tick 200
  const hitBullet = {
    bulletId: 7777,
    ownerId: 10,
    creatorId: 10,
    initialTurn: 200,
    x: 29.5,
    y: 15,
    sx: 20,
    sy: 0,
    lifetime: 50,
  };
  world.combat.bullets.set(7777, hitBullet);

  world.combat.updateBullets(
    world.players,
    world.building,
    () => {},
    () => {},
    () => {},
    200,
  );

  if (!world.combat.bullets.has(7777) && shieldedDot.hp === 2) {
    console.log(`✓ PASS: Bullet damaged unshielded tower (hp reduced from 3 to 2)`);
  } else {
    throw new Error(`FAIL: Tower was not damaged when unshielded (hp=${shieldedDot.hp})`);
  }

  console.log("\n==========================================");
  console.log("  ALL 5 REQUIREMENTS VERIFIED AND PASSED!");
  console.log("==========================================");
}

runTests();
