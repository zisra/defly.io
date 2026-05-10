// export enum MapShape {
//   Square = 0,
//   Hexagon = 1,
//   Circle = 2,
// }

// export enum SuperpowerType {
//   DualFire = 0,
//   SpeedBoost = 1,
//   Clone = 2,
//   Shield = 3,
//   Flashbang = 4,
//   Teleport = 5,
// }

// export enum Opcode {
//   Login = 1,
//   Input = 2,
//   Tick = 4,
//   TerritoryUpdate = 31,
//   TerritoryUpdateStatic = 37, // Static territory update (no flash)
//   SuperpowerSelect = 6,
//   SuperpowerUse = 7,
//   Ping = 99,
//   InitOK = 2,
//   BulletCreate = 13,
//   BulletRemove = 14,
//   DotCreate = 49,
//   LineCreate = 50,
//   KothCreate = 56,
//   BuildTower = 16,
//   DotRemove = 8,
//   LineRemove = 20,
//   ZoneCreate = 8, // Add/update simplified zone
//   ZoneUpdate = 20, // Add/update full-detail zone
//   ZoneRemove = 15, // Remove zone
//   BulkZoneUpdate = 51, // Bulk zone update
//   SelectSuperpower = 23,
//   SuperpowerUpdate = 24,
// }

// export enum DeathCause {
//   ConnectionLost = 0,
//   Killed = 1,
//   WallCrash = 2,
//   PlayerCollision = 3,
//   Explosion = 5,
// }

// export interface Player {
//   playerId: number;
//   username: string;
//   sessionId: string;
//   skin: number;
//   badge: number;
//   gamesPlayed: number;
//   score: number;

//   /* input state */
//   shooting: boolean;
//   moving: boolean;
//   moveDirection: number;
//   aimDirection: number;
//   aimDistance: number;

//   /* Physics */
//   x: number;
//   y: number;
//   sx: number; // X-velocity
//   sy: number; // Y-velocity

//   lastInputTurn: number;
//   lastShotTick?: number; // NEW: track last tick the player shot

//   /* Superpower */
//   superpower?: number; // 0-5 superpower type
//   superpowerActive?: boolean;
//   superpowerCooldown?: number; // Ticks until superpower is available again
//   superpowerDuration?: number; // Ticks until superpower effect ends
// }

// export interface PlayerPlus extends Player {
//   dead: boolean;
// }

// export interface Dot {
//   id: number;
//   owner: number;
//   x: number;
//   y: number;
//   creationTick: number;
// }

// export interface Line {
//   id: number;
//   owner: number;
//   a: number; // dotId 1
//   b: number; // dotId 2
//   leftZoneId: number;
//   rightZoneId: number;
// }

// export interface Zone {
//   id: number;
//   owner: number;
//   areaScore: number;
//   lines: { lineId: number; isLeft: boolean }[];
//   dots?: number[]; // For simplified zone representation
//   boundingBox?: { minX: number; maxX: number; minY: number; maxY: number }; // For simplified zones
// }

// export interface MapFile {
//   width: number | null;
//   height: number | null;
//   koth: { x1: number; y1: number; x2: number; y2: number } | null;
//   dots: Dot[];
//   lines: Line[];
//   zones: Zone[];
// }

// export interface Bullet {
//   id: number;
//   owner: number;
//   x: number;
//   y: number;
//   sx: number;
//   sy: number;
//   lifetime: number;
//   lastX: number;
//   lastY: number;
// }
