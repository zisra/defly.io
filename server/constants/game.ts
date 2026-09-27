import { MapShape, SuperpowerType } from "./types";

// ==========================================
// 1. SERVER & NETWORK DEFAULTS
// ==========================================
export const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 8000;
export const SIMULATION_RATE = 60; // 60 ticks per second
export const TICK_RATE = SIMULATION_RATE;
export const TICK_INTERVAL_MS = 1_000 / SIMULATION_RATE;

// History & rewind
export const POSITION_HISTORY_TICKS = 120; // 2 seconds (120 ticks at 60 Hz)
export const MAX_BUILD_REWIND_MS = 250; // Maximum build-position latency rewind

// ==========================================
// SAFE MODE & SPATIAL CULLING / AOI
// ==========================================
export const SAFE_MODE = true; // On by default: only send stuff to clients when near

// Near thresholds with minimal margin of error beyond visible camera viewport (70x40):
export const NEAR_PLAYER_DISTANCE = 65.0; // Viewport diagonal is ~40.3; 65.0 includes ~20 units margin of error
export const NEAR_BULLET_DISTANCE = 75.0; // Bullets fly fast; 75.0 ensures incoming bullets render before entering view
export const NEAR_WALL_DISTANCE = 60.0; // Walls/dots/zones within 60.0 units are streamed to client

// Safe Spawn clearance thresholds:
export const SAFE_SPAWN_WALL_DISTANCE = 4.0; // Minimum clearance from any wall segment
export const SAFE_SPAWN_DOT_DISTANCE = 4.0; // Minimum clearance from any tower / dot
export const SAFE_SPAWN_PLAYER_DISTANCE = 5.0; // Minimum clearance from other alive players
export const SAFE_SPAWN_MAX_WAIT_MS = 60_000; // Wait up to 60s for congested map to clear before refusing connection

// ==========================================
// 2. WORLD, MOVEMENT, AND VIEW DEFAULTS
// ==========================================
export const CLIENT_WORLD_SCALE = 1.0;

// Map Dimensions & Geometry (FFA Mode defaults)
export const MAP_INDEX =
  process.env.MAP_INDEX !== undefined ? parseInt(process.env.MAP_INDEX, 10) : 0; // -1 = default empty (none); >= 0 = database map index from sqlite
export const MAP_WIDTH = 50;
export const MAP_HEIGHT = 50;
export const MAP_SHAPE: MapShape = MapShape.Square;
export const SAFE_MARGIN_X = 0.5;
export const SAFE_MARGIN_Y = 0.5;

// Camera Viewport
export const CAMERA_WIDTH = 70.0; // Allowed range: 10 to 500
export const CAMERA_HEIGHT = 40.0; // Allowed range: 10 to 500
export const MAX_LINE_BASE = CAMERA_WIDTH; // Legacy alias for camera width (Nz)

// Player Collision & Physical Dimensions
export const PLAYER_RADIUS = 0.6763066483560869; // Player collision radius (kz)
export const PLAYER_SIZE = 1; // Legacy alias

// Kinematics & Physics Parameters
export const BASE_PLAYER_SPEED = 0.6763066483560869; // QV in client
export const BASE_MAX_SPEED = 7.0; // Default base maximum speed
export const MAX_SPEED = BASE_MAX_SPEED; // Legacy alias

export const BASE_ACCELERATION = 96.0; // Player acceleration (TV, range: 0.1 to 1000)
export const ACCELERATION = BASE_ACCELERATION; // Legacy alias

export const BASE_BRAKING = 48.0; // Player braking ($V, range: 0.1 to 1000)
export const FRICTION = BASE_BRAKING; // Legacy alias

// ==========================================
// 3. TOWERS, WALLS, AND BUILDING DEFAULTS
// ==========================================
export const TOWER_RADIUS = 0.6; // Tower radius (Iz, range: 0.1 to 10)
export const DOT_RADIUS = TOWER_RADIUS; // Legacy alias

export const WALL_WIDTH = 0.5; // Wall width (dV, slightly reduced from 0.6)
export const WALL_THICKNESS = WALL_WIDTH; // Legacy alias

export const DOT_TO_LINE_MIN_DIST = WALL_THICKNESS / 2 + 0.35; // Minimum distance a dot can be built from a player wall (~0.60)
export const DOT_TO_MAP_WALL_MIN_DIST = 0.25; // Minimum distance a dot can be built from a map/admin wall

