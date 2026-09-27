import {
  BULLET_RADIUS,
  BULLET_SPAWN_OFFSET,
  calculateBulletLifetime,
  calculateBulletSpeed,
  calculateReloadTicks,
  DESTROY_TOWER_SCORE,
  FLASHBANG_THROW_RANGE,
  GRENADE_BLAST_RADIUS,
  GRENADE_FUSE_TICKS,
  GRENADE_THROW_RANGE,
  KILL_SCORE,
  MAP_HEIGHT,
  MAP_WIDTH,
  PLAYER_BULLET_COLLISION_RADIUS,
  PLAYER_RADIUS,
  PLAYER_SIZE,
  TELEPORT_DELAY_TICKS,
  TELEPORT_MAX_RANGE,
  TOWER_BULLET_COLLISION_RADIUS,
  WALL_BULLET_COLLISION_RADIUS,
  WALL_THICKNESS,
} from "../constants/game";
import { getSkinSizeRatio } from "../constants/skins";
import {
  DeathCause,
  SuperpowerType,
  type Bullet,
  type Dot,
  type Player,
} from "../constants/types";
import {
  createActiveAnchorDotPacket,
  createBulletRemovePacket,
  createBulletSpawnPacket,
  createDotDamagedPacket,
  createDotDestroyedPacket,
  createDotRepairedPacket,
  createPlayerDeathPacket,
  createEmpEffectPacket,
  createFlashbangEffectPacket,
  createGrenadeEffectPacket,
  createSuperpowerUpdatePacket,
  createTeleportEffectPacket,
} from "../network/packets";
import type { BuildingManager } from "./building";
import { distPointToSegment, linesIntersect, type Point } from "./geometry";

export interface ActiveExplosive {
  type: "grenade" | "emp";
  ownerId: number;
  targetX: number;
  targetY: number;
  detonateTick: number;
}

export interface PendingTeleport {
  player: Player;
  targetX: number;
  targetY: number;
  executeTick: number;
}

export function isDotShieldActive(dot: Dot, serverTick: number): boolean {
  if (dot.shieldAppear <= 0 || dot.isSurrounded) return false;
  if (dot.shieldAppear >= 1.0) return true;
  // Cycle length is 300 ticks (5 seconds at 60 FPS)
  const cycleTick = (((serverTick - dot.creationTick) % 300) + 300) % 300;
  return cycleTick < dot.shieldAppear * 300;
}

export class CombatManager {
  public bullets = new Map<number, Bullet>();
  public activeExplosives: ActiveExplosive[] = [];
  public pendingTeleports: PendingTeleport[] = [];
  private nextBulletId = 1000;

  constructor() {}

  public clear(): void {
    this.bullets.clear();
    this.activeExplosives = [];
    this.pendingTeleports = [];
  }

