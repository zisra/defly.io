// The mouse
import { GameMode, GameState } from '../core/constants.js';
import { showElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { isMapEditor } from '../editors/map-editor.js';
import { getBuildPosition, snapToGrid } from '../game/building.js';
import { isDeathAnimationPlaying } from '../game/deaths.js';
import { isSpectating, spectatePlayer } from '../game/spectating.js';
import { isAdminSpectator } from '../network/connection.js';
import { endCommand, sendInputSoon, startCommand } from './input.js';
import { commandsByButton } from './key-bindings.js';

export function onMouseMove(event) {
	if (
		(state.gameState != GameState.PLAYING && !isMapEditor) ||
		(state.gameMode == GameMode.DUEL && state.spectatePosition)
	) {
		return;
	}
	state.mouseX = event.clientX;
	state.mouseY = event.clientY;
	if (state.helicopters[state.localPlayerId]) {
		aimAt(state.mouseX, state.mouseY);
		state.helicopters[state.localPlayerId].rotation =
			state.inputState.aimDirection;
		if (state.isMovingWithMouse) {
			state.inputState.moveDirection = state.inputState.aimDirection;
			state.inputState.moving =
				state.inputState.aimDistance > state.playerRadius * 4;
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
export function aimAt(clientX, clientY) {
	const x = clientX - window.innerWidth / 2;
	const y = clientY - window.innerHeight / 2;
	state.inputState.aimDirection = Math.atan2(y, x);
	state.inputState.aimDistance =
		Math.sqrt(y ** 2 + x ** 2) / state.world.scale.x;
}

export function onMouseDown(event) {
	if (
		!isAdminSpectator &&
		isSpectating() &&
		!isDeathAnimationPlaying &&
		state.gameMode != GameMode.DEFUSE &&
		state.gameMode != GameMode.DUEL
	) {
		showElement('respawn');
	}
	if (
		(state.gameState != GameState.PLAYING && !isMapEditor) ||
		(state.gameMode == GameMode.DUEL && state.spectatePosition)
	) {
		return;
	}
	if (isSpectating()) {
		if (
			state.gameMode == GameMode.DEFUSE ||
			isAdminSpectator ||
			!state.trackedPlayerId
		) {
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

export function onMouseUp(event) {
	if (
		(state.gameState != GameState.PLAYING && !isMapEditor) ||
		(state.gameMode == GameMode.DUEL && state.spectatePosition) ||
		(isMapEditor && event.target.parentElement?.id == 'defuse-help-content')
	) {
		return;
	}
	const command = commandsByButton[event.button];
	if (command !== undefined) {
		endCommand(command);
	}
}
