// Start of a game, and every respawn and round
import anime from 'animejs';
import * as PIXI from 'pixi.js';
import { isTeamMode } from '../core/colors.js';
import {
	AdminCommand,
	ClientMessage,
	GameMode,
	GameState,
	MAP_OWNER,
	MINUTE,
	SECOND,
	WALL_COLOR,
	superpowerNames,
} from '../core/constants.js';
import { isMobile } from '../core/device.js';
import { SpatialGrid, updateMapGeometry } from '../core/geometry.js';
import { escapeText, hideElement, showElement } from '../core/helpers.js';
import { MainLoop } from '../core/main-loop.js';
import { playerSpriteScale, state } from '../core/state.js';
import { moveKeys } from '../input/input.js';
import { getBindingName, updateCommandMaps } from '../input/key-bindings.js';
import { leaveLobby } from '../modes/duels.js';
import { teamListTimeout } from '../modes/teams.js';
import {
	isAdminSpectator,
	sendAdminCommand,
	sendPing,
} from '../network/connection.js';
import { createPacket, readString } from '../network/messages.js';
import { addInfoMessage } from '../page/chat.js';
import { applyTheme } from '../page/settings.js';
import { defaultSkins } from '../skins/default-skins.js';
import { createBuildPreview } from './building.js';
import { resizeView } from './drawing.js';
import { createHelicopter } from './helicopters.js';
import { setUpMinimap } from './minimap.js';
import { showTeamScoreBars } from './scores.js';

// Comes with every respawn and round, too
export function handleSpawn(view) {
	updateCommandMaps();
	resetGame();
	const spawnPosition = readSpawnSettings(view);
	updateMapGeometry();
	state.dotGrid = new SpatialGrid(state.mapWidth, state.mapHeight, 2);
	state.lineGrid = new SpatialGrid(state.mapWidth, state.mapHeight, 2);
	if (state.gameMode != GameMode.DUEL) {
		state.playerNames[state.localPlayerId] = state.username;
	}
	state.playerSkins[state.localPlayerId] = state.selectedSkin;
	createHelicopter(state.localPlayerId);
	releaseOwnColor();
	state.helicopters[state.localPlayerId].x = spawnPosition.x;
	state.helicopters[state.localPlayerId].y = spawnPosition.y;
	createBuildPreview();
	state.gameState = GameState.PLAYING;
	resizeView();
	MainLoop.start();
	state.renderer.view.style.display = 'block';
	if (state.gameMode == GameMode.TEAM) {
		showTeamScoreBars();
	}
	showGameInterface();
	setUpMinimap();
	sendPing();
	welcomeToTeam();
	if (state.gameMode == GameMode.DEFUSE && !isAdminSpectator) {
		showElement('buy-screen');
	}
	applyTheme();
	state.lastServerMessageAt = Date.now();
	if (isAdminSpectator) {
		state.helicopters[state.localPlayerId].visible = false;
		state.previewLine.visible = false;
		state.previewDot.visible = false;
		state.spectatePosition = state.helicopters[state.localPlayerId].position;
		clearTimeout(teamListTimeout);
	}
	if (!state.isTourney) {
		window.location.hash = `#${state.gameMode}-${state.serverUri.replace('.defly.io', '')}`;
	}
	if (
		state.isTourneyOrganizer &&
		!state.followLeaderInterval &&
		state.gameMode == GameMode.FFA
	) {
		sendAdminCommand(AdminCommand.FOLLOW_LEADER);
		state.followLeaderInterval = setInterval(() => {
			sendAdminCommand(AdminCommand.FOLLOW_LEADER);
		}, MINUTE);
	}
	if (state.tourneyCountdownInterval) {
		clearInterval(state.tourneyCountdownInterval);
		state.tourneyCountdownInterval = null;
	}
	if (state.gameMode == GameMode.DUEL) {
		if (state.duelOpponentId != 0) {
			startDuel();
		} else {
			// In the lobby
			state.spectatePosition = state.helicopters[state.localPlayerId].position;
			state.helicopters[state.localPlayerId].visible = false;
		}
	}
}

function resetGame() {
	for (const layer of [
		state.gridLayer,
		state.borderLayer,
		state.nameLayer,
		state.zoneLayer,
		state.lineLayer,
		state.dotLayer,
		state.overlayLayer,
		state.bulletLayer,
		state.helicopterLayer,
		state.announcementLayer,
	]) {
		layer.removeChildren();
	}
	state.spawnFailures = 0;
	state.helicopters = {};
	state.dots = {};
	state.lines = {};
	state.bullets = {};
	state.zones = {};
	state.bombSpots = [];
	state.activeDot = null;
	state.spectatePosition = null;
	state.trackedPlayerId = 0;
	state.roundState = 0;
	state.playerLevel = 0;
	state.levelProgress = 0;
	state.upgrades = [0, 0, 0, 0, 0, 0, 0];
	state.previousUpgrades = [0, 0, 0, 0, 0, 0, 0];
	state.upgradePointsToSpend = 0;
	state.selectedSuperpowerId = -1;
	state.isSuperpowerActive = false;
	state.inputState = {
		shooting: false,
		moving: false,
		aimDirection: 0,
		moveDirection: 0,
	};
	state.pendingInputs = [];
	state.pendingServerUpdates = [];
	state.serverTurn = 0;
}

