// The map editor (?map-editor)
import * as PIXI from 'pixi.js';
import { getTeamColor } from '../core/colors.js';
import {
	GameMode,
	KOTH_COLOR,
	MAP_OWNER,
	MapShape,
	ServerMessage,
	WALL_COLOR,
	defuseColors,
} from '../core/constants.js';
import {
	getSideOfLine,
	normalizeAngle,
	updateMapGeometry,
} from '../core/geometry.js';
import { hideElement, pickFile, readAsText, saveAs } from '../core/helpers.js';
import { MainLoop } from '../core/main-loop.js';
import { playerSpriteScale, state } from '../core/state.js';
import {
	createBuildPreview,
	getBuildPosition,
	snapToGrid,
} from '../game/building.js';
import { resizeView } from '../game/drawing.js';
import { createHelicopter } from '../game/helicopters.js';
import { isInKothArea } from '../game/spawn.js';
import {
	handleDotAdded,
	handleDotDestroyed,
	handleLineAdded,
	handleZoneAdded,
	removeZone,
} from '../game/territory.js';
import { updateCommandMaps } from '../input/key-bindings.js';
import { createPacket } from '../network/messages.js';
import { showToast } from '../page/popups.js';
import { createSprite } from '../skins/skins.js';

export let isMapEditor = false;
let nextEditorId = 1;
let editorBombSpots = []; // A, B
let editorSpawnAreas = []; // by team

