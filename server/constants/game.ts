import { MapShape, SuperpowerType } from "./types";

export const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 8000;
export const TICK_RATE = 60;
export const TICK_INTERVAL_MS = 1_000 / TICK_RATE;

// Map Dimensions & Geometry (FFA Mode defaults)
export const MAP_INDEX = -1; // -1 = default empty; >= 0 = database map index
export const MAP_WIDTH = 50;
export const MAP_HEIGHT = 30;
export const MAP_SHAPE: MapShape = MapShape.Square;
export const SAFE_MARGIN_X = 0.5;
export const SAFE_MARGIN_Y = 0.5;

// Entity Physical Radii
export const PLAYER_SIZE = 1.0;          // kz
export const DOT_RADIUS = 0.5;           // Iz (smaller dots)
export const BULLET_RADIUS = 0.3;        // Az
export const WALL_THICKNESS = 0.5;       // dV (thicker lines)

// Kinematics & Physics Parameters (from Opcode 2 and DP())
export const BASE_PLAYER_SPEED = 0.6763066483560869; // QV
export const MAX_SPEED = 9.0;            // fV
export const ACCELERATION = 1000.0;      // TV (snappy instant acceleration, minimal lag)
export const FRICTION = 1000.0;          // $V (instant stopping/turning, minimal drift)

// Building & Camera Parameters
export const LENGTH_OF_LINE = 30.0;      // Max line linking length
export const MAX_LINE_BASE = 70.0;       // Nz (Camera viewport width)
export const CAMERA_HEIGHT = 70.0;       // zV (Camera viewport height, keeps view normal/unzoomed)
export const BULLET_SPEED_BASE = 20.0;   // Slower bullet projectile speed (units/s)
export const BULLET_LIFETIME = 60;       // Projectile lifetime in ticks (~1.0s)
export const BULLET_RELOAD_TICKS = 24;   // Reload delay (ticks)
export const DOT_MIN_DIST = 2.0;

// Superpower Durations (seconds) - verified from Dl in src/scripts.js
export const SUPERPOWER_DURATION: Record<SuperpowerType, number> = {
  [SuperpowerType.DualFire]: 10.0,
  [SuperpowerType.SpeedBoost]: 10.0,
  [SuperpowerType.Clone]: 10.0,
  [SuperpowerType.Shield]: 10.0,
  [SuperpowerType.Flashbang]: 10.0,
  [SuperpowerType.Teleport]: 1.0,
  [SuperpowerType.Grenade]: 10.0,
};

// Superpower Cooldowns (seconds) - verified from vl in src/scripts.js
export const SUPERPOWER_COOLDOWN: Record<SuperpowerType, number> = {
  [SuperpowerType.DualFire]: 30.0,
  [SuperpowerType.SpeedBoost]: 30.0,
  [SuperpowerType.Clone]: 30.0,
  [SuperpowerType.Shield]: 30.0,
  [SuperpowerType.Flashbang]: 30.0,
  [SuperpowerType.Teleport]: 30.0,
  [SuperpowerType.Grenade]: 30.0,
};

// Skill Upgrade Max Levels (7 skills)
export const POSSIBLE_UPGRADES = [8, 8, 8, 8, 8, 8, 8];

// Superpower Configuration (Item 1: Ability to turn off / don't offer certain superpowers)
export const ENABLED_SUPERPOWERS: SuperpowerType[] = [
  SuperpowerType.DualFire,
  SuperpowerType.SpeedBoost,
  SuperpowerType.Clone,
  SuperpowerType.Shield,
  SuperpowerType.Flashbang,
  SuperpowerType.Teleport,
  // SuperpowerType.Grenade,
];

// Player Spawn Configuration (Item 2: Ability to change starting level at spawn)
export const STARTING_LEVEL = 20;

// Superpower Modifiers (Item 7: Speed boost multiplier)
export const SPEED_BOOST_MULTIPLIER = 1.5;

// Game Victory Configuration (Items 9 & 10: Allow/disallow winning & win threshold %)
export const ALLOW_WINNING = true;
export const WIN_THRESHOLD_PERCENT = 80.0;
