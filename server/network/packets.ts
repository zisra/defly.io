import type { WebSocket } from "ws";
import {
  BULLET_COOLDOWN,
  COLLISION_RADIUS,
  DOT_HP,
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  PLAYER_SIZE,
  SUPERPOWER_COOLDOWN,
  SUPERPOWER_DURATION,
} from "../constants/game";
import {
  Opcode,
  SuperpowerType,
  type Player,
  type PlayerPlus,
} from "../constants/types";
import { dots, lines, spawnBullet, updateBullets } from "../game/geometry";
import { parseString, writeString } from "../utils/strings";
import { mapFile } from "../mapFiles";

export function sendKoth(ws: WebSocket): void {
  const koth = mapFile.koth;

  if (
    koth?.x1 !== undefined &&
    koth?.x2 !== undefined &&
    koth?.y1 !== undefined &&
    koth?.y2 !== undefined
  ) {
    const buf = new ArrayBuffer(1 + 4 + 4 + 4 + 4);
    const dv = new DataView(buf);
    dv.setUint8(0, Opcode.KothCreate);
    dv.setFloat32(1, koth.x1);
    dv.setFloat32(5, koth.y1);
    dv.setFloat32(9, koth.x2);
    dv.setFloat32(13, koth.y2);

    ws.send(buf);
  }
}

export function sendAllDots(ws: WebSocket): void {
  if (dots.length === 0) return;
  const n = dots.length;
  const buf = new ArrayBuffer(1 + 2 + n * 26);
  const dv = new DataView(buf);
  dv.setUint8(0, Opcode.DotCreate); // 49
  dv.setInt16(1, n);
  let o = 3;

  for (const d of dots) {
    dv.setInt32(o, d.id);
    o += 4;
    dv.setInt32(o, d.owner);
    o += 4;
    dv.setFloat32(o, d.x);
    o += 4;
    dv.setFloat32(o, d.y);
    o += 4;
    dv.setUint8(o++, DOT_HP);
    dv.setUint8(o++, DOT_HP);
    dv.setFloat32(o, 0);
    o += 4;
    dv.setInt32(o, d.creationTick);
    o += 4;
  }
  ws.send(buf);
}

export function sendAllLines(ws: WebSocket): void {
  if (lines.length === 0) return;
  const n = lines.length;
  const buf = new ArrayBuffer(1 + 2 + n * 24);
  const dv = new DataView(buf);
  dv.setUint8(0, Opcode.LineCreate); // 50
  dv.setInt16(1, n);
  let o = 3;

  for (const l of lines) {
    dv.setInt32(o, l.id);
    o += 4;
    dv.setInt32(o, l.owner);
    o += 4;
    dv.setInt32(o, l.a);
    o += 4;
    dv.setInt32(o, l.b);
    o += 4;
    dv.setInt32(o, 0);
    o += 4; // left zone
    dv.setInt32(o, 0);
    o += 4; // right zone
  }
  ws.send(buf);
}

export function broadcastPacket(
  ab: ArrayBuffer,
  clients: Map<any, PlayerPlus>,
): void {
  const raw = Buffer.from(ab);
  for (const [ws] of clients) {
    if (ws.readyState === 1) {
      // WebSocket.OPEN
      ws.send(raw);
    }
  }
}

