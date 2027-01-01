import anime from 'animejs';
import * as PIXI from 'pixi.js';
import addSkins from './skins.json';
import skinCategoriesImport from './skin-categories.json';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const GameMode = {
	FFA: 0,
	TEAM: 1,
	DEFUSE: 2,
	DUEL: 4,
};

const GameState = {
	HOME: 0,
	PLAYING: 1,
};

// Rounds of Defuse
const RoundState = {
	STARTING: 1,
	PLAYING: 2,
	ENDED: 3,
	BOMB_PLANTED: 4,
};

// Why a round ended
const RoundEndReason = { BOMB_EXPLODED: 2 };
const BombProgress = { STARTED: 0, STOPPED: 1, DONE: 2 };

// Who a chat message is from, if not from a player
const ChatSender = { ALERT: -2, SYSTEM: -1, INFO: 0 };

const MapShape = {
	RECTANGLE: 0,
	HEXAGON: 1,
	CIRCLE: 2,
};

const Superpower = {
	DUAL_FIRE: 0,
	SPEED_BOOST: 1,
	CLONE: 2,
	SHIELD: 3,
	FLASHBANG: 4,
	TELEPORT: 5,
	GRENADE: 6,
};

const DeathCause = {
	DISCONNECTED: 0,
	KILLED: 1,
	CRASHED: 2,
	COLLISION: 3,
	DUEL_OVER: 4,
	EXPLODED: 5,
};

const ShieldState = {
	OFF: 0,
	ON: 1,
};

// Teams are numbered from 1. On maps with walls, team 1 is the map itself.
const MAP_OWNER = 1;
const BLUE_TEAM = 2;
const RED_TEAM = 3;

const KOTH_COLOR = 0xeeaf2f;
const WALL_COLOR = 0x4d4d4d;
const YELLOW = 0xf7ff2a;
const DARK_YELLOW = 0xd2d825;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Players of a duel cannot move before.
const DUEL_START_TURN = 300;
const ESCAPE_KEY_CODE = 27;

const SHIELD_PERIOD = 300;
const SHIELD_SCALE = 1.709089011247097; // how much larger it is than its dot
const MINIMAP_SIZE = 96;

// For the organizer of a tournament
const LARGE_MINIMAP_SIZE = 256;
const BUILD_DISTANCE_UPGRADE = 4;

const SPEED_UPGRADE = 0;

// Some skins have rotors that are only there while the player is moving, or is not.
const RotorVisibility = { ALWAYS: 0, MOVING: 1, STANDING: 2 };

const CREEPER_SKINS = [72, 73, 74, 75, 76, 77, 78];

// The first byte of every message from the server
const ServerMessage = {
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
const ClientMessage = {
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
const AdminCommand = {
	JOIN: 1,
	NEXT_PLAYER: 2,
	FOLLOW_LEADER: 5,
	RESTART: 6,
	LIST_PLAYERS: 8,
};

const BADGE_COUNT = 61;
const viewCellSize = 4;
const gridCellSize = 2;

const superpowerNames = [
	'Dual Fire',
	'Speed Boost',
	'Clone',
	'Shield',
	'Flashbang',
	'Teleport',
	'Grenade',
];

// ---------------------------------------------------------------------------
// Device
// ---------------------------------------------------------------------------

const isMobile =
	(() => {
		const userAgent = navigator.userAgent || navigator.vendor || window.opera;
		return (
			!!/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino|android|ipad|playbook|silk/i.test(
				userAgent,
			) ||
			!!/1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw-(n|u)|c55\/|capi|ccwa|cdm-|cell|chtm|cldc|cmd-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc-s|devi|dica|dmob|do(c|p)o|ds(12|-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(-|_)|g1 u|g560|gene|gf-5|g-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd-(m|p|t)|hei-|hi(pt|ta)|hp( i|ip)|hs-c|ht(c(-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i-(20|go|ma)|i230|iac( |-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|-[a-w])|libw|lynx|m1-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|-([1-8]|c))|phil|pire|pl(ay|uc)|pn-2|po(ck|rt|se)|prox|psio|pt-g|qa-a|qc(07|12|21|32|60|-[2-7]|i-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h-|oo|p-)|sdk\/|se(c(-|0|1)|47|mc|nd|ri)|sgh-|shar|sie(-|m)|sk-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h-|v-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl-|tdg-|tel(i|m)|tim-|t-mo|to(pl|sh)|ts(70|m-|m3|m5)|tx-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas-|your|zeto|zte-/i.test(
				userAgent.substr(0, 4),
			)
		);
	})() ||
	(navigator.platform === 'MacIntel' &&
		navigator.maxTouchPoints !== undefined &&
		navigator.maxTouchPoints > 1);

const isSafariBrowser =
	navigator.userAgent.indexOf('Safari') !== -1 &&
	navigator.userAgent.indexOf('Chrome') === -1 &&
	navigator.userAgent.indexOf('Chromium') === -1;

const isMobileSafari = isMobile && isSafariBrowser;
const pixelRatio = window.devicePixelRatio || 1;

// A CSS centimeter, for controls that should have the size of a thumb
const getPixelsPerCm = () => pixelRatio * (96 / 2.54);
let pixelsPerCm = getPixelsPerCm();

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

// Connection
let socket;
let regions; // The server list
let serverUri = '192.168.0.12:3000';
let sharedServer;
let isLeavingServer = false;
let wasKickedForInactivity = false;
let pingSentAt;
let pingSendTimes = [];
let averagePing;

// Turns are simulation steps, 60 per second.
let serverTurn = 0;
let currentTurn = 0;

// How many turns the game may run ahead of the server
let frameShiftMin = 0;
let frameShiftMax = 2;
let frameShift = 0;
let showFrameShift = false;
let pendingServerUpdates = [];
let pendingInputs = [];

// Game and mode
let gameState = GameState.HOME;
let gameMode = GameMode.FFA;
let initialGameMode = 0;
let hasRequestedPlay = false;
let isCreeperMode = false;
let gamesPlayed = 0;
let duelOpponentId = 0;
const lobbyPlayers = {};

// Defuse
let roundState = 0;
let roundTimeLeft = 0;
let roundsWon = 0;
let roundsPlayed = 0;

// Tournaments
let isTourney = false;
let isEpicTourney = false;
let isTourneyOrganizer = false;
let hasRequestedTourney = false;
let tourneyEvent = null;
let tourneyCountdownInterval;

// The map
let mapShape = MapShape.RECTANGLE;
let mapWidth;
let mapHeight;
let mapWallTeams = 0;
let isKothMap = false;
let kothCoordinates = null;
let dots = {};
let lines = {};
let zones = {};
let bullets = {};
let helicopters = {};
let dotGrid;
let lineGrid;

// Players, by player id. Id -1 is the preview on the home page.
const playerNames = {};
const playerBadges = {};
const playerTeams = {};
let playerSkins = {};
let assignedColors = {};
let localPlayerId = -1;
let localCloneId = -1;
let localTeam = -1;
let trackedPlayerId = 0;
let username;
let selectedSkin = localStorage.getItem('playerSkin') || 1;
let selectedColor = localStorage.getItem('playerSkinColor') || -1;
let forcedSkins;

// Sizes and speeds, sent by the server with every spawn
let playerRadius;
let dotRadius;
let bulletRadius;
let maxLineLength;
let maxPlayerSpeed = 9;
let playerAcceleration = 48;
let playerFriction = 24;
let playerHitboxScale = 0.6763066483560869;
let lineThickness = 0.1;
const playerSpriteScale = playerHitboxScale / 0.5036440950091954;

// This life
let deathTurn;
let spectatePosition;
let kills = 0;
let deaths = 0;
let zonesCaptured = 0;
let dotsDestroyed = 0;
let playerLevel;
let levelProgress;
const maxUpgrades = [8, 8, 8, 8, 8, 8, 8];
let upgrades = [];
let previousUpgrades = [];
let changedUpgradeIndices = [];
let upgradePointsToSpend = 20;
let selectedSuperpowerId = -1;
let superpowerCharge = 0;
let isSuperpowerActive = false;
const superpowerDurations = [10, 10, 10, 10, 10, 1, 10];
const superpowerCooldowns = [30, 30, 30, 30, 30, 30, 30];

// Input
let inputState;
let mouseX = 0;
let mouseY = 0;
let moveWithMouseEnabled = false;
let isMovingWithMouse = false;
let gridSnapEnabled = false;

// Settings
let quality = 1;
let chatSize = 2;
let isDarkTheme = false;
let isColorBlindMode = false;
let isChatDisabled = false;
let isInfoLogDisabled = false;

// View
let renderer;
let textures;
let world;
let gridLayer;
let borderLayer;
let zoneLayer;
let lineLayer;
let dotLayer;
let bulletLayer;
let helicopterLayer;
let nameLayer;
let overlayLayer;
let announcementLayer;
let controlsLayer;
let viewWidth;
let viewHeight;
let visibleWidth;
let visibleHeight;
let isScreenShaking = false;
let screenShakeStartedAt = 0;

// The line and dot that would be built now
let previewLine;
let previewDot;

// Controls on touch screens
let moveJoystickBase;
let moveJoystickKnob;
let aimJoystickBase;
let aimJoystickKnob;
let buildButton;
let mouseMoveCircle;

// Minimap
let minimapCanvas;
let minimapCanvasContext;
let minimapImage;
let previousMinimapImage;
let areMinimapPlayersHidden = false;
let areMinimapWallsProtected = false;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function showElement(id) {
	document.getElementById(id).style.display = 'block';
}

function hideElement(id) {
	document.getElementById(id).style.display = 'none';
}

function toggleElement(id) {
	const { style } = document.getElementById(id);
	style.display = style.display == 'block' ? 'none' : 'block';
}

function setChecked(id, isChecked) {
	document.getElementById(id).checked = isChecked;
}

function clamp(value, min, max) {
	return Math.min(Math.max(value, min), max);
}

function mix(from, to, ratio) {
	return from * (1 - ratio) + to * ratio;
}

function randomInteger(min, max) {
	return min + Math.floor(Math.random() * (max - min));
}

function randomItem(list) {
	return list[Math.floor(Math.random() * list.length)];
}

function pickRandom(list, count) {
	const picked = new Set();
	while (picked.size < count) {
		picked.add(Math.floor(Math.random() * list.length));
	}
	return [...picked].map((index) => list[index]);
}

function removeItem(list, item) {
	list.splice(list.indexOf(item), 1);
}

function escapeText(text) {
	return text
		.replace(/&/g, '&amp;')
		.replace(/>/g, '&gt;')
		.replace(/</g, '&lt;')
		.replace(/"/g, '&quot;');
}

const invisibleCharacters =
	/[\u2588\u2e3b\u534d\u5350\ufdfd\u{1242b}\u0bf5\u102a\u00AD\u200A\u200B\u200C\u200D\u200E\u200F\u2060\ufeff\u05BC\u202e\u202f\u{1f595}]/gu;

// Greek and Cyrillic letters that look like Latin ones
const lookalikes = {
	'\u0391': 'A',
	'\u0392': 'B',
	'\u0395': 'E',
	'\u0396': 'Z',
	'\u0397': 'H',
	'\u039A': 'K',
	'\u039C': 'M',
	'\u039D': 'N',
	'\u039F': 'O',
	'\u03A1': 'P',
	'\u03A4': 'T',
	'\u03A5': 'Y',
	'\u03A7': 'X',
	'\u03BF': 'o',
	'\u0405': 'S',
	'\u0410': 'A',
	'\u0412': 'B',
	'\u0415': 'E',
	'\u041A': 'K',
	'\u041C': 'M',
	'\u041D': 'H',
	'\u041E': 'O',
	'\u0420': 'P',
	'\u0421': 'C',
	'\u0422': 'T',
	'\u0425': 'X',
};

function sanitizeText(text) {
	return text
		.replace(invisibleCharacters, '')
		.replace(/[\u0391-\u0425]/g, (letter) => lookalikes[letter] ?? letter);
}

function toCssColor(color) {
	const red = (color >>> 16) & 0xff;
	const green = (color >>> 8) & 0xff;
	const blue = color & 0xff;
	return `rgb(${red},${green},${blue})`;
}

function shadeColor(color, amount) {
	const target = amount < 0 ? 0 : 255;
	const strength = amount < 0 ? amount * -1 : amount;
	const red = color >> 16;
	const green = (color >> 8) & 0xff;
	const blue = color & 0xff;
	return (
		(Math.round((target - red) * strength) + red) * 65536 +
		(Math.round((target - green) * strength) + green) * 256 +
		(Math.round((target - blue) * strength) + blue)
	);
}

// Yellow is hard to see behind white text.
function darkenYellow(color) {
	return color == YELLOW ? DARK_YELLOW : color;
}

function formatPercent(value) {
	return value.toFixed(2).replace(/[.]?0+$/, '');
}

function readAsText(file, done) {
	const reader = new FileReader();
	reader.onload = () => {
		done(reader.result);
	};
	reader.readAsText(file);
}

function readAsDataUrl(file, done) {
	const reader = new FileReader();
	reader.onload = () => {
		const bytes = new Uint8Array(reader.result);
		done(`data:image/png;base64,${btoa(String.fromCharCode(...bytes))}`);
	};
	reader.readAsArrayBuffer(file);
}

function pickFile(accept, onPicked) {
	const input = document.createElement('input');
	input.type = 'file';
	input.accept = accept;
	input.addEventListener('change', () => {
		onPicked(input.files[0]);
	});
	setTimeout(() => {
		input.click();
	}, 200);
}

function saveAs(blob, filename) {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.rel = 'noopener';
	link.download = filename;
	link.href = url;
	setTimeout(() => link.dispatchEvent(new MouseEvent('click')), 0);
	setTimeout(() => URL.revokeObjectURL(url), 40000);
}

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

// Vector math for the points of PIXI. What returns a point changes the point itself,
// except for cpy.
const vectorMethods = {
	// The distance to another point
	dst(other) {
		return Math.sqrt(this.dst2(other));
	},
	// The square of the distance, which is faster to get
	dst2(other) {
		return this.dst2XY(other.x, other.y);
	},
	dst2XY(x, y) {
		const deltaX = x - this.x;
		const deltaY = y - this.y;
		return deltaX * deltaX + deltaY * deltaY;
	},
	cpy() {
		return new PIXI.Point(this.x, this.y);
	},
	add(other) {
		this.x += other.x;
		this.y += other.y;
		return this;
	},
	sub(other) {
		this.x -= other.x;
		this.y -= other.y;
		return this;
	},
	scl(factor) {
		this.x *= factor;
		this.y *= factor;
		return this;
	},
	// Makes the length 1.
	nor() {
		const lengthSquared = this.dot(this);
		if (lengthSquared != 0 && lengthSquared != 1) {
			this.scl(1 / Math.sqrt(lengthSquared));
		}
		return this;
	},
	rotate90() {
		const { x } = this;
		this.x = -this.y;
		this.y = x;
		return this;
	},
	dot(other) {
		return this.x * other.x + this.y * other.y;
	},
};

Object.assign(PIXI.ObservablePoint.prototype, vectorMethods);
Object.assign(PIXI.Point.prototype, vectorMethods);

// Between 0 and a full turn
function normalizeAngle(angle) {
	while (angle < Math.PI * 2) {
		angle += Math.PI * 2;
	}
	while (angle > Math.PI * 2) {
		angle -= Math.PI * 2;
	}
	return angle;
}

// Where the point of a line closest to another point is: 0 at its start, 1 at its end
function projectOnLine(start, end, point) {
	const length = start.dst(end);
	return (
		((point.x - start.x) * (end.x - start.x) +
			(point.y - start.y) * (end.y - start.y)) /
		(length * length)
	);
}

function getPointOnLine(start, end, fraction) {
	const direction = end.cpy().sub(start);
	return start.cpy().add(direction.scl(fraction));
}

function getClosestPointOnLine(start, end, point) {
	const fraction = projectOnLine(start, end, point);
	if (fraction < 0) {
		return start;
	}
	return fraction > 1 ? end : getPointOnLine(start, end, fraction);
}

// The direction from a circle to the line that it touches, or null if it does not
function getCollisionNormal(start, end, center, radius) {
	const closest = getClosestPointOnLine(start, end, center);
	return closest.dst(center) < radius ? closest.cpy().sub(center).nor() : null;
}

// Positive on one side of a line, negative on the other
function getSideOfLine(point, start, end) {
	return (
		(point.x - start.x) * (end.y - start.y) -
		(point.y - start.y) * (end.x - start.x)
	);
}

function reflect(movement, normal) {
	return movement.cpy().sub(normal.cpy().scl(movement.dot(normal) * 2));
}

// Where a line from "start" to "end" enters a circle
function getCircleSegmentIntersection(start, end, center, radius) {
	const deltaX = end.x - start.x;
	const deltaY = end.y - start.y;
	const centerX = center.x - start.x;
	const centerY = center.y - start.y;
	const lengthSquared = deltaX * deltaX + deltaY * deltaY;
	const projection = (deltaX * centerX + deltaY * centerY) / lengthSquared;
	const discriminant =
		projection * projection -
		(centerX * centerX + centerY * centerY - radius * radius) / lengthSquared;
	if (discriminant < 0) {
		return null;
	}
	const root = Math.sqrt(discriminant);
	const getPoint = (scale) =>
		new PIXI.Point(start.x - deltaX * scale, start.y - deltaY * scale);
	const point = getPoint(-projection + root);
	if (point.dst(start) <= start.dst(end)) {
		return point;
	}
	if (discriminant == 0) {
		console.error(
			'error getCircleSegmentIntersectionPoint',
			start,
			end,
			center,
			radius,
		);
		return null;
	}
	return getPoint(-projection - root);
}

function isInside(point, bounds) {
	return (
		point.x >= bounds.minX &&
		point.x <= bounds.maxX &&
		point.y >= bounds.minY &&
		point.y <= bounds.maxY
	);
}

// Where the line from a point inside of a rectangle to one outside leaves it
function findExit(outside, inside, bounds) {
	let { x, y } = outside;
	const moveToX = (edgeX) => {
		const ratio = (edgeX - inside.x) / (x - inside.x);
		x = edgeX;
		y = (y - inside.y) * ratio + inside.y;
	};
	const moveToY = (edgeY) => {
		const ratio = (edgeY - inside.y) / (y - inside.y);
		y = edgeY;
		x = (x - inside.x) * ratio + inside.x;
	};
	if (x > bounds.maxX) {
		moveToX(bounds.maxX);
	} else if (x < bounds.minX) {
		moveToX(bounds.minX);
	}
	if (y > bounds.maxY) {
		moveToY(bounds.maxY);
	} else if (y < bounds.minY) {
		moveToY(bounds.minY);
	}
	return { x, y };
}

// Polygons are lists of coordinates: x, y, x, y, ...
function clipPolygon(polygon, bounds) {
	const clipped = [];
	const count = polygon.length / 2;
	const getPoint = (i) => ({ x: polygon[i * 2], y: polygon[i * 2 + 1] });
	for (let i = 0; i < count; i++) {
		const point = getPoint(i);
		if (isInside(point, bounds)) {
			clipped.push(point.x, point.y);
			continue;
		}
		const insideNeighbors = [
			getPoint((i + count - 1) % count),
			getPoint((i + 1) % count),
		].filter((neighbor) => isInside(neighbor, bounds));
		for (const neighbor of insideNeighbors) {
			const exit = findExit(point, neighbor, bounds);
			clipped.push(exit.x, exit.y);
		}
		if (insideNeighbors.length == 0) {
			clipped.push(
				clamp(point.x, bounds.minX, bounds.maxX),
				clamp(point.y, bounds.minY, bounds.maxY),
			);
		}
	}
	return clipped;
}

// Divides the map into cells, to find what is near a position without looking at all.
class SpatialGrid {
	constructor(width, height, gridSize) {
		this.gridSize = gridSize;
		const columns = Math.ceil((width + 1) / gridSize);
		const rows = Math.ceil((height + 1) / gridSize);
		this.grid = Array.from({ length: columns }, () =>
			Array.from({ length: rows }, () => new Set()),
		);
	}

	toCell(value) {
		return Math.floor(value / this.gridSize);
	}

	getCell(position) {
		return this.grid[this.toCell(position.x)][this.toCell(position.y)];
	}

	getCellsOnLine(start, end) {
		return getCellsOnLine(
			this.toCell(start.x),
			this.toCell(start.y),
			this.toCell(end.x),
			this.toCell(end.y),
		).map(([column, row]) => this.grid[column][row]);
	}

	add(item, position) {
		this.getCell(position).add(item);
	}

	addLine(item, start, end) {
		for (const cell of this.getCellsOnLine(start, end)) {
			cell.add(item);
		}
	}

	remove(item, position) {
		this.getCell(position).delete(item);
	}

	removeLine(item, start, end) {
		for (const cell of this.getCellsOnLine(start, end)) {
			cell.delete(item);
		}
	}

	// Everything in the cell of a position and in those up to "range" cells around it
	getAllInRange(position, range) {
		const found = new Set();
		const column = this.toCell(position.x);
		const row = this.toCell(position.y);
		for (let i = column - range; i <= column + range; i++) {
			for (let j = row - range; j <= row + range; j++) {
				for (const item of this.grid[i]?.[j] ?? []) {
					found.add(item);
				}
			}
		}
		return [...found];
	}
}

// The cells that a line goes through, with Bresenham's algorithm
function getCellsOnLine(startX, startY, endX, endY) {
	const deltaX = Math.abs(endX - startX);
	const deltaY = Math.abs(endY - startY);
	const stepX = startX < endX ? 1 : -1;
	const stepY = startY < endY ? 1 : -1;
	const cells = [[startX, startY]];
	let x = startX;
	let y = startY;
	let error = 0;
	if (deltaX >= deltaY) {
		while (x != endX) {
			x += stepX;
			error += deltaY * 2;
			if (error > deltaX) {
				y += stepY;
				error -= deltaX * 2;
			}
			cells.push([x, y]);
		}
	} else {
		while (y != endY) {
			y += stepY;
			error += deltaX * 2;
			if (error > deltaY) {
				x += stepX;
				error -= deltaY * 2;
			}
			cells.push([x, y]);
		}
	}
	return cells;
}

// The map editor has no grids: it looks at everything.
function getLinesNear(position, range) {
	return lineGrid
		? lineGrid.getAllInRange(position, range)
		: Object.values(lines);
}

function getDotsNear(position, range) {
	return dotGrid ? dotGrid.getAllInRange(position, range) : Object.values(dots);
}

// The four slanted sides of a hexagon, as y = slope * x + intercept:
// top right, bottom right, top left, bottom left
let hexagonSlopes;
let hexagonIntercepts;
let mapArea = 0;

function updateMapGeometry() {
	switch (mapShape) {
		case MapShape.HEXAGON:
			mapArea = ((Math.sqrt(3) * 3) / 2) * (mapWidth / 2) ** 2;
			break;
		case MapShape.CIRCLE:
			mapArea = (((Math.PI * mapWidth) / 2) * mapHeight) / 2;
			break;
		default:
			mapArea = mapWidth * mapHeight;
	}
	hexagonSlopes = [
		(mapHeight / mapWidth) * 2,
		(mapHeight / -mapWidth) * 2,
		(mapHeight / -mapWidth) * 2,
		(mapHeight / mapWidth) * 2,
	];
	hexagonIntercepts = [
		0 - ((hexagonSlopes[0] * 3) / 4) * mapWidth,
		mapHeight - ((hexagonSlopes[1] * 3) / 4) * mapWidth,
		0 - (hexagonSlopes[2] / 4) * mapWidth,
		mapHeight - (hexagonSlopes[3] / 4) * mapWidth,
	];
}

function clampToMap(position) {
	if (mapShape == MapShape.CIRCLE) {
		if (position.dst2XY(mapWidth / 2, mapWidth / 2) > (mapWidth / 2) ** 2) {
			const angle = Math.atan2(
				position.y - mapHeight / 2,
				position.x - mapWidth / 2,
			);
			position.x = mapWidth / 2 + (Math.cos(angle) * mapWidth) / 2;
			position.y = mapHeight / 2 + (Math.sin(angle) * mapHeight) / 2;
		}
		return;
	}
	position.x = clamp(position.x, 0, mapWidth);
	position.y = clamp(position.y, 0, mapHeight);
	if (mapShape == MapShape.HEXAGON) {
		const isInUpperHalf = position.y < mapHeight / 2;
		const getSideX = (side) =>
			(position.y - hexagonIntercepts[side]) / hexagonSlopes[side];
		if (position.x > (mapWidth * 3) / 4) {
			position.x = Math.min(position.x, getSideX(isInUpperHalf ? 0 : 1));
		} else if (position.x < mapWidth / 4) {
			position.x = Math.max(position.x, getSideX(isInUpperHalf ? 2 : 3));
		}
	}
}

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------

// Runs the simulation at a fixed 60 Hz and draws as often as the screen allows.
// Based on mainloop.js.
const MainLoop = (() => {
	const simulationTimestep = 1000 / 60;
	const fpsAlpha = 0.9;
	const fpsUpdateInterval = 1000;
	const maxUpdateSteps = 240;
	let frameDelta = 0;
	let lastFrameTime = 0;
	let fps = 60;
	let lastFpsUpdate = 0;
	let framesSinceLastFpsUpdate = 0;
	let isStarted = false;
	let frameRequest;

	let update;
	let draw;
	let end;

	function runFrame(timestamp) {
		frameRequest = requestAnimationFrame(runFrame);
		if (timestamp < lastFrameTime) {
			return;
		}
		frameDelta += timestamp - lastFrameTime;
		lastFrameTime = timestamp;

		if (timestamp > lastFpsUpdate + fpsUpdateInterval) {
			fps =
				(fpsAlpha * framesSinceLastFpsUpdate * 1000) /
					(timestamp - lastFpsUpdate) +
				(1 - fpsAlpha) * fps;
			lastFpsUpdate = timestamp;
			framesSinceLastFpsUpdate = 0;
		}
		framesSinceLastFpsUpdate++;
		let updateSteps = 0;
		let isPanicking = false;
		while (frameDelta >= simulationTimestep) {
			update(simulationTimestep);
			frameDelta -= simulationTimestep;
			updateSteps++;
			if (updateSteps >= maxUpdateSteps) {
				isPanicking = true;
				break;
			}
		}
		draw(frameDelta / simulationTimestep);
		end(fps, isPanicking);
	}

	return {
		setCallbacks(callbacks) {
			({ update, draw, end } = callbacks);
		},
		resetFrameDelta() {
			frameDelta = 0;
		},
		start() {
			if (isStarted) {
				return;
			}
			isStarted = true;
			frameRequest = requestAnimationFrame((timestamp) => {
				draw(1);
				lastFrameTime = timestamp;
				lastFpsUpdate = timestamp;
				framesSinceLastFpsUpdate = 0;
				frameRequest = requestAnimationFrame(runFrame);
			});
		},
		stop() {
			isStarted = false;
			cancelAnimationFrame(frameRequest);
		},
	};
})();

// ---------------------------------------------------------------------------
// Colors and teams
// ---------------------------------------------------------------------------

const playerColors = [
	0x3d5dff, 0x924bff, 0xf659ff, 0xff5fae, 0xfd3535, 0xff8a2a, 0x93fe00,
	0x18e21f, 0x008037, 0x00ffbc, 0x55d5ff,
];

const defaultTeamColors = [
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

const defuseColors = [WALL_COLOR, 0x3d5dff, 0xfd3535];
let teamColors = defaultTeamColors.slice();
let teamCount = 0;

const colorNames = [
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

const defuseColorNames = ['', 'Blue', 'Red'];
let teamColorNames = colorNames.slice();
let hasCustomTeamNames = false;

function getPlayerColor(ownerId) {
	if (assignedColors[ownerId]) {
		return assignedColors[ownerId];
	}
	if (playerTeams[ownerId]) {
		assignedColors[ownerId] = teamColors[playerTeams[ownerId] - 1];
		return assignedColors[ownerId];
	}
	if (ownerId == localPlayerId && selectedColor >= 0) {
		assignedColors[ownerId] = playerColors[selectedColor];
		return assignedColors[ownerId];
	}
	let color;
	do {
		color = randomItem(playerColors);
	} while (ownerId != localPlayerId && assignedColors[localPlayerId] == color);
	assignedColors[ownerId] = color;
	return color;
}

function getTeamColor(team) {
	return teamColors[team - 1];
}

function isTeamMode() {
	return gameMode == GameMode.TEAM || gameMode == GameMode.DEFUSE;
}

// In team modes, everything belongs to a team, otherwise to a player.
function getOwnerColor(owner) {
	return isTeamMode() ? getTeamColor(owner) : getPlayerColor(owner);
}

// With color blind mode on, enemies have their own textures.
function isMarkedAsEnemy(owner) {
	if (!isColorBlindMode) {
		return false;
	}
	return isTeamMode()
		? owner != localTeam
		: gameMode == GameMode.FFA && owner != localPlayerId;
}

// The color of texts about the local player
function getHighlightColor() {
	return isDarkTheme
		? 0xffffff
		: shadeColor(getPlayerColor(localPlayerId), -0.7);
}

function formatPlayerName(playerId) {
	const color = toCssColor(getPlayerColor(playerId));
	const name = escapeText(playerNames[playerId]);
	const team = isColorBlindMode
		? ` (${teamColorNames[playerTeams[playerId] - 1]})`
		: '';
	return `<span style="font-weight:700;color:${color}">${name}${team}</span>`;
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function setQuality(value) {
	quality = value;
	for (const [name, level] of [
		['high', 1],
		['medium', 0.8],
		['low', 0.6],
	]) {
		document
			.getElementById(`button-quality-${name}`)
			.classList.toggle('unselected', value != level);
	}
	try {
		localStorage.setItem('quality', value);
	} catch {}
	if (renderer) {
		renderer.resolution = quality * pixelRatio;
		if (renderer.rootRenderTarget) {
			renderer.rootRenderTarget.resolution = quality * pixelRatio;
		}
		resizeView();
	}
}

function changeControls() {
	const isChecked = (id) => document.getElementById(id).checked;
	const getNumber = (id) => parseInt(document.getElementById(id).value);
	isColorBlindMode = isChecked('controls-colorblind');
	moveWithMouseEnabled = isChecked('controls-mwm');
	isMovingWithMouse = moveWithMouseEnabled;
	const min = getNumber('controls-nfs-min');
	const max = getNumber('controls-nfs-max');
	if (
		!isNaN(min) &&
		!isNaN(max) &&
		(min !== frameShiftMin || max !== frameShiftMax)
	) {
		showFrameShift = true;
		frameShiftMin = min;
		frameShiftMax = max;
	}
	saveSettings({
		networkFrameShiftMin: frameShiftMin,
		networkFrameShiftMax: frameShiftMax,
		moveWithMouse: moveWithMouseEnabled ? 1 : 0,
		colorBlindMode: isColorBlindMode ? 1 : 0,
	});
	if (gameState == GameState.PLAYING) {
		for (const dot of Object.values(dots)) {
			dot.texture = textures[getDotTextureName(dot.owner)];
		}
	}
}

function changeTheme() {
	isDarkTheme = document.getElementById('theme-radio2').checked;
	renderer.backgroundColor = getBackgroundColor();
	saveSettings({ darkTheme: isDarkTheme ? 1 : 0 });
	resizeView();
	if (gameState == GameState.PLAYING) {
		for (const { usernameText } of Object.values(helicopters)) {
			// As in the live client, without drawing the text again
			usernameText._style.fill = isDarkTheme ? 0xffffff : 0x000000;
		}
	}
	applyTheme();
}

function getBackgroundColor() {
	return isDarkTheme ? 0x000000 : 0xf2f7ff;
}

function applyTheme() {
	for (const id of [
		'respawn',
		'respawn-gm2',
		'chat-input',
		'chat-history',
		'chat-history-full',
		'fps',
		'choose-superpower',
		'upgrade-block',
		'countdown',
	]) {
		document.getElementById(id).style.color = isDarkTheme ? 'white' : '';
	}
	for (const [selector, color] of [
		['#respawn, #respawn-gm2', 'rgba(255, 255, 255, 0.2)'],
		['.bars-bg', 'rgba(84, 84, 84, 0.7)'],
		['.score-bar, .xp-bar', 'rgba(255, 255, 255, 0.5)'],
	]) {
		for (const element of document.querySelectorAll(selector)) {
			element.style.backgroundColor = isDarkTheme ? color : '';
		}
	}
	document.body.classList.toggle('dark-theme', isDarkTheme);
}

function changeChatSettings() {
	isChatDisabled = document.getElementById('settings-disablechat').checked;
	isInfoLogDisabled = document.getElementById(
		'settings-disableinfolog',
	).checked;
	for (const input of document.getElementsByName('settings-chat-size')) {
		if (input.checked) {
			chatSize = input.value;
		}
	}
	document.getElementById('chat-history').className = `size${chatSize}`;
	saveSettings({
		chatDisabled: isChatDisabled ? 1 : 0,
		infologDisabled: isInfoLogDisabled ? 1 : 0,
		chatSize,
	});
}

function resetSettings() {
	setQuality(1);

	setChecked('controls-colorblind', false);
	setChecked('controls-mwm', false);
	document.getElementById('controls-nfs-min').value = 0;
	document.getElementById('controls-nfs-max').value = 2;
	changeControls();

	setChecked('theme-radio1', true);
	setChecked('theme-radio2', false);
	changeTheme();

	setChecked('settings-disablechat', false);
	setChecked('settings-disableinfolog', false);
	setChecked('settings-chat-size2', true);
	changeChatSettings();

	customKeyboardCommands = JSON.parse(JSON.stringify(defaultKeyboardCommands));
	saveBindings();
	showBindings();
}

function saveSettings(settings) {
	try {
		for (const [key, value] of Object.entries(settings)) {
			localStorage.setItem(key, value);
		}
	} catch (error) {
		console.log(error);
	}
}

function restoreSettings() {
	// Calls back with a setting that was saved, if there is one.
	const restore = (key, apply) => {
		const value = localStorage.getItem(key);
		if (value) {
			apply(value);
		}
	};
	const restoreNumber = (key, apply) => {
		const value = parseInt(localStorage.getItem(key));
		if (!isNaN(value)) {
			apply(value);
		}
	};
	if (localStorage.getItem('keyBindings')) {
		customKeyboardCommands = JSON.parse(localStorage.getItem('keyBindings'));
	} else if (localStorage.getItem('trackPadFriendlyMode')) {
		if (localStorage.getItem('trackPadFriendlyMode') == '1') {
			Object.assign(customKeyboardCommands, trackPadCommands);
		}
		localStorage.removeItem('trackPadFriendlyMode');
		saveBindings();
	}
	restore('moveWithMouse', (value) => {
		moveWithMouseEnabled = value == '1';
		isMovingWithMouse = moveWithMouseEnabled;
		setChecked('controls-mwm', moveWithMouseEnabled);
	});
	restore('colorBlindMode', (value) => {
		isColorBlindMode = value == '1';
		setChecked('controls-colorblind', isColorBlindMode);
	});
	restoreNumber('networkFrameShiftMin', (value) => {
		frameShiftMin = value;
		document.getElementById('controls-nfs-min').value = value;
	});
	restoreNumber('networkFrameShiftMax', (value) => {
		frameShiftMax = value;
		document.getElementById('controls-nfs-max').value = value;
	});
	restore('darkTheme', (value) => {
		isDarkTheme = value == '1';
		setChecked('theme-radio1', !isDarkTheme);
		setChecked('theme-radio2', isDarkTheme);
		applyTheme();
	});
	restore('chatDisabled', (value) => {
		isChatDisabled = value == '1';
		setChecked('settings-disablechat', isChatDisabled);
	});
	restore('infologDisabled', (value) => {
		isInfoLogDisabled = value == '1';
		setChecked('settings-disableinfolog', isInfoLogDisabled);
	});
	restore('chatSize', (value) => {
		chatSize = parseInt(value);
		for (const input of document.getElementsByName('settings-chat-size')) {
			input.checked = input.value == chatSize;
		}
		document.getElementById('chat-history').className = `size${chatSize}`;
	});
	restoreGameMode();
	showBindings();
}

function restoreGameMode() {
	if (localStorage.getItem('gameMode')) {
		gameMode = parseInt(localStorage.getItem('gameMode'));
		if (gameMode == 3) {
			gameMode = GameMode.FFA; // Experimental FFA no longer exists
		}
		highlightGameMode();
	} else if (localStorage.getItem('initialGameMode')) {
		initialGameMode = parseInt(localStorage.getItem('initialGameMode'));
	} else {
		localStorage.setItem('initialGameMode', initialGameMode);
		localStorage.setItem('gameMode', initialGameMode);
		gameMode = initialGameMode;
		highlightGameMode();
	}
}

// ---------------------------------------------------------------------------
// Key bindings
// ---------------------------------------------------------------------------

const keyboardCommands = {
	MUP: 'Move up',
	MDOWN: 'Move down',
	MLEFT: 'Move left',
	MRIGHT: 'Move right',
	SHOOT: 'Shoot',
	BUILD: 'Build',
	SUPERPOWER: 'Superpower',
	TLEFT: 'Turn left',
	TRIGHT: 'Turn right',
	TEAMMATES: 'Show teammates',
	MOVEWMOUSE: 'Move with mouse',
};

const defaultKeyboardCommands = {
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

// For those who chose these keys with an older version of the game
const trackPadCommands = {
	MUP: [{ code: 'KeyW', keyCode: 87 }],
	MDOWN: [{ code: 'KeyS', keyCode: 83 }],
	MLEFT: [{ code: 'KeyA', keyCode: 65 }],
	MRIGHT: [{ code: 'KeyD', keyCode: 68 }],
	SHOOT: [{ button: 0 }, { code: 'ArrowUp', keyCode: 38 }],
	TLEFT: [{ code: 'ArrowLeft', keyCode: 37 }],
	TRIGHT: [{ code: 'ArrowRight', keyCode: 39 }],
};

let customKeyboardCommands = JSON.parse(
	JSON.stringify(defaultKeyboardCommands),
);

const keyNames = {
	3: 'Break',
	8: 'Backspace',
	9: 'Tab',
	12: 'Clear',
	13: 'Enter',
	16: 'Shift',
	17: 'Ctrl',
	18: 'Alt',
	19: 'Pause',
	20: 'Caps Lock',
	21: 'Hangul',
	22: 'Hanja',
	27: 'Escape',
	28: 'Conversion',
	29: 'Non-conversion',
	32: 'Space',
	33: 'PgUp',
	34: 'PgDown',
	35: 'End',
	36: 'Home',
	37: 'ArrowLeft',
	38: 'ArrowUp',
	39: 'ArrowRight',
	40: 'ArrowDown',
	41: 'Select',
	42: 'Print',
	43: 'Execute',
	44: 'PrtnScreen',
	45: 'Insert',
	46: 'Delete',
	47: 'Help',
	48: 'Digit0',
	49: 'Digit1',
	50: 'Digit2',
	51: 'Digit3',
	52: 'Digit4',
	53: 'Digit5',
	54: 'Digit6',
	55: 'Digit7',
	56: 'Digit8',
	57: 'Digit9',
	58: ':',
	59: '=',
	60: '<',
	61: '=',
	63: '\u00df',
	64: '@',
	65: 'a',
	66: 'b',
	67: 'c',
	68: 'd',
	69: 'e',
	70: 'f',
	71: 'g',
	72: 'h',
	73: 'i',
	74: 'j',
	75: 'k',
	76: 'l',
	77: 'm',
	78: 'n',
	79: 'o',
	80: 'p',
	81: 'q',
	82: 'r',
	83: 's',
	84: 't',
	85: 'u',
	86: 'v',
	87: 'w',
	88: 'x',
	89: 'y',
	90: 'z',
	91: 'MetaLeft',
	92: 'MetaRight',
	93: 'ContextMenu',
	95: 'Sleep',
	96: 'Numpad0',
	97: 'Numpad1',
	98: 'Numpad2',
	99: 'Numpad3',
	100: 'Numpad4',
	101: 'Numpad5',
	102: 'Numpad6',
	103: 'Numpad7',
	104: 'Numpad8',
	105: 'Numpad9',
	106: 'NumpadMultiply',
	107: 'NumpadAdd',
	108: 'Underscore',
	109: 'NumpadSubtract',
	111: 'NumpadDivide',
	112: 'F1',
	113: 'F2',
	114: 'F3',
	115: 'F4',
	116: 'F5',
	117: 'F6',
	118: 'F7',
	119: 'F8',
	120: 'F9',
	121: 'F10',
	122: 'F11',
	123: 'F12',
	144: 'NumLock',
	145: 'ScrollLock',
	160: '^',
	161: '!',
	162: '\u061b',
	163: '#',
	164: '$',
	165: '\u00f9',
	166: 'Page Backward',
	167: 'Page Forward',
	168: 'Refresh',
	173: 'Mute',
	174: 'Volume-',
	175: 'Volume+',
	176: 'Next',
	177: 'Previous',
	178: 'Stop',
	179: 'Play/pause',
	180: 'E-mail',
	181: 'Mute',
	182: 'Volume-',
	183: 'Volume+',
	186: 'BracketRight',
	187: 'Equal',
	188: 'Comma',
	189: 'Minus',
	190: 'Period',
	191: 'Slash',
	192: 'BackQuote',
	193: '?',
	194: 'Numpad.',
	219: 'BracketLeft',
	220: 'Backslash',
	221: 'BracketRight',
	222: 'Quote',
	223: '`',
	224: 'Cmd',
	225: 'AltGr',
	226: 'IntlBackslash',
};

const buttonNames = ['Left Click', 'Middle Click', 'Right Click'];

function getBindingName({ code, keyCode, button }) {
	if (code) {
		return code.replace(/^Key/, '');
	}
	if (keyCode) {
		return keyNames[keyCode] ?? keyCode;
	}
	if (button !== undefined) {
		return buttonNames[button] ?? `Mouse button ${button}`;
	}
	return '&nbsp;';
}

function isAssigned(binding) {
	return binding && Object.keys(binding).length > 0;
}

function showBindings() {
	const container = document.getElementById('settings-bindings');
	container.innerHTML = '';
	for (const [command, name] of Object.entries(keyboardCommands)) {
		const row = document.createElement('div');
		row.className = 'binding';
		row.innerHTML =
			`<div class="name">${name}</div>` +
			'<div class="value"><div></div></div>'.repeat(2);
		container.appendChild(row);
		row.querySelectorAll('.value > div').forEach((element, slot) => {
			const binding = customKeyboardCommands[command][slot];
			element.innerHTML = getBindingName(binding ?? {});
			element.addEventListener('click', () => {
				promptKeyboardCommand(element, command, slot);
			});
		});
	}
}

// The one that waits for a key
let bindingElement;
let bindingCommand;
let bindingSlot;
let lastBindingSetAt = 0;

function promptKeyboardCommand(element, command, slot) {
	if (Date.now() - lastBindingSetAt < 500) {
		return; // This click was just chosen for it.
	}
	element.innerHTML = 'Press a key / click';
	element.className = 'waiting';
	window.addEventListener('keydown', onBindingKeyDown, true);
	window.addEventListener('mousedown', onBindingMouseDown, true);
	bindingElement = element;
	bindingCommand = command;
	bindingSlot = slot;
	customKeyboardCommands[command][slot] = {};
}

function onBindingKeyDown(event) {
	const { code, keyCode } = event;
	if (['KeyB', 'KeyI', 'KeyL', 'Enter'].includes(code)) {
		showAlertPopup('This key is reserved');
		setBinding(null);
	} else {
		setBinding(keyCode == ESCAPE_KEY_CODE ? null : { code, keyCode });
	}
	event.preventDefault();
	event.stopPropagation();
}

function onBindingMouseDown(event) {
	setBinding({ button: event.button });
	event.preventDefault();
	event.stopPropagation();
}

// null leaves it without a key.
function setBinding(binding) {
	window.removeEventListener('keydown', onBindingKeyDown, true);
	window.removeEventListener('mousedown', onBindingMouseDown, true);
	bindingElement.className = '';
	lastBindingSetAt = Date.now();
	if (binding) {
		customKeyboardCommands[bindingCommand][bindingSlot] = binding;
	}
	bindingElement.innerHTML = getBindingName(binding ?? {});
	saveBindings();
}

function saveBindings() {
	localStorage.setItem('keyBindings', JSON.stringify(customKeyboardCommands));
	if (gameState == GameState.PLAYING) {
		updateCommandMaps();
	}
}

// The commands of the keys and mouse buttons
let commandsByCode = {};

let commandsByButton = {};

function updateCommandMaps() {
	commandsByCode = {};
	commandsByButton = {};
	for (const [command, bindings] of Object.entries(customKeyboardCommands)) {
		for (const binding of bindings) {
			if (binding?.code !== undefined) {
				commandsByCode[binding.code] = command;
			}
			if (binding?.button !== undefined) {
				commandsByButton[binding.button] = command;
			}
		}
	}
}

// ---------------------------------------------------------------------------
// Popups and short messages
// ---------------------------------------------------------------------------

function showAlertPopup(html, className, onClose) {
	const popup = document.createElement('div');
	popup.className = `alert-popup${className ? ` ${className}` : ''}`;
	const backdrop = document.createElement('div');
	backdrop.className = 'popup-outer';
	popup.appendChild(backdrop);
	const wrapper = document.createElement('div');
	wrapper.className = 'wrapper';
	popup.appendChild(wrapper);
	const content = document.createElement('div');
	content.innerHTML = html;
	wrapper.appendChild(content);
	const closeButton = document.createElement('div');
	closeButton.className = 'close-button';
	closeButton.textContent = 'OK';
	wrapper.appendChild(closeButton);
	document.body.appendChild(popup);

	const fade = (opacity, complete) => {
		anime({
			targets: popup,
			duration: 100,
			easing: 'easeInQuad',
			opacity,
			complete,
		});
	};
	const close = () => {
		fade([1, 0], () => {
			document.body.removeChild(popup);
			if (typeof onClose === 'function') {
				onClose();
			}
		});
	};
	fade([0, 1]);
	backdrop.addEventListener('click', close);
	closeButton.addEventListener('click', close);
}

// Escape closes the popup on top. While a key is being assigned, it never gets here.
function closePopup(event) {
	if (event.key !== 'Escape') {
		return;
	}
	// One that was just closed still fades out for a moment.
	const dialogs = document.querySelectorAll(
		'.alert-popup:not([data-closed]), .confirm-popup:not([data-closed])',
	);
	const isOpen = (id) => {
		const popup = document.getElementById(id);
		return (
			popup &&
			popup.offsetHeight > 0 &&
			getComputedStyle(popup).display !== 'none'
		);
	};
	if (dialogs.length > 0) {
		const top = dialogs[dialogs.length - 1];
		top.dataset.closed = '';
		top.querySelector('.close-button, .no-button').click();
	} else if (document.getElementById('skin-popup').style.display === 'block') {
		defly.closeSkinSelector();
	} else if (document.getElementById('badge-popup').style.display === 'block') {
		defly.closeBadgeSelector();
	} else if (isOpen('event-popup')) {
		hideElement('event-popup');
	} else if (isOpen('settings-popup')) {
		hideElement('settings-popup');
	} else if (document.querySelector('#upgrade-block.ask-redo')) {
		answerRedoUpgrades(false);
	} else {
		return;
	}
	event.preventDefault();
}

// A message on the screen that fades away after some time.
class Banner {
	constructor(id) {
		this.id = id;
	}

	get element() {
		return document.getElementById(this.id);
	}

	show(html, duration) {
		let element = this.element;
		if (!element) {
			element = document.createElement('div');
			element.className = this.id;
			element.id = this.id;
			document.body.appendChild(element);
		}
		element.innerHTML = html;
		element.style.opacity = 1;
		this.stopTimers();
		this.timeout = setTimeout(() => {
			const startedAt = Date.now();
			this.fadeInterval = setInterval(() => {
				const elapsed = Date.now() - startedAt;
				if (elapsed > 500) {
					this.hide();
				} else {
					element.style.opacity = 1 - elapsed / 500;
				}
			}, 20);
		}, duration);
	}

	hide() {
		this.stopTimers();
		this.element?.remove();
	}

	stopTimers() {
		clearTimeout(this.timeout);
		clearInterval(this.fadeInterval);
	}
}

const alertBanner = new Banner('user-info');
const buildErrorBanner = new Banner('user-error');

const buildErrors = [
	"Can't cross enemy lines",
	"Can't build: too close from existing dot",
	"Can't build line so long",
	"Can't build line on existing dot",
	"Can't build dot on existing line",
];

let lineTooLongCount = 0;

function showAlert(html, duration, shouldReplace = false) {
	if (shouldReplace) {
		alertBanner.hide();
	}
	alertBanner.show(html, duration);
	if (isDarkTheme) {
		alertBanner.element.style.color = 'white';
	}
}

function handleBuildError(view) {
	const errorCode = view.getUint8(1);
	if (errorCode == 3) {
		return;
	}
	if (errorCode == 2 && ++lineTooLongCount > 10) {
		return; // They know by now.
	}
	buildErrorBanner.show(buildErrors[errorCode - 1], 1000);
}

const toasts = [];

function createMessageHtml({ html, className }) {
	return `<div${className ? ` class="${className}"` : ''}>${html}</div>`;
}

// Removes the messages that are too old.
function renderRecentMessages(containerId, messages, lifetime) {
	const now = Date.now();
	while (messages.length > 0 && now - messages[0].time >= lifetime) {
		messages.shift();
	}
	document.getElementById(containerId).innerHTML = messages
		.map(createMessageHtml)
		.join('');
}

function renderToasts() {
	renderRecentMessages('toasts', toasts, 9900);
}

function showToast(html, className) {
	toasts.push({ time: Date.now(), html, className });
	renderToasts();
	setTimeout(renderToasts, 10000);
}

function showFadeScreen(onComplete) {
	let fadeScreen = document.getElementById('fade-screen');
	if (!fadeScreen) {
		fadeScreen = document.createElement('div');
		fadeScreen.id = 'fade-screen';
		document.body.appendChild(fadeScreen);
	}
	anime({
		targets: fadeScreen,
		opacity: [0, 1],
		easing: 'linear',
		duration: 500,
		complete: onComplete,
	});
}

function hideFadeScreen(onComplete) {
	const fadeScreen = document.getElementById('fade-screen');
	if (fadeScreen) {
		anime({
			targets: fadeScreen,
			opacity: [1, 0],
			easing: 'linear',
			duration: 500,
			complete: () => {
				document.body.removeChild(fadeScreen);
				onComplete?.();
			},
		});
	}
}

function showAnnouncement(text) {
	const label = new PIXI.Text(text, {
		fontFamily: 'Arial',
		fontWeight: 'bold',
		fontSize: Math.round(Math.min(window.innerHeight, window.innerWidth) / 30),
		fill: getHighlightColor() || 0x00dd00,
		align: 'center',
	});
	label.anchor.set(0.5);
	label.position.set(window.innerWidth / 2, window.innerHeight * 0.1);
	announcementLayer.addChild(label);
	anime({
		targets: label,
		easing: 'linear',
		alpha: [1, 0],
		y: window.innerHeight * 0.02,
		duration: 2000,
		complete: () => {
			announcementLayer.removeChild(label);
		},
	});
	anime({
		targets: label.scale,
		x: [0.5, 1],
		y: [0.5, 1],
		easing: 'easeOutBack',
		duration: 500,
	});
}

function showFloatingText(x, y, text) {
	const label = new PIXI.Text(text, {
		fontFamily: 'Arial',
		fontSize: 26,
		fontWeight: 700,
		fill: getHighlightColor(),
		align: 'center',
	});
	label.position.set(x, y);
	label.anchor.set(0.5);
	label.scale.set(0.03);
	dotLayer.addChild(label);
	anime({
		targets: label,
		y: y - 5,
		alpha: { value: 0, easing: 'easeInQuad' },
		easing: 'linear',
		duration: 1000,
		complete: () => {
			dotLayer.removeChild(label);
		},
	});
}

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------

const recentChatMessages = [];
const chatHistory = [];

function renderRecentChat() {
	renderRecentMessages('chat-history', recentChatMessages, 20000);
}

function renderChatHistory(keepScrolledDown) {
	const container = document.getElementById('chat-history-full');
	const isAtBottom =
		container.scrollHeight - container.scrollTop - container.offsetHeight <= 1;
	container.innerHTML = chatHistory.map(createMessageHtml).join('');
	if (keepScrolledDown && isAtBottom) {
		container.scrollTop = container.scrollHeight;
	}
}

function addChatMessage(html, className) {
	recentChatMessages.push({ time: Date.now(), html, className });
	if (recentChatMessages.length > 10) {
		recentChatMessages.shift();
	}
	renderRecentChat();
	setTimeout(renderRecentChat, 20000);
	chatHistory.push({ html, className });
	if (chatHistory.length > 100) {
		chatHistory.shift();
	}
	if (document.getElementById('chat-block').classList.contains('typing')) {
		renderChatHistory(true);
	}
}

function addInfoMessage(text) {
	addChatMessage(text, isDarkTheme ? 'info-dark' : 'info');
}

function handleChatMessage(view) {
	const senderId = view.getInt32(1);
	let text = readString(view, 5);
	if (senderId == ChatSender.ALERT) {
		showAlert(text, 5000);
		return;
	}
	if (senderId == ChatSender.SYSTEM) {
		addChatMessage(text, 'system');
		return;
	}
	if (senderId == ChatSender.INFO) {
		if (gameMode == GameMode.DUEL && text.startsWith('1v1RESULT/')) {
			showDuelResult(text);
			return;
		}
		text = sanitizeText(text);
		if (!isInfoLogDisabled) {
			addInfoMessage(text);
			return;
		}
	} else {
		text = escapeText(senderId == localPlayerId ? text : sanitizeText(text));
	}
	if (text.length > 0 && !isChatDisabled) {
		const name = escapeText(playerNames[senderId]);
		addChatMessage(`<span class="name">${name}: </span><span>${text}</span>`);
	}
}

function handleInfoMessage(view) {
	if (isInfoLogDisabled) {
		return;
	}
	let text = escapeText(sanitizeText(readString(view, 1)));
	if (isAdminSpectator) {
		const joinMessage = text.match(/^(.* joined the game in team )#([1-9])$/);
		if (joinMessage) {
			text = joinMessage[1] + teamColorNames[parseInt(joinMessage[2]) - 1];
		}
	}
	addInfoMessage(text);
}

function sendChatMessage(text) {
	text = text.substring(0, 255);
	const packet = createPacket(ClientMessage.CHAT, 2 + text.length * 2);
	writeString(packet, 1, text);
	socket.send(packet.buffer);
}

function showChatInput() {
	if (
		isChatDisabled ||
		(!isTeamMode() && gameMode != GameMode.DUEL && !isAdminSpectator)
	) {
		return;
	}
	renderChatHistory();
	document.getElementById('chat-block').classList.add('typing');
	const chatHistoryElement = document.getElementById('chat-history-full');
	chatHistoryElement.scrollTop = chatHistoryElement.scrollHeight;
	document.getElementById('chat-input').focus();
	moveKeys.fill(false);
	updateMoveDirection();
}

function toggleChatInput() {
	const chatBlock = document.getElementById('chat-block');
	if (chatBlock.classList.contains('typing')) {
		document.getElementById('chat-input').blur();
		chatBlock.classList.remove('typing');
	} else {
		showChatInput();
	}
}

// ---------------------------------------------------------------------------
// Home page
// ---------------------------------------------------------------------------

function highlightGameMode() {
	for (let mode = 0; mode <= 4; mode++) {
		document
			.getElementById(`gamemode-${mode}`)
			?.classList.toggle('selected', gameMode == mode);
	}
}

function selectMode(mode) {
	if (
		isTourney ||
		document.getElementById('play-button').style.display === 'none'
	) {
		return;
	}
	gameMode = mode;
	highlightGameMode();
	loadServerList();
	if (sharedServer) {
		history.replaceState(
			'',
			document.title,
			window.location.pathname + window.location.search,
		);
		readSharedLink();
	}
}

function clickPlay() {
	if (!isTourneyOrganizer) {
		startPlaying();
		try {
			localStorage.setItem('gameMode', gameMode);
		} catch (error) {
			console.error(error);
		}
	} else if (regions?.TR) {
		joinTourney();
	} else {
		showAlertPopup('No tournament is open right now.');
	}
}

function startPlaying() {
	if (hasRequestedPlay) {
		return;
	}
	if (isMobile && !isMobileSafari) {
		enterFullscreen();
		try {
			screen.orientation.lock('landscape');
		} catch {}
	}
	joinGame();
}

function enterFullscreen() {
	try {
		if (document.body.requestFullscreen) {
			document.body.requestFullscreen();
		} else if (document.body.webkitRequestFullscreen) {
			document.body.webkitRequestFullscreen(Element.ALLOW_KEYBOARD_INPUT);
		}
	} catch (error) {
		console.error(error);
	}
}

function joinTourney() {
	if (isTourneyOrganizer) {
		const code = window.prompt('Organizer code', '');
		if (!code) {
			return;
		}
		tourneyOrganizerCode = code.trim().toUpperCase();
	}
	hasRequestedPlay = true;
	isTourney = true;
	hasRequestedTourney = true;
	gameMode = tourneyEvent?.mode || GameMode.FFA;
	for (const mode of Object.values(GameMode)) {
		hideElement(`gamemode-${mode}`);
	}
	hideElement('play-button');
	showElement('play-spinner');
	loadServerList();
}

function openHomepagePopup(id) {
	showElement(id);
	document.getElementById('homepage').classList.add('blurred');
}

function closeHomepagePopup(id) {
	hideElement(id);
	document.getElementById('homepage').classList.remove('blurred');
}

function backToHomepage() {
	MainLoop.stop();
	if (socket && socket.readyState == WebSocket.OPEN) {
		isLeavingServer = true;
		socket.close();
	}
	hideElement('fps');
	renderer.view.style.display = 'none';
	gameState = GameState.HOME;

	history.replaceState(
		'',
		document.title,
		window.location.pathname + window.location.search,
	);
	window.location.reload();
}

// "1d 6h 0m 5s": no units in front that are zero
function formatCountdown(milliseconds) {
	const days = Math.floor(milliseconds / DAY);
	const hours = Math.floor((milliseconds % DAY) / HOUR);
	const minutes = Math.floor((milliseconds % HOUR) / MINUTE);
	const seconds = Math.floor((milliseconds % MINUTE) / SECOND);
	let text = '';
	if (days > 0) {
		text += `${days}d `;
	}
	if (days > 0 || hours > 0) {
		text += `${hours}h `;
	}
	if (days > 0 || hours > 0 || minutes > 0) {
		text += `${minutes}m `;
	}
	return `${text}${seconds}s`;
}

function startTourneyCountdown(startsAt, duration) {
	const countdown = document.getElementById('tourney-countdown');
	const updateCountdown = () => {
		const remaining = startsAt - Date.now();
		if (remaining >= 0) {
			countdown.innerHTML = `<button class="button back disabled" onclick="defly.joinTourney()">Tourney starts in ${formatCountdown(remaining)}</button>`;
		} else if (remaining >= -duration) {
			clearInterval(tourneyCountdownInterval);
			countdown.innerHTML =
				'<button class="accent button animated pulse" onclick="defly.joinTourney()">Join the tournament</button>';
		} else {
			hideElement('tourney-countdown');
		}
	};
	tourneyCountdownInterval = setInterval(updateCountdown, SECOND);
	updateCountdown();
}

// The box about the next or last tournament on the home page
function showTourneyEvent(event) {
	tourneyEvent = event;
	event.date ||= new Date(parseInt(event.ts)).toLocaleString([], {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: '2-digit',
	});
	const startsAt = new Date(
		event.ts ? parseInt(event.ts) : event.date,
	).getTime();
	const untilStart = startsAt - Date.now();
	const duration = (event.duration || 1) * HOUR;
	const placeholder = document.getElementById('event-placeholder');
	if (!placeholder) {
		return;
	}

	if (event.results || untilStart >= -DAY - duration) {
		const title = escapeText(event.title);
		const eventElement = document.createElement('div');
		eventElement.className = 'event';
		eventElement.innerHTML =
			`<span class="name">${title}</span>` +
			`<span class="date">${event.results ? 'Finished' : event.date}</span>` +
			(event.results
				? `<a href="${escapeText(event.results)}" target="_blank">Player stats</a>`
				: "<a onclick=\"document.getElementById('event-popup').style.display='block';\">Details</a>");
		placeholder.parentNode.replaceChild(eventElement, placeholder);
		document.getElementById('event-title').innerHTML =
			`${title}<span class="date">${event.date}</span>`;
		document.getElementById('event-content').innerHTML = escapeText(
			event.details,
		);
	}
	if (event.results) {
		if (event.code && isTourneyOrganizer) {
			document.getElementById('tourney-countdown').innerHTML =
				'<button class="accent button" onclick="defly.joinTourney()">Look around</button>';
		}
	} else if (untilStart >= -duration) {
		startTourneyCountdown(startsAt, duration);
	}
}

// The badges to choose from on the home page
function loadBadges() {
	const badgeSelect = document.getElementById('badge-select');
	const currentBadge = parseInt(localStorage.getItem('badge')) || 0;

	const addOption = (element, badge) => {
		if (badge === currentBadge) {
			element.classList.add('selected');
		}
		element.addEventListener('click', () => {
			localStorage.setItem('badge', badge);
			for (const selected of document.querySelectorAll(
				'#badge-select .selected',
			)) {
				selected.classList.remove('selected');
			}
			element.classList.add('selected');
			refreshHomepagePreview();
		});
		badgeSelect.appendChild(element);
	};

	const empty = document.createElement('span');
	empty.classList.add('empty');
	empty.textContent = 'NONE';
	addOption(empty, 0);
	for (let badge = 1; badge <= BADGE_COUNT; badge++) {
		const image = document.createElement('img');
		image.src = `img/badges/${badge}.png`;
		addOption(image, badge);
	}
}

function refreshHomepagePreview() {
	playerSkins[-1] = selectedSkin;
	const currentPreview = skinPreviews[0];
	const updatedPreview = htmlSkinPreview(-1, 150, true);
	if (currentPreview.parentNode !== null) {
		currentPreview.parentNode.replaceChild(updatedPreview, currentPreview);
		skinPreviews[0] = updatedPreview;
	}
}

// The name of the player and their badge, below the skin on the home page.
function createNameField() {
	const input = document.createElement('input');
	input.maxLength = 12;
	input.placeholder = 'Player';
	input.title = 'Click to change your name';
	input.spellcheck = false;
	input.id = 'username';
	input.value = localStorage.getItem('username') || 'Player';
	input.addEventListener('change', (event) => {
		localStorage.setItem('username', event.target.value);
	});

	const badgeButton = document.createElement('div');
	badgeButton.className = 'skin-badge';
	badgeButton.title = 'Choose a badge';
	badgeButton.addEventListener('click', () => {
		defly.chooseBadge();
	});
	const badge = parseInt(localStorage.getItem('badge'));
	if (badge) {
		const image = document.createElement('img');
		image.draggable = false;
		badgeButton.appendChild(image);
		if (badge > 0) {
			whenBadgeLoaded(badge, (texture) => {
				const canvas = document.createElement('canvas');
				canvas.width = texture.width;
				canvas.height = texture.height;
				drawTexture(
					canvas.getContext('2d'),
					texture,
					canvas.width,
					canvas.height,
				);
				image.src = canvas.toDataURL('image/png');
			});
		}
	} else {
		const dot = document.createElement('div');
		dot.className = 'no-badge';
		badgeButton.appendChild(dot);
	}

	const wrapper = document.createElement('div');
	wrapper.className = 'skin-name';
	wrapper.appendChild(input);
	wrapper.appendChild(badgeButton);
	return wrapper;
}

// ---------------------------------------------------------------------------
// Skins
// ---------------------------------------------------------------------------

const defaultSkins = {
	1: {
		base: 'player1',
		notint: 'player1-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 0.6329729782327356,
			},
		],
		size: 1,
	},
	2: {
		base: 'player2',
		notint: 'player2-notint',
		rotors: [
			{
				img: 'rotor2',
				x: -30.96 / 46.24,
				y: -30.96 / 46.24,
				speed: Math.PI * 8,
				size: 19.593 / 65.333,
			},
			{
				img: 'rotor3',
				x: -30.96 / 46.24,
				y: 30.96 / 46.24,
				speed: Math.PI * 8,
				size: 19.593 / 65.333,
			},
			{
				img: 'rotor3',
				x: 30.96 / 46.24,
				y: -30.96 / 46.24,
				speed: Math.PI * 8,
				size: 19.593 / 65.333,
			},
			{
				img: 'rotor2',
				x: 30.96 / 46.24,
				y: 30.96 / 46.24,
				speed: Math.PI * 8,
				size: 19.593 / 65.333,
			},
		],
		size: 65.333 / 102.769,
	},
	3: {
		base: 'player3',
		notint: 'player3-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 0.6329729782327356,
			},
		],
		size: 104.789 / 102.769,
	},
	4: {
		base: 'player4',
		notint: 'player4-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 0.6329729782327356,
			},
		],
		size: 102.621 / 102.769,
	},
	5: {
		base: 'player5',
		notint: 'player5-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 0.6329729782327356,
			},
		],
		size: 97.57 / 102.769,
	},
	6: {
		base: 'player6',
		notint: 'player6-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 0.6329729782327356,
			},
		],
		size: 102.621 / 102.769,
	},
	7: {
		base: 'player7',
		notint: 'player7-notint',
		rotors: [
			{
				img: 'rotor2',
				x: -21.97 / 38.3945,
				y: -21.72 / 38.3945,
				speed: Math.PI * 8,
				size: 19.593 / 76.789,
			},
			{
				img: 'rotor3',
				x: -21.72 / 38.3945,
				y: 21.72 / 38.3945,
				speed: Math.PI * 8,
				size: 19.593 / 76.789,
			},
			{
				img: 'rotor3',
				x: 21.97 / 38.3945,
				y: -21.72 / 38.3945,
				speed: Math.PI * 8,
				size: 19.593 / 76.789,
			},
			{
				img: 'rotor2',
				x: 21.97 / 38.3945,
				y: 21.72 / 38.3945,
				speed: Math.PI * 8,
				size: 19.593 / 76.789,
			},
		],
		size: 76.789 / 102.769,
	},
	8: {
		base: 'player8',
		notint: 'player8-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: (17.22 / 97.641) * 2,
				speed: Math.PI * 4,
				size: 16.545 / 97.641,
			},
			{
				img: 'rotor1',
				x: 0,
				y: (-17.22 / 97.641) * 2,
				speed: Math.PI * 4,
				size: 16.545 / 97.641,
			},
		],
		size: 97.641 / 102.769,
	},
	9: {
		base: 'player9',
		notint: 'player9-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 51.183 / 64.879,
			},
		],
		size: 64.879 / 102.769,
	},
	10: {
		base: 'player10',
		notint: 'player10-notint',
		rotors: [
			{
				img: 'rotor1',
				x: (-22.48 / 72.412) * 2,
				y: 0,
				speed: Math.PI * 4,
				size: 33.953 / 72.412,
			},
			{
				img: 'rotor1',
				x: (22.48 / 72.412) * 2,
				y: 0,
				speed: Math.PI * 4,
				size: 33.953 / 72.412,
			},
		],
		size: 72.412 / 102.769,
	},
	11: {
		base: 'player11',
		notint: 'player11-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 65.05 / 82.769,
			},
		],
		size: 82.769 / 102.769,
	},
	12: {
		base: 'player12',
		notint: 'player12-notint',
		rotors: [
			{
				img: 'rotor2',
				x: -15.95 / 39.848,
				y: -24.85 / 39.848,
				speed: Math.PI * 8,
				size: 15.577 / 79.696,
			},
			{
				img: 'rotor3',
				x: -15.95 / 39.848,
				y: 24.85 / 39.848,
				speed: Math.PI * 8,
				size: 15.577 / 79.696,
			},
			{
				img: 'rotor3',
				x: 15.95 / 39.848,
				y: -24.85 / 39.848,
				speed: Math.PI * 8,
				size: 15.577 / 79.696,
			},
			{
				img: 'rotor2',
				x: 15.95 / 39.848,
				y: 24.85 / 39.848,
				speed: Math.PI * 8,
				size: 15.577 / 79.696,
			},
		],
		size: 79.696 / 102.769,
	},
	13: {
		base: 'player13',
		notint: 'player13-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 65.05 / 88.841,
			},
		],
		size: 88.841 / 102.769,
	},
	14: {
		base: 'player14',
		notint: 'player14-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 34.038 / 88.841,
			},
		],
		size: 88.841 / 102.769,
	},
	15: {
		base: 'player15',
		notint: 'player15-notint',
		rotors: [
			{
				img: 'rotor4',
				x: 0,
				y: 0,
				speed: Math.PI * 2,
				size: 44.206 / 59.912,
			},
		],
		size: 0.6412750926835914,
	},
	16: {
		base: 'player16',
		notint: 'player16-notint',
		rotors: [
			{
				img: 'rotor1',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 0.6329729782327356,
			},
		],
		size: 113.538 / 102.769,
	},
	17: {
		base: 'player17',
		notint: 'player17-notint',
		rotors: [
			{
				img: 'rotor3',
				x: 0,
				y: -22.05 / 37.365,
				speed: Math.PI * 4,
				size: 19.289 / 74.73,
			},
			{
				img: 'rotor3',
				x: 0,
				y: 22.05 / 37.365,
				speed: Math.PI * 4,
				size: 19.289 / 74.73,
			},
			{
				img: 'rotor3',
				x: 21.82 / 37.365,
				y: -22.83 / 37.365,
				speed: Math.PI * 4,
				size: 19.289 / 74.73,
			},
			{
				img: 'rotor3',
				x: 21.82 / 37.365,
				y: 22.83 / 37.365,
				speed: Math.PI * 4,
				size: 19.289 / 74.73,
			},
		],
		size: 74.73 / 102.769,
	},
	18: {
		base: 'player18',
		notint: 'player18-notint',
		rotors: [
			{
				img: 'rotor2',
				x: -25.63 / 38.7155,
				y: 0,
				speed: Math.PI * 4,
				size: 16.111 / 96.214,
			},
			{
				img: 'rotor2',
				x: 11.5 / 38.7155,
				y: 22.28 / 38.7155,
				speed: Math.PI * 4,
				size: 20.019 / 96.214,
			},
			{
				img: 'rotor2',
				x: 11.5 / 38.7155,
				y: -22.28 / 38.7155,
				speed: Math.PI * 4,
				size: 20.019 / 96.214,
			},
		],
		size: 96.214 / 102.769,
	},
	19: {
		base: 'player19',
		notint: 'player19-notint',
		rotors: [
			{
				img: 'rotor1',
				x: -3.4 / 35.1875,
				y: 16.14 / 35.1875,
				speed: Math.PI * 4,
				size: 9.354 / 70.375,
			},
			{
				img: 'rotor1',
				x: -3.4 / 35.1875,
				y: -16.14 / 35.1875,
				speed: Math.PI * 4,
				size: 9.354 / 70.375,
			},
		],
		size: 79.214 / 102.769,
	},
	20: {
		base: 'player20',
		notint: 'player20-notint',
		rotors: [
			{
				img: 'rotor3',
				x: 0,
				y: 23.61 / 35.6755,
				speed: Math.PI * 8,
				size: 42.767 / 71.351,
			},
			{
				img: 'rotor3',
				x: 0,
				y: -23.61 / 35.6755,
				speed: Math.PI * 8,
				size: 42.767 / 71.351,
			},
		],
		size: 71.351 / 102.769,
	},
	21: {
		base: 'player21',
		notint: 'player21-notint',
		rotors: [
			{
				img: 'rotor5',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 68.192 / 100.233,
			},
		],
		size: 113.491 / 102.769,
	},
	22: {
		base: 'player22',
		notint: 'player22-notint',
		rotors: [
			{
				img: 'rotor6',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 1,
			},
		],
		size: 225 / 256,
	},
	23: {
		base: 'player23',
		notint: 'player23-notint',
		rotors: [
			{
				img: 'rotor6',
				x: 0,
				y: 0,
				speed: Math.PI * 4,
				size: 1,
			},
		],
		size: 225 / 256,
	},
	24: {
		base: 'player24',
		notint: 'player24-notint',
		rotors: [
			{
				img: 'rotor7c',
				x: 0,
				y: 0,
				speed: Math.PI * 2,
				size: 1,
				layer: 0,
			},
		],
		size: 0.6412750926835914,
	},
	25: {
		base: 'player25',
		notint: 'player25-notint',
		rotors: [
			{
				img: 'rotor8b',
				x: 0,
				y: 0,
				speed: Math.PI * 2,
				size: 1,
				layer: 1,
			},
		],
		size: 0.6412750926835914,
	},
};

