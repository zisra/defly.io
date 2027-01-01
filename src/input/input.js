// What the player wants to do, and sending it
import { isTeamMode } from '../core/colors.js';
import { ClientMessage } from '../core/constants.js';
import { state } from '../core/state.js';
import {
	destroyEditorDot,
	findEditorDot,
	isMapEditor,
} from '../editors/map-editor.js';
import { buildDot, buildDotSoon } from '../game/building.js';
import { resizeView } from '../game/drawing.js';
import { useSuperpower } from '../game/superpowers.js';
import { clearTeammateMarkers } from '../game/teammate-markers.js';
import { isAdminSpectator } from '../network/connection.js';
import { createPacket } from '../network/messages.js';
import { showAlert } from '../page/popups.js';
import { getBindingName, isAssigned } from './key-bindings.js';

let lastInputSentAt = 0;
let lastAimSentAt = 0;
let hasUnsentInput = false;

export function sendInput() {
	const { shooting, moving, aimDirection, moveDirection } = state.inputState;
	const input = { shooting, moving, aimDirection, moveDirection };
	if (
		state.socket?.readyState == WebSocket.OPEN &&
		((state.helicopters[state.localPlayerId] && !state.spectatePosition) ||
			isAdminSpectator)
	) {
		const ping = state.averagePing || 0;
		const packet = createPacket(ClientMessage.INPUT, 20);
		packet.setUint8(1, (shooting ? 1 : 0) + (moving ? 2 : 0));
		packet.setFloat32(2, moveDirection);
		packet.setFloat32(6, aimDirection);
		packet.setInt16(10, ping);
		packet.setFloat32(12, state.inputState.aimDistance);
		state.socket.send(packet.buffer);
		lastInputSentAt = Date.now();
		state.pingSendTimes.push(lastInputSentAt);
		state.pendingInputs.push({
			turn: state.currentTurn + (ping * 60) / 1000,
			input,
		});
		hasUnsentInput = false;
	}
	if (isMapEditor) {
		state.pendingInputs.push({ turn: state.currentTurn, input });
	}
}

// For input that changes all the time: sends it at most once every 20 ms.
export function sendInputSoon() {
	const now = Date.now();
	if (now - lastAimSentAt > 20) {
		sendInput();
		lastAimSentAt = now;
	} else {
		hasUnsentInput = true;
	}
}

export function sendPendingInput() {
	const now = Date.now();
	const helicopter = state.helicopters[state.localPlayerId];
	if (hasUnsentInput && now - lastInputSentAt >= 20) {
		sendInput();
	} else if ((isTurningLeft || isTurningRight) && helicopter) {
		if (isTurningLeft) {
			state.inputState.aimDirection -= 0.05;
		}
		if (isTurningRight) {
			state.inputState.aimDirection += 0.05;
		}
		helicopter.rotation = state.inputState.aimDirection;
		sendInput();
	}
	if (
		(!state.spectatePosition || isAdminSpectator) &&
		now - lastInputSentAt > 500
	) {
		sendInput();
	}
	if (state.hasPendingBuild && now - state.lastBuildAt > 200) {
		buildDot();
		state.lastBuildAt = now;
	}
}

let isTurningLeft = false;
let isTurningRight = false;
let isBuildKeyDown = false;

// Which of these keys are down: up, down, left, right
export const moveKeys = [false, false, false, false];
const moveCommands = ['MUP', 'MDOWN', 'MLEFT', 'MRIGHT'];

export function updateMoveDirection() {
	if (!isAdminSpectator && !state.helicopters[state.localPlayerId]) {
		return;
	}
	const [up, down, left, right] = moveKeys;
	if (!up && !down && !left && !right) {
		state.inputState.moving = false;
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
	if (!state.inputState.moving || state.inputState.moveDirection != direction) {
		state.inputState.moving = true;
		state.inputState.moveDirection = direction;
		sendInput();
	}
	if (isAdminSpectator) {
		state.trackedPlayerId = 0;
	}
}

export function startCommand(command) {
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
			state.inputState.shooting = true;
			sendInput();
			state.previewLine.visible = false;
			break;
		case 'BUILD':
			if (!isBuildKeyDown && !state.inputState.shooting) {
				isBuildKeyDown = true;
				buildDotSoon();
			}
			break;
		case 'SUPERPOWER':
			if (!state.isSuperpowerActive) {
				useSuperpower();
			}
			break;
	}
}

export function endCommand(command) {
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
			state.inputState.shooting = false;
			sendInput();
			state.previewLine.visible = !!state.activeDot;
			if (isMapEditor) {
				state.activeDot = null;
				state.previewLine.visible = false;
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
			if (state.moveWithMouseEnabled) {
				toggleMoveWithMouse();
			}
			break;
		case 'TEAMMATES':
			if (isTeamMode()) {
				const wereShown = state.areTeammateMarkersShown;
				clearTeammateMarkers();
				state.areTeammateMarkersShown = !wereShown;
			}
			break;
	}
}

let moveWithMouseToggleCount = 0;

function toggleMoveWithMouse() {
	moveWithMouseToggleCount++;
	state.isMovingWithMouse = !state.isMovingWithMouse;
	resizeView();
	state.inputState.moving = false;
	sendInput();
	if (moveWithMouseToggleCount < 4) {
		const [binding] = state.customKeyboardCommands.MOVEWMOUSE;
		const shortcut = isAssigned(binding)
			? ` (shortcut: ${getBindingName(binding)})`
			: '';
		showAlert(
			`Move with mouse ${state.isMovingWithMouse ? 'ENABLED' : 'DISABLED'}${shortcut}`,
			2000,
		);
	}
}
