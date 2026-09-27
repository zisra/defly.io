import type { WebSocket } from "ws";
import {
  ClientOpcode,
  DeathCause,
  MapShape,
  ServerOpcode,
  type Bullet,
  type Dot,
  type Line,
  type Player,
  type Zone,
} from "../constants/types";
import {
  createBatchDotsPacket,
  createBatchLinesPacket,
  createBulletSpawnPacket,
  createChatMessagePacket,
  createDotDestroyedPacket,
  createDotPacket,
  createDotRepairedPacket,
  createGameInitPacket,
  createGameOverStatsPacket,
  createGameWonPacket,
  createInactivityKickPacket,
  createInputAckPacket,
  createKothCoordinatesPacket,
  createLinePacket,
  createMapDominancePacket,
  createMapUnavailablePacket,
  createMinimapScanlinesPacket,
  createMinimapSnapshotAllPacket,
  createMinimapSnapshotSinglePacket,
  createPlayerDeathPacket,
  createPlayerDisguisePacket,
  createPlayerLevelSyncPacket,
  createPlayerMetadataPacket,
  createPlayerTerritoryWipePacket,
  createPongPacket,
  createRespawnLevelPacket,
  createSpawnLosePacket,
  createSpectateTargetPacket,
  createSpectatorTargetAimPacket,
  createSuperpowerPromptPacket,
  createSuperpowerUpdatePacket,
  createTickPacket,
  createZonePacket,
  parseChatPacket,
  parseInputPacket,
  parseLoginPacket,
  parseRespawnPacket,
  parseSpectatePacket,
  parseSuperpowerSelect,
  parseSuperpowerUse,
  parseUpgradePacket,
} from "../network/packets";
import { BuildingManager } from "./building";
import { CombatManager } from "./combat";
import {
  distPointToSegment,
  isPointInPolygon,
  rasterizePolygonToMinimapSpans,
  type Point,
} from "./geometry";
import { LeaderboardManager } from "./leaderboard";
import { PlayerManager } from "./player";
import {
  AFK_TIMEOUT_MS,
  ENABLED_SUPERPOWERS,
  MAP_HEIGHT,
  MAP_INDEX,
  MAP_SHAPE,
  MAP_WIDTH,
  NEAR_BULLET_DISTANCE,
  NEAR_PLAYER_DISTANCE,
  NEAR_WALL_DISTANCE,
  SAFE_MODE,
  SAFE_SPAWN_MAX_WAIT_MS,
  STARTING_LEVEL,
  WIN_DOMINANCE_PERCENT,
  WIN_RESET_COUNTDOWN_TICKS,
} from "../constants/game";
import { loadMapByIndex, type ParsedMap } from "../mapFiles";
import { findSafeRandomSpawn } from "../utils/randomSpawn";

export interface ClientKnownEntities {
  knownDots: Set<number>;
  knownLines: Set<number>;
  knownZones: Set<number>;
  knownBullets: Set<number>;
}

export interface PendingConnection {
  ws: WebSocket;
  username: string;
  sessionId: string;
  selectedSkin: number;
  gamesPlayed: number;
  badgeId: number;
  requestTime: number;
  lastOpcode1Time: number;
}

export interface PendingRespawn {
  playerId: number;
  skinId: number;
  requestTime: number;
  lastOpcode1Time: number;
}

export class GameWorld {
  public serverTick = 0;
  public mapWidth = MAP_WIDTH;
  public mapHeight = MAP_HEIGHT;
  public mapShape: MapShape = MAP_SHAPE;
  public safeMode: boolean = SAFE_MODE;
  public koth: { x1: number; y1: number; x2: number; y2: number } | null = null;

  public players = new Map<number, Player>();
  public wsToPlayer = new Map<WebSocket, Player>();
  public playerToWs = new Map<number, WebSocket>();
  public clientStates = new Map<WebSocket, ClientKnownEntities>();
  public pendingConnections = new Map<WebSocket, PendingConnection>();
  public pendingRespawns = new Map<number, PendingRespawn>();

  public building = new BuildingManager();
  public combat = new CombatManager();
  public playerManager = new PlayerManager();
  public leaderboard = new LeaderboardManager();

  public matchWon = false;
  public matchResetTicks = 0;
  public winnerPlayerId = 0;

  constructor() {
    if (MAP_INDEX >= 0) {
      const map = loadMapByIndex(MAP_INDEX);
      if (map) {
        this.loadMap(map);
      }
    }
  }

  /**
   * Loads a parsed map into the world. KOTH bounds are only set if present in the map file.
   */
  public loadMap(map: ParsedMap): void {
    this.mapWidth = map.width;
    this.mapHeight = map.height;
    this.building.loadMapGeometry(
      map.dots,
      map.lines,
      map.zones,
      map.width,
      map.height,
      this.mapShape,
    );
    this.playerManager.setMapDimensions(map.width, map.height, this.mapShape);
    this.leaderboard.setMapDimensions(map.width, map.height, this.mapShape);
    this.koth = map.koth || null;
  }

  public setMapDimensions(
    width: number,
    height: number,
    shape: MapShape = MAP_SHAPE,
  ): void {
    this.mapWidth = width;
    this.mapHeight = height;
    this.mapShape = shape;
    this.building.setMapDimensions(width, height, shape);
    this.playerManager.setMapDimensions(width, height, shape);
    this.leaderboard.setMapDimensions(width, height, shape);
  }

  public getPlayerViewCoords(player: Player): { x: number; y: number } {
    if (player.spectatingTargetId) {
      const target = this.players.get(player.spectatingTargetId);
      if (target) {
        return { x: target.x, y: target.y };
      }
    }
    return { x: player.x, y: player.y };
  }