// The default skin from the sprite sheet, which is always there.
let plainHelicopter;

// Makes a skin picture available. It loads when something asks for it the first time.
function addSkinPicture(name, [file, width, height]) {
	const set = (value) =>
		Object.defineProperty(textures, name, {
			value,
			configurable: true,
			enumerable: true,
			writable: true,
		});
	Object.defineProperty(textures, name, {
		configurable: true,
		enumerable: true,
		get() {
			const url = `${import.meta.env.BASE_URL}assets/skins/${file}`;
			// With its size known, sprites have the right shape before the picture arrives.
			const texture = new PIXI.Texture(
				PIXI.BaseTexture.fromImage(url),
				new PIXI.Rectangle(0, 0, width, height),
			);
			PIXI.Texture.addToCache(texture, url);
			set(texture);
			return texture;
		},
		set,
	});
}

// The pictures of the first 25 skins are in the sprite sheets, the others are files.
function addMoreSkins() {
	plainHelicopter = textures[defaultSkins[1].base];
	for (const [name, picture] of Object.entries(addSkins.images)) {
		addSkinPicture(name, picture);
	}
	const addedSkinIds = Object.keys(addSkins.specs)
		.map(Number)
		.filter((skinId) => skinId >= 26);
	for (const skinId of addedSkinIds) {
		defaultSkins[skinId] = addSkins.specs[skinId];
	}
	showSkins(true);
	for (const [playerId, helicopter] of Object.entries(helicopters)) {
		if (addedSkinIds.includes(playerSkins[playerId])) {
			const { sx, sy } = helicopter;
			recreateHelicopter(playerId);
			Object.assign(helicopters[playerId], { sx, sy });
		}
	}
}

// Calls back when all pictures of a skin are there, at once if they already are.
function whenSkinLoaded(skin, done) {
	const names = [skin.base, skin.notint, ...skin.rotors.map((r) => r.img)];
	const missing = new Set(
		names
			.map((name) => textures[name]?.baseTexture)
			.filter((picture) => picture && !picture.hasLoaded),
	);
	if (missing.size === 0) {
		done();
		return true;
	}
	for (const picture of missing) {
		const next = () => {
			if (missing.delete(picture) && missing.size === 0) {
				done();
			}
		};
		picture.once('loaded', next);
		picture.once('error', next);
	}
	return false;
}

// Loads the skins a player may appear with, so that they are there when needed.
function preloadSkin(id) {
	if (gameMode == GameMode.DEFUSE) {
		return; // Everybody looks like their vehicle.
	}
	let ids = [id];
	if (forcedSkins?.length > 0) {
		ids = forcedSkins;
	} else if (isCreeperMode) {
		ids = CREEPER_SKINS;
	}
	for (const skinId of ids) {
		if (defaultSkins[skinId]) {
			whenSkinLoaded(defaultSkins[skinId], () => {});
		}
	}
}

// Calls back with the picture of a badge, at once if it is already there.
function whenBadgeLoaded(badge, done) {
	const key = `badge-${badge}`;
	if (textures[key]) {
		done(textures[key]);
		return;
	}
	const loader = new PIXI.loaders.Loader();
	loader.add(key, `img/badges/${badge}.png`);
	loader.load((_loader, resources) => {
		textures[key] = resources[key].texture;
		done(textures[key]);
	});
}

let scratchCanvas;

function getScratchCanvas(width, height) {
	if (scratchCanvas?.width != width || scratchCanvas?.height != height) {
		scratchCanvas = document.createElement('canvas');
		scratchCanvas.width = width;
		scratchCanvas.height = height;
	}
	return scratchCanvas;
}

function drawTexture(context, texture, width, height) {
	const { x, y, width: sourceWidth, height: sourceHeight } = texture.orig;
	context.drawImage(
		texture.baseTexture.source,
		x,
		y,
		sourceWidth,
		sourceHeight,
		0,
		0,
		width,
		height,
	);
}

// A sprite that is placed by its center.
function createSprite(texture, width, height = width) {
	const sprite = new PIXI.Sprite(texture);
	sprite.width = width;
	sprite.height = height;
	sprite.anchor.set(0.5);
	return sprite;
}

function tintCanvas(context, color) {
	const { width, height } = context.canvas;
	const image = context.getImageData(0, 0, width, height);
	const red = (color >> 16) & 0xff;
	const green = (color >> 8) & 0xff;
	const blue = color & 0xff;
	for (let i = 0; i < image.data.length; i += 4) {
		image.data[i] = (image.data[i] * red) / 255;
		image.data[i + 1] = (image.data[i + 1] * green) / 255;
		image.data[i + 2] = (image.data[i + 2] * blue) / 255;
	}
	context.putImageData(image, 0, 0);
}

const textureDataUrls = {};

function textureToDataUrl(texture, size) {
	const key = `${texture.textureCacheIds[0]}-${size}`;
	if (!textureDataUrls[key]) {
		let width = size;
		let height = size;
		if (texture.width > texture.height) {
			height = (size / texture.width) * texture.height;
		} else if (texture.width < texture.height) {
			width = (size / texture.height) * texture.width;
		}
		const canvas = getScratchCanvas(width, height);
		const context = canvas.getContext('2d');
		context.clearRect(0, 0, width, height);
		drawTexture(context, texture, width, height);
		textureDataUrls[key] = canvas.toDataURL('image/png');
	}
	return textureDataUrls[key];
}

