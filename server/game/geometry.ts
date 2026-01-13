import {
  BULLET_LIFETIME,
  BULLET_RADIUS,
  BULLET_SPEED,
  DOT_HP,
} from "../constants/game";
import type { Bullet, Dot, Line, PlayerPlus } from "../constants/types";
import { Opcode } from "../constants/types";
import { mapFile } from "../mapFiles";
import { buildBulletRemove } from "../network/packets";
import { distPointToSegment, segmentCircleIntersect } from "../utils/math";
import { handleBulletCollision } from "./player";
import {
  removePlayerZones,
  zones,
  buildPolygonFromLines,
  generateTerritorySpans,
  buildZoneRemovePacket,
} from "./zone";
import {
  buildTerritoryUpdatePacket,
  buildStaticTerritoryUpdatePacket,
} from "../network/packets";

export const dots: Dot[] = [...mapFile.dots];
export const lines: Line[] = [...mapFile.lines];
export const bullets: Bullet[] = [];

let nextDotId = mapFile.dots.length + 1;
let nextLineId = mapFile.lines.length + 1;
let nextBulletId = 1;

export function getNextDotId(): number {
  return nextDotId++;
}

export function getNextLineId(): number {
  return nextLineId++;
}

export function getNextBulletId(): number {
  return nextBulletId++;
}

export function haveLine(a: number, b: number): boolean {
  return lines.some(
    (l) => (l.a === a && l.b === b) || (l.a === b && l.b === a),
  );
}

export function buildDotCreate(dot: Dot): ArrayBuffer {
  const buf = new ArrayBuffer(1 + 2 + 26); // 29 bytes total
  const dv = new DataView(buf);
  let o = 0;

  dv.setUint8(o++, Opcode.DotCreate); // 49
  dv.setInt16(o, 1);
  o += 2;

  dv.setInt32(o, dot.id);
  o += 4;
  dv.setInt32(o, dot.owner);
  o += 4;
  dv.setFloat32(o, dot.x);
  o += 4;
  dv.setFloat32(o, dot.y);
  o += 4;
  dv.setUint8(o++, DOT_HP / 2); // hp
  dv.setUint8(o++, DOT_HP); // maxHp
  dv.setFloat32(o, 1);
  o += 4; // shield
  dv.setInt32(o, dot.creationTick);
  o += 4;

  return buf;
}

export function buildDotRemovePacket(ids: number[]): ArrayBuffer {
  const buf = new ArrayBuffer(1 + 2 + ids.length * 4);
  const dv = new DataView(buf);
  dv.setUint8(0, Opcode.DotRemove);
  dv.setInt16(1, ids.length);
  let o = 3;
  for (const id of ids) {
    dv.setInt32(o, id);
    o += 4;
  }
  return buf;
}

export function buildLineCreate(line: Line): ArrayBuffer {
  const buf = new ArrayBuffer(1 + 2 + 24);
  const dv = new DataView(buf);
  let o = 0;

  dv.setUint8(o++, Opcode.LineCreate); // 50
  dv.setInt16(o, 1);
  o += 2;

  dv.setInt32(o, line.id);
  o += 4;
  dv.setInt32(o, line.owner);
  o += 4;
  dv.setInt32(o, line.a);
  o += 4;
  dv.setInt32(o, line.b);
  o += 4;
  dv.setInt32(o, line.leftZoneId || 0);
  o += 4; // Left zone
  dv.setInt32(o, line.rightZoneId || 0);
  o += 4; // Right zone

  return buf;
}

export function updateBullets(
  broadcastFn: (buf: ArrayBuffer) => void,
  clients: Map<any, PlayerPlus>,
) {
  const toRemove = new Set<number>();

  for (const bullet of bullets) {
    // Save previous position
    const x0 = bullet.x;
    const y0 = bullet.y;

    // Integrate motion (still assuming 60hz, but now logically correct)
    bullet.x += bullet.sx / 60;
    bullet.y += bullet.sy / 60;
    bullet.lifetime--;

    const x1 = bullet.x;
    const y1 = bullet.y;

    /* ---------------- PLAYER COLLISION ---------------- */
    for (const p of clients.values()) {
      if (p.playerId === bullet.owner || p.dead) continue;

      if (segmentCircleIntersect(x0, y0, x1, y1, p.x, p.y, BULLET_RADIUS)) {
        handleBulletCollision(p, bullet.owner, broadcastFn);
        toRemove.add(bullet.id);
        break;
      }
    }
    if (toRemove.has(bullet.id)) continue;

    /* ---------------- DOT COLLISION ---------------- */
    for (const dot of dots) {
      if (dot.owner === bullet.owner) continue;

      if (segmentCircleIntersect(x0, y0, x1, y1, dot.x, dot.y, BULLET_RADIUS)) {
        dot.hp--;

        if (dot.hp <= 0) {
          destroyDotAndConnections(dot.id, bullet.owner, clients, broadcastFn);
        }

        toRemove.add(bullet.id);
        break;
      }
    }
    if (toRemove.has(bullet.id)) continue;

    /* ---------------- LINE DEFLECTION ---------------- */
    for (const line of lines) {
      if (line.owner === bullet.owner) continue;

      const d1 = dots.find((d) => d.id === line.a);
      const d2 = dots.find((d) => d.id === line.b);
      if (!d1 || !d2) continue;

      const dist = distPointToSegment(x1, y1, d1.x, d1.y, d2.x, d2.y);

      if (dist < BULLET_RADIUS) {
        // Proper deflection (reflect direction)
        const lx = d2.x - d1.x;
        const ly = d2.y - d1.y;
        const len = Math.hypot(lx, ly);
        const nx = -ly / len;
        const ny = lx / len;

        const dot = bullet.sx * nx + bullet.sy * ny;
        bullet.sx -= 2 * dot * nx;
        bullet.sy -= 2 * dot * ny;

        bullet.sx *= 0.25;
        bullet.sy *= 0.25;

        // Do NOT remove bullet
        break;
      }
    }

    /* ---------------- LIFETIME ---------------- */
    if (bullet.lifetime <= 0) {
      toRemove.add(bullet.id);
    }
  }

  /* ---------------- CLEANUP ---------------- */
  for (const id of toRemove) {
    const index = bullets.findIndex((b) => b.id === id);
    if (index !== -1) {
      broadcastFn(buildBulletRemove(bullets[index].id));
      bullets.splice(index, 1);
    }
  }
}