  /**
   * Fires bullet(s) if player has shooting flag enabled and cooldown passed.
   */
  public handlePlayerShooting(
    player: Player,
    serverTick: number,
    broadcast: (buf: ArrayBuffer) => void,
    players?: Map<number, Player>,
    broadcastBullet?: (bullet: Bullet) => void,
  ): void {
    if (!player.alive || !player.shooting) return;

    // Reload delay based on Skill 3 (Reload Speed): max(1, round(base reload seconds x 60 / (1 + n / 8)))
    const reloadTicks = calculateReloadTicks(player.skills[3]);

    if (serverTick - player.lastShotTick < reloadTicks) {
      return;
    }

    player.lastShotTick = serverTick;

    // Bullet speed based on Skill 1 (Bullet Speed): base bullet speed x (1 + n / 16)
    const speed = calculateBulletSpeed(player.skills[1]);

    // Bullet lifetime based on Skill 2 (Bullet Range): base lifetime x (1 + n / 16)
    const lifetime = calculateBulletLifetime(player.skills[2]);

    const sendBullet = (b: Bullet) => {
      this.bullets.set(b.bulletId, b);
      if (broadcastBullet) {
        broadcastBullet(b);
      } else {
        broadcast(createBulletSpawnPacket(b));
      }
    };

    // Forward spawn distance from player center: player radius - bullet radius
    const spawnX = player.x + Math.cos(player.aimDirection) * BULLET_SPAWN_OFFSET;
    const spawnY = player.y + Math.sin(player.aimDirection) * BULLET_SPAWN_OFFSET;

    const isDualFire =
      player.superpowerActive &&
      player.selectedSuperpower === SuperpowerType.DualFire;

    if (isDualFire) {
      // Spawn two parallel bullets offset by one bullet radius on each side
      const perpAngle = player.aimDirection + Math.PI / 2;
      const lateralOffset = BULLET_RADIUS * 0.95;

      const offsets = [-lateralOffset, lateralOffset];
      for (const off of offsets) {
        const bx = spawnX + Math.cos(perpAngle) * off;
        const by = spawnY + Math.sin(perpAngle) * off;
        const sx = Math.cos(player.aimDirection) * speed;
        const sy = Math.sin(player.aimDirection) * speed;

        const bullet: Bullet = {
          bulletId: this.nextBulletId++,
          ownerId: player.playerId,
          creatorId: player.playerId,
          initialTurn: serverTick,
          x: bx,
          y: by,
          sx,
          sy,
          lifetime,
        };

        sendBullet(bullet);
      }
    } else {
      // Standard single bullet
      const sx = Math.cos(player.aimDirection) * speed;
      const sy = Math.sin(player.aimDirection) * speed;

      const bullet: Bullet = {
        bulletId: this.nextBulletId++,
        ownerId: player.playerId,
        creatorId: player.playerId,
        initialTurn: serverTick,
        x: spawnX,
        y: spawnY,
        sx,
        sy,
        lifetime,
      };

      sendBullet(bullet);
    }

    // If player has an active clone, clone also fires a bullet stream along the same aim direction
    if (player.cloneEntityId && players) {
      const clone = players.get(player.cloneEntityId);
      if (clone && clone.alive) {
        const csx = Math.cos(player.aimDirection) * speed;
        const csy = Math.sin(player.aimDirection) * speed;
        const cloneSpawnX =
          clone.x + Math.cos(player.aimDirection) * BULLET_SPAWN_OFFSET;
        const cloneSpawnY =
          clone.y + Math.sin(player.aimDirection) * BULLET_SPAWN_OFFSET;

        const cloneBullet: Bullet = {
          bulletId: this.nextBulletId++,
          ownerId: player.playerId,
          creatorId: clone.playerId,
          initialTurn: serverTick,
          x: cloneSpawnX,
          y: cloneSpawnY,
          sx: csx,
          sy: csy,
          lifetime,
        };

        sendBullet(cloneBullet);
      }
    }
  }