// Pictures in the skin list load when they are scrolled into view.
const previewsToDraw = new WeakMap();

const previewObserver = new IntersectionObserver((entries) => {
	for (const { isIntersecting, target } of entries) {
		if (isIntersecting) {
			previewObserver.unobserve(target);
			previewsToDraw.get(target)();
		}
	}
});

// The pictures in the list show these skins standing still, all others moving.
const skinsShownStanding = [
	57, 62, 63, 70, 81, 82, 83, 84, 85, 86, 87, 88, 90, 95,
];

function createSkinImage(src, left, top, width, height) {
	const image = document.createElement('img');
	image.src = src;
	image.draggable = false;
	image.style.position = 'absolute';
	image.style.left = `${left}px`;
	image.style.top = `${top}px`;
	image.style.width = `${width}px`;
	image.style.height = `${height}px`;
	image.style.cursor = 'pointer';
	image.addEventListener('click', () => {
		defly.chooseSkin();
	});
	return image;
}

function drawSkinPreview(container, skin, skinId, size, color) {
	const isLoaded = (name) => textures[name]?.baseTexture.hasLoaded;
	const canvas = getScratchCanvas(256, 256);
	const context = canvas.getContext('2d', { willReadFrequently: true });
	context.clearRect(0, 0, 256, 256);
	context.globalCompositeOperation = 'source-over';
	if (isLoaded(skin.base)) {
		drawTexture(context, textures[skin.base], 256, 256);
		tintCanvas(context, color);
	}
	if (isLoaded(skin.notint)) {
		drawTexture(context, textures[skin.notint], 256, 256);
	}
	const bodySize = size * 0.9;
	const margin = (size * (1 - 0.9)) / 2;
	// The name may already be there.
	const name = container.firstChild;
	container.insertBefore(
		createSkinImage(
			canvas.toDataURL('image/png'),
			margin,
			margin,
			bodySize,
			bodySize,
		),
		name,
	);

	const hiddenRotors = skinsShownStanding.includes(skinId)
		? RotorVisibility.MOVING
		: RotorVisibility.STANDING;
	for (const rotor of skin.rotors) {
		if (!isLoaded(rotor.img) || parseInt(rotor.visibility) === hiddenRotors) {
			continue;
		}
		const texture = textures[rotor.img];
		let src;
		if (rotor.tinted) {
			context.clearRect(0, 0, 256, 256);
			context.save();
			if (rotor.size < 0) {
				context.translate(256, 0);
				context.scale(-1, 1);
			}
			drawTexture(context, texture, 256, 256);
			context.restore();
			tintCanvas(context, color);
			src = canvas.toDataURL('image/png');
		} else {
			src = textureToDataUrl(texture, 256);
		}
		const width = bodySize * Math.abs(rotor.size);
		const height = (width / texture.orig.width) * texture.orig.height;
		const image = createSkinImage(
			src,
			margin + (rotor.x * 0.9 * size) / 2 - width / 2 + bodySize / 2,
			margin + (rotor.y * 0.9 * size) / 2 - height / 2 + bodySize / 2,
			width,
			height,
		);
		if (rotor.speed > 0) {
			image.style.animation = `spinInverse ${(Math.PI * 2) / rotor.speed}s linear infinite`;
		} else if (rotor.speed < 0) {
			image.style.animation = `spin ${(Math.PI * 2) / -rotor.speed}s linear infinite`;
		}
		const nextImage =
			rotor.layer !== undefined && container.childNodes[rotor.layer];
		container.insertBefore(image, nextImage || name);
	}
}

function htmlSkinPreview(ownerId, size, showName = false) {
	const skinId = parseInt(playerSkins[ownerId]) || 1;
	let skin = defaultSkins[skinId];
	if (!skin && window.location.search === '?skin-editor') {
		skin = defaultSkins[1];
	}
	const container = document.createElement('div');
	container.skinId = skinId;
	container.previewSize = size;
	container.showName = showName;
	container.style.position = 'relative';
	container.style.display = 'inline-block';
	container.style.width = `${size}px`;
	container.style.height = `${size + (showName ? 40 : 0)}px`; // leave space for name
	if (!skin) {
		container.className = 'loading';
		return container;
	}
	const color = getPlayerColor(ownerId);
	const pictures = [skin.base, skin.notint].concat(
		skin.rotors.map((rotor) => rotor.img),
	);
	// Asking for a picture loads it, so look only at those that were asked for.
	const known = pictures.every(
		(name) =>
			Object.getOwnPropertyDescriptor(textures, name)?.get === undefined,
	);
	if (known && whenSkinLoaded(skin, () => {})) {
		drawSkinPreview(container, skin, skinId, size, color);
	} else {
		container.className = 'loading';
		previewsToDraw.set(container, () =>
			whenSkinLoaded(skin, () => {
				container.className = '';
				drawSkinPreview(container, skin, skinId, size, color);
			}),
		);
		previewObserver.observe(container);
	}
	if (showName) {
		container.appendChild(createNameField());
	}
	return container;
}

// ---------------------------------------------------------------------------
// Skin selector
// ---------------------------------------------------------------------------

const skinCategories = skinCategoriesImport.categories;

// In the home page, in the popup, and then those of the list
let skinPreviews = [];
let selectedSkinTab = -1;

function showSkins(isRefresh) {
	const homepageCanvas = document.getElementById('skin-homepage-canvas');
	const popupCanvas = document.getElementById('skin-popup-canvas');
	const skinList = document.getElementById('skin-list');
	if (isRefresh) {
		homepageCanvas.innerHTML = '';
		popupCanvas.innerHTML = '';
		skinList.innerHTML = '';
	}
	assignedColors[-1] = getSelectedColor();
	skinPreviews = [
		createSkinPreview(selectedSkin, 150, true),
		createSkinPreview(selectedSkin, 100),
	];
	homepageCanvas.appendChild(skinPreviews[0]);
	popupCanvas.appendChild(skinPreviews[1]);
	document
		.getElementById('skin-tabs')
		.replaceChildren(
			createSkinTab(-1, 'All'),
			...skinCategories.map(({ name }, i) => createSkinTab(i, name)),
		);
	const skinIds =
		selectedSkinTab == -1
			? [
					...skinCategoriesImport.single,
					...skinCategories.find(({ name }) => name === 'Harp').list,
				]
			: skinCategories[selectedSkinTab].list;
	for (const skinId of skinIds) {
		const preview = defaultSkins[skinId]
			? createSkinPreview(skinId, 64)
			: createUnknownSkinPreview();
		skinPreviews.push(preview);
		const card = document.createElement('div');
		card.className = 'card';
		card.dataset.skin = skinId;
		card.appendChild(preview);
		card.addEventListener('click', () => {
			changeSkin(skinId);
		});
		skinList.appendChild(card);
	}
	if (!isRefresh) {
		showColors();
	}
	markSelection();
}

function changeSkinTab(tab) {
	document.getElementById(`skin-tab-${selectedSkinTab}`).className = 'skin-tab';
	document.getElementById(`skin-tab-${tab}`).className = 'skin-tab selected';
	selectedSkinTab = tab;
	showSkins(true);
}

function createSkinTab(tab, label) {
	const element = document.createElement('div');
	element.id = `skin-tab-${tab}`;
	element.className = `skin-tab${tab == selectedSkinTab ? ' selected' : ''}`;
	element.innerHTML = label;
	element.addEventListener('click', () => {
		changeSkinTab(tab);
	});
	return element;
}

// Player -1 is the one in the home page.
function createSkinPreview(skinId, size, showName = false) {
	playerSkins[-1] = skinId;
	return htmlSkinPreview(-1, size, showName);
}

function createUnknownSkinPreview() {
	const preview = document.createElement('div');
	preview.innerHTML = '?';
	Object.assign(preview.style, {
		width: '64px',
		height: '64px',
		position: 'relative',
		display: 'inline-block',
		lineHeight: '64px',
		fontSize: '24px',
	});
	return preview;
}

function replaceSkinPreview(index, skinId) {
	const preview = skinPreviews[index];
	const newPreview = createSkinPreview(
		skinId,
		preview.previewSize,
		preview.showName,
	);
	if (preview.parentNode) {
		preview.parentNode.replaceChild(newPreview, preview);
		skinPreviews[index] = newPreview;
	}
}

function getSelectedColor() {
	return playerColors[selectedColor >= 0 ? selectedColor : 0];
}

function showColors() {
	playerColors.forEach((color, i) => {
		const swatch = document.createElement('div');
		swatch.className = 'color';
		swatch.dataset.color = i;
		swatch.style.backgroundColor = toCssColor(color);
		swatch.addEventListener('click', () => {
			changeSkinColor(i);
		});
		document.getElementById('color-list').appendChild(swatch);
	});
}

// Highlights the chosen skin and color in the picker.
function markSelection() {
	for (const card of document.querySelectorAll('#skin-list .card')) {
		card.classList.toggle('selected', card.dataset.skin == selectedSkin);
	}
	for (const color of document.querySelectorAll('#color-list [data-color]')) {
		color.classList.toggle('selected', color.dataset.color == selectedColor);
	}
}

function changeSkin(skinId) {
	selectedSkin = skinId;
	replaceSkinPreview(0, skinId);
	replaceSkinPreview(1, skinId);
	localStorage.setItem('playerSkin', selectedSkin);
	markSelection();
}

function changeSkinColor(color) {
	selectedColor = color;
	assignedColors[-1] = getSelectedColor();
	skinPreviews.forEach(({ skinId }, i) => {
		if (skinId) {
			replaceSkinPreview(i, skinId);
		}
	});
	localStorage.setItem('playerSkinColor', selectedColor);
	markSelection();
}

// ---------------------------------------------------------------------------
// Connection
// ---------------------------------------------------------------------------

let serverListTimeout;
let startSessionTimeout;
let serverListRetries = 0;

function loadServerList() {
	clearTimeout(serverListTimeout);
	regions = null; // Every mode has its own list
	const mode = gameMode;
	const request = new XMLHttpRequest();
	request.onreadystatechange = () => {
		if (mode !== gameMode) {
			return; // Another mode was chosen in the meantime
		}
		if (request.readyState !== XMLHttpRequest.DONE) {
			return;
		}
		if (request.status !== 200) {
			request.onerror();
			return;
		}
		try {
			// The server list, then lines such as "event={...}"
			const [list, ...sections] = request.responseText.split(/[\n=](?=event=)/);
			regions = JSON.parse(list);
			if (!regions.LOCAL) {
				throw new Error('no server in the list');
			}
			for (const section of sections) {
				if (section.startsWith('event=')) {
					showTourneyEvent(JSON.parse(section.slice('event='.length)));
				}
			}
			if (isTourney && hasRequestedTourney && !socket) {
				startSession();
			}
		} catch (error) {
			console.error(error);
			serverListRetries++;
			if (serverListRetries < 100) {
				serverListTimeout = setTimeout(loadServerList, 3000);
			}
			showToast(
				`${new Date().toLocaleTimeString()} - Downloaded server list was invalid: ${request.responseText}`,
				'error',
			);
		}
	};
	request.onerror = () => {
		showToast(
			`${new Date().toLocaleTimeString()} - Error downloading server list`,
			'error',
		);
		serverListRetries++;
		if (serverListRetries < 40) {
			serverListTimeout = setTimeout(loadServerList, 3000);
		}
	};
	// ?t=<code> asks for a certain tournament instead of the next one.
	const code = new URLSearchParams(window.location.search).get('t');
	request.open(
		'GET',
		`/servers/${gameMode}.json${code ? `?t=${encodeURIComponent(code)}` : ''}`,
		true,
	);
	request.send();
}

function joinGame() {
	hasRequestedPlay = true;
	const urlParams = new URLSearchParams(window.location.search);
	const paramServer = urlParams.get('server');
	if (paramServer) {
		serverUri = paramServer;
		connectToServer();
		return;
	}
	if (window.DEFLY_SERVER_URL) {
		serverUri = window.DEFLY_SERVER_URL;
		connectToServer();
	} else {
		startSession();
	}
}

function startSession() {
	clearTimeout(startSessionTimeout);
	hideElement('play-button');
	showElement('play-spinner');
	if (!regions) {
		startSessionTimeout = setTimeout(startSession, 500); // The server list is still loading
		return;
	}
	let targetUri = ((isTourney && regions.TR) || regions.LOCAL).uri;
	if (
		window.location.hostname !== 'localhost' &&
		window.location.hostname !== '127.0.0.1' &&
		(targetUri.includes('localhost') || targetUri.includes('127.0.0.1'))
	) {
		targetUri = window.location.host;
	}
	serverUri = targetUri;
	connectToServer('local-session');
}

let welcomedTeam = 0;

