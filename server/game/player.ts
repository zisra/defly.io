import {
  BASE_PLAYER_SPEED,
  calculatePlayerAcceleration,
  calculatePlayerBraking,
  calculatePlayerMaxSpeed,
  calculateLevelFromXp,
  DOT_RADIUS,
  ENABLED_SUPERPOWERS,
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  MAX_LEVEL,
  MAX_UNSPENT_UPGRADE_POINTS,
  PLAYER_SIZE,
  POSSIBLE_UPGRADES,
  SAFE_MARGIN_X,
  STARTING_LEVEL,
  SUPERPOWER_COOLDOWN,
  SUPERPOWER_DURATION,
  SUPERPOWER_UNLOCK_LEVEL,
  TICK_RATE,
  XP_THRESHOLDS,
} from "../constants/game";
import { type Player, SuperpowerType } from "../constants/types";
import {
  createPlayerDisguisePacket,
  createPlayerLevelSyncPacket,
  createPlayerMetadataPacket,
  createSuperpowerPromptPacket,
  createSuperpowerUpdatePacket,
} from "../network/packets";
import { keepInsideMapBounds } from "../utils/keepInsideMapBounds";
import { findSafeRandomSpawn, randomSpawn } from "../utils/randomSpawn";
import type { BuildingManager } from "./building";
import type { CombatManager } from "./combat";
import { distPointToSegment } from "./geometry";

export class PlayerManager {
  private nextPlayerId = 2;
  public mapWidth: number = MAP_WIDTH;
  public mapHeight: number = MAP_HEIGHT;
  public mapShape: MapShape = MAP_SHAPE;

  constructor(
    mapWidth: number = MAP_WIDTH,
    mapHeight: number = MAP_HEIGHT,
    mapShape: MapShape = MAP_SHAPE,
  ) {
    this.mapWidth = mapWidth;
    this.mapHeight = mapHeight;
    this.mapShape = mapShape;
  }

  public setMapDimensions(
    width: number,
    height: number,
    shape: MapShape = MAP_SHAPE,
  ): void {
    this.mapWidth = width;
    this.mapHeight = height;
    this.mapShape = shape;
  }

  public getNextId(): number {
    return this.nextPlayerId++;
  }

  public createPlayer(
    playerId: number,
    username: string,
    sessionId: string,
    skin: number,
    gamesPlayed: number,
    badgeId: number,
    building?: BuildingManager,
    players?: Map<number, Player> | Player[],
    spawnPos?: Point,
  ): Player {
    const pos =
      spawnPos ||
      findSafeRandomSpawn(building, players, this.mapWidth, this.mapHeight) ||
      randomSpawn(this.mapWidth, this.mapHeight);

    const startingLevel = Math.max(0, Math.min(MAX_LEVEL, STARTING_LEVEL));
    const startingUpgrades = startingLevel;

    return {
      playerId,
      username,
      sessionId,
      skin,
      badge: badgeId,
      gamesPlayed,
      score: 0,
      level: startingLevel,
      xp: XP_THRESHOLDS[startingLevel] || 0,
      upgradePoints: startingUpgrades,
      skills: [0, 0, 0, 0, 0, 0, 0],

      shooting: false,
      moving: false,
      superpowerActive: false,
      moveDirection: 0,
      aimDirection: 0,
      aimDistance: 0,
      ping: 0,

      x: pos.x,
      y: pos.y,
      sx: 0,
      sy: 0,
      rotation: 0,

      lastInputTick: 0,
      lastShotTick: -1000,
      activeAnchorDotId: null,
      selectedSuperpower: -1,
      superpowerCharge: 0.0,
      superpowerDurationTicks: 0,
      superpowerCooldownTicks: 0,

      alive: true,
      ticksAlive: 0,
      spectatingTargetId: null,
      lastActiveTime: Date.now(),
    };
  }

