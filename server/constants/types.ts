export enum MapShape {
  Square = 0,
  Hexagon = 1,
  Circle = 2,
}

export enum SuperpowerType {
  DualFire = 0,
  SpeedBoost = 1,
  Clone = 2,
  Shield = 3,
  Flashbang = 4,
  Teleport = 5,
  Grenade = 6,
}

export enum SkillIndex {
  PlayerSpeed = 0,
  BulletSpeed = 1,
  BulletRange = 2,
  ReloadSpeed = 3,
  BuildRange = 4,
  TowerShield = 5,
  TowerHealth = 6,
}

export enum ClientOpcode {
  Handshake = 1,
  Input = 2,
  Respawn = 4,
  UpgradeSkill = 5,
  SelectSuperpower = 6,
  UseSuperpower = 7,
  SelectTeam = 8,
  AutoSelectTeam = 9,
  ChatMessage = 10,
  SpectateTarget = 12,
  Build = 16,
  Ping = 99,
}

export enum ServerOpcode {
  MapUnavailable = 1,
  InitGame = 2,
  InputAck = 3,
  Tick = 4,
  BuildingError = 5,
  DotCreated = 6,
  LineCreated = 7,
  ZoneCreatedAnimated = 8,
  DotDestroyed = 9,
  PlayerDeath = 10,
  Leaderboard = 11,
  ActiveAnchorDot = 12,
  BulletSpawn = 13,
  BulletRemove = 14,
  ZoneRemoveAnimated = 15,
  ZoneCreatedStatic = 20,
  PlayerLevelSync = 21,
  DotDamaged = 22,
  SuperpowerPrompt = 23,
  SuperpowerCharge = 24,
  PlayerDisguise = 25,
  FlashbangEffect = 26,
  TeleportEffect = 27,
  SpectateTarget = 28,
  PlayerMetadata = 29,
  DotRepaired = 30,
  MinimapScanlines = 31,
  ZoneRemoveStatic = 32,
  GameOverStats = 34,
  MinimapSnapshotSingle = 36,
  MinimapSnapshotAll = 37,
  GameWonCelebration = 40,
  ChatMessage = 41,
  EmpEffect = 43,
  RespawnLevel = 47,
  BatchDotsCreated = 49,
  BatchLinesCreated = 50,
  BulkZonesSync = 51,
  PlayerTerritoryWipe = 52,
  GrenadeEffect = 53,
  MapDominance80 = 54,
  SpawnLose = 55,
  KothCoordinates = 56,
  SpectatorAim = 58,
  InactivityKick = 98,
  Pong = 99,
}

export enum DeathCause {
  ConnectionLost = 0,
  BulletKill = 1,
  WallCrash = 2,
  PlayerCollision = 3,
  Explosion = 5,
}

export interface Player {
  playerId: number;
  username: string;
  sessionId: string;
  skin: number;
  badge: number;
  gamesPlayed: number;
  score: number;
  level: number;
  xp: number;
  upgradePoints: number;
  skills: [number, number, number, number, number, number, number]; // skills 0..6

  // Input state from Opcode 2
  shooting: boolean;
  moving: boolean;
  superpowerActive: boolean;
  moveDirection: number;
  aimDirection: number;
  aimDistance: number;
  ping: number;

  // Kinematics
  x: number;
  y: number;
  sx: number;
  sy: number;
  rotation: number;

  // Timers & Combat
  lastInputTick: number;
  lastShotTick: number;
  activeAnchorDotId: number | null; // ownPlayer
  selectedSuperpower: SuperpowerType | -1;
  superpowerCharge: number;
  superpowerDurationTicks: number;
  superpowerCooldownTicks: number;
  alive: boolean;
  ticksAlive: number;
  lastBuildTick?: number;

  // Clone Superpower support
  cloneEntityId?: number;
  isClone?: boolean;
  cloneOwnerId?: number;

  // Spectator & Inactivity Tracking
  spectatingTargetId?: number | null;
  lastActiveTime: number;
  lastAimStreamTime?: number;
  lastStreamedShooting?: boolean;
}

export interface Dot {
  dotId: number;
  ownerId: number;
  x: number;
  y: number;
  hp: number;
  maxHP: number;
  shieldAppear: number;
  creationTick: number;
  baseMaxHP?: number;
  baseShieldAppear?: number;
  isSurrounded?: boolean;
}

export interface Line {
  lineId: number;
  ownerId: number;
  dot1Id: number;
  dot2Id: number;
  leftZoneId: number;
  rightZoneId: number;
}

export interface Zone {
  zoneId: number;
  ownerId: number;
  areaScore: number;
  lines: { lineId: number; side: number }[]; // 0: left, 1: right
  dotIds?: number[];
  bounds?: { minX: number; maxX: number; minY: number; maxY: number };
}

export interface Bullet {
  bulletId: number;
  ownerId: number;
  creatorId: number;
  initialTurn: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  lifetime: number;
  lastBouncedLineId?: number;
  lastBouncedDotId?: number;
}
