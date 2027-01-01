// Dots, lines and zones
import anime from 'animejs';
import * as PIXI from 'pixi.js';
import { getOwnerColor, isMarkedAsEnemy } from '../core/colors.js';
import {
	KOTH_COLOR,
	MAP_OWNER,
	SHIELD_PERIOD,
	SHIELD_SCALE,
	ShieldState,
	viewCellSize,
} from '../core/constants.js';
import { clipPolygon } from '../core/geometry.js';
import { removeItem } from '../core/helpers.js';
import { state } from '../core/state.js';
import { isMapEditor } from '../editors/map-editor.js';
import { showFloatingText } from '../page/popups.js';
import { removeBullet } from './bullets.js';
import { isLowFrameRate } from './drawing.js';
import { showDotExplosion } from './effects.js';
import { isInKothArea } from './spawn.js';

export function handleDotBatch(view) {
	const count = view.getInt16(1);
	for (let i = 0; i < count; i++) {
		const offset = 3 + i * 26;
		const owner = view.getInt32(offset + 4);
		const dot = readDot(view, offset, getDotTextureName(owner));
		if (dot && state.dotGrid) {
			state.dotGrid.add(dot, dot.position);
		}
	}
}

// Unlike dots from a batch, a new one is not in the grid and has the normal texture in
// color blind mode, too. The live client does the same.
export function handleDotAdded(view) {
	readDot(view, 1, 'dot1');
}

// Returns nothing for a dot that is there already.
function readDot(view, offset, textureName) {
	const dotId = view.getInt32(offset);
	if (state.dots[dotId]) {
		return;
	}
	const dot = new PIXI.Sprite(state.textures[textureName]);
	dot.dotId = dotId;
	dot.owner = view.getInt32(offset + 4);
	dot.x = view.getFloat32(offset + 8);
	dot.y = view.getFloat32(offset + 12);
	dot.hp = view.getUint8(offset + 16);
	dot.maxHP = view.getUint8(offset + 17);
	const shieldPercent = view.getFloat32(offset + 18);
	dot.creationTurn = view.getInt32(offset + 22);
	dot.width = state.dotRadius * 2;
	dot.height = state.dotRadius * 2;
	dot.size = state.dotRadius;
	dot.anchor.set(0.5);
	dot.tint = getOwnerColor(dot.owner);
	if (
		state.isKothMap &&
		dot.owner == MAP_OWNER &&
		isInKothArea(dot) &&
		state.textures['tower-kh']
	) {
		dot.texture = state.textures['tower-kh'];
		dot.tint = KOTH_COLOR;
	}
	dot.lines = [];
	state.dotLayer.addChild(dot);
	state.dots[dotId] = dot;
	if (dot.hp != dot.maxHP) {
		showHealthBar(dot);
	}
	if (shieldPercent > 0) {
		addDotShield(dot, shieldPercent);
	}
	return dot;
}

export function getDotTextureName(owner) {
	return isMarkedAsEnemy(owner) ? 'dot1-enemy' : 'dot1';
}

export function handleLineBatch(view) {
	const count = view.getInt16(1);
	for (let i = 0; i < count; i++) {
		readLine(view, 3 + i * 24, count < 20);
	}
}

export function handleLineAdded(view) {
	readLine(view, 1, true);
}

function readLine(view, offset, fadesIn) {
	const lineId = view.getInt32(offset);
	const dot1Id = view.getInt32(offset + 8);
	const dot2Id = view.getInt32(offset + 12);
	const dot1 = state.dots[dot1Id];
	const dot2 = state.dots[dot2Id];
	if (!dot1) {
		console.error('could not find dot', dot1Id);
	}
	if (!dot2) {
		console.error('could not find dot', dot2Id);
	}
	if (state.lines[lineId]) {
		return;
	}
	const line = createLine(dot1, dot2);
	line.lineId = lineId;
	line.owner = view.getInt32(offset + 4);
	line.leftZoneId = view.getInt32(offset + 16);
	line.rightZoneId = view.getInt32(offset + 20);
	line.tint = getOwnerColor(line.owner);
	if (state.isKothMap && dot1.tint == KOTH_COLOR) {
		line.tint = KOTH_COLOR;
	}
	state.lineLayer.addChild(line);
	state.lines[lineId] = line;
	if (state.lineGrid) {
		state.lineGrid.addLine(line, dot1.position, dot2.position);
	}
	if (fadesIn) {
		line.alpha = 0;
		anime({ targets: line, alpha: 1, duration: 250, easing: 'linear' });
	}
}

function createLine(dot1, dot2) {
	const line = new PIXI.Sprite(state.textures['wall-line']);
	line.dot1 = dot1;
	line.dot2 = dot2;
	line.rotation = Math.atan2(dot2.y - dot1.y, dot2.x - dot1.x);
	line.x = (dot1.x + dot2.x) / 2;
	line.y = (dot1.y + dot2.y) / 2;
	line.anchor.set(0.5);
	line.height = state.lineThickness;
	line.width =
		Math.sqrt((dot2.x - dot1.x) ** 2 + (dot2.y - dot1.y) ** 2) -
		(dot1.size + dot2.size) * 0.9;
	dot1.lines.push(line);
	dot2.lines.push(line);
	return line;
}