  /**
   * Respawns a dead player at a new safe location.
   */
  public respawnPlayer(
    player: Player,
    skinId: number,
    building?: BuildingManager,
    players?: Map<number, Player> | Player[],
    spawnPos?: Point,
  ): void {
    const pos =
      spawnPos ||
      findSafeRandomSpawn(building, players, this.mapWidth, this.mapHeight) ||
      randomSpawn(this.mapWidth, this.mapHeight);

    player.x = pos.x;
    player.y = pos.y;
    player.sx = 0;
    player.sy = 0;
    player.rotation = 0;
    player.moving = false;
    player.shooting = false;
    player.superpowerActive = false;
    player.activeAnchorDotId = null;
    player.skin = skinId > 0 ? skinId : player.skin;
    player.alive = true;
    player.ticksAlive = 0;
    player.cloneEntityId = undefined;
    player.spectatingTargetId = null;
    player.lastActiveTime = Date.now();

    const startingLevel = Math.max(0, Math.min(MAX_LEVEL, STARTING_LEVEL));
    player.level = startingLevel;
    player.xp = XP_THRESHOLDS[startingLevel] || 0;
    player.score = 0;
    player.upgradePoints = startingLevel;
    player.skills = [0, 0, 0, 0, 0, 0, 0];
    player.selectedSuperpower = -1;
    player.superpowerCharge = 0.0;
    player.superpowerDurationTicks = 0;
    player.superpowerCooldownTicks = 0;
  }

  /**
   * Advances player kinematics by 1 tick using exact formulas from src/scripts.js (DP).
   */
  public stepPlayerKinematics(
    player: Player,
    building?: BuildingManager,
  ): void {
    if (!player.alive) {
      player.sx = 0;
      player.sy = 0;
      return;
    }

    const oldX = player.x;
    const oldY = player.y;

    // Kinematics calculations using customizable calculator functions from game constants
    const isSpeedBoostActive =
      player.superpowerActive &&
      player.selectedSuperpower === SuperpowerType.SpeedBoost;

    const accel = calculatePlayerAcceleration(
      player.skills[0],
      isSpeedBoostActive,
    );
    const brake = calculatePlayerBraking(player.skills[0], isSpeedBoostActive);
    const maxSpeedLimit = calculatePlayerMaxSpeed(
      player.skills[0],
      isSpeedBoostActive,
    );

    if (player.moving) {
      player.sx += (Math.cos(player.moveDirection) * accel) / TICK_RATE;
      player.sy += (Math.sin(player.moveDirection) * accel) / TICK_RATE;
    } else {
      // Deceleration / friction towards 0
      const currentSpeed = Math.sqrt(
        player.sx * player.sx + player.sy * player.sy,
      );
      if (currentSpeed > 0.001) {
        const brakeAngle = Math.atan2(player.sy, player.sx) + Math.PI;
        const decel = Math.min(currentSpeed, brake / TICK_RATE);
        player.sx += Math.cos(brakeAngle) * decel;
        player.sy += Math.sin(brakeAngle) * decel;
      } else {
        player.sx = 0;
        player.sy = 0;
      }
    }

    // Clamp speed to maximum limit
    const speed = Math.sqrt(player.sx * player.sx + player.sy * player.sy);
    if (speed > maxSpeedLimit) {
      const angle = Math.atan2(player.sy, player.sx);
      player.sx = Math.cos(angle) * maxSpeedLimit;
      player.sy = Math.sin(angle) * maxSpeedLimit;
    }

    // Step position (units/sec divided by ticks/sec)
    player.x += player.sx / TICK_RATE;
    player.y += player.sy / TICK_RATE;

    // Visual rotation faces aim direction
    player.rotation = player.aimDirection;

    // Resolve collision against admin/map walls and dots connected to them
    if (building) {
      building.resolveMapWallCollision(player, oldX, oldY);
    }

    // Clamp position within map boundaries
    const clamped = keepInsideMapBounds({
      p: player,
      MAP_SHAPE: this.mapShape,
      MAP_WIDTH: this.mapWidth,
      MAP_HEIGHT: this.mapHeight,
      SAFE_MARGIN_X: DOT_RADIUS,
    });
    player.x = clamped.x;
    player.y = clamped.y;
  }

