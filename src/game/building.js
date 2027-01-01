// Building dots, and the preview of the next one
import * as PIXI from 'pixi.js';
import { getPlayerColor } from '../core/colors.js';
import {
	BUILD_DISTANCE_UPGRADE,
	ClientMessage,
	gridCellSize,
} from '../core/constants.js';
import { isMobile } from '../core/device.js';
import { clampToMap } from '../core/geometry.js';
import { state } from '../core/state.js';
import { buildEditorDot, isMapEditor } from '../editors/map-editor.js';
import { createPacket } from '../network/messages.js';
import { createSprite } from '../skins/skins.js';
import { isSpectating } from './spectating.js';

export function createBuildPreview() {
	const color = getPlayerColor(state.localPlayerId);
	state.previewLine = new PIXI.Sprite(state.textures['wall-line']);
	state.previewLine.anchor.set(0.5);
	state.previewLine.height = state.lineThickness;
	state.previewLine.alpha = 0.2;
	state.previewLine.tint = color;
	state.previewLine.visible = false;
	state.lineLayer.addChild(state.previewLine);
	state.previewDot = createSprite(state.textures.dot1, state.dotRadius * 2);
	state.previewDot.alpha = 0.2;
	state.previewDot.tint = color;
	state.previewDot.visible = false;
	state.dotLayer.addChild(state.previewDot);
}

// The transparent dot where the next one would be built, and the line to it
export function updateBuildPreview(camera) {
	if (!camera) {
		if (state.previewLine) {
			state.previewLine.visible = false;
			state.previewDot.visible = false;
		}
		return;
	}
	const canBuild = !isSpectating() && !state.inputState.shooting;
	const position = getBuildPosition(camera);
	const x = snapToGrid(position.x);
	const y = snapToGrid(position.y);
	if (state.activeDot) {
		const angle = Math.atan2(y - state.activeDot.y, x - state.activeDot.x);
		const startRadius = state.activeDot.size * 0.9;
		const endRadius = (state.previewDot.width * 0.9) / 2;
		state.previewLine.rotation = angle;
		state.previewLine.x =
			(state.activeDot.x +
				Math.cos(angle) * startRadius +
				x -
				Math.cos(angle) * endRadius) /
			2;
		state.previewLine.y =
			(state.activeDot.y +
				Math.sin(angle) * startRadius +
				y -
				Math.sin(angle) * endRadius) /
			2;
		state.previewLine.width =
			Math.sqrt((state.activeDot.x - x) ** 2 + (state.activeDot.y - y) ** 2) -
			(state.activeDot.size + state.previewDot.width / 2) * 0.9;
		const distance = state.activeDot.position.dst(position);
		state.previewLine.visible = canBuild && distance < state.maxLineLength;
		// Gets thinner when it is almost too long.
		state.previewLine.height =
			distance > state.maxLineLength * 0.8
				? ((1 - distance / state.maxLineLength) / 0.2) * state.lineThickness
				: state.lineThickness;
	} else {
		state.previewLine.visible = false;
	}
	state.previewDot.visible = canBuild;
	if (canBuild) {
		state.previewDot.position.set(x, y);
	}
}

// Where a dot would be built now
export function getBuildPosition(
	origin = state.helicopters[state.localPlayerId],
) {
	if (state.spectatePosition) {
		return state.spectatePosition;
	}
	let distance = state.upgrades[BUILD_DISTANCE_UPGRADE] / 2;
	if (!isMobile && state.inputState.aimDistance > 0) {
		distance = Math.min(state.inputState.aimDistance, distance);
	}
	const position = new PIXI.Point(
		origin.x + distance * Math.cos(state.inputState.aimDirection),
		origin.y + distance * Math.sin(state.inputState.aimDirection),
	);
	clampToMap(position);
	return position;
}

export function snapToGrid(value) {
	return state.gridSnapEnabled
		? Math.round(value / gridCellSize) * gridCellSize
		: value;
}

export function buildDot() {
	if (state.spectatePosition) {
		return;
	}
	if (isMapEditor) {
		buildEditorDot();
	} else {
		state.socket.send(createPacket(ClientMessage.BUILD_DOT).buffer);
		state.hasPendingBuild = false;
	}
}

// At most one every 200 ms. One that comes too early is built later.
export function buildDotSoon() {
	const now = Date.now();
	if (now - state.lastBuildAt > 200) {
		buildDot();
		state.lastBuildAt = now;
	} else {
		state.hasPendingBuild = true;
	}
}