export const MIN_TOWER_SPACING = 2.0; // Minimum tower spacing (range: 0.2 to 100)
export const DOT_MIN_DIST = MIN_TOWER_SPACING; // Legacy alias

export const MAX_DIRECT_WALL_LENGTH = 30.0; // Max direct wall linking distance (range: 1 to 1000)
export const LENGTH_OF_LINE = MAX_DIRECT_WALL_LENGTH; // Legacy alias

export const MAX_ROUTED_WALL_DISTANCE = 60.0; // Max routed wall distance (range: 1 to 5000)
export const TOWER_SELECTION_RADIUS = 1.2; // Selection and repair radius
export const BUILD_COOLDOWN_TICKS = 5; // Build or repair cooldown: 5 ticks (~0.0833s)

// Layer command limits
export const MAX_LAYER_ROWS = 60;
export const MAX_LAYER_COLS = 60;
export const MAX_LAYER_TOWERS = 3600;

// ==========================================
// 4. PROJECTILE DEFAULTS
// ==========================================
export const BULLET_RADIUS = 0.3; // Bullet radius (Az, range: 0.05 to 5)

export const BASE_BULLET_SPEED = 10.0; // Base bullet speed (range: 0.1 to 100)
export const BULLET_SPEED_BASE = BASE_BULLET_SPEED; // Legacy alias

export const BASE_BULLET_LIFETIME_SECONDS = 5 / 3; // Base lifetime: 5/3s (~1.6667s, range: 0.1 to 60s)
export const BASE_BULLET_LIFETIME_TICKS = Math.round(
  BASE_BULLET_LIFETIME_SECONDS * SIMULATION_RATE,
); // 100 ticks
export const BULLET_LIFETIME = BASE_BULLET_LIFETIME_TICKS; // Legacy alias

export const BASE_RELOAD_SECONDS = 0.75; // Base reload time: 0.75s (range: 0.02 to 60s)
export const BASE_RELOAD_TICKS = Math.round(
  BASE_RELOAD_SECONDS * SIMULATION_RATE,
); // 45 ticks
export const BULLET_RELOAD_TICKS = BASE_RELOAD_TICKS; // Legacy alias

// Projectile Collision Offsets & Radii
export const BULLET_SPAWN_OFFSET = PLAYER_RADIUS - BULLET_RADIUS; // player radius - bullet radius (~0.3763066484)
export const PLAYER_BULLET_COLLISION_RADIUS = PLAYER_RADIUS + BULLET_RADIUS; // player radius + bullet radius (~0.9763066484)
export const TOWER_BULLET_COLLISION_RADIUS = TOWER_RADIUS + BULLET_RADIUS; // tower radius + bullet radius (0.9)
export const WALL_BULLET_COLLISION_RADIUS = BULLET_RADIUS + WALL_WIDTH / 2; // bullet radius + wall width / 2 (0.6)

// ==========================================
// 5. LEVELS, PROGRESSION, AND SCORING
// ==========================================
export const MAX_LEVEL = 32;
export const SUPERPOWER_UNLOCK_LEVEL = 20;
export const MAX_UNSPENT_UPGRADE_POINTS = 255;
export const STARTING_LEVEL = 20;

export const XP_THRESHOLDS: readonly number[] = [
  0, 22, 80, 165, 279, 409, 561, 727, 912, 1106, 1315, 1538, 1765, 2014, 2264,
  2536, 2806, 3097, 3396, 3702, 4029, 4362, 4700, 5070, 5444, 5849, 6254, 6702,
  7189, 7711, 8304, 9018, 10500,
];

// Scoring constants
export const KILL_SCORE = 500;
export const DESTROY_TOWER_SCORE = 10;
export const TERRITORY_SCORE_DIVISOR = 4; // Area credited score = ceil(area / 4)

// Victory Configuration
export const ALLOW_WINNING = true;
export const WIN_THRESHOLD_PERCENT = 80.0; // Territory > 80% to win
export const GAME_RESTART_DELAY_SECONDS = 60; // 60 seconds delay after victory
export const GAME_RESTART_DELAY_TICKS =
  GAME_RESTART_DELAY_SECONDS * SIMULATION_RATE; // 3600 ticks

// Skill Upgrade Max Levels (7 skills)
export const POSSIBLE_UPGRADES = [8, 8, 8, 8, 8, 8, 8];