  /**
   * Adds XP and handles level progression.
   */
  public addXP(
    player: Player,
    xpAmount: number,
    sendToPlayer: (buf: ArrayBuffer) => void,
  ): void {
    if (!player.alive) return;

    player.xp += xpAmount;

    let leveledUp = false;
    while (
      player.level < MAX_LEVEL &&
      player.xp >= (XP_THRESHOLDS[player.level + 1] ?? Infinity)
    ) {
      player.level++;
      player.upgradePoints = Math.min(
        MAX_UNSPENT_UPGRADE_POINTS,
        player.upgradePoints + 1,
      );
      leveledUp = true;

      // Trigger superpower prompt modal at superpower unlock level (20)
      if (
        player.level === SUPERPOWER_UNLOCK_LEVEL &&
        player.selectedSuperpower === -1
      ) {
        sendToPlayer(createSuperpowerPromptPacket());
      }
    }

    const { xpProgress } = calculateLevelFromXp(player.xp);

    sendToPlayer(
      createPlayerLevelSyncPacket(
        player.level,
        xpProgress,
        player.upgradePoints,
        player.skills,
      ),
    );
  }

  /**
   * Applies an upgrade point to one of the 7 skills.
   */
  public applyUpgrade(
    player: Player,
    skillIndex: number,
    sendToPlayer: (buf: ArrayBuffer) => void,
  ): boolean {
    if (player.upgradePoints <= 0) return false;
    if (skillIndex < 0 || skillIndex >= 7) return false;
    if (player.skills[skillIndex] >= POSSIBLE_UPGRADES[skillIndex])
      return false;

    player.skills[skillIndex]++;
    player.upgradePoints--;

    const { xpProgress } = calculateLevelFromXp(player.xp);

    sendToPlayer(
      createPlayerLevelSyncPacket(
        player.level,
        xpProgress,
        player.upgradePoints,
        player.skills,
      ),
    );
    return true;
  }

  /**
   * Selects a superpower when level 20 is reached.
   */
  public selectSuperpower(
    player: Player,
    superpowerId: number,
    sendToPlayer: (buf: ArrayBuffer) => void,
  ): void {
    if (superpowerId < 0 || superpowerId > 6) return;
    if (!ENABLED_SUPERPOWERS.includes(superpowerId as SuperpowerType)) return;

    player.selectedSuperpower = superpowerId as SuperpowerType;
    player.superpowerActive = false;
    player.superpowerCharge = 100.0; // Ready immediately upon selection
    player.superpowerDurationTicks = 0;
    player.superpowerCooldownTicks = 0;

    sendToPlayer(createSuperpowerUpdatePacket(100.0, false));
  }

