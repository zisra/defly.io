// The keyboard
import {
	AdminCommand,
	GameMode,
	GameState,
	LARGE_MINIMAP_SIZE,
	MINIMAP_SIZE,
} from '../core/constants.js';
import { toggleElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { isMapEditor } from '../editors/map-editor.js';
import { resizeView } from '../game/drawing.js';
import { upgrade } from '../game/levels.js';
import { toggleTeamBars } from '../game/scores.js';
import { playerListInterval } from '../modes/teams.js';
import { isAdminSpectator, sendAdminCommand } from '../network/connection.js';
import { sendChatMessage, showChatInput } from '../page/chat.js';
import { showAlert } from '../page/popups.js';
import { endCommand, startCommand } from './input.js';
import { commandsByCode } from './key-bindings.js';

// Old browsers only know the number of a key.
function isKey(event, code, keyCode) {
	return event.code ? event.code == code : event.keyCode == keyCode;
}

export function onKeyDown(event) {
	const chatInput = document.getElementById('chat-input');
	if (
		!event.isTrusted ||
		!(event instanceof KeyboardEvent) ||
		(state.gameState != GameState.PLAYING && !isMapEditor) ||
		(state.gameMode == GameMode.DUEL && state.spectatePosition) ||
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

export function onKeyUp(event) {
	const isIn1v1Lobby =
		state.gameMode == GameMode.DUEL && !!state.spectatePosition;
	if (
		!event.isTrusted ||
		!(event instanceof KeyboardEvent) ||
		(state.gameState != GameState.PLAYING && !isMapEditor && !isIn1v1Lobby)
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
		state.gridVersion = (state.gridVersion + 1) % 2;
		showAlert(`grid version = ${state.gridVersion}`, 3000);
		resizeView();
	} else if (event.code == 'KeyO' && !isMapEditor) {
		state.isInterpolationEnabled = !state.isInterpolationEnabled;
		showAlert(`interpolation = ${state.isInterpolationEnabled}`, 3000);
	}
}

// Keys for the organizer of a tournament. Returns whether it was one of them.
function handleAdminKey(event) {
	const minimap = document.getElementById('minimap');
	const resizeMinimap = (width, height, scale) => {
		minimap.style.width = `${width}px`;
		minimap.style.height = `${height}px`;
		state.minimapCanvas.style.transform =
			scale == 1 ? 'none' : `scale(${scale})`;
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
		clearInterval(state.followLeaderInterval);
		state.followLeaderInterval = null;
	} else if (isKey(event, 'KeyY', 89)) {
		clearInterval(playerListInterval);
	} else if (isKey(event, 'KeyN', 78)) {
		sendAdminCommand(AdminCommand.RESTART);
	} else if (event.keyCode == 77) {
		// M: the large or the small minimap
		const { width, height } = state.minimapCanvas;
		const scale =
			state.minimapCanvas.style.transform == 'none'
				? MINIMAP_SIZE / LARGE_MINIMAP_SIZE
				: 1;
		resizeMinimap(width * scale, height * scale, scale);
	} else if (event.keyCode == 70) {
		// F: as large as the screen
		const { width, height } = state.minimapCanvas;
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