  public broadcast(buf: ArrayBuffer): void {
    const raw = Buffer.from(buf);
    const opcode = raw[0];

    if (!this.safeMode) {
      this.broadcastAll(raw);
      return;
    }

    switch (opcode) {
      case ServerOpcode.DotCreated: {
        if (raw.byteLength >= 17) {
          const dotId = raw.readInt32BE(1);
          const dotX = raw.readFloatBE(9);
          const dotY = raw.readFloatBE(13);
          for (const [ws, player] of this.wsToPlayer) {
            if (ws.readyState === 1) {
              const coords = this.getPlayerViewCoords(player);
              if (
                Math.hypot(dotX - coords.x, dotY - coords.y) <=
                NEAR_WALL_DISTANCE
              ) {
                const state = this.clientStates.get(ws);
                if (state) state.knownDots.add(dotId);
                ws.send(raw);
              }
            }
          }
        } else {
          this.broadcastAll(raw);
        }
        break;
      }

      case ServerOpcode.LineCreated: {
        if (raw.byteLength >= 17) {
          const lineId = raw.readInt32BE(1);
          const dot1Id = raw.readInt32BE(9);
          const dot2Id = raw.readInt32BE(13);
          const d1 = this.building.dots.get(dot1Id);
          const d2 = this.building.dots.get(dot2Id);

          for (const [ws, player] of this.wsToPlayer) {
            if (ws.readyState === 1) {
              const coords = this.getPlayerViewCoords(player);
              let isNear = false;
              if (d1 && d2) {
                const nearEndpoint =
                  Math.hypot(d1.x - coords.x, d1.y - coords.y) <=
                    NEAR_WALL_DISTANCE ||
                  Math.hypot(d2.x - coords.x, d2.y - coords.y) <=
                    NEAR_WALL_DISTANCE;
                isNear =
                  nearEndpoint ||
                  distPointToSegment(
                    coords.x,
                    coords.y,
                    d1.x,
                    d1.y,
                    d2.x,
                    d2.y,
                  ) <= NEAR_WALL_DISTANCE;
              } else {
                isNear = true;
              }

              if (isNear) {
                const state = this.clientStates.get(ws);
                if (state) {
                  if (d1 && !state.knownDots.has(d1.dotId)) {
                    state.knownDots.add(d1.dotId);
                    this.sendTo(ws, createDotPacket(d1));
                  }
                  if (d2 && !state.knownDots.has(d2.dotId)) {
                    state.knownDots.add(d2.dotId);
                    this.sendTo(ws, createDotPacket(d2));
                  }
                  state.knownLines.add(lineId);
                }
                ws.send(raw);
              }
            }
          }
        } else {
          this.broadcastAll(raw);
        }
        break;
      }

      case ServerOpcode.ZoneCreatedAnimated:
      case ServerOpcode.ZoneCreatedStatic: {
        if (raw.byteLength >= 5) {
          const zoneId = raw.readInt32BE(1);
          const z = this.building.zones.get(zoneId);
          for (const [ws, player] of this.wsToPlayer) {
            if (ws.readyState === 1) {
              const coords = this.getPlayerViewCoords(player);
              let isNear = true;
              if (z && z.bounds) {
                isNear =
                  coords.x + NEAR_WALL_DISTANCE >= z.bounds.minX &&
                  coords.x - NEAR_WALL_DISTANCE <= z.bounds.maxX &&
                  coords.y + NEAR_WALL_DISTANCE >= z.bounds.minY &&
                  coords.y - NEAR_WALL_DISTANCE <= z.bounds.maxY;
              }
              if (isNear) {
                const state = this.clientStates.get(ws);
                if (state) state.knownZones.add(zoneId);
                ws.send(raw);
              }
            }
          }
        } else {
          this.broadcastAll(raw);
        }
        break;
      }

      case ServerOpcode.DotDestroyed: {
        if (raw.byteLength >= 5) {
          const dotId = raw.readInt32BE(1);
          const dot = this.building.dots.get(dotId);
          for (const [ws, player] of this.wsToPlayer) {
            if (ws.readyState === 1) {
              const state = this.clientStates.get(ws);
              const known = state ? state.knownDots.has(dotId) : false;
              const coords = this.getPlayerViewCoords(player);
              const near =
                dot &&
                Math.hypot(dot.x - coords.x, dot.y - coords.y) <=
                  NEAR_WALL_DISTANCE;
              if (known || near) {
                if (state) state.knownDots.delete(dotId);
                ws.send(raw);
              }
            }
          }
        } else {
          this.broadcastAll(raw);
        }
        break;
      }

      case ServerOpcode.BulletRemove: {
        if (raw.byteLength >= 5) {
          const bulletId = raw.readInt32BE(1);
          for (const [ws, _player] of this.wsToPlayer) {
            if (ws.readyState === 1) {
              const state = this.clientStates.get(ws);
              if (state && state.knownBullets.has(bulletId)) {
                state.knownBullets.delete(bulletId);
                ws.send(raw);
              }
            }
          }
        } else {
          this.broadcastAll(raw);
        }
        break;
      }

      case ServerOpcode.ZoneRemoveAnimated:
      case ServerOpcode.ZoneRemoveStatic: {
        if (raw.byteLength >= 5) {
          const zoneId = raw.readInt32BE(1);
          for (const [ws, _player] of this.wsToPlayer) {
            if (ws.readyState === 1) {
              const state = this.clientStates.get(ws);
              if (state && state.knownZones.has(zoneId)) {
                state.knownZones.delete(zoneId);
                ws.send(raw);
              }
            }
          }
        } else {
          this.broadcastAll(raw);
        }
        break;
      }

      case ServerOpcode.DotRepaired: {
        if (raw.byteLength >= 5) {
          const dotId = raw.readInt32BE(1);
          const dot = this.building.dots.get(dotId);
          for (const [ws, player] of this.wsToPlayer) {
            if (ws.readyState === 1) {
              const state = this.clientStates.get(ws);
              const known = state ? state.knownDots.has(dotId) : false;
              const coords = this.getPlayerViewCoords(player);
              const near =
                dot &&
                Math.hypot(dot.x - coords.x, dot.y - coords.y) <=
                  NEAR_WALL_DISTANCE;
              if (known || near) {
                ws.send(raw);
              }
            }
          }
        } else {
          this.broadcastAll(raw);
        }
        break;
      }

      default: {
        this.broadcastAll(raw);
        break;
      }
    }
  }

  public broadcastAll(raw: Buffer): void {
    for (const ws of this.wsToPlayer.keys()) {
      if (ws.readyState === 1) {
        ws.send(raw);
      }
    }
  }

  public sendTo(ws: WebSocket, buf: ArrayBuffer): void {
    if (ws.readyState === 1) {
      ws.send(Buffer.from(buf));
    }
  }

  public sendToPlayer(player: Player, buf: ArrayBuffer): void {
    const ws = this.playerToWs.get(player.playerId);
    if (ws && ws.readyState === 1) {
      ws.send(Buffer.from(buf));
    }
  }

  public broadcastBulletSpawn(bullet: Bullet): void {
    for (const [ws, player] of this.wsToPlayer) {
      if (ws.readyState === 1) {
        const coords = this.getPlayerViewCoords(player);
        if (
          !this.safeMode ||
          Math.hypot(bullet.x - coords.x, bullet.y - coords.y) <=
            NEAR_BULLET_DISTANCE
        ) {
          const state = this.clientStates.get(ws);
          if (state) state.knownBullets.add(bullet.bulletId);
          ws.send(
            Buffer.from(createBulletSpawnPacket(bullet, player.ticksAlive)),
          );
        }
      }
    }
  }

