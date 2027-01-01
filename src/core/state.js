import {
	GameMode,
	GameState,
	MapShape,
	colorNames,
	defaultKeyboardCommands,
	defaultTeamColors,
} from './constants.js';
import { getPixelsPerCm } from './device.js';

// Everything that more than one file changes. All files share this one object.
export const state = {
	// Connection
	socket: undefined,
	regions: undefined, // The server list
	serverUri: '192.168.0.12:3000',
	sharedServer: undefined,
	isLeavingServer: false,
	wasKickedForInactivity: false,
	pingSentAt: undefined,
	pingSendTimes: [],
	averagePing: undefined,

	// Turns are simulation steps, 60 per second.
	serverTurn: 0,
	currentTurn: 0,

	// How many turns the game may run ahead of the server
	frameShiftMin: 0,
	frameShiftMax: 2,
	frameShift: 0,
	showFrameShift: false,
	pendingServerUpdates: [],
	pendingInputs: [],

	// Game and mode
	gameState: GameState.HOME,
	gameMode: GameMode.FFA,
	initialGameMode: 0,
	hasRequestedPlay: false,
	gamesPlayed: 0,
	duelOpponentId: 0,
	lobbyPlayers: {},

	// Defuse
	roundState: 0,
	roundTimeLeft: 0,
	roundsWon: 0,
	roundsPlayed: 0,

	// Tournaments
	isTourney: false,
	isEpicTourney: false,
	isTourneyOrganizer: false,
	hasRequestedTourney: false,
	tourneyEvent: null,
	tourneyCountdownInterval: undefined,

	// The map
	mapShape: MapShape.RECTANGLE,
	mapWidth: undefined,
	mapHeight: undefined,
	mapWallTeams: 0,
	isKothMap: false,
	kothCoordinates: null,
	dots: {},
	lines: {},
	zones: {},
	bullets: {},
	helicopters: {},
	dotGrid: undefined,
	lineGrid: undefined,

	// Players, by player id. Id -1 is the preview on the home page.
	playerNames: {},
	playerBadges: {},
	playerTeams: {},
	playerSkins: {},
	assignedColors: {},
	localPlayerId: -1,
	localCloneId: -1,
	localTeam: -1,
	trackedPlayerId: 0,
	username: undefined,
	selectedSkin: localStorage.getItem('playerSkin') || 1,
	selectedColor: localStorage.getItem('playerSkinColor') || -1,
	forcedSkins: undefined,

	// Sizes and speeds, sent by the server with every spawn
	playerRadius: undefined,
	dotRadius: undefined,
	bulletRadius: undefined,
	maxLineLength: undefined,
	maxPlayerSpeed: 9,
	playerAcceleration: 48,
	playerFriction: 24,
	playerHitboxScale: 0.6763066483560869,
	lineThickness: 0.1,

	// This life
	deathTurn: undefined,
	spectatePosition: undefined,
	kills: 0,
	deaths: 0,
	zonesCaptured: 0,
	dotsDestroyed: 0,
	playerLevel: undefined,
	levelProgress: undefined,
	maxUpgrades: [8, 8, 8, 8, 8, 8, 8],
	upgrades: [],
	previousUpgrades: [],
	changedUpgradeIndices: [],
	upgradePointsToSpend: 20,
	selectedSuperpowerId: -1,
	superpowerCharge: 0,
	isSuperpowerActive: false,
	superpowerDurations: [10, 10, 10, 10, 10, 1, 10],
	superpowerCooldowns: [30, 30, 30, 30, 30, 30, 30],

	// Input
	inputState: undefined,
	mouseX: 0,
	mouseY: 0,
	moveWithMouseEnabled: false,
	isMovingWithMouse: false,
	gridSnapEnabled: false,

	// Settings
	quality: 1,
	chatSize: 2,
	isDarkTheme: false,
	isColorBlindMode: false,
	isChatDisabled: false,
	isInfoLogDisabled: false,

	// View
	renderer: undefined,
	textures: undefined,
	world: undefined,
	gridLayer: undefined,
	borderLayer: undefined,
	zoneLayer: undefined,
	lineLayer: undefined,
	dotLayer: undefined,
	bulletLayer: undefined,
	helicopterLayer: undefined,
	nameLayer: undefined,
	overlayLayer: undefined,
	announcementLayer: undefined,
	controlsLayer: undefined,
	viewWidth: undefined,
	viewHeight: undefined,
	visibleWidth: undefined,
	visibleHeight: undefined,
	isScreenShaking: false,
	screenShakeStartedAt: 0,

	// The line and dot that would be built now
	previewLine: undefined,
	previewDot: undefined,

	// Controls on touch screens
	moveJoystickBase: undefined,
	moveJoystickKnob: undefined,
	aimJoystickBase: undefined,
	aimJoystickKnob: undefined,
	buildButton: undefined,
	mouseMoveCircle: undefined,

	// Minimap
	minimapCanvas: undefined,
	minimapCanvasContext: undefined,
	minimapImage: undefined,
	previousMinimapImage: undefined,
	areMinimapPlayersHidden: false,
	areMinimapWallsProtected: false,

	// Parts of other files that are also changed from outside
	pixelsPerCm: getPixelsPerCm(),
	teamColors: defaultTeamColors.slice(),
	teamCount: 0,
	teamColorNames: colorNames.slice(),
	hasCustomTeamNames: false,
	customKeyboardCommands: JSON.parse(JSON.stringify(defaultKeyboardCommands)),
	startSessionTimeout: undefined,
	welcomedTeam: 0,
	tourneyOrganizerCode: undefined,
	lastServerMessageAt: 0,
	spawnFailures: 0,
	followLeaderInterval: undefined,
	spectateHintTimeout: undefined,
	activeDot: null,
	confetti: undefined,
	bombSpots: [],
	lastBuildAt: 0,
	hasPendingBuild: false,
	gridVersion: 1, // The second grid. The live client starts with 0.
	hasConnectionIssue: false,
	isInterpolationEnabled: false,
	areTeammateMarkersShown: false,
};

export const playerSpriteScale = state.playerHitboxScale / 0.5036440950091954;
