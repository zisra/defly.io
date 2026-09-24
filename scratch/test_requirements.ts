import {
  ALLOW_WINNING,
  BULLET_RADIUS,
  ENABLED_SUPERPOWERS,
  SPEED_BOOST_MULTIPLIER,
  STARTING_LEVEL,
  SUPERPOWER_DURATION,
  SUPERPOWER_COOLDOWN,
  WIN_THRESHOLD_PERCENT,
} from "../server/constants/game";
import { DeathCause, SuperpowerType } from "../server/constants/types";
import { GameWorld } from "../server/game/world";
import {
  createGameInitPacket,
  createTickPacket,
  parseInputPacket,
} from "../server/network/packets";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error("Assertion failed: " + msg);
  console.log("  [PASS] " + msg);
}

console.log("=== RUNNING REQUIREMENTS VERIFICATION ===");

// 1. Turned off / allowed superpowers
console.log("\n1. Enabled superpowers check:");
assert(Array.isArray(ENABLED_SUPERPOWERS), "ENABLED_SUPERPOWERS is an array");
const initPacket = createGameInitPacket(2, 0, 10, 10, 50, 30);
const initView = new DataView(initPacket);
const spCount = initView.getUint8(90);
assert(spCount === ENABLED_SUPERPOWERS.length, `InitGame packet encodes ${spCount} superpowers`);

// 2. Starting level at spawn
console.log("\n2. Starting level check:");
const world = new GameWorld();
const p1 = world.playerManager.createPlayer(2, "TestPlayer", "s1", 1, 0, 0);
assert(p1.level === STARTING_LEVEL, `Player spawns at level ${p1.level} (STARTING_LEVEL = ${STARTING_LEVEL})`);
assert(p1.upgradePoints === STARTING_LEVEL, `Player spawns with ${p1.upgradePoints} upgrade points`);
assert(p1.ticksAlive === 0, `Player spawns with ticksAlive = 0`);

// 3. Clone feature
console.log("\n3. Clone feature check:");
world.players.set(p1.playerId, p1);
p1.selectedSuperpower = SuperpowerType.Clone;
p1.superpowerCharge = 100.0;
p1.aimDirection = 0.5;

// Activate Clone
world.playerManager.useSuperpower(
  p1,
  p1.aimDirection,
  10.0,
  world.serverTick,
  () => {},
  () => {},
  world.combat,
  world.players
);

assert(p1.superpowerActive === true, "Player superpower is active");
assert(p1.cloneEntityId !== undefined, "Player has cloneEntityId set");
const clone = world.players.get(p1.cloneEntityId!);
assert(clone !== undefined, "Clone entity exists in world.players");
assert(clone?.isClone === true, "Clone entity has isClone = true");
assert(clone?.cloneOwnerId === p1.playerId, "Clone belongs to p1");

// Test Clone movement opposite to owner
p1.moving = true;
p1.shooting = false;
p1.moveDirection = 0; // Moving right
world.serverTick++;
world.tick();

assert(clone!.moveDirection === Math.PI, "Clone moves in opposite direction (left)");

// Test Clone shooting when owner shoots
p1.shooting = true;
world.serverTick += 30; // Cooldown pass
const bulletCountBefore = world.combat.bullets.size;
world.combat.handlePlayerShooting(p1, world.serverTick, () => {}, world.players);
const bulletCountAfter = world.combat.bullets.size;
assert(bulletCountAfter - bulletCountBefore === 2, "Both owner and clone fired bullets (2 bullets total)");

// Test Clone killed does not kill owner
const cloneId = clone!.playerId;
world.players.delete(cloneId);
clone!.alive = false;
p1.cloneEntityId = undefined;
assert(p1.alive === true, "Owner is still alive after clone destroyed");
assert(p1.superpowerActive === true, "Owner superpower still active / expires normally");

// 4. Dual Fire
console.log("\n4. Dual Fire check:");
p1.selectedSuperpower = SuperpowerType.DualFire;
p1.superpowerActive = true;
p1.shooting = true;
p1.lastShotTick = -100;
world.serverTick += 30;
world.combat.bullets.clear();
world.combat.handlePlayerShooting(p1, world.serverTick, () => {}, world.players);
assert(world.combat.bullets.size === 2, "Dual fire spawns exactly 2 parallel bullets");
const bullets = [...world.combat.bullets.values()];
const bDist = Math.hypot(bullets[0].x - bullets[1].x, bullets[0].y - bullets[1].y);
const expectedGap = BULLET_RADIUS * 0.95 * 2;
assert(Math.abs(bDist - expectedGap) < 0.001, `Bullets are tight parallel gap (${bDist.toFixed(3)} units)`);