  /**
   * Uses/activates the player's selected superpower.
   */
  public useSuperpower(
    player: Player,
    aimDirection: number,
    aimDistance: number,
    serverTick: number,
    sendToPlayer: (buf: ArrayBuffer) => void,
    broadcast?: (buf: ArrayBuffer) => void,
    combat?: CombatManager,
    players?: Map<number, Player>,
    building?: BuildingManager,
  ): void {
    if (
      !player.alive ||
      player.selectedSuperpower === -1 ||
      player.superpowerActive ||
      player.superpowerCharge < 99.0
    ) {
      return;
    }

    const spType = player.selectedSuperpower;
    player.superpowerActive = true;
    player.superpowerDurationTicks = Math.round(
      SUPERPOWER_DURATION[spType] * 60,
    );
    player.superpowerCooldownTicks = Math.round(
      SUPERPOWER_COOLDOWN[spType] * 60,
    );
    player.superpowerCharge = 100.0;

    if (spType === SuperpowerType.Teleport) {
      if (combat && broadcast) {
        const queued = combat.queueTeleport(
          player,
          aimDirection,
          aimDistance,
          this.mapWidth,
          this.mapHeight,
          serverTick,
          broadcast,
          building,
        );
        if (!queued) {
          player.superpowerActive = false;
          player.superpowerCharge = 100.0;
          player.superpowerDurationTicks = 0;
          player.superpowerCooldownTicks = 0;
          sendToPlayer(createSuperpowerUpdatePacket(100.0, false));
          return;
        }
      }
    } else if (spType === SuperpowerType.Grenade && combat && broadcast) {
      combat.throwGrenade(
        player,
        aimDirection,
        aimDistance,
        serverTick,
        broadcast,
      );
    } else if (spType === SuperpowerType.Flashbang && combat && broadcast) {
      combat.throwFlashbang(player, aimDirection, aimDistance, broadcast);
    } else if (spType === SuperpowerType.Clone && players && broadcast) {
      if (player.cloneEntityId) {
        const oldClone = players.get(player.cloneEntityId);
        if (oldClone) {
          oldClone.alive = false;
          players.delete(player.cloneEntityId);
        }
      }

      const cloneId = 100000 + player.playerId;
      const cloneX = player.x;
      const cloneY = player.y;

      const clone: Player = {
        playerId: cloneId,
        username: player.username,
        sessionId: `clone-${player.sessionId}`,
        skin: player.skin,
        badge: player.badge,
        gamesPlayed: player.gamesPlayed,
        score: player.score,
        level: player.level,
        xp: player.xp,
        upgradePoints: 0,
        skills: [...player.skills],
        shooting: false,
        moving: false,
        superpowerActive: false,
        moveDirection: player.moveDirection,
        aimDirection: player.aimDirection,
        aimDistance: player.aimDistance,
        ping: player.ping,
        x: cloneX,
        y: cloneY,
        sx: 0,
        sy: 0,
        rotation: player.rotation,
        lastInputTick: serverTick,
        lastShotTick: -1000,
        activeAnchorDotId: null,
        selectedSuperpower: -1,
        superpowerCharge: 0,
        superpowerDurationTicks: 0,
        superpowerCooldownTicks: 0,
        alive: true,
        ticksAlive: 0,
        isClone: true,
        cloneOwnerId: player.playerId,
      };

      player.cloneEntityId = cloneId;
      players.set(cloneId, clone);
      broadcast(createPlayerDisguisePacket(cloneId, player.playerId));
      broadcast(createPlayerMetadataPacket(clone));
    }

    sendToPlayer(createSuperpowerUpdatePacket(100.0, true));
  }

  /**
   * Updates superpower timers and fuel charge each tick.
   */
  public updateSuperpowerTick(
    player: Player,
    serverTick: number,
    sendToPlayer: (buf: ArrayBuffer) => void,
    players?: Map<number, Player>,
  ): void {
    if (!player.alive || player.selectedSuperpower === -1) return;

    const spType = player.selectedSuperpower;

    if (player.superpowerActive) {
      player.superpowerDurationTicks--;
      const totalDuration = Math.max(
        1,
        Math.round(SUPERPOWER_DURATION[spType] * 60),
      );
      const activePercent = Math.max(
        0.0,
        (player.superpowerDurationTicks / totalDuration) * 100.0,
      );

      // Periodically update fuel bar during active phase (every 6 ticks = 100ms)
      if (serverTick % 6 === 0) {
        sendToPlayer(createSuperpowerUpdatePacket(activePercent, true));
      }

      if (player.superpowerDurationTicks <= 0) {
        player.superpowerActive = false;
        player.superpowerCharge = 0.0;
        sendToPlayer(createSuperpowerUpdatePacket(0.0, false));

        // If player had an active clone, remove it on expiry
        if (player.cloneEntityId && players) {
          const clone = players.get(player.cloneEntityId);
          if (clone) {
            clone.alive = false;
            players.delete(player.cloneEntityId);
          }
          player.cloneEntityId = undefined;
        }
      }
    } else if (player.superpowerCharge < 100.0) {
      // Recharge over cooldown seconds (matching client 100 / (vl[sp] * 60) per frame)
      const cooldownSec = SUPERPOWER_COOLDOWN[spType] || 30.0;
      const rechargeStep = 100.0 / (cooldownSec * 60);
      player.superpowerCharge = Math.min(
        100.0,
        player.superpowerCharge + rechargeStep,
      );

      // Periodically update fuel bar during recharge (every 6 ticks = 100ms) or when fully charged
      if (serverTick % 6 === 0 || player.superpowerCharge >= 100.0) {
        sendToPlayer(
          createSuperpowerUpdatePacket(player.superpowerCharge, false),
        );
      }
    }
  }
}