  public streamNearWallsToPlayer(player: Player, ws: WebSocket): void {
    const state = this.clientStates.get(ws);
    if (!state) return;

    const coords = this.getPlayerViewCoords(player);
    const px = coords.x;
    const py = coords.y;

    const newDots: Dot[] = [];
    for (const d of this.building.dots.values()) {
      if (Math.hypot(d.x - px, d.y - py) <= NEAR_WALL_DISTANCE) {
        if (!state.knownDots.has(d.dotId)) {
          state.knownDots.add(d.dotId);
          newDots.push(d);
        }
      }
    }
    if (newDots.length > 0) {
      this.sendTo(ws, createBatchDotsPacket(newDots));
    }

    const newLines: Line[] = [];
    for (const l of this.building.lines.values()) {
      const d1 = this.building.dots.get(l.dot1Id);
      const d2 = this.building.dots.get(l.dot2Id);
      if (!d1 || !d2) continue;

      const nearEndpoint =
        Math.hypot(d1.x - px, d1.y - py) <= NEAR_WALL_DISTANCE ||
        Math.hypot(d2.x - px, d2.y - py) <= NEAR_WALL_DISTANCE;

      if (
        nearEndpoint ||
        distPointToSegment(px, py, d1.x, d1.y, d2.x, d2.y) <=
          NEAR_WALL_DISTANCE
      ) {
        if (!state.knownLines.has(l.lineId)) {
          if (!state.knownDots.has(d1.dotId)) {
            state.knownDots.add(d1.dotId);
            this.sendTo(ws, createDotPacket(d1));
          }
          if (!state.knownDots.has(d2.dotId)) {
            state.knownDots.add(d2.dotId);
            this.sendTo(ws, createDotPacket(d2));
          }
          state.knownLines.add(l.lineId);
          newLines.push(l);
        }
      }
    }
    if (newLines.length > 0) {
      this.sendTo(ws, createBatchLinesPacket(newLines));
    }

    for (const z of this.building.zones.values()) {
      if (state.knownZones.has(z.zoneId)) continue;
      const b = z.bounds;
      if (
        b &&
        px + NEAR_WALL_DISTANCE >= b.minX &&
        px - NEAR_WALL_DISTANCE <= b.maxX &&
        py + NEAR_WALL_DISTANCE >= b.minY &&
        py - NEAR_WALL_DISTANCE <= b.maxY
      ) {
        this.ensureZoneDependenciesKnown(ws, state, z);
        state.knownZones.add(z.zoneId);
        this.sendTo(ws, createZonePacket(z, false));
      }
    }
  }

  /**
   * Ensures all lines and dots of a zone are known to the client before the zone packet is sent.
   */
  private ensureZoneDependenciesKnown(
    ws: WebSocket,
    state: ClientKnownEntities,
    z: Zone,
  ): void {
    const missingDots: Dot[] = [];
    if (z.dotIds) {
      for (const dId of z.dotIds) {
        if (!state.knownDots.has(dId)) {
          const d = this.building.dots.get(dId);
          if (d) {
            state.knownDots.add(d.dotId);
            missingDots.push(d);
          }
        }
      }
    }
    const missingLines: Line[] = [];
    for (const zl of z.lines) {
      const line = this.building.lines.get(zl.lineId);
      if (!line) continue;
      const d1 = this.building.dots.get(line.dot1Id);
      const d2 = this.building.dots.get(line.dot2Id);
      if (d1 && !state.knownDots.has(d1.dotId)) {
        state.knownDots.add(d1.dotId);
        missingDots.push(d1);
      }
      if (d2 && !state.knownDots.has(d2.dotId)) {
        state.knownDots.add(d2.dotId);
        missingDots.push(d2);
      }
      if (!state.knownLines.has(line.lineId)) {
        state.knownLines.add(line.lineId);
        missingLines.push(line);
      }
    }
    if (missingDots.length > 0) {
      this.sendTo(ws, createBatchDotsPacket(missingDots));
    }
    if (missingLines.length > 0) {
      this.sendTo(ws, createBatchLinesPacket(missingLines));
    }
  }

  /**
   * Streams spectated player's crosshair aim angle/dist & muzzle flash to all their active spectators (Opcode 58).
   */
  public streamSpectatorAim(player: Player, force = false): void {
    if (!player.alive) return;
    const now = Date.now();
    const shootingChanged = player.shooting !== player.lastStreamedShooting;
    const intervalElapsed = now - (player.lastAimStreamTime || 0) >= 80;

    if (!force && !shootingChanged && !intervalElapsed) {
      return;
    }

    player.lastAimStreamTime = now;
    player.lastStreamedShooting = player.shooting;

    let packet: ArrayBuffer | null = null;
    for (const [ws, spectator] of this.wsToPlayer) {
      if (
        !spectator.alive &&
        spectator.spectatingTargetId === player.playerId &&
        ws.readyState === 1
      ) {
        if (!packet) {
          packet = createSpectatorTargetAimPacket(
            player.playerId,
            player.aimDirection,
            player.aimDistance,
            player.shooting,
          );
        }
        this.sendTo(ws, packet);
      }
    }
  }

  public handleSpectateSwitch(
    player: Player,
    ws: WebSocket,
    direction: number,
    targetPlayerId?: number,
  ): void {
    player.lastActiveTime = Date.now();

    // 1. Direct target specified
    if (targetPlayerId !== undefined && targetPlayerId > 0) {
      const target = this.players.get(targetPlayerId);
      if (target && target.alive && !target.isClone) {
        player.spectatingTargetId = target.playerId;
        this.sendTo(ws, createSpectateTargetPacket(target.playerId));
        this.sendTo(
          ws,
          createSpectatorTargetAimPacket(
            target.playerId,
            target.aimDirection,
            target.aimDistance,
            target.shooting,
          ),
        );
        if (this.safeMode) {
          this.streamNearWallsToPlayer(player, ws);
        }
        return;
      }
    }

    if (targetPlayerId === -1) {
      // Exit spectating
      player.spectatingTargetId = null;
      this.sendTo(ws, createSpectateTargetPacket(0));
      return;
    }

    // 2. Cycle alive players (next / prev)
    const alivePlayers = [...this.players.values()].filter(
      (p) => p.alive && !p.isClone && p.playerId !== player.playerId,
    );

    if (alivePlayers.length === 0) {
      player.spectatingTargetId = null;
      this.sendTo(ws, createSpectateTargetPacket(0));
      return;
    }

    let currentIndex = alivePlayers.findIndex(
      (p) => p.playerId === player.spectatingTargetId,
    );

    if (currentIndex === -1) {
      currentIndex = 0;
    } else {
      if (direction === 1) {
        // Previous
        currentIndex =
          (currentIndex - 1 + alivePlayers.length) % alivePlayers.length;
      } else {
        // Next
        currentIndex = (currentIndex + 1) % alivePlayers.length;
      }
    }

    const nextTarget = alivePlayers[currentIndex];
    player.spectatingTargetId = nextTarget.playerId;
    this.sendTo(ws, createSpectateTargetPacket(nextTarget.playerId));
    this.sendTo(
      ws,
      createSpectatorTargetAimPacket(
        nextTarget.playerId,
        nextTarget.aimDirection,
        nextTarget.aimDistance,
        nextTarget.shooting,
      ),
    );

    if (this.safeMode) {
      this.streamNearWallsToPlayer(player, ws);
    }
  }