  /**
   * Advances bullets, handles collisions with towers, walls, and players.
   */
  public updateBullets(
    players: Map<number, Player>,
    building: BuildingManager,
    broadcast: (buf: ArrayBuffer) => void,
    onKillPlayer: (
      victim: Player,
      cause: DeathCause,
      killerId: number,
      wallOwnerId: number,
    ) => void,
    onScoreEarned: (playerId: number, points: number, xp: number) => void,
    serverTick = 0,
    sendToPlayer?: (player: Player, buf: ArrayBuffer) => void,
    broadcastBullet?: (bullet: Bullet) => void,
  ): void {
    const bulletsToRemove: number[] = [];

    for (const [bulletId, b] of this.bullets) {
      const oldX = b.x;
      const oldY = b.y;

      // Move bullet (velocities in units/sec, scaled by 1/60 per tick)
      b.x += b.sx / 60;
      b.y += b.sy / 60;
      b.lifetime--;

      // Check lifetime expiry (bullets continue flying outside map bounds)
      if (b.lifetime <= 0) {
        bulletsToRemove.push(bulletId);
        broadcast(createBulletRemovePacket(bulletId));
        continue;
      }

      const pOld: Point = { x: oldX, y: oldY };
      const pNew: Point = { x: b.x, y: b.y };
      let bulletHit = false;

      // 1. Collision against enemy towers / dots
      for (const d of building.dots.values()) {
        if (d.ownerId === b.ownerId) continue; // Friendly fire disabled in FFA
        if (b.lastBouncedDotId === d.dotId) continue;

        const dist = distPointToSegment(
          d.x,
          d.y,
          pOld.x,
          pOld.y,
          pNew.x,
          pNew.y,
        );
        if (dist <= TOWER_BULLET_COLLISION_RADIUS) {
          // If dot has an active rotating shield, it is completely invincible: bullets bounce off!
          if (isDotShieldActive(d, serverTick)) {
            const dx = pNew.x - d.x;
            const dy = pNew.y - d.y;
            const distFromCenter = Math.hypot(dx, dy);
            const nx = distFromCenter > 1e-5 ? dx / distFromCenter : 1;
            const ny = distFromCenter > 1e-5 ? dy / distFromCenter : 0;

            const dotProd = b.sx * nx + b.sy * ny;
            if (dotProd < 0) {
              b.sx -= 2 * dotProd * nx;
              b.sy -= 2 * dotProd * ny;
              b.x = d.x + nx * (TOWER_BULLET_COLLISION_RADIUS + 0.05);
              b.y = d.y + ny * (TOWER_BULLET_COLLISION_RADIUS + 0.05);
              b.lastBouncedDotId = d.dotId;
              b.initialTurn = serverTick;

              if (broadcastBullet) {
                broadcastBullet(b);
              } else {
                broadcast(createBulletSpawnPacket(b));
              }
            }
            bulletHit = true;
            break;
          }

          // MAP blocks (ownerId === 1) cannot be damaged or destroyed
          if (d.ownerId === 1) {
            bulletHit = true;
            bulletsToRemove.push(bulletId);
            broadcast(createBulletRemovePacket(bulletId));
            break;
          }

          bulletHit = true;
          bulletsToRemove.push(bulletId);

          d.hp--;

          if (d.hp <= 0) {
            // Tower destroyed!
            // Opcode 9 (DotDestroyed) communicates the destroying bulletId to the client so
            // the client can query bullets[bulletId], calculate directional debris along the bullet's
            // velocity vector, and clean up the bullet sprite. Neither BulletRemove (Opcode 14) nor
            // DotDamaged (Opcode 22) should be sent beforehand, otherwise bullets[bulletId] is deleted
            // before Opcode 9 arrives and debris scatters randomly.
            broadcast(
              createDotDestroyedPacket(
                d.dotId,
                b.bulletId,
                d.ownerId,
                d.x,
                d.y,
              ),
            );
            building.destroyDot(d.dotId, broadcast);
            onScoreEarned(b.ownerId, DESTROY_TOWER_SCORE, DESTROY_TOWER_SCORE);

            // Unanchor any player anchored to this broken dot
            for (const p of players.values()) {
              if (p.activeAnchorDotId === d.dotId) {
                p.activeAnchorDotId = null;
                if (sendToPlayer) {
                  sendToPlayer(p, createActiveAnchorDotPacket(0));
                }
              }
            }
          } else {
            // Tower damaged (hp > 0): Opcode 22 cleans up the bullet and updates the tower health bar
            broadcast(createDotDamagedPacket(d.dotId, b.bulletId));
          }
          break;
        }
      }

      if (bulletHit) continue;

      // Clear lastBouncedDotId once bullet has moved far enough from the dot
      if (b.lastBouncedDotId !== undefined) {
        const bd = building.dots.get(b.lastBouncedDotId);
        if (
          !bd ||
          Math.hypot(b.x - bd.x, b.y - bd.y) >
            TOWER_BULLET_COLLISION_RADIUS + 0.2
        ) {
          b.lastBouncedDotId = undefined;
        }
      }

      // Clear lastBouncedLineId once bullet has moved far enough from the line
      if (b.lastBouncedLineId !== undefined) {
        const bouncedLine = building.lines.get(b.lastBouncedLineId);
        if (bouncedLine) {
          const bd1 = building.dots.get(bouncedLine.dot1Id);
          const bd2 = building.dots.get(bouncedLine.dot2Id);
          if (bd1 && bd2) {
            const dist = distPointToSegment(
              b.x,
              b.y,
              bd1.x,
              bd1.y,
              bd2.x,
              bd2.y,
            );
            if (dist > WALL_BULLET_COLLISION_RADIUS + 0.2) {
              b.lastBouncedLineId = undefined;
            }
          } else {
            b.lastBouncedLineId = undefined;
          }
        } else {
          b.lastBouncedLineId = undefined;
        }
      }

      // 2. Collision against enemy wall lines (specular reflection of light)
      for (const l of building.lines.values()) {
        if (l.ownerId === b.ownerId) continue;
        if (b.lastBouncedLineId === l.lineId) continue;

        const d1 = building.dots.get(l.dot1Id);
        const d2 = building.dots.get(l.dot2Id);
        if (!d1 || !d2) continue;

        // Check line segment intersection
        const d1x = pNew.x - pOld.x;
        const d1y = pNew.y - pOld.y;
        const d2x = d2.x - d1.x;
        const d2y = d2.y - d1.y;

        const det = d1x * d2y - d1y * d2x;
        if (Math.abs(det) < 1e-8) continue;

        const dx = d1.x - pOld.x;
        const dy = d1.y - pOld.y;
        const t = (dx * d2y - dy * d2x) / det;
        const u = (dx * d1y - dy * d1x) / det;

        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
          // Point of incidence on wall
          const hitX = pOld.x + t * d1x;
          const hitY = pOld.y + t * d1y;

          // Wall tangent and unit normal
          const wallLen = Math.hypot(d2x, d2y);
          if (wallLen < 1e-5) continue;

          const nx = -d2y / wallLen;
          const ny = d2x / wallLen;

          // Specular reflection of light: v' = v - 2 * (v . n) * n
          const dot = b.sx * nx + b.sy * ny;
          const newSx = b.sx - 2 * dot * nx;
          const newSy = b.sy - 2 * dot * ny;

          // Advance along reflected vector for remainder of current tick
          const remainT = 1 - t;
          const speed = Math.hypot(newSx, newSy);
          const nudge = speed > 1e-5 ? 0.05 : 0;
          const nudgeX = speed > 1e-5 ? (newSx / speed) * nudge : 0;
          const nudgeY = speed > 1e-5 ? (newSy / speed) * nudge : 0;

          b.x = hitX + (newSx / 60) * remainT + nudgeX;
          b.y = hitY + (newSy / 60) * remainT + nudgeY;
          b.sx = newSx;
          b.sy = newSy;
          b.lastBouncedLineId = l.lineId;
          b.initialTurn = serverTick;

          // Broadcast updated trajectory packet (Opcode 13) to all clients
          if (broadcastBullet) {
            broadcastBullet(b);
          } else {
            broadcast(createBulletSpawnPacket(b));
          }
          break;
        }
      }

      if (bulletHit) continue;

      // 3. Collision against enemy players
      for (const p of players.values()) {
        if (
          !p.alive ||
          p.playerId === b.ownerId ||
          (p.isClone && p.cloneOwnerId === b.ownerId)
        )
          continue;

        const dist = distPointToSegment(
          p.x,
          p.y,
          pOld.x,
          pOld.y,
          pNew.x,
          pNew.y,
        );
        if (dist <= PLAYER_BULLET_COLLISION_RADIUS) {
          bulletHit = true;
          bulletsToRemove.push(bulletId);
          broadcast(createBulletRemovePacket(bulletId));

          if (p.isClone) {
            p.alive = false;
            players.delete(p.playerId);
            if (p.cloneOwnerId) {
              const owner = players.get(p.cloneOwnerId);
              if (owner) {
                owner.cloneEntityId = undefined;
              }
            }
            broadcast(
              createPlayerDeathPacket(
                p.playerId,
                DeathCause.BulletKill,
                b.ownerId,
                50.0,
                0,
              ),
            );
            onScoreEarned(b.ownerId, KILL_SCORE, KILL_SCORE);
            break;
          }

          // Check if player has active shield
          if (
            p.superpowerActive &&
            p.selectedSuperpower === SuperpowerType.Shield
          ) {
            // Shield breaks and absorbs hit
            p.superpowerActive = false;
            p.superpowerCharge = 0.0;
            p.superpowerDurationTicks = 0;
            if (sendToPlayer) {
              sendToPlayer(p, createSuperpowerUpdatePacket(0.0, false));
            } else {
              broadcast(createSuperpowerUpdatePacket(0.0, false));
            }
          } else {
            // Player killed by bullet!
            if (p.cloneEntityId) {
              const clone = players.get(p.cloneEntityId);
              if (clone) {
                clone.alive = false;
                players.delete(p.cloneEntityId);
                broadcast(
                  createPlayerDeathPacket(
                    clone.playerId,
                    DeathCause.BulletKill,
                    b.ownerId,
                    50.0,
                    0,
                  ),
                );
              }
              p.cloneEntityId = undefined;
            }
            onKillPlayer(p, DeathCause.BulletKill, b.ownerId, 0);
            onScoreEarned(b.ownerId, KILL_SCORE, KILL_SCORE);
          }
          break;
        }
      }
    }

