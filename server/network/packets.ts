import {
  ACCELERATION,
  BASE_PLAYER_SPEED,
  BULLET_RADIUS,
  BULLET_SPEED_BASE,
  CAMERA_HEIGHT,
  DOT_RADIUS,
  ENABLED_SUPERPOWERS,
  FRICTION,
  LENGTH_OF_LINE,
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  MAX_LINE_BASE,
  MAX_SPEED,
  PLAYER_SIZE,
  POSSIBLE_UPGRADES,
  SUPERPOWER_COOLDOWN,
  SUPERPOWER_DURATION,
  WALL_THICKNESS,
} from "../constants/game";
import {
  ClientOpcode,
  type Bullet,
  type Dot,
  type Line,
  type Player,
  ServerOpcode,
  SuperpowerType,
  type Zone,
} from "../constants/types";
import { parseString, writeString } from "../utils/strings";

// ==========================================
// CLIENT PACKET PARSERS
// ==========================================

export interface LoginData {
  username: string;
  sessionId: string;
  selectedSkin: number;
  gamesPlayed: number;
  badgeId: number;
}

export function parseLoginPacket(buffer: ArrayBuffer): LoginData | null {
  const view = new DataView(buffer);
  if (view.byteLength < 12 || view.getUint8(0) !== ClientOpcode.Handshake) {
    return null;
  }

  let offset = 1;
  const u1 = parseString(view, offset);
  offset = u1.nextOffset;

  const u2 = parseString(view, offset);
  offset = u2.nextOffset;

  const selectedSkin = view.getInt32(offset, false);
  offset += 4;

  const gamesPlayed = view.getInt32(offset, false);
  offset += 4;

  const badgeId = offset < view.byteLength ? view.getUint8(offset) : 0;

  return {
    username: u1.value || "Player",
    sessionId: u2.value || "local-session",
    selectedSkin: selectedSkin > 0 ? selectedSkin : 1,
    gamesPlayed,
    badgeId,
  };
}

export interface InputData {
  shooting: boolean;
  moving: boolean;
  superpowerActive: boolean;
  moveDirection: number;
  aimDirection: number;
  ping: number;
  aimDistance: number;
}

export function parseInputPacket(buffer: ArrayBuffer): InputData | null {
  const view = new DataView(buffer);
  if (view.byteLength < 16 || view.getUint8(0) !== ClientOpcode.Input) {
    return null;
  }

  const flags = view.getUint8(1);
  const moveDirection = view.getFloat32(2, false);
  const aimDirection = view.getFloat32(6, false);
  const ping = view.getInt16(10, false);
  const aimDistance = view.getFloat32(12, false);

  return {
    shooting: (flags & 1) !== 0,
    moving: (flags & 2) !== 0,
    superpowerActive: (flags & 4) !== 0,
    moveDirection,
    aimDirection,
    ping,
    aimDistance,
  };
}

export function parseRespawnPacket(
  buffer: ArrayBuffer,
): { skinId: number } | null {
  const view = new DataView(buffer);
  if (view.byteLength < 5 || view.getUint8(0) !== ClientOpcode.Respawn)
    return null;
  return { skinId: view.getInt32(1, false) };
}

export function parseUpgradePacket(
  buffer: ArrayBuffer,
): { skillIndex: number } | null {
  const view = new DataView(buffer);
  if (view.byteLength < 2 || view.getUint8(0) !== ClientOpcode.UpgradeSkill)
    return null;
  return { skillIndex: view.getUint8(1) };
}

export function parseSuperpowerSelect(
  buffer: ArrayBuffer,
): { superpowerId: number } | null {
  const view = new DataView(buffer);
  if (view.byteLength < 2 || view.getUint8(0) !== ClientOpcode.SelectSuperpower)
    return null;
  return { superpowerId: view.getUint8(1) };
}