  public resetWorld(): void {
    // TODO: Handled by pm2 in the future. When a game is won, the process is killed so pm2 automatically restarts the server.
    console.log(
      `[World] Game won by player ${this.winnerPlayerId}! Killing process (TODO: will be handled by pm2 in the future).`,
    );
    process.exit(0);
  }

  /**
   * Main 60 Hz simulation tick.
   */
  public tick(): void {
    this.serverTick++;

    // Handle game win countdown and process termination (TODO: handled by pm2 in the future)
    if (this.matchWon) {
      if (this.matchResetTicks > 0) {
        this.matchResetTicks--;
        if (this.matchResetTicks <= 0) {
          this.resetWorld();
          return;
        }
      }
    }

    // Check pending spawn queues (60s wait, Opcode 1 every 250ms, spawn when cleared, close if > 60s)
    this.checkPendingSpawns();

    // Inactivity check every 60 ticks (1 sec)
    if (this.serverTick % 60 === 0) {
      const now = Date.now();
      for (const [ws, player] of this.wsToPlayer) {
        if (
          ws.readyState === 1 &&
          now - player.lastActiveTime > AFK_TIMEOUT_MS
        ) {
          console.log(
            `[!] Kicking player ${player.username} (ID: ${player.playerId}) for AFK inactivity`,
          );
          this.sendTo(ws, createInactivityKickPacket());
          ws.close(1000, "Kicked for inactivity");
        }
      }
    }

    // 0. Advance pending teleports
    this.combat.updatePendingTeleports(this.serverTick, this.building);

    // 0b. Advance ticksAlive for all connected players (alive or spectating)
    for (const player of this.players.values()) {
      if (!player.isClone) {
        player.ticksAlive++;
      }
    }

    // 1. Advance kinematics for all alive players
    for (const player of this.players.values()) {
      if (player.alive) {
        if (player.isClone) {
          // Clone behavior: mirrors owner aim direction.
          // When shooting is on, clone moves in the SAME direction (parallel) to original player.
          // When shooting is off, clone moves in the OPPOSITE direction to original player.
          // Building does not stop or pause the clone's movement. Clone never builds dots.
          const owner = player.cloneOwnerId
            ? this.players.get(player.cloneOwnerId)
            : undefined;
          if (owner && owner.alive) {
            player.aimDirection = owner.aimDirection;
            player.rotation = owner.aimDirection;

            if (owner.moving) {
              player.moving = true;
              if (owner.shooting) {
                // Move in the SAME direction (parallel) as owner while shooting
                player.moveDirection = owner.moveDirection;
              } else {
                // Move in the OPPOSITE direction to owner when not shooting
                player.moveDirection = owner.moveDirection + Math.PI;
              }
            } else {
              player.moving = false;
            }
            this.playerManager.stepPlayerKinematics(player, this.building);
          } else {
            // Owner died or disconnected, remove clone
            player.alive = false;
            this.players.delete(player.playerId);
            continue;
          }
        } else {
          this.playerManager.stepPlayerKinematics(player, this.building);

          // Check if player helicopter passes over any friendly dot to switch/connect anchor
          this.building.checkPlayerPassOverDots(
            player,
            (b) => this.broadcast(b),
            (b) => this.sendToPlayer(player, b),
            (pid, pts, xp) => this.awardScoreAndXP(pid, pts, xp),
          );

          // Advance shooting if shooting flag is held (clone also fires parallel stream)
          this.combat.handlePlayerShooting(
            player,
            this.serverTick,
            (b) => this.broadcast(b),
            this.players,
            (bullet) => this.broadcastBulletSpawn(bullet),
          );

          if (player.lastShotTick === this.serverTick) {
            this.streamSpectatorAim(player, true);
          }

          // Advance superpower timers / fuel bar
          this.playerManager.updateSuperpowerTick(
            player,
            this.serverTick,
            (b) => this.sendToPlayer(player, b),
            this.players,
          );
        }
      }
    }

    // Stream near walls to players every 5 ticks (12 times/sec) when safeMode is active
    if (this.serverTick % 5 === 0 && this.safeMode) {
      for (const [ws, player] of this.wsToPlayer) {
        if (
          (player.alive || player.spectatingTargetId) &&
          ws.readyState === 1
        ) {
          this.streamNearWallsToPlayer(player, ws);
        }
      }
    }

    // 2. Advance bullets & resolve projectile collisions
    this.combat.updateBullets(
      this.players,
      this.building,
      (b) => this.broadcast(b),
      (victim, cause, killerId, wallOwnerId) =>
        this.killPlayer(victim, cause, killerId, wallOwnerId),
      (pId, points, xp) => this.awardScoreAndXP(pId, points, xp),
      this.serverTick,
      (p, b) => this.sendToPlayer(p, b),
      (bullet) => this.broadcastBulletSpawn(bullet),
    );

    // 3. Resolve player vs wall & player vs player collisions
    this.combat.checkPlayerCollisions(
      this.players,
      this.building,
      (victim, cause, killerId, wallOwnerId) =>
        this.killPlayer(victim, cause, killerId, wallOwnerId),
      (pId, points, xp) => this.awardScoreAndXP(pId, points, xp),
    );

    // 3.5 Advance active explosives (grenades, EMPs)
    this.combat.updateExplosives(
      this.serverTick,
      this.players,
      this.building,
      (b) => this.broadcast(b),
      (victim, cause, killerId, wallOwnerId) =>
        this.killPlayer(victim, cause, killerId, wallOwnerId),
      (pId, points, xp) => this.awardScoreAndXP(pId, points, xp),
      (p, b) => this.sendToPlayer(p, b),
    );

    // 4. Send 60 FPS tick update (Opcode 4) with individual ticksAlive to each connected player
    const allPlayersList = [...this.players.values()];
    for (const [ws, player] of this.wsToPlayer) {
      if (ws.readyState === 1) {
        let playersToSend = allPlayersList;
        // In SAFE mode, only send near players unless player is dominant (80% radar visibility)
        if (
          this.safeMode &&
          this.leaderboard.dominantPlayerId !== player.playerId
        ) {
          const viewTarget = player.spectatingTargetId
            ? this.players.get(player.spectatingTargetId)
            : player;
          const targetX = viewTarget ? viewTarget.x : player.x;
          const targetY = viewTarget ? viewTarget.y : player.y;

          playersToSend = allPlayersList.filter(
            (p) =>
              p.playerId === player.playerId ||
              (player.spectatingTargetId &&
                p.playerId === player.spectatingTargetId) ||
              Math.hypot(p.x - targetX, p.y - targetY) <= NEAR_PLAYER_DISTANCE,
          );
        }
        ws.send(
          Buffer.from(createTickPacket(player.ticksAlive, playersToSend)),
        );
      }
    }

    // 5. Leaderboard, territory, dominance update every 60 ticks (1 sec)
    if (this.serverTick % 60 === 0) {
      this.triggerLeaderboardUpdate(true);
    }
  }

