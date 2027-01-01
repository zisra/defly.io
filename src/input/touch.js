// Joysticks and buttons on touch screens
import * as PIXI from 'pixi.js';
import { GameMode, GameState } from '../core/constants.js';
import { showElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { buildDotSoon } from '../game/building.js';
import { isSpectating, spectatePlayer } from '../game/spectating.js';
import { useSuperpower } from '../game/superpowers.js';
import { isAdminSpectator } from '../network/connection.js';
import { sendInput, sendInputSoon } from './input.js';
import { aimAt } from './mouse.js';

export function createControls() {
	const addJoystickPart = (alpha) => {
		const sprite = new PIXI.Sprite(state.textures.shoot);
		sprite.visible = false;
		sprite.tint = 0x000000;
		sprite.alpha = alpha;
		sprite.anchor.set(0.5);
		return state.controlsLayer.addChild(sprite);
	};
	state.moveJoystickBase = addJoystickPart(0.1);
	state.moveJoystickKnob = addJoystickPart(0.3);
	state.aimJoystickBase = addJoystickPart(0.1);
	state.aimJoystickKnob = addJoystickPart(0.3);
	state.buildButton = new PIXI.Sprite(state.textures.build);
	state.buildButton.visible = false;
	state.buildButton.anchor.set(0.5);
	state.buildButton.alpha = 0.5;
	state.controlsLayer.addChild(state.buildButton);
}

let moveTouchStart;

let aimTouchStart;

let lastTouchStart;
let lastTap;

export function onTouch(event) {
	if (state.gameState != GameState.PLAYING) {
		return;
	}
	if (
		isSpectating() &&
		state.gameMode != GameMode.DEFUSE &&
		state.gameMode != GameMode.DUEL
	) {
		showElement('respawn');
	}
	if (state.gameMode == GameMode.DUEL && state.spectatePosition) {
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
	if (isOnBuildButton(touch) && !state.inputState.shooting) {
		buildDotSoon();
		lastTouchStart = null;
	} else if (touch.clientX <= window.innerWidth / 2) {
		moveTouchStart = copyTouch(touch);
		showJoystick(state.moveJoystickBase, state.moveJoystickKnob, touch);
	} else {
		aimTouchStart = copyTouch(touch);
		showJoystick(state.aimJoystickBase, state.aimJoystickKnob, touch);
	}
}

function onTouchMove(touch) {
	if (!state.helicopters[state.localPlayerId]) {
		return;
	}
	if (isSameTouch(touch, moveTouchStart)) {
		const distance = getTouchDistance(touch, moveTouchStart);
		const angle = getTouchAngle(moveTouchStart, touch);
		if (distance >= state.pixelsPerCm * 0.2) {
			state.inputState.moveDirection = angle;
			state.inputState.moving = true;
			sendInputSoon();
		}
		moveJoystickKnobTo(
			state.moveJoystickBase,
			state.moveJoystickKnob,
			touch,
			distance,
			angle,
		);
		if (distance >= state.pixelsPerCm * 0.4) {
			// The joystick follows, so that turning around never takes a long way.
			const baseDistance = Math.min(distance, state.pixelsPerCm);
			moveTouchStart.clientX =
				touch.clientX + Math.cos(angle + Math.PI) * baseDistance;
			moveTouchStart.clientY =
				touch.clientY + Math.sin(angle + Math.PI) * baseDistance;
			state.moveJoystickBase.position.set(
				moveTouchStart.clientX,
				moveTouchStart.clientY,
			);
		}
	} else if (isSameTouch(touch, aimTouchStart)) {
		const distance = getTouchDistance(touch, aimTouchStart);
		const angle = getTouchAngle(aimTouchStart, touch);
		state.inputState.aimDirection = angle;
		state.helicopters[state.localPlayerId].rotation = angle;
		state.inputState.shooting = true;
		sendInputSoon();
		moveJoystickKnobTo(
			state.aimJoystickBase,
			state.aimJoystickKnob,
			touch,
			distance,
			angle,
		);
	}
}

function onTouchEnd(touch) {
	if (isSameTouch(touch, moveTouchStart)) {
		state.inputState.moving = false;
		sendInput();
		hideJoystick(state.moveJoystickBase, state.moveJoystickKnob);
		moveTouchStart = null;
	} else if (isSameTouch(touch, aimTouchStart)) {
		state.inputState.shooting = false;
		sendInput();
		hideJoystick(state.aimJoystickBase, state.aimJoystickKnob);
		aimTouchStart = null;
	}
	const now = Date.now();
	const isTap =
		isSameTouch(touch, lastTouchStart) &&
		now - lastTouchStart.time < 250 &&
		getTouchDistance(touch, lastTouchStart) < state.pixelsPerCm * 0.2;
	if (isTap) {
		const isDoubleTap =
			lastTap &&
			now - lastTap.time < 250 &&
			getTouchDistance(touch, lastTap) < state.pixelsPerCm * 0.2;
		if (isDoubleTap) {
			const { aimDirection, aimDistance } = state.inputState;
			aimAt(touch.clientX, touch.clientY);
			useSuperpower();
			state.inputState.aimDirection = aimDirection;
			state.inputState.aimDistance = aimDistance;
		}
		lastTap = { ...copyTouch(touch), time: now };
	}
}

function isOnBuildButton(touch) {
	return (
		(touch.clientX - state.buildButton.x) ** 2 +
			(touch.clientY - state.buildButton.y) ** 2 <=
		state.buildButton.width ** 2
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
	base.width = state.pixelsPerCm;
	base.height = state.pixelsPerCm;
	knob.width = state.pixelsPerCm / 2;
	knob.height = state.pixelsPerCm / 2;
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
	const maxDistance = state.pixelsPerCm * 0.4;
	if (distance >= maxDistance) {
		knob.x = base.x + Math.cos(angle) * state.pixelsPerCm * 0.4;
		knob.y = base.y + Math.sin(angle) * state.pixelsPerCm * 0.4;
	} else {
		knob.position.set(touch.clientX, touch.clientY);
	}
}