function placeBombSpot(index, x, y) {
	if (!editorBombSpots[index]) {
		editorBombSpots[index] = createSprite(
			state.textures[`capture-blue-${index == 0 ? 'A' : 'B'}`],
			12,
		);
		state.dotLayer.addChild(editorBombSpots[index]);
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
	const arrow = new PIXI.Sprite(state.textures.marker);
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
		state.dotLayer.addChild(area);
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
	return Object.values(state.lines)
		.filter((line) => line.dot1 == dot || line.dot2 == dot)
		.sort((a, b) => getAngle(b) - getAngle(a));
}

function findLine(dotA, dotB) {
	return Object.values(state.lines).find(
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
	for (const line of Object.values(state.lines)) {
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
		removeZone(state.zones[zoneId]);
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
		`MAP_WIDTH ${state.mapWidth}`,
		`MAP_HEIGHT ${state.mapHeight}`,
		`MAP_SHAPE ${state.mapShape}`,
	];
	if (state.isKothMap) {
		const { x1, y1, x2, y2 } = state.kothCoordinates;
		rows.push(`KOTH ${x1} ${y1} ${x2} ${y2}`);
	}
	editorBombSpots.forEach(({ x, y }, index) => {
		rows.push(`t ${index} ${x} ${y}`);
	});
	editorSpawnAreas.forEach(({ x, y, spawnDirection }, team) => {
		rows.push(`s ${team} ${x} ${y} ${spawnDirection}`);
	});
	for (const { dotId, x, y, owner } of Object.values(state.dots)) {
		rows.push(`d ${dotId} ${x} ${y}` + (owner == MAP_OWNER ? '' : ` ${owner}`));
	}
	for (const { dot1, dot2 } of Object.values(state.lines)) {
		rows.push(`l ${dot1.dotId} ${dot2.dotId}`);
	}
	for (const { linePath } of Object.values(state.zones)) {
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
	if (state.mapShape == MapShape.HEXAGON) {
		if (state.mapHeight > (Math.sqrt(3) * state.mapWidth) / 2) {
			state.mapWidth = (state.mapHeight / Math.sqrt(3)) * 2;
		} else if (state.mapWidth > (state.mapHeight / Math.sqrt(3)) * 2) {
			state.mapHeight = (Math.sqrt(3) * state.mapWidth) / 2;
		}
	} else if (state.mapShape == MapShape.CIRCLE) {
		state.mapWidth = Math.max(state.mapWidth, state.mapHeight);
		state.mapHeight = state.mapWidth;
	}
}

function loadMapText(text) {
	state.dotLayer.removeChildren();
	state.lineLayer.removeChildren();
	state.zoneLayer.removeChildren();
	state.lineLayer.addChild(state.previewLine);
	state.dotLayer.addChild(state.previewDot);
	state.dots = {};
	state.lines = {};
	state.zones = {};
	state.activeDot = null;
	state.previewDot.visible = true;
	state.previewLine.visible = false;
	editorBombSpots = [];
	editorSpawnAreas = [];
	nextEditorId = 1;
	state.mapShape = parseInt(/^MAP_SHAPE (\d)/m.exec(text)?.[1]) || 0;
	for (const row of text.split(/\r?\n/)) {
		loadMapRow(...row.split(' '));
	}
	state.helicopters[state.localPlayerId].position.set(
		state.mapWidth / 2,
		state.mapHeight / 2,
	);
	resizeView();
}

function loadMapRow(kind, ...values) {
	switch (kind) {
		case 'MAP_WIDTH':
			state.mapWidth = parseFloat(values[0]);
			break;
		case 'MAP_HEIGHT':
			state.mapHeight = parseFloat(values[0]);
			fitMapToShape();
			updateMapGeometry();
			break;
		case 'KOTH': {
			const [x1, y1, x2, y2] = values.map(parseFloat);
			state.kothCoordinates = { x1, y1, x2, y2 };
			state.isKothMap = true;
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
			const [dot1, dot2] = values.map((dotId) => state.dots[parseInt(dotId)]);
			if (dot1 && dot2 && !areDotsConnected(dot1, dot2)) {
				addEditorLine(dot1.owner, dot1.dotId, dot2.dotId);
			}
			break;
		}
		case 'z': {
			const loop = values
				.map((dotId) => state.dots[parseInt(dotId)])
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

export function startMapEditor() {
	isMapEditor = true;
	updateCommandMaps();
	if (state.teamColors[0] !== WALL_COLOR) {
		state.teamColors.unshift(WALL_COLOR);
		state.teamColorNames.unshift('Walls');
	}
	state.mapWidth = 210;
	state.mapHeight = 120;
	state.playerRadius = playerSpriteScale;
	state.dotRadius = 0.6;
	state.bulletRadius = 0.3;
	state.playerHitboxScale = 0.6763066483560869;
	state.lineThickness = 0.6;
	state.maxLineLength = 1000;
	resetEditorZoom();
	state.upgrades = [128, 8, 8, 8, 2048, 8, 8];
	state.localTeam = MAP_OWNER;
	state.textures['tower-kh'] = PIXI.Texture.fromImage('img/tower-kh.png');
	state.inputState = {
		shooting: false,
		moving: false,
		aimDirection: 0,
		moveDirection: 0,
	};
	createEditorMenu();
	MainLoop.start();
	hideElement('homepage');
	state.renderer.view.style.display = 'block';
	state.gameMode = GameMode.DEFUSE;
	state.localPlayerId = 1;
	state.playerTeams[state.localPlayerId] = MAP_OWNER;
	const helicopter = createHelicopter(state.localPlayerId);
	helicopter.visible = false;
	helicopter.position.set(state.mapWidth / 2, state.mapHeight / 2);
	createBuildPreview();
	resizeView();
	editorBackgroundLayer = new PIXI.Container();
	state.world.addChildAt(editorBackgroundLayer, 0);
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
	state.viewWidth = 70;
	state.viewHeight = 40;
	state.maxPlayerSpeed = 7;
	state.playerAcceleration = 96;
	state.playerFriction = 48;
}

function zoomEditor(isCloser) {
	const zoom = (value) => (isCloser ? value / 1.1 : value * 1.1);
	state.viewWidth = zoom(state.viewWidth);
	state.viewHeight = zoom(state.viewHeight);
	state.maxPlayerSpeed = zoom(state.maxPlayerSpeed);
	state.playerAcceleration = zoom(state.playerAcceleration);
	state.playerFriction = zoom(state.playerFriction);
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
			state.gridSnapEnabled = !state.gridSnapEnabled;
			break;
		case 'x': {
			const helicopter = state.helicopters[state.localPlayerId];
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
		state.localTeam,
	);
	if (team) {
		state.localTeam = team;
		state.previewLine.tint = getTeamColor(state.localTeam);
		state.previewDot.tint = getTeamColor(state.localTeam);
		state.activeDot = null;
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
				state.mapWidth,
				(state.mapWidth / texture.width) * texture.height,
			);
			if (background.height > state.mapHeight) {
				background.height = state.mapHeight;
				background.width = (state.mapHeight / texture.height) * texture.width;
			}
			background.position.set(state.mapWidth / 2, state.mapHeight / 2);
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
	const width = parseInt(prompt('Map Width?', state.mapWidth));
	const height = width && parseInt(prompt('Map Height?', state.mapHeight));
	if (height) {
		state.mapWidth = width;
		state.mapHeight = height;
		const helicopter = state.helicopters[state.localPlayerId];
		helicopter.x = Math.min(helicopter.x, state.mapWidth);
		helicopter.y = Math.min(helicopter.y, state.mapHeight);
		resizeView();
	}
}

function changeEditorMapShape() {
	state.mapShape = (state.mapShape + 1) % 3;
	if (state.mapShape == MapShape.HEXAGON) {
		state.mapHeight = (Math.sqrt(3) * state.mapWidth) / 2;
	} else if (state.mapShape == MapShape.CIRCLE) {
		state.mapHeight = state.mapWidth;
	}
	updateMapGeometry();
	resizeView();
}

function changeEditorKothArea() {
	const ask = (question, name) =>
		prompt(question, state.kothCoordinates ? state.kothCoordinates[name] : '');
	const x1 = ask(
		'Upper-left X coordinate? (empty to remove KOTH bounds)',
		'x1',
	);
	if (x1) {
		const y1 = ask('Upper-left Y coordinate?', 'y1');
		const x2 = ask('Lower-right X coordinate?', 'x2');
		const y2 = ask('Lower-right Y coordinate?', 'y2');
		state.kothCoordinates = {
			x1: parseFloat(x1),
			y1: parseFloat(y1),
			x2: parseFloat(x2),
			y2: parseFloat(y2),
		};
		state.isKothMap = true;
	} else {
		state.kothCoordinates = null;
		state.isKothMap = false;
	}
	for (const dot of Object.values(state.dots)) {
		const wasKothDot = dot.tint == KOTH_COLOR;
		const isKothDot = state.isKothMap && isInKothArea(dot);
		dot.texture = state.textures[isKothDot ? 'tower-kh' : 'dot1'];
		dot.tint = isKothDot ? KOTH_COLOR : getTeamColor(dot.owner);
		if (wasKothDot != isKothDot) {
			for (const line of dot.lines) {
				line.tint = dot.tint;
			}
		}
	}
}

export function buildEditorDot() {
	const existingDot = findEditorDot((dot) => dot.owner == state.localTeam);
	if (existingDot) {
		if (
			state.activeDot &&
			state.activeDot != existingDot &&
			!areDotsConnected(existingDot, state.activeDot)
		) {
			addEditorLine(
				existingDot.owner,
				state.activeDot.dotId,
				existingDot.dotId,
			);
		}
		state.activeDot = existingDot;
		state.previewLine.visible = true;
		return;
	}
	const position = getBuildPosition();
	const dotId = addEditorDot(
		state.localTeam,
		snapToGrid(position.x),
		snapToGrid(position.y),
	);
	if (state.activeDot != null) {
		addEditorLine(state.localTeam, state.activeDot.dotId, dotId);
	}
	state.activeDot = state.dots[dotId];
	state.previewLine.visible = true;
	state.hasPendingBuild = false;
}

// Returns the dot in the map editor that the next one would be built on.
export function findEditorDot(isCandidate) {
	const position = getBuildPosition();
	position.x = snapToGrid(position.x);
	position.y = snapToGrid(position.y);
	return Object.values(state.dots).find(
		(dot) => isCandidate(dot) && dot.position.dst(position) < state.dotRadius,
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

export function destroyEditorDot(dot) {
	const message = createPacket(ServerMessage.DOT_DESTROYED, 9);
	message.setInt32(1, dot.dotId);
	handleDotDestroyed(message);
}