export function parseSuperpowerUse(
  buffer: ArrayBuffer,
): { aimDirection: number; aimDistance: number } | null {
  const view = new DataView(buffer);
  if (view.byteLength < 9 || view.getUint8(0) !== ClientOpcode.UseSuperpower)
    return null;
  return {
    aimDirection: view.getFloat32(1, false),
    aimDistance: view.getFloat32(5, false),
  };
}

export function parseChatPacket(buffer: ArrayBuffer): { text: string } | null {
  const view = new DataView(buffer);
  if (view.byteLength < 2 || view.getUint8(0) !== ClientOpcode.ChatMessage)
    return null;
  const res = parseString(view, 1);
  return { text: res.value };
}

export function parseSpectatePacket(
  buffer: ArrayBuffer,
): { direction: number; targetPlayerId?: number } | null {
  const view = new DataView(buffer);
  if (view.byteLength < 2 || view.getUint8(0) !== ClientOpcode.SpectateTarget)
    return null;
  const direction = view.getUint8(1);
  const targetPlayerId =
    view.byteLength >= 6 ? view.getInt32(2, false) : undefined;
  return { direction, targetPlayerId };
}

// ==========================================
// SERVER PACKET BUILDERS
// ==========================================

export function createGameInitPacket(
  playerId: number,
  serverTick: number,
  spawnX: number,
  spawnY: number,
  mapWidth = MAP_WIDTH,
  mapHeight = MAP_HEIGHT,
  mapShape = MAP_SHAPE,
): ArrayBuffer {
  const spCount = ENABLED_SUPERPOWERS.length;
  // 83 base bytes + 7 upgrade caps + 1 count + spCount IDs + 1 count + 7*8 timers = 148 + spCount bytes
  const buf = new ArrayBuffer(148 + spCount);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.InitGame); // 2
  view.setInt32(1, playerId, false);
  view.setInt32(5, serverTick, false);
  view.setFloat32(9, mapWidth, false);
  view.setFloat32(13, mapHeight, false);
  view.setFloat32(17, PLAYER_SIZE, false);
  view.setFloat32(21, DOT_RADIUS, false);
  view.setFloat32(25, BULLET_RADIUS, false);
  view.setFloat32(29, BASE_PLAYER_SPEED, false); // QV
  view.setFloat32(33, WALL_THICKNESS, false); // dV
  view.setFloat32(37, MAX_SPEED, false); // fV
  view.setFloat32(41, ACCELERATION, false); // TV
  view.setFloat32(45, FRICTION, false); // $V
  view.setFloat32(49, 0.0, false);
  view.setFloat32(53, LENGTH_OF_LINE, false);
  view.setFloat32(57, MAX_LINE_BASE, false); // Nz (camera width = 70.0)
  view.setFloat32(61, CAMERA_HEIGHT, false); // zV (camera height = 40.0)
  view.setFloat32(65, spawnX, false);
  view.setFloat32(69, spawnY, false);
  view.setInt32(73, 0, false); // teamId (0 for FFA = no team, enables player color persistence)
  view.setInt32(77, mapShape, false); // 0 = Square, 1 = Circle, 2 = Hexagon
  view.setUint8(81, 1); // mapWallsFlag = 1 (Pz >= 1 locks owner 1 to gray 5066061 and enables wall sliding)
  view.setUint8(82, 0); // flags

  // Possible upgrades (7 skills)
  for (let i = 0; i < 7; i++) {
    view.setUint8(83 + i, POSSIBLE_UPGRADES[i]);
  }

  // Superpowers list (dynamic from ENABLED_SUPERPOWERS)
  view.setUint8(90, spCount);
  for (let i = 0; i < spCount; i++) {
    view.setUint8(91 + i, ENABLED_SUPERPOWERS[i]);
  }

  // Superpower durations and cooldowns (7 pairs of float32)
  let offset = 91 + spCount;
  view.setUint8(offset++, 7);
  for (let i = 0; i < 7; i++) {
    const spType = i as SuperpowerType;
    view.setFloat32(offset, SUPERPOWER_DURATION[spType], false);
    offset += 4;
    view.setFloat32(offset, SUPERPOWER_COOLDOWN[spType], false);
    offset += 4;
  }

  return buf;
}

