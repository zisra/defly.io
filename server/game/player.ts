import type { WebSocket } from "ws";
import {
  COLLISION_RADIUS,
  COLLISION_THRESHOLD,
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  MOVE_SPEED,
  SAFE_MARGIN_X,
  SPEED_BOOST_MULTIPLIER,
  TICK_RATE,
} from "../constants/game";
import {
  DeathCause,
  type PlayerPlus,
  SuperpowerType,
} from "../constants/types";
import { buildSuperpowerUpdate, sendKoth } from "../network/packets";
import { keepInsideMapBounds } from "../utils/keepInsideMapBounds";
import { distPointToSegment } from "../utils/math";
import { randomSpawn } from "../utils/randomSpawn";
import {
  buildDotRemovePacket,
  buildLineRemovePacket,
  dots,
  lines,
  removePlayerGeometry,
} from "./geometry";
import { buildZoneRemovePacket, sendAllZones } from "./zone";
import { buildTerritoryUpdatePacket, buildStaticTerritoryUpdatePacket } from "../network/packets";
import { zones, buildPolygonFromLines, generateTerritorySpans } from "./zone";

export const clients = new Map<WebSocket, PlayerPlus>();
let nextPlayerId = 2;

export function getNextPlayerId(): number {
  return nextPlayerId++;
}

export function sendKillPacket(
  victimId: number,
  cause: number,
  killerId = 0,
  wallOwner = 0,
  broadcastFn: (buf: ArrayBuffer) => void,
): void {
  /* layout understood by client's xv()
   *  0   uint8   10      (opcode)
   *  1   int32   victim
   *  5   uint8   cause   (1=shot, 2=wall, 3=collision, 5=explosion)
   *  6   int32   killerId (or 0)
   * 10   float32 radius   (we keep default 50)
   * 14   int32   wallOwner (used for kills on wall crash)
   */
  const buf = new ArrayBuffer(1 + 4 + 1 + 4 + 4 + 4);
  const dv = new DataView(buf);
  dv.setUint8(0, 10);
  dv.setInt32(1, victimId);
  dv.setUint8(5, cause);
  dv.setInt32(6, killerId);
  dv.setFloat32(10, 50);
  dv.setInt32(14, wallOwner);
  broadcastFn(buf);
}

export function killPlayer(
  p: PlayerPlus,
  cause: DeathCause,
  broadcastFn: (buf: ArrayBuffer) => void,
  killerId = 0,
  wallOwner = 0,
): void {
  if (p.dead) return;

  sendKillPacket(p.playerId, cause, killerId, wallOwner, broadcastFn);
  p.dead = true;
  p.moving = p.shooting = false;
  p.sx = p.sy = 0;

  const { dotIds, lineIds, zoneIds } = removePlayerGeometry(p.playerId);

  /* inform clients so the sprites vanish */
  if (dotIds.length > 0) broadcastFn(buildDotRemovePacket(dotIds));
  if (lineIds.length > 0) broadcastFn(buildLineRemovePacket(lineIds));
  if (zoneIds.length > 0) broadcastFn(buildZoneRemovePacket(zoneIds));
}

export function handlePlayerCollisions(
  broadcastFn: (buf: ArrayBuffer) => void,
): void {
  const alive = [...clients.values()].filter((p) => !p.dead);

  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i],
        b = alive[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist <= COLLISION_THRESHOLD) {
        /* both players die, each receives the other's id */
        killPlayer(a, DeathCause.PlayerCollision, broadcastFn, b.playerId);
        killPlayer(b, 3, broadcastFn, a.playerId);
      }
    }
  }
}