// ==========================================
// 6. SUPERPOWERS CONFIGURATION
// ==========================================
export const DEFAULT_SUPERPOWER_RECHARGE_SECONDS = 30.0; // Allowed range: 0 to 3600s
export const DEFAULT_SUPERPOWER_RECHARGE_TICKS =
  DEFAULT_SUPERPOWER_RECHARGE_SECONDS * SIMULATION_RATE; // 1800 ticks

export const SPEED_BOOST_MULTIPLIER = 1.5;

export const FLASHBANG_THROW_RANGE = 24.0;
export const FLASHBANG_DURATION_TICKS = 1; // Server activation duration: 1 tick

export const TELEPORT_MAX_RANGE = 31.2;
export const TELEPORT_DURATION_TICKS = 60; // 1 second
export const TELEPORT_DELAY_TICKS = 30; // 0.5 seconds (position transfer halfway through)

export const GRENADE_THROW_RANGE = 24.0;
export const GRENADE_BLAST_RADIUS = 6.0;
export const GRENADE_FUSE_SECONDS = 2.9;
export const GRENADE_FUSE_TICKS = 174; // 2.9s at 60 Hz = 174 ticks

// Superpower Durations (seconds) - client protocol
export const SUPERPOWER_DURATION: Record<SuperpowerType, number> = {
  [SuperpowerType.DualFire]: 10.0,
  [SuperpowerType.SpeedBoost]: 10.0,
  [SuperpowerType.Clone]: 10.0,
  [SuperpowerType.Shield]: 10.0,
  [SuperpowerType.Flashbang]: 10.0,
  [SuperpowerType.Teleport]: 1.0,
  [SuperpowerType.Grenade]: 10.0,
};

// Superpower Cooldowns (seconds) - client protocol
export const SUPERPOWER_COOLDOWN: Record<SuperpowerType, number> = {
  [SuperpowerType.DualFire]: DEFAULT_SUPERPOWER_RECHARGE_SECONDS,
  [SuperpowerType.SpeedBoost]: DEFAULT_SUPERPOWER_RECHARGE_SECONDS,
  [SuperpowerType.Clone]: DEFAULT_SUPERPOWER_RECHARGE_SECONDS,
  [SuperpowerType.Shield]: DEFAULT_SUPERPOWER_RECHARGE_SECONDS,
  [SuperpowerType.Flashbang]: DEFAULT_SUPERPOWER_RECHARGE_SECONDS,
  [SuperpowerType.Teleport]: DEFAULT_SUPERPOWER_RECHARGE_SECONDS,
  [SuperpowerType.Grenade]: DEFAULT_SUPERPOWER_RECHARGE_SECONDS,
};

// Enabled Superpowers list - includes the newly enabled Grenade superpower!
export const ENABLED_SUPERPOWERS: SuperpowerType[] = [
  SuperpowerType.DualFire,
  SuperpowerType.SpeedBoost,
  SuperpowerType.Clone,
  SuperpowerType.Shield,
  SuperpowerType.Flashbang,
  SuperpowerType.Teleport,
  SuperpowerType.Grenade,
];

// ==========================================
// 7. AFK & WIN / RESET CONSTANTS
// ==========================================
export const AFK_TIMEOUT_MS = 300_000; // 5 minutes of inactivity before kick
export const WIN_DOMINANCE_PERCENT = 80.0; // 80% territory dominance alert & win condition
export const WIN_RESET_COUNTDOWN_TICKS = 1800; // 30 seconds (1800 ticks at 60 FPS) until world restart

// ==========================================
// 8. CUSTOMIZABLE FORMULAS & CALCULATOR FUNCTIONS
// ==========================================

/**
 * Speed upgrade multiplier: (1 + 0.3n / 8) -> +3.75% per level, level 8 = 1.30x
 */
export let calculatePlayerSpeedMultiplier = (skillLevel: number): number => {
  return 1 + (0.3 * skillLevel) / 8;
};

/**
 * Calculates maximum player movement speed.
 */
export let calculatePlayerMaxSpeed = (
  skillLevel: number,
  isSpeedBoostActive = false,
): number => {
  return (
    BASE_MAX_SPEED *
    calculatePlayerSpeedMultiplier(skillLevel) *
    (isSpeedBoostActive ? SPEED_BOOST_MULTIPLIER : 1.0)
  );
};