export function createTickPacket(
  serverTick: number,
  players: Player[],
): ArrayBuffer {
  const alivePlayers = players.filter((p) => p.alive);
  const count = alivePlayers.length;
  const buf = new ArrayBuffer(7 + count * 25);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.Tick); // 4
  view.setInt32(1, serverTick, false);
  view.setInt16(5, count, false);

  let offset = 7;
  for (const p of alivePlayers) {
    view.setInt32(offset, p.playerId, false);
    offset += 4;
    view.setFloat32(offset, p.x, false);
    offset += 4;
    view.setFloat32(offset, p.y, false);
    offset += 4;
    view.setFloat32(offset, p.sx, false);
    offset += 4;
    view.setFloat32(offset, p.sy, false);
    offset += 4;
    view.setFloat32(offset, p.rotation, false);
    offset += 4;
    // Superpower: 255 = none, 3 = shield active sprite
    const spValue =
      p.superpowerActive && p.selectedSuperpower === SuperpowerType.Shield
        ? 3
        : 255;
    view.setUint8(offset++, spValue);
  }

  return buf;
}

export function createPlayerMetadataPacket(p: Player): ArrayBuffer {
  const strLen = Math.min(p.username.length, 255);
  // 1 (opcode) + 4 (id) + (1 + 2*strLen) + 4 (skin) + 4 (team) + 1 (badge)
  const buf = new ArrayBuffer(1 + 4 + (1 + strLen * 2) + 4 + 4 + 1);
  const view = new DataView(buf);

  let offset = 0;
  view.setUint8(offset++, ServerOpcode.PlayerMetadata); // 29
  view.setInt32(offset, p.playerId, false);
  offset += 4;

  offset = writeString(view, offset, p.username);
  view.setInt32(offset, p.skin, false);
  offset += 4;
  view.setInt32(offset, -1, false); // teamId (-1 for FFA = no team, enables player color persistence)
  offset += 4;
  view.setUint8(offset, p.badge);

  return buf;
}

export function createDotPacket(dot: Dot): ArrayBuffer {
  const buf = new ArrayBuffer(27);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.DotCreated); // 6
  view.setInt32(1, dot.dotId, false);
  view.setInt32(5, dot.ownerId, false);
  view.setFloat32(9, dot.x, false);
  view.setFloat32(13, dot.y, false);
  view.setUint8(17, dot.hp);
  view.setUint8(18, dot.maxHP);
  view.setFloat32(19, dot.shieldAppear, false);
  view.setInt32(23, dot.creationTick, false);

  return buf;
}

export function createBatchDotsPacket(dots: Dot[]): ArrayBuffer {
  const count = dots.length;
  const buf = new ArrayBuffer(3 + count * 26);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.BatchDotsCreated); // 49
  view.setInt16(1, count, false);

  let offset = 3;
  for (const d of dots) {
    view.setInt32(offset, d.dotId, false);
    offset += 4;
    view.setInt32(offset, d.ownerId, false);
    offset += 4;
    view.setFloat32(offset, d.x, false);
    offset += 4;
    view.setFloat32(offset, d.y, false);
    offset += 4;
    view.setUint8(offset++, d.hp);
    view.setUint8(offset++, d.maxHP);
    view.setFloat32(offset, d.shieldAppear, false);
    offset += 4;
    view.setInt32(offset, d.creationTick, false);
    offset += 4;
  }

  return buf;
}

export function createLinePacket(line: Line): ArrayBuffer {
  const buf = new ArrayBuffer(25);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.LineCreated); // 7
  view.setInt32(1, line.lineId, false);
  view.setInt32(5, line.ownerId, false);
  view.setInt32(9, line.dot1Id, false);
  view.setInt32(13, line.dot2Id, false);
  view.setInt32(17, line.leftZoneId, false);
  view.setInt32(21, line.rightZoneId, false);

  return buf;
}

