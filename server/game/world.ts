import type { WebSocket } from "ws";
import { DeathCause, type Player, type Bullet } from "../constants/types";
import {
  createBatchDotsPacket,
  createBatchLinesPacket,
  createBulletSpawnPacket,
  createChatMessagePacket,
  createDotDestroyedPacket,
  createDotRepairedPacket,
  createGameInitPacket,
  createGameOverStatsPacket,
  createMinimapScanlinesPacket,
  createPlayerDeathPacket,
  createPlayerDisguisePacket,
  createPlayerLevelSyncPacket,
  createPlayerMetadataPacket,
  createPlayerTerritoryWipePacket,
  createPongPacket,
  createSpectateTargetPacket,
  createSuperpowerPromptPacket,
  createSuperpowerUpdatePacket,
  createTickPacket,
  createZonePacket,
  parseChatPacket,
  parseInputPacket,
  parseLoginPacket,
  parseRespawnPacket,
  parseSuperpowerSelect,
  parseSuperpowerUse,
  parseUpgradePacket,
} from "../network/packets";
import { BuildingManager } from "./building";
import { CombatManager } from "./combat";
import { isPointInPolygon, rasterizePolygonToMinimapSpans } from "./geometry";
import { LeaderboardManager } from "./leaderboard";
import { PlayerManager } from "./player";
import {
  ENABLED_SUPERPOWERS,
  MAP_HEIGHT,
  MAP_INDEX,
  MAP_WIDTH,
} from "../constants/game";
import { loadMapByIndex } from "../mapFiles";

export class GameWorld {
  public serverTick = 0;
  public mapWidth = MAP_WIDTH;
  public mapHeight = MAP_HEIGHT;

  public players = new Map<number, Player>();
  public wsToPlayer = new Map<WebSocket, Player>();
  public playerToWs = new Map<number, WebSocket>();

  public building = new BuildingManager();
  public combat = new CombatManager();
  public playerManager = new PlayerManager();
  public leaderboard = new LeaderboardManager();

  constructor() {
    if (MAP_INDEX >= 0) {
      const map = loadMapByIndex(MAP_INDEX);
      if (map) {
        this.mapWidth = map.width;
        this.mapHeight = map.height;
        this.building.loadMapGeometry(
          map.dots,
          map.lines,
          map.zones,
          map.width,
          map.height,
        );
        this.playerManager.setMapDimensions(map.width, map.height);
        this.leaderboard.setMapDimensions(map.width, map.height);
      }
    }
  }

  public broadcast(buf: ArrayBuffer): void {
    const raw = Buffer.from(buf);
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
        ws.send(
          Buffer.from(createBulletSpawnPacket(bullet, player.ticksAlive)),
        );
      }
    }
  }

  /**
   * Main 60 Hz simulation tick.
   */
  public tick(): void {
    this.serverTick++;

    // 0. Advance pending teleports
    this.combat.updatePendingTeleports(this.serverTick);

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
          player.ticksAlive++;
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
        ws.send(
          Buffer.from(createTickPacket(player.ticksAlive, allPlayersList)),
        );
      }
    }

    // 5. Leaderboard, territory, dominance update every 60 ticks (1 sec)
    if (this.serverTick % 60 === 0) {
      this.leaderboard.updateLeaderboardAndTerritory(
        this.players,
        this.building.zones,
        (b) => this.broadcast(b),
        (p, b) => this.sendToPlayer(p, b),
      );
    }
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
          this.broadcast(createMinimapScanlinesPacket(0, spans));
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

    // 5. Send SpectateTarget (Opcode 28) so camera tracks the killer
    if (killerId > 0 && killerId !== victim.playerId) {
      this.sendToPlayer(victim, createSpectateTargetPacket(killerId));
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

      const pId = this.playerManager.getNextId();
      const player = this.playerManager.createPlayer(
        pId,
        login.username,
        login.sessionId,
        login.selectedSkin,
        login.gamesPlayed,
        login.badgeId,
        this.building,
      );

      this.players.set(pId, player);
      this.wsToPlayer.set(ws, player);
      this.playerToWs.set(pId, ws);

      console.log(`[+] Player joined: ${player.username} (ID: ${pId})`);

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
        ),
      );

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

      // d) Sync existing dots (Opcode 49)
      const allDots = [...this.building.dots.values()];
      if (allDots.length > 0) {
        this.sendTo(ws, createBatchDotsPacket(allDots));
      }

      // e) Sync existing lines (Opcode 50)
      const allLines = [...this.building.lines.values()];
      if (allLines.length > 0) {
        this.sendTo(ws, createBatchLinesPacket(allLines));
      }

      // f) Sync existing zones (Opcode 8 / 20)
      for (const z of this.building.zones.values()) {
        this.sendTo(ws, createZonePacket(z, false));
      }

      // Sync consolidated minimap scanlines per owner (Opcode 31)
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

      // Trigger superpower prompt if starting level is 20 or higher
      if (
        player.level >= 20 &&
        player.selectedSuperpower === -1 &&
        ENABLED_SUPERPOWERS.length > 0
      ) {
        this.sendTo(ws, createSuperpowerPromptPacket());
      }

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

    switch (opcode) {
      // Opcode 2: Player Input (60 FPS)
      case 2: {
        const input = parseInputPacket(ab);
        if (input && player.alive) {
          player.shooting = input.shooting;
          player.moving = input.moving;
          player.moveDirection = input.moveDirection;
          player.aimDirection = input.aimDirection;
          player.aimDistance = input.aimDistance;
          player.ping = input.ping;
          player.lastInputTick = this.serverTick;
        }
        break;
      }

      // Opcode 4: Respawn
      case 4: {
        const respawn = parseRespawnPacket(ab);
        if (respawn && !player.alive) {
          this.playerManager.respawnPlayer(
            player,
            respawn.skinId,
            this.building,
          );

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
            ),
          );

          // Sync existing dots, lines, and zones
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

  /**
   * Handles player disconnection.
   */
  public handleDisconnect(ws: WebSocket): void {
    const player = this.wsToPlayer.get(ws);
    if (!player) return;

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
  }
}