export function sendTickPacket(
  clients: Map<any, PlayerPlus>,
  serverTick: number,
  stepPlayerFn: (
    p: PlayerPlus,
    broadcastFn: (buf: ArrayBuffer) => void,
  ) => void,
  handlePlayerCollisionsFn: (broadcastFn: (buf: ArrayBuffer) => void) => void,
): void {
  const broadcastFn = (buf: ArrayBuffer) => broadcastPacket(buf, clients);

  for (const p of clients.values()) stepPlayerFn(p, broadcastFn);
  handlePlayerCollisionsFn(broadcastFn);
  // NEW: update bullets each tick using the clients map
  updateBullets(broadcastFn, clients);

  const alive = [...clients.values()].filter((p) => !p.dead);
  const count = alive.length;
  const buf = new ArrayBuffer(1 + 4 + 2 + count * 25);
  const dv = new DataView(buf);
  let off = 0;
  dv.setUint8(off++, Opcode.Tick);
  dv.setInt32(off, serverTick);
  off += 4;
  dv.setInt16(off, count);
  off += 2;
  for (const p of alive) {
    dv.setInt32(off, p.playerId);
    off += 4;
    dv.setFloat32(off, p.x);
    off += 4;
    dv.setFloat32(off, p.y);
    off += 4;
    dv.setFloat32(off, p.sx);
    off += 4;
    dv.setFloat32(off, p.sy);
    off += 4;
    dv.setFloat32(off, p.aimDirection ?? 0);
    off += 4;
    dv.setUint8(off++, 255);
  }
  broadcastFn(buf);
}

export function parseLoginPacket(
  buffer: ArrayBuffer,
): Omit<Player, "playerId" | "x" | "y" | "sx" | "sy" | "lastInputTurn"> | null {
  const view = new DataView(buffer);
  if (view.getUint8(0) !== Opcode.Login) return null;

  let offset = 1;
  const u1 = parseString(view, offset);
  offset = u1.nextOffset;
  const u2 = parseString(view, offset);
  offset = u2.nextOffset;

  const skin = view.getInt32(offset);
  offset += 4;
  const gamesPlayed = view.getInt32(offset);

  offset += 4; // Advance past gamesPlayed
  const badge = view.getUint8(offset); // Read badge

  return {
    username: u1.value,
    sessionId: u2.value,
    skin,
    gamesPlayed,
    score: 0,
    badge: badge ?? 0,
    shooting: false,
    moving: false,
    moveDirection: 0,
    aimDirection: -1,
    aimDistance: 0,
  };
}

export function buildPlayerInfoPacket(p: Player): ArrayBuffer {
  const strBytes = 1 + 2 * Math.min(p.username.length, 255);
  const bufLen = 1 + 4 + strBytes + 4 + 4 + 1;
  const buf = new ArrayBuffer(bufLen);
  const dv = new DataView(buf);
  let o = 0;

  dv.setUint8(o++, 29); // opcode
  dv.setInt32(o, p.playerId);
  o += 4;

  o = writeString(dv, o, p.username);
  dv.setInt32(o, p.skin);
  o += 4;
  dv.setInt32(o, 0); // Color
  o += 4;
  dv.setUint8(o, p.badge); // Badge

  return buf;
}

export function buildBulletCreate(bullet: {
  id: number;
  owner: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  lifetime: number;
}): ArrayBuffer {
  const buf = new ArrayBuffer(37);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint8(o++, 13);
  dv.setInt32(o, 1492); // initialTurn (set to 0 since we don't track this)
  o += 4;
  dv.setInt32(o, bullet.id);
  o += 4;
  dv.setInt32(o, bullet.owner);
  o += 4;
  dv.setInt32(o, bullet.owner); // creator (same as owner in this implementation)
  o += 4;
  dv.setFloat32(o, bullet.x);
  o += 4;
  dv.setFloat32(o, bullet.y);
  o += 4;
  dv.setFloat32(o, bullet.sx);
  o += 4;
  dv.setFloat32(o, bullet.sy);
  o += 4;
  dv.setInt32(o, bullet.lifetime);
  o += 4;
  return buf;
}

export function buildBulletRemove(bulletId: number): ArrayBuffer {
  const buf = new ArrayBuffer(1 + 4);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint8(o++, 14);
  dv.setInt32(o, bulletId);
  o += 4;
  return buf;
}