export function createBatchLinesPacket(lines: Line[]): ArrayBuffer {
  const count = lines.length;
  const buf = new ArrayBuffer(3 + count * 24);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.BatchLinesCreated); // 50
  view.setInt16(1, count, false);

  let offset = 3;
  for (const l of lines) {
    view.setInt32(offset, l.lineId, false);
    offset += 4;
    view.setInt32(offset, l.ownerId, false);
    offset += 4;
    view.setInt32(offset, l.dot1Id, false);
    offset += 4;
    view.setInt32(offset, l.dot2Id, false);
    offset += 4;
    view.setInt32(offset, l.leftZoneId, false);
    offset += 4;
    view.setInt32(offset, l.rightZoneId, false);
    offset += 4;
  }

  return buf;
}

export function createZonePacket(zone: Zone, isAnimated = true): ArrayBuffer {
  const lineCount = zone.lines.length;
  let totalBytes = 15 + lineCount * 5;

  if (zone.dotIds && zone.dotIds.length > 0) {
    totalBytes += 2 + zone.dotIds.length * 4;
    if (zone.bounds) {
      totalBytes += 16;
    }
  }

  const buf = new ArrayBuffer(totalBytes);
  const view = new DataView(buf);

  view.setUint8(
    0,
    isAnimated
      ? ServerOpcode.ZoneCreatedAnimated
      : ServerOpcode.ZoneCreatedStatic,
  );
  view.setInt32(1, zone.zoneId, false);
  view.setInt32(5, zone.ownerId, false);
  view.setFloat32(9, zone.areaScore, false);
  view.setInt16(13, lineCount, false);

  let offset = 15;
  for (const li of zone.lines) {
    view.setInt32(offset, li.lineId, false);
    offset += 4;
    view.setUint8(offset++, li.side);
  }

  if (zone.dotIds && zone.dotIds.length > 0) {
    view.setInt16(offset, zone.dotIds.length, false);
    offset += 2;
    for (const dId of zone.dotIds) {
      view.setInt32(offset, dId, false);
      offset += 4;
    }
    if (zone.bounds) {
      view.setFloat32(offset, zone.bounds.minX, false);
      offset += 4;
      view.setFloat32(offset, zone.bounds.maxX, false);
      offset += 4;
      view.setFloat32(offset, zone.bounds.minY, false);
      offset += 4;
      view.setFloat32(offset, zone.bounds.maxY, false);
      offset += 4;
    }
  }

  return buf;
}

export function createDotDestroyedPacket(
  dotId: number,
  bulletId = 0,
  ownerId = 0,
  x = 0,
  y = 0,
): ArrayBuffer {
  const buf = new ArrayBuffer(21);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.DotDestroyed); // 9
  view.setInt32(1, dotId, false);
  view.setInt32(5, bulletId, false);
  view.setInt32(9, ownerId, false);
  view.setFloat32(13, x, false);
  view.setFloat32(17, y, false);

  return buf;
}

export function createPlayerDeathPacket(
  victimId: number,
  cause: number,
  killerId = 0,
  scoreDelta = 50.0,
  secondaryKillerId = 0,
): ArrayBuffer {
  const buf = new ArrayBuffer(18);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.PlayerDeath); // 10
  view.setInt32(1, victimId, false);
  view.setUint8(5, cause);
  view.setInt32(6, killerId, false);
  view.setFloat32(10, scoreDelta, false);
  view.setInt32(14, secondaryKillerId, false);

  return buf;
}

