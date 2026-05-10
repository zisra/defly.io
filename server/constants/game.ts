import { MapShape, SuperpowerType } from "./types";
import { mapFile } from "../mapFiles";

export const PORT = 8000;
export const TICK_RATE = 60;
export const TICK_INTERVAL_MS = 1_000 / TICK_RATE;

export const MAP_WIDTH = mapFile.width || 100;
export const MAP_HEIGHT = mapFile.height || 100;
export const ALLOW_SUPERPOWER = true;
export const SAFE_MARGIN_X = 0;
export const SAFE_MARGIN_Y = 0;
export const MAP_SHAPE: MapShape = MapShape.Circle;
export const DOT_MIN_DIST = 2;
export const DOT_OVERLAP_EPS = 1;

export const PLAYER_SIZE = 1;
export const COLLISION_RADIUS = 0.6;
export const MOVE_SPEED = 12;
export const COLLISION_THRESHOLD = COLLISION_RADIUS;

export const DOT_HP = 0;

export const BULLET_SPEED = 10;
export const BULLET_LIFETIME = 240; // ticks (4 seconds at 60 FPS)
export const BULLET_RADIUS = 0.3;
export const BULLET_COOLDOWN = 10;

// Superpower constants
export const SPEED_BOOST_MULTIPLIER = 2;
export const SUPERPOWER_DURATION = {
  [SuperpowerType.DualFire]: 2, // Dual Fire: 2 seconds
  [SuperpowerType.SpeedBoost]: 5, // Speed Boost: 5 seconds
  [SuperpowerType.Clone]: 10, // Clone: 10 seconds
  [SuperpowerType.Shield]: 8, // Shield: 8 seconds
  [SuperpowerType.Flashbang]: 3, // Flashbang: 3 seconds
  [SuperpowerType.Teleport]: 0.5, // Teleport: 0.5 seconds (instant)
};

export const SUPERPOWER_COOLDOWN = {
  [SuperpowerType.DualFire]: 12, // Dual Fire: 12 seconds
  [SuperpowerType.SpeedBoost]: 15, // Speed Boost: 15 seconds
  [SuperpowerType.Clone]: 20, // Clone: 20 seconds
  [SuperpowerType.Shield]: 18, // Shield: 18 seconds
  [SuperpowerType.Flashbang]: 20, // Flashbang: 20 seconds
  [SuperpowerType.Teleport]: 15, // Teleport: 15 seconds
};