export function buildSuperpowerUpdate(
  playerId: number,
  cooldown: number,
  ready: boolean,
): ArrayBuffer {
  const buf = new ArrayBuffer(1 + 4 + 4 + 1);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint8(o++, Opcode.SuperpowerUpdate); // 24
  dv.setFloat32(o, cooldown);
  o += 4;
  dv.setUint8(o++, ready ? 1 : 0);
  dv.setInt32(o, playerId);
  o += 4;
  return buf;
}

/**
 * Opcode 31: send a series of (y,x1,x2) spans.
 * teamId=0 → client will blink; otherwise solid color.
 */
export function buildTerritoryUpdatePacket(
  teamId: number,
  segments: { y: number; x1: number; x2: number }[],
): ArrayBuffer {
  const buf = new ArrayBuffer(1 + 4 + segments.length * 3);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint8(o++, Opcode.TerritoryUpdate);
  dv.setInt32(o, teamId);
  o += 4;
  for (const seg of segments) {
    dv.setUint8(o++, seg.y);
    dv.setUint8(o++, seg.x1);
    dv.setUint8(o++, seg.x2);
  }
  return buf;
}

/**
 * Opcode 37: send a series of (y,x1,x2) spans for static territory updates.
 * This is used for territory updates that should not flash.
 */
export function buildStaticTerritoryUpdatePacket(
  teamId: number,
  segments: { y: number; x1: number; x2: number }[],
): ArrayBuffer {
  const buf = new ArrayBuffer(1 + 4 + segments.length * 3);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint8(o++, Opcode.TerritoryUpdateStatic);
  dv.setInt32(o, teamId);
  o += 4;
  for (const seg of segments) {
    dv.setUint8(o++, seg.y);
    dv.setUint8(o++, seg.x1);
    dv.setUint8(o++, seg.x2);
  }
  return buf;
}

export function createGameInitPacket(
  id: number,
  x: number,
  y: number,
): ArrayBuffer {
  const buf = new ArrayBuffer(90); // Adjust if you add more fields
  const view = new DataView(buf);

  // Byte 0: Opcode
  view.setUint8(0, Opcode.InitOK);

  // Bytes 1–4: Player ID
  view.setInt32(1, id);

  // Bytes 5–8: Team (unused, set to 1)
  view.setInt32(5, 1);

  // Bytes 9–12: MAP_WIDTH
  view.setFloat32(9, MAP_WIDTH);

  // Bytes 13–16: MAP_HEIGHT
  view.setFloat32(13, MAP_HEIGHT);

  // Bytes 17–20: PLAYER_SIZE
  view.setFloat32(17, PLAYER_SIZE); // e.g. 3.14

  // Bytes 21–24: COLLISION_RADIUS
  view.setFloat32(21, COLLISION_RADIUS);

  // Bytes 25–28: Unused float #1
  view.setFloat32(25, 0.3);

  // Bytes 29–32: Unused float #2
  view.setFloat32(29, 0.3);

  // Bytes 33–36: Unused float #3
  view.setFloat32(33, 0.6);

  // Bytes 37–40: Unused float #4
  view.setFloat32(37, 7);

  // Bytes 41–44: Unused float #5
  view.setFloat32(41, 70);

  // Bytes 45–48: Unused float #6
  view.setFloat32(45, 96);

  // Bytes 49–52: Unused float #7
  view.setFloat32(49, 48);

  // Bytes 53–56: Length of line
  view.setFloat32(53, 30);

  // Bytes 57–60: Unused float #8
  view.setFloat32(57, 120);

  // Bytes 61–64: Unused float #9
  view.setFloat32(61, 40);

  // Bytes 65–68: Player X position
  view.setFloat32(65, x);

  // Bytes 69–72: Player Y position
  view.setFloat32(69, y);

  // Bytes 73–76: Color index
  view.setInt32(73, 0);

  // Bytes 77–80: MAP_SHAPE
  view.setInt32(77, MAP_SHAPE);

  // Byte 81: Admin flag
  view.setUint8(81, 1);

  return buf;
}