export function createLeaderboardPacket(
  playerCount: number,
  myRank: number,
  myPoints: number,
  myMapControlArea: number,
  topEntries: { id: number; points: number }[],
): ArrayBuffer {
  const count = Math.min(topEntries.length, 10);
  const buf = new ArrayBuffer(22 + count * 8);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.Leaderboard); // 11
  view.setInt16(1, playerCount, false);
  view.setInt16(3, myRank, false);
  view.setInt32(5, myPoints, false);
  view.setFloat32(9, myMapControlArea, false);

  // Bytes 13..20: Reserved
  for (let i = 13; i < 21; i++) {
    view.setUint8(i, 0);
  }

  view.setUint8(21, count);
  let offset = 22;
  for (let i = 0; i < count; i++) {
    view.setInt32(offset, topEntries[i].id, false);
    offset += 4;
    view.setInt32(offset, topEntries[i].points, false);
    offset += 4;
  }

  return buf;
}

export function createActiveAnchorDotPacket(dotId: number): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.ActiveAnchorDot); // 12
  view.setInt32(1, dotId, false);

  return buf;
}

export function createBulletSpawnPacket(
  bullet: Bullet,
  recipientTick?: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(37);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.BulletSpawn); // 13
  view.setInt32(
    1,
    recipientTick !== undefined ? recipientTick : bullet.initialTurn,
    false,
  );
  view.setInt32(5, bullet.bulletId, false);
  view.setInt32(9, bullet.ownerId, false);
  view.setInt32(13, bullet.creatorId, false);
  view.setFloat32(17, bullet.x, false);
  view.setFloat32(21, bullet.y, false);
  view.setFloat32(25, bullet.sx, false);
  view.setFloat32(29, bullet.sy, false);
  view.setInt32(33, bullet.lifetime, false);

  return buf;
}

export function createBulletRemovePacket(bulletId: number): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.BulletRemove); // 14
  view.setInt32(1, bulletId, false);

  return buf;
}

export function createZoneRemovePacket(
  zoneId: number,
  isFast = false,
): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);

  view.setUint8(
    0,
    isFast ? ServerOpcode.ZoneRemoveStatic : ServerOpcode.ZoneRemoveAnimated,
  );
  view.setInt32(1, zoneId, false);

  return buf;
}

export function createPlayerLevelSyncPacket(
  level: number,
  xpProgress: number,
  upgradePoints: number,
  skills: [number, number, number, number, number, number, number],
): ArrayBuffer {
  const buf = new ArrayBuffer(14);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.PlayerLevelSync); // 21
  view.setUint8(1, Math.min(level, 32));
  view.setFloat32(2, Math.max(0.0, Math.min(1.0, xpProgress)), false);
  view.setUint8(6, upgradePoints);

  for (let i = 0; i < 7; i++) {
    view.setUint8(7 + i, skills[i]);
  }

  return buf;
}

export function createDotDamagedPacket(
  dotId: number,
  bulletId = 0,
): ArrayBuffer {
  const buf = new ArrayBuffer(9);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.DotDamaged); // 22
  view.setInt32(1, dotId, false);
  view.setInt32(5, bulletId, false);

  return buf;
}

export function createSuperpowerPromptPacket(): ArrayBuffer {
  const buf = new ArrayBuffer(1);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.SuperpowerPrompt); // 23
  return buf;
}

export function createSuperpowerUpdatePacket(
  chargePercent: number,
  isActive: boolean,
): ArrayBuffer {
  const buf = new ArrayBuffer(6);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.SuperpowerCharge); // 24
  view.setFloat32(1, Math.max(0.0, Math.min(100.0, chargePercent)), false);
  view.setUint8(5, isActive ? 1 : 0);

  return buf;
}

export function createMinimapScanlinesPacket(
  playerId: number,
  spans: { y: number; x1: number; x2: number }[],
): ArrayBuffer {
  const buf = new ArrayBuffer(5 + spans.length * 3);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.MinimapScanlines); // 31
  view.setInt32(1, playerId, false);

  let offset = 5;
  for (const s of spans) {
    view.setUint8(offset++, s.y);
    view.setUint8(offset++, s.x1);
    view.setUint8(offset++, s.x2);
  }

  return buf;
}