export function handleZoneBatch(view) {
	let offset = 1;
	const readCount = () => {
		const count = view.getInt16(offset);
		offset += 2;
		return count;
	};
	const onCaptured = (zone) => {
		const points = Math.floor(zone.areaScore / 4);
		if (state.zonesCaptured <= 10 || points >= 200) {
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

export function handleZoneAdded(view, isNew) {
	const lineCount = view.getInt16(13);
	const isSimplified = view.byteLength > 15 + lineCount * 5;
	readZone(view, 1, isSimplified, isNew, (zone) => {
		const points = Math.ceil(zone.areaScore / 4);
		if (state.zonesCaptured <= 5 || points >= 50) {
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
	if (isSimplified && state.zones[zoneId]) {
		const previous = state.zones[zoneId];
		for (const line of previous.linePath) {
			unlinkZone(line, previous);
		}
		state.zoneLayer.removeChild(previous);
		delete state.zones[zoneId];
	}
	if (state.zones[zoneId]) {
		return offset + lineCount * 5;
	}

	const linePath = [];
	for (let i = 0; i < lineCount; i++) {
		const lineId = view.getInt32(offset);
		const isLeftZone = view.getUint8(offset + 4) == 0;
		offset += 5;
		const line = state.lines[lineId];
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
			if (state.dots[dotId]) {
				dotPath.push(state.dots[dotId]);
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
	if (state.isKothMap && linePath[0]?.tint == KOTH_COLOR) {
		color = KOTH_COLOR;
	}
	zone.beginFill(color, 0.5);
	zone.drawPolygon(polygon);
	zone.endFill();
	state.zoneLayer.addChild(zone);
	state.zones[zoneId] = zone;
	if (isNew) {
		if (owner == state.localPlayerId) {
			state.zonesCaptured++;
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

export function handleActiveDot(view) {
	const dotId = view.getInt32(1);
	if (dotId == 0) {
		state.activeDot = null;
		state.previewLine.visible = false;
	} else {
		state.activeDot = state.dots[dotId];
	}
}

export function handleZoneRemoved(view, isSilent) {
	const zone = state.zones[view.getInt32(1)];
	if (zone) {
		removeZone(zone, isSilent);
	}
}

export function removeZone(zone, isSilent = false) {
	delete state.zones[zone.zoneId];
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
			!state.zones[line.leftZoneId] &&
			!state.zones[line.rightZoneId] &&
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
		if (state.dots[dot.dotId]) {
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
		(line) => state.zones[line.leftZoneId] || state.zones[line.rightZoneId],
	);
}

// Farther away than the server sends the map
function isDotOutOfView(dot) {
	const center =
		state.helicopters[state.localPlayerId] ||
		state.helicopters[state.trackedPlayerId] ||
		state.spectatePosition;
	if (!center) {
		console.log(
			'Unkown current position in isDotOutOfView',
			state.localPlayerId,
			state.trackedPlayerId,
		);
		return true;
	}
	const toCell = (value) => Math.floor(value / viewCellSize);
	const columns = Math.ceil(state.viewWidth / 2 / viewCellSize);
	const rows = Math.ceil(state.viewHeight / 2 / viewCellSize);
	return (
		Math.abs(toCell(dot.x) - toCell(center.x)) > columns ||
		Math.abs(toCell(dot.y) - toCell(center.y)) > rows
	);
}

export function handleDotDestroyed(view) {
	const dot = state.dots[view.getInt32(1)];
	const bulletId = view.getInt32(5);
	const bullet = state.bullets[bulletId];
	if (dot) {
		removeDot(dot);
		showDotExplosion(dot.owner, dot.x, dot.y, bullet);
		for (const line of dot.lines) {
			forgetLine(line);
			fadeOut(line);
			for (const zoneId of [line.leftZoneId, line.rightZoneId]) {
				if (state.zones[zoneId]) {
					removeZone(state.zones[zoneId]);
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
			bullet.creator == state.localPlayerId &&
			state.gamesPlayed < 3 &&
			dot &&
			++state.dotsDestroyed <= 10
		) {
			showFloatingText(dot.x, dot.y, '+10');
		}
	}
}

export function handleTerritoryRemoved(view) {
	removeTerritory(view.getInt32(1));
}

export function removeTerritory(owner) {
	const isOwned = (item) => item.owner == owner;
	for (const zone of Object.values(state.zones).filter(isOwned)) {
		delete state.zones[zone.zoneId];
		fadeOut(zone);
	}
	for (const line of Object.values(state.lines).filter(isOwned)) {
		forgetLine(line);
		fadeOut(line);
	}
	for (const dot of Object.values(state.dots).filter(isOwned)) {
		forgetDot(dot);
		fadeOut(dot);
	}
}

// Forgets everything on one side of a line, as the player has moved away from it.
export function unloadArea(view, isHorizontal, isUpperSide) {
	const limit = view.getFloat32(1);
	const isOutside = ({ x, y }) => {
		const value = isHorizontal ? x : y;
		return isUpperSide ? value >= limit : value < limit;
	};
	const isLineOutside = (line) => isOutside(line.dot1) && isOutside(line.dot2);
	for (const zone of Object.values(state.zones)) {
		const isZoneOutside = zone.simplified
			? zone.simplifiedDotPath.every(isOutside)
			: zone.linePath.every(isLineOutside);
		if (isZoneOutside) {
			delete state.zones[zone.zoneId];
			state.zoneLayer.removeChild(zone);
			for (const line of zone.linePath) {
				unlinkZone(line, zone);
				removeShields(line);
			}
		}
	}
	for (const line of Object.values(state.lines)) {
		if (
			!state.zones[line.leftZoneId] &&
			!state.zones[line.rightZoneId] &&
			isLineOutside(line)
		) {
			removeLine(line);
		}
	}
	for (const dot of Object.values(state.dots)) {
		if (dot.lines.length == 0 && isOutside(dot)) {
			removeDot(dot);
		}
		for (const line of dot.lines) {
			if (!state.lines[line.lineId]) {
				console.error('dot has removed line', dot.dotId, dot, line.lineId);
			}
		}
	}
}

// The line may still be on the screen to fade out.
function forgetLine(line) {
	delete state.lines[line.lineId];
	if (state.lineGrid) {
		state.lineGrid.removeLine(line, line.dot1.position, line.dot2.position);
	}
}

function removeLine(line) {
	state.lineLayer.removeChild(line);
	forgetLine(line);
	removeItem(line.dot1.lines, line);
	removeItem(line.dot2.lines, line);
}

// The dot may still be on the screen to fade out.
function forgetDot(dot) {
	delete state.dots[dot.dotId];
	if (state.dotGrid) {
		state.dotGrid.remove(dot, dot.position);
	}
	if (dot.healthBar) {
		state.overlayLayer.removeChild(dot.healthBar);
	}
	if (dot.shield) {
		state.dotLayer.removeChild(dot.shield);
	}
}

function removeDot(dot) {
	state.dotLayer.removeChild(dot);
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
	const shield = new PIXI.Sprite(state.textures.shield);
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
	state.dotLayer.addChild(shield);
	dot.shield = shield;
}

// The shield of a dot in a zone is on for a part of every period.
// "lastDot" is the last one of the map. The end of the animation looks at that instead
// of this one, as in the live client.
export function updateShield(dot, lastDot) {
	const { shield } = dot;
	if (
		shield.state == ShieldState.OFF &&
		shield.lastAppearTurn <= state.currentTurn - SHIELD_PERIOD &&
		isDotInZone(dot)
	) {
		shield.width = state.dotRadius * 2 * SHIELD_SCALE;
		shield.height = state.dotRadius * 2 * SHIELD_SCALE;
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
			(state.currentTurn - dot.creationTurn) / SHIELD_PERIOD,
		);
		shield.lastAppearTurn = dot.creationTurn + periods * SHIELD_PERIOD;
	}
	if (
		shield.state == ShieldState.ON &&
		shield.appearPercent < 1 &&
		state.currentTurn >=
			shield.lastAppearTurn + shield.appearPercent * SHIELD_PERIOD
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

export function handleDotHit(view) {
	const dot = state.dots[view.getInt32(1)];
	removeBullet(view.getInt32(5));
	if (dot) {
		dot.hp -= 1;
		showHealthBar(dot);
	}
}

// Also tells that a dot gets a shield.
export function handleDotRepaired(view) {
	const dot = state.dots[view.getInt32(1)];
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
		state.overlayLayer.removeChild(dot.healthBar);
		delete dot.healthBar;
	}
}

function createHealthBar(dot) {
	const width = state.dotRadius * 4;
	const addBar = (color) => {
		const bar = new PIXI.Graphics();
		bar.beginFill(color);
		bar.drawRoundedRect(0, 0, width, state.dotRadius, state.dotRadius / 4);
		bar.endFill();
		healthBar.addChild(bar);
		return bar;
	};
	const healthBar = new PIXI.Container();
	addBar(0x008000);
	healthBar.outer = addBar(0x00ff00);
	healthBar.position.set(
		dot.x - healthBar.width / 2,
		dot.y + state.dotRadius * 1.5,
	);
	return healthBar;
}

function showHealthBar(dot) {
	if (!dot.healthBar) {
		dot.healthBar = createHealthBar(dot);
		state.overlayLayer.addChild(dot.healthBar);
	}
	dot.healthBar.outer.width = (dot.healthBar.width * dot.hp) / dot.maxHP;
}
