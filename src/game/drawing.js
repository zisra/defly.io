// Drawing a frame: camera, grid and borders
import * as PIXI from 'pixi.js';
import { isTeamMode } from '../core/colors.js';
import {
	GameState,
	MapShape,
	RotorVisibility,
	gridCellSize,
} from '../core/constants.js';
import { getPixelsPerCm, isMobile } from '../core/device.js';
import { mix, setText } from '../core/helpers.js';
import { MainLoop } from '../core/main-loop.js';
import { state } from '../core/state.js';
import { isMapEditor } from '../editors/map-editor.js';
import { checkConnection } from '../network/connection.js';
import { createSprite } from '../skins/skins.js';
import { updateBuildPreview } from './building.js';
import { isSpectating } from './spectating.js';
import { updateTeammateMarkers } from './teammate-markers.js';

// Fits the view to the window, and draws everything that depends on its size.
export function resizeView() {
	state.renderer.resize(window.innerWidth, window.innerHeight);
	state.visibleWidth = state.viewWidth;
	state.visibleHeight = state.viewHeight;
	const aspectRatio = window.innerWidth / window.innerHeight;
	if (state.visibleWidth < state.visibleHeight * aspectRatio) {
		state.visibleHeight = state.visibleWidth / aspectRatio;
	} else {
		state.visibleWidth = state.visibleHeight * aspectRatio;
	}
	if (isMobile) {
		state.pixelsPerCm = Math.min(getPixelsPerCm(), window.innerHeight / 6);
		state.visibleWidth *= 0.75;
		state.visibleHeight *= 0.75;
		if (state.buildButton) {
			state.buildButton.width = state.pixelsPerCm;
			state.buildButton.height = state.pixelsPerCm;
			state.buildButton.x = window.innerWidth - state.pixelsPerCm * 0.75;
			state.buildButton.y = window.innerHeight - state.pixelsPerCm * 0.75;
			state.buildButton.visible = true;
		}
	}
	if (state.gameState != GameState.PLAYING && !isMapEditor) {
		return;
	}
	const center =
		state.helicopters[state.localPlayerId] ||
		state.helicopters[state.trackedPlayerId] ||
		state.spectatePosition;
	let scaleX;
	let scaleY;
	if (center) {
		const left = center.x - state.visibleWidth / 2;
		const top = center.y - state.visibleHeight / 2;
		scaleX = window.innerWidth / state.visibleWidth;
		scaleY = window.innerHeight / state.visibleHeight;
		state.world.setTransform(-left * scaleX, -top * scaleY, scaleX, scaleY);
	}
	drawGrid(scaleX, scaleY);
	drawBorder(1 / scaleX);
	for (const child of state.nameLayer.children) {
		if (child instanceof PIXI.Text) {
			child.scale.set(1 / state.world.scale.x);
			child.style.fontSize = Math.round(window.innerHeight / 60);
		}
	}
	if (state.mouseMoveCircle) {
		state.controlsLayer.removeChild(state.mouseMoveCircle);
	}
	if (state.isMovingWithMouse) {
		state.mouseMoveCircle = createSprite(
			state.textures.shoot,
			state.playerRadius * 4 * 2 * state.world.scale.x,
			state.playerRadius * 4 * 2 * state.world.scale.y,
		);
		state.mouseMoveCircle.tint = state.isDarkTheme ? 0xffffff : 0x000000;
		state.mouseMoveCircle.alpha = 0.1;
		state.mouseMoveCircle.position.set(
			window.innerWidth / 2,
			window.innerHeight / 2,
		);
		state.controlsLayer.addChild(state.mouseMoveCircle);
	}
}

function drawGrid(scaleX, scaleY) {
	state.gridLayer.removeChildren();
	const pixelSize = 1 / scaleX;
	if (!(pixelSize <= 1)) {
		return; // Too small, or nothing to look at yet
	}
	// A whole number of pixels, so that all lines look the same
	const cellSize = Math.round(gridCellSize / pixelSize) * pixelSize || 0.000001;
	const columns = Math.floor(window.innerWidth / cellSize / scaleX) + 2;
	const rows = Math.floor(window.innerHeight / cellSize / scaleY) + 2;
	if (state.gridVersion == 0) {
		drawFirstGrid(cellSize, columns, rows, scaleX, scaleY);
	} else {
		drawSecondGrid(cellSize, columns, rows, pixelSize);
	}
}

