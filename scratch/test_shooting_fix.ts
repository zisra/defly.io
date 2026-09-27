import { GameWorld } from "../server/game/world";
import { createBulletSpawnPacket } from "../server/network/packets";
import { Bullet } from "../server/constants/types";
import { BULLET_LIFETIME, calculateReloadTicks } from "../server/constants/game";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error("Assertion failed: " + msg);
  console.log("  [PASS] " + msg);
}

console.log("=== TESTING SHOOTING FIX & BUILD RANGE TOUCH ===");

// 1. Packet encoding test
console.log("\n1. Packet encoding test:");
const dummyBullet: Bullet = {
  bulletId: 1001,
  ownerId: 2,
  creatorId: 2,
  initialTurn: 50,
  x: 10,
  y: 10,
  sx: 20,
  sy: 0,
  lifetime: 60,
};

const packetDefault = createBulletSpawnPacket(dummyBullet);
const viewDefault = new DataView(packetDefault);
assert(viewDefault.getInt32(1) === 50, "Default uses bullet.initialTurn (50)");

const packetCustom = createBulletSpawnPacket(dummyBullet, 350);
const viewCustom = new DataView(packetCustom);
assert(viewCustom.getInt32(1) === 350, "Custom uses recipientTick (350)");

// 2. Client bullet lifetime simulation over time
console.log("\n2. Client lifetime simulation over 10 seconds of life:");
const world = new GameWorld();
const player = world.playerManager.createPlayer(2, "TestPlayer", "s1", 1, 0, 0);
world.players.set(player.playerId, player);

// Simulate player alive for 300 ticks (5 seconds)
player.ticksAlive = 300;
player.shooting = true;
world.serverTick = 300;

let capturedPackets: ArrayBuffer[] = [];
const mockWs: any = {
  readyState: 1,
  send: (buf: Buffer) => {
    capturedPackets.push(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  },
};
world.wsToPlayer.set(mockWs, player);

world.combat.handlePlayerShooting(
  player,
  world.serverTick,
  () => {},
  world.players,
  (b) => world.broadcastBulletSpawn(b)
);

assert(capturedPackets.length === 1, "Bullet spawn packet was broadcast");
const shotView = new DataView(capturedPackets[0]);
const v = shotView.getInt32(1);
const clientLz = player.ticksAlive; // Client's lz matches player.ticksAlive
const h = clientLz - v;
assert(v === 300, `Packet initialTurn = ${v} matches player.ticksAlive (300)`);
assert(h === 0, `client delay h = lz - V = ${h} (exactly 0 ticks delay!)`);
const lifetime = shotView.getInt32(33);
const remainingLifetimeAfterClientEv = lifetime - h;
assert(remainingLifetimeAfterClientEv === BULLET_LIFETIME, `Client retains full lifetime: ${remainingLifetimeAfterClientEv} ticks!`);

// 3. Continuous shooting test
console.log("\n3. Continuous shooting over multiple reloads:");
const reloadDelay = calculateReloadTicks(player.skills[3]);
for (let t = 0; t < 5; t++) {
  world.serverTick += reloadDelay;
  player.ticksAlive += reloadDelay;
  capturedPackets = [];
  world.combat.handlePlayerShooting(
    player,
    world.serverTick,
    () => {},
    world.players,
    (b) => world.broadcastBulletSpawn(b)
  );
  assert(capturedPackets.length === 1, `Shot ${t + 1} succeeded at serverTick ${world.serverTick}`);
  const sv = new DataView(capturedPackets[0]);
  const delay = player.ticksAlive - sv.getInt32(1);
  assert(delay === 0, `Shot ${t + 1} has 0 client delay`);
}

// 4. Build Range Touching test
console.log("\n4. Build range touching dot test:");
// Player at (10, 10), aimDirection = 0 (right)
player.x = 10;
player.y = 10;
player.aimDirection = 0;
// Skill 4 = 8 -> buildDistance = 4.0
player.skills[4] = 8;
// Fully extended aimDistance = 5.0 -> offset = min(5.0, 4.0) = 4.0
player.aimDistance = 5.0;

// Friendly dot placed at (14, 10)
const dot = world.building.createNewDot(player.playerId, 14, 10, 0, 0, world.serverTick);
world.building.dots.set(dot.dotId, dot);

// Player helicopter body at (10, 10) is 4.0 units away from dot (NOT touching by body)
const distBody = Math.hypot(player.x - dot.x, player.y - dot.y);
assert(distBody === 4.0, "Player body is 4 units away from dot");

// Reticle is at (14, 10), exactly on the dot!
let anchorPacketSent = false;
player.activeAnchorDotId = null;
world.building.checkPlayerPassOverDots(
  player,
  () => {},
  (buf) => {
    const dv = new DataView(buf);
    if (dv.getUint8(0) === 12 && dv.getInt32(1) === dot.dotId) {
      anchorPacketSent = true;
    }
  },
  () => {}
);

assert(player.activeAnchorDotId === dot.dotId, `Player successfully anchored to dot via fully extended build range!`);
assert(anchorPacketSent === true, "ActiveAnchorDot packet was sent to player");

// Partially extended test: aimDistance = 2.0 -> reticle at (12, 10)
player.activeAnchorDotId = null;
player.aimDistance = 2.0;
const dot2 = world.building.createNewDot(player.playerId, 12, 10, 0, 0, world.serverTick);
world.building.dots.set(dot2.dotId, dot2);

world.building.checkPlayerPassOverDots(
  player,
  () => {},
  () => {},
  () => {}
);
assert(player.activeAnchorDotId === dot2.dotId, `Player successfully anchored to dot via partially extended build range!`);

// Copter body directly on dot, but build range extended away:
// Player at (10, 10), reticle extended to (14, 10)
player.activeAnchorDotId = null;
player.aimDistance = 5.0; // reticle at (14, 10)
const dotUnderCopter = world.building.createNewDot(player.playerId, 10, 10, 0, 0, world.serverTick);
world.building.dots.set(dotUnderCopter.dotId, dotUnderCopter);

world.building.checkPlayerPassOverDots(
  player,
  () => {},
  () => {},
  () => {}
);
assert(player.activeAnchorDotId === dot.dotId, "Player anchored to dot at (14, 10) where build range is, NOT dot under copter at (10, 10)");

console.log("\nALL TESTS PASSED SUCCESSFULLY!");