export function createGameOverStatsPacket(
  mapControlled: number,
  finalScore: number,
  coinsEarned: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(18);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.GameOverStats); // 34
  view.setUint8(1, 0);
  view.setFloat32(2, mapControlled, false);
  view.setFloat32(6, finalScore, false);
  view.setFloat32(10, coinsEarned, false);
  view.setFloat32(14, 0.0, false);

  return buf;
}

export function createGameWonPacket(restartTicks = 600): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.GameWonCelebration); // 40
  view.setInt32(1, restartTicks, false);

  return buf;
}

export function createChatMessagePacket(
  senderId: number,
  message: string,
): ArrayBuffer {
  const strLen = Math.min(message.length, 255);
  const buf = new ArrayBuffer(5 + 1 + strLen * 2);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.ChatMessage); // 41
  view.setInt32(1, senderId, false);
  writeString(view, 5, message);

  return buf;
}

export function createBuildingErrorPacket(errorCode: number): ArrayBuffer {
  const buf = new ArrayBuffer(2);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.BuildingError); // 5
  view.setUint8(1, errorCode);

  return buf;
}

export function createPlayerTerritoryWipePacket(playerId: number): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.PlayerTerritoryWipe); // 52
  view.setInt32(1, playerId, false);

  return buf;
}

export function createMapDominancePacket(playerId: number): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);

  view.setUint8(0, ServerOpcode.MapDominance80); // 54
  view.setInt32(1, playerId, false);

  return buf;
}

export function createPongPacket(): ArrayBuffer {
  return new Uint8Array([ServerOpcode.Pong]).buffer; // 99
}

export function createTeleportEffectPacket(
  playerId: number,
  targetX: number,
  targetY: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(13);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.TeleportEffect); // 27
  view.setInt32(1, playerId, false);
  view.setFloat32(5, targetX, false);
  view.setFloat32(9, targetY, false);
  return buf;
}

export function createFlashbangEffectPacket(
  playerId: number,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(21);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.FlashbangEffect); // 26
  view.setInt32(1, playerId, false);
  view.setFloat32(5, startX, false);
  view.setFloat32(9, startY, false);
  view.setFloat32(13, targetX, false);
  view.setFloat32(17, targetY, false);
  return buf;
}

export function createGrenadeEffectPacket(
  playerId: number,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(21);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.GrenadeEffect); // 53
  view.setInt32(1, playerId, false);
  view.setFloat32(5, startX, false);
  view.setFloat32(9, startY, false);
  view.setFloat32(13, targetX, false);
  view.setFloat32(17, targetY, false);
  return buf;
}

export function createEmpEffectPacket(
  playerId: number,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(21);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.EmpEffect); // 43
  view.setInt32(1, playerId, false);
  view.setFloat32(5, startX, false);
  view.setFloat32(9, startY, false);
  view.setFloat32(13, targetX, false);
  view.setFloat32(17, targetY, false);
  return buf;
}

export function createPlayerDisguisePacket(
  playerId: number,
  copyFromPlayerId: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(9);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.PlayerDisguise); // 25
  view.setInt32(1, playerId, false);
  view.setInt32(5, copyFromPlayerId, false);
  return buf;
}

export function createSpectateTargetPacket(
  targetPlayerId: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.SpectateTarget); // 28
  view.setInt32(1, targetPlayerId, false);
  return buf;
}

export function createDotRepairedPacket(
  dotId: number,
  maxHP = 1,
  shieldAppear = 0,
): ArrayBuffer {
  const buf = new ArrayBuffer(10);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.DotRepaired); // 30
  view.setInt32(1, dotId, false);
  view.setUint8(5, maxHP);
  view.setFloat32(6, shieldAppear, false);
  return buf;
}