export function stepPlayer(
  p: PlayerPlus,
  broadcastFn: (buf: ArrayBuffer) => void,
): void {
  /* ── 1. move only if the player is alive ───────────────────────── */
  if (p.dead) {
    p.sx = p.sy = 0;
  } else {
    // Store previous position before movement
    const prevX = p.x;
    const prevY = p.y;

    if (p.moving) {
      // Apply speed boost if active
      const speedMultiplier =
        p.superpowerActive && p.superpower === SuperpowerType.SpeedBoost
          ? SPEED_BOOST_MULTIPLIER
          : 1;

      p.sx = Math.cos(p.moveDirection) * MOVE_SPEED * speedMultiplier;
      p.sy = Math.sin(p.moveDirection) * MOVE_SPEED * speedMultiplier;
    } else {
      p.sx = p.sy = 0;
    }

    p.x += p.sx / TICK_RATE;
    p.y += p.sy / TICK_RATE;

    const { x, y } = keepInsideMapBounds({
      p,
      MAP_SHAPE,
      MAP_WIDTH,
      MAP_HEIGHT,
      SAFE_MARGIN_X,
    });
    p.x = x;
    p.y = y;

    // Check collision with blocking lines (seg.owner === 1)
    // Try to "slide" along blocking lines rather than stopping all movement
    let blocked = false;
    for (const seg of lines) {
      if (seg.owner !== 1) continue; // Only check blocking lines

      const d1 = dots.find((d) => d.id === seg.a);
      const d2 = dots.find((d) => d.id === seg.b);
      if (!d1 || !d2) continue;

      const dist = distPointToSegment(p.x, p.y, d1.x, d1.y, d2.x, d2.y);

      if (dist <= COLLISION_RADIUS) {
        blocked = true;
        break;
      }
    }

    if (blocked) {
      // Try moving only in X
      let tryX = { x: p.x, y: prevY };
      let xBlocked = false;
      for (const seg of lines) {
        if (seg.owner !== 1) continue;
        const d1 = dots.find((d) => d.id === seg.a);
        const d2 = dots.find((d) => d.id === seg.b);
        if (!d1 || !d2) continue;
        const dist = distPointToSegment(tryX.x, tryX.y, d1.x, d1.y, d2.x, d2.y);
        if (dist <= COLLISION_RADIUS) {
          xBlocked = true;
          break;
        }
      }

      // Try moving only in Y
      let tryY = { x: prevX, y: p.y };
      let yBlocked = false;
      for (const seg of lines) {
        if (seg.owner !== 1) continue;
        const d1 = dots.find((d) => d.id === seg.a);
        const d2 = dots.find((d) => d.id === seg.b);
        if (!d1 || !d2) continue;
        const dist = distPointToSegment(tryY.x, tryY.y, d1.x, d1.y, d2.x, d2.y);
        if (dist <= COLLISION_RADIUS) {
          yBlocked = true;
          break;
        }
      }

      if (!xBlocked && yBlocked) {
        // Only X is allowed
        p.x = tryX.x;
        p.y = tryX.y;
      } else if (xBlocked && !yBlocked) {
        // Only Y is allowed
        p.x = tryY.x;
        p.y = tryY.y;
      } else if (!xBlocked && !yBlocked) {
        // Both are allowed (shouldn't happen if original move was blocked, but fallback)
        p.x = tryX.x;
        p.y = tryY.y;
      } else {
        // Both blocked, revert to previous position
        p.x = prevX;
        p.y = prevY;
      }
      // Optionally, you could zero out the blocked direction's speed, but keep the other
    }
  }

  // Update superpower duration if active
  if (p.superpowerActive && p.superpowerDuration !== undefined) {
    p.superpowerDuration--;
    if (p.superpowerDuration <= 0) {
      p.superpowerActive = false;
      // Broadcast superpower state update
      broadcastFn(
        buildSuperpowerUpdate(p.playerId, p.superpowerCooldown || 0, false),
      );
    }
  }

  // Update superpower cooldown if on cooldown
  if (
    !p.superpowerActive &&
    p.superpowerCooldown !== undefined &&
    p.superpowerCooldown > 0
  ) {
    p.superpowerCooldown--;
    if (p.superpowerCooldown === 0) {
      // Notify player that superpower is ready
      broadcastFn(buildSuperpowerUpdate(p.playerId, 0, true));
    }
  }

  /* ── 2. collision with enemy line segments ─────────────────────── */
  if (p.dead) return; // no collision check while dead

  for (const seg of lines) {
    if (seg.owner === p.playerId || seg.owner === 1) continue; // ignore own walls

    const d1 = dots.find((d) => d.id === seg.a);
    const d2 = dots.find((d) => d.id === seg.b);
    if (!d1 || !d2) continue;

    const dist = distPointToSegment(p.x, p.y, d1.x, d1.y, d2.x, d2.y);

    if (dist <= COLLISION_RADIUS) {
      killPlayer(p, DeathCause.WallCrash, broadcastFn, 0, seg.owner);
      break;
    }
  }
}

export function respawnPlayer(
  p: PlayerPlus,
  ws: WebSocket,
  createGameInitFn: (id: number, x: number, y: number) => ArrayBuffer,
  sendAllDotsFn: (ws: WebSocket) => void,
  sendAllLinesFn: (ws: WebSocket) => void,
): void {
  const s = randomSpawn();

  p.x = s.x;
  p.y = s.y;
  p.sx = p.sy = 0;
  p.dead = false; // player can move again

  // Reset superpower state
  p.superpowerActive = false;
  p.superpowerCooldown = 0;

  /* same packet used at login */
  ws.send(createGameInitFn(p.playerId, s.x, s.y));
  sendKoth(ws);
  sendAllDotsFn(ws);
  sendAllLinesFn(ws);
  sendAllZones(ws);

  for (const zone of zones) {
    const poly = buildPolygonFromLines(zone.lines.map((li) => li.lineId));
    const spans = generateTerritorySpans(poly);
    ws.send(buildStaticTerritoryUpdatePacket(zone.owner, spans));
  }
}

export function handleBulletCollision(
  p: PlayerPlus,
  bulletOwnerId: number,
  broadcastFn: (buf: ArrayBuffer) => void,
): void {
  if (p.dead) return;
  killPlayer(p, DeathCause.Killed, broadcastFn, bulletOwnerId);
}