export function handleInputPacket(
  ws: WebSocket,
  buf: ArrayBuffer,
  clients: Map<WebSocket, PlayerPlus>,
  serverTick: number,
  TICK_RATE: number,
): void {
  const p = clients.get(ws);
  if (!p || p.dead) return;
  const v = new DataView(buf);
  const flags = v.getUint8(1);
  p.shooting = (flags & 1) !== 0;
  p.moving = (flags & 2) !== 0;
  p.moveDirection = v.getFloat32(2);
  p.aimDirection = v.getFloat32(6);
  const latency = v.getInt16(10);
  p.aimDistance = v.getFloat32(12);
  p.lastInputTurn = serverTick + Math.round((TICK_RATE * latency) / 1000);

  // If shooting and cooldown passed, spawn a bullet
  if (p.shooting) {
    if (!p.lastShotTick || serverTick - p.lastShotTick >= BULLET_COOLDOWN) {
      p.lastShotTick = serverTick;
      const bullet = spawnBullet(p.playerId, p.x, p.y, p.aimDirection);
      broadcastPacket(buildBulletCreate(bullet), clients);
    }
  }
}

export function superpowerSelectionPacket() {
  const buf = new ArrayBuffer(90);
  const view = new DataView(buf);

  view.setUint8(0, Opcode.SelectSuperpower);

  return buf;
}

export function handleSuperpowerSelect(
  ws: WebSocket,
  buf: ArrayBuffer,
  clients: Map<any, PlayerPlus>,
): void {
  const p = clients.get(ws);
  if (!p || p.dead) return;

  const dv = new DataView(buf);
  const superpowerType = dv.getUint8(1);

  // Valid superpower type (0-5)
  if (superpowerType >= 0 && superpowerType <= 5) {
    p.superpower = superpowerType;
    p.superpowerActive = false;
    p.superpowerCooldown = 0; // Reset cooldown

    // Broadcast to client that superpower is ready
    const broadcastFn = (buffer: ArrayBuffer) =>
      broadcastPacket(buffer, clients);
    broadcastFn(buildSuperpowerUpdate(p.playerId, 0, true));
  }
}

export function handleSuperpowerUse(
  ws: WebSocket,
  buf: ArrayBuffer,
  clients: Map<any, PlayerPlus>,
): void {
  const p = clients.get(ws);
  if (
    !p ||
    p.dead ||
    p.superpowerActive ||
    (p.superpowerCooldown && p.superpowerCooldown > 0)
  )
    return;

  // Superpower must be selected and not on cooldown
  if (p.superpower === undefined) return;

  // We don't need to read aim values for Speed Boost
  // These would only be used for directional superpowers like teleport

  // Activate the selected superpower
  p.superpowerActive = true;
  p.superpowerDuration = SUPERPOWER_DURATION[p.superpower]; // Convert seconds to ticks
  p.superpowerCooldown =
    SUPERPOWER_DURATION[p.superpower] + SUPERPOWER_COOLDOWN[p.superpower]; // Set cooldown (duration + cooldown time)

  if (p.superpower === SuperpowerType.Flashbang) {
    const buffer = new ArrayBuffer(21);
    const view = new DataView(buffer);
    view.setInt32(0, p.playerId);
    view.setFloat32(4, p.x);
    view.setFloat32(8, p.y);
    view.setFloat32(12, p.x + Math.cos(p.aimDirection) * p.aimDistance);
    view.setFloat32(16, p.y + Math.sin(p.aimDirection) * p.aimDistance);

    ws.send(buffer);
  }

  // For now, we're only implementing Speed Boost (type 1)
  // Speed boost is handled in stepPlayer()
  // Broadcast superpower activation to clients
  const broadcastFn = (buffer: ArrayBuffer) => broadcastPacket(buffer, clients);
  broadcastFn(
    buildSuperpowerUpdate(p.playerId, p.superpowerCooldown || 0, false),
  );
}