  public triggerLeaderboardUpdate(checkGameWon = false): void {
    this.leaderboard.updateLeaderboardAndTerritory(
      this.players,
      this.building.zones,
      (b) => this.broadcast(b),
      (p, b) => this.sendToPlayer(p, b),
      checkGameWon
        ? (winnerId, restartTicks) => {
            if (!this.matchWon) {
              this.matchWon = true;
              this.winnerPlayerId = winnerId;
              this.matchResetTicks = restartTicks;
              this.broadcast(createGameWonPacket(restartTicks));
              // Send spawn-lose (Opcode 55) to dead opponents
              for (const p of this.players.values()) {
                if (p.playerId !== winnerId && !p.alive) {
                  this.sendToPlayer(p, createSpawnLosePacket());
                }
              }
            }
          }
        : undefined,
    );
  }

  /**
   * Awards score and XP to a player and checks for level up.
   */
  public awardScoreAndXP(playerId: number, points: number, xp: number): void {
    const player = this.players.get(playerId);
    if (!player || !player.alive) return;

    player.score += points;
    this.playerManager.addXP(player, xp, (b) => this.sendToPlayer(player, b));
  }

  /**
   * Kills a player, wipes their territory, and sends game over stats.
   */
  public killPlayer(
    victim: Player,
    cause: DeathCause,
    killerId = 0,
    wallOwnerId = 0,
  ): void {
    if (!victim.alive) return;

    victim.alive = false;
    victim.sx = 0;
    victim.sy = 0;
    victim.shooting = false;
    victim.moving = false;
    victim.superpowerActive = false;
    victim.activeAnchorDotId = null;

    if (victim.cloneEntityId) {
      const clone = this.players.get(victim.cloneEntityId);
      if (clone) {
        clone.alive = false;
        this.players.delete(victim.cloneEntityId);
        this.broadcast(
          createPlayerDeathPacket(clone.playerId, cause, killerId, 50.0, 0),
        );
      }
      victim.cloneEntityId = undefined;
    }

    // 1. Broadcast death event (Opcode 10)
    this.broadcast(
      createPlayerDeathPacket(
        victim.playerId,
        cause,
        killerId,
        50.0,
        wallOwnerId,
      ),
    );

    // 2. Broadcast territory wipe (Opcode 52)
    this.broadcast(createPlayerTerritoryWipePacket(victim.playerId));

    // 3. Clear victim's minimap scanlines before removing geometry
    for (const z of this.building.zones.values()) {
      if (z.ownerId === victim.playerId && z.dotIds) {
        const vertices = z.dotIds
          .map((id) => this.building.dots.get(id))
          .filter(Boolean)
          .map((d) => ({ x: d!.x, y: d!.y }));
        const spans = rasterizePolygonToMinimapSpans(
          vertices,
          this.mapWidth,
          this.mapHeight,
        );
        if (spans.length > 0) {
          this.broadcast(createMinimapScanlinesPacket(-victim.playerId, spans));
        }
      }
    }

    // 4. Remove victim's geometry from world
    let victimArea = 0;
    for (const z of this.building.zones.values()) {
      if (z.ownerId === victim.playerId) {
        victimArea += z.areaScore;
      }
    }
    this.building.removePlayerGeometry(victim.playerId, (b) =>
      this.broadcast(b),
    );

    // 5. Spectator target selection
    const killer =
      killerId > 0 && killerId !== victim.playerId
        ? this.players.get(killerId)
        : null;
    if (killer && killer.alive && !killer.isClone) {
      victim.spectatingTargetId = killer.playerId;
      this.sendToPlayer(victim, createSpectateTargetPacket(killer.playerId));
      this.sendToPlayer(
        victim,
        createSpectatorTargetAimPacket(
          killer.playerId,
          killer.aimDirection,
          killer.aimDistance,
          killer.shooting,
        ),
      );
    } else {
      const victimWs = this.playerToWs.get(victim.playerId);
      if (victimWs) {
        this.handleSpectateSwitch(victim, victimWs, 0);
      }
    }

    // Auto-advance any other players who were spectating the victim
    for (const other of this.players.values()) {
      if (other.spectatingTargetId === victim.playerId) {
        const otherWs = this.playerToWs.get(other.playerId);
        if (otherWs) {
          this.handleSpectateSwitch(other, otherWs, 0);
        }
      }
    }

    // 6. Send GameOverStats (Opcode 34) to victim for respawn screen
    const totalMapArea = this.mapWidth * this.mapHeight;
    const mapControlledPercent =
      totalMapArea > 0 ? (victimArea / totalMapArea) * 100 : 0;
    const coinsEarned = Math.floor(victim.score / 100);

    this.sendToPlayer(
      victim,
      createGameOverStatsPacket(
        mapControlledPercent,
        victim.score,
        coinsEarned,
      ),
    );

    // 7. Send RespawnLevel (Opcode 47) so respawn button renders level text
    this.sendToPlayer(victim, createRespawnLevelPacket(STARTING_LEVEL));

    // 8. If enemy holds 80% dominance or match is won, send SpawnLose (Opcode 55) to block respawn
    if (
      (this.leaderboard.dominantPlayerId > 0 &&
        victim.playerId !== this.leaderboard.dominantPlayerId) ||
      this.matchWon
    ) {
      this.sendToPlayer(victim, createSpawnLosePacket());
    }

    // 9. Update leaderboard immediately so killed player is removed until they respawn
    this.triggerLeaderboardUpdate(false);
  }

