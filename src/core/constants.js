// Numbers of the protocol and names for them

export const GameMode = {
	FFA: 0,
	TEAM: 1,
	DEFUSE: 2,
	DUEL: 4,
};

export const GameState = {
	HOME: 0,
	PLAYING: 1,
};

// Rounds of Defuse
export const RoundState = {
	STARTING: 1,
	PLAYING: 2,
	ENDED: 3,
	BOMB_PLANTED: 4,
};

// Why a round ended
export const RoundEndReason = { BOMB_EXPLODED: 2 };
export const BombProgress = { STARTED: 0, STOPPED: 1, DONE: 2 };

// Who a chat message is from, if not from a player
export const ChatSender = { ALERT: -2, SYSTEM: -1, INFO: 0 };

export const MapShape = {
	RECTANGLE: 0,
	HEXAGON: 1,
	CIRCLE: 2,
};

export const Superpower = {
	DUAL_FIRE: 0,
	SPEED_BOOST: 1,
	CLONE: 2,
	SHIELD: 3,
	FLASHBANG: 4,
	TELEPORT: 5,
	GRENADE: 6,
};

export const DeathCause = {
	DISCONNECTED: 0,
	KILLED: 1,
	CRASHED: 2,
	COLLISION: 3,
	DUEL_OVER: 4,
	EXPLODED: 5,
};

export const ShieldState = {
	OFF: 0,
	ON: 1,
};

// Teams are numbered from 1. On maps with walls, team 1 is the map itself.
export const MAP_OWNER = 1;
export const BLUE_TEAM = 2;
export const RED_TEAM = 3;

export const KOTH_COLOR = 0xeeaf2f;
export const DARK_YELLOW = 0xd2d825;

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

// Players of a duel cannot move before.
export const DUEL_START_TURN = 300;
export const ESCAPE_KEY_CODE = 27;

export const SHIELD_PERIOD = 300;
export const SHIELD_SCALE = 1.709089011247097; // how much larger it is than its dot
export const MINIMAP_SIZE = 96;

// For the organizer of a tournament
export const LARGE_MINIMAP_SIZE = 256;
export const BUILD_DISTANCE_UPGRADE = 4;

export const SPEED_UPGRADE = 0;

// Some skins have rotors that are only there while the player is moving, or is not.
export const RotorVisibility = { ALWAYS: 0, MOVING: 1, STANDING: 2 };

// The first byte of every message from the server
export const ServerMessage = {
	MAP_UNAVAILABLE: 1,
	SPAWN: 2,
	INPUT_ACK: 3,
	PLAYER_UPDATES: 4,
	BUILD_ERROR: 5,
	DOT: 6,
	LINE: 7,
	ZONE: 8,
	DOT_DESTROYED: 9,
	PLAYER_DEATH: 10,
	LEADERBOARD: 11,
	ACTIVE_DOT: 12,
	BULLET: 13,
	BULLET_REMOVED: 14,
	ZONE_REMOVED: 15,
	UNLOAD_LEFT: 16,
	UNLOAD_RIGHT: 17,
	UNLOAD_TOP: 18,
	UNLOAD_BOTTOM: 19,
	ZONE_SILENT: 20,
	LEVEL: 21,
	DOT_HIT: 22,
	SUPERPOWER_OFFER: 23,
	SUPERPOWER_CHARGE: 24,
	CLONE: 25,
	FLASHBANG: 26,
	TELEPORT: 27,
	TRACKED_PLAYER: 28,
	PLAYER_INFO: 29,
	DOT_REPAIRED: 30,
	PLAYER_MINIMAP: 31,
	ZONE_REMOVED_SILENT: 32,
	DEATH_STATS: 34,
	TEAM_LIST: 35,
	MINIMAP: 36,
	MINIMAP_WITH_OWNERS: 37,
	TEAM_PERCENTAGES: 38,
	INFO: 39,
	GAME_WON: 40,
	CHAT: 41,
	BOMB_SPOT: 42,
	EMP: 43,
	ROUND_STATE: 44,
	BOMB_PROGRESS: 45,
	MONEY: 46,
	RESPAWN_LEVEL: 47,
	MAP_VOTE: 48,
	DOT_BATCH: 49,
	LINE_BATCH: 50,
	ZONE_BATCH: 51,
	TERRITORY_REMOVED: 52,
	GRENADE: 53,
	DOMINANT_PLAYER: 54,
	SPAWN_LOST: 55,
	KOTH_BOUNDS: 56,
	TEAM_COLORS: 57,
	AIM_MARKER: 58,
	TEAM_NAMES: 59,
	LOBBY_PLAYERS: 60,
	LOBBY_PLAYER_LEFT: 61,
	CHALLENGES: 62,
	CHALLENGE_ANSWER: 63,
	FORCED_SKINS: 64,
	KICKED_FOR_INACTIVITY: 98,
	PONG: 99,
};