export function createWinThresholdPacket(holderPlayerId: number): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.MapDominance80); // 54
  view.setInt32(1, holderPlayerId, false);
  return buf;
}

export function createSystemAlertPacket(text: string): ArrayBuffer {
  const strBytes = new TextEncoder().encode(text);
  const strLen = strBytes.length;
  // 1 (opcode) + 4 (senderId: -2 for system alert banner) + (1 + 2*strLen)
  const buf = new ArrayBuffer(1 + 4 + 1 + strLen * 2);
  const view = new DataView(buf);
  let offset = 0;
  view.setUint8(offset++, ServerOpcode.ChatMessage); // 41
  view.setInt32(offset, -2, false); // -2 triggers showAlert(text, 5000) on client!
  offset += 4;
  view.setUint8(offset++, strLen);
  for (let i = 0; i < strLen; i++) {
    view.setUint16(offset, strBytes[i], true); // little-endian utf16
    offset += 2;
  }
  return buf;
}

export function createMapUnavailablePacket(): ArrayBuffer {
  const buf = new ArrayBuffer(1);
  new DataView(buf).setUint8(0, ServerOpcode.MapUnavailable); // 1
  return buf;
}

export function createInputAckPacket(): ArrayBuffer {
  const buf = new ArrayBuffer(1);
  new DataView(buf).setUint8(0, ServerOpcode.InputAck); // 3
  return buf;
}

export function createRespawnLevelPacket(level: number): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.RespawnLevel); // 47
  view.setInt32(1, level, false);
  return buf;
}

export function createInactivityKickPacket(): ArrayBuffer {
  const buf = new ArrayBuffer(1);
  new DataView(buf).setUint8(0, ServerOpcode.InactivityKick); // 98
  return buf;
}

export function createMinimapSnapshotAllPacket(
  spans: { ownerId: number; y: number; x1: number; x2: number }[],
): ArrayBuffer {
  const buf = new ArrayBuffer(1 + spans.length * 7);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.MinimapSnapshotAll); // 37
  let offset = 1;
  for (const s of spans) {
    view.setInt32(offset, s.ownerId, false);
    offset += 4;
    view.setUint8(offset++, s.y);
    view.setUint8(offset++, s.x1);
    view.setUint8(offset++, s.x2);
  }
  return buf;
}

export function createMinimapSnapshotSinglePacket(
  spans: { y: number; x1: number; x2: number }[],
): ArrayBuffer {
  const buf = new ArrayBuffer(1 + spans.length * 3);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.MinimapSnapshotSingle); // 36
  let offset = 1;
  for (const s of spans) {
    view.setUint8(offset++, s.y);
    view.setUint8(offset++, s.x1);
    view.setUint8(offset++, s.x2);
  }
  return buf;
}

export function createSpawnLosePacket(): ArrayBuffer {
  const buf = new ArrayBuffer(1);
  new DataView(buf).setUint8(0, ServerOpcode.SpawnLose); // 55
  return buf;
}

export function createKothCoordinatesPacket(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(17);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.KothCoordinates); // 56
  view.setFloat32(1, x1, false);
  view.setFloat32(5, y1, false);
  view.setFloat32(9, x2, false);
  view.setFloat32(13, y2, false);
  return buf;
}

export function createSpectatorTargetAimPacket(
  targetPlayerId: number,
  aimDirection: number,
  aimDistance: number,
  shooting: boolean,
  reticleX = NaN,
  reticleY = NaN,
): ArrayBuffer {
  const buf = new ArrayBuffer(22);
  const view = new DataView(buf);
  view.setUint8(0, ServerOpcode.SpectatorAim); // 58
  view.setInt32(1, targetPlayerId, false);
  view.setFloat32(5, aimDirection, false);
  view.setFloat32(9, aimDistance, false);
  view.setUint8(13, shooting ? 1 : 0);
  view.setFloat32(14, reticleX, false);
  view.setFloat32(18, reticleY, false);
  return buf;
}