  /**
   * Handles incoming WebSocket binary message.
   */
  public handleMessage(ws: WebSocket, data: Buffer): void {
    const ab = data.buffer.slice(
      data.byteOffset,
      data.byteOffset + data.byteLength,
    ) as ArrayBuffer;
    const dv = new DataView(ab);
    if (dv.byteLength < 1) return;

    const opcode = dv.getUint8(0);

    // 1. Handshake (Opcode 1)
    if (opcode === 1) {
      const login = parseLoginPacket(ab);
      if (!login) return;

      const safeSpawn = findSafeRandomSpawn(
        this.building,
        this.players,
        this.mapWidth,
        this.mapHeight,
        this.mapShape,
      );

      if (!safeSpawn) {
        console.warn(
          `[!] No safe spawn spot for ${login.username}. Waiting for map to clear...`,
        );
        this.pendingConnections.set(ws, {
          ws,
          username: login.username,
          sessionId: login.sessionId,
          selectedSkin: login.selectedSkin,
          gamesPlayed: login.gamesPlayed,
          badgeId: login.badgeId,
          requestTime: Date.now(),
          lastOpcode1Time: Date.now(),
        });
        this.sendTo(ws, createMapUnavailablePacket());
        return;
      }

      this.completePlayerJoin(ws, login, safeSpawn);
      return;
    }

    const player = this.wsToPlayer.get(ws);
    if (!player) {
      // If client is just checking ping before handshake
      if (opcode === 99) {
        this.sendTo(ws, createPongPacket());
      }
      return;
    }

    // Record last active time for AFK inactivity detection
    player.lastActiveTime = Date.now();

    switch (opcode) {
      // Opcode 2: Player Input (60 FPS)
      case 2: {
        this.sendTo(ws, createInputAckPacket());
        const input = parseInputPacket(ab);
        if (input && player.alive) {
          player.shooting = input.shooting;
          player.moving = input.moving;
          player.moveDirection = input.moveDirection;
          player.aimDirection = input.aimDirection;
          player.aimDistance = input.aimDistance;
          player.ping = input.ping;
          player.lastInputTick = this.serverTick;

          this.streamSpectatorAim(player);
        }
        break;
      }

      // Opcode 4: Respawn
      case 4: {
        const respawn = parseRespawnPacket(ab);
        if (respawn && !player.alive) {
          // If dominant enemy holds 80% dominance or match won, block respawn with Opcode 55
          if (
            (this.leaderboard.dominantPlayerId > 0 &&
              player.playerId !== this.leaderboard.dominantPlayerId) ||
            this.matchWon
          ) {
            this.sendTo(ws, createSpawnLosePacket());
            break;
          }

          const safeSpawn = findSafeRandomSpawn(
            this.building,
            this.players,
            this.mapWidth,
            this.mapHeight,
            this.mapShape,
          );

          if (!safeSpawn) {
            console.warn(
              `[!] No safe respawn spot for ${player.username}. Waiting for map to clear...`,
            );
            this.pendingRespawns.set(player.playerId, {
              playerId: player.playerId,
              skinId: respawn.skinId,
              requestTime: Date.now(),
              lastOpcode1Time: Date.now(),
            });
            this.sendTo(ws, createMapUnavailablePacket());
            break;
          }

          this.completePlayerRespawn(player, respawn.skinId, safeSpawn);
        }
        break;
      }

      // Opcode 5: Upgrade Skill
      case 5: {
        const upgrade = parseUpgradePacket(ab);
        if (upgrade) {
          this.playerManager.applyUpgrade(player, upgrade.skillIndex, (b) =>
            this.sendTo(ws, b),
          );
        }
        break;
      }

      // Opcode 6: Select Superpower
      case 6: {
        const sp = parseSuperpowerSelect(ab);
        if (sp) {
          this.playerManager.selectSuperpower(player, sp.superpowerId, (b) =>
            this.sendTo(ws, b),
          );
        }
        break;
      }

      // Opcode 7: Use Superpower
      case 7: {
        const use = parseSuperpowerUse(ab);
        if (use) {
          this.playerManager.useSuperpower(
            player,
            use.aimDirection,
            use.aimDistance,
            this.serverTick,
            (b) => this.sendTo(ws, b),
            (b) => this.broadcast(b),
            this.combat,
            this.players,
            this.building,
          );
        }
        break;
      }

      // Opcode 10: Chat Message
      case 10: {
        const chat = parseChatPacket(ab);
        if (chat && chat.text.trim()) {
          this.broadcast(
            createChatMessagePacket(player.playerId, chat.text.trim()),
          );
        }
        break;
      }

      // Opcode 12: Spectator Target Switch
      case ClientOpcode.SpectateTarget: {
        const spec = parseSpectatePacket(ab);
        if (spec) {
          this.handleSpectateSwitch(
            player,
            ws,
            spec.direction,
            spec.targetPlayerId,
          );
        }
        break;
      }

      // Opcode 16: Build / Place Dot
      case 16: {
        this.building.handleBuild(
          player,
          this.serverTick,
          (b) => this.broadcast(b),
          (b) => this.sendTo(ws, b),
          (pId, points, xp) => this.awardScoreAndXP(pId, points, xp),
        );
        break;
      }

      // Opcode 99: Ping (Latency check)
      case 99: {
        this.sendTo(ws, createPongPacket());
        break;
      }

      default:
        console.log(`[?] Unhandled opcode from ${player.username}:`, opcode);
        break;
    }
  }