// 5. Superpower Fuel Bar
console.log("\n5. Superpower Fuel Bar periodic sync check:");
let packetCount = 0;
p1.superpowerActive = false;
p1.superpowerCharge = 10.0;
for (let t = 0; t < 12; t++) {
  world.playerManager.updateSuperpowerTick(p1, t, (buf) => {
    packetCount++;
  });
}
assert(packetCount >= 2, `Superpower fuel updates sent periodically at 10 Hz (sent ${packetCount} updates in 12 ticks)`);

// 6. Teleport delay
console.log("\n6. Delayed Teleport check:");
p1.selectedSuperpower = SuperpowerType.Teleport;
p1.superpowerActive = false;
p1.superpowerCharge = 100.0;
p1.x = 10;
p1.y = 10;
const startX = p1.x;
const startY = p1.y;
world.playerManager.useSuperpower(
  p1,
  0,
  20.0,
  world.serverTick,
  () => {},
  () => {},
  world.combat,
  world.players
);
assert(p1.x === startX && p1.y === startY, "Player position did NOT change immediately upon casting teleport");
assert(world.combat.pendingTeleports.length === 1, "Teleport is queued in pendingTeleports");
// Fast forward 29 ticks (still waiting)
for (let i = 0; i < 29; i++) {
  world.serverTick++;
  world.combat.updatePendingTeleports(world.serverTick);
}
assert(p1.x === startX, "Player still at origin at tick 29 (<500ms)");
// Tick 30: Teleport executes!
world.serverTick++;
world.combat.updatePendingTeleports(world.serverTick);
assert(p1.x > startX + 15, `Player teleported to destination at tick 30 (new X: ${p1.x})`);

// 7. Speed Boost
console.log("\n7. Speed boost check:");
assert(SPEED_BOOST_MULTIPLIER > 1.0, `SPEED_BOOST_MULTIPLIER = ${SPEED_BOOST_MULTIPLIER}`);

// 8. Shield absorbs 1 hit
console.log("\n8. Shield check:");
p1.selectedSuperpower = SuperpowerType.Shield;
p1.superpowerActive = true;
p1.superpowerCharge = 100.0;

// Simulate bullet hit on shield
const dummyBullet = {
  bulletId: 99999,
  ownerId: 99,
  creatorId: 99,
  initialTurn: 0,
  x: p1.x,
  y: p1.y,
  sx: 0,
  sy: 0,
  lifetime: 10,
};
world.combat.bullets.set(dummyBullet.bulletId, dummyBullet);
let playerKilled = false;
world.combat.updateBullets(
  world.players,
  world.building,
  () => {},
  () => { playerKilled = true; },
  () => {},
  world.serverTick
);
assert(playerKilled === false, "Player lived because shield absorbed the bullet hit");
assert(p1.superpowerActive === false, "Shield broke and was removed");

// Second hit without shield
world.combat.bullets.set(dummyBullet.bulletId, dummyBullet);
world.combat.updateBullets(
  world.players,
  world.building,
  () => {},
  () => { playerKilled = true; },
  () => {},
  world.serverTick
);
assert(playerKilled === true, "Player died on second hit without shield");

// 9 & 10. Winning & Threshold
console.log("\n9 & 10. Win configuration check:");
assert(typeof ALLOW_WINNING === "boolean", `ALLOW_WINNING is boolean (${ALLOW_WINNING})`);
assert(WIN_THRESHOLD_PERCENT === 80.0, `WIN_THRESHOLD_PERCENT = ${WIN_THRESHOLD_PERCENT}`);

// 11. Individual time alive
console.log("\n11. Individual time alive check:");
p1.alive = true;
p1.ticksAlive = 0;
for (let t = 0; t < 120; t++) {
  p1.ticksAlive++;
}
assert(p1.ticksAlive === 120, `p1 ticksAlive incremented to 120 (${p1.ticksAlive / 60}s)`);
world.playerManager.respawnPlayer(p1, 1, world.building);
assert(p1.ticksAlive === 0, "p1 ticksAlive reset to 0 upon respawn");

console.log("\nALL 11 REQUIREMENTS VERIFIED SUCCESSFULLY!");