// Returns the position. Older servers leave out fields at the end.
function readSpawnSettings(view) {
	state.localPlayerId = view.getInt32(1);
	state.currentTurn = view.getInt32(5);
	state.mapWidth = view.getFloat32(9);
	state.mapHeight = view.getFloat32(13);
	state.playerRadius = view.getFloat32(17) * playerSpriteScale;
	state.dotRadius = view.getFloat32(21);
	state.bulletRadius = view.getFloat32(25);
	state.playerHitboxScale = view.getFloat32(29);
	state.lineThickness = view.getFloat32(33);
	state.maxPlayerSpeed = view.getFloat32(37);
	state.playerAcceleration = view.getFloat32(41);
	state.playerFriction = view.getFloat32(45);
	// Byte 49 is a float the client does not use.
	state.maxLineLength = view.getFloat32(53);
	state.viewWidth = view.getFloat32(57);
	state.viewHeight = view.getFloat32(61);
	const position = { x: view.getFloat32(65), y: view.getFloat32(69) };
	if (view.byteLength >= 76) {
		state.localTeam = view.getInt32(73);
		state.playerTeams[state.localPlayerId] = state.localTeam;
	}
	if (view.byteLength >= 80) {
		state.mapShape = view.getInt32(77);
	}
	if (view.byteLength >= 82) {
		state.mapWallTeams = view.getUint8(81);
		if (
			(state.gameMode == GameMode.FFA || state.gameMode == GameMode.DUEL) &&
			state.mapWallTeams >= 1
		) {
			state.assignedColors[MAP_OWNER] = WALL_COLOR;
		}
	}
	if (view.byteLength >= 83) {
		const flags = view.getUint8(82);
		state.areMinimapPlayersHidden = (flags & 1) > 0;
		state.areMinimapWallsProtected = (flags & 2) > 0;
		// 4 was Creeper mode, which this client does not have.
	}
	const superpowersOffset = 83 + state.maxUpgrades.length;
	if (view.byteLength >= superpowersOffset) {
		for (let i = 0; i < state.maxUpgrades.length; i++) {
			state.maxUpgrades[i] = view.getUint8(83 + i);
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
		.getElementsByTagName(
			'table',
		)[0].innerHTML = `<tr>${nameCells}</tr><tr>${iconCells}</tr>`;
	if (view.byteLength >= offset + 1) {
		const durationCount = view.getUint8(offset++);
		for (let i = 0; i < durationCount; i++) {
			state.superpowerDurations[i] = view.getFloat32(offset);
			state.superpowerCooldowns[i] = view.getFloat32(offset + 4);
			offset += 8;
		}
	}
}

// Players who had the color of the local player get another one.
function releaseOwnColor() {
	const ownColor = state.assignedColors[state.localPlayerId];
	for (const ownerId of Object.keys(state.assignedColors)) {
		if (
			ownerId != state.localPlayerId &&
			state.assignedColors[ownerId] == ownColor
		) {
			delete state.assignedColors[ownerId];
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
	if (state.gameMode != GameMode.DEFUSE) {
		showElement('xp-block');
	}
	if (state.gameMode == GameMode.DUEL) {
		document
			.getElementById('xp-block')
			.getElementsByClassName('score-bar')[0].style.display = 'none';
		hideElement('xp-bar');
	}
	document.getElementById('level-value').innerHTML = 0;
	document.getElementById('xp-value').style.width = '0%';
	document.getElementById('upgrade-points').innerHTML = '0';
	for (let i = 0; i < state.upgrades.length; i++) {
		showElement(`skill-plus-${i}`);
	}
	hideElement('superpower-fuel');
	hideElement('choose-superpower');
	document.getElementById('lb-player-points').innerHTML = 0;
	document.getElementById('lb-player-name').innerHTML = state.username
		? escapeText(state.username)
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
		state.welcomedTeam == state.localTeam
	) {
		return;
	}
	const isFirstTime = state.welcomedTeam == 0;
	state.welcomedTeam = state.localTeam;
	const binding = state.customKeyboardCommands.TEAMMATES[0];
	const teammatesHint =
		binding && Object.keys(binding).length > 0
			? ` Press [${getBindingName(binding)}] to show your teammates positions`
			: '';
	addInfoMessage(
		`Welcome to Team ${state.teamColorNames[state.localTeam - 1]}.${teammatesHint}`,
	);
	if (isFirstTime && !state.isChatDisabled) {
		addInfoMessage('Press ENTER to chat with your teammates');
	}
}

function startDuel() {
	hideElement('spectate-1v1-ui');
	leaveLobby();
	state.inputState.moving = false;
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
export function handleForcedSkins(view) {
	state.forcedSkins = [];
	for (const id of readString(view, 1).split(/[ ,-]+/)) {
		const skinId = parseInt(id);
		if (defaultSkins[skinId]) {
			state.forcedSkins.push(skinId);
		} else {
			console.error('Skin id does not exists', skinId);
		}
	}
}

export function handleMapVote(view) {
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

export function voteForMap(index) {
	hideElement('map-vote');
	const packet = createPacket(ClientMessage.MAP_VOTE, 2);
	packet.setUint8(1, mapVoteCandidates[index].id);
	state.socket.send(packet.buffer);
}

export function handleKothBounds(view) {
	state.kothCoordinates = {
		x1: view.getFloat32(1),
		y1: view.getFloat32(5),
		x2: view.getFloat32(9),
		y2: view.getFloat32(13),
	};
	state.isKothMap = true;
	state.textures['tower-kh'] = PIXI.Texture.fromImage('img/tower-kh.png');
}

export function isInKothArea({ x, y }) {
	const { x1, y1, x2, y2 } = state.kothCoordinates;
	return x >= x1 && x <= x2 && y >= y1 && y <= y2;
}