  public completePlayerJoin(
    ws: WebSocket,
    login: {
      username: string;
      sessionId: string;
      selectedSkin: number;
      gamesPlayed: number;
      badgeId: number;
    },
    spawnPos: Point,
  ): void {
    const pId = this.playerManager.getNextId();
    const player = this.playerManager.createPlayer(
      pId,
      login.username,
      login.sessionId,
      login.selectedSkin,
      login.gamesPlayed,
      login.badgeId,
      this.building,
      this.players,
      spawnPos,
    );

    this.players.set(pId, player);
    this.wsToPlayer.set(ws, player);
    this.playerToWs.set(pId, ws);

    const clientState: ClientKnownEntities = {
      knownDots: new Set(),
      knownLines: new Set(),
      knownZones: new Set(),
      knownBullets: new Set(),
    };
    this.clientStates.set(ws, clientState);

    console.log(
      `[+] Player joined: ${player.username} (ID: ${pId}) at (${spawnPos.x.toFixed(1)}, ${spawnPos.y.toFixed(1)})`,
    );

    // a) Send Opcode 2 (Init / Game Spawn) to newcomer
    this.sendTo(
      ws,
      createGameInitPacket(
        pId,
        player.ticksAlive,
        player.x,
        player.y,
        this.mapWidth,
        this.mapHeight,
        this.mapShape,
      ),
    );

    // a.1) Send KOTH bounds (Opcode 56) if KOTH is active
    if (this.koth) {
      this.sendTo(
        ws,
        createKothCoordinatesPacket(
          this.koth.x1,
          this.koth.y1,
          this.koth.x2,
          this.koth.y2,
        ),
      );
    }

    // b) Broadcast newcomer's metadata (Opcode 29) to everyone
    this.broadcast(createPlayerMetadataPacket(player));

    // c) Send all existing players' metadata to newcomer
    for (const other of this.players.values()) {
      if (other.playerId !== pId) {
        if (other.isClone && other.cloneOwnerId) {
          this.sendTo(
            ws,
            createPlayerDisguisePacket(other.playerId, other.cloneOwnerId),
          );
        }
        this.sendTo(ws, createPlayerMetadataPacket(other));
      }
    }

    // d, e, f) Sync initial geometry (contingent on safeMode)
    if (this.safeMode) {
      const px = player.x;
      const py = player.y;

      const initialDots: Dot[] = [];
      for (const d of this.building.dots.values()) {
        if (
          d.ownerId === 1 ||
          Math.hypot(d.x - px, d.y - py) <= NEAR_WALL_DISTANCE
        ) {
          clientState.knownDots.add(d.dotId);
          initialDots.push(d);
        }
      }
      if (initialDots.length > 0) {
        this.sendTo(ws, createBatchDotsPacket(initialDots));
      }

      const initialLines: Line[] = [];
      for (const l of this.building.lines.values()) {
        const d1 = this.building.dots.get(l.dot1Id);
        const d2 = this.building.dots.get(l.dot2Id);
        if (!d1 || !d2) continue;
        if (
          l.ownerId === 1 ||
          (clientState.knownDots.has(d1.dotId) &&
            clientState.knownDots.has(d2.dotId))
        ) {
          clientState.knownLines.add(l.lineId);
          initialLines.push(l);
        }
      }
      if (initialLines.length > 0) {
        this.sendTo(ws, createBatchLinesPacket(initialLines));
      }

      for (const z of this.building.zones.values()) {
        const b = z.bounds;
        const isNear =
          b &&
          px + NEAR_WALL_DISTANCE >= b.minX &&
          px - NEAR_WALL_DISTANCE <= b.maxX &&
          py + NEAR_WALL_DISTANCE >= b.minY &&
          py - NEAR_WALL_DISTANCE <= b.maxY;

        if (z.ownerId === 1 || isNear) {
          this.ensureZoneDependenciesKnown(ws, clientState, z);
          clientState.knownZones.add(z.zoneId);
          this.sendTo(ws, createZonePacket(z, false));
        }
      }
    } else {
      const allDots = [...this.building.dots.values()];
      if (allDots.length > 0) {
        this.sendTo(ws, createBatchDotsPacket(allDots));
      }

      const allLines = [...this.building.lines.values()];
      if (allLines.length > 0) {
        this.sendTo(ws, createBatchLinesPacket(allLines));
      }

      for (const z of this.building.zones.values()) {
        this.sendTo(ws, createZonePacket(z, false));
      }
    }

    // Minimap scanlines per owner (Opcode 31)
    const zoneOwners = new Set<number>();
    for (const z of this.building.zones.values()) {
      zoneOwners.add(z.ownerId);
    }
    for (const ownerId of zoneOwners) {
      const spans = this.building.getMinimapSpansForOwner(ownerId);
      if (spans.length > 0) {
        this.sendTo(ws, createMinimapScanlinesPacket(ownerId, spans));
      }
    }

    // Initial full minimap state snapshot (Opcode 37)
    this.sendTo(
      ws,
      createMinimapSnapshotAllPacket(this.building.getFullMinimapSpans()),
    );

    // g) Send initial level & upgrade state (Opcode 21)
    this.sendTo(
      ws,
      createPlayerLevelSyncPacket(
        player.level,
        0,
        player.upgradePoints,
        player.skills,
      ),
    );

    // Send RespawnLevel notification (Opcode 47)
    this.sendTo(ws, createRespawnLevelPacket(STARTING_LEVEL));

    // Trigger superpower prompt if starting level is 20 or higher
    if (
      player.level >= 20 &&
      player.selectedSuperpower === -1 &&
      ENABLED_SUPERPOWERS.length > 0
    ) {
      this.sendTo(ws, createSuperpowerPromptPacket());
    }

    // Immediately update leaderboard with newly joined player
    this.triggerLeaderboardUpdate();
  }