function getWebsocketUri(uri) {
	let clean = (uri || '').replace(/^wss?:\/\//, '');
	const isHttps = window.location.protocol.toLowerCase() === 'https:';
	const isLocal =
		clean.includes('localhost') ||
		clean.includes('127.0.0.1') ||
		clean.includes('192.168.') ||
		clean.includes('10.') ||
		clean.includes('172.16.');

	// Over HTTPS, browsers strictly require WSS (Mixed Content policy)
	if (isHttps) {
		return `wss://${clean}`;
	}

	// Local development over HTTP
	if (isLocal) {
		return `ws://${clean}`;
	}

	// Remote server: use ws if explicit port specified, otherwise wss
	return clean.includes(':') ? `ws://${clean}` : `wss://${clean}`;
}

function connectToServer(sessionToken = '') {
	if (socket) {
		console.error('Already connected to server');
		return;
	}
	welcomedTeam = 0;
	hideElement('play-button');
	showElement('play-spinner');
	assignedColors = {};
	playerSkins = {};
	socket = new WebSocket(getWebsocketUri(serverUri));
	socket.binaryType = 'arraybuffer';
	socket.addEventListener('open', () => {
		username =
			document.getElementById('username').value.substring(0, 12) || 'Player';
		try {
			localStorage.setItem('username', username);
		} catch (error) {
			console.log(error);
		}
		sendJoin(sessionToken);
		if (isTourneyOrganizer) {
			sendAdminCommand(AdminCommand.JOIN, tourneyOrganizerCode);
		}
	});
	socket.addEventListener('error', (event) => {
		console.error(event);
		showToast(
			`${new Date().toLocaleTimeString()} - WebSocket error ${event.type} ${event.code}`,
			'error',
		);
	});
	socket.addEventListener('close', () => {
		if (!isLeavingServer) {
			handleConnectionLost();
		}
		socket = null;
		isLeavingServer = false;
		pingSendTimes = [];
	});
	socket.addEventListener('message', handleMessage);
}

function sendJoin(sessionToken) {
	const nameLength = username.length * 2;
	const tokenLength = sessionToken.length * 2;
	const packet = new DataView(
		new ArrayBuffer(2 + nameLength + 1 + tokenLength + 4 + 4 + 4),
	);
	packet.setUint8(0, ClientMessage.JOIN);
	writeString(packet, 1, username);
	writeString(packet, 2 + nameLength, sessionToken);
	const offset = 3 + nameLength + tokenLength;
	packet.setInt32(offset, selectedSkin);
	packet.setInt32(offset + 4, gamesPlayed);
	// Without a badge, a random number that is none
	packet.setUint8(
		offset + 8,
		parseInt(localStorage.getItem('badge')) ||
			Math.floor(Math.random() * (100 - BADGE_COUNT)) + BADGE_COUNT + 1,
	);
	socket.send(packet.buffer);
}

function handleConnectionLost() {
	if (gameState == GameState.HOME) {
		showAlertPopup(
			wasKickedForInactivity
				? 'You have been kicked out for inactivity.'
				: 'Connection to the server failed. Please try again in a few minutes and contact us if the problem persists.',
			'',
			() => {
				window.location.reload();
			},
		);
		return;
	}
	const died = helicopters[localPlayerId] && !spectatePosition;
	if (died) {
		// As if the server had said so
		const message = new DataView(new ArrayBuffer(10));
		message.setUint8(0, ServerMessage.PLAYER_DEATH);
		message.setInt32(1, localPlayerId);
		message.setUint8(5, DeathCause.DISCONNECTED);
		message.setInt32(6, 0);
		handlePlayerDeath(message);
	}
	showAlertPopup(
		wasKickedForInactivity
			? 'You have been kicked out for inactivity.'
			: 'The connection to the server has been lost.',
		'',
		() => {
			hideElement('internet-issue');
			// Leaves "Back to homepage", which the live client hides, too.
			document.body.classList.add('connection-lost');
			MainLoop.stop();
			if (gameMode === GameMode.DUEL) {
				window.location.reload();
			} else if (
				!died &&
				['respawn', 'respawn-gm2'].every(
					(id) => !document.getElementById(id).getClientRects().length,
				)
			) {
				backToHomepage(); // Spectators have no end screen with that button.
			}
		},
	);
}

function handleKickedForInactivity() {
	wasKickedForInactivity = true;
	console.log('Received: kicked for inactivity');
	try {
		socket.close();
	} catch {}
	if (spectatePosition || isGameWon) {
		window.location.reload();
	}
}

function checkConnection() {
	if (
		gameState == GameState.PLAYING &&
		!spectatePosition &&
		Date.now() - lastServerMessageAt > 1000
	) {
		hasConnectionIssue = true;
		showElement('internet-issue');
	} else if (hasConnectionIssue) {
		hideElement('internet-issue');
		hasConnectionIssue = false;
	}
}

function sendPing() {
	pingSentAt = Date.now();
	socket.send(new Uint8Array([ClientMessage.PING]));
}

// A moving average
function recordPing(ping) {
	averagePing = averagePing ? averagePing * 0.9 + ping * 0.1 : ping;
}

let tourneyOrganizerCode;
let isAdminSpectator = false;

function sendAdminCommand(command, text = '') {
	if (socket?.readyState == WebSocket.OPEN) {
		const packet = createPacket(ClientMessage.ADMIN, 3 + text.length * 2);
		packet.setUint8(1, command);
		writeString(packet, 2, text);
		socket.send(packet.buffer);
		isAdminSpectator = true;
	}
}

// ---------------------------------------------------------------------------
// Messages between client and server
// ---------------------------------------------------------------------------

// A message to the server: its type in the first byte, then the data
function createPacket(type, length = 1) {
	const packet = new DataView(new ArrayBuffer(length));
	packet.setUint8(0, type);
	return packet;
}

// Strings are the number of characters in one byte, then two bytes for every character.
function readString(view, offset) {
	const length = view.getUint8(offset);
	let text = '';
	for (let i = 0; i < length; i++) {
		text += String.fromCharCode(view.getUint16(offset + 1 + i * 2));
	}
	return text;
}

function writeString(view, offset, text) {
	view.setUint8(offset, text.length);
	for (let i = 0; i < text.length; i++) {
		view.setUint16(offset + 1 + i * 2, text.charCodeAt(i));
	}
}

let lastServerMessageAt = 0;
let spawnFailures = 0;

function handleMessage(event) {
	const view = new DataView(event.data);
	const opcode = view.getUint8(0);
	switch (opcode) {
		case ServerMessage.MAP_UNAVAILABLE:
			handleMapUnavailable();
			break;
		case ServerMessage.SPAWN:
			handleSpawn(view);
			break;
		case ServerMessage.INPUT_ACK:
			recordPing(Date.now() - pingSendTimes.shift());
			break;
		case ServerMessage.PLAYER_UPDATES:
			handlePlayerUpdates(view);
			break;
		case ServerMessage.BUILD_ERROR:
			handleBuildError(view);
			break;
		case ServerMessage.DOT:
			handleDotAdded(view);
			break;
		case ServerMessage.DOT_BATCH:
			handleDotBatch(view);
			break;
		case ServerMessage.LINE:
			handleLineAdded(view);
			break;
		case ServerMessage.LINE_BATCH:
			handleLineBatch(view);
			break;
		case ServerMessage.ZONE:
			handleZoneAdded(view, true);
			break;
		case ServerMessage.ZONE_SILENT:
			handleZoneAdded(view, false);
			break;
		case ServerMessage.ZONE_BATCH:
			handleZoneBatch(view);
			break;
		case ServerMessage.DOT_DESTROYED:
			handleDotDestroyed(view);
			break;
		case ServerMessage.PLAYER_DEATH:
			handlePlayerDeath(view);
			break;
		case ServerMessage.TERRITORY_REMOVED:
			handleTerritoryRemoved(view);
			break;
		case ServerMessage.LEADERBOARD:
			handleLeaderboard(view);
			break;
		case ServerMessage.ACTIVE_DOT:
			handleActiveDot(view);
			break;
		case ServerMessage.BULLET:
			handleBullet(view);
			break;
		case ServerMessage.BULLET_REMOVED:
			handleBulletRemoved(view);
			break;
		case ServerMessage.ZONE_REMOVED:
			handleZoneRemoved(view);
			break;
		case ServerMessage.ZONE_REMOVED_SILENT:
			handleZoneRemoved(view, true);
			break;
		case ServerMessage.UNLOAD_LEFT:
			unloadArea(view, true, false);
			break;
		case ServerMessage.UNLOAD_RIGHT:
			unloadArea(view, true, true);
			break;
		case ServerMessage.UNLOAD_TOP:
			unloadArea(view, false, false);
			break;
		case ServerMessage.UNLOAD_BOTTOM:
			unloadArea(view, false, true);
			break;
		case ServerMessage.LEVEL:
			handleLevel(view);
			break;
		case ServerMessage.DOT_HIT:
			handleDotHit(view);
			break;
		case ServerMessage.DOT_REPAIRED:
			handleDotRepaired(view);
			break;
		case ServerMessage.SUPERPOWER_OFFER:
			showElement('choose-superpower');
			break;
		case ServerMessage.SUPERPOWER_CHARGE:
			handleSuperpowerCharge(view);
			break;
		case ServerMessage.CLONE:
			handleClone(view);
			break;
		case ServerMessage.FLASHBANG:
			handleFlashbang(view);
			break;
		case ServerMessage.EMP:
			handleEmp(view);
			break;
		case ServerMessage.GRENADE:
			handleGrenade(view);
			break;
		case ServerMessage.TELEPORT:
			handleTeleport(view);
			break;
		case ServerMessage.TRACKED_PLAYER:
			handleTrackedPlayer(view);
			break;
		case ServerMessage.PLAYER_INFO:
			handlePlayerInfo(view);
			break;
		case ServerMessage.PLAYER_MINIMAP:
			handlePlayerMinimap(view);
			break;
		case ServerMessage.DEATH_STATS:
			handleDeathStats(view);
			break;
		case ServerMessage.TEAM_LIST:
			handleTeamList(view);
			break;
		case ServerMessage.MINIMAP:
			handleMinimap(view);
			break;
		case ServerMessage.MINIMAP_WITH_OWNERS:
			handleMinimap(view, true);
			break;
		case ServerMessage.TEAM_PERCENTAGES:
			handleTeamPercentages(view);
			break;
		case ServerMessage.INFO:
			handleInfoMessage(view);
			break;
		case ServerMessage.GAME_WON:
			handleGameWon(view);
			break;
		case ServerMessage.DOMINANT_PLAYER:
			handleDominantPlayer(view);
			break;
		case ServerMessage.CHAT:
			handleChatMessage(view);
			break;
		case ServerMessage.BOMB_SPOT:
			handleBombSpot(view);
			break;
		case ServerMessage.ROUND_STATE:
			handleRoundState(view);
			break;
		case ServerMessage.BOMB_PROGRESS:
			handleBombProgress(view);
			break;
		case ServerMessage.MONEY:
			handleMoney(view);
			break;
		case ServerMessage.RESPAWN_LEVEL:
			handleRespawnLevel(view);
			break;
		case ServerMessage.MAP_VOTE:
			handleMapVote(view);
			break;
		case ServerMessage.SPAWN_LOST:
			showElement('spawn-lose');
			hideElement('respawn-button');
			break;
		case ServerMessage.KOTH_BOUNDS:
			handleKothBounds(view);
			break;
		case ServerMessage.TEAM_COLORS:
			handleTeamColors(view);
			break;
		case ServerMessage.AIM_MARKER:
			handleAimMarker(view);
			break;
		case ServerMessage.TEAM_NAMES:
			handleTeamNames(view);
			break;
		case ServerMessage.LOBBY_PLAYERS:
			handleLobbyPlayers(view);
			break;
		case ServerMessage.LOBBY_PLAYER_LEFT:
			handleLobbyPlayerLeft(view);
			break;
		case ServerMessage.CHALLENGES:
			handleChallenges(view);
			break;
		case ServerMessage.CHALLENGE_ANSWER:
			handleChallengeAnswer(view);
			break;
		case ServerMessage.FORCED_SKINS:
			handleForcedSkins(view);
			break;
		case ServerMessage.KICKED_FOR_INACTIVITY:
			handleKickedForInactivity();
			break;
		case ServerMessage.PONG:
			recordPing(Date.now() - pingSentAt);
			break;
		default:
			console.log('unhandled message code', opcode);
	}
}

function handleMapUnavailable() {
	console.error('received map unavailable');
	spawnFailures++;
	const isRespawning =
		gameState == GameState.PLAYING &&
		(gameMode == GameMode.FFA || gameMode == GameMode.TEAM);
	if (isRespawning) {
		setTimeout(requestRespawn, 250);
	} else if (gameMode == GameMode.TEAM && requestedTeam != -1) {
		setTimeout(() => {
			selectTeam(requestedTeam);
		}, 250);
	} else {
		isLeavingServer = true;
		socket.close();
		startSessionTimeout = setTimeout(startSession, 250);
	}
	if (spawnFailures >= 20) {
		showElement('spawn-warning');
	}
}

// ---------------------------------------------------------------------------
// Start of a game
// ---------------------------------------------------------------------------

// Comes with every respawn and round, too
function handleSpawn(view) {
	updateCommandMaps();
	resetGame();
	const spawnPosition = readSpawnSettings(view);
	updateMapGeometry();
	dotGrid = new SpatialGrid(mapWidth, mapHeight, 2);
	lineGrid = new SpatialGrid(mapWidth, mapHeight, 2);
	if (gameMode != GameMode.DUEL) {
		playerNames[localPlayerId] = username;
	}
	playerSkins[localPlayerId] = selectedSkin;
	createHelicopter(localPlayerId);
	releaseOwnColor();
	helicopters[localPlayerId].x = spawnPosition.x;
	helicopters[localPlayerId].y = spawnPosition.y;
	createBuildPreview();
	gameState = GameState.PLAYING;
	resizeView();
	MainLoop.start();
	renderer.view.style.display = 'block';
	if (gameMode == GameMode.TEAM) {
		showTeamScoreBars();
	}
	showGameInterface();
	setUpMinimap();
	sendPing();
	welcomeToTeam();
	if (gameMode == GameMode.DEFUSE && !isAdminSpectator) {
		showElement('buy-screen');
	}
	applyTheme();
	lastServerMessageAt = Date.now();
	if (isAdminSpectator) {
		helicopters[localPlayerId].visible = false;
		previewLine.visible = false;
		previewDot.visible = false;
		spectatePosition = helicopters[localPlayerId].position;
		clearTimeout(teamListTimeout);
	}
	if (!isTourney) {
		window.location.hash = `#${gameMode}-${serverUri.replace('.defly.io', '')}`;
	}
	if (isTourneyOrganizer && !followLeaderInterval && gameMode == GameMode.FFA) {
		sendAdminCommand(AdminCommand.FOLLOW_LEADER);
		followLeaderInterval = setInterval(() => {
			sendAdminCommand(AdminCommand.FOLLOW_LEADER);
		}, MINUTE);
	}
	if (tourneyCountdownInterval) {
		clearInterval(tourneyCountdownInterval);
		tourneyCountdownInterval = null;
	}
	if (gameMode == GameMode.DUEL) {
		if (duelOpponentId != 0) {
			startDuel();
		} else {
			// In the lobby
			spectatePosition = helicopters[localPlayerId].position;
			helicopters[localPlayerId].visible = false;
		}
	}
}

function resetGame() {
	for (const layer of [
		gridLayer,
		borderLayer,
		nameLayer,
		zoneLayer,
		lineLayer,
		dotLayer,
		overlayLayer,
		bulletLayer,
		helicopterLayer,
		announcementLayer,
	]) {
		layer.removeChildren();
	}
	spawnFailures = 0;
	helicopters = {};
	dots = {};
	lines = {};
	bullets = {};
	zones = {};
	bombSpots = [];
	activeDot = null;
	spectatePosition = null;
	trackedPlayerId = 0;
	roundState = 0;
	playerLevel = 0;
	levelProgress = 0;
	upgrades = [0, 0, 0, 0, 0, 0, 0];
	previousUpgrades = [0, 0, 0, 0, 0, 0, 0];
	upgradePointsToSpend = 0;
	selectedSuperpowerId = -1;
	isSuperpowerActive = false;
	inputState = {
		shooting: false,
		moving: false,
		aimDirection: 0,
		moveDirection: 0,
	};
	pendingInputs = [];
	pendingServerUpdates = [];
	serverTurn = 0;
}

// Returns the position. Older servers leave out fields at the end.
function readSpawnSettings(view) {
	localPlayerId = view.getInt32(1);
	currentTurn = view.getInt32(5);
	mapWidth = view.getFloat32(9);
	mapHeight = view.getFloat32(13);
	playerRadius = view.getFloat32(17) * playerSpriteScale;
	dotRadius = view.getFloat32(21);
	bulletRadius = view.getFloat32(25);
	playerHitboxScale = view.getFloat32(29);
	lineThickness = view.getFloat32(33);
	maxPlayerSpeed = view.getFloat32(37);
	playerAcceleration = view.getFloat32(41);
	playerFriction = view.getFloat32(45);
	// Byte 49 is a float the client does not use.
	maxLineLength = view.getFloat32(53);
	viewWidth = view.getFloat32(57);
	viewHeight = view.getFloat32(61);
	const position = { x: view.getFloat32(65), y: view.getFloat32(69) };
	if (view.byteLength >= 76) {
		localTeam = view.getInt32(73);
		playerTeams[localPlayerId] = localTeam;
	}
	if (view.byteLength >= 80) {
		mapShape = view.getInt32(77);
	}
	if (view.byteLength >= 82) {
		mapWallTeams = view.getUint8(81);
		if (
			(gameMode == GameMode.FFA || gameMode == GameMode.DUEL) &&
			mapWallTeams >= 1
		) {
			assignedColors[MAP_OWNER] = WALL_COLOR;
		}
	}
	if (view.byteLength >= 83) {
		const flags = view.getUint8(82);
		areMinimapPlayersHidden = (flags & 1) > 0;
		areMinimapWallsProtected = (flags & 2) > 0;
		isCreeperMode = gameMode != GameMode.DEFUSE && (flags & 4) > 0;
	}
	const superpowersOffset = 83 + maxUpgrades.length;
	if (view.byteLength >= superpowersOffset) {
		for (let i = 0; i < maxUpgrades.length; i++) {
			maxUpgrades[i] = view.getUint8(83 + i);
		}
	}
	if (view.byteLength >= superpowersOffset + 1) {
		readSuperpowers(view, superpowersOffset);
	}
	return position;
}

function readSuperpowers(view, offset) {
	const count = view.getUint8(offset++);
	let nameCells = '';
	let iconCells = '';
	for (let i = 0; i < count; i++) {
		const superpowerId = view.getUint8(offset++);
		nameCells += `<td>${superpowerNames[superpowerId]}</td>`;
		iconCells += `<td><div class="icon" onclick="defly.selectSuperpower(${superpowerId});"><img src="img/sp${superpowerId}.png"></div></td>`;
	}
	document
		.getElementById('choose-superpower')
		.getElementsByTagName('table')[0].innerHTML =
		`<tr>${nameCells}</tr><tr>${iconCells}</tr>`;
	if (view.byteLength >= offset + 1) {
		const durationCount = view.getUint8(offset++);
		for (let i = 0; i < durationCount; i++) {
			superpowerDurations[i] = view.getFloat32(offset);
			superpowerCooldowns[i] = view.getFloat32(offset + 4);
			offset += 8;
		}
	}
}

// Players who had the color of the local player get another one.
function releaseOwnColor() {
	const ownColor = assignedColors[localPlayerId];
	for (const ownerId of Object.keys(assignedColors)) {
		if (ownerId != localPlayerId && assignedColors[ownerId] == ownColor) {
			delete assignedColors[ownerId];
		}
	}
}

function showGameInterface() {
	showElement('play-button');
	hideElement('play-spinner');
	document.getElementById('respawn-button').style.display = 'inline-block';
	hideElement('respawn-spinner');
	hideElement('spawn-warning');
	hideElement('homepage');
	hideElement('respawn');
	hideElement('upgrade-block');
	if (document.getElementById('choose-team-popup')) {
		hideElement('choose-team-popup');
	}
	if (document.getElementById('map-vote')) {
		hideElement('map-vote');
	}
	if (gameMode != GameMode.DEFUSE) {
		showElement('xp-block');
	}
	if (gameMode == GameMode.DUEL) {
		document
			.getElementById('xp-block')
			.getElementsByClassName('score-bar')[0].style.display = 'none';
		hideElement('xp-bar');
	}
	document.getElementById('level-value').innerHTML = 0;
	document.getElementById('xp-value').style.width = '0%';
	document.getElementById('upgrade-points').innerHTML = '0';
	for (let i = 0; i < upgrades.length; i++) {
		showElement(`skill-plus-${i}`);
	}
	hideElement('superpower-fuel');
	hideElement('choose-superpower');
	document.getElementById('lb-player-points').innerHTML = 0;
	document.getElementById('lb-player-name').innerHTML = username
		? escapeText(username)
		: '';
	showElement('fps');
	hideElement('hide-xp-block');
	showElement('score');
}

function welcomeToTeam() {
	if (
		!isTeamMode() ||
		isMobile ||
		isAdminSpectator ||
		welcomedTeam == localTeam
	) {
		return;
	}
	const isFirstTime = welcomedTeam == 0;
	welcomedTeam = localTeam;
	const binding = customKeyboardCommands.TEAMMATES[0];
	const teammatesHint =
		binding && Object.keys(binding).length > 0
			? ` Press [${getBindingName(binding)}] to show your teammates positions`
			: '';
	addInfoMessage(
		`Welcome to Team ${teamColorNames[localTeam - 1]}.${teammatesHint}`,
	);
	if (isFirstTime && !isChatDisabled) {
		addInfoMessage('Press ENTER to chat with your teammates');
	}
}

function startDuel() {
	hideElement('spectate-1v1-ui');
	leaveLobby();
	inputState.moving = false;
	moveKeys.fill(false);

	const countdown = document.createElement('div');
	countdown.id = 'countdown-1v1';
	countdown.innerText = '5';
	document.body.appendChild(countdown);
	const startedAt = Date.now();
	const countdownInterval = setInterval(() => {
		const remaining = 5 * SECOND - (Date.now() - startedAt);
		if (remaining > 0) {
			countdown.innerText = Math.ceil(remaining / SECOND);
			return;
		}
		clearInterval(countdownInterval);
		countdown.innerText = 'GO!';
		anime({
			targets: countdown,
			easing: 'linear',
			duration: 1000,
			opacity: 0,
			complete: () => {
				document.body.removeChild(countdown);
			},
		});
	}, 100);
}

// The skins everybody has to choose from in some tournaments
function handleForcedSkins(view) {
	forcedSkins = [];
	for (const id of readString(view, 1).split(/[ ,-]+/)) {
		const skinId = parseInt(id);
		if (defaultSkins[skinId]) {
			forcedSkins.push(skinId);
		} else {
			console.error('Skin id does not exists', skinId);
		}
	}
}

function handleMapVote(view) {
	const count = view.getUint8(1);
	mapVoteCandidates = [];
	let offset = 2;
	let html = '';
	for (let i = 0; i < count; i++) {
		const id = view.getUint8(offset);
		const name = readString(view, offset + 1);
		offset += 2 + name.length * 2;
		mapVoteCandidates.push({ id, name });
		html += `<div onclick="defly.voteForMap(${i});">${name}</div>`;
	}
	document.getElementById('map-vote-candidates').innerHTML = html;
	showElement('map-vote');
}

let mapVoteCandidates = [];

function voteForMap(index) {
	hideElement('map-vote');
	const packet = createPacket(ClientMessage.MAP_VOTE, 2);
	packet.setUint8(1, mapVoteCandidates[index].id);
	socket.send(packet.buffer);
}

function handleKothBounds(view) {
	kothCoordinates = {
		x1: view.getFloat32(1),
		y1: view.getFloat32(5),
		x2: view.getFloat32(9),
		y2: view.getFloat32(13),
	};
	isKothMap = true;
	textures['tower-kh'] = PIXI.Texture.fromImage('img/tower-kh.png');
}

function isInKothArea({ x, y }) {
	const { x1, y1, x2, y2 } = kothCoordinates;
	return x >= x1 && x <= x2 && y >= y1 && y <= y2;
}

// ---------------------------------------------------------------------------
// Teams
// ---------------------------------------------------------------------------

let teamListTimeout;
let hasWallTeam = false;
let requestedTeam = -1;

function requestTeamList() {
	socket.send(createPacket(ClientMessage.REQUEST_TEAM_LIST).buffer);
}

// Before a game to choose a team, for the organizer of a tournament also during it
function handleTeamList(view) {
	const isAdminList = isAdminSpectator && gameState == GameState.PLAYING;
	if (gameMode == GameMode.DEFUSE) {
		teamColors = defuseColors;
		teamColorNames = defuseColorNames;
	}
	const maxPlayers = view.getUint8(1);
	const teams = readTeams(view);
	const html = createTeamTable(teams, maxPlayers, isAdminList);
	if (isAdminList) {
		const table = document.createElement('table');
		table.id = 'admin-player-list';
		table.innerHTML = html;
		document.body.appendChild(table);
	} else {
		document.getElementById('team-choice-table').innerHTML = html;
		hideElement('team-choice-loading');
		showElement('choose-team-popup');
		clearTimeout(teamListTimeout);
		teamListTimeout = setTimeout(requestTeamList, isEpicTourney ? 1000 : 10000);
	}
	if (isTourneyOrganizer && !followLeaderInterval) {
		followLeaderInterval = setInterval(() => {
			sendAdminCommand(AdminCommand.FOLLOW_LEADER);
		}, MINUTE);
		playerListInterval = setInterval(() => {
			sendAdminCommand(AdminCommand.LIST_PLAYERS);
			setTimeout(() => {
				document.body.removeChild(document.getElementById('admin-player-list'));
			}, 10000);
		}, MINUTE);
	}
}

function readTeams(view) {
	teamCount = view.getUint8(2);
	let offset = 3;
	const teams = [];
	for (let i = 0; i < teamCount; i++) {
		const id = view.getInt32(offset);
		if (gameMode != GameMode.DEFUSE && !hasWallTeam && i == 0 && id > 1) {
			teamColors.unshift(WALL_COLOR);
			teamColorNames.unshift('Walls');
			hasWallTeam = true;
		}
		const mapPercent = Math.max(0, view.getFloat32(offset + 4));
		const isAvailable = view.getUint8(offset + 8) == 1;
		const memberCount = view.getUint8(offset + 9);
		offset += 10;
		const members = [];
		for (let j = 0; j < memberCount; j++) {
			members.push(view.getInt32(offset));
			offset += 4;
		}
		teams.push({ id, mapPercent, isAvailable, members });
	}
	return teams.sort((a, b) => a.id - b.id);
}

function createTeamTable(teams, maxPlayers, isAdminList) {
	const createRow = (attribute, createCell) =>
		`<tr ${attribute}>${teams.map(createCell).join('')}</tr>`;
	const getCssColor = (team) =>
		toCssColor(darkenYellow(teamColors[team.id - 1]));

	let html = createRow('class="team-name"', (team) => {
		const style = isAdminList
			? ` style="background-color: ${getCssColor(team)};"`
			: '';
		return `<td${style}>${teamColorNames[team.id - 1]}</td>`;
	});
	if (gameMode == GameMode.TEAM) {
		html += createRow(
			'class="map-percent"',
			(team) => `<td>${formatPercent(team.mapPercent || 0)}%</td>`,
		);
	}
	if (!isAdminList) {
		html += createRow(
			'class="player-count"',
			(team) => `<td>${team.members.length}/${maxPlayers} players</td>`,
		);
	}
	html += createRow('class="player-names"', (team) => {
		const members =
			isTourneyOrganizer && isAdminList && team.members.length > 6
				? pickRandom(team.members, 7)
				: team.members;
		const names = members
			.slice(0, 6)
			.map((playerId) => escapeText(playerNames[playerId] || 'Unknown'));
		if (members.length > 6) {
			names.push('...');
		}
		return `<td>${names.join('<br />')}</td>`;
	});
	html += '<tr></tr>';
	if (!isAdminList) {
		html += createRow('id="team-choice-buttons"', (team) =>
			team.isAvailable
				? `<td><button class="button" style="background-color: ${getCssColor(team)}" onclick="defly.selectTeam(${team.id});">Select</button></td>`
				: `<td><button class="button disabled" style="background-color: ${getCssColor(team)}">Unavailable</button></td>`,
		);
	}
	return html;
}

function selectTeam(team) {
	clearTimeout(teamListTimeout);
	requestedTeam = team;
	const packet = createPacket(ClientMessage.SELECT_TEAM, 5);
	packet.setInt32(1, team);
	socket.send(packet.buffer);
	if (document.getElementById('team-choice-buttons')) {
		hideElement('team-choice-buttons');
	}
	showElement('team-choice-loading');
}

// "3-1-4": the numbers of the colors, from 1
function handleTeamColors(view) {
	if (hasWallTeam) {
		return;
	}
	const colorIds = readString(view, 1).replace(/ +/g, '').split('-');
	colorIds.forEach((id, i) => {
		const color = parseInt(id) - 1;
		if (color >= 0 && color < defaultTeamColors.length) {
			teamColors[i] = defaultTeamColors[color];
			if (!hasCustomTeamNames) {
				teamColorNames[i] = colorNames[color];
			}
		}
	});
}

function handleTeamNames(view) {
	if (hasWallTeam) {
		return;
	}
	readString(view, 1)
		.split(';')
		.forEach((name, i) => {
			teamColorNames[i] = name;
		});
	hasCustomTeamNames = true;
}

let followLeaderInterval;
let playerListInterval;

// ---------------------------------------------------------------------------
// Helicopters
// ---------------------------------------------------------------------------

function createHelicopter(playerId) {
	if (gameMode != GameMode.DEFUSE) {
		if (isCreeperMode) {
			playerSkins[playerId] = randomItem(CREEPER_SKINS);
		}
		if (forcedSkins?.length > 0) {
			playerSkins[playerId] = randomItem(forcedSkins);
		}
	}
	const skin = defaultSkins[playerSkins[playerId] || 1] || defaultSkins[1];
	const color = getPlayerColor(playerId);
	const size = playerRadius * 2 * skin.size;

	const helicopter = new PIXI.Container();
	helicopter.playerId = playerId;
	helicopter.sx = 0;
	helicopter.sy = 0;
	const base = createSprite(textures[skin.base], size);
	base.tint = color;
	helicopter.addChild(base);
	helicopter.addChild(createSprite(textures[skin.notint], size));
	helicopter.rotors = skin.rotors.map((rotor) =>
		addRotor(helicopter, rotor, skin.size, color),
	);
	showPlainUntilLoaded(helicopter, skin, color);
	helicopters[playerId] = helicopter;
	helicopterLayer.addChild(helicopter);

	helicopter.shield = createSprite(textures.shield, playerRadius * 2);
	helicopter.shield.tint = color;
	helicopter.shield.visible = false;
	helicopterLayer.addChild(helicopter.shield);

	helicopter.usernameText = createUsernameText(playerNames[playerId] || '');
	nameLayer.addChild(helicopter.usernameText);

	if (spectatePosition && playerId == localPlayerId) {
		helicopter.visible = false;
		helicopter.usernameText.visible = false;
	}
	if (playerBadges[playerId]) {
		addBadge(helicopter, playerBadges[playerId]);
	}
	return helicopter;
}

function addRotor(helicopter, rotor, skinSize, color) {
	const size = playerRadius * 2 * skinSize;
	const sprite = new PIXI.Sprite(textures[rotor.img]);
	sprite.width = size * rotor.size;
	sprite.height = (sprite.width / sprite.texture.width) * sprite.texture.height;
	sprite.anchor.set(0.5);
	sprite.baseRotation = 0;
	sprite.x = rotor.x * playerRadius * skinSize;
	sprite.y = rotor.y * playerRadius * skinSize;
	if (rotor.layer <= helicopter.children.length) {
		helicopter.addChildAt(sprite, rotor.layer);
	} else {
		helicopter.addChild(sprite);
	}
	if (rotor.tinted) {
		sprite.tint = color;
	}
	return {
		sprite,
		speed: rotor.speed,
		visibility: rotor.visibility ?? RotorVisibility.ALWAYS,
		fixedRotation: rotor.fixedRotation ?? false,
		noRotation: rotor.noRotation ?? false,
	};
}

// Shows the plain helicopter until the pictures of the skin are here, and for good if
// they cannot be loaded: nobody may be invisible.
function showPlainUntilLoaded(helicopter, skin, color) {
	let plain = null;
	const isLoaded = whenSkinLoaded(skin, () => {
		// Some skins have no body, only moving parts.
		const body = [skin.base, skin.notint].filter((name) => textures[name]);
		const needed = body.length > 0 ? body : skin.rotors.map(({ img }) => img);
		if (needed.every((name) => textures[name]?.baseTexture.hasLoaded)) {
			plain?.destroy();
		}
	});
	if (!isLoaded) {
		plain = createSprite(plainHelicopter, playerRadius * 2);
		plain.tint = color;
		helicopter.addChild(plain);
	}
}

function createUsernameText(name) {
	const text = new PIXI.Text(name, {
		fontFamily: 'Arial',
		fontSize: Math.round(window.innerHeight / 60),
		fill: isDarkTheme ? 0xffffff : 0x000000,
		align: 'center',
	});
	text.anchor.set(0.5);
	text.scale.set(1 / world.scale.x);
	return text;
}

function addBadge(helicopter, badge) {
	whenBadgeLoaded(badge, (texture) => {
		// The player may have left the game or changed the badge in the meantime.
		const isCurrent = playerBadges[helicopter.playerId] == badge;
		if (helicopter.parent && isCurrent) {
			const height = playerRadius * 0.6;
			const width = (height / texture.height) * texture.width;
			helicopter.badge = createSprite(texture, width, height);
			nameLayer.addChild(helicopter.badge);
		}
	});
}

function removeHelicopter(playerId) {
	const helicopter = helicopters[playerId];
	delete helicopters[playerId];
	helicopterLayer.removeChild(helicopter);
	nameLayer.removeChild(helicopter.usernameText);
	if (helicopter.shield) {
		helicopterLayer.removeChild(helicopter.shield);
	}
	if (helicopter.badge) {
		nameLayer.removeChild(helicopter.badge);
	}
}

// For a new skin, color or badge
function recreateHelicopter(playerId) {
	const previous = helicopters[playerId];
	removeHelicopter(playerId);
	const helicopter = createHelicopter(playerId);
	helicopter.position.set(previous.x, previous.y);
	helicopter.rotation = previous.rotation;
}

function handlePlayerInfo(view) {
	const playerId = view.getInt32(1);
	const name = readString(view, 5);
	const offset = 6 + name.length * 2;
	const skinId = view.getInt32(offset);
	// Older servers leave out the team and the badge.
	const team = view.byteLength >= offset + 8 ? view.getInt32(offset + 4) : -1;
	let badge = 0;
	if (view.byteLength >= offset + 9) {
		badge = view.getUint8(offset + 8);
		playerBadges[playerId] = badge;
	}

	playerNames[playerId] = sanitizeText(name).substring(0, 12);
	if (playerId != localPlayerId || window.location.search !== '?skin-editor') {
		playerSkins[playerId] = skinId;
		preloadSkin(skinId);
	}
	if (helicopters[playerId]) {
		helicopters[playerId].usernameText.text = playerNames[playerId];
	}
	if (team != -1) {
		playerTeams[playerId] = team;
		if (playerId == localPlayerId) {
			localTeam = team;
		}
	}
	if (gameMode == GameMode.DEFUSE) {
		delete assignedColors[playerId]; // The teams change sides.
		if (playerId == localPlayerId) {
			previewLine.tint = getPlayerColor(localPlayerId);
			previewDot.tint = getPlayerColor(localPlayerId);
		}
		if (helicopters[playerId]) {
			recreateHelicopter(playerId);
		}
	}
	if (
		badge > 0 &&
		playerId == localPlayerId &&
		playerId > 0 &&
		helicopters[localPlayerId]
	) {
		recreateHelicopter(playerId);
	}
}

function handlePlayerUpdates(view) {
	lastServerMessageAt = Date.now();
	serverTurn = view.getInt32(1);
	const turnsTooFar = currentTurn - serverTurn - frameShiftMax;
	if (turnsTooFar >= 0) {
		const correction = Math.max(1, Math.ceil(turnsTooFar / 10));
		currentTurn -= correction;
		advanceBullets(-correction);
	}
	const turnsBehind = serverTurn + frameShiftMin - currentTurn;
	if (turnsBehind >= 0) {
		const correction = Math.max(1, Math.ceil(turnsBehind / 10));
		currentTurn += correction;
		advanceBullets(correction);
	}
	frameShift = currentTurn - serverTurn;
	if (serverTurn > currentTurn) {
		pendingServerUpdates.push({ turn: serverTurn, dv: view });
		return;
	}
	applyPlayerUpdate(view);
	// Catches up with the turns that have already been played here.
	for (let i = 0; i < Math.min(60, currentTurn - serverTurn); i++) {
		if (
			(gameMode != GameMode.DEFUSE || roundState != RoundState.STARTING) &&
			(gameMode != GameMode.DUEL || currentTurn >= DUEL_START_TURN)
		) {
			moveOtherHelicopters();
			if (helicopters[localPlayerId]) {
				moveHelicopter(helicopters[localPlayerId], true);
			}
		}
	}
}

function applyPlayerUpdate(view) {
	const count = view.getInt16(5);
	const seenIds = new Set();
	for (let i = 0; i < count; i++) {
		const offset = 7 + i * 25;
		const playerId = view.getInt32(offset);
		const x = view.getFloat32(offset + 4);
		const y = view.getFloat32(offset + 8);
		const superpower = view.getUint8(offset + 24);
		seenIds.add(playerId);
		const helicopter = helicopters[playerId] ?? createHelicopter(playerId);
		helicopter.sx = view.getFloat32(offset + 12);
		helicopter.sy = view.getFloat32(offset + 16);
		helicopter.shield.visible = superpower == Superpower.SHIELD;
		if (playerId == localPlayerId) {
			smoothPosition(helicopter, x, y);
		} else {
			helicopter.x = x;
			helicopter.y = y;
			helicopter.rotation = view.getFloat32(offset + 20);
			helicopter.superpower = superpower == 255 ? -1 : superpower;
			if (helicopter.shield.visible) {
				helicopter.shield.position.set(x, y);
			}
		}
	}
	for (const playerId of Object.keys(helicopters)) {
		if (playerId != 'ghost' && !seenIds.has(+playerId)) {
			removeHelicopter(playerId);
		}
	}
	const target = helicopters[localPlayerId] || helicopters[trackedPlayerId];
	updateOwnMinimapMarker(target);
	updateMinimapMarkers(target);
}

// Small corrections from the server are made in steps, larger ones at once.
function smoothPosition(helicopter, x, y) {
	const distanceSquared = (helicopter.x - x) ** 2 + (helicopter.y - y) ** 2;
	if (distanceSquared < 0.01 || distanceSquared > 1) {
		helicopter.x = x;
		helicopter.y = y;
	} else {
		const weight = 0.01 / distanceSquared;
		helicopter.x = weight * helicopter.x + (1 - weight) * x;
		helicopter.y = weight * helicopter.y + (1 - weight) * y;
	}
}

function handleClone(view) {
	const cloneId = view.getInt32(1);
	const ownerId = view.getInt32(5);
	assignedColors[cloneId] = getPlayerColor(ownerId);
	clones.add(cloneId);
	if (ownerId == localPlayerId) {
		localCloneId = cloneId;
	}
}

// Ids of the clones made by the superpower, which the minimap leaves out.
const clones = new Set();

// Shows organizers and spectators where the tracked player aims.
function handleAimMarker(view) {
	const angle = view.getFloat32(5);
	const distance = view.getFloat32(9);
	const isHighlighted = view.getUint8(13) > 0;
	const x = view.getFloat32(14);
	const y = view.getFloat32(18);
	const helicopter = helicopters[trackedPlayerId];
	if (!helicopter) {
		return;
	}
	const marker = new PIXI.Sprite(textures.shoot);
	marker.anchor.set(0.5);
	if (isFinite(x)) {
		marker.width = playerRadius * 0.2;
		marker.height = playerRadius * 0.2;
		marker.tint = 0x0000ff;
		marker.position.set(x, y);
	} else {
		marker.width = playerRadius * 0.1;
		marker.height = playerRadius * 0.1;
		marker.tint = 0xff0000;
		marker.position.set(
			helicopter.x + Math.cos(angle) * distance,
			helicopter.y + Math.sin(angle) * distance,
		);
	}
	helicopterLayer.addChild(marker);
	anime({
		targets: marker,
		alpha: 0,
		easing: 'linear',
		duration: 500,
		complete: () => {
			helicopterLayer.removeChild(marker);
		},
	});
	if (!helicopter.filters?.length) {
		helicopter.filters = [new PIXI.filters.ColorMatrixFilter()];
	}
	const [filter] = helicopter.filters;
	if (isHighlighted) {
		filter.brightness(2);
	} else {
		filter.reset();
	}
}

// ---------------------------------------------------------------------------
// Spectating
// ---------------------------------------------------------------------------

function isSpectating() {
	return !helicopters[localPlayerId] || !!spectatePosition || !!trackedPlayerId;
}

function handleTrackedPlayer(view) {
	trackedPlayerId = view.getInt32(1);
	if (gameMode == GameMode.DEFUSE && !spectatePosition) {
		spectateRound();
	} else if (gameMode == GameMode.DUEL && trackedPlayerId != 0) {
		if (helicopters[localPlayerId]) {
			helicopters[localPlayerId].visible = false;
		}
		leaveLobby();
		showElement('spectate-1v1-ui');
	}
	if (
		isTourneyOrganizer &&
		followLeaderInterval &&
		isAdminSpectator &&
		trackedPlayerId == 0
	) {
		setTimeout(() => {
			sendAdminCommand(AdminCommand.NEXT_PLAYER);
		}, 3000);
	}
}

// Without a player: the next or previous one
function spectatePlayer(playerId = 0, isPrevious = false) {
	const packet = createPacket(ClientMessage.SPECTATE, playerId ? 6 : 2);
	packet.setUint8(1, isPrevious ? 1 : 0);
	if (playerId) {
		packet.setInt32(2, playerId);
	}
	socket.send(packet.buffer);
}

function spectateInDefuse() {
	hideElement('respawn-gm2');
	showAlert(
		`${isMobile ? 'Tap' : 'Click'} anywhere to spectate next player`,
		10000,
	);
}

function spectate() {
	if (gameMode == GameMode.DEFUSE) {
		spectateInDefuse();
	} else {
		hideElement('respawn');
	}
}

// For players who join a defuse game in the middle of a round
function spectateRound() {
	spectatePosition = helicopters[localPlayerId].position;
	deathTurn = -1000;
	helicopters[localPlayerId].visible = false;
	roundsPlayed = -1;
	hideElement('buy-screen');
	showAlert('You are spectating until end of round', 10000);
	spectateHintTimeout = setTimeout(() => {
		if (roundState == RoundState.PLAYING) {
			showAlert(
				`${isMobile ? 'Tap' : 'Click'} anywhere to spectate next teammate`,
				10000,
			);
		}
		spectateHintTimeout = null;
	}, 10000);
}

let spectateHintTimeout;

// ---------------------------------------------------------------------------
// Dots, lines and zones
// ---------------------------------------------------------------------------

function handleDotBatch(view) {
	const count = view.getInt16(1);
	for (let i = 0; i < count; i++) {
		const offset = 3 + i * 26;
		const owner = view.getInt32(offset + 4);
		const dot = readDot(view, offset, getDotTextureName(owner));
		if (dot && dotGrid) {
			dotGrid.add(dot, dot.position);
		}
	}
}

// Unlike dots from a batch, a new one is not in the grid and has the normal texture in
// color blind mode, too. The live client does the same.
function handleDotAdded(view) {
	readDot(view, 1, 'dot1');
}

// Returns nothing for a dot that is there already.
function readDot(view, offset, textureName) {
	const dotId = view.getInt32(offset);
	if (dots[dotId]) {
		return;
	}
	const dot = new PIXI.Sprite(textures[textureName]);
	dot.dotId = dotId;
	dot.owner = view.getInt32(offset + 4);
	dot.x = view.getFloat32(offset + 8);
	dot.y = view.getFloat32(offset + 12);
	dot.hp = view.getUint8(offset + 16);
	dot.maxHP = view.getUint8(offset + 17);
	const shieldPercent = view.getFloat32(offset + 18);
	dot.creationTurn = view.getInt32(offset + 22);
	dot.width = dotRadius * 2;
	dot.height = dotRadius * 2;
	dot.size = dotRadius;
	dot.anchor.set(0.5);
	dot.tint = getOwnerColor(dot.owner);
	if (
		isKothMap &&
		dot.owner == MAP_OWNER &&
		isInKothArea(dot) &&
		textures['tower-kh']
	) {
		dot.texture = textures['tower-kh'];
		dot.tint = KOTH_COLOR;
	}
	dot.lines = [];
	dotLayer.addChild(dot);
	dots[dotId] = dot;
	if (dot.hp != dot.maxHP) {
		showHealthBar(dot);
	}
	if (shieldPercent > 0) {
		addDotShield(dot, shieldPercent);
	}
	return dot;
}

function getDotTextureName(owner) {
	return !isCreeperMode && isMarkedAsEnemy(owner) ? 'dot1-enemy' : 'dot1';
}

function handleLineBatch(view) {
	const count = view.getInt16(1);
	for (let i = 0; i < count; i++) {
		readLine(view, 3 + i * 24, count < 20);
	}
}

function handleLineAdded(view) {
	readLine(view, 1, true);
}

function readLine(view, offset, fadesIn) {
	const lineId = view.getInt32(offset);
	const dot1Id = view.getInt32(offset + 8);
	const dot2Id = view.getInt32(offset + 12);
	const dot1 = dots[dot1Id];
	const dot2 = dots[dot2Id];
	if (!dot1) {
		console.error('could not find dot', dot1Id);
	}
	if (!dot2) {
		console.error('could not find dot', dot2Id);
	}
	if (lines[lineId]) {
		return;
	}
	const line = createLine(dot1, dot2);
	line.lineId = lineId;
	line.owner = view.getInt32(offset + 4);
	line.leftZoneId = view.getInt32(offset + 16);
	line.rightZoneId = view.getInt32(offset + 20);
	line.tint = getOwnerColor(line.owner);
	if (isKothMap && dot1.tint == KOTH_COLOR) {
		line.tint = KOTH_COLOR;
	}
	lineLayer.addChild(line);
	lines[lineId] = line;
	if (lineGrid) {
		lineGrid.addLine(line, dot1.position, dot2.position);
	}
	if (fadesIn) {
		line.alpha = 0;
		anime({ targets: line, alpha: 1, duration: 250, easing: 'linear' });
	}
}

function createLine(dot1, dot2) {
	const line = new PIXI.Sprite(textures['wall-line']);
	line.dot1 = dot1;
	line.dot2 = dot2;
	line.rotation = Math.atan2(dot2.y - dot1.y, dot2.x - dot1.x);
	line.x = (dot1.x + dot2.x) / 2;
	line.y = (dot1.y + dot2.y) / 2;
	line.anchor.set(0.5);
	line.height = lineThickness;
	line.width =
		Math.sqrt((dot2.x - dot1.x) ** 2 + (dot2.y - dot1.y) ** 2) -
		(dot1.size + dot2.size) * 0.9;
	dot1.lines.push(line);
	dot2.lines.push(line);
	return line;
}

function handleZoneBatch(view) {
	let offset = 1;
	const readCount = () => {
		const count = view.getInt16(offset);
		offset += 2;
		return count;
	};
	const onCaptured = (zone) => {
		const points = Math.floor(zone.areaScore / 4);
		if (zonesCaptured <= 10 || points >= 200) {
			showZonePoints(zone, points);
		}
	};
	for (let count = readCount(); count > 0; count--) {
		offset = readZone(view, offset, false, false);
	}
	for (let count = readCount(); count > 0; count--) {
		offset = readZone(view, offset, false, true, onCaptured);
	}
	for (let count = readCount(); count > 0; count--) {
		const isNew = view.getUint8(offset) == 0;
		offset = readZone(view, offset + 1, true, isNew, onCaptured);
	}
}

function handleZoneAdded(view, isNew) {
	const lineCount = view.getInt16(13);
	const isSimplified = view.byteLength > 15 + lineCount * 5;
	readZone(view, 1, isSimplified, isNew, (zone) => {
		const points = Math.ceil(zone.areaScore / 4);
		if (zonesCaptured <= 5 || points >= 50) {
			showZonePoints(zone, points);
		}
	});
}

// Returns the offset of what comes next. The server sends large zones in a simplified
// form: with the dots that are needed to draw the part of them around the player.
// onCaptured is called with a new zone of the local player.
function readZone(view, offset, isSimplified, isNew, onCaptured) {
	const zoneId = view.getInt32(offset);
	const owner = view.getInt32(offset + 4);
	const areaScore = view.getFloat32(offset + 8);
	const lineCount = view.getInt16(offset + 12);
	offset += 14;
	if (isSimplified && zones[zoneId]) {
		const previous = zones[zoneId];
		for (const line of previous.linePath) {
			unlinkZone(line, previous);
		}
		zoneLayer.removeChild(previous);
		delete zones[zoneId];
	}
	if (zones[zoneId]) {
		return offset + lineCount * 5;
	}

	const linePath = [];
	for (let i = 0; i < lineCount; i++) {
		const lineId = view.getInt32(offset);
		const isLeftZone = view.getUint8(offset + 4) == 0;
		offset += 5;
		const line = lines[lineId];
		if (!line) {
			console.error(`new zone: line not found: ${lineId}`);
			continue;
		}
		linePath.push(line);
		if (isLeftZone) {
			line.leftZoneId = zoneId;
		} else {
			line.rightZoneId = zoneId;
		}
	}

	let dotPath;
	if (isSimplified) {
		dotPath = [];
		const dotCount = view.getInt16(offset);
		offset += 2;
		for (let i = 0; i < dotCount; i++) {
			const dotId = view.getInt32(offset);
			offset += 4;
			if (dots[dotId]) {
				dotPath.push(dots[dotId]);
			} else {
				console.error(`new simplified zone: dot not found: ${dotId}`);
			}
		}
	} else {
		dotPath = getDotPath(linePath);
	}
	let polygon = dotPath.flatMap((dot) => [dot.x, dot.y]);
	if (isSimplified && view.byteLength >= offset + 16) {
		polygon = clipPolygon(polygon, {
			minX: view.getFloat32(offset),
			maxX: view.getFloat32(offset + 4),
			minY: view.getFloat32(offset + 8),
			maxY: view.getFloat32(offset + 12),
		});
		offset += 16;
	}

	const zone = new PIXI.Graphics();
	zone.zoneId = zoneId;
	zone.owner = owner;
	zone.areaScore = areaScore;
	zone.linePath = linePath;
	zone.simplified = isSimplified;
	if (isSimplified) {
		zone.simplifiedDotPath = dotPath;
	}
	let color = getOwnerColor(owner);
	if (isKothMap && linePath[0]?.tint == KOTH_COLOR) {
		color = KOTH_COLOR;
	}
	zone.beginFill(color, 0.5);
	zone.drawPolygon(polygon);
	zone.endFill();
	zoneLayer.addChild(zone);
	zones[zoneId] = zone;
	if (isNew) {
		if (owner == localPlayerId) {
			zonesCaptured++;
			onCaptured(zone);
		}
		zone.alpha = 0;
		anime({ targets: zone, alpha: 1, duration: 250, easing: 'linear' });
	}
	return offset;
}

function showZonePoints(zone, points) {
	const [line] = zone.linePath;
	showFloatingText(line.x, line.y, `+${points}`);
}

// The dots along a closed path of lines
function getDotPath(linePath) {
	if (linePath.length < 2) {
		return [];
	}
	const [first, second] = linePath;
	const isShared = (dot) => dot == first.dot1 || dot == first.dot2;
	const sharedDot = [second.dot1, second.dot2].find(isShared);
	const dotPath = [
		first.dot1 == sharedDot ? first.dot2 : first.dot1,
		sharedDot,
	];
	let nextDot = second.dot1 == sharedDot ? second.dot2 : second.dot1;
	for (const line of linePath.slice(2)) {
		dotPath.push(nextDot);
		nextDot = line.dot1 != nextDot ? line.dot1 : line.dot2;
	}
	return dotPath.filter(Boolean);
}

function handleActiveDot(view) {
	const dotId = view.getInt32(1);
	if (dotId == 0) {
		activeDot = null;
		previewLine.visible = false;
	} else {
		activeDot = dots[dotId];
	}
}

let activeDot = null;

function handleZoneRemoved(view, isSilent) {
	const zone = zones[view.getInt32(1)];
	if (zone) {
		removeZone(zone, isSilent);
	}
}

function removeZone(zone, isSilent = false) {
	delete zones[zone.zoneId];
	fadeOut(zone);
	const blastedDots = new Set();
	for (const line of zone.linePath) {
		unlinkZone(line, zone);
		if (!isSilent) {
			for (const dot of removeShields(line)) {
				blastedDots.add(dot);
			}
		}
		if (
			!zones[line.leftZoneId] &&
			!zones[line.rightZoneId] &&
			!isMapEditor &&
			isDotOutOfView(line.dot1) &&
			isDotOutOfView(line.dot2)
		) {
			removeLine(line);
			removeDotIfUnused(line.dot1);
			removeDotIfUnused(line.dot2);
		}
	}
	for (const dot of blastedDots) {
		if (dots[dot.dotId]) {
			playShieldBlast(dot);
		}
	}
}

function unlinkZone(line, zone) {
	if (line.leftZoneId == zone.zoneId) {
		line.leftZoneId = 0;
	}
	if (line.rightZoneId == zone.zoneId) {
		line.rightZoneId = 0;
	}
}

function isDotInZone(dot) {
	return dot.lines.some(
		(line) => zones[line.leftZoneId] || zones[line.rightZoneId],
	);
}

// Farther away than the server sends the map
function isDotOutOfView(dot) {
	const center =
		helicopters[localPlayerId] ||
		helicopters[trackedPlayerId] ||
		spectatePosition;
	if (!center) {
		console.log(
			'Unkown current position in isDotOutOfView',
			localPlayerId,
			trackedPlayerId,
		);
		return true;
	}
	const toCell = (value) => Math.floor(value / viewCellSize);
	const columns = Math.ceil(viewWidth / 2 / viewCellSize);
	const rows = Math.ceil(viewHeight / 2 / viewCellSize);
	return (
		Math.abs(toCell(dot.x) - toCell(center.x)) > columns ||
		Math.abs(toCell(dot.y) - toCell(center.y)) > rows
	);
}

function handleDotDestroyed(view) {
	const dot = dots[view.getInt32(1)];
	const bulletId = view.getInt32(5);
	const bullet = bullets[bulletId];
	if (dot) {
		removeDot(dot);
		showDotExplosion(dot.owner, dot.x, dot.y, bullet);
		for (const line of dot.lines) {
			forgetLine(line);
			fadeOut(line);
			for (const zoneId of [line.leftZoneId, line.rightZoneId]) {
				if (zones[zoneId]) {
					removeZone(zones[zoneId]);
				}
			}
			const otherDot = line.dot1 == dot ? line.dot2 : line.dot1;
			removeItem(otherDot.lines, line);
			removeDotIfUnused(otherDot);
		}
	} else if (view.byteLength >= 21) {
		// A dot too far away to be known here
		showDotExplosion(
			view.getInt32(9),
			view.getFloat32(13),
			view.getFloat32(17),
			bullet,
		);
	}
	if (bullet) {
		removeBullet(bulletId);
		if (
			bullet.creator == localPlayerId &&
			gamesPlayed < 3 &&
			dot &&
			++dotsDestroyed <= 10
		) {
			showFloatingText(dot.x, dot.y, '+10');
		}
	}
}

function handleTerritoryRemoved(view) {
	removeTerritory(view.getInt32(1));
}

function removeTerritory(owner) {
	const isOwned = (item) => item.owner == owner;
	for (const zone of Object.values(zones).filter(isOwned)) {
		delete zones[zone.zoneId];
		fadeOut(zone);
	}
	for (const line of Object.values(lines).filter(isOwned)) {
		forgetLine(line);
		fadeOut(line);
	}
	for (const dot of Object.values(dots).filter(isOwned)) {
		forgetDot(dot);
		fadeOut(dot);
	}
}

// Forgets everything on one side of a line, as the player has moved away from it.
function unloadArea(view, isHorizontal, isUpperSide) {
	const limit = view.getFloat32(1);
	const isOutside = ({ x, y }) => {
		const value = isHorizontal ? x : y;
		return isUpperSide ? value >= limit : value < limit;
	};
	const isLineOutside = (line) => isOutside(line.dot1) && isOutside(line.dot2);
	for (const zone of Object.values(zones)) {
		const isZoneOutside = zone.simplified
			? zone.simplifiedDotPath.every(isOutside)
			: zone.linePath.every(isLineOutside);
		if (isZoneOutside) {
			delete zones[zone.zoneId];
			zoneLayer.removeChild(zone);
			for (const line of zone.linePath) {
				unlinkZone(line, zone);
				removeShields(line);
			}
		}
	}
	for (const line of Object.values(lines)) {
		if (
			!zones[line.leftZoneId] &&
			!zones[line.rightZoneId] &&
			isLineOutside(line)
		) {
			removeLine(line);
		}
	}
	for (const dot of Object.values(dots)) {
		if (dot.lines.length == 0 && isOutside(dot)) {
			removeDot(dot);
		}
		for (const line of dot.lines) {
			if (!lines[line.lineId]) {
				console.error('dot has removed line', dot.dotId, dot, line.lineId);
			}
		}
	}
}

// The line may still be on the screen to fade out.
function forgetLine(line) {
	delete lines[line.lineId];
	if (lineGrid) {
		lineGrid.removeLine(line, line.dot1.position, line.dot2.position);
	}
}

function removeLine(line) {
	lineLayer.removeChild(line);
	forgetLine(line);
	removeItem(line.dot1.lines, line);
	removeItem(line.dot2.lines, line);
}

// The dot may still be on the screen to fade out.
function forgetDot(dot) {
	delete dots[dot.dotId];
	if (dotGrid) {
		dotGrid.remove(dot, dot.position);
	}
	if (dot.healthBar) {
		overlayLayer.removeChild(dot.healthBar);
	}
	if (dot.shield) {
		dotLayer.removeChild(dot.shield);
	}
}

function removeDot(dot) {
	dotLayer.removeChild(dot);
	forgetDot(dot);
}

function removeDotIfUnused(dot) {
	if (dot.lines.length == 0 && isDotOutOfView(dot)) {
		removeDot(dot);
	}
}

function fadeOut(sprite) {
	anime({
		targets: sprite,
		alpha: 0,
		duration: 250,
		easing: 'linear',
		complete: () => {
			sprite.parent?.removeChild(sprite);
		},
	});
}

function addDotShield(dot, appearPercent) {
	const shield = new PIXI.Sprite(textures.shield);
	shield.x = dot.x;
	shield.y = dot.y;
	shield.width = dot.width * SHIELD_SCALE;
	shield.height = dot.height * SHIELD_SCALE;
	shield.anchor.set(0.5);
	shield.tint = getOwnerColor(dot.owner);
	shield.lastAppearTurn = -1000;
	shield.appearPercent = appearPercent;
	shield.state = ShieldState.OFF;
	shield.alpha = 0;
	dotLayer.addChild(shield);
	dot.shield = shield;
}

// The shield of a dot in a zone is on for a part of every period.
// "lastDot" is the last one of the map. The end of the animation looks at that instead
// of this one, as in the live client.
function updateShield(dot, lastDot) {
	const { shield } = dot;
	if (
		shield.state == ShieldState.OFF &&
		shield.lastAppearTurn <= currentTurn - SHIELD_PERIOD &&
		isDotInZone(dot)
	) {
		shield.width = dotRadius * 2 * SHIELD_SCALE;
		shield.height = dotRadius * 2 * SHIELD_SCALE;
		if (dot.dotBlastAnim) {
			dot.dotBlastAnim.pause();
			dot.dotBlastAnim = null;
		}
		if (isLowFrameRate) {
			shield.alpha = 1;
		} else {
			dot.shieldAppearAnim = anime({
				targets: shield,
				alpha: 1,
				duration: 250,
				easing: 'linear',
				complete: () => {
					if (shield.state == ShieldState.OFF && !lastDot.dotBlastAnim) {
						shield.alpha = 0;
					}
					lastDot.shieldAppearAnim = null;
				},
			});
		}
		shield.state = ShieldState.ON;
		const periods = Math.floor(
			(currentTurn - dot.creationTurn) / SHIELD_PERIOD,
		);
		shield.lastAppearTurn = dot.creationTurn + periods * SHIELD_PERIOD;
	}
	if (
		shield.state == ShieldState.ON &&
		shield.appearPercent < 1 &&
		currentTurn >= shield.lastAppearTurn + shield.appearPercent * SHIELD_PERIOD
	) {
		if (isLowFrameRate) {
			shield.alpha = 0;
		} else {
			anime({ targets: shield, alpha: 0, duration: 250, easing: 'linear' });
		}
		shield.state = ShieldState.OFF;
	}
}

// Turns off the shields at the ends of a line that no longer belongs to a zone.
// Returns the dots that had one.
function removeShields(line) {
	if (line.leftZoneId || line.rightZoneId) {
		return [];
	}
	const dotsWithShield = [line.dot1, line.dot2].filter(
		(dot) => dot.shield && !isDotInZone(dot),
	);
	for (const dot of dotsWithShield) {
		dot.shield.state = ShieldState.OFF;
		dot.shield.alpha = 0;
	}
	return dotsWithShield;
}

function playShieldBlast(dot) {
	if (dot.shieldAppearAnim) {
		try {
			dot.shieldAppearAnim.pause();
		} catch {}
		dot.shieldAppearAnim = null;
	}
	dot.shield.alpha = 1;
	const size = dot.shield.width;
	dot.dotBlastAnim = anime({
		targets: dot.shield,
		width: [size, size * 1.5],
		height: [size, size * 1.5],
		alpha: 0,
		duration: 300,
		easing: 'linear',
		complete: () => {
			dot.shield.width = size;
			dot.shield.height = size;
			dot.dotBlastAnim = null;
		},
	});
}

function handleDotHit(view) {
	const dot = dots[view.getInt32(1)];
	removeBullet(view.getInt32(5));
	if (dot) {
		dot.hp -= 1;
		showHealthBar(dot);
	}
}

// Also tells that a dot gets a shield.
function handleDotRepaired(view) {
	const dot = dots[view.getInt32(1)];
	if (!dot) {
		return;
	}
	if (view.byteLength >= 10) {
		dot.maxHP = view.getUint8(5);
		const shieldPercent = view.getFloat32(6);
		if (!dot.shield) {
			addDotShield(dot, shieldPercent);
		}
		dot.shield.appearPercent = shieldPercent;
		dot.shield.lastAppearTurn = -1000;
		dot.shield.state = ShieldState.OFF;
		dot.shield.alpha = 0;
	}
	dot.hp = dot.maxHP;
	if (dot.healthBar) {
		overlayLayer.removeChild(dot.healthBar);
		delete dot.healthBar;
	}
}

function createHealthBar(dot) {
	const width = dotRadius * 4;
	const addBar = (color) => {
		const bar = new PIXI.Graphics();
		bar.beginFill(color);
		bar.drawRoundedRect(0, 0, width, dotRadius, dotRadius / 4);
		bar.endFill();
		healthBar.addChild(bar);
		return bar;
	};
	const healthBar = new PIXI.Container();
	addBar(0x008000);
	healthBar.outer = addBar(0x00ff00);
	healthBar.position.set(dot.x - healthBar.width / 2, dot.y + dotRadius * 1.5);
	return healthBar;
}

function showHealthBar(dot) {
	if (!dot.healthBar) {
		dot.healthBar = createHealthBar(dot);
		overlayLayer.addChild(dot.healthBar);
	}
	dot.healthBar.outer.width = (dot.healthBar.width * dot.hp) / dot.maxHP;
}

// ---------------------------------------------------------------------------
// Bullets
// ---------------------------------------------------------------------------

function handleBullet(view) {
	const bulletId = view.getInt32(5);
	const bullet = bullets[bulletId] ?? createBullet(view, bulletId);
	bullet.initialTurn = view.getInt32(1);
	bullet.initialX = view.getFloat32(17);
	bullet.initialY = view.getFloat32(21);
	bullet.x = bullet.initialX;
	bullet.y = bullet.initialY;
	bullet.sx = view.getFloat32(25);
	bullet.sy = view.getFloat32(29);
	bullet.lifetime = view.getInt32(33);
	advanceBullet(bullet, currentTurn - bullet.initialTurn);
}

function createBullet(view, bulletId) {
	const owner = view.getInt32(9);
	const isEnemy = isMarkedAsEnemy(owner);
	const bullet = createSprite(
		textures[isEnemy ? 'shoot-enemy' : 'shoot'],
		bulletRadius * 2,
	);
	bullet.owner = owner;
	bullet.creator = view.getInt32(13);
	bullet.tint = shadeColor(getOwnerColor(owner), isEnemy ? 0 : -0.2);
	bullet.shootId = bulletId;
	bulletLayer.addChild(bullet);
	bullets[bulletId] = bullet;
	return bullet;
}

function handleBulletRemoved(view) {
	removeBullet(view.getInt32(1));
}

function removeBullet(bulletId) {
	const bullet = bullets[bulletId];
	if (bullet) {
		delete bullets[bulletId];
		bulletLayer.removeChild(bullet);
	}
}

function advanceBullets(turns) {
	for (const bulletId in bullets) {
		advanceBullet(bullets[bulletId], turns);
	}
}

function advanceBullet(bullet, turns) {
	if (currentTurn + turns <= bullet.initialTurn) {
		bullet.x = bullet.initialX;
		bullet.y = bullet.initialY;
		return;
	}
	bullet.lifetime -= turns;
	bullet.x += (bullet.sx / 60) * turns;
	bullet.y += (bullet.sy / 60) * turns;
}

// One turn (1/60 second) of all bullets
function moveBullets() {
	for (const [bulletId, bullet] of Object.entries(bullets)) {
		bullet.lifetime--;
		if (bullet.lifetime <= 0) {
			removeBullet(bulletId);
			continue;
		}
		bullet.lastPosition = bullet.position.cpy();
		bullet.x += bullet.sx / 60;
		bullet.y += bullet.sy / 60;
		if (!bullet.endoflife && bullet.lifetime <= 20) {
			bullet.endoflife = true;
			anime({
				targets: bullet,
				alpha: 0,
				width: bullet.width * 1.25,
				height: bullet.height * 1.25,
				duration: 1000 / 3,
				easing: 'easeInCubic',
			});
		}
	}
	for (const bullet of Object.values(bullets)) {
		const isEnemy = (item) => item.owner != bullet.owner;
		if (bullet.initialTurn < currentTurn) {
			getDotsNear(bullet.position, 0).some(
				(dot) => isEnemy(dot) && bounceOffShield(bullet, dot),
			);
		}
		getLinesNear(bullet.position, 0).some(
			(line) => isEnemy(line) && bounceOffLine(bullet, line),
		);
	}
}

// Returns whether the bullet hit the shield of the dot.
function bounceOffShield(bullet, dot) {
	const { position, lastPosition } = bullet;
	const radius = dotRadius + bulletRadius;
	if (
		dot.shield?.state != ShieldState.ON ||
		!lastPosition ||
		!(position.dst(dot.position) < radius)
	) {
		return false;
	}
	const intersection = getCircleSegmentIntersection(
		lastPosition,
		position,
		dot.position,
		radius,
	);
	if (!intersection) {
		return false;
	}
	const normal = dot.position.cpy().sub(intersection).nor();
	const direction = reflect(position.cpy().sub(lastPosition), normal).nor();
	const distanceLeft = intersection.dst(position);
	position.set(intersection.x, intersection.y);
	position.add(direction.scl(distanceLeft));
	turnBullet(bullet, direction);
	return true;
}

// Returns whether the bullet hit the line and came from that side.
function bounceOffLine(bullet, line) {
	const { position, lastPosition } = bullet;
	const start = line.dot1.position;
	const end = line.dot2.position;
	const fraction = projectOnLine(start, end, position);
	if (!lastPosition || !(fraction >= 0 && fraction <= 1)) {
		return false;
	}
	const closest = getPointOnLine(start, end, fraction);
	const distance = closest.dst(position);
	if (distance >= bulletRadius) {
		return false;
	}
	const movement = position.cpy().sub(lastPosition);
	const normal = position.cpy().sub(closest).nor();
	const side = Math.sign(getSideOfLine(position, start, end));
	const lastSide = Math.sign(getSideOfLine(lastPosition, start, end));
	if (side != lastSide) {
		normal.scl(-1); // It is already on the other side.
	}
	if (movement.dot(normal) >= 0) {
		return false;
	}
	const lineNormal = end.cpy().sub(start).rotate90().nor();
	const direction = reflect(movement, lineNormal);
	position
		.sub(movement.scl(distance / dotRadius))
		.add(direction.cpy().scl(dotRadius - distance / dotRadius));
	turnBullet(bullet, direction);
	return true;
}

// Changes only the direction of a bullet, not its speed.
function turnBullet(bullet, direction) {
	const velocity = direction.cpy().nor().scl(getSpeed(bullet));
	bullet.sx = velocity.x;
	bullet.sy = velocity.y;
}

function getSpeed({ sx, sy }) {
	return Math.sqrt(sx * sx + sy * sy);
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

// Debris that flies in all directions, or with a velocity mostly in that one
function showExplosion(color, x, y, { count, size, distance, velocity }) {
	const velocityAngle = velocity && Math.atan2(velocity.y, velocity.x);
	for (let i = 0; i < count; i++) {
		const debris = new PIXI.Sprite(textures.debris);
		debris.tint = color;
		debris.width = size;
		debris.height = (size / debris.texture.width) * debris.texture.height;
		const angle = velocityAngle
			? velocityAngle + Math.random() * Math.PI - Math.PI / 2
			: Math.random() * Math.PI * 2;
		const travel = Math.random() * playerRadius * distance;
		const spin = (Math.random() * Math.PI) / 4;
		debris.x = x + Math.cos(angle) * playerRadius * 0.25;
		debris.y = y + Math.sin(angle) * playerRadius * 0.25;
		debris.rotation = Math.random() * Math.PI * 2;
		helicopterLayer.addChild(debris);
		anime({
			targets: debris,
			x: x + Math.cos(angle) * travel + (velocity?.x ?? 0),
			y: y + Math.sin(angle) * travel + (velocity?.y ?? 0),
			rotation: debris.rotation + spin,
			alpha: 0,
			duration: 2000,
			easing: 'easeOutQuart',
			complete: () => {
				helicopterLayer.removeChild(debris);
			},
		});
	}
}

function showDotExplosion(owner, x, y, bullet) {
	showExplosion(getOwnerColor(owner), x, y, {
		count: 6,
		size: dotRadius,
		distance: 2,
		velocity: bullet && { x: bullet.sx * 0.25, y: bullet.sy * 0.25 },
	});
}

function showBlast(x, y, radius) {
	const blast = new PIXI.Sprite(textures['death-blast'] || textures.shoot);
	blast.position.set(x, y);
	blast.anchor.set(0.5);
	blast.tint = 0xff6c19;
	overlayLayer.addChild(blast);
	anime({
		targets: blast,
		alpha: [1, 0],
		width: [0, radius * 2 * 1.2],
		height: [0, radius * 2 * 1.2],
		duration: 500,
		easing: 'linear',
		complete: () => {
			overlayLayer.removeChild(blast);
		},
	});
}

// Something a player throws: flies from one point to another in 1.5 seconds.
function throwSprite(view, textureName, size, onLanded) {
	const sprite = createSprite(textures[textureName], size);
	sprite.position.set(view.getFloat32(5), view.getFloat32(9));
	bulletLayer.addChild(sprite);
	anime({
		targets: sprite,
		duration: 1500,
		x: view.getFloat32(13),
		y: view.getFloat32(17),
		rotation: Math.PI * 2,
		easing: 'easeOutCubic',
		complete: () => onLanded(sprite),
	});
	return sprite;
}

function explodeSoon(sprite) {
	setTimeout(() => {
		bulletLayer.removeChild(sprite);
		showBlast(sprite.x, sprite.y, 6);
	}, 1400);
}

function handleGrenade(view) {
	const grenade = throwSprite(view, 'grenade', playerRadius, explodeSoon);
	grenade.tint = getPlayerColor(view.getInt32(1));
}

function handleFlashbang(view) {
	const playerId = view.getInt32(1);
	const isHarmless =
		playerId == localPlayerId ||
		(gameMode == GameMode.TEAM && playerTeams[playerId] == localTeam) ||
		spectatePosition;
	throwSprite(view, 'flashbang', playerRadius * 0.75, (flashbang) => {
		bulletLayer.removeChild(flashbang);
		anime({
			targets: world,
			alpha: [isHarmless ? 0.5 : 0, 1],
			easing: 'easeInQuint',
			duration: 5000,
		});
	});
}

anime.easings.flashbangCurve = (progress) =>
	progress < 0.5
		? anime.easings.easeInQuad(progress * 2) / 2
		: anime.easings.easeInQuad((0.5 - (progress - 0.5)) * 2) + 0.5;

function handleEmp(view) {
	throwSprite(view, 'emp', playerRadius * 0.75, explodeSoon);
}

function createPortal(textureName, x, y) {
	const portal = createSprite(textures[textureName], playerRadius * 2);
	portal.position.set(x, y);
	return portal;
}

// The player shrinks into one portal and grows out of the other one.
function handleTeleport(view) {
	const playerId = view.getInt32(1);
	const x = view.getFloat32(5);
	const y = view.getFloat32(9);
	const duration = superpowerDurations[Superpower.TELEPORT] * 500;
	const helicopter = helicopters[playerId];
	const entryPortal = createPortal(
		'portal1',
		helicopter ? helicopter.x : -10000,
		helicopter ? helicopter.y : -10000,
	);
	const exitPortal = createPortal('portal2', x, y);
	helicopterLayer.addChildAt(entryPortal, 0);
	helicopterLayer.addChildAt(exitPortal, 1);
	const scaleX = helicopter ? helicopter.scale.x : 1;
	const scaleY = helicopter ? helicopter.scale.y : 1;
	anime({
		targets: helicopter ? helicopter.scale : { x: 1, y: 1 },
		x: 0,
		y: 0,
		easing: 'easeInCubic',
		duration,
		complete: () => {
			helicopterLayer.removeChild(entryPortal);
			if (!helicopters[playerId]) {
				helicopterLayer.removeChild(exitPortal);
				return;
			}
			helicopters[playerId].position.set(x, y);
			anime({
				targets: helicopters[playerId].scale,
				x: scaleX,
				y: scaleY,
				easing: 'easeOutCubic',
				duration,
				complete: () => {
					helicopterLayer.removeChild(exitPortal);
					helicopters[playerId]?.scale.set(1, 1);
				},
			});
		},
	});
}

let confetti;
let confettiInterval;

// Two fountains at the bottom of the screen
function startConfetti() {
	confetti = new PIXI.Container();
	const randomBetween = (min, max) => Math.random() * (max - min) + min;
	for (let i = 0; i < 300; i++) {
		const piece = new PIXI.Sprite(textures.confetti);
		const size = (window.innerHeight / 40) * randomBetween(0.66, 1.33);
		piece.size = size;
		piece.width = size;
		piece.height = size / 2;
		piece.x = window.innerWidth * (i < 150 ? 0.25 : 0.75);
		piece.y = window.innerHeight;
		const angle = randomBetween(
			-Math.PI / 2 - Math.PI / 8,
			-Math.PI / 2 + Math.PI / 8,
		);
		const speed = randomBetween(
			window.innerWidth * 0.05,
			window.innerWidth * 0.12,
		);
		piece.sx = Math.cos(angle) * speed;
		piece.sy = Math.sin(angle) * speed;
		piece.tint =
			(randomInteger(30, 255) << 16) +
			(randomInteger(30, 230) << 8) +
			randomInteger(30, 230);
		piece.density = Math.random() * 300 + 11;
		piece.tilt = Math.floor(Math.random() * 33) - 11;
		piece.tiltSpeed = Math.random() * 0.07 + 0.05;
		piece.tiltAngle = 0;
		piece.anchor.set(0.5);
		confetti.addChild(piece);
	}
	clearInterval(confettiInterval);
	confettiInterval = setInterval(() => {
		confetti.children.forEach((piece, i) => {
			piece.x += piece.sx;
			piece.y += piece.sy;
			piece.sx *= 0.9;
			piece.sy *= 0.9;
			piece.tiltAngle += piece.tiltSpeed;
			piece.y += (Math.cos(piece.density) + 3 + piece.size / 2) / 2;
			piece.tilt = Math.sin(piece.tiltAngle - i / 3) * 15;
			piece.rotation = piece.tilt / 30 + Math.PI / 2;
			piece.width =
				piece.size * (Math.abs(Math.sin(piece.tiltAngle)) * 0.8 + 0.2);
			piece.height =
				(piece.size / 2) * (Math.abs(Math.cos(piece.tiltAngle)) * 0.8 + 0.2);
		});
	}, 20);
}

// ---------------------------------------------------------------------------
// Superpowers
// ---------------------------------------------------------------------------

function handleSuperpowerCharge(view) {
	superpowerCharge = view.getFloat32(1);
	const wasActive = isSuperpowerActive;
	isSuperpowerActive = view.getUint8(5) == 1;
	renderSuperpowerLabel();
	if (
		!wasActive &&
		isSuperpowerActive &&
		selectedSuperpowerId != Superpower.FLASHBANG &&
		selectedSuperpowerId != Superpower.GRENADE
	) {
		anime({
			targets: '#superpower-fuel-value',
			width: ['100%', '0%'],
			easing: 'linear',
			duration: superpowerDurations[selectedSuperpowerId] * 1000,
		});
	}
}

function renderSuperpowerLabel() {
	const name = superpowerNames[selectedSuperpowerId];
	const keys = customKeyboardCommands.SUPERPOWER.slice(0, 2)
		.filter(isAssigned)
		.map(getBindingName)
		.join(' or ');
	let label;
	if (isSuperpowerActive) {
		label = `${name} active`;
	} else if (superpowerCharge < 100) {
		label = `Recharging ${name}...`;
	} else if (isMobile) {
		label = `${name} ready, double-tap`;
	} else {
		label = `${name} ready, press ${keys}`;
	}
	const labelElement = document.getElementById('superpower-label');
	if (labelElement.textContent != label) {
		labelElement.textContent = label;
	}
	const width = `${Math.min(100, superpowerCharge)}%`;
	const bar = document.getElementById('superpower-fuel-value');
	if (bar.style.width != width) {
		bar.style.width = width;
	}
}

function useSuperpower() {
	const packet = createPacket(ClientMessage.USE_SUPERPOWER, 9);
	packet.setFloat32(1, inputState.aimDirection);
	packet.setFloat32(5, inputState.aimDistance);
	socket.send(packet.buffer);
}

function selectSuperpower(superpowerId) {
	hideElement('choose-superpower');
	const packet = createPacket(ClientMessage.SELECT_SUPERPOWER, 2);
	packet.setUint8(1, superpowerId);
	socket.send(packet.buffer);
	selectedSuperpowerId = superpowerId;
	superpowerCharge = 0;
	showElement('superpower-fuel');
	window.event?.preventDefault();
}

// ---------------------------------------------------------------------------
// Levels and upgrades
// ---------------------------------------------------------------------------

let maxLevelReachedAt = 0;

function handleLevel(view) {
	const previousLevel = playerLevel;
	playerLevel = view.getUint8(1);
	levelProgress = view.getFloat32(2);
	upgradePointsToSpend = view.getUint8(6);
	let totalUpgrades = 0;
	for (let i = 0; i < upgrades.length; i++) {
		upgrades[i] = view.getUint8(7 + i);
		totalUpgrades += upgrades[i];
		showSkillLevel(i, upgrades[i]);
		document.getElementById(`skill-plus-${i}`).style.display =
			upgradePointsToSpend == 0 || upgrades[i] >= maxUpgrades[i]
				? 'none'
				: 'block';
		if (upgrades[i] != previousUpgrades[i]) {
			changedUpgradeIndices.push(i);
		}
		previousUpgrades[i] = upgrades[i];
	}
	document.getElementById('upgrade-points').innerHTML = upgradePointsToSpend;
	if (upgradePointsToSpend > 0) {
		showElement('upgrade-block');
		anime({
			targets: '#upgrade-block',
			easing: 'easeInQuad',
			left: '16px',
			duration: 250,
			complete: () => {
				if (upgradePointsToSpend <= 0) {
					document.getElementById('upgrade-block').style.left = '-264px';
					hideElement('upgrade-block');
				}
			},
		});
		if (totalUpgrades == 0) {
			askToRedoUpgrades();
		}
	}
	animateLevelBar(previousLevel);
	if (playerLevel > previousLevel && playerLevel >= 32) {
		showElement('hide-xp-block');
		maxLevelReachedAt = Date.now();
	} else if (previousLevel >= 32 && Date.now() - maxLevelReachedAt > MINUTE) {
		hideElement('xp-bar');
	}
}

// Fills the bar once for every level gained
function animateLevelBar(shownLevel) {
	const bar = document.getElementById('xp-value');
	const duration = 1000 / (playerLevel - shownLevel + 1);
	const getTargetProgress = () =>
		shownLevel == playerLevel ? levelProgress : 1;
	let targetProgress = getTargetProgress();
	const animateStep = () => {
		const animation = {
			targets: '#xp-value',
			width: [bar.style.width, `${targetProgress * 100}%`],
			easing: 'linear',
			duration,
		};
		if (shownLevel < playerLevel) {
			animation.complete = () => {
				if (shownLevel < playerLevel) {
					bar.style.width = '0%';
					shownLevel++;
					document.getElementById('level-value').innerHTML = shownLevel;
					targetProgress = getTargetProgress();
				}
				animateStep();
			};
		}
		anime(animation);
	};
	animateStep();
}

function showSkillLevel(index, level) {
	document.getElementById(`skill-bar-${index}`).innerHTML =
		'<span class="full"></span>'.repeat(level) +
		'<span></span>'.repeat(Math.max(0, maxUpgrades[index] - level));
}

function upgrade(index, isRedo = false) {
	const upgradeBlock = document.getElementById('upgrade-block');
	if (upgradeBlock.classList.contains('ask-redo') && !isRedo) {
		answerRedoUpgrades(false);
	}
	if (upgradePointsToSpend <= 0) {
		setTimeout(hideUpgradeBlock, 300);
		return;
	}
	const packet = createPacket(ClientMessage.UPGRADE, 2);
	packet.setUint8(1, index);
	socket.send(packet.buffer);
	if (upgrades[index] < maxUpgrades[index] && --upgradePointsToSpend <= 0) {
		anime({
			targets: '#upgrade-block',
			easing: 'easeInQuad',
			left: '-264px',
			duration: 250,
			complete: () => {
				if (upgradePointsToSpend <= 0) {
					hideUpgradeBlock();
				}
			},
		});
	}
	window.event?.preventDefault();
}

function hideUpgradeBlock() {
	document.getElementById('upgrade-block').style.left = '-264px';
	hideElement('upgrade-block');
}

// After a respawn: shows what the bars would look like with the same upgrades as last time.
function askToRedoUpgrades() {
	if (changedUpgradeIndices.length == 0) {
		return;
	}
	document.getElementById('upgrade-block').classList.add('ask-redo');
	const previewUpgrades = upgrades.map(() => 0);
	let pointsUsed = 0;
	for (const index of changedUpgradeIndices) {
		if (previewUpgrades[index] < maxUpgrades[index]) {
			previewUpgrades[index]++;
			pointsUsed++;
			if (pointsUsed >= upgradePointsToSpend) {
				break;
			}
		}
	}
	for (let i = 0; i < upgrades.length; i++) {
		hideElement(`skill-plus-${i}`);
		showSkillLevel(i, previewUpgrades[i]);
	}
}

function answerRedoUpgrades(isAccepted) {
	const upgradeIndices = changedUpgradeIndices;
	changedUpgradeIndices = [];
	if (isAccepted) {
		for (const index of upgradeIndices) {
			upgrade(index, true);
		}
	} else if (upgradePointsToSpend > 0) {
		for (let i = 0; i < upgrades.length; i++) {
			document.getElementById(`skill-plus-${i}`).style.display =
				upgrades[i] >= maxUpgrades[i] ? 'none' : 'block';
			showSkillLevel(i, upgrades[i]);
		}
	}
	document.getElementById('upgrade-block').classList.remove('ask-redo');
}

// ---------------------------------------------------------------------------
// Scores
// ---------------------------------------------------------------------------

function handleLeaderboard(view) {
	const playerCount = view.getInt16(1);
	const ownRank = view.getInt16(3);
	const ownPoints = view.getInt32(5);
	const ownArea = Math.max(0, view.getFloat32(9));
	const topCount = view.getUint8(21);
	const shownCount = isMobile ? Math.min(5, topCount) : topCount;
	let html = '';
	for (let i = 0; i < shownCount; i++) {
		const playerId = view.getInt32(22 + i * 8);
		const points = view.getInt32(26 + i * 8);
		const color = isTeamMode()
			? getTeamColor(playerTeams[playerId])
			: getPlayerColor(playerId);
		html += `<div class="lb-item${ownRank == i ? ' is-self' : ''}"><span class="color" style="background-color: ${toCssColor(color)}"></span><span class="rank">${i + 1}.</span><span class="player-name${i + 1 >= 10 ? ' l' : ''}">${escapeText(playerNames[playerId])}</span><span class="points">${points}</span></div>`;
	}
	document.getElementById('lb-top').innerHTML = html;
	document.getElementById('player-count').innerHTML = playerCount;
	document.getElementById('lb-player-rank').innerHTML =
		ownRank >= 0 ? ownRank + 1 : '-';
	document.getElementById('lb-player-points').innerHTML = ownPoints;
	// Below the list, unless the player is in it
	document.getElementById('lb-player-line').style.display =
		ownRank < (isMobile ? 5 : topCount) ? 'none' : 'block';
	if (!isAdminSpectator) {
		showMapControl((ownArea * 100) / mapArea);
	}
	if (gameMode != GameMode.DUEL) {
		document.getElementById('leaderboard-block').style.display =
			spectatePosition && !isAdminSpectator ? 'none' : 'block';
	}
}

let mapControlPercent = 0;

function showMapPercent(percent) {
	document.getElementById('map-control-value').innerHTML = formatPercent(
		percent > 99.9 ? 100 : percent,
	);
	document.getElementById('map-control-bar-value').style.width = `${percent}%`;
}

function showMapControl(percent) {
	if (gameMode != GameMode.TEAM) {
		showMapPercent(percent);
	}
	if (
		gameMode != GameMode.DEFUSE &&
		mapControlPercent < 80 &&
		percent >= 80 &&
		!isGameWon
	) {
		showAlert(capturePrompt, 20000);
	}
	mapControlPercent = percent;
}

function handleTeamPercentages(view) {
	const firstTeam = mapWallTeams >= 1 ? 2 : 1;
	const count = Math.floor((view.byteLength - 1) / 4);
	for (let i = 0; i < count; i++) {
		const percent = view.getFloat32(1 + i * 4);
		if (
			gameMode == GameMode.TEAM &&
			firstTeam + i == localTeam &&
			!isAdminSpectator
		) {
			showMapPercent(percent);
		}
		const bar = document.getElementById(
			`map-control-bar-team-${(mapWallTeams >= 1 ? 2 : 0) + i}`,
		);
		if (bar) {
			bar.style.width = `${percent}%`;
		}
	}
}

function createTeamBars(getId) {
	const firstTeam = mapWallTeams >= 1 ? 1 : 0; // The first color is that of the walls.
	let bars = '';
	for (let i = 0; i < teamCount; i++) {
		const color = darkenYellow(teamColors[i + firstTeam]);
		bars += `<div class="bar" id="${getId(i)}" style="background: linear-gradient(to bottom, ${toCssColor(color)}, ${toCssColor(shadeColor(color, 0.2))});"></div>`;
	}
	return bars;
}

function showTeamScoreBars() {
	const firstTeam = mapWallTeams >= 1 ? 1 : 0;
	document.getElementById('score-bars').innerHTML = createTeamBars((i) =>
		localTeam == i + 1 + firstTeam
			? 'map-control-bar-value'
			: `map-control-bar-team-${i + firstTeam * 2}`,
	);
}

function toggleTeamBars() {
	const xpBlock = document.getElementById('xp-block');
	toggleElement('xp-block');
	xpBlock.getElementsByClassName('xp-bar')[0].style.display = 'none';
	xpBlock.getElementsByClassName('text')[1].style.display = 'none';
	const firstTeam = mapWallTeams >= 1 ? 1 : 0;
	document.getElementById('score-bars').innerHTML = createTeamBars(
		(i) => `map-control-bar-team-${i + firstTeam}`,
	);
}

// The player who has 80% of the map, or 0
function handleDominantPlayer(view) {
	const playerId = view.getInt32(1);
	if (playerId == localPlayerId) {
		showAlert(capturePrompt, 20000, true);
	} else if (!spectatePosition) {
		if (playerId != 0) {
			showAlert(
				'A player reached 80%, your position is shown to them!',
				20000,
				true,
			);
		} else if (dominantPlayerId != 0) {
			showAlert('Your position is no longer being shown!', 5000, true);
		}
	}
	dominantPlayerId = playerId;
}

let dominantPlayerId = 0;
let isGameWon = false;

function handleGameWon(view) {
	if (gameMode == GameMode.DUEL) {
		document.getElementById('gm-1v1-result-title').innerHTML =
			getDuelResultTitle(view);
		return;
	}
	if (alertBanner.element?.textContent === capturePrompt) {
		alertBanner.hide();
	}
	document.getElementById('game-won')?.remove();
	isGameWon = true;
	const panel = document.createElement('div');
	panel.id = 'game-won';
	if (isDarkTheme) {
		panel.style.color = 'white';
	}
	document.body.appendChild(panel);
	const title = spectatePosition ? panel : addWinnerStats(panel);
	anime({
		targets: panel,
		delay: 1000,
		opacity: [0, 1],
		easing: 'linear',
		duration: 500,
	});
	let secondsLeft = Math.round(view.getInt32(1) / 60);
	setInterval(() => {
		secondsLeft--;
		title.innerHTML =
			(spectatePosition
				? 'Game has been won!'
				: 'Congratulations, You won the game !') +
			`<div class="sub"> (server will restart in ${secondsLeft} seconds...)</div>`;
	}, 1000);
	if (!spectatePosition) {
		startConfetti();
		setTimeout(() => {
			clearInterval(confettiInterval);
			confetti = null;
		}, 10000);
	}
}

function getDuelResultTitle(view) {
	const winnerId = view.getInt32(1);
	const loserId = view.getInt32(5);
	const isCancelled = view.byteLength >= 10 && view.getUint8(9) == 1;
	if (isCancelled) {
		return 'Match cancelled (opponent disconnected)';
	}
	if (winnerId == 0) {
		return 'No winner, rematch?';
	}
	return winnerId == localPlayerId
		? `You defeated ${escapeText(playerNames[loserId])}`
		: `You lost to ${escapeText(playerNames[winnerId])}`;
}

// Returns the element for the title.
function addWinnerStats(panel) {
	const title = document.createElement('div');
	panel.appendChild(title);

	const tableContainer = document.createElement('div');
	tableContainer.className = 'table-container';
	const table = document.createElement('table');
	const score = document.getElementById('lb-player-points').innerHTML;
	const mapControl = document.getElementById('map-control-value').innerHTML;
	table.innerHTML =
		`<tr><td class="stat">Score:</td><td class="value" >${score}</td></tr>` +
		`<tr><td class="stat">Map controlled:</td><td class="value">${mapControl}%</td></tr>` +
		`<tr><td class="stat">Time Alive:</td><td class="value">${formatTimeAlive()}</td></tr>` +
		`<tr><td class="stat">Kills:</td><td class="value">${kills}</td></tr>`;
	tableContainer.appendChild(table);
	panel.appendChild(tableContainer);

	const buttons = document.createElement('div');
	buttons.className = 'buttons';
	const addButton = (className, label, onClick) => {
		const button = document.createElement('button');
		button.type = 'button';
		button.className = className;
		button.innerHTML = label;
		button.addEventListener('click', onClick);
		buttons.appendChild(button);
	};
	addButton('back button', 'Keep playing', () => {
		tableContainer.style.display = 'none';
		buttons.style.display = 'none';
	});
	addButton('button homepage', 'Back to homepage', backToHomepage);
	panel.appendChild(buttons);
	return title;
}

function formatTimeAlive() {
	const secondsAlive = currentTurn / 60;
	const minutes = Math.floor(secondsAlive / 60);
	const seconds = Math.floor(secondsAlive % 60);
	return `${minutes > 0 ? `${minutes} min. ` : ''}${seconds} s`;
}

function handleDeathStats(view) {
	// Byte 1 is not used, and the rest was the coins of the player's account.
	const maxArea = view.getFloat32(2);
	const maxScore = view.getFloat32(6);
	if (gameMode == GameMode.DEFUSE) {
		return;
	}
	const label = document.getElementById('respawn-max-control-label');
	if (gameMode == GameMode.TEAM && label) {
		label.innerHTML = 'Territory  built by you: ';
	}
	document.getElementById('respawn-max-control').innerHTML = formatPercent(
		(maxArea * 100) / mapArea,
	);
	document.getElementById('respawn-max-score').innerHTML = Math.floor(maxScore);
	document.getElementById('respawn-panel-earnings').style.display =
		'table-cell';
}

// ---------------------------------------------------------------------------
// Minimap
// ---------------------------------------------------------------------------

function setUpMinimap() {
	const minimap = document.getElementById('minimap');
	const { width, height } = getMinimapSize(MINIMAP_SIZE);
	minimapCanvas.width = width;
	minimapCanvas.height = height;
	minimap.style.width = `${width}px`;
	minimap.style.height = `${height}px`;
	// Also cleared, as the map before may have had another shape.
	minimap.style.clipPath =
		mapShape == MapShape.HEXAGON
			? 'polygon(0 50%, 25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%)'
			: '';
	minimap.style.borderRadius = mapShape == MapShape.CIRCLE ? '50%' : '';
	if (gameMode == GameMode.DEFUSE) {
		let targetPositions = document.getElementById('minimap-target-positions');
		if (!targetPositions) {
			targetPositions = document.createElement('div');
			targetPositions.id = 'minimap-target-positions';
			minimap.insertBefore(
				targetPositions,
				document.getElementById('minimap-team-positions'),
			);
		}
		targetPositions.innerHTML = '';
	}
	resetMinimap();
	if (gameMode != GameMode.DUEL) {
		showElement('minimap');
	}
	if (isMobile) {
		minimap.style.right = 'unset';
		minimap.style.left = '4px';
		minimap.style.transformOrigin = 'bottom left';
		const chatButton = document.getElementById('chat-button');
		if (isTeamMode() && chatButton) {
			chatButton.style.display = 'inline-block';
		}
	}
}

function getMinimapSize(maxSize) {
	let width = maxSize;
	let height = maxSize;
	if (mapWidth > mapHeight) {
		height = Math.ceil((maxSize / mapWidth) * mapHeight);
	} else if (mapHeight > mapWidth) {
		width = Math.ceil((maxSize / mapHeight) * mapWidth);
	}
	return { width, height };
}

function resetMinimap() {
	const { width, height } = minimapCanvas;
	minimapImage = minimapCanvasContext.createImageData(width, height);
	previousMinimapImage = minimapCanvasContext.createImageData(width, height);
	minimapCanvasContext.putImageData(minimapImage, 0, 0);
}

// The whole minimap: rows of pixels of the local player, or of everybody
function handleMinimap(view, hasOwners = false) {
	if (isAdminSpectator && hasOwners && isTourney) {
		const minimap = document.getElementById('minimap');
		const { width, height } = getMinimapSize(LARGE_MINIMAP_SIZE);
		minimapCanvas.width = width;
		minimapCanvas.height = height;
		if (mapHeight > mapWidth) {
			minimap.style.width = `${width}px`;
		}
		minimapCanvas.style.transformOrigin = 'top left';
		if (minimap.style.width != `${LARGE_MINIMAP_SIZE}px`) {
			minimapCanvas.style.transform = `scale(${MINIMAP_SIZE / LARGE_MINIMAP_SIZE})`;
		}
	}
	resetMinimap();
	const ownColor = getPlayerColor(localPlayerId);
	const hasWalls = mapWallTeams >= 1 || gameMode == GameMode.DEFUSE;
	const rowSize = hasOwners ? 7 : 3;
	for (let offset = 1; offset + rowSize <= view.byteLength; offset += rowSize) {
		let color = ownColor;
		if (hasOwners) {
			const owner = view.getInt32(offset);
			color = hasWalls && owner == MAP_OWNER ? 0x000000 : getOwnerColor(owner);
		}
		const y = view.getUint8(offset + rowSize - 3);
		const startX = view.getUint8(offset + rowSize - 2);
		const endX = view.getUint8(offset + rowSize - 1);
		for (let x = startX; x <= Math.min(endX, minimapImage.width - 1); x++) {
			setMinimapPixel(x, y, color, 255);
		}
	}
	clearTimeout(minimapDrawTimeout);
	minimapDrawTimeout = setTimeout(() => {
		minimapCanvasContext.putImageData(minimapImage, 0, 0);
	}, 100);
}

// Rows of pixels that now belong to a player. A negative owner is a player who died:
// their pixels are cleared, and flash before that if it was a teammate.
function handlePlayerMinimap(view) {
	const owner = view.getInt32(1);
	const color = owner > 0 ? getOwnerColor(owner) : 0;
	const alpha = owner > 0 ? 255 : 0;
	const isOwnTeam =
		owner < 0 &&
		(-owner == localPlayerId ||
			(isTeamMode() && playerTeams[-owner] == localTeam));
	const shouldFlash = isOwnTeam && !isAdminSpectator;
	if (shouldFlash) {
		previousMinimapImage.data.set(minimapImage.data);
	}
	for (let offset = 5; offset + 3 <= view.byteLength; offset += 3) {
		const y = view.getUint8(offset);
		const startX = view.getUint8(offset + 1);
		const endX = view.getUint8(offset + 2);
		for (let x = startX; x <= endX; x++) {
			if (!areMinimapWallsProtected || !isMinimapWall(x, y)) {
				setMinimapPixel(x, y, color, alpha);
			}
		}
	}
	clearTimeout(minimapDrawTimeout);
	minimapDrawTimeout = setTimeout(() => {
		minimapCanvasContext.putImageData(minimapImage, 0, 0);
		clearInterval(minimapFlashInterval);
		if (shouldFlash) {
			flashMinimap();
		}
	}, 100);
}

function setMinimapPixel(x, y, color, alpha) {
	const { data, width } = minimapImage;
	const pixel = (y * width + x) * 4;
	data[pixel] = (color >> 16) & 0xff;
	data[pixel + 1] = (color >> 8) & 0xff;
	data[pixel + 2] = color & 0xff;
	data[pixel + 3] = alpha;
}

function isMinimapWall(x, y) {
	const { data, width } = minimapImage;
	const pixel = (y * width + x) * 4;
	return (
		data[pixel] == 0 &&
		data[pixel + 1] == 0 &&
		data[pixel + 2] == 0 &&
		data[pixel + 3] == 255
	);
}

let minimapDrawTimeout;
let minimapFlashInterval;

function flashMinimap() {
	let flashCount = 0;
	minimapFlashInterval = setInterval(() => {
		flashCount++;
		minimapCanvasContext.putImageData(
			flashCount % 2 == 0 ? minimapImage : previousMinimapImage,
			0,
			0,
		);
		if (flashCount >= 10) {
			clearInterval(minimapFlashInterval);
		}
	}, 250);
}

function updateOwnMinimapMarker(target) {
	const marker = document.getElementById('minimap-position');
	if (!marker) {
		return;
	}
	if (target) {
		marker.style.display = 'block';
		marker.style.left = `${(target.x / mapWidth) * 100}%`;
		marker.style.top = `${(target.y / mapHeight) * 100}%`;
	} else {
		marker.style.display = 'none';
	}
}

const NEARBY_DISTANCE = 68;
let minimapMarkersUpdatedAt = 0;
let minimapMarkersHtml;

// Teammates, players nearby, and everybody for a player who has 80% of the map
function updateMinimapMarkers(target) {
	const container = document.getElementById('minimap-team-positions');
	if (!container) {
		return;
	}
	if (areMinimapPlayersHidden) {
		if (container.innerHTML !== '') {
			container.innerHTML = '';
			minimapMarkersHtml = '';
		}
		return;
	}
	const now = Date.now();
	if (now - minimapMarkersUpdatedAt < 50) {
		return;
	}
	minimapMarkersUpdatedAt = now;
	const isDominant = dominantPlayerId != 0 && dominantPlayerId == localPlayerId;
	let html = '';
	for (const playerId in helicopters) {
		if (
			playerId == 'ghost' ||
			playerId == localPlayerId ||
			playerId == trackedPlayerId ||
			clones.has(+playerId)
		) {
			continue;
		}
		const { x, y } = helicopters[playerId];
		const isTeammate = isTeamMode() && playerTeams[playerId] == localTeam;
		const isNearby =
			target && Math.hypot(x - target.x, y - target.y) <= NEARBY_DISTANCE;
		if (isTeammate || isDominant || isNearby || isAdminSpectator) {
			const color =
				isDominant || (gameMode != GameMode.FFA && !isTeammate)
					? toCssColor(getPlayerColor(playerId))
					: 'gray';
			html += `<div class="minimap-position" style="left: ${(x / mapWidth) * 100}%; top: ${(y / mapHeight) * 100}%; background-color: ${color} !important;"></div>`;
		}
	}
	if (html !== minimapMarkersHtml) {
		container.innerHTML = html;
		minimapMarkersHtml = html;
	}
}

// ---------------------------------------------------------------------------
// Deaths
// ---------------------------------------------------------------------------

function handlePlayerDeath(view) {
	const playerId = view.getInt32(1);
	const cause = view.getUint8(5);
	const killerId = view.getInt32(6);
	// Older servers leave out the last two.
	const blastRadius = view.byteLength >= 14 ? view.getFloat32(10) : 50;
	const creditedId = view.byteLength >= 18 ? view.getInt32(14) : 0;
	const helicopter = helicopters[playerId];
	const isDuelOver = gameMode == GameMode.DUEL && cause == DeathCause.DUEL_OVER;
	const isKilledByLocalPlayer =
		(cause == DeathCause.KILLED || cause == DeathCause.EXPLODED) &&
		killerId == localPlayerId;
	if (playerId == localPlayerId) {
		deaths++;
	}
	if (
		isKilledByLocalPlayer ||
		(cause == DeathCause.CRASHED && creditedId == localPlayerId) ||
		killerId == localCloneId
	) {
		kills++;
	}
	if (isTeamMode()) {
		try {
			announceTeamDeath(playerId, cause, killerId, creditedId);
		} catch {}
		if (helicopter && cause != DeathCause.DISCONNECTED) {
			showBlast(helicopter.x, helicopter.y, blastRadius);
		}
	} else {
		removeTerritory(playerId);
		if (playerId != localPlayerId && helicopter) {
			announceDeath(playerId, cause, killerId, creditedId);
		}
	}
	if (playerId == localPlayerId) {
		endLife(cause, killerId);
	} else if (playerId == trackedPlayerId && helicopter) {
		spectatePosition = helicopter.position;
	}
	if (gameMode == GameMode.DUEL && helicopter) {
		if (!isDuelOver) {
			helicopter.visible = false;
			helicopter.usernameText.visible = false;
			if (helicopter.badge) {
				helicopter.badge.visible = false;
			}
		}
		helicopter.moving = false;
		helicopter.sx = 0;
		helicopter.sy = 0;
	}
	if (helicopter && !isDuelOver) {
		showExplosion(getPlayerColor(playerId), helicopter.x, helicopter.y, {
			count: 10,
			size: playerRadius * 0.5,
			distance: 6,
		});
	}
	if (gameMode != GameMode.DUEL) {
		delete assignedColors[playerId];
		if (isKilledByLocalPlayer && helicopter) {
			showFloatingText(
				helicopter.x,
				helicopter.y,
				gameMode == GameMode.DEFUSE ? '+1000' : '+500',
			);
		}
	}
}

function announceKill(action, playerId) {
	showAnnouncement(`${action} ${playerNames[playerId]}!`);
	addInfoMessage(
		`<span>${action} </span>${getNameHtml(playerId)}<span> (kills: ${kills})</span>`,
	);
}

// In team modes with the color of the team
function getNameHtml(playerId) {
	return isTeamMode()
		? formatPlayerName(playerId)
		: `<span>${escapeText(playerNames[playerId])}</span>`;
}

function announceCrash(playerId, creditedId) {
	const isCredited = creditedId == localPlayerId;
	if (!isInfoLogDisabled) {
		addInfoMessage(
			`${getNameHtml(playerId)}<span> crashed into a wall</span>` +
				(isCredited ? '<span> (you get the kill)</span>' : ''),
		);
	}
	if (isCredited) {
		showAnnouncement(`You killed ${playerNames[playerId]}!`);
	}
}

function announceDeath(playerId, cause, killerId, creditedId) {
	const isOwnKill = killerId == localPlayerId;
	// The name may be gone: in duels, players can leave before their death arrives.
	const announce = (message) => {
		if (!isInfoLogDisabled) {
			addInfoMessage(`${getNameHtml(playerId)}<span> ${message}</span>`);
		}
	};
	switch (cause) {
		case DeathCause.KILLED:
			if (isOwnKill) {
				announceKill('You killed', playerId);
			} else {
				announce('has been killed');
			}
			break;
		case DeathCause.CRASHED:
			announceCrash(playerId, creditedId);
			break;
		case DeathCause.COLLISION:
			announce('died in a collision');
			break;
		case DeathCause.EXPLODED:
			if (isOwnKill) {
				announceKill('You exploded', playerId);
			} else {
				announce('has been exploded');
			}
			break;
	}
}

// Only if somebody of the own team has to do with it
function announceTeamDeath(playerId, cause, killerId, creditedId) {
	const isRelevant =
		playerTeams[playerId] == localTeam || (isTourney && isAdminSpectator);
	switch (cause) {
		case DeathCause.KILLED:
			if (!isRelevant && playerTeams[killerId] != localTeam) {
				break;
			}
			if (killerId == localPlayerId) {
				announceKill('You killed', playerId);
			} else if (!isInfoLogDisabled) {
				addInfoMessage(
					`${getNameHtml(playerId)}<span> has been killed by </span>${getNameHtml(killerId)}`,
				);
			}
			break;
		case DeathCause.CRASHED:
			if (isRelevant || creditedId == localPlayerId) {
				announceCrash(playerId, creditedId);
			}
			break;
		case DeathCause.COLLISION:
			if (isRelevant && !isInfoLogDisabled) {
				addInfoMessage(
					`${getNameHtml(playerId)}<span> died colliding with </span>${getNameHtml(killerId)}`,
				);
			}
			break;
	}
}

function getDeathReason(cause, killerId) {
	const killer = playerNames[killerId] && escapeText(playerNames[killerId]);
	switch (cause) {
		case DeathCause.DISCONNECTED:
			return 'The connection with the server has been lost';
		case DeathCause.KILLED:
			return `You were killed by ${killer || 'an unknown player'}`;
		case DeathCause.CRASHED: {
			const owner = isTeamMode()
				? `Team ${teamColorNames[killerId - 1]}`
				: killer || 'somebody';
			return `You crashed into ${owner}'s wall`;
		}
		case DeathCause.COLLISION:
			return `You collided with ${killer || 'an unknown player'}`;
		case DeathCause.EXPLODED:
			return `You were exploded by ${killer || 'an unknown player'}`;
	}
}

let isDeathAnimationPlaying = false;

// The local player has died.
function endLife(cause, killerId) {
	gamesPlayed++;
	try {
		localStorage.setItem('gamesPlayed', gamesPlayed);
	} catch (error) {
		console.log(error);
	}
	const helicopter = helicopters[localPlayerId];
	spectatePosition = helicopter?.position ?? {
		x: mapWidth / 2,
		y: mapHeight / 2,
	};
	deathTurn = currentTurn;
	activeDot = null;
	previewLine.visible = false;
	previewDot.visible = false;
	if (
		helicopter &&
		(gameMode != GameMode.DUEL || cause != DeathCause.DUEL_OVER)
	) {
		helicopter.visible = false;
	}
	const getHtml = (id) => document.getElementById(id).innerHTML;
	const setHtml = (id, html) => {
		document.getElementById(id).innerHTML = html;
	};
	if (gameMode == GameMode.DUEL) {
		pendingInputs = [];
		inputState.moving = false;
		helicopter.moving = false;
		moveKeys.fill(false);
		setHtml('gm-1v1-fight-duration', formatTimeAlive());
		duelOpponentId = 0;
	} else if (gameMode == GameMode.DEFUSE) {
		setHtml('respawn-kill-reason-gm2', getDeathReason(cause, killerId));
		setHtml('respawn-score-gm2', getHtml('lb-player-points'));
		setHtml('respawn-kills-gm2', kills);
		kills = 0;
		setHtml('respawn-deaths-gm2', deaths);
		setHtml('respawn-rounds-won-gm2', `${roundsWon}/${roundsPlayed}`);
	} else {
		setHtml('respawn-kill-reason', getDeathReason(cause, killerId));
		setHtml('respawn-score', getHtml('lb-player-points'));
		setHtml('respawn-map', `${getHtml('map-control-value')}%`);
		setHtml('respawn-alive', formatTimeAlive());
		setHtml('respawn-level', getHtml('level-value'));
	}
	hideElement('choose-superpower');
	hideElement('xp-block');
	hideElement('upgrade-block');
	hideElement('respawn-panel-earnings');
	hideElement('buy-screen');
	document.getElementById('game-won')?.remove();
	isDeathAnimationPlaying = true;
	setTimeout(() => {
		isDeathAnimationPlaying = false;
		if (isAdminSpectator) {
			return;
		}
		if (gameMode == GameMode.DUEL) {
			returnTo1v1Lobby();
		} else if (gameMode != GameMode.DEFUSE) {
			showElement('respawn');
		} else if (roundState != RoundState.ENDED) {
			showElement('respawn-gm2');
		}
	}, 1500);
}

// With the result of the duel above the lobby
function returnTo1v1Lobby() {
	showFadeScreen(() => {
		hideElement('gm-1v1-button-back');
		document.getElementById('gm-1v1-button-continue').style.display =
			'inline-block';
		document.getElementById('gm-1v1-main').style.gridTemplateRows = '100% 50%';
		show1v1Lobby();
		showElement('gm-1v1-result');
		hideElement('gm-1v1-noresult');
		renderChatHistory();
		const chatHistoryElement = document.getElementById('chat-history-full');
		chatHistoryElement.scrollTop = chatHistoryElement.scrollHeight;
		hideFadeScreen();
	});
}

function handleRespawnLevel(view) {
	const level = view.getInt32(1);
	document.getElementById('respawn-button').innerHTML =
		level > 0 ? `Respawn<div>at level ${level}</div>` : 'Respawn';
}

function requestRespawn() {
	const packet = createPacket(ClientMessage.RESPAWN, 5);
	packet.setInt32(1, selectedSkin);
	socket.send(packet.buffer);
}

function respawn() {
	requestRespawn();
	kills = 0;
	document.getElementById('respawn-spinner').style.display = 'inline-block';
	hideElement('respawn-button');
	showElement('xp-bar');
}

// ---------------------------------------------------------------------------
// Defuse
// ---------------------------------------------------------------------------

let bombSpots = [];
const capturePrompt = 'You reached 80%, now kill everyone to win!';

const roundEndMessages = [
	'You win! You protected your bomb spots until the end',
	'You win! All enemies have been killed!',
	'You win! The bomb exploded',
	'You win! You defused the bomb',
	'You lose! You failed to plant the bomb before the countdown',
	'You lose! All your teammates have been killed',
	'You lose! You failed to defuse the bomb',
	'You lose! The enemy defused the bomb',
];

function handleBombSpot(view) {
	const spotId = view.getInt32(1);
	const x = view.getFloat32(5);
	const y = view.getFloat32(9);
	const radius = view.getFloat32(13);
	const letter = spotId == 0 ? 'A' : 'B';
	const progress = new PIXI.Graphics();
	progress.position.set(x, y);
	progress.visible = false;
	progress.alpha = 0.5;
	dotLayer.addChild(progress);
	const sprite = new PIXI.Sprite(textures[`capture-blue-${letter}`]);
	sprite.position.set(x, y);
	sprite.width = radius * 2;
	sprite.height = radius * 2;
	sprite.anchor.set(0.5);
	dotLayer.addChild(sprite);
	bombSpots[spotId] = { x, y, type: spotId, radius, progress, sprite };
	if (x >= -12 && y >= -12 && x <= mapWidth + 12 && y <= mapHeight + 12) {
		const marker = document.createElement('div');
		marker.innerHTML = letter;
		marker.style.left = `${(x / mapWidth) * 100}%`;
		marker.style.top = `${(y / mapHeight) * 100}%`;
		document.getElementById('minimap-target-positions').appendChild(marker);
	}
}

function handleRoundState(view) {
	const previousState = roundState;
	roundState = view.getUint8(1);
	roundTimeLeft = view.getFloat32(2);
	showElement('countdown');
	renderRoundCountdown();
	clearTimeout(spectateHintTimeout);
	spectateHintTimeout = null;
	if (roundState == previousState) {
		return;
	}
	const isBlueTeam = playerTeams[localPlayerId] == BLUE_TEAM;
	switch (roundState) {
		case RoundState.STARTING:
			showAlert('Round will start shortly', (roundTimeLeft - 1) * 1000);
			if (!isAdminSpectator) {
				prepareRound();
			}
			break;
		case RoundState.PLAYING:
			showAlert(
				isBlueTeam
					? 'Protect the blue bomb spots or kill every red player to win'
					: 'Plant the bomb at blue spots or kill every blue player to win',
				10000,
			);
			break;
		case RoundState.ENDED:
			endRound(view.getUint8(6), view.getUint8(7));
			break;
		case RoundState.BOMB_PLANTED:
			showAlert(
				isBlueTeam
					? 'The bomb has been planted! Defuse it by staying still inside the bomb spot'
					: 'Your team planted the bomb, defend it until the countdown reaches 0',
				10000,
			);
			document.getElementById('countdown-value').className =
				'animated pulse bigger';
			showElement('countdown-bomb-message');
			break;
	}
}

function prepareRound() {
	spectatePosition = null;
	trackedPlayerId = 0;
	activeDot = null;
	if (helicopters[localPlayerId]) {
		helicopters[localPlayerId].visible = true;
	}
	hideElement('respawn-gm2');
	document.getElementById('bs-kills').innerHTML = kills;
	document.getElementById('bs-deaths').innerHTML = deaths;
	document.getElementById('bs-rounds-won').innerHTML =
		`${roundsWon}/${roundsPlayed}`;
	showElement('buy-screen');
	moveKeys.fill(false);
	updateMoveDirection();
}

function endRound(winnerTeam, reason) {
	if (reason == RoundEndReason.BOMB_EXPLODED) {
		isScreenShaking = true;
		screenShakeStartedAt = Date.now();
	}
	const isWinner = winnerTeam == localTeam;
	showAlert(roundEndMessages[(isWinner ? 0 : 4) + reason], 5000);
	if (isWinner) {
		roundsWon++;
	}
	roundsPlayed++;
	document.getElementById('countdown-value').className = '';
	hideElement('countdown-bomb-message');
	hideElement('respawn-gm2');
}

function renderRoundCountdown() {
	let minutes = Math.max(0, Math.floor(roundTimeLeft / 60));
	let seconds = Math.ceil(roundTimeLeft % 60);
	if (seconds == 60) {
		seconds = 0;
		minutes++;
	}
	document.getElementById('countdown-value').textContent =
		`0${minutes}:${seconds > 9 ? seconds : `0${seconds}`}`;
}

function updateRoundTime(secondsPassed) {
	const newTimeLeft = roundTimeLeft - secondsPassed;
	if (
		roundState == RoundState.BOMB_PLANTED &&
		roundTimeLeft > 20 &&
		newTimeLeft <= 20
	) {
		document.getElementById('countdown-value').className =
			'animated pulse huge';
	}
	if (
		roundState == RoundState.ENDED &&
		roundTimeLeft > 0.5 &&
		newTimeLeft <= 0.5
	) {
		showFadeScreen();
	}
	roundTimeLeft = newTimeLeft;
	renderRoundCountdown();
	const canUseBombSpot =
		(localTeam == BLUE_TEAM && roundState == RoundState.BOMB_PLANTED) ||
		(localTeam == RED_TEAM && roundState == RoundState.PLAYING);
	if (!inputState.moving || spectatePosition || !canUseBombSpot) {
		return;
	}
	const helicopter = helicopters[localPlayerId];
	for (const spot of bombSpots) {
		if (roundState == RoundState.BOMB_PLANTED && !spot.progress.visible) {
			continue;
		}
		const distance = Math.sqrt(
			(spot.x - helicopter.x) ** 2 + (spot.y - helicopter.y) ** 2,
		);
		if (distance < spot.radius) {
			showAlert(
				localTeam == BLUE_TEAM
					? 'Stay still to defuse the bomb'
					: 'Stay still to plant the bomb',
				100,
			);
		}
	}
}

// The circle that fills while a bomb is being planted and empties while it is defused
function handleBombProgress(view) {
	const status = view.getUint8(1);
	const { progress, radius } = bombSpots[view.getUint8(2)];
	const duration = view.getInt32(3);
	if (status == BombProgress.STARTED) {
		progress.clear();
		progress.visible = true;
		clearInterval(progress.animInterval);
		const startedAt = Date.now();
		progress.animInterval = setInterval(() => {
			const elapsed = Date.now() - startedAt;
			const fraction = Math.min(elapsed, duration) / duration;
			progress.clear();
			drawBombProgress(
				progress,
				radius,
				roundState == RoundState.BOMB_PLANTED ? 1 - fraction : fraction,
			);
			if (elapsed > duration) {
				clearInterval(progress.animInterval);
			}
		}, 20);
	} else if (status == BombProgress.STOPPED) {
		progress.visible = false;
	} else if (status == BombProgress.DONE) {
		clearInterval(progress.animInterval);
		progress.clear();
		drawBombProgress(progress, radius, 1);
	}
}

function drawBombProgress(progress, radius, fraction) {
	if (fraction > 0) {
		const startAngle = -Math.PI / 2;
		progress.beginFill(teamColors[2]);
		progress.arc(0, 0, radius, startAngle, startAngle + Math.PI * 2 * fraction);
		progress.lineTo(0, 0);
		progress.endFill();
	}
}

// The shop of defuse games
function handleMoney(view) {
	document.getElementById('money-left-gm2').innerHTML = view.getFloat32(1);
	document.getElementById('money-spent-gm2').innerHTML = view.getFloat32(5);
	document.getElementById('money-earned-gm2').innerHTML = view.getFloat32(9);
	const vehicle = view.getUint8(13);
	for (let i = 0; i <= 5; i++) {
		document.getElementById(`vehicule-${i}-gm2`).className =
			vehicle == i ? 'selected' : '';
	}
	for (let i = 0; i < 5; i++) {
		document.getElementById(`gear-${100 + i}-gm2`).innerHTML = view.getUint8(
			14 + i,
		);
	}
	hideFadeScreen();
}

function tradeGear(gear, isSold) {
	const packet = createPacket(ClientMessage.GEAR, 3);
	packet.setUint8(1, gear);
	packet.setUint8(2, isSold ? 1 : 0);
	socket.send(packet.buffer);
}

// ---------------------------------------------------------------------------
// Duels (1v1)
// ---------------------------------------------------------------------------

let is1v1LobbyReady = false;
let lobbySortColumn = 0;
const SortOrder = { NONE: 0, ASCENDING: 1, DESCENDING: 2 };
let lobbySortOrder = SortOrder.NONE;
const lobbySortKeys = ['name', 'kills', 'deaths', 'statusText'];
let selected1v1PlayerId = 0;
let canChallengeSelectedPlayer = false;

function handleLobbyPlayers(view) {
	const isFirstList = !is1v1LobbyReady;
	if (isFirstList) {
		setUp1v1Lobby();
	}
	const count = view.getInt32(1);
	for (let i = 0; i < count; i++) {
		const offset = 5 + i * 13;
		const playerId = view.getInt32(offset);
		const name = playerNames[playerId];
		const status = view.getUint8(offset + 12);
		if (!isFirstList && !lobbyPlayers[playerId]) {
			addInfoMessage(`${escapeText(name)} entered the lobby`);
		}
		lobbyPlayers[playerId] = {
			name,
			kills: view.getInt32(offset + 4),
			deaths: view.getInt32(offset + 8),
			status,
		};
		if (
			selected1v1PlayerId == playerId &&
			status == (canChallengeSelectedPlayer ? 1 : 0)
		) {
			hideDuelConfirmation(); // No longer the right button for the player
		}
	}
	render1v1Lobby();
}

function setUp1v1Lobby() {
	hideElement('homepage');
	show1v1Lobby();
	addInfoMessage(
		'Welcome to the 1v1 lobby. Click a player to challenge them.' +
			(isChatDisabled || isMobile ? '' : ' Press ENTER to chat.'),
	);
	const onClick = (id, listener) => {
		document.getElementById(id).addEventListener('click', listener);
	};
	onClick('gm-1v1-button-continue', continueTo1v1Lobby);
	onClick('gm-1v1-button-back', backToHomepage);
	onClick('gm-1v1-button-back2', backToHomepage);
	onClick('back-to-1v1-lobby-button', () => {
		spectatePlayer(-1);
		show1v1Lobby();
	});
	onClick('spectate-1v1-previous-button', () => spectatePlayer(0, true));
	onClick('spectate-1v1-next-button', () => spectatePlayer(0, false));
	const headers = document.querySelectorAll('#gm-1v1-players-header th');
	headers.forEach((header, column) => {
		header.addEventListener('click', () => sortLobbyBy(column));
	});
	is1v1LobbyReady = true;
}

function show1v1Lobby() {
	showElement('gm-1v1-lobby');
	document.getElementById('chat-block').classList.add('typing', 'gm-1v1-lobby');
	hideElement('spectate-1v1-ui');
}

function render1v1Lobby() {
	for (const player of Object.values(lobbyPlayers)) {
		if (player.challenged) {
			player.statusText = 'Asked';
		} else {
			player.statusText = player.status == 0 ? 'Lobby' : 'Arena';
		}
	}
	const playerIds = Object.keys(lobbyPlayers);
	if (lobbySortOrder != SortOrder.NONE) {
		const key = lobbySortKeys[lobbySortColumn];
		const direction = lobbySortOrder == SortOrder.ASCENDING ? 1 : -1;
		playerIds.sort((idA, idB) => {
			const a = lobbyPlayers[idA][key];
			const b = lobbyPlayers[idB][key];
			return (typeof a === 'string' ? a.localeCompare(b) : a - b) * direction;
		});
	}
	document
		.querySelectorAll('#gm-1v1-players-header th')
		.forEach((header, column) => {
			header.className = '';
			if (lobbySortColumn == column && lobbySortOrder != SortOrder.NONE) {
				header.className =
					lobbySortOrder == SortOrder.ASCENDING ? 'sortA' : 'sortD';
			}
		});
	let html = '';
	for (const playerId of playerIds) {
		const { name, kills, deaths, statusText } = lobbyPlayers[playerId];
		const className =
			playerId == localPlayerId ? 'class="is-local-player" ' : '';
		html += `<tr ${className}onclick="defly.select1v1Player(${playerId});"><td>${escapeText(name)}</td><td>${kills}</td><td>${deaths}</td><td>${statusText}</td></tr>`;
	}
	document.getElementById('gm-1v1-players').innerHTML = html;
}

function sortLobbyBy(column) {
	if (lobbySortColumn == column) {
		lobbySortOrder = (lobbySortOrder + 1) % 3;
	} else {
		lobbySortColumn = column;
		lobbySortOrder = SortOrder.ASCENDING;
	}
	render1v1Lobby();
}

function handleLobbyPlayerLeft(view) {
	const playerId = view.getInt32(1);
	addInfoMessage(`${escapeText(lobbyPlayers[playerId].name)} left the lobby`);
	delete lobbyPlayers[playerId];
	render1v1Lobby();
	delete assignedColors[playerId];
	delete playerNames[playerId];
	if (selected1v1PlayerId == playerId) {
		hideDuelConfirmation();
	}
}

function leaveLobby() {
	hideElement('gm-1v1-lobby');
	document
		.getElementById('chat-block')
		.classList.remove('typing', 'gm-1v1-lobby');
	document.getElementById('chat-input').blur();
}

function select1v1Player(playerId) {
	if (!playerId || playerId == localPlayerId) {
		showDuelConfirmation(false);
		return;
	}
	selected1v1PlayerId = playerId;
	const player = lobbyPlayers[playerId];
	if (player.challenged) {
		return;
	}
	const isFighting = player.status == 1;
	canChallengeSelectedPlayer = !isFighting;
	setDuelQuestion(
		`${isFighting ? 'Spectate' : 'Challenge'} ${escapeText(player.name)} ?`,
	);
	showDuelConfirmation(true);
}

// The answer to the question of select1v1Player
function confirmChallenge(isConfirmed) {
	const playerId = selected1v1PlayerId;
	if (isConfirmed && canChallengeSelectedPlayer) {
		const player = lobbyPlayers[playerId];
		addChatMessage(`You challenged ${escapeText(player.name)}`, 'bold');
		const packet = createPacket(ClientMessage.CHALLENGE, 5);
		packet.setInt32(1, playerId);
		socket.send(packet.buffer);
		player.challenged = true;
		render1v1Lobby();
	} else if (isConfirmed) {
		spectatePlayer(playerId);
	}
	selected1v1PlayerId = 0;
	showDuelConfirmation(false);
}

function setDuelQuestion(html) {
	document.getElementById('gm-1v1-confirm-duel-text').innerHTML = html;
}

function showDuelConfirmation(isShown) {
	document.getElementById('gm-1v1-confirm-duel').style.visibility = isShown
		? 'visible'
		: 'hidden';
}

function hideDuelConfirmation() {
	document.getElementById('gm-1v1-confirm-duel').style.visibility = 'hidden';
}

function handleChallenges(view) {
	const newestChallengerId = view.getInt32(1);
	if (newestChallengerId) {
		const name = escapeText(lobbyPlayers[newestChallengerId].name);
		addChatMessage(`${name} is challenging you!`, 'bold');
	}
	const count = view.getInt32(5);
	let html = '';
	for (let i = 0; i < count; i++) {
		const playerId = view.getInt32(9 + i * 4);
		const name = escapeText(lobbyPlayers[playerId].name);
		const createButton = (label, answer, className) =>
			`<div onclick="if (event.isTrusted) defly.answerChallenge(${playerId}, ${answer});" class="${className}">${label}</div>`;
		html +=
			`<div><div class="duel-text">${name} is challenging you, accept?</div> ` +
			`${createButton('YES', true, 'button accent')} ${createButton('NO', false, 'button')}</div>`;
	}
	document.getElementById('gm-1v1-duel-list').innerHTML = html;
}

function answerChallenge(playerId, isAccepted) {
	const packet = createPacket(ClientMessage.ANSWER_CHALLENGE, 6);
	packet.setInt32(1, playerId);
	packet.setUint8(5, isAccepted ? 1 : 0);
	socket.send(packet.buffer);
	const name = escapeText(lobbyPlayers[playerId].name);
	addChatMessage(
		`You ${isAccepted ? 'accepted' : 'rejected'} the challenge from ${name}`,
		'bold',
	);
}

function handleChallengeAnswer(view) {
	const playerId = view.getInt32(1);
	const answer = view.getUint8(5);
	const isRejected = answer == 0;
	const isAccepted = answer == 1;
	const hasAcceptedOther = answer == 2; // The local player has accepted.
	if (isRejected || isAccepted) {
		const name = escapeText(lobbyPlayers[playerId].name);
		addChatMessage(
			`${name} ${isAccepted ? 'accepted' : 'rejected'} your challenge`,
			'bold',
		);
		lobbyPlayers[playerId].challenged = false;
		render1v1Lobby();
	}
	if (isAccepted || hasAcceptedOther) {
		duelOpponentId = playerId;
		for (const player of Object.values(lobbyPlayers)) {
			player.challenged = false;
		}
	}
}

// "1v1RESULT/<outcome>/<loser>/<winner>"
function showDuelResult(text) {
	const [, outcome, loserId, winnerId] = text
		.split('/')
		.map((part) => parseInt(part));
	const isLoser = loserId == localPlayerId;
	const isWinner = winnerId == localPlayerId;
	const getName = (playerId) => escapeText(playerNames[playerId]);
	let message;
	if (outcome == 2) {
		message =
			isLoser || isWinner
				? 'Your match was cancelled'
				: `Match between ${getName(loserId)} and ${getName(winnerId)} was cancelled`;
	} else if (outcome == 1) {
		message = `${isLoser ? 'You' : getName(loserId)} and ${isWinner ? 'you' : getName(winnerId)} stupidly collided`;
	} else {
		message = `${isWinner ? 'You are' : `${getName(winnerId)} is`} victorious over ${isLoser ? 'you' : getName(loserId)}`;
	}
	if (isLoser || isWinner) {
		addChatMessage(message, 'bold');
	} else {
		addInfoMessage(message);
	}
}

// Makes room for the lobby below the result of a duel.
function shrink1v1Result() {
	const main = document.getElementById('gm-1v1-main');
	const progress = { left: 1 };
	anime({
		targets: progress,
		left: 0,
		easing: 'easeOutQuad',
		duration: 500,
		update: () => {
			main.style.gridTemplateRows = `${50 + progress.left * 50}% 50%`;
		},
		complete: () => {
			main.style.gridTemplateRows = '50% 50%';
			hideElement('gm-1v1-continue-spinner');
			hideElement('gm-1v1-button-continue');
			document.getElementById('gm-1v1-button-back').style.display =
				'inline-block';
		},
	});
}

function continueTo1v1Lobby() {
	document.getElementById('gm-1v1-continue-spinner').style.display =
		'inline-block';
	hideElement('gm-1v1-button-continue');
	shrink1v1Result();
}

// ---------------------------------------------------------------------------
// Building
// ---------------------------------------------------------------------------

let lastBuildAt = 0;
let hasPendingBuild = false;

function createBuildPreview() {
	const color = getPlayerColor(localPlayerId);
	previewLine = new PIXI.Sprite(textures['wall-line']);
	previewLine.anchor.set(0.5);
	previewLine.height = lineThickness;
	previewLine.alpha = 0.2;
	previewLine.tint = color;
	previewLine.visible = false;
	lineLayer.addChild(previewLine);
	previewDot = createSprite(textures.dot1, dotRadius * 2);
	previewDot.alpha = 0.2;
	previewDot.tint = color;
	previewDot.visible = false;
	dotLayer.addChild(previewDot);
}

// The transparent dot where the next one would be built, and the line to it
function updateBuildPreview(camera) {
	if (!camera) {
		if (previewLine) {
			previewLine.visible = false;
			previewDot.visible = false;
		}
		return;
	}
	const canBuild = !isSpectating() && !inputState.shooting;
	const position = getBuildPosition(camera);
	const x = snapToGrid(position.x);
	const y = snapToGrid(position.y);
	if (activeDot) {
		const angle = Math.atan2(y - activeDot.y, x - activeDot.x);
		const startRadius = activeDot.size * 0.9;
		const endRadius = (previewDot.width * 0.9) / 2;
		previewLine.rotation = angle;
		previewLine.x =
			(activeDot.x +
				Math.cos(angle) * startRadius +
				x -
				Math.cos(angle) * endRadius) /
			2;
		previewLine.y =
			(activeDot.y +
				Math.sin(angle) * startRadius +
				y -
				Math.sin(angle) * endRadius) /
			2;
		previewLine.width =
			Math.sqrt((activeDot.x - x) ** 2 + (activeDot.y - y) ** 2) -
			(activeDot.size + previewDot.width / 2) * 0.9;
		const distance = activeDot.position.dst(position);
		previewLine.visible = canBuild && distance < maxLineLength;
		// Gets thinner when it is almost too long.
		previewLine.height =
			distance > maxLineLength * 0.8
				? ((1 - distance / maxLineLength) / 0.2) * lineThickness
				: lineThickness;
	} else {
		previewLine.visible = false;
	}
	previewDot.visible = canBuild;
	if (canBuild) {
		previewDot.position.set(x, y);
	}
}

// Where a dot would be built now
function getBuildPosition(origin = helicopters[localPlayerId]) {
	if (spectatePosition) {
		return spectatePosition;
	}
	let distance = upgrades[BUILD_DISTANCE_UPGRADE] / 2;
	if (!isMobile && inputState.aimDistance > 0) {
		distance = Math.min(inputState.aimDistance, distance);
	}
	const position = new PIXI.Point(
		origin.x + distance * Math.cos(inputState.aimDirection),
		origin.y + distance * Math.sin(inputState.aimDirection),
	);
	clampToMap(position);
	return position;
}

function snapToGrid(value) {
	return gridSnapEnabled
		? Math.round(value / gridCellSize) * gridCellSize
		: value;
}

function buildDot() {
	if (spectatePosition) {
		return;
	}
	if (isMapEditor) {
		buildEditorDot();
	} else {
		socket.send(createPacket(ClientMessage.BUILD_DOT).buffer);
		hasPendingBuild = false;
	}
}

// At most one every 200 ms. One that comes too early is built later.
function buildDotSoon() {
	const now = Date.now();
	if (now - lastBuildAt > 200) {
		buildDot();
		lastBuildAt = now;
	} else {
		hasPendingBuild = true;
	}
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

let lastInputSentAt = 0;
let lastAimSentAt = 0;
let hasUnsentInput = false;

function sendInput() {
	const { shooting, moving, aimDirection, moveDirection } = inputState;
	const input = { shooting, moving, aimDirection, moveDirection };
	if (
		socket?.readyState == WebSocket.OPEN &&
		((helicopters[localPlayerId] && !spectatePosition) || isAdminSpectator)
	) {
		const ping = averagePing || 0;
		const packet = createPacket(ClientMessage.INPUT, 20);
		packet.setUint8(1, (shooting ? 1 : 0) + (moving ? 2 : 0));
		packet.setFloat32(2, moveDirection);
		packet.setFloat32(6, aimDirection);
		packet.setInt16(10, ping);
		packet.setFloat32(12, inputState.aimDistance);
		socket.send(packet.buffer);
		lastInputSentAt = Date.now();
		pingSendTimes.push(lastInputSentAt);
		pendingInputs.push({ turn: currentTurn + (ping * 60) / 1000, input });
		hasUnsentInput = false;
	}
	if (isMapEditor) {
		pendingInputs.push({ turn: currentTurn, input });
	}
}

// For input that changes all the time: sends it at most once every 20 ms.
function sendInputSoon() {
	const now = Date.now();
	if (now - lastAimSentAt > 20) {
		sendInput();
		lastAimSentAt = now;
	} else {
		hasUnsentInput = true;
	}
}

function sendPendingInput() {
	const now = Date.now();
	const helicopter = helicopters[localPlayerId];
	if (hasUnsentInput && now - lastInputSentAt >= 20) {
		sendInput();
	} else if ((isTurningLeft || isTurningRight) && helicopter) {
		if (isTurningLeft) {
			inputState.aimDirection -= 0.05;
		}
		if (isTurningRight) {
			inputState.aimDirection += 0.05;
		}
		helicopter.rotation = inputState.aimDirection;
		sendInput();
	}
	if ((!spectatePosition || isAdminSpectator) && now - lastInputSentAt > 500) {
		sendInput();
	}
	if (hasPendingBuild && now - lastBuildAt > 200) {
		buildDot();
		lastBuildAt = now;
	}
}

let isTurningLeft = false;
let isTurningRight = false;
let isBuildKeyDown = false;

// Which of these keys are down: up, down, left, right
const moveKeys = [false, false, false, false];
const moveCommands = ['MUP', 'MDOWN', 'MLEFT', 'MRIGHT'];

function updateMoveDirection() {
	if (!isAdminSpectator && !helicopters[localPlayerId]) {
		return;
	}
	const [up, down, left, right] = moveKeys;
	if (!up && !down && !left && !right) {
		inputState.moving = false;
		sendInput();
		return;
	}
	let x = 0;
	let y = 0;
	if (up) {
		y = -1;
	} else if (down) {
		y = 1;
	}
	if (left) {
		x = -1;
	} else if (right) {
		x = 1;
	}
	const direction = Math.atan2(y, x);
	if (!inputState.moving || inputState.moveDirection != direction) {
		inputState.moving = true;
		inputState.moveDirection = direction;
		sendInput();
	}
	if (isAdminSpectator) {
		trackedPlayerId = 0;
	}
}

function startCommand(command) {
	if (moveCommands.includes(command)) {
		moveKeys[moveCommands.indexOf(command)] = true;
		updateMoveDirection();
		return;
	}
	switch (command) {
		case 'TLEFT':
			isTurningLeft = true;
			break;
		case 'TRIGHT':
			isTurningRight = true;
			break;
		case 'SHOOT':
			inputState.shooting = true;
			sendInput();
			previewLine.visible = false;
			break;
		case 'BUILD':
			if (!isBuildKeyDown && !inputState.shooting) {
				isBuildKeyDown = true;
				buildDotSoon();
			}
			break;
		case 'SUPERPOWER':
			if (!isSuperpowerActive) {
				useSuperpower();
			}
			break;
	}
}

function endCommand(command) {
	if (moveCommands.includes(command)) {
		moveKeys[moveCommands.indexOf(command)] = false;
		updateMoveDirection();
		return;
	}
	switch (command) {
		case 'TLEFT':
			isTurningLeft = false;
			break;
		case 'TRIGHT':
			isTurningRight = false;
			break;
		case 'SHOOT':
			inputState.shooting = false;
			sendInput();
			previewLine.visible = !!activeDot;
			if (isMapEditor) {
				activeDot = null;
				previewLine.visible = false;
				const dot = findEditorDot(() => true);
				if (dot) {
					destroyEditorDot(dot);
				}
			}
			break;
		case 'BUILD':
			isBuildKeyDown = false;
			break;
		case 'MOVEWMOUSE':
			if (moveWithMouseEnabled) {
				toggleMoveWithMouse();
			}
			break;
		case 'TEAMMATES':
			if (isTeamMode()) {
				const wereShown = areTeammateMarkersShown;
				clearTeammateMarkers();
				areTeammateMarkersShown = !wereShown;
			}
			break;
	}
}

let moveWithMouseToggleCount = 0;

function toggleMoveWithMouse() {
	moveWithMouseToggleCount++;
	isMovingWithMouse = !isMovingWithMouse;
	resizeView();
	inputState.moving = false;
	sendInput();
	if (moveWithMouseToggleCount < 4) {
		const [binding] = customKeyboardCommands.MOVEWMOUSE;
		const shortcut = isAssigned(binding)
			? ` (shortcut: ${getBindingName(binding)})`
			: '';
		showAlert(
			`Move with mouse ${isMovingWithMouse ? 'ENABLED' : 'DISABLED'}${shortcut}`,
			2000,
		);
	}
}

// ---------------------------------------------------------------------------
// Mouse
// ---------------------------------------------------------------------------

function onMouseMove(event) {
	if (
		(gameState != GameState.PLAYING && !isMapEditor) ||
		(gameMode == GameMode.DUEL && spectatePosition)
	) {
		return;
	}
	mouseX = event.clientX;
	mouseY = event.clientY;
	if (helicopters[localPlayerId]) {
		aimAt(mouseX, mouseY);
		helicopters[localPlayerId].rotation = inputState.aimDirection;
		if (isMovingWithMouse) {
			inputState.moveDirection = inputState.aimDirection;
			inputState.moving = inputState.aimDistance > playerRadius * 4;
		}
		sendInputSoon();
	}
	if (isMapEditor) {
		const position = getBuildPosition();
		document.getElementById('defuse-editor-position').innerHTML =
			`${snapToGrid(position.x).toFixed(2)} ${snapToGrid(position.y).toFixed(2)}`;
	}
}

// The player is always in the middle of the screen.
function aimAt(clientX, clientY) {
	const x = clientX - window.innerWidth / 2;
	const y = clientY - window.innerHeight / 2;
	inputState.aimDirection = Math.atan2(y, x);
	inputState.aimDistance = Math.sqrt(y ** 2 + x ** 2) / world.scale.x;
}

function onMouseDown(event) {
	if (
		!isAdminSpectator &&
		isSpectating() &&
		!isDeathAnimationPlaying &&
		gameMode != GameMode.DEFUSE &&
		gameMode != GameMode.DUEL
	) {
		showElement('respawn');
	}
	if (
		(gameState != GameState.PLAYING && !isMapEditor) ||
		(gameMode == GameMode.DUEL && spectatePosition)
	) {
		return;
	}
	if (isSpectating()) {
		if (gameMode == GameMode.DEFUSE || isAdminSpectator || !trackedPlayerId) {
			spectatePlayer();
		}
		return;
	}
	const command = commandsByButton[event.button];
	if (command !== undefined) {
		startCommand(command);
		event.preventDefault();
	}
	window.focus();
	const chatInput = document.getElementById('chat-input');
	if (chatInput && document.activeElement == chatInput) {
		document.getElementById('chat-block').classList.remove('typing');
		chatInput.blur();
	}
}

function onMouseUp(event) {
	if (
		(gameState != GameState.PLAYING && !isMapEditor) ||
		(gameMode == GameMode.DUEL && spectatePosition) ||
		(isMapEditor && event.target.parentElement?.id == 'defuse-help-content')
	) {
		return;
	}
	const command = commandsByButton[event.button];
	if (command !== undefined) {
		endCommand(command);
	}
}

// ---------------------------------------------------------------------------
// Touch screen
// ---------------------------------------------------------------------------

function createControls() {
	const addJoystickPart = (alpha) => {
		const sprite = new PIXI.Sprite(textures.shoot);
		sprite.visible = false;
		sprite.tint = 0x000000;
		sprite.alpha = alpha;
		sprite.anchor.set(0.5);
		return controlsLayer.addChild(sprite);
	};
	moveJoystickBase = addJoystickPart(0.1);
	moveJoystickKnob = addJoystickPart(0.3);
	aimJoystickBase = addJoystickPart(0.1);
	aimJoystickKnob = addJoystickPart(0.3);
	buildButton = new PIXI.Sprite(textures.build);
	buildButton.visible = false;
	buildButton.anchor.set(0.5);
	buildButton.alpha = 0.5;
	controlsLayer.addChild(buildButton);
}

let moveTouchStart;

let aimTouchStart;

let lastTouchStart;
let lastTap;

function onTouch(event) {
	if (gameState != GameState.PLAYING) {
		return;
	}
	if (
		isSpectating() &&
		gameMode != GameMode.DEFUSE &&
		gameMode != GameMode.DUEL
	) {
		showElement('respawn');
	}
	if (gameMode == GameMode.DUEL && spectatePosition) {
		return;
	}
	if (isSpectating()) {
		if (gameMode == GameMode.DEFUSE || isAdminSpectator || !trackedPlayerId) {
			spectatePlayer();
		}
		return;
	}
	const handler = {
		touchstart: onTouchStart,
		touchmove: onTouchMove,
		touchend: onTouchEnd,
		touchcancel: onTouchEnd,
	}[event.type];
	// Older versions of Safari cannot iterate over a list of touches.
	for (let i = 0; i < event.changedTouches.length; i++) {
		handler?.(event.changedTouches[i]);
	}
	event.preventDefault();
}

// The left half of the screen is for moving, the right one for aiming and shooting.
function onTouchStart(touch) {
	lastTouchStart = { ...copyTouch(touch), time: Date.now() };
	if (isOnBuildButton(touch) && !inputState.shooting) {
		buildDotSoon();
		lastTouchStart = null;
	} else if (touch.clientX <= window.innerWidth / 2) {
		moveTouchStart = copyTouch(touch);
		showJoystick(moveJoystickBase, moveJoystickKnob, touch);
	} else {
		aimTouchStart = copyTouch(touch);
		showJoystick(aimJoystickBase, aimJoystickKnob, touch);
	}
}

function onTouchMove(touch) {
	if (!helicopters[localPlayerId]) {
		return;
	}
	if (isSameTouch(touch, moveTouchStart)) {
		const distance = getTouchDistance(touch, moveTouchStart);
		const angle = getTouchAngle(moveTouchStart, touch);
		if (distance >= pixelsPerCm * 0.2) {
			inputState.moveDirection = angle;
			inputState.moving = true;
			sendInputSoon();
		}
		moveJoystickKnobTo(
			moveJoystickBase,
			moveJoystickKnob,
			touch,
			distance,
			angle,
		);
		if (distance >= pixelsPerCm * 0.4) {
			// The joystick follows, so that turning around never takes a long way.
			const baseDistance = Math.min(distance, pixelsPerCm);
			moveTouchStart.clientX =
				touch.clientX + Math.cos(angle + Math.PI) * baseDistance;
			moveTouchStart.clientY =
				touch.clientY + Math.sin(angle + Math.PI) * baseDistance;
			moveJoystickBase.position.set(
				moveTouchStart.clientX,
				moveTouchStart.clientY,
			);
		}
	} else if (isSameTouch(touch, aimTouchStart)) {
		const distance = getTouchDistance(touch, aimTouchStart);
		const angle = getTouchAngle(aimTouchStart, touch);
		inputState.aimDirection = angle;
		helicopters[localPlayerId].rotation = angle;
		inputState.shooting = true;
		sendInputSoon();
		moveJoystickKnobTo(
			aimJoystickBase,
			aimJoystickKnob,
			touch,
			distance,
			angle,
		);
	}
}

function onTouchEnd(touch) {
	if (isSameTouch(touch, moveTouchStart)) {
		inputState.moving = false;
		sendInput();
		hideJoystick(moveJoystickBase, moveJoystickKnob);
		moveTouchStart = null;
	} else if (isSameTouch(touch, aimTouchStart)) {
		inputState.shooting = false;
		sendInput();
		hideJoystick(aimJoystickBase, aimJoystickKnob);
		aimTouchStart = null;
	}
	const now = Date.now();
	const isTap =
		isSameTouch(touch, lastTouchStart) &&
		now - lastTouchStart.time < 250 &&
		getTouchDistance(touch, lastTouchStart) < pixelsPerCm * 0.2;
	if (isTap) {
		const isDoubleTap =
			lastTap &&
			now - lastTap.time < 250 &&
			getTouchDistance(touch, lastTap) < pixelsPerCm * 0.2;
		if (isDoubleTap) {
			const { aimDirection, aimDistance } = inputState;
			aimAt(touch.clientX, touch.clientY);
			useSuperpower();
			inputState.aimDirection = aimDirection;
			inputState.aimDistance = aimDistance;
		}
		lastTap = { ...copyTouch(touch), time: now };
	}
}

function isOnBuildButton(touch) {
	return (
		(touch.clientX - buildButton.x) ** 2 +
			(touch.clientY - buildButton.y) ** 2 <=
		buildButton.width ** 2
	);
}

function getTouchDistance(a, b) {
	return Math.sqrt((a.clientX - b.clientX) ** 2 + (a.clientY - b.clientY) ** 2);
}

function getTouchAngle(from, to) {
	return Math.atan2(to.clientY - from.clientY, to.clientX - from.clientX);
}

// Touch objects may change later.
function copyTouch({ clientX, clientY, identifier }) {
	return { clientX, clientY, identifier };
}

function isSameTouch(touch, other) {
	return other && touch.identifier == other.identifier;
}

function showJoystick(base, knob, touch) {
	base.width = pixelsPerCm;
	base.height = pixelsPerCm;
	knob.width = pixelsPerCm / 2;
	knob.height = pixelsPerCm / 2;
	for (const sprite of [base, knob]) {
		sprite.position.set(touch.clientX, touch.clientY);
		sprite.visible = true;
	}
}

function hideJoystick(base, knob) {
	base.visible = false;
	knob.visible = false;
}

// The knob follows the finger, but not out of the base.
function moveJoystickKnobTo(base, knob, touch, distance, angle) {
	const maxDistance = pixelsPerCm * 0.4;
	if (distance >= maxDistance) {
		knob.x = base.x + Math.cos(angle) * pixelsPerCm * 0.4;
		knob.y = base.y + Math.sin(angle) * pixelsPerCm * 0.4;
	} else {
		knob.position.set(touch.clientX, touch.clientY);
	}
}

// ---------------------------------------------------------------------------
// Keyboard
// ---------------------------------------------------------------------------

// Old browsers only know the number of a key.
function isKey(event, code, keyCode) {
	return event.code ? event.code == code : event.keyCode == keyCode;
}

function onKeyDown(event) {
	const chatInput = document.getElementById('chat-input');
	if (
		!event.isTrusted ||
		!(event instanceof KeyboardEvent) ||
		(gameState != GameState.PLAYING && !isMapEditor) ||
		(gameMode == GameMode.DUEL && spectatePosition) ||
		(chatInput && document.activeElement == chatInput) ||
		event.metaKey
	) {
		return;
	}
	const command = event.code && commandsByCode[event.code];
	const digit = [1, 2, 3, 4, 5, 6, 7].find((n) =>
		isKey(event, `Digit${n}`, 48 + n),
	);
	if (command) {
		startCommand(command);
	} else if (digit) {
		upgrade(digit - 1);
	} else if (event.keyCode == 66) {
		dimPanel('xp-block'); // B
	} else if (event.keyCode == 76) {
		dimPanel('leaderboard-block'); // L
	} else if (event.keyCode == 73) {
		toggleElement('settings-popup'); // I
	}
}

function onKeyUp(event) {
	const isIn1v1Lobby = gameMode == GameMode.DUEL && !!spectatePosition;
	if (
		!event.isTrusted ||
		!(event instanceof KeyboardEvent) ||
		(gameState != GameState.PLAYING && !isMapEditor && !isIn1v1Lobby)
	) {
		return;
	}
	const chatInput = document.getElementById('chat-input');
	const isEnter = event.keyCode == 13;
	const command = event.code && commandsByCode[event.code];
	if (chatInput && document.activeElement == chatInput) {
		if (isEnter) {
			if (chatInput.value.length > 0) {
				sendChatMessage(chatInput.value);
			}
			chatInput.value = '';
			chatInput.blur();
			if (!isIn1v1Lobby) {
				document.getElementById('chat-block').classList.remove('typing');
			}
		}
	} else if (isIn1v1Lobby) {
		if (isEnter) {
			showChatInput();
		}
	} else if (command) {
		endCommand(command);
	} else if (isAdminSpectator && handleAdminKey(event)) {
		return;
	} else if (isEnter) {
		showChatInput();
	} else if (event.code == 'KeyP') {
		gridVersion = (gridVersion + 1) % 2;
		showAlert(`grid version = ${gridVersion}`, 3000);
		resizeView();
	} else if (event.code == 'KeyO' && !isMapEditor) {
		isInterpolationEnabled = !isInterpolationEnabled;
		showAlert(`interpolation = ${isInterpolationEnabled}`, 3000);
	}
}

// Keys for the organizer of a tournament. Returns whether it was one of them.
function handleAdminKey(event) {
	const minimap = document.getElementById('minimap');
	const resizeMinimap = (width, height, scale) => {
		minimap.style.width = `${width}px`;
		minimap.style.height = `${height}px`;
		minimapCanvas.style.transform = scale == 1 ? 'none' : `scale(${scale})`;
	};
	if (isKey(event, 'KeyJ', 74)) {
		toggleTeamBars();
	} else if (isKey(event, 'KeyI', 73)) {
		toggleElement('fps');
	} else if (isKey(event, 'KeyO', 79)) {
		sendAdminCommand(AdminCommand.NEXT_PLAYER);
	} else if (isKey(event, 'KeyR', 82)) {
		sendAdminCommand(AdminCommand.FOLLOW_LEADER);
	} else if (isKey(event, 'KeyT', 84)) {
		clearInterval(followLeaderInterval);
		followLeaderInterval = null;
	} else if (isKey(event, 'KeyY', 89)) {
		clearInterval(playerListInterval);
	} else if (isKey(event, 'KeyN', 78)) {
		sendAdminCommand(AdminCommand.RESTART);
	} else if (event.keyCode == 77) {
		// M: the large or the small minimap
		const { width, height } = minimapCanvas;
		const scale =
			minimapCanvas.style.transform == 'none'
				? MINIMAP_SIZE / LARGE_MINIMAP_SIZE
				: 1;
		resizeMinimap(width * scale, height * scale, scale);
	} else if (event.keyCode == 70) {
		// F: as large as the screen
		const { width, height } = minimapCanvas;
		const size = Math.min(window.innerWidth, window.innerHeight) - 32;
		resizeMinimap(size, (size / width) * height, size / LARGE_MINIMAP_SIZE);
	} else if (isKey(event, 'KeyH', 72)) {
		const playerList = document.getElementById('admin-player-list');
		if (playerList) {
			playerList.remove();
		} else {
			sendAdminCommand(AdminCommand.LIST_PLAYERS);
		}
	} else {
		return false;
	}
	return true;
}

// Half transparent first, then invisible, then visible again
function dimPanel(id) {
	const { style } = document.getElementById(id);
	const nextOpacity = { 0.5: 0, 0: 1 };
	style.opacity = nextOpacity[style.opacity] ?? 0.5;
}

// ---------------------------------------------------------------------------
// Turns of the game
// ---------------------------------------------------------------------------

// One turn (1/60 second) of the game
function updateGame(timestep) {
	if (gameState == GameState.PLAYING || isMapEditor) {
		currentTurn++;
		moveEverything();
	}
	const allDots = Object.values(dots);
	for (const dot of allDots) {
		if (dot.shield) {
			updateShield(dot, allDots[allDots.length - 1]);
		}
	}
	if (selectedSuperpowerId >= 0) {
		superpowerCharge += 100 / (superpowerCooldowns[selectedSuperpowerId] * 60);
		if (!isSuperpowerActive) {
			renderSuperpowerLabel();
		}
	}
	sendPendingInput();
	if (gameMode == GameMode.DEFUSE && roundTimeLeft > 0) {
		updateRoundTime(timestep / 1000);
	}
}

function moveEverything() {
	let hasAppliedUpdate = false;
	while (pendingServerUpdates[0]?.turn <= currentTurn) {
		applyPlayerUpdate(pendingServerUpdates[0].dv);
		hasAppliedUpdate = true;
		pendingServerUpdates.shift();
	}
	const isRoundStarting =
		gameMode == GameMode.DEFUSE && roundState == RoundState.STARTING;
	if (!hasAppliedUpdate && !isRoundStarting) {
		moveOtherHelicopters();
	}
	moveBullets();
	const helicopter = helicopters[localPlayerId];
	if (spectatePosition) {
		if (!hasAppliedUpdate && helicopter && !helicopter.visible) {
			moveHelicopter(helicopter, true);
		}
		return;
	}
	while (pendingInputs[0]?.turn <= currentTurn) {
		const { input } = pendingInputs.shift();
		if (helicopter) {
			Object.assign(helicopter, input);
		}
	}
	if (
		!hasAppliedUpdate &&
		!hasConnectionIssue &&
		(!isSuperpowerActive || selectedSuperpowerId != Superpower.TELEPORT) &&
		!isRoundStarting &&
		(gameMode != GameMode.DUEL || currentTurn >= DUEL_START_TURN)
	) {
		moveHelicopter(helicopter, true);
	}
}

// One turn (1/60 second) of a helicopter that is controlled here, as the server does it
function moveHelicopter(helicopter, isLocal) {
	helicopter.lastX = helicopter.x;
	helicopter.lastY = helicopter.y;
	let speedFactor = 1;
	if (isLocal) {
		const boost =
			selectedSuperpowerId == Superpower.SPEED_BOOST && isSuperpowerActive
				? 1.5
				: 1;
		speedFactor = (1 + (upgrades[SPEED_UPGRADE] * 0.3) / 8) * boost;
	}
	if (helicopter.moving) {
		const { moveDirection } = helicopter;
		helicopter.sx +=
			(Math.cos(moveDirection) * playerAcceleration * speedFactor) / 60;
		helicopter.sy +=
			(Math.sin(moveDirection) * playerAcceleration * speedFactor) / 60;
	} else {
		const slowdown = Math.min(
			getSpeed(helicopter),
			(playerFriction * speedFactor) / 60,
		);
		const angle = Math.atan2(helicopter.sy, helicopter.sx) + Math.PI;
		helicopter.sx += Math.cos(angle) * slowdown;
		helicopter.sy += Math.sin(angle) * slowdown;
	}
	const speedLimit = maxPlayerSpeed * speedFactor;
	if (getSpeed(helicopter) > speedLimit) {
		const angle = Math.atan2(helicopter.sy, helicopter.sx);
		helicopter.sx = Math.cos(angle) * speedLimit;
		helicopter.sy = Math.sin(angle) * speedLimit;
	}
	helicopter.x += helicopter.sx / 60;
	helicopter.y += helicopter.sy / 60;
	clampToMap(helicopter.position);
	if (
		helicopter.moving &&
		(mapWallTeams >= 1 || gameMode == GameMode.DEFUSE) &&
		playerTeams[helicopter.playerId] != MAP_OWNER
	) {
		stopAtWalls(helicopter);
	}
}

// One turn of the helicopters of the others, straight on
function moveOtherHelicopters() {
	for (const [playerId, helicopter] of Object.entries(helicopters)) {
		if (playerId == localPlayerId) {
			continue;
		}
		helicopter.lastX = helicopter.x;
		helicopter.lastY = helicopter.y;
		helicopter.x += helicopter.sx / 60;
		helicopter.y += helicopter.sy / 60;
		clampToMap(helicopter.position);
		if (
			(gameMode == GameMode.DEFUSE || gameMode == GameMode.DUEL) &&
			(helicopter.sx != 0 || helicopter.sy != 0) &&
			playerTeams[playerId] != MAP_OWNER
		) {
			stopAtWalls(helicopter);
		}
	}
}

// Helicopters cannot fly through the walls of the map.
function stopAtWalls(helicopter) {
	for (const line of getLinesNear(helicopter.position, 1)) {
		if (line.owner != MAP_OWNER) {
			continue;
		}
		const normal = getCollisionNormal(
			line.dot1.position,
			line.dot2.position,
			helicopter.position,
			(playerRadius / playerSpriteScale) * playerHitboxScale,
		);
		if (normal) {
			helicopter.x = helicopter.lastX + normal.x * lineThickness * -0.25;
			helicopter.y = helicopter.lastY + normal.y * lineThickness * -0.25;
			return;
		}
	}
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

let gridVersion = 1; // The second grid. The live client starts with 0.

// Fits the view to the window, and draws everything that depends on its size.
function resizeView() {
	renderer.resize(window.innerWidth, window.innerHeight);
	visibleWidth = viewWidth;
	visibleHeight = viewHeight;
	const aspectRatio = window.innerWidth / window.innerHeight;
	if (visibleWidth < visibleHeight * aspectRatio) {
		visibleHeight = visibleWidth / aspectRatio;
	} else {
		visibleWidth = visibleHeight * aspectRatio;
	}
	if (isMobile) {
		pixelsPerCm = Math.min(getPixelsPerCm(), window.innerHeight / 6);
		visibleWidth *= 0.75;
		visibleHeight *= 0.75;
		if (buildButton) {
			buildButton.width = pixelsPerCm;
			buildButton.height = pixelsPerCm;
			buildButton.x = window.innerWidth - pixelsPerCm * 0.75;
			buildButton.y = window.innerHeight - pixelsPerCm * 0.75;
			buildButton.visible = true;
		}
	}
	if (gameState != GameState.PLAYING && !isMapEditor) {
		return;
	}
	const center =
		helicopters[localPlayerId] ||
		helicopters[trackedPlayerId] ||
		spectatePosition;
	let scaleX;
	let scaleY;
	if (center) {
		const left = center.x - visibleWidth / 2;
		const top = center.y - visibleHeight / 2;
		scaleX = window.innerWidth / visibleWidth;
		scaleY = window.innerHeight / visibleHeight;
		world.setTransform(-left * scaleX, -top * scaleY, scaleX, scaleY);
	}
	drawGrid(scaleX, scaleY);
	drawBorder(1 / scaleX);
	for (const child of nameLayer.children) {
		if (child instanceof PIXI.Text) {
			child.scale.set(1 / world.scale.x);
			child.style.fontSize = Math.round(window.innerHeight / 60);
		}
	}
	if (mouseMoveCircle) {
		controlsLayer.removeChild(mouseMoveCircle);
	}
	if (isMovingWithMouse) {
		mouseMoveCircle = createSprite(
			textures.shoot,
			playerRadius * 4 * 2 * world.scale.x,
			playerRadius * 4 * 2 * world.scale.y,
		);
		mouseMoveCircle.tint = isDarkTheme ? 0xffffff : 0x000000;
		mouseMoveCircle.alpha = 0.1;
		mouseMoveCircle.position.set(window.innerWidth / 2, window.innerHeight / 2);
		controlsLayer.addChild(mouseMoveCircle);
	}
}

function drawGrid(scaleX, scaleY) {
	gridLayer.removeChildren();
	const pixelSize = 1 / scaleX;
	if (!(pixelSize <= 1)) {
		return; // Too small, or nothing to look at yet
	}
	// A whole number of pixels, so that all lines look the same
	const cellSize = Math.round(gridCellSize / pixelSize) * pixelSize || 0.000001;
	const columns = Math.floor(window.innerWidth / cellSize / scaleX) + 2;
	const rows = Math.floor(window.innerHeight / cellSize / scaleY) + 2;
	if (gridVersion == 0) {
		drawFirstGrid(cellSize, columns, rows, scaleX, scaleY);
	} else {
		drawSecondGrid(cellSize, columns, rows, pixelSize);
	}
}

function drawFirstGrid(cellSize, columns, rows, scaleX, scaleY) {
	const addLine = (x, y, width, height, isEdge) => {
		const line = new PIXI.Sprite(textures.gridpixel);
		line.width = width;
		line.height = height;
		line.position.set(x, y);
		if (isEdge && mapShape == MapShape.RECTANGLE) {
			line.tint = 0x444444;
		} else {
			line.tint = isDarkTheme ? 0x222222 : 0xdddddd;
		}
		gridLayer.addChild(line);
	};
	for (let i = 0; i <= columns && i * cellSize <= mapWidth; i++) {
		const x = i * cellSize;
		const height = Math.min(mapHeight, rows * cellSize);
		const isEdge = i == 0 || i == columns || x == mapWidth;
		addLine(x, 0, 1 / scaleX, height, isEdge);
	}
	for (let i = 0; i <= rows && i * cellSize <= mapHeight; i++) {
		const y = i * cellSize;
		const width = Math.min(mapWidth, columns * cellSize);
		const isEdge = i == 0 || i == rows || y == mapHeight;
		addLine(0, y, width, 1 / scaleY, isEdge);
	}
	// The left edge, above the lines that cross it
	gridLayer.addChild(gridLayer.children[0]);
}

function drawSecondGrid(cellSize, columns, rows, pixelSize) {
	const grid = new PIXI.Graphics();
	const drawLine = (x1, y1, x2, y2, isEdge) => {
		if (isEdge && mapShape == MapShape.RECTANGLE) {
			grid.lineStyle(pixelSize, isDarkTheme ? 0x888888 : 0x444444);
		} else {
			grid.lineStyle(pixelSize / 2 / 2, isDarkTheme ? 0x444444 : 0x888888);
		}
		grid.moveTo(x1, y1).lineTo(x2, y2);
	};
	const right = columns * cellSize;
	const bottom = rows * cellSize;
	if (mapWidth >= right && mapHeight >= bottom) {
		for (let i = 0; i <= columns; i++) {
			const x = i * cellSize;
			drawLine(x, 0, x, bottom, i == 0 || i == columns);
		}
		for (let i = 0; i <= rows; i++) {
			const y = i * cellSize;
			drawLine(0, y, right, y, i == 0 || i == rows);
		}
	} else {
		// Not in the live client: on a map smaller than the screen, its second grid sticks
		// out past the left and top edge. This one is cut at the edge of the map.
		const mapRight = Math.min(mapWidth, right);
		const mapBottom = Math.min(mapHeight, bottom);
		for (let i = 0; i * cellSize < mapRight; i++) {
			const x = i * cellSize;
			drawLine(x, 0, x, mapBottom, i == 0);
		}
		for (let i = 0; i * cellSize < mapBottom; i++) {
			const y = i * cellSize;
			drawLine(0, y, mapRight, y, i == 0);
		}
		drawLine(mapRight, 0, mapRight, mapBottom, true);
		drawLine(0, mapBottom, mapRight, mapBottom, true);
	}
	gridLayer.addChild(grid);
}

// The grid is the border of a rectangular map.
function drawBorder(lineWidth) {
	borderLayer.removeChildren();
	if (mapShape == MapShape.RECTANGLE) {
		return;
	}
	const border = new PIXI.Graphics();
	border.lineStyle(lineWidth, 0x444444, 1, 0.5);
	if (mapShape == MapShape.HEXAGON) {
		border
			.moveTo(0, mapHeight / 2)
			.lineTo(mapWidth / 4, 0)
			.lineTo((mapWidth * 3) / 4, 0)
			.lineTo(mapWidth, mapHeight / 2)
			.lineTo((mapWidth * 3) / 4, mapHeight)
			.lineTo(mapWidth / 4, mapHeight)
			.lineTo(0, mapHeight / 2);
	} else {
		border.drawEllipse(
			mapWidth / 2,
			mapHeight / 2,
			mapWidth / 2,
			mapHeight / 2,
		);
	}
	borderLayer.addChild(border);
}

let lastCameraPosition;
let hasConnectionIssue = false;
let isInterpolationEnabled = false;
let lastDrawAt = 0;

function drawGame(interpolation) {
	const now = performance.now();
	const sinceLastDraw = lastDrawAt ? now - lastDrawAt : 0;
	lastDrawAt = now;

	renderer.view.style.cursor = isSpectating() ? 'default' : 'crosshair';
	document.body.classList.toggle('spectating', isSpectating());
	const camera = getCamera(interpolation);
	if (camera) {
		moveWorld(camera);
	}
	updateBuildPreview(camera);
	if (isInterpolationEnabled) {
		interpolatePositions(Object.values(helicopters), interpolation);
		interpolatePositions(Object.values(bullets), interpolation);
	}
	for (const helicopter of Object.values(helicopters)) {
		updateRotors(helicopter, sinceLastDraw);
		updateAttachments(helicopter);
	}
	fadeOutOwnName();
	if (isTeamMode() && areTeammateMarkersShown) {
		updateTeammateMarkers();
	}

	renderer.render(world);
	renderer.render(announcementLayer, undefined, false);
	if (isInterpolationEnabled) {
		restorePositions(Object.values(helicopters));
		restorePositions(Object.values(bullets));
	}
	if (isMobile || isMovingWithMouse) {
		renderer.render(controlsLayer, undefined, false);
	}
	if (confetti) {
		renderer.render(confetti, undefined, false);
	}
	checkConnection();
}

// The position in the middle of the screen
function getCamera(interpolation) {
	const target =
		helicopters[trackedPlayerId] ||
		helicopters[localPlayerId] ||
		spectatePosition;
	if (!target) {
		return null;
	}
	let camera = { x: target.x, y: target.y };
	if (spectatePosition) {
		// After a death it stays there for a while, and then moves to the next player.
		const turnsSinceDeath = currentTurn - deathTurn;
		if (turnsSinceDeath <= 90) {
			camera = spectatePosition;
		} else if (turnsSinceDeath < 120) {
			const progress = (turnsSinceDeath - 90) / 30;
			camera = {
				x: mix(spectatePosition.x, target.x, progress),
				y: mix(spectatePosition.y, target.y, progress),
			};
		}
	}
	if (isInterpolationEnabled) {
		const { x, y } = camera;
		if (lastCameraPosition) {
			camera.x = mix(lastCameraPosition.x, x, interpolation);
			camera.y = mix(lastCameraPosition.y, y, interpolation);
		}
		lastCameraPosition = { x, y };
	}
	return camera;
}

function moveWorld(camera) {
	const left = camera.x - visibleWidth / 2;
	const top = camera.y - visibleHeight / 2;
	const shake = getScreenShake();
	world.position.set(
		(-left + shake.x) * world.scale.x,
		(-top + shake.y) * world.scale.y,
	);
	// The grid is only as large as the screen, and moves along cell by cell.
	gridLayer.position.set(
		Math.max(0, Math.floor(left / gridCellSize) * gridCellSize),
		Math.max(0, Math.floor(top / gridCellSize) * gridCellSize),
	);
	if (gridLayer.x + gridLayer.width > mapWidth) {
		gridLayer.x = mapWidth - gridLayer.width;
	}
	if (gridLayer.y + gridLayer.height > mapHeight) {
		gridLayer.y = mapHeight - gridLayer.height;
	}
	if (gridVersion == 0) {
		// Its lines are exactly on the pixels of the screen.
		const pixelSize = 1 / world.scale.x;
		const offsetX = (world.x % 1) * pixelSize;
		const offsetY = (world.y % 1) * pixelSize;
		gridLayer.x = Math.round(gridLayer.x / pixelSize) * pixelSize - offsetX;
		gridLayer.y = Math.round(gridLayer.y / pixelSize) * pixelSize - offsetY;
	}
}

// A random looking movement, without being random
function getShakeOffset(progress, sineFrequency, cosineFrequency) {
	const sineAngle = progress * Math.PI * 2 * sineFrequency;
	const cosineAngle = progress * (Math.PI * 2 * cosineFrequency + Math.PI / 2);
	return Math.sin(sineAngle) * Math.cos(cosineAngle);
}

function getScreenShake() {
	const time = Date.now() - screenShakeStartedAt;
	if (isScreenShaking && time > 1000) {
		isScreenShaking = false;
		world.rotation = 0;
	}
	if (!isScreenShaking) {
		return { x: 0, y: 0 };
	}
	const progress = time / 1000;
	const strength = (1 - progress) * (1 + progress);
	return {
		x: getShakeOffset(progress, Math.PI, Math.PI / 2) * strength,
		y: getShakeOffset(progress, Math.PI * 0.33, Math.PI * 0.66) * strength,
	};
}

// Moves the sprites to where they are between two turns. After drawing, they go back.
function interpolatePositions(sprites, interpolation) {
	for (const sprite of sprites) {
		sprite.realX = sprite.x;
		sprite.realY = sprite.y;
		if (sprite.lastVisualX) {
			sprite.x = mix(sprite.lastVisualX, sprite.x, interpolation);
			sprite.y = mix(sprite.lastVisualY, sprite.y, interpolation);
		}
		sprite.lastVisualX = sprite.realX;
		sprite.lastVisualY = sprite.realY;
	}
}

function restorePositions(sprites) {
	for (const sprite of sprites) {
		sprite.x = sprite.realX;
		sprite.y = sprite.realY;
	}
}

function turnRotor(rotor, helicopterRotation, milliseconds) {
	const { sprite } = rotor;
	if (rotor.noRotation) {
		sprite.rotation = -helicopterRotation;
	} else if (rotor.speed != 0) {
		sprite.baseRotation -= (rotor.speed * milliseconds) / 1000;
		sprite.rotation = rotor.fixedRotation
			? sprite.baseRotation
			: sprite.baseRotation - helicopterRotation;
	}
}

function updateRotors(helicopter, sinceLastDraw) {
	const isLocal = helicopter == helicopters[localPlayerId];
	const isMoving = isLocal
		? helicopter.moving
		: helicopter.sx != 0 || helicopter.sy != 0;
	for (const rotor of helicopter.rotors) {
		turnRotor(rotor, helicopter.rotation, sinceLastDraw);
		// The skin editor saves the number as a text.
		if (rotor.visibility == RotorVisibility.MOVING) {
			rotor.sprite.visible = isMoving;
			if (isCreeperMode && !isLocal) {
				helicopter.usernameText.visible = isMoving;
				if (helicopter.badge) {
					helicopter.badge.visible = isMoving;
				}
			}
		} else if (rotor.visibility == RotorVisibility.STANDING) {
			rotor.sprite.visible = !isMoving;
		}
	}
}

// The shield, name and badge are in other layers than the helicopter.
function updateAttachments({ x, y, shield, usernameText, badge }) {
	shield.position.set(x, y);
	usernameText.position.set(x, y - playerRadius * 1.3);
	if (badge) {
		badge.position.set(
			x - usernameText.width / 2 - badge.width / 2 - playerRadius * 0.5,
			usernameText.y,
		);
	}
}

// The own name disappears after five seconds.
function fadeOutOwnName() {
	const helicopter = helicopters[localPlayerId];
	if (helicopter && currentTurn > 300) {
		const alpha = currentTurn > 360 ? 0 : 1 - (currentTurn - 300) / 60;
		helicopter.usernameText.alpha = alpha;
		if (helicopter.badge) {
			helicopter.badge.alpha = alpha;
		}
	}
}

let isLowFrameRate = false;
let shownPing = '-';
let pingShownAt = 0;

function endFrame(fps, isPanicking) {
	// The average moves with every answer, which is too fast to read.
	if (averagePing && Date.now() - pingShownAt >= 2000) {
		pingShownAt = Date.now();
		shownPing = Math.round(averagePing);
	}
	document.getElementById('fps').textContent =
		`server: ${serverUri} fps: ${Math.round(fps)} ping: ${shownPing}` +
		(showFrameShift ? ` net-shift: ${frameShift}` : '');
	if (isPanicking) {
		console.log('panic: simulation is too late, dropping updates');
		MainLoop.resetFrameDelta();
		if (!isMapEditor) {
			currentTurn = serverTurn;
		}
	}
	isLowFrameRate = fps < 30;
}

// ---------------------------------------------------------------------------
// Markers of teammates outside of the screen
// ---------------------------------------------------------------------------

let teammateMarkers = [];
let areTeammateMarkersShown = false;

function updateTeammateMarkers() {
	for (const playerId of Object.keys(helicopters)) {
		if (
			playerTeams[playerId] == localTeam &&
			!teammateMarkers.some((marker) => marker.playerId == playerId)
		) {
			teammateMarkers.push(createTeammateMarker(playerId));
		}
	}
	teammateMarkers = teammateMarkers.filter((marker) => {
		const helicopter = helicopters[marker.playerId];
		if (helicopter) {
			placeTeammateMarker(marker, helicopter.position);
			return true;
		}
		removeTeammateMarker(marker);
		return false;
	});
}

// An arrow and a name at the edge of the screen, for a teammate who is outside
function createTeammateMarker(playerId) {
	const marker = new PIXI.Sprite(textures.marker2);
	marker.width = playerRadius;
	marker.height = (marker.width / marker.texture.width) * marker.texture.height;
	marker.anchor.set(0.5);
	marker.tint = getPlayerColor(playerId);
	marker.playerId = playerId;
	overlayLayer.addChild(marker);
	const nameText = new PIXI.Text(playerNames[playerId] || '', {
		fontFamily: 'Arial',
		fontSize: Math.round(window.innerHeight / 60),
		fill: isDarkTheme ? 0xffffff : 0x000000,
		align: 'center',
	});
	nameText.anchor.set(0.5);
	nameText.scale.set(1 / world.scale.x);
	marker.playerText = nameText;
	overlayLayer.addChild(nameText);
	return marker;
}

function placeTeammateMarker(marker, position) {
	const { playerText } = marker;
	const screenPosition = world.localTransform.apply(position, new PIXI.Point());
	const isOnScreen =
		screenPosition.x >= 0 &&
		screenPosition.y >= 0 &&
		screenPosition.x <= window.innerWidth &&
		screenPosition.y <= window.innerHeight;
	if (isOnScreen) {
		marker.visible = false;
		playerText.visible = false;
		return;
	}
	const edge = projectToScreenEdge(screenPosition);
	if (!edge) {
		return;
	}
	marker.visible = true;
	playerText.visible = true;
	world.localTransform.applyInverse(
		new PIXI.Point(edge.x, edge.y),
		marker.position,
	);
	marker.rotation = Math.atan2(
		screenPosition.y - window.innerHeight / 2,
		screenPosition.x - window.innerWidth / 2,
	);
	const backX = Math.cos(marker.rotation + Math.PI);
	const backY = Math.sin(marker.rotation + Math.PI);
	switch (edge.side) {
		case ScreenSide.RIGHT:
			marker.x -= marker.width / 2;
			playerText.x = marker.x - marker.width / 2 - playerText.width / 2;
			playerText.y = marker.y + backY * marker.width * 1.2;
			break;
		case ScreenSide.LEFT:
			marker.x += marker.width / 2;
			playerText.x = marker.x + marker.width / 2 + playerText.width / 2;
			playerText.y = marker.y + backY * marker.width * 1.2;
			break;
		case ScreenSide.TOP:
			marker.y += marker.height / 2;
			playerText.x = marker.x + backX * marker.height * 1.2;
			playerText.y = marker.y + marker.height + playerText.height / 2;
			break;
		case ScreenSide.BOTTOM:
			marker.y -= marker.height / 2;
			playerText.x = marker.x + backX * marker.height * 1.2;
			playerText.y = marker.y - marker.height - playerText.height / 2;
			break;
	}
}

function removeTeammateMarker(marker) {
	overlayLayer.removeChild(marker.playerText);
	overlayLayer.removeChild(marker);
}

function clearTeammateMarkers() {
	teammateMarkers.forEach(removeTeammateMarker);
	teammateMarkers = [];
	areTeammateMarkersShown = false;
}

const ScreenSide = { RIGHT: 0, TOP: 1, LEFT: 2, BOTTOM: 3 };

// Where the line from the middle of the screen to a point outside leaves the screen
function projectToScreenEdge(point) {
	const centerX = window.innerWidth / 2;
	const centerY = window.innerHeight / 2;
	const slope = (point.y - centerY) / (point.x - centerX);
	const edgeY = slope * centerX;
	const edgeX = centerY / slope;
	if (-centerY <= edgeY && edgeY <= centerY) {
		return point.x > centerX
			? { x: window.innerWidth, y: centerY + edgeY, side: ScreenSide.RIGHT }
			: { x: 0, y: centerY - edgeY, side: ScreenSide.LEFT };
	}
	if (-centerX <= edgeX && edgeX <= centerX) {
		return point.y > centerY
			? { x: centerX + edgeX, y: window.innerHeight, side: ScreenSide.BOTTOM }
			: { x: centerX - edgeX, y: 0, side: ScreenSide.TOP };
	}
	return null;
}

// ---------------------------------------------------------------------------
// Skin editor (?skin-editor)
// ---------------------------------------------------------------------------

let skinEditorInterval;
let skinEditorRenderer;
const EDITOR_SKIN_ID = 999;
const EDITOR_PLAYER_ID = -2;
let isEditorHelicopterMoving = true;
let skinEditorImages = {};

function saveSkinEditorImages() {
	localStorage.setItem('skinEditorImages', JSON.stringify(skinEditorImages));
}

function importSkinImage(file) {
	readAsDataUrl(file, (dataUrl) => {
		skinEditorImages[file.name] = dataUrl;
		textures[file.name] = PIXI.Texture.fromImage(dataUrl);
		saveSkinEditorImages();
		renderSkinEditor();
	});
}

function createEmptySkin() {
	return { base: '', notint: '', rotors: [], size: 1 };
}

function renderEditorHelicopter() {
	const skin = defaultSkins[EDITOR_SKIN_ID];
	const { stage } = skinEditorRenderer;
	delete helicopters[EDITOR_PLAYER_ID];
	playerSkins[EDITOR_PLAYER_ID] = EDITOR_SKIN_ID;
	const helicopter = createHelicopter(EDITOR_PLAYER_ID);
	stage.removeChildren();
	stage.addChild(helicopter);
	if (document.getElementById('show-collision-circle').checked) {
		const circle = new PIXI.Graphics();
		circle.lineStyle(1, 0xff0000);
		circle.drawCircle(
			0,
			0,
			(playerRadius / playerSpriteScale) * playerHitboxScale,
		);
		helicopter.addChild(circle);
	}
	stage.setTransform(
		skinEditorRenderer.width / 2 / skinEditorRenderer.resolution,
		skinEditorRenderer.height / 2 / skinEditorRenderer.resolution,
		1 / skin.size,
		1 / skin.size,
	);
	localStorage.setItem('skinEditorSkinModel', JSON.stringify(skin));
}

function createImageOptions(names, selectedName) {
	return names
		.map(
			(name) =>
				`<option ${name == selectedName ? 'selected ' : ''}name="${name}">${name}</option>`,
		)
		.join('');
}

// A row with the settings of one rotor
function createRotorEditor(rotor, index) {
	const container = document.createElement('div');
	const addLabel = (text) => {
		const label = document.createElement('span');
		label.innerHTML = text;
		container.appendChild(label);
	};
	const addInput = (label, attributes) => {
		addLabel(label);
		const input = document.createElement('input');
		for (const [name, value] of Object.entries(attributes)) {
			input.setAttribute(name, value);
		}
		input.addEventListener('input', applyChanges);
		container.appendChild(input);
		return input;
	};
	const addNumber = (label, value, attributes) =>
		addInput(label, { type: 'number', ...attributes, value });
	const addCheckbox = (label, isChecked, title) =>
		addInput(label, {
			type: 'checkbox',
			title,
			...(isChecked && { checked: '' }),
		});

	addLabel('Rotor: ');
	const imageSelect = document.createElement('select');
	imageSelect.innerHTML =
		'<option name=""></option>' +
		createImageOptions(Object.keys(skinEditorImages), rotor.img);
	imageSelect.addEventListener('change', applyChanges);
	container.appendChild(imageSelect);
	const step = '0.1';
	const xInput = addNumber(' X: ', rotor.x, { step });
	const yInput = addNumber(' Y: ', rotor.y, { step });
	const speedInput = addNumber(' RPS: ', rotor.speed / Math.PI / 2, { step });
	const sizeInput = addNumber(' Size: ', rotor.size, { step });
	const layerInput = addNumber(' Layer: ', rotor.layer);
	const visibilityInput = addNumber(' Visibility: ', rotor.visibility, {
		title: '0=always\n1=only when moving\n2=only when standing still',
	});
	const fixedRotationInput = addCheckbox(
		' FixedRot',
		rotor.fixedRotation,
		'on = rotation is not cumulative with copter hull',
	);
	const noRotationInput = addCheckbox(
		' NoRot',
		rotor.noRotation,
		'on = the rotor does not rotate and has fixed direction independent from copter direction',
	);
	const tintedInput = addCheckbox(
		' Tinted',
		rotor.tinted,
		'on = rotor is tinted with player color',
	);
	function applyChanges() {
		rotor.img = imageSelect.value;
		rotor.x = parseFloat(xInput.value);
		rotor.y = parseFloat(yInput.value);
		rotor.speed = parseFloat(speedInput.value) * Math.PI * 2;
		rotor.size = parseFloat(sizeInput.value);
		rotor.layer = Math.max(0, layerInput.value);
		rotor.visibility = visibilityInput.value;
		rotor.fixedRotation = fixedRotationInput.checked;
		rotor.noRotation = noRotationInput.checked;
		rotor.tinted = tintedInput.checked;
		renderEditorHelicopter();
	}

	const removeButton = document.createElement('button');
	removeButton.className = 'button';
	removeButton.innerHTML = 'remove';
	removeButton.addEventListener('click', () => {
		defaultSkins[EDITOR_SKIN_ID].rotors.splice(index, 1);
		renderEditorHelicopter();
		renderSkinEditor();
	});
	container.appendChild(removeButton);
	return container;
}

function renderSkinEditor() {
	const skin = defaultSkins[EDITOR_SKIN_ID];
	const baseSelect = document.getElementById('skin-editor-base');
	const notintSelect = document.getElementById('skin-editor-notint');
	const options =
		'<option name=""></option>' +
		createImageOptions(Object.keys(skinEditorImages));
	baseSelect.innerHTML = options;
	notintSelect.innerHTML = options;
	document.getElementById('skin-editor-size').value = skin.size;
	const addButton = document.createElement('button');
	addButton.innerHTML = 'Add rotor';
	addButton.className = 'button';
	addButton.addEventListener('click', () => {
		skin.rotors.push({
			img: 'rotor1',
			x: 0,
			y: 0,
			speed: Math.PI * 4,
			size: 1,
		});
		renderSkinEditor();
	});
	document
		.getElementById('skin-editor-rotors')
		.replaceChildren(...skin.rotors.map(createRotorEditor), addButton);
	baseSelect.value = skin.base;
	notintSelect.value = skin.notint;
}

function restoreEditorSkin() {
	defaultSkins[EDITOR_SKIN_ID] = createEmptySkin();
	try {
		const skin = localStorage.getItem('skinEditorSkinModel');
		if (skin) {
			defaultSkins[EDITOR_SKIN_ID] = JSON.parse(skin);
		}
		const images = localStorage.getItem('skinEditorImages');
		if (images) {
			skinEditorImages = JSON.parse(images);
			for (const [name, url] of Object.entries(skinEditorImages)) {
				textures[name] = PIXI.Texture.fromImage(url);
			}
		}
	} catch {}
}

function openSkinEditor() {
	playerRadius = 64;
	const renderer = PIXI.autoDetectRenderer(128, 128, {
		antialias: true,
		transparent: false,
		resolution: quality * pixelRatio,
	});
	disablePlugins(renderer);
	renderer.backgroundColor = 0xf2f2f2;
	renderer.stage = new PIXI.Container();
	renderer.stage.setTransform(
		renderer.width / 2 / quality,
		renderer.height / 2 / quality,
	);
	skinEditorRenderer = renderer;
	document.getElementById('skin-editor-canvas').appendChild(renderer.view);
	restoreEditorSkin();
	renderSkinEditor();
	playerSkins[EDITOR_PLAYER_ID] = EDITOR_SKIN_ID;
	assignedColors[EDITOR_PLAYER_ID] = getSelectedColor();
	setTimeout(renderEditorHelicopter, 0);
	skinEditorInterval = setInterval(drawSkinEditor, 1000 / 60);
	addSkinEditorListeners();
	defly.closeSkinEditor = closeSkinEditor;
	defly.saveSkin = saveEditorSkin;
	defly.clearSkin = clearEditorSkin;
	showElement('skin-editor');
}

function drawSkinEditor() {
	const helicopter = helicopters[EDITOR_PLAYER_ID];
	for (const rotor of helicopter.rotors) {
		turnRotor(rotor, helicopter.rotation, 1000 / 60);
		// As in the live client, a visibility that was changed here is a text and has no
		// effect before the skin is used in the game.
		if (rotor.visibility === RotorVisibility.MOVING) {
			rotor.sprite.visible = isEditorHelicopterMoving;
		} else if (rotor.visibility === RotorVisibility.STANDING) {
			rotor.sprite.visible = !isEditorHelicopterMoving;
		}
	}
	skinEditorRenderer.render(skinEditorRenderer.stage);
}

function addSkinEditorListeners() {
	const skinInput = document.getElementById('skin-upload-input');
	skinInput.addEventListener('change', loadEditorSkin);
	const imagesInput = document.getElementById('skin-editor-input');
	imagesInput.addEventListener('change', () => {
		for (const file of imagesInput.files) {
			importSkinImage(file);
		}
	});

	const onChange = (id, type, change) => {
		const input = document.getElementById(id);
		input.addEventListener(type, () => {
			change(defaultSkins[EDITOR_SKIN_ID], input.value);
			renderEditorHelicopter();
		});
	};
	onChange('skin-editor-size', 'input', (skin, value) => {
		skin.size = parseFloat(value);
	});
	onChange('skin-editor-base', 'change', (skin, value) => {
		skin.base = value;
	});
	onChange('skin-editor-notint', 'change', (skin, value) => {
		skin.notint = value;
	});
	document
		.getElementById('show-collision-circle')
		.addEventListener('change', renderEditorHelicopter);

	const idleButton = document.getElementById('stance-idle');
	const movingButton = document.getElementById('stance-moving');
	const setMoving = (isMoving) => {
		isEditorHelicopterMoving = isMoving;
		idleButton.classList.toggle('back', isMoving);
		movingButton.classList.toggle('back', !isMoving);
	};
	idleButton.addEventListener('click', () => setMoving(false));
	movingButton.addEventListener('click', () => setMoving(true));

	// Replaces a picture of the game.
	const spriteSelect = document.getElementById('skin-editor-game-sprites');
	spriteSelect.innerHTML = createImageOptions(Object.keys(textures));
	const spriteInput = document.getElementById('skin-editor-input2');
	spriteInput.addEventListener('change', () => {
		readAsDataUrl(spriteInput.files[0], (dataUrl) => {
			textures[spriteSelect.value] = PIXI.Texture.fromImage(dataUrl);
			spriteInput.value = '';
		});
	});
}

function closeSkinEditor() {
	clearInterval(skinEditorInterval);
	hideElement('skin-editor');
	changeSkin(EDITOR_SKIN_ID);
}

function clearEditorSkin() {
	localStorage.removeItem('skinEditorImages');
	localStorage.removeItem('skinEditorSkinModel');
	defaultSkins[EDITOR_SKIN_ID] = createEmptySkin();
	skinEditorImages = {};
	renderEditorHelicopter();
	renderSkinEditor();
}

function saveEditorSkin() {
	const spec = defaultSkins[EDITOR_SKIN_ID];
	const names = [spec.base, spec.notint, ...spec.rotors.map(({ img }) => img)];
	const images = Object.fromEntries(
		names.map((name) => [name, skinEditorImages[name]]),
	);
	saveAs(
		new Blob([JSON.stringify({ spec, images })], {
			type: 'text/plain;charset=utf-8',
		}),
		`${new Date().toISOString()} defly.io skin.txt`,
	);
}

function loadEditorSkin() {
	const input = document.getElementById('skin-upload-input');
	readAsText(input.files[0], (text) => {
		const { spec, images } = JSON.parse(text);
		defaultSkins[EDITOR_SKIN_ID] = spec;
		for (const [name, url] of Object.entries(images)) {
			skinEditorImages[name] = url;
			textures[name] = PIXI.Texture.fromImage(url);
		}
		saveSkinEditorImages();
		renderEditorHelicopter();
		renderSkinEditor();
		input.value = '';
	});
}

// ---------------------------------------------------------------------------
// Map editor (?map-editor)
// ---------------------------------------------------------------------------

let isMapEditor = false;
let nextEditorId = 1;
let editorBombSpots = []; // A, B
let editorSpawnAreas = []; // by team

function placeBombSpot(index, x, y) {
	if (!editorBombSpots[index]) {
		editorBombSpots[index] = createSprite(
			textures[`capture-blue-${index == 0 ? 'A' : 'B'}`],
			12,
		);
		dotLayer.addChild(editorBombSpots[index]);
	}
	editorBombSpots[index].position.set(x, y);
}

const SPAWN_AREA_SIZE = 9;

// For an arrow to the left, right, up and down
const spawnArrowRotations = [Math.PI, 0, -Math.PI / 2, Math.PI / 2];

// Shows the places in the order in which the players get them.
function drawSpawnPlaces(area, color) {
	const direction = area.spawnDirection;
	area.removeChildren();
	for (let i = 0; i < 16; i++) {
		const row = Math.floor(i / 4) * 3;
		const place = (i % 4) * 3;
		const number = new PIXI.Text(i + 1, {
			fontSize: 24,
			fill: color,
			align: 'center',
		});
		number.scale.set(1 / 24);
		number.anchor.set(0.5);
		if (direction >= 2) {
			number.position.set(place, direction == 3 ? SPAWN_AREA_SIZE - row : row);
		} else {
			number.position.set(direction == 1 ? SPAWN_AREA_SIZE - row : row, place);
		}
		area.addChild(number);
	}
	const arrow = new PIXI.Sprite(textures.marker);
	arrow.anchor.set(0.5);
	arrow.position.set(SPAWN_AREA_SIZE / 2);
	arrow.rotation = spawnArrowRotations[direction];
	arrow.scale.set(0.25 / 24);
	arrow.tint = color;
	area.addChild(arrow);
}

// The same position again turns the area.
function placeSpawnArea(team, x, y, direction = 0) {
	const color = defuseColors[team];
	let area = editorSpawnAreas[team];
	if (!area) {
		area = new PIXI.Graphics();
		area.beginFill(color, 0.5);
		area.drawRect(0, 0, SPAWN_AREA_SIZE, SPAWN_AREA_SIZE);
		area.spawnDirection = direction;
		editorSpawnAreas[team] = area;
		dotLayer.addChild(area);
		drawSpawnPlaces(area, color);
	} else if (area.x == x && area.y == y) {
		area.spawnDirection = (area.spawnDirection + 1) % 4;
		drawSpawnPlaces(area, color);
	}
	area.position.set(x, y);
}

// The direction in which a line leaves one of its dots
function getLineAngleFrom(line, dot) {
	if (line.dot1 == dot) {
		return line.rotation;
	}
	return line.rotation > 0 ? line.rotation - Math.PI : line.rotation + Math.PI;
}

// Ordered by their direction
function getLinesOfDot(dot) {
	const getAngle = (line) => normalizeAngle(getLineAngleFrom(line, dot));
	return Object.values(lines)
		.filter((line) => line.dot1 == dot || line.dot2 == dot)
		.sort((a, b) => getAngle(b) - getAngle(a));
}

function findLine(dotA, dotB) {
	return Object.values(lines).find(
		({ dot1, dot2 }) =>
			(dot1 == dotA && dot2 == dotB) || (dot1 == dotB && dot2 == dotA),
	);
}

function areDotsConnected(dotA, dotB) {
	return findLine(dotA, dotB) !== undefined;
}

// The lines along a loop of dots. The last one goes back to the first dot.
function getLoopPath(dots) {
	return dots.map((dot, i) => findLine(dot, dots[(i + 1) % dots.length]));
}

function isLoopClockwise(dots, path = getLoopPath(dots)) {
	const angles = path.map((line, i) => getLineAngleFrom(line, dots[i]));
	let clockwiseSum = 0;
	let counterclockwiseSum = 0;
	angles.forEach((angle, i) => {
		const nextAngle = angles[(i + 1) % angles.length];
		clockwiseSum += normalizeAngle(
			normalizeAngle(angle) - normalizeAngle(nextAngle + Math.PI),
		);
		counterclockwiseSum += normalizeAngle(
			normalizeAngle(nextAngle) - normalizeAngle(angle + Math.PI),
		);
	});
	return clockwiseSum > counterclockwiseSum;
}

function addEditorZone(dots) {
	const path = getLoopPath(dots);
	const isClockwise = isLoopClockwise(dots, path);
	const message = createPacket(ServerMessage.ZONE_SILENT, 15 + path.length * 5);
	message.setInt32(1, nextEditorId++);
	message.setInt32(5, dots[0].owner);
	message.setFloat32(9, 0); // area score
	message.setInt16(13, path.length);
	path.forEach((line, i) => {
		const isForward = line.dot1 == dots[i];
		message.setInt32(15 + i * 5, line.lineId);
		message.setUint8(19 + i * 5, isForward == isClockwise ? 0 : 1);
	});
	handleZoneAdded(message, false);
}

// Two dots of different teams can be at the same place, with a line between them that
// has no length.
function getSquaredDistanceTo({ dot1, dot2 }, point) {
	const start = dot1.position;
	const end = dot2.position;
	const lengthSquared = start.dst2(end);
	const fraction =
		((point.x - start.x) * (end.x - start.x) +
			(point.y - start.y) * (end.y - start.y)) /
		lengthSquared;
	if (lengthSquared == 0 || fraction < 0) {
		return start.dst2(point);
	}
	if (fraction > 1) {
		return end.dst2(point);
	}
	return point.dst2XY(
		start.x + fraction * (end.x - start.x),
		start.y + fraction * (end.y - start.y),
	);
}

// Fills the area around the cursor that is enclosed by lines, or clears it again.
function toggleEditorZone() {
	const position = getBuildPosition();
	let nearestLine = null;
	let nearestDistance = Infinity;
	for (const line of Object.values(lines)) {
		const distance = getSquaredDistanceTo(line, position);
		if (distance < nearestDistance) {
			nearestDistance = distance;
			nearestLine = line;
		}
	}
	if (!nearestLine) {
		return;
	}
	const { dot1, dot2, leftZoneId, rightZoneId } = nearestLine;
	const isLeftSide = getSideOfLine(position, dot1.position, dot2.position) >= 0;
	const zoneId = isLeftSide ? leftZoneId : rightZoneId;
	if (zoneId > 0) {
		removeZone(zones[zoneId]);
		return;
	}
	const loop = followLines(nearestLine, isLeftSide);
	if (loop.length > 2 && isLoopClockwise(loop) == isLeftSide) {
		addEditorZone(loop);
	}
}

// Goes along the lines from a dot back to it, always turning to the same side.
// Returns the dots.
function followLines(startLine, isLeftSide) {
	const startDot = startLine.dot1;
	const loop = [startDot];
	let line = startLine;
	let dot = startLine.dot2;
	while (dot != startDot) {
		if (loop.includes(dot)) {
			loop.length = loop.indexOf(dot); // It was a dead end.
		}
		loop.push(dot);
		const dotLines = getLinesOfDot(dot);
		const step = isLeftSide ? dotLines.length - 1 : 1;
		line = dotLines[(dotLines.indexOf(line) + step) % dotLines.length];
		dot = line.dot1 == dot ? line.dot2 : line.dot1;
	}
	return loop;
}

// Each row is a kind of thing and its values. The server reads the same files.
function getMapText() {
	const rows = [
		`MAP_WIDTH ${mapWidth}`,
		`MAP_HEIGHT ${mapHeight}`,
		`MAP_SHAPE ${mapShape}`,
	];
	if (isKothMap) {
		const { x1, y1, x2, y2 } = kothCoordinates;
		rows.push(`KOTH ${x1} ${y1} ${x2} ${y2}`);
	}
	editorBombSpots.forEach(({ x, y }, index) => {
		rows.push(`t ${index} ${x} ${y}`);
	});
	editorSpawnAreas.forEach(({ x, y, spawnDirection }, team) => {
		rows.push(`s ${team} ${x} ${y} ${spawnDirection}`);
	});
	for (const { dotId, x, y, owner } of Object.values(dots)) {
		rows.push(`d ${dotId} ${x} ${y}` + (owner == MAP_OWNER ? '' : ` ${owner}`));
	}
	for (const { dot1, dot2 } of Object.values(lines)) {
		rows.push(`l ${dot1.dotId} ${dot2.dotId}`);
	}
	for (const { linePath } of Object.values(zones)) {
		const dotIds = linePath.map(({ dot1, dot2 }, i) => {
			const previousLine = linePath[(i || linePath.length) - 1];
			const isShared = dot1 == previousLine.dot1 || dot1 == previousLine.dot2;
			return (isShared ? dot1 : dot2).dotId;
		});
		rows.push(['z', ...dotIds].join(' '));
	}
	return `${rows.join('\n')}\n`;
}

// A hexagon and a circle have a fixed shape: the side that is too small grows.
function fitMapToShape() {
	if (mapShape == MapShape.HEXAGON) {
		if (mapHeight > (Math.sqrt(3) * mapWidth) / 2) {
			mapWidth = (mapHeight / Math.sqrt(3)) * 2;
		} else if (mapWidth > (mapHeight / Math.sqrt(3)) * 2) {
			mapHeight = (Math.sqrt(3) * mapWidth) / 2;
		}
	} else if (mapShape == MapShape.CIRCLE) {
		mapWidth = Math.max(mapWidth, mapHeight);
		mapHeight = mapWidth;
	}
}

function loadMapText(text) {
	dotLayer.removeChildren();
	lineLayer.removeChildren();
	zoneLayer.removeChildren();
	lineLayer.addChild(previewLine);
	dotLayer.addChild(previewDot);
	dots = {};
	lines = {};
	zones = {};
	activeDot = null;
	previewDot.visible = true;
	previewLine.visible = false;
	editorBombSpots = [];
	editorSpawnAreas = [];
	nextEditorId = 1;
	mapShape = parseInt(/^MAP_SHAPE (\d)/m.exec(text)?.[1]) || 0;
	for (const row of text.split(/\r?\n/)) {
		loadMapRow(...row.split(' '));
	}
	helicopters[localPlayerId].position.set(mapWidth / 2, mapHeight / 2);
	resizeView();
}

function loadMapRow(kind, ...values) {
	switch (kind) {
		case 'MAP_WIDTH':
			mapWidth = parseFloat(values[0]);
			break;
		case 'MAP_HEIGHT':
			mapHeight = parseFloat(values[0]);
			fitMapToShape();
			updateMapGeometry();
			break;
		case 'KOTH': {
			const [x1, y1, x2, y2] = values.map(parseFloat);
			kothCoordinates = { x1, y1, x2, y2 };
			isKothMap = true;
			break;
		}
		case 't': {
			const [index, x, y] = values.map(parseFloat);
			placeBombSpot(index, x, y);
			break;
		}
		case 's': {
			const [team, x, y, direction] = values.map(parseFloat);
			placeSpawnArea(team, x, y, direction);
			break;
		}
		case 'd': {
			const [dotId, x, y, owner = MAP_OWNER] = values.map(parseFloat);
			addEditorDot(owner, x, y, dotId);
			nextEditorId = Math.max(nextEditorId, dotId + 1);
			break;
		}
		case 'l': {
			const [dot1, dot2] = values.map((dotId) => dots[parseInt(dotId)]);
			if (dot1 && dot2 && !areDotsConnected(dot1, dot2)) {
				addEditorLine(dot1.owner, dot1.dotId, dot2.dotId);
			}
			break;
		}
		case 'z': {
			const loop = values
				.map((dotId) => dots[parseInt(dotId)])
				.filter((dot) => dot);
			if (loop.length >= 3) {
				addEditorZone(loop);
			}
			break;
		}
	}
}

const editorMenuButtons = {
	downloadMap: 'Download the map file',
	loadMap: 'Load a map file',
	mapDim: 'Change map dimensions',
	mapShape: 'Switch map shape',
	kothBounds: 'Edit KOTH Bounds',
};

const editorKeyHelp = [
	'WASD: move',
	'Right-Click/space: build a tower',
	'Left-Click: remove tower/cancel wall',
	'+/- and mouse wheel: zoom',
	'=: Reset zoom',
	'F: color grey enclosed area (grey areas appear on the minimap)',
	'G: snap cursor to grid',
	'X: view/hide helicopter',
	'Y: (DEFUSE) place bomb spot A',
	'U: (DEFUSE) place bomb spot B',
	'R: (DEFUSE) place blue spawn area / rotate blue spawn',
	'T: (DEFUSE) place red spawn area / rotate red spawn',
	'N: Change Team Color',
	'B: Load background image trace',
];

function createEditorMenu() {
	const buttons = Object.entries(editorMenuButtons).map(
		([action, label]) =>
			`<div onclick="defly.editor.${action}();" class="button">${label}</div>`,
	);
	const keys = editorKeyHelp.map((text) => `<li>${text}</li>`);
	const menu = document.createElement('div');
	menu.id = 'defuse-editor-help';
	menu.innerHTML =
		'<div style="text-align:center">' +
		'<div id="defuse-help-hide" class="button" onclick="defly.editor.toggleHelp();">Hide menu</div>' +
		'<div style="display:none" id="defuse-help-show" class="button" onclick="defly.editor.toggleHelp();">Show menu</div>' +
		'</div>' +
		'<div id="defuse-help-content">' +
		buttons.join('') +
		'<div style="margin-top:16px;">Key bindings:</div>' +
		`<ul>${keys.join('')}</ul>` +
		'</div>';
	document.body.appendChild(menu);
	const position = document.createElement('div');
	position.id = 'defuse-editor-position';
	document.body.appendChild(position);
}

function startMapEditor() {
	isMapEditor = true;
	updateCommandMaps();
	if (teamColors[0] !== WALL_COLOR) {
		teamColors.unshift(WALL_COLOR);
		teamColorNames.unshift('Walls');
	}
	mapWidth = 210;
	mapHeight = 120;
	playerRadius = playerSpriteScale;
	dotRadius = 0.6;
	bulletRadius = 0.3;
	playerHitboxScale = 0.6763066483560869;
	lineThickness = 0.6;
	maxLineLength = 1000;
	resetEditorZoom();
	upgrades = [128, 8, 8, 8, 2048, 8, 8];
	localTeam = MAP_OWNER;
	textures['tower-kh'] = PIXI.Texture.fromImage('img/tower-kh.png');
	inputState = {
		shooting: false,
		moving: false,
		aimDirection: 0,
		moveDirection: 0,
	};
	createEditorMenu();
	MainLoop.start();
	hideElement('homepage');
	renderer.view.style.display = 'block';
	gameMode = GameMode.DEFUSE;
	localPlayerId = 1;
	playerTeams[localPlayerId] = MAP_OWNER;
	const helicopter = createHelicopter(localPlayerId);
	helicopter.visible = false;
	helicopter.position.set(mapWidth / 2, mapHeight / 2);
	createBuildPreview();
	resizeView();
	editorBackgroundLayer = new PIXI.Container();
	world.addChildAt(editorBackgroundLayer, 0);
	window.addEventListener('wheel', onEditorWheel, true);
	window.addEventListener('keydown', onEditorKeyDown, true);
	window.defly.editor = {
		toggleHelp: toggleEditorHelp,
		downloadMap: downloadEditorMap,
		loadMap: loadEditorMap,
		mapDim: changeEditorMapSize,
		mapShape: changeEditorMapShape,
		kothBounds: changeEditorKothArea,
	};
}

let editorBackgroundLayer;

// The helicopter is as fast on the screen with every zoom.
function resetEditorZoom() {
	viewWidth = 70;
	viewHeight = 40;
	maxPlayerSpeed = 7;
	playerAcceleration = 96;
	playerFriction = 48;
}

function zoomEditor(isCloser) {
	const zoom = (value) => (isCloser ? value / 1.1 : value * 1.1);
	viewWidth = zoom(viewWidth);
	viewHeight = zoom(viewHeight);
	maxPlayerSpeed = zoom(maxPlayerSpeed);
	playerAcceleration = zoom(playerAcceleration);
	playerFriction = zoom(playerFriction);
	resizeView();
}

function onEditorWheel(event) {
	if (event.deltaY != 0) {
		zoomEditor(event.deltaY < 0);
	}
}

function onEditorKeyDown(event) {
	const position = getBuildPosition();
	const x = snapToGrid(position.x);
	const y = snapToGrid(position.y);
	const center = SPAWN_AREA_SIZE / 2;
	switch (event.key) {
		case '+':
			zoomEditor(true);
			break;
		case '-':
			zoomEditor(false);
			break;
		case '=':
			resetEditorZoom();
			resizeView();
			break;
		case 'g':
			gridSnapEnabled = !gridSnapEnabled;
			break;
		case 'x': {
			const helicopter = helicopters[localPlayerId];
			helicopter.visible = !helicopter.visible;
			break;
		}
		case 'n':
			changeEditorTeam();
			break;
		case 'b':
			pickFile('image/*', showEditorBackground);
			break;
		case 'y':
			placeBombSpot(0, x, y);
			break;
		case 'u':
			placeBombSpot(1, x, y);
			break;
		case 'r':
			placeSpawnArea(1, x - center, y - center);
			break;
		case 't':
			placeSpawnArea(2, x - center, y - center);
			break;
		case 'f':
			toggleEditorZone();
			break;
	}
}

function changeEditorTeam() {
	const team = window.prompt(
		'Team ID? 1=grey, 2 = blue, etc up to 13',
		localTeam,
	);
	if (team) {
		localTeam = team;
		previewLine.tint = getTeamColor(localTeam);
		previewDot.tint = getTeamColor(localTeam);
		activeDot = null;
	}
}

// A picture under the map, as large as fits into it
function showEditorBackground(file) {
	const reader = new FileReader();
	reader.onload = () => {
		const image = new Image();
		image.onload = () => {
			const texture = new PIXI.Texture(new PIXI.BaseTexture(image));
			const background = createSprite(
				texture,
				mapWidth,
				(mapWidth / texture.width) * texture.height,
			);
			if (background.height > mapHeight) {
				background.height = mapHeight;
				background.width = (mapHeight / texture.height) * texture.width;
			}
			background.position.set(mapWidth / 2, mapHeight / 2);
			editorBackgroundLayer.removeChildren();
			editorBackgroundLayer.addChild(background);
		};
		image.src = reader.result;
	};
	reader.readAsDataURL(file);
}

function toggleEditorHelp() {
	for (const part of ['content', 'hide', 'show']) {
		const { style } = document.getElementById(`defuse-help-${part}`);
		style.display = style.display === 'none' ? '' : 'none';
	}
}

function downloadEditorMap() {
	saveAs(
		new Blob([getMapText()], { type: 'text/plain;charset=utf-8' }),
		`${new Date().toISOString()} defly.io map.txt`,
	);
}

function loadEditorMap() {
	pickFile('.txt', (file) => {
		readAsText(file, (text) => {
			loadMapText(text);
			showToast(`File loaded: ${file.name}`);
		});
	});
}

function changeEditorMapSize() {
	const width = parseInt(prompt('Map Width?', mapWidth));
	const height = width && parseInt(prompt('Map Height?', mapHeight));
	if (height) {
		mapWidth = width;
		mapHeight = height;
		const helicopter = helicopters[localPlayerId];
		helicopter.x = Math.min(helicopter.x, mapWidth);
		helicopter.y = Math.min(helicopter.y, mapHeight);
		resizeView();
	}
}

function changeEditorMapShape() {
	mapShape = (mapShape + 1) % 3;
	if (mapShape == MapShape.HEXAGON) {
		mapHeight = (Math.sqrt(3) * mapWidth) / 2;
	} else if (mapShape == MapShape.CIRCLE) {
		mapHeight = mapWidth;
	}
	updateMapGeometry();
	resizeView();
}

function changeEditorKothArea() {
	const ask = (question, name) =>
		prompt(question, kothCoordinates ? kothCoordinates[name] : '');
	const x1 = ask(
		'Upper-left X coordinate? (empty to remove KOTH bounds)',
		'x1',
	);
	if (x1) {
		const y1 = ask('Upper-left Y coordinate?', 'y1');
		const x2 = ask('Lower-right X coordinate?', 'x2');
		const y2 = ask('Lower-right Y coordinate?', 'y2');
		kothCoordinates = {
			x1: parseFloat(x1),
			y1: parseFloat(y1),
			x2: parseFloat(x2),
			y2: parseFloat(y2),
		};
		isKothMap = true;
	} else {
		kothCoordinates = null;
		isKothMap = false;
	}
	for (const dot of Object.values(dots)) {
		const wasKothDot = dot.tint == KOTH_COLOR;
		const isKothDot = isKothMap && isInKothArea(dot);
		dot.texture = textures[isKothDot ? 'tower-kh' : 'dot1'];
		dot.tint = isKothDot ? KOTH_COLOR : getTeamColor(dot.owner);
		if (wasKothDot != isKothDot) {
			for (const line of dot.lines) {
				line.tint = dot.tint;
			}
		}
	}
}

function buildEditorDot() {
	const existingDot = findEditorDot((dot) => dot.owner == localTeam);
	if (existingDot) {
		if (
			activeDot &&
			activeDot != existingDot &&
			!areDotsConnected(existingDot, activeDot)
		) {
			addEditorLine(existingDot.owner, activeDot.dotId, existingDot.dotId);
		}
		activeDot = existingDot;
		previewLine.visible = true;
		return;
	}
	const position = getBuildPosition();
	const dotId = addEditorDot(
		localTeam,
		snapToGrid(position.x),
		snapToGrid(position.y),
	);
	if (activeDot != null) {
		addEditorLine(localTeam, activeDot.dotId, dotId);
	}
	activeDot = dots[dotId];
	previewLine.visible = true;
	hasPendingBuild = false;
}

// Returns the dot in the map editor that the next one would be built on.
function findEditorDot(isCandidate) {
	const position = getBuildPosition();
	position.x = snapToGrid(position.x);
	position.y = snapToGrid(position.y);
	return Object.values(dots).find(
		(dot) => isCandidate(dot) && dot.position.dst(position) < dotRadius,
	);
}

// The map editor makes the messages that the server would send.
function addEditorDot(owner, x, y, dotId = nextEditorId++) {
	const message = createPacket(ServerMessage.DOT, 27);
	message.setInt32(1, dotId);
	message.setInt32(5, owner);
	message.setFloat32(9, x);
	message.setFloat32(13, y);
	message.setUint8(17, 1); // hit points
	message.setUint8(18, 1);
	handleDotAdded(message);
	return dotId;
}

function addEditorLine(owner, dot1Id, dot2Id, lineId = nextEditorId++) {
	const message = createPacket(ServerMessage.LINE, 25);
	message.setInt32(1, lineId);
	message.setInt32(5, owner);
	message.setInt32(9, dot1Id);
	message.setInt32(13, dot2Id);
	handleLineAdded(message);
	return lineId;
}

function destroyEditorDot(dot) {
	const message = createPacket(ServerMessage.DOT_DESTROYED, 9);
	message.setInt32(1, dot.dotId);
	handleDotDestroyed(message);
}

// ---------------------------------------------------------------------------
// Start of the page
// ---------------------------------------------------------------------------

function readSharedLink() {
	sharedServer = null;
	const [mode, ...server] = window.location.hash.replace(/^#/, '').split('-');
	if (server.length > 0) {
		// A shared link: the server itself is always the same, only the mode counts.
		const isKnownMode = Object.values(GameMode).includes(parseInt(mode));
		gameMode = isKnownMode ? parseInt(mode) : GameMode.FFA;
		highlightGameMode();
		loadServerList(); // The list of this mode; the one of FFA may already be loading
		sharedServer = server.join('-');
	}
}

function readPageOptions() {
	const options = new URLSearchParams(window.location.search);
	if (options.has('playEpicTourney') || options.has('streamEpicTourney')) {
		isTourney = true;
		isEpicTourney = true;
		gameMode = GameMode.TEAM;
		hideElement('gamemode-0');
		hideElement('gamemode-2');
		hideElement('gamemode-4');
		document.getElementById('gamemode-1').classList.add('selected');
	}
	if (options.has('streamTourney') || options.has('streamEpicTourney')) {
		isTourneyOrganizer = true;
		isTourney = true;
	}
}

// At the start, and when the browser has thrown away the graphics
function recreateRenderer() {
	let display = 'none';
	if (renderer) {
		display = renderer.view.style.display;
		renderer.view.remove();
	}
	renderer = PIXI.autoDetectRenderer(256, 256, {
		antialias: true,
		transparent: false,
		resolution: quality * pixelRatio,
	});
	disablePlugins(renderer);
	renderer.backgroundColor = getBackgroundColor();
	renderer.autoResize = true;
	const { view } = renderer;
	Object.assign(view.style, { position: 'fixed', top: 0, left: 0, display });
	for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
		view.addEventListener(type, onTouch, true);
	}
	view.addEventListener('mousedown', onMouseDown, true);
	view.oncontextmenu = preventContextMenu;
	view.addEventListener('webglcontextlost', (event) => {
		console.error('WebGL context lost', event);
		event.preventDefault();
		MainLoop.stop();
		setTimeout(() => {
			if (renderer.view.getContext('webgl').isContextLost()) {
				console.error('Context was not restored after 1 second, recreating');
				recreateRenderer();
				MainLoop.start();
			}
		}, 1000);
	});
	view.addEventListener('webglcontextrestored', () => {
		console.error('WebGL context restored, recreating');
		recreateRenderer();
		MainLoop.start();
	});
	document.body.appendChild(view);
	resizeView();
}

// Not needed, as the game has its own listeners
function disablePlugins(renderer) {
	for (const name of ['interaction', 'accessibility']) {
		renderer.plugins[name]?.destroy();
		renderer.plugins[name] = null;
	}
}

function preventContextMenu(event) {
	event.preventDefault();
	return false;
}

// From the bottom to the top
function createLayers() {
	const addLayer = () => world.addChild(new PIXI.Container());
	world = new PIXI.Container();
	gridLayer = addLayer();
	borderLayer = addLayer();
	zoneLayer = addLayer();
	lineLayer = addLayer();
	dotLayer = addLayer();
	nameLayer = addLayer();
	overlayLayer = addLayer();
	bulletLayer = addLayer();
	helicopterLayer = addLayer();
	// These do not move with the world.
	controlsLayer = new PIXI.Container();
	announcementLayer = new PIXI.Container();
}

function addListeners() {
	window.addEventListener('resize', resizeView, true);
	window.addEventListener('mousemove', onMouseMove, true);
	window.addEventListener('mouseup', onMouseUp, true);
	window.addEventListener('keydown', onKeyDown, true);
	document.addEventListener('keydown', closePopup);
	window.addEventListener('keyup', onKeyUp, true);
	window.oncontextmenu = preventContextMenu;
	window.addEventListener(
		'blur',
		() => {
			if (gameState == GameState.PLAYING) {
				moveKeys.fill(false);
				updateMoveDirection();
			}
		},
		true,
	);
	document.getElementById('chat-input').onpaste = (event) => {
		event.preventDefault();
	};
	document
		.getElementById('redo-last-upgrade-yes-button')
		.addEventListener('click', () => {
			answerRedoUpgrades(true);
		});
	document
		.getElementById('redo-last-upgrade-no-button')
		.addEventListener('click', () => {
			answerRedoUpgrades(false);
		});
}

function onAssetsLoaded(_loader, resources) {
	readPageOptions();
	loadServerList();
	const failed = Object.values(resources).find(({ error }) => error);
	if (failed) {
		console.error('error loading asset', failed.error);
	}
	textures = resources['img/spritesheet9.json'].textures;
	Object.assign(textures, resources['img/spritesheet92.json'].textures);
	textures.gridpixel = resources.gridpixel.texture;
	textures.gridpixel.baseTexture.mipmap = false;
	textures['wall-line'] = resources['wall-line'].texture;

	hideElement('homepage-loading');
	showElement('homepage-loaded');
	readSharedLink();
	showSkins();
	createControls();
	if (window.location.search == '?skin-editor') {
		openSkinEditor();
	}
	PIXI.loader.load(addMoreSkins);
	if (window.location.search == '?map-editor') {
		startMapEditor();
	}
}

function onLoad() {
	try {
		const savedQuality = localStorage.getItem('quality');
		if (savedQuality) {
			setQuality(savedQuality);
		}
	} catch (error) {
		console.error(error);
	}
	try {
		restoreSettings();
	} catch (error) {
		console.error(error);
	}
	PIXI.ticker.shared.stop();
	minimapCanvas = document.getElementById('minimap-canvas');
	minimapCanvasContext = minimapCanvas.getContext('2d');
	recreateRenderer();
	addListeners();
	createLayers();
	MainLoop.setCallbacks({ update: updateGame, draw: drawGame, end: endFrame });
	PIXI.loader
		.add('img/spritesheet9.json')
		.add('img/spritesheet92.json')
		.add('wall-line', 'img/line1.png')
		.add('gridpixel', 'img/gridpixel.png')
		.load(onAssetsLoaded);
}

window.addEventListener('beforeunload', (event) => {
	if (
		(gameState == GameState.PLAYING &&
			!spectatePosition &&
			!wasKickedForInactivity) ||
		isAdminSpectator ||
		isMapEditor
	) {
		event.returnValue = 'Exit the game?';
		return 'Exit the game?';
	}
});

// ---------------------------------------------------------------------------
// Functions for the HTML, and the start
// ---------------------------------------------------------------------------

// What index.html and the HTML made here call
window.defly = {
	selectMode,
	clickPlay,
	backToHomepage,
	respawn,
	spectate,
	upgrade,
	selectSuperpower,
	setQuality,
	chooseSkin: () => openHomepagePopup('skin-popup'),
	closeSkinSelector: () => closeHomepagePopup('skin-popup'),
	chooseBadge: () => openHomepagePopup('badge-popup'),
	closeBadgeSelector: () => closeHomepagePopup('badge-popup'),
	changeSkinColor,
	changeSkinTab,
	sac: sendAdminCommand,
	selectTeam,
	buyGear: (gear) => tradeGear(gear, false),
	sellGear: (gear) => tradeGear(gear, true),
	changeControls,
	changeTheme,
	changeChatSettings,
	resetSettings,
	joinTourney,
	showChatInput,
	toggleChatInput,
	voteForMap,
	recreateRenderer,
	select1v1Player,
	confirmChallenge,
	answerChallenge,
};

loadBadges();

if (document.readyState !== 'loading') {
	onLoad();
} else {
	document.addEventListener('DOMContentLoaded', onLoad, false);
}
