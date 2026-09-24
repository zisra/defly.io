import { BuildingManager } from "../server/game/building";
import type { Player, Line, Zone } from "../server/constants/types";

function createDummyPlayer(id: number): Player {
  return {
    playerId: id,
    username: `Player${id}`,
    x: 100,
    y: 100,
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
    skills: [0, 0, 0, 0, 80, 0, 0], // build distance skill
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

async function runTests() {
  console.log("=== Testing User Zone Submergence and Map Zone Overlap ===");
  const bm = new BuildingManager();
  const player = createDummyPlayer(2);

  const broadcastPackets: ArrayBuffer[] = [];
  const broadcast = (buf: ArrayBuffer) => {
    broadcastPackets.push(buf);
  };
  const scores: { points: number; xp: number }[] = [];
  const onScoreEarned = (pid: number, pts: number, xp: number) => {
    scores.push({ points: pts, xp });
  };

  // 1. User builds an inner triangle: A(10,10), B(20,10), C(15,20)
  const d1 = { dotId: 101, ownerId: 2, x: 10, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d2 = { dotId: 102, ownerId: 2, x: 20, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d3 = { dotId: 103, ownerId: 2, x: 15, y: 20, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  bm.dots.set(d1.dotId, d1);
  bm.dots.set(d2.dotId, d2);
  bm.dots.set(d3.dotId, d3);

  const l1: Line = { lineId: 201, ownerId: 2, dot1Id: 101, dot2Id: 102, leftZoneId: 0, rightZoneId: 0 };
  const l2: Line = { lineId: 202, ownerId: 2, dot1Id: 102, dot2Id: 103, leftZoneId: 0, rightZoneId: 0 };
  const l3: Line = { lineId: 203, ownerId: 2, dot1Id: 103, dot2Id: 101, leftZoneId: 0, rightZoneId: 0 };
  bm.lines.set(l1.lineId, l1);
  bm.lines.set(l2.lineId, l2);
  bm.lines.set(l3.lineId, l3);

  // Trigger cycle for inner triangle (simulate connecting l3)
  (bm as any).checkForCycles(player, 103, 101, l3, broadcast, onScoreEarned);

  console.log(`Inner zone created. Active zones count: ${bm.zones.size}`);
  if (bm.zones.size !== 1) throw new Error("Expected 1 active zone for inner triangle");
  const innerZoneId = Array.from(bm.zones.keys())[0];

  // 2. User builds an outer triangle enclosing the inner triangle: D(0,0), E(40,0), F(20,40)
  const d4 = { dotId: 104, ownerId: 2, x: 0, y: 0, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d5 = { dotId: 105, ownerId: 2, x: 40, y: 0, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d6 = { dotId: 106, ownerId: 2, x: 20, y: 40, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  bm.dots.set(d4.dotId, d4);
  bm.dots.set(d5.dotId, d5);
  bm.dots.set(d6.dotId, d6);

  const l4: Line = { lineId: 204, ownerId: 2, dot1Id: 104, dot2Id: 105, leftZoneId: 0, rightZoneId: 0 };
  const l5: Line = { lineId: 205, ownerId: 2, dot1Id: 105, dot2Id: 106, leftZoneId: 0, rightZoneId: 0 };
  const l6: Line = { lineId: 206, ownerId: 2, dot1Id: 106, dot2Id: 104, leftZoneId: 0, rightZoneId: 0 };
  bm.lines.set(l4.lineId, l4);
  bm.lines.set(l5.lineId, l5);
  bm.lines.set(l6.lineId, l6);

  (bm as any).checkForCycles(player, 106, 104, l6, broadcast, onScoreEarned);

  console.log(`After building enclosing outer zone:`);
  console.log(`  Active zones count: ${bm.zones.size}`);
  console.log(`  Submerged zones count: ${bm.submergedZones.size}`);

  if (bm.zones.size !== 1) throw new Error("Expected only 1 active zone (outer), no overlap!");
  if (bm.submergedZones.size !== 1) throw new Error("Expected 1 submerged zone (inner)");
  if (!bm.submergedZones.has(innerZoneId)) throw new Error("Expected inner zone to be in submergedZones");

  // 3. User destroys an outer dot (d6)
  console.log(`Destroying outer dot d6 (dotId: 106)...`);
  bm.destroyDot(106, broadcast);

  console.log(`After destroying outer dot:`);
  console.log(`  Active zones count: ${bm.zones.size}`);
  console.log(`  Submerged zones count: ${bm.submergedZones.size}`);

  if (bm.zones.size !== 1 || !bm.zones.has(innerZoneId)) {
    throw new Error("Expected inner zone to be revived to active zones!");
  }
  if (bm.submergedZones.size !== 0) {
    throw new Error("Expected submerged zones to be 0 after inner zone revival!");
  }

  // 4. Test building inner zone when outer zone already exists
  console.log(`Testing Case A: Inner zone built inside existing active outer zone...`);
  // Outer is now innerZone (101, 102, 103)
  // Build tiny inner triangle inside it: (14, 12), (16, 12), (15, 14)
  const d7 = { dotId: 107, ownerId: 2, x: 14, y: 12, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d8 = { dotId: 108, ownerId: 2, x: 16, y: 12, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const d9 = { dotId: 109, ownerId: 2, x: 15, y: 14, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  bm.dots.set(d7.dotId, d7);
  bm.dots.set(d8.dotId, d8);
  bm.dots.set(d9.dotId, d9);

  const l7: Line = { lineId: 207, ownerId: 2, dot1Id: 107, dot2Id: 108, leftZoneId: 0, rightZoneId: 0 };
  const l8: Line = { lineId: 208, ownerId: 2, dot1Id: 108, dot2Id: 109, leftZoneId: 0, rightZoneId: 0 };
  const l9: Line = { lineId: 209, ownerId: 2, dot1Id: 109, dot2Id: 107, leftZoneId: 0, rightZoneId: 0 };
  bm.lines.set(l7.lineId, l7);
  bm.lines.set(l8.lineId, l8);
  bm.lines.set(l9.lineId, l9);

  const prevBroadcastCount = broadcastPackets.length;
  (bm as any).checkForCycles(player, 109, 107, l9, broadcast, onScoreEarned);

  console.log(`After building inner zone inside existing outer zone:`);
  console.log(`  Active zones count: ${bm.zones.size}`);
  console.log(`  Submerged zones count: ${bm.submergedZones.size}`);
  if (bm.zones.size !== 1) throw new Error("Active zones should remain 1");
  if (bm.submergedZones.size !== 1) throw new Error("Submerged zones should be 1");
  if (broadcastPackets.length !== prevBroadcastCount) {
    throw new Error("No zone packet should be broadcast for newly submerged inner zone!");
  }

  // 5. Test Map Zones (ownerId === 1): Overlapping map zones must both remain active
  console.log(`Testing Map Zones (ownerId === 1): overlapping map zones must both stay active...`);
  const mapDots = [
    { dotId: 1, ownerId: 1, x: 0, y: 0, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 },
    { dotId: 2, ownerId: 1, x: 100, y: 0, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 },
    { dotId: 3, ownerId: 1, x: 100, y: 100, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 },
    { dotId: 4, ownerId: 1, x: 0, y: 100, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 },
  ];
  const mapLines = [
    { lineId: 1, ownerId: 1, dot1Id: 1, dot2Id: 2, leftZoneId: 1, rightZoneId: 0 },
    { lineId: 2, ownerId: 1, dot1Id: 2, dot2Id: 3, leftZoneId: 1, rightZoneId: 0 },
    { lineId: 3, ownerId: 1, dot1Id: 3, dot2Id: 4, leftZoneId: 1, rightZoneId: 0 },
    { lineId: 4, ownerId: 1, dot1Id: 4, dot2Id: 1, leftZoneId: 1, rightZoneId: 0 },
  ];
  const mapZone1: Zone = {
    zoneId: 1,
    ownerId: 1,
    areaScore: 10000,
    lines: [{ lineId: 1, side: 0 }, { lineId: 2, side: 0 }, { lineId: 3, side: 0 }, { lineId: 4, side: 0 }],
    dotIds: [1, 2, 3, 4],
    bounds: { minX: 0, maxX: 100, minY: 0, maxY: 100 },
  };
  const mapZone2: Zone = {
    zoneId: 2,
    ownerId: 1,
    areaScore: 2500,
    lines: [{ lineId: 1, side: 0 }, { lineId: 2, side: 0 }, { lineId: 3, side: 0 }, { lineId: 4, side: 0 }],
    dotIds: [1, 2, 3, 4],
    bounds: { minX: 10, maxX: 60, minY: 10, maxY: 60 },
  };

  const mapBm = new BuildingManager();
  mapBm.loadMapGeometry(mapDots, mapLines, [mapZone1, mapZone2]);

  console.log(`Map loaded: active zones = ${mapBm.zones.size}, submerged zones = ${mapBm.submergedZones.size}`);
  if (mapBm.zones.size !== 2) throw new Error("Expected both map zones to be active and overlapping!");
  if (mapBm.submergedZones.size !== 0) throw new Error("Map zones must never submerge each other!");

  // 6. Test regular player surrounds map zone -> map zone is submerged
  console.log(`\nTesting Regular Player Surrounds Map Zone...`);
  const bmSurround = new BuildingManager();
  const player2 = createDummyPlayer(2);

  // A small map zone: (20, 20), (30, 20), (25, 30)
  const md1 = { dotId: 1, ownerId: 1, x: 20, y: 20, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const md2 = { dotId: 2, ownerId: 1, x: 30, y: 20, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const md3 = { dotId: 3, ownerId: 1, x: 25, y: 30, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const ml1: Line = { lineId: 1, ownerId: 1, dot1Id: 1, dot2Id: 2, leftZoneId: 1, rightZoneId: 0 };
  const ml2: Line = { lineId: 2, ownerId: 1, dot1Id: 2, dot2Id: 3, leftZoneId: 1, rightZoneId: 0 };
  const ml3: Line = { lineId: 3, ownerId: 1, dot1Id: 3, dot2Id: 1, leftZoneId: 1, rightZoneId: 0 };
  const mz1: Zone = {
    zoneId: 1,
    ownerId: 1,
    areaScore: 50,
    lines: [{ lineId: 1, side: 0 }, { lineId: 2, side: 0 }, { lineId: 3, side: 0 }],
    dotIds: [1, 2, 3],
    bounds: { minX: 20, maxX: 30, minY: 20, maxY: 30 },
  };
  bmSurround.loadMapGeometry([md1, md2, md3], [ml1, ml2, ml3], [mz1]);

  console.log(`Before player building: active zones = ${bmSurround.zones.size}, submerged = ${bmSurround.submergedZones.size}`);
  if (bmSurround.zones.size !== 1) throw new Error("Expected 1 active map zone initially");

  // Player 2 builds a larger triangle surrounding the map zone: (10, 10), (40, 10), (25, 40)
  const pd1 = { dotId: 101, ownerId: 2, x: 10, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const pd2 = { dotId: 102, ownerId: 2, x: 40, y: 10, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  const pd3 = { dotId: 103, ownerId: 2, x: 25, y: 40, hp: 1, maxHP: 1, shieldAppear: 0, creationTick: 0 };
  bmSurround.dots.set(pd1.dotId, pd1);
  bmSurround.dots.set(pd2.dotId, pd2);
  bmSurround.dots.set(pd3.dotId, pd3);
  const pl1: Line = { lineId: 101, ownerId: 2, dot1Id: 101, dot2Id: 102, leftZoneId: 0, rightZoneId: 0 };
  const pl2: Line = { lineId: 102, ownerId: 2, dot1Id: 102, dot2Id: 103, leftZoneId: 0, rightZoneId: 0 };
  const pl3: Line = { lineId: 103, ownerId: 2, dot1Id: 103, dot2Id: 101, leftZoneId: 0, rightZoneId: 0 };
  bmSurround.lines.set(pl1.lineId, pl1);
  bmSurround.lines.set(pl2.lineId, pl2);
  bmSurround.lines.set(pl3.lineId, pl3);

  const surroundBroadcast: ArrayBuffer[] = [];
  (bmSurround as any).checkForCycles(player2, 103, 101, pl3, (b: ArrayBuffer) => surroundBroadcast.push(b), onScoreEarned);

  console.log(`After player surrounds map zone:`);
  console.log(`  Active zones = ${bmSurround.zones.size}`);
  console.log(`  Submerged zones = ${bmSurround.submergedZones.size}`);

  if (bmSurround.zones.size !== 1) throw new Error("Expected only player zone to be active!");
  if (bmSurround.submergedZones.size !== 1 || !bmSurround.submergedZones.has(1)) {
    throw new Error("Expected map zone 1 to be submerged when surrounded by regular player!");
  }

  // 7. Player 2's dot is destroyed -> map zone must be revived!
  console.log(`Destroying player dot pd3 (dotId: 103)...`);
  const destroyBroadcast: ArrayBuffer[] = [];
  bmSurround.destroyDot(103, (b: ArrayBuffer) => destroyBroadcast.push(b));

  console.log(`After player zone destroyed:`);
  console.log(`  Active zones = ${bmSurround.zones.size}`);
  console.log(`  Submerged zones = ${bmSurround.submergedZones.size}`);

  if (bmSurround.zones.size !== 1 || !bmSurround.zones.has(1)) {
    throw new Error("Expected map zone 1 to be revived after player zone destroyed!");
  }
  if (bmSurround.submergedZones.size !== 0) {
    throw new Error("Expected 0 submerged zones after revival!");
  }

  // Test player death (removePlayerGeometry with broadcast)
  // Re-surround map zone
  bmSurround.dots.set(pd3.dotId, pd3);
  bmSurround.lines.set(pl2.lineId, pl2);
  bmSurround.lines.set(pl3.lineId, pl3);
  (bmSurround as any).checkForCycles(player2, 103, 101, pl3, (b: ArrayBuffer) => {}, onScoreEarned);
  if (bmSurround.submergedZones.size !== 1) throw new Error("Expected map zone submerged again");

  console.log(`Player 2 dies (removePlayerGeometry)...`);
  const deathBroadcast: ArrayBuffer[] = [];
  bmSurround.removePlayerGeometry(player2.playerId, (b: ArrayBuffer) => deathBroadcast.push(b));
  console.log(`After player death: active zones = ${bmSurround.zones.size}, submerged = ${bmSurround.submergedZones.size}`);
  if (bmSurround.zones.size !== 1 || !bmSurround.zones.has(1)) {
    throw new Error("Expected map zone revived upon player death!");
  }

  // 8. Test Superpower 0..100 percentage packet scale
  console.log(`\nTesting Superpower Recharging Packet Scale...`);
  const { createSuperpowerUpdatePacket } = await import("../server/network/packets");
  const packetBuf = createSuperpowerUpdatePacket(100.0, false);
  const dv = new DataView(packetBuf);
  const receivedVal = dv.getFloat32(1, false);
  console.log(`createSuperpowerUpdatePacket(100.0) -> float32 at offset 1: ${receivedVal}`);
  if (receivedVal !== 100.0) {
    throw new Error(`Expected float32 to be 100.0, but got ${receivedVal}`);
  }

  console.log("ALL TESTS PASSED! PERFECT PARITY AND CORRECT BEHAVIOR VERIFIED!");
}

runTests().catch((e) => {
  console.error("Test failed:", e);
  process.exit(1);
});