    for (const id of bulletsToRemove) {
      this.bullets.delete(id);
    }
  }

  /**
   * Checks collisions between players and enemy walls, and player vs player collisions.
   */
  public checkPlayerCollisions(
    players: Map<number, Player>,
    building: BuildingManager,
    onKillPlayer: (
      victim: Player,
      cause: DeathCause,
      killerId: number,
      wallOwnerId: number,
    ) => void,
    onScoreEarned: (playerId: number, points: number, xp: number) => void,
  ): void {
    const alivePlayers = [...players.values()].filter((p) => p.alive);

    // 1. Player vs Enemy Wall collision
    for (const p of alivePlayers) {
      if (!p.alive) continue;

      for (const l of building.lines.values()) {
        const wallOwner = p.isClone ? p.cloneOwnerId : p.playerId;
        if (l.ownerId === wallOwner) continue; // Own walls are safe
        if (l.ownerId === 1) continue; // Map walls do not kill players (players slide against them)

        const d1 = building.dots.get(l.dot1Id);
        const d2 = building.dots.get(l.dot2Id);
        if (!d1 || !d2) continue;

        const dist = distPointToSegment(p.x, p.y, d1.x, d1.y, d2.x, d2.y);
        const playerRadius = PLAYER_RADIUS * getSkinSizeRatio(p.skin);
        if (dist <= playerRadius + WALL_THICKNESS / 2) {
          if (p.isClone) {
            p.alive = false;
            players.delete(p.playerId);
            if (p.cloneOwnerId) {
              const owner = players.get(p.cloneOwnerId);
              if (owner) owner.cloneEntityId = undefined;
            }
            onScoreEarned(l.ownerId, 500, 500);
            break;
          }
          // Player crashed into wall!
          onKillPlayer(p, DeathCause.WallCrash, l.ownerId, l.ownerId);
          onScoreEarned(l.ownerId, 500, 500);
          break;
        }
      }
    }

    // 2. Player vs Player collision
    for (let i = 0; i < alivePlayers.length; i++) {
      const p1 = alivePlayers[i];
      if (!p1.alive) continue;

      for (let j = i + 1; j < alivePlayers.length; j++) {
        const p2 = alivePlayers[j];
        if (!p2.alive) continue;

        // Clone and owner don't crash into each other
        if (p1.isClone && p1.cloneOwnerId === p2.playerId) continue;
        if (p2.isClone && p2.cloneOwnerId === p1.playerId) continue;

        const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        const r1 = PLAYER_RADIUS * getSkinSizeRatio(p1.skin);
        const r2 = PLAYER_RADIUS * getSkinSizeRatio(p2.skin);
        if (dist <= r1 + r2) {
          // If p1 is clone, just destroy clone
          if (p1.isClone) {
            p1.alive = false;
            players.delete(p1.playerId);
            if (p1.cloneOwnerId) {
              const owner = players.get(p1.cloneOwnerId);
              if (owner) owner.cloneEntityId = undefined;
            }
          } else {
            onKillPlayer(p1, DeathCause.PlayerCollision, p2.playerId, 0);
          }

          // If p2 is clone, just destroy clone
          if (p2.isClone) {
            p2.alive = false;
            players.delete(p2.playerId);
            if (p2.cloneOwnerId) {
              const owner = players.get(p2.cloneOwnerId);
              if (owner) owner.cloneEntityId = undefined;
            }
          } else {
            onKillPlayer(p2, DeathCause.PlayerCollision, p1.playerId, 0);
          }
        }
      }
    }
  }

  public throwGrenade(
    player: Player,
    aimDirection: number,
    aimDistance: number,
    serverTick: number,
    broadcast: (buf: ArrayBuffer) => void,
  ): void {
    const dist = Math.min(Math.max(5.0, aimDistance), GRENADE_THROW_RANGE);
    const targetX = player.x + Math.cos(aimDirection) * dist;
    const targetY = player.y + Math.sin(aimDirection) * dist;

    this.activeExplosives.push({
      type: "grenade",
      ownerId: player.playerId,
      targetX,
      targetY,
      detonateTick: serverTick + GRENADE_FUSE_TICKS,
    });

    broadcast(
      createGrenadeEffectPacket(
        player.playerId,
        player.x,
        player.y,
        targetX,
        targetY,
      ),
    );
  }

  public throwFlashbang(
    player: Player,
    aimDirection: number,
    aimDistance: number,
    broadcast: (buf: ArrayBuffer) => void,
  ): void {
    const dist = Math.min(Math.max(5.0, aimDistance), FLASHBANG_THROW_RANGE);
    const targetX = player.x + Math.cos(aimDirection) * dist;
    const targetY = player.y + Math.sin(aimDirection) * dist;

    broadcast(
      createFlashbangEffectPacket(
        player.playerId,
        player.x,
        player.y,
        targetX,
        targetY,
      ),
    );
  }

  public throwEmp(
    player: Player,
    aimDirection: number,
    aimDistance: number,
    serverTick: number,
    broadcast: (buf: ArrayBuffer) => void,
  ): void {
    const dist = Math.min(Math.max(5.0, aimDistance), 40.0);
    const targetX = player.x + Math.cos(aimDirection) * dist;
    const targetY = player.y + Math.sin(aimDirection) * dist;

    this.activeExplosives.push({
      type: "emp",
      ownerId: player.playerId,
      targetX,
      targetY,
      detonateTick: serverTick + 90,
    });

    broadcast(
      createEmpEffectPacket(
        player.playerId,
        player.x,
        player.y,
        targetX,
        targetY,
      ),
    );
  }

  public queueTeleport(
    player: Player,
    aimDirection: number,
    aimDistance: number,
    mapWidth: number,
    mapHeight: number,
    serverTick: number,
    broadcast: (buf: ArrayBuffer) => void,
    building?: BuildingManager,
  ): boolean {
    const dist = Math.min(Math.max(5.0, aimDistance), TELEPORT_MAX_RANGE);
    const targetX = Math.max(
      0.0,
      Math.min(mapWidth, player.x + Math.cos(aimDirection) * dist),
    );
    const targetY = Math.max(
      0.0,
      Math.min(mapHeight, player.y + Math.sin(aimDirection) * dist),
    );

    // Target cannot be inside grayed-out territory (ownerId === 1)
    if (
      building &&
      building.isPointInsideGrayedOutTerritory(targetX, targetY, PLAYER_RADIUS)
    ) {
      return false;
    }

    // Broadcast Opcode 27 so client starts portal shrink/grow animation (Dl[5] * 500 = 500ms)
    broadcast(createTeleportEffectPacket(player.playerId, targetX, targetY));

    // Queue physical position update after TELEPORT_DELAY_TICKS (500ms at 60 Hz = 30 ticks)
    this.pendingTeleports.push({
      player,
      targetX,
      targetY,
      executeTick: serverTick + TELEPORT_DELAY_TICKS,
    });
    return true;
  }

  public updatePendingTeleports(
    serverTick: number,
    building?: BuildingManager,
  ): void {
    const remaining: PendingTeleport[] = [];
    for (const tp of this.pendingTeleports) {
      if (serverTick >= tp.executeTick) {
        if (tp.player.alive) {
          if (
            !building ||
            !building.isPointInsideGrayedOutTerritory(
              tp.targetX,
              tp.targetY,
              PLAYER_RADIUS,
            )
          ) {
            tp.player.x = tp.targetX;
            tp.player.y = tp.targetY;
          }
          tp.player.sx = 0;
          tp.player.sy = 0;
        }
      } else {
        if (tp.player.alive) {
          tp.player.sx = 0;
          tp.player.sy = 0;
        }
        remaining.push(tp);
      }
    }
    this.pendingTeleports = remaining;
  }

  public updateExplosives(
    serverTick: number,
    players: Map<number, Player>,
    building: BuildingManager,
    broadcast: (buf: ArrayBuffer) => void,
    onKillPlayer: (
      victim: Player,
      cause: DeathCause,
      killerId: number,
      wallOwnerId: number,
    ) => void,
    onScoreEarned: (playerId: number, points: number, xp: number) => void,
    sendToPlayer?: (player: Player, buf: ArrayBuffer) => void,
  ): void {
    const remaining: ActiveExplosive[] = [];
    for (const exp of this.activeExplosives) {
      if (serverTick < exp.detonateTick) {
        remaining.push(exp);
        continue;
      }

      const radius = GRENADE_BLAST_RADIUS;

      if (exp.type === "grenade") {
        const dotsToDestroy: number[] = [];
        for (const d of building.dots.values()) {
          if (d.ownerId === exp.ownerId || d.ownerId === 1) continue;
          if (isDotShieldActive(d, serverTick)) continue; // Shielded towers resist explosion
          const dist = Math.hypot(d.x - exp.targetX, d.y - exp.targetY);
          if (dist <= radius) {
            dotsToDestroy.push(d.dotId);
          }
        }
        for (const dotId of dotsToDestroy) {
          const d = building.dots.get(dotId);
          if (d) {
            broadcast(
              createDotDestroyedPacket(d.dotId, 0, d.ownerId, d.x, d.y),
            );
            building.destroyDot(d.dotId, broadcast);
            onScoreEarned(exp.ownerId, DESTROY_TOWER_SCORE, DESTROY_TOWER_SCORE);

            // Unanchor any player anchored to this broken dot
            for (const p of players.values()) {
              if (p.activeAnchorDotId === dotId) {
                p.activeAnchorDotId = null;
                if (sendToPlayer) {
                  sendToPlayer(p, createActiveAnchorDotPacket(0));
                }
              }
            }
          }
        }

        for (const p of players.values()) {
          if (
            !p.alive ||
            p.playerId === exp.ownerId ||
            (p.isClone && p.cloneOwnerId === exp.ownerId)
          )
            continue;
          const dist = Math.hypot(p.x - exp.targetX, p.y - exp.targetY);
          const pRadius = PLAYER_RADIUS * getSkinSizeRatio(p.skin);
          if (dist <= radius + pRadius) {
            if (p.isClone) {
              p.alive = false;
              players.delete(p.playerId);
              if (p.cloneOwnerId) {
                const owner = players.get(p.cloneOwnerId);
                if (owner) owner.cloneEntityId = undefined;
              }
              broadcast(
                createPlayerDeathPacket(
                  p.playerId,
                  DeathCause.Explosion,
                  exp.ownerId,
                  50.0,
                  0,
                ),
              );
              onScoreEarned(exp.ownerId, KILL_SCORE, KILL_SCORE);
              continue;
            }

            if (
              p.superpowerActive &&
              p.selectedSuperpower === SuperpowerType.Shield
            ) {
              p.superpowerActive = false;
              p.superpowerCharge = 0.0;
              p.superpowerDurationTicks = 0;
              if (sendToPlayer) {
                sendToPlayer(p, createSuperpowerUpdatePacket(0.0, false));
              } else {
                broadcast(createSuperpowerUpdatePacket(0.0, false));
              }
            } else {
              if (p.cloneEntityId) {
                const clone = players.get(p.cloneEntityId);
                if (clone) {
                  clone.alive = false;
                  players.delete(p.cloneEntityId);
                  broadcast(
                    createPlayerDeathPacket(
                      clone.playerId,
                      DeathCause.Explosion,
                      exp.ownerId,
                      50.0,
                      0,
                    ),
                  );
                }
                p.cloneEntityId = undefined;
              }
              onKillPlayer(p, DeathCause.Explosion, exp.ownerId, 0);
              onScoreEarned(exp.ownerId, KILL_SCORE, KILL_SCORE);
            }
          }
        }
      } else if (exp.type === "emp") {
        for (const p of players.values()) {
          if (
            !p.alive ||
            p.playerId === exp.ownerId ||
            (p.isClone && p.cloneOwnerId === exp.ownerId)
          )
            continue;
          const dist = Math.hypot(p.x - exp.targetX, p.y - exp.targetY);
          const pRadius = PLAYER_RADIUS * getSkinSizeRatio(p.skin);
          if (dist <= radius + pRadius) {
            p.superpowerActive = false;
            p.superpowerCharge = 0.0;
            p.superpowerDurationTicks = 0;
            if (sendToPlayer) {
              sendToPlayer(p, createSuperpowerUpdatePacket(0.0, false));
            } else {
              broadcast(createSuperpowerUpdatePacket(0.0, false));
            }
          }
        }
      }
    }
    this.activeExplosives = remaining;
  }
}