// The first byte of every message to the server
export const ClientMessage = {
	JOIN: 1,
	INPUT: 2,
	RESPAWN: 4,
	UPGRADE: 5,
	SELECT_SUPERPOWER: 6,
	USE_SUPERPOWER: 7,
	SELECT_TEAM: 8,
	REQUEST_TEAM_LIST: 9,
	CHAT: 10,
	GEAR: 11,
	SPECTATE: 12,
	MAP_VOTE: 13,
	CHALLENGE: 14,
	ANSWER_CHALLENGE: 15,
	BUILD_DOT: 16,
	PING: 99,
	ADMIN: 128,
};

// The second byte of ClientMessage.ADMIN, for tournament organizers
export const AdminCommand = {
	JOIN: 1,
	NEXT_PLAYER: 2,
	FOLLOW_LEADER: 5,
	RESTART: 6,
	LIST_PLAYERS: 8,
};

export const BADGE_COUNT = 61;
export const viewCellSize = 4;
export const gridCellSize = 2;

export const superpowerNames = [
	'Dual Fire',
	'Speed Boost',
	'Clone',
	'Shield',
	'Flashbang',
	'Teleport',
	'Grenade',
];

export const WALL_COLOR = 0x4d4d4d;

export const YELLOW = 0xf7ff2a;

export const playerColors = [
	0x3d5dff, 0x924bff, 0xf659ff, 0xff5fae, 0xfd3535, 0xff8a2a, 0x93fe00,
	0x18e21f, 0x008037, 0x00ffbc, 0x55d5ff,
];

export const defaultTeamColors = [
	0x3d5dff,
	0xfd3535,
	0x008037,
	0xff8a2a,
	0x924bff,
	0x55d5ff,
	0x18e21f,
	0xf659ff,
	YELLOW,
	0xff5fae,
	0x93fe00,
	0x00ffbc,
];

export const defuseColors = [WALL_COLOR, 0x3d5dff, 0xfd3535];

export const colorNames = [
	'Blue',
	'Red',
	'Dark Green',
	'Orange',
	'Purple',
	'Sky Blue',
	'Green',
	'Pink',
	'Yellow',
	'Rose',
	'Lime',
	'Turquoise',
];

export const defuseColorNames = ['', 'Blue', 'Red'];

export const defaultKeyboardCommands = {
	MUP: [
		{ code: 'KeyW', keyCode: 87 },
		{ code: 'ArrowUp', keyCode: 38 },
	],
	MDOWN: [
		{ code: 'KeyS', keyCode: 83 },
		{ code: 'ArrowDown', keyCode: 40 },
	],
	MLEFT: [
		{ code: 'KeyA', keyCode: 65 },
		{ code: 'ArrowLeft', keyCode: 37 },
	],
	MRIGHT: [
		{ code: 'KeyD', keyCode: 68 },
		{ code: 'ArrowRight', keyCode: 39 },
	],
	SHOOT: [{ button: 0 }],
	BUILD: [{ button: 2 }, { code: 'Space', keyCode: 32 }],
	SUPERPOWER: [
		{ code: 'KeyE', keyCode: 69 },
		{ code: 'ShiftRight', keyCode: 16 },
	],
	TLEFT: [],
	TRIGHT: [],
	TEAMMATES: [{ code: 'Tab', keyCode: 9 }],
	MOVEWMOUSE: [{ code: 'KeyC', keyCode: 67 }],
};