/**
 * Calculates player acceleration rate.
 */
export let calculatePlayerAcceleration = (
  skillLevel: number,
  isSpeedBoostActive = false,
): number => {
  return (
    BASE_ACCELERATION *
    calculatePlayerSpeedMultiplier(skillLevel) *
    (isSpeedBoostActive ? SPEED_BOOST_MULTIPLIER : 1.0)
  );
};

/**
 * Calculates player braking / deceleration rate.
 */
export let calculatePlayerBraking = (
  skillLevel: number,
  isSpeedBoostActive = false,
): number => {
  return (
    BASE_BRAKING *
    calculatePlayerSpeedMultiplier(skillLevel) *
    (isSpeedBoostActive ? SPEED_BOOST_MULTIPLIER : 1.0)
  );
};

/**
 * Bullet speed: base bullet speed x (1 + n / 16) -> +6.25% per level
 */
export let calculateBulletSpeed = (skillLevel: number): number => {
  return BASE_BULLET_SPEED * (1 + skillLevel / 16);
};

/**
 * Bullet lifetime: base lifetime x (1 + n / 16) in ticks
 */
export let calculateBulletLifetime = (skillLevel: number): number => {
  return Math.round(BASE_BULLET_LIFETIME_TICKS * (1 + skillLevel / 16));
};

/**
 * Reload speed: max(1, round(base reload seconds x 60 / (1 + n / 8)))
 */
export let calculateReloadTicks = (skillLevel: number): number => {
  return Math.max(
    1,
    Math.round((BASE_RELOAD_SECONDS * SIMULATION_RATE) / (1 + skillLevel / 8)),
  );
};

/**
 * Build range: n / 2 -> +0.5 units per level
 */
export let calculateBuildRange = (skillLevel: number): number => {
  return skillLevel / 2;
};

/**
 * Tower shield ratio: 6.5% shield uptime per level in each 5-second cycle
 */
export let calculateTowerShieldRatio = (skillLevel: number): number => {
  return skillLevel > 0 ? Math.min(1.0, skillLevel * 0.065) : 0.0;
};

/**
 * Tower max health: 1 + floor(n / 2) hits
 */
export let calculateTowerMaxHP = (skillLevel: number): number => {
  return 1 + Math.floor(skillLevel / 2);
};

/**
 * Experience needed for a given level
 */
export let calculateXpForLevel = (level: number): number => {
  if (level < 0) return 0;
  if (level >= MAX_LEVEL) return XP_THRESHOLDS[MAX_LEVEL];
  return XP_THRESHOLDS[level];
};

/**
 * Calculates level and progress fraction [0.0, 1.0] from total cumulative XP
 */
export let calculateLevelFromXp = (
  totalXp: number,
): { level: number; xpProgress: number } => {
  let level = 0;
  while (level < MAX_LEVEL && totalXp >= XP_THRESHOLDS[level + 1]) {
    level++;
  }
  if (level >= MAX_LEVEL) {
    return { level: MAX_LEVEL, xpProgress: 1.0 };
  }
  const currentBase = XP_THRESHOLDS[level];
  const nextTarget = XP_THRESHOLDS[level + 1];
  const progress = (totalXp - currentBase) / (nextTarget - currentBase);
  return {
    level,
    xpProgress: Math.max(0.0, Math.min(1.0, progress)),
  };
};

/**
 * Calculates forward bullet spawn position from player center
 */
export let calculateBulletSpawnPosition = (
  playerX: number,
  playerY: number,
  aimDirection: number,
): { x: number; y: number } => {
  return {
    x: playerX + Math.cos(aimDirection) * BULLET_SPAWN_OFFSET,
    y: playerY + Math.sin(aimDirection) * BULLET_SPAWN_OFFSET,
  };
};

/**
 * Calculates layer spacing based on geometry limits
 */
export let calculateLayerSpacing = (
  minTowerSpacing = MIN_TOWER_SPACING,
  towerRadius = TOWER_RADIUS,
  wallWidth = WALL_WIDTH,
): number => {
  const clearance = towerRadius + wallWidth / 2;
  const clearanceProjected = clearance / (Math.sqrt(3) / 2);
  return Math.max(
    minTowerSpacing + 0.0001,
    2 * towerRadius + 0.0001,
    clearanceProjected + 0.0001,
  );
};