function drawFirstGrid(cellSize, columns, rows, scaleX, scaleY) {
	const addLine = (x, y, width, height, isEdge) => {
		const line = new PIXI.Sprite(state.textures.gridpixel);
		line.width = width;
		line.height = height;
		line.position.set(x, y);
		if (isEdge && state.mapShape == MapShape.RECTANGLE) {
			line.tint = 0x444444;
		} else {
			line.tint = state.isDarkTheme ? 0x222222 : 0xdddddd;
		}
		state.gridLayer.addChild(line);
	};
	for (let i = 0; i <= columns && i * cellSize <= state.mapWidth; i++) {
		const x = i * cellSize;
		const height = Math.min(state.mapHeight, rows * cellSize);
		const isEdge = i == 0 || i == columns || x == state.mapWidth;
		addLine(x, 0, 1 / scaleX, height, isEdge);
	}
	for (let i = 0; i <= rows && i * cellSize <= state.mapHeight; i++) {
		const y = i * cellSize;
		const width = Math.min(state.mapWidth, columns * cellSize);
		const isEdge = i == 0 || i == rows || y == state.mapHeight;
		addLine(0, y, width, 1 / scaleY, isEdge);
	}
	// The left edge, above the lines that cross it
	state.gridLayer.addChild(state.gridLayer.children[0]);
}