export function buildLineRemovePacket(ids: number[]): ArrayBuffer {
  const buf = new ArrayBuffer(1 + 2 + ids.length * 4);
  const dv = new DataView(buf);
  dv.setUint8(0, Opcode.LineRemove);
  dv.setInt16(1, ids.length);
  let o = 3;
  for (const id of ids) {
    dv.setInt32(o, id);
    o += 4;
  }
  return buf;
}

export function removePlayerGeometry(playerId: number): {
  dotIds: number[];
  lineIds: number[];
  zoneIds: number[];
} {
  const dotIds = dots.filter((d) => d.owner === playerId).map((d) => d.id);
  const lineIds = lines.filter((l) => l.owner === playerId).map((l) => l.id);

  // Remove player zones and get their IDs
  const zoneIds = removePlayerZones(playerId);

  /* purge from server-side arrays */
  for (let i = dots.length - 1; i >= 0; i--)
    if (dots[i].owner === playerId) dots.splice(i, 1);
  for (let i = lines.length - 1; i >= 0; i--)
    if (lines[i].owner === playerId) lines.splice(i, 1);

  return { dotIds, lineIds, zoneIds };
}

export function spawnBullet(
  owner: number,
  x: number,
  y: number,
  direction: number,
): Bullet {
  const bullet: Bullet = {
    id: getNextBulletId(),
    owner,
    x,
    y,
    sx: Math.cos(direction) * BULLET_SPEED,
    sy: Math.sin(direction) * BULLET_SPEED,
    lifetime: BULLET_LIFETIME,
    lastX: x,
    lastY: y,
  };
  return bullet;
}

// Function to destroy a dot and its connected lines/zones
export function destroyDotAndConnections(
  dotId: number,
  destroyingPlayerId: number,
  clients: Map<WebSocket, PlayerPlus>,
  broadcastFn: (buf: ArrayBuffer) => void,
): void {
  const dot = dots.find((d) => d.id === dotId);
  if (!dot) return;

  // Find all lines connected to this dot
  const connectedLines = lines.filter((l) => l.a === dotId || l.b === dotId);
  const connectedLineIds = connectedLines.map((l) => l.id);

  // Find all zones that contain any of these lines
  const affectedZones: number[] = [];
  for (const line of connectedLines) {
    if (line.leftZoneId > 0) {
      affectedZones.push(line.leftZoneId);
    }
    if (line.rightZoneId > 0) {
      affectedZones.push(line.rightZoneId);
    }
  }

  // Remove the dot
  const dotIndex = dots.findIndex((d) => d.id === dotId);
  if (dotIndex !== -1) {
    dots.splice(dotIndex, 1);
  }

  // Remove connected lines
  for (const lineId of connectedLineIds) {
    const lineIndex = lines.findIndex((l) => l.id === lineId);
    if (lineIndex !== -1) {
      lines.splice(lineIndex, 1);
    }
  }

  // Remove affected zones and send territory updates
  for (const zoneId of affectedZones) {
    const zoneIndex = zones.findIndex((z) => z.id === zoneId);
    if (zoneIndex !== -1) {
      const zone = zones[zoneIndex];

      // Rasterize the territory that was broken
      const polygon = buildPolygonFromLines(zone.lines.map((l) => l.lineId));
      const spans = generateTerritorySpans(polygon);

      // Find the destroying player's WebSocket
      const destroyingPlayerWs = Array.from(clients.keys()).find(
        (ws) => clients.get(ws)?.playerId === destroyingPlayerId,
      );

      if (destroyingPlayerWs) {
        // Send opcode 31 (flashing) to the destroying player only
        destroyingPlayerWs.send(buildTerritoryUpdatePacket(0, spans));

        // Send opcode 37 (static) to all other players to remove the territory
        for (const [clientWs, clientPlayer] of clients.entries()) {
          if (clientWs !== destroyingPlayerWs) {
            clientWs.send(buildStaticTerritoryUpdatePacket(0, spans));
          }
        }
      }

      // Remove the zone
      zones.splice(zoneIndex, 1);
    }
  }

  // Broadcast dot and line removal
  broadcastFn(buildDotRemovePacket([dotId]));
  if (connectedLineIds.length > 0) {
    broadcastFn(buildLineRemovePacket(connectedLineIds));
  }

  // Broadcast zone removal for affected zones
  if (affectedZones.length > 0) {
    broadcastFn(buildZoneRemovePacket(affectedZones));
  }
}