  public completePlayerRespawn(
    player: Player,
    skinId: number,
    spawnPos: Point,
  ): void {
    const ws = this.playerToWs.get(player.playerId);
    if (!ws || ws.readyState !== 1) return;

    player.spectatingTargetId = null;

    this.playerManager.respawnPlayer(
      player,
      skinId,
      this.building,
      this.players,
      spawnPos,
    );

    const clientState = this.clientStates.get(ws) || {
      knownDots: new Set(),
      knownLines: new Set(),
      knownZones: new Set(),
      knownBullets: new Set(),
    };
    clientState.knownBullets.clear();
    this.clientStates.set(ws, clientState);

    // Send Opcode 2 (Init / Game Spawn)
    this.sendTo(
      ws,
      createGameInitPacket(
        player.playerId,
        player.ticksAlive,
        player.x,
        player.y,
        this.mapWidth,
        this.mapHeight,
        this.mapShape,
      ),
    );

    if (this.safeMode) {
      const px = player.x;
      const py = player.y;

      const initialDots: Dot[] = [];
      for (const d of this.building.dots.values()) {
        if (
          d.ownerId === 1 ||
          Math.hypot(d.x - px, d.y - py) <= NEAR_WALL_DISTANCE
        ) {
          clientState.knownDots.add(d.dotId);
          initialDots.push(d);
        }
      }
      if (initialDots.length > 0) {
        this.sendTo(ws, createBatchDotsPacket(initialDots));
      }

      const initialLines: Line[] = [];
      for (const l of this.building.lines.values()) {
        const d1 = this.building.dots.get(l.dot1Id);
        const d2 = this.building.dots.get(l.dot2Id);
        if (!d1 || !d2) continue;
        if (
          l.ownerId === 1 ||
          (clientState.knownDots.has(d1.dotId) &&
            clientState.knownDots.has(d2.dotId))
        ) {
          clientState.knownLines.add(l.lineId);
          initialLines.push(l);
        }
      }
      if (initialLines.length > 0) {
        this.sendTo(ws, createBatchLinesPacket(initialLines));
      }

      for (const z of this.building.zones.values()) {
        const b = z.bounds;
        const isNear =
          b &&
          px + NEAR_WALL_DISTANCE >= b.minX &&
          px - NEAR_WALL_DISTANCE <= b.maxX &&
          py + NEAR_WALL_DISTANCE >= b.minY &&
          py - NEAR_WALL_DISTANCE <= b.maxY;

        if (z.ownerId === 1 || isNear) {
          this.ensureZoneDependenciesKnown(ws, clientState, z);
          clientState.knownZones.add(z.zoneId);
          this.sendTo(ws, createZonePacket(z, false));
        }
      }
    } else {
      const allDots = [...this.building.dots.values()];
      if (allDots.length > 0) {
        this.sendTo(ws, createBatchDotsPacket(allDots));
      }
      const allLines = [...this.building.lines.values()];
      if (allLines.length > 0) {
        this.sendTo(ws, createBatchLinesPacket(allLines));
      }
      for (const z of this.building.zones.values()) {
        this.sendTo(ws, createZonePacket(z, false));
      }
    }

    const respawnZoneOwners = new Set<number>();
    for (const z of this.building.zones.values()) {
      respawnZoneOwners.add(z.ownerId);
    }
    for (const ownerId of respawnZoneOwners) {
      const spans = this.building.getMinimapSpansForOwner(ownerId);
      if (spans.length > 0) {
        this.sendTo(ws, createMinimapScanlinesPacket(ownerId, spans));
      }
    }

    // Initial full minimap state snapshot (Opcode 37)
    this.sendTo(
      ws,
      createMinimapSnapshotAllPacket(this.building.getFullMinimapSpans()),
    );

    // Send current level & skills
    this.sendTo(
      ws,
      createPlayerLevelSyncPacket(
        player.level,
        0,
        player.upgradePoints,
        player.skills,
      ),
    );

    // Send RespawnLevel notification (Opcode 47)
    this.sendTo(ws, createRespawnLevelPacket(STARTING_LEVEL));

    if (
      player.level >= 20 &&
      player.selectedSuperpower === -1 &&
      ENABLED_SUPERPOWERS.length > 0
    ) {
      this.sendTo(ws, createSuperpowerPromptPacket());
    } else if (player.selectedSuperpower !== -1) {
      this.sendTo(
        ws,
        createSuperpowerUpdatePacket(
          player.superpowerCharge,
          player.superpowerActive,
        ),
      );
    }

    // Immediately update leaderboard so respawned player appears back on the leaderboard
    this.triggerLeaderboardUpdate();
  }

  public checkPendingSpawns(): void {
    const now = Date.now();

    // 1. Pending new connections
    for (const [ws, pending] of this.pendingConnections) {
      if (ws.readyState !== 1) {
        this.pendingConnections.delete(ws);
        continue;
      }

      if (now - pending.requestTime > SAFE_SPAWN_MAX_WAIT_MS) {
        console.log(
          `[!] Refusing connection for ${pending.username}: congested map did not clear in 60s`,
        );
        ws.close(
          1008,
          "Map is congested: no safe spawn location available within 60s",
        );
        this.pendingConnections.delete(ws);
        continue;
      }

      const safeSpawn = findSafeRandomSpawn(
        this.building,
        this.players,
        this.mapWidth,
        this.mapHeight,
        this.mapShape,
      );

      if (safeSpawn) {
        console.log(
          `[✓] Safe spot cleared for ${pending.username} after ${(now - pending.requestTime) / 1000}s!`,
        );
        this.pendingConnections.delete(ws);
        this.completePlayerJoin(ws, pending, safeSpawn);
      } else {
        if (now - pending.lastOpcode1Time >= 250) {
          this.sendTo(ws, createMapUnavailablePacket());
          pending.lastOpcode1Time = now;
        }
      }
    }

    // 2. Pending respawns
    for (const [playerId, pending] of this.pendingRespawns) {
      const player = this.players.get(playerId);
      const ws = this.playerToWs.get(playerId);
      if (!player || !ws || ws.readyState !== 1) {
        this.pendingRespawns.delete(playerId);
        continue;
      }

      if (now - pending.requestTime > SAFE_SPAWN_MAX_WAIT_MS) {
        console.log(
          `[!] Refusing respawn for ${player.username}: congested map did not clear in 60s`,
        );
        ws.close(
          1008,
          "Map is congested: no safe spawn location available within 60s",
        );
        this.pendingRespawns.delete(playerId);
        continue;
      }

      const safeSpawn = findSafeRandomSpawn(
        this.building,
        this.players,
        this.mapWidth,
        this.mapHeight,
        this.mapShape,
      );

      if (safeSpawn) {
        console.log(
          `[✓] Safe respawn spot cleared for ${player.username} after ${(now - pending.requestTime) / 1000}s!`,
        );
        this.pendingRespawns.delete(playerId);
        this.completePlayerRespawn(player, pending.skinId, safeSpawn);
      } else {
        if (now - pending.lastOpcode1Time >= 250) {
          this.sendTo(ws, createMapUnavailablePacket());
          pending.lastOpcode1Time = now;
        }
      }
    }
  }

  /**
   * Handles player disconnection.
   */
  public handleDisconnect(ws: WebSocket): void {
    this.clientStates.delete(ws);
    this.pendingConnections.delete(ws);

    const player = this.wsToPlayer.get(ws);
    if (!player) return;

    this.pendingRespawns.delete(player.playerId);

    console.log(
      `[-] Player disconnected: ${player.username} (ID: ${player.playerId})`,
    );

    // Wipe player's geometry
    this.broadcast(createPlayerTerritoryWipePacket(player.playerId));
    this.building.removePlayerGeometry(player.playerId, (b) =>
      this.broadcast(b),
    );

    this.wsToPlayer.delete(ws);
    this.playerToWs.delete(player.playerId);
    this.players.delete(player.playerId);

    // Auto-advance any other players who were spectating the disconnected player
    for (const other of this.players.values()) {
      if (other.spectatingTargetId === player.playerId) {
        const otherWs = this.playerToWs.get(other.playerId);
        if (otherWs) {
          this.handleSpectateSwitch(other, otherWs, 0);
        } else {
          other.spectatingTargetId = null;
        }
      }
    }

    // Immediately update leaderboard when player disconnects
    this.triggerLeaderboardUpdate();
  }
}