function drawSecondGrid(cellSize, columns, rows, pixelSize) {
	const grid = new PIXI.Graphics();
	const drawLine = (x1, y1, x2, y2, isEdge) => {
		if (isEdge && state.mapShape == MapShape.RECTANGLE) {
			grid.lineStyle(pixelSize, state.isDarkTheme ? 0x888888 : 0x444444);
		} else {
			grid.lineStyle(
				pixelSize / 2 / 2,
				state.isDarkTheme ? 0x444444 : 0x888888,
			);
		}
		grid.moveTo(x1, y1).lineTo(x2, y2);
	};
	const right = columns * cellSize;
	const bottom = rows * cellSize;
	if (state.mapWidth >= right && state.mapHeight >= bottom) {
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
		const mapRight = Math.min(state.mapWidth, right);
		const mapBottom = Math.min(state.mapHeight, bottom);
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
	state.gridLayer.addChild(grid);
}

// The grid is the border of a rectangular map.
function drawBorder(lineWidth) {
	state.borderLayer.removeChildren();
	if (state.mapShape == MapShape.RECTANGLE) {
		return;
	}
	const border = new PIXI.Graphics();
	border.lineStyle(lineWidth, 0x444444, 1, 0.5);
	if (state.mapShape == MapShape.HEXAGON) {
		border
			.moveTo(0, state.mapHeight / 2)
			.lineTo(state.mapWidth / 4, 0)
			.lineTo((state.mapWidth * 3) / 4, 0)
			.lineTo(state.mapWidth, state.mapHeight / 2)
			.lineTo((state.mapWidth * 3) / 4, state.mapHeight)
			.lineTo(state.mapWidth / 4, state.mapHeight)
			.lineTo(0, state.mapHeight / 2);
	} else {
		border.drawEllipse(
			state.mapWidth / 2,
			state.mapHeight / 2,
			state.mapWidth / 2,
			state.mapHeight / 2,
		);
	}
	state.borderLayer.addChild(border);
}

let lastCameraPosition;
let lastDrawAt = 0;

export function drawGame(interpolation) {
	const now = performance.now();
	const sinceLastDraw = lastDrawAt ? now - lastDrawAt : 0;
	lastDrawAt = now;

	state.renderer.view.style.cursor = isSpectating() ? 'default' : 'crosshair';
	document.body.classList.toggle('spectating', isSpectating());
	const camera = getCamera(interpolation);
	if (camera) {
		moveWorld(camera);
	}
	updateBuildPreview(camera);
	if (state.isInterpolationEnabled) {
		interpolatePositions(Object.values(state.helicopters), interpolation);
		interpolatePositions(Object.values(state.bullets), interpolation);
	}
	for (const helicopter of Object.values(state.helicopters)) {
		updateRotors(helicopter, sinceLastDraw);
		updateAttachments(helicopter);
	}
	fadeOutOwnName();
	if (isTeamMode() && state.areTeammateMarkersShown) {
		updateTeammateMarkers();
	}

	state.renderer.render(state.world);
	state.renderer.render(state.announcementLayer, undefined, false);
	if (state.isInterpolationEnabled) {
		restorePositions(Object.values(state.helicopters));
		restorePositions(Object.values(state.bullets));
	}
	if (isMobile || state.isMovingWithMouse) {
		state.renderer.render(state.controlsLayer, undefined, false);
	}
	if (state.confetti) {
		state.renderer.render(state.confetti, undefined, false);
	}
	checkConnection();
}

// The position in the middle of the screen
function getCamera(interpolation) {
	const target =
		state.helicopters[state.trackedPlayerId] ||
		state.helicopters[state.localPlayerId] ||
		state.spectatePosition;
	if (!target) {
		return null;
	}
	let camera = { x: target.x, y: target.y };
	if (state.spectatePosition) {
		// After a death it stays there for a while, and then moves to the next player.
		const turnsSinceDeath = state.currentTurn - state.deathTurn;
		if (turnsSinceDeath <= 90) {
			camera = state.spectatePosition;
		} else if (turnsSinceDeath < 120) {
			const progress = (turnsSinceDeath - 90) / 30;
			camera = {
				x: mix(state.spectatePosition.x, target.x, progress),
				y: mix(state.spectatePosition.y, target.y, progress),
			};
		}
	}
	if (state.isInterpolationEnabled) {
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
	const left = camera.x - state.visibleWidth / 2;
	const top = camera.y - state.visibleHeight / 2;
	const shake = getScreenShake();
	state.world.position.set(
		(-left + shake.x) * state.world.scale.x,
		(-top + shake.y) * state.world.scale.y,
	);
	// The grid is only as large as the screen, and moves along cell by cell.
	state.gridLayer.position.set(
		Math.max(0, Math.floor(left / gridCellSize) * gridCellSize),
		Math.max(0, Math.floor(top / gridCellSize) * gridCellSize),
	);
	if (state.gridLayer.x + state.gridLayer.width > state.mapWidth) {
		state.gridLayer.x = state.mapWidth - state.gridLayer.width;
	}
	if (state.gridLayer.y + state.gridLayer.height > state.mapHeight) {
		state.gridLayer.y = state.mapHeight - state.gridLayer.height;
	}
	if (state.gridVersion == 0) {
		// Its lines are exactly on the pixels of the screen.
		const pixelSize = 1 / state.world.scale.x;
		const offsetX = (state.world.x % 1) * pixelSize;
		const offsetY = (state.world.y % 1) * pixelSize;
		state.gridLayer.x =
			Math.round(state.gridLayer.x / pixelSize) * pixelSize - offsetX;
		state.gridLayer.y =
			Math.round(state.gridLayer.y / pixelSize) * pixelSize - offsetY;
	}
}

// A random looking movement, without being random
function getShakeOffset(progress, sineFrequency, cosineFrequency) {
	const sineAngle = progress * Math.PI * 2 * sineFrequency;
	const cosineAngle = progress * (Math.PI * 2 * cosineFrequency + Math.PI / 2);
	return Math.sin(sineAngle) * Math.cos(cosineAngle);
}

function getScreenShake() {
	const time = Date.now() - state.screenShakeStartedAt;
	if (state.isScreenShaking && time > 1000) {
		state.isScreenShaking = false;
		state.world.rotation = 0;
	}
	if (!state.isScreenShaking) {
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

export function turnRotor(rotor, helicopterRotation, milliseconds) {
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
	const isLocal = helicopter == state.helicopters[state.localPlayerId];
	const isMoving = isLocal
		? helicopter.moving
		: helicopter.sx != 0 || helicopter.sy != 0;
	for (const rotor of helicopter.rotors) {
		turnRotor(rotor, helicopter.rotation, sinceLastDraw);
		// The skin editor saves the number as a text.
		if (rotor.visibility == RotorVisibility.MOVING) {
			rotor.sprite.visible = isMoving;
		} else if (rotor.visibility == RotorVisibility.STANDING) {
			rotor.sprite.visible = !isMoving;
		}
	}
}

// The shield, name and badge are in other layers than the helicopter.
function updateAttachments({ x, y, shield, usernameText, badge }) {
	shield.position.set(x, y);
	usernameText.position.set(x, y - state.playerRadius * 1.3);
	if (badge) {
		badge.position.set(
			x - usernameText.width / 2 - badge.width / 2 - state.playerRadius * 0.5,
			usernameText.y,
		);
	}
}

// The own name disappears after five seconds.
function fadeOutOwnName() {
	const helicopter = state.helicopters[state.localPlayerId];
	if (helicopter && state.currentTurn > 300) {
		const alpha =
			state.currentTurn > 360 ? 0 : 1 - (state.currentTurn - 300) / 60;
		helicopter.usernameText.alpha = alpha;
		if (helicopter.badge) {
			helicopter.badge.alpha = alpha;
		}
	}
}

export let isLowFrameRate = false;
let shownPing = '-';
let pingShownAt = 0;

export function endFrame(fps, isPanicking) {
	// The average moves with every answer, which is too fast to read.
	if (state.averagePing && Date.now() - pingShownAt >= 2000) {
		pingShownAt = Date.now();
		shownPing = Math.round(state.averagePing);
	}
	setText(
		'fps',
		`server: ${state.serverUri} fps: ${Math.round(fps)} ping: ${shownPing}` +
			(state.showFrameShift ? ` net-shift: ${state.frameShift}` : ''),
	);
	if (isPanicking) {
		console.log('panic: simulation is too late, dropping updates');
		MainLoop.resetFrameDelta();
		if (!isMapEditor) {
			state.currentTurn = state.serverTurn;
		}
	}
	isLowFrameRate = fps < 30;
}

// Not needed, as the game has its own listeners
export function disablePlugins(renderer) {
	for (const name of ['interaction', 'accessibility']) {
		renderer.plugins[name]?.destroy();
		renderer.plugins[name] = null;
	}
}
