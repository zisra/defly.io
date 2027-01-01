// Helicopters and their positions
import anime from 'animejs';
import * as PIXI from 'pixi.js';
import { getPlayerColor } from '../core/colors.js';
import {
	DUEL_START_TURN,
	GameMode,
	RotorVisibility,
	RoundState,
	Superpower,
} from '../core/constants.js';
import { randomItem, sanitizeText } from '../core/helpers.js';
import { state } from '../core/state.js';
import { readString } from '../network/messages.js';
import { defaultSkins } from '../skins/default-skins.js';
import {
	createSprite,
	plainHelicopter,
	preloadSkin,
	whenBadgeLoaded,
	whenSkinLoaded,
} from '../skins/skins.js';
import { advanceBullets } from './bullets.js';
import { updateMinimapMarkers, updateOwnMinimapMarker } from './minimap.js';
import { moveHelicopter, moveOtherHelicopters } from './turns.js';

export function createHelicopter(playerId) {
	if (state.gameMode != GameMode.DEFUSE && state.forcedSkins?.length > 0) {
		state.playerSkins[playerId] = randomItem(state.forcedSkins);
	}
	const skin =
		defaultSkins[state.playerSkins[playerId] || 1] || defaultSkins[1];
	const color = getPlayerColor(playerId);
	const size = state.playerRadius * 2 * skin.size;

	const helicopter = new PIXI.Container();
	helicopter.playerId = playerId;
	helicopter.sx = 0;
	helicopter.sy = 0;
	const base = createSprite(state.textures[skin.base], size);
	base.tint = color;
	helicopter.addChild(base);
	helicopter.addChild(createSprite(state.textures[skin.notint], size));
	helicopter.rotors = skin.rotors.map((rotor) =>
		addRotor(helicopter, rotor, skin.size, color),
	);
	showPlainUntilLoaded(helicopter, skin, color);
	state.helicopters[playerId] = helicopter;
	state.helicopterLayer.addChild(helicopter);

	helicopter.shield = createSprite(
		state.textures.shield,
		state.playerRadius * 2,
	);
	helicopter.shield.tint = color;
	helicopter.shield.visible = false;
	state.helicopterLayer.addChild(helicopter.shield);

	helicopter.usernameText = createUsernameText(
		state.playerNames[playerId] || '',
	);
	state.nameLayer.addChild(helicopter.usernameText);

	if (state.spectatePosition && playerId == state.localPlayerId) {
		helicopter.visible = false;
		helicopter.usernameText.visible = false;
	}
	if (state.playerBadges[playerId]) {
		addBadge(helicopter, state.playerBadges[playerId]);
	}
	return helicopter;
}

function addRotor(helicopter, rotor, skinSize, color) {
	const size = state.playerRadius * 2 * skinSize;
	const sprite = new PIXI.Sprite(state.textures[rotor.img]);
	sprite.width = size * rotor.size;
	sprite.height = (sprite.width / sprite.texture.width) * sprite.texture.height;
	sprite.anchor.set(0.5);
	sprite.baseRotation = 0;
	sprite.x = rotor.x * state.playerRadius * skinSize;
	sprite.y = rotor.y * state.playerRadius * skinSize;
	if (rotor.layer <= helicopter.children.length) {
		helicopter.addChildAt(sprite, rotor.layer);
	} else {
		helicopter.addChild(sprite);
	}
	if (rotor.tinted) {
		sprite.tint = color;
	}
	return {
		sprite,
		speed: rotor.speed,
		visibility: rotor.visibility ?? RotorVisibility.ALWAYS,
		fixedRotation: rotor.fixedRotation ?? false,
		noRotation: rotor.noRotation ?? false,
	};
}

// Shows the plain helicopter until the pictures of the skin are here, and for good if
// they cannot be loaded: nobody may be invisible.
function showPlainUntilLoaded(helicopter, skin, color) {
	let plain = null;
	const isLoaded = whenSkinLoaded(skin, () => {
		// Some skins have no body, only moving parts.
		const body = [skin.base, skin.notint].filter(
			(name) => state.textures[name],
		);
		const needed = body.length > 0 ? body : skin.rotors.map(({ img }) => img);
		if (needed.every((name) => state.textures[name]?.baseTexture.hasLoaded)) {
			plain?.destroy();
		}
	});
	if (!isLoaded) {
		plain = createSprite(plainHelicopter, state.playerRadius * 2);
		plain.tint = color;
		helicopter.addChild(plain);
	}
}

function createUsernameText(name) {
	const text = new PIXI.Text(name, {
		fontFamily: 'Arial',
		fontSize: Math.round(window.innerHeight / 60),
		fill: state.isDarkTheme ? 0xffffff : 0x000000,
		align: 'center',
	});
	text.anchor.set(0.5);
	text.scale.set(1 / state.world.scale.x);
	return text;
}

function addBadge(helicopter, badge) {
	whenBadgeLoaded(badge, (texture) => {
		// The player may have left the game or changed the badge in the meantime.
		const isCurrent = state.playerBadges[helicopter.playerId] == badge;
		if (helicopter.parent && isCurrent) {
			const height = state.playerRadius * 0.6;
			const width = (height / texture.height) * texture.width;
			helicopter.badge = createSprite(texture, width, height);
			state.nameLayer.addChild(helicopter.badge);
		}
	});
}

function removeHelicopter(playerId) {
	const helicopter = state.helicopters[playerId];
	delete state.helicopters[playerId];
	state.helicopterLayer.removeChild(helicopter);
	state.nameLayer.removeChild(helicopter.usernameText);
	if (helicopter.shield) {
		state.helicopterLayer.removeChild(helicopter.shield);
	}
	if (helicopter.badge) {
		state.nameLayer.removeChild(helicopter.badge);
	}
}

// For a new skin, color or badge
export function recreateHelicopter(playerId) {
	const previous = state.helicopters[playerId];
	removeHelicopter(playerId);
	const helicopter = createHelicopter(playerId);
	helicopter.position.set(previous.x, previous.y);
	helicopter.rotation = previous.rotation;
}

export function handlePlayerInfo(view) {
	const playerId = view.getInt32(1);
	const name = readString(view, 5);
	const offset = 6 + name.length * 2;
	const skinId = view.getInt32(offset);
	// Older servers leave out the team and the badge.
	const team = view.byteLength >= offset + 8 ? view.getInt32(offset + 4) : -1;
	let badge = 0;
	if (view.byteLength >= offset + 9) {
		badge = view.getUint8(offset + 8);
		state.playerBadges[playerId] = badge;
	}

	state.playerNames[playerId] = sanitizeText(name).substring(0, 12);
	if (
		playerId != state.localPlayerId ||
		window.location.search !== '?skin-editor'
	) {
		state.playerSkins[playerId] = skinId;
		preloadSkin(skinId);
	}
	if (state.helicopters[playerId]) {
		state.helicopters[playerId].usernameText.text = state.playerNames[playerId];
	}
	if (team != -1) {
		state.playerTeams[playerId] = team;
		if (playerId == state.localPlayerId) {
			state.localTeam = team;
		}
	}
	if (state.gameMode == GameMode.DEFUSE) {
		delete state.assignedColors[playerId]; // The teams change sides.
		if (playerId == state.localPlayerId) {
			state.previewLine.tint = getPlayerColor(state.localPlayerId);
			state.previewDot.tint = getPlayerColor(state.localPlayerId);
		}
		if (state.helicopters[playerId]) {
			recreateHelicopter(playerId);
		}
	}
	if (
		badge > 0 &&
		playerId == state.localPlayerId &&
		playerId > 0 &&
		state.helicopters[state.localPlayerId]
	) {
		recreateHelicopter(playerId);
	}
}

export function handlePlayerUpdates(view) {
	state.lastServerMessageAt = Date.now();
	state.serverTurn = view.getInt32(1);
	const turnsTooFar =
		state.currentTurn - state.serverTurn - state.frameShiftMax;
	if (turnsTooFar >= 0) {
		const correction = Math.max(1, Math.ceil(turnsTooFar / 10));
		state.currentTurn -= correction;
		advanceBullets(-correction);
	}
	const turnsBehind =
		state.serverTurn + state.frameShiftMin - state.currentTurn;
	if (turnsBehind >= 0) {
		const correction = Math.max(1, Math.ceil(turnsBehind / 10));
		state.currentTurn += correction;
		advanceBullets(correction);
	}
	state.frameShift = state.currentTurn - state.serverTurn;
	if (state.serverTurn > state.currentTurn) {
		state.pendingServerUpdates.push({ turn: state.serverTurn, dv: view });
		return;
	}
	applyPlayerUpdate(view);
	// Catches up with the turns that have already been played here.
	for (let i = 0; i < Math.min(60, state.currentTurn - state.serverTurn); i++) {
		if (
			(state.gameMode != GameMode.DEFUSE ||
				state.roundState != RoundState.STARTING) &&
			(state.gameMode != GameMode.DUEL || state.currentTurn >= DUEL_START_TURN)
		) {
			moveOtherHelicopters();
			if (state.helicopters[state.localPlayerId]) {
				moveHelicopter(state.helicopters[state.localPlayerId], true);
			}
		}
	}
}

export function applyPlayerUpdate(view) {
	const count = view.getInt16(5);
	const seenIds = new Set();
	for (let i = 0; i < count; i++) {
		const offset = 7 + i * 25;
		const playerId = view.getInt32(offset);
		const x = view.getFloat32(offset + 4);
		const y = view.getFloat32(offset + 8);
		const superpower = view.getUint8(offset + 24);
		seenIds.add(playerId);
		const helicopter =
			state.helicopters[playerId] ?? createHelicopter(playerId);
		helicopter.sx = view.getFloat32(offset + 12);
		helicopter.sy = view.getFloat32(offset + 16);
		helicopter.shield.visible = superpower == Superpower.SHIELD;
		if (playerId == state.localPlayerId) {
			smoothPosition(helicopter, x, y);
		} else {
			helicopter.x = x;
			helicopter.y = y;
			helicopter.rotation = view.getFloat32(offset + 20);
			helicopter.superpower = superpower == 255 ? -1 : superpower;
			if (helicopter.shield.visible) {
				helicopter.shield.position.set(x, y);
			}
		}
	}
	for (const playerId of Object.keys(state.helicopters)) {
		if (playerId != 'ghost' && !seenIds.has(+playerId)) {
			removeHelicopter(playerId);
		}
	}
	const target =
		state.helicopters[state.localPlayerId] ||
		state.helicopters[state.trackedPlayerId];
	updateOwnMinimapMarker(target);
	updateMinimapMarkers(target);
}

// Small corrections from the server are made in steps, larger ones at once.
function smoothPosition(helicopter, x, y) {
	const distanceSquared = (helicopter.x - x) ** 2 + (helicopter.y - y) ** 2;
	if (distanceSquared < 0.01 || distanceSquared > 1) {
		helicopter.x = x;
		helicopter.y = y;
	} else {
		const weight = 0.01 / distanceSquared;
		helicopter.x = weight * helicopter.x + (1 - weight) * x;
		helicopter.y = weight * helicopter.y + (1 - weight) * y;
	}
}

export function handleClone(view) {
	const cloneId = view.getInt32(1);
	const ownerId = view.getInt32(5);
	state.assignedColors[cloneId] = getPlayerColor(ownerId);
	clones.add(cloneId);
	if (ownerId == state.localPlayerId) {
		state.localCloneId = cloneId;
	}
}

// Ids of the clones made by the superpower, which the minimap leaves out.
export const clones = new Set();

// Shows organizers and spectators where the tracked player aims.
export function handleAimMarker(view) {
	const angle = view.getFloat32(5);
	const distance = view.getFloat32(9);
	const isHighlighted = view.getUint8(13) > 0;
	const x = view.getFloat32(14);
	const y = view.getFloat32(18);
	const helicopter = state.helicopters[state.trackedPlayerId];
	if (!helicopter) {
		return;
	}
	const marker = new PIXI.Sprite(state.textures.shoot);
	marker.anchor.set(0.5);
	if (isFinite(x)) {
		marker.width = state.playerRadius * 0.2;
		marker.height = state.playerRadius * 0.2;
		marker.tint = 0x0000ff;
		marker.position.set(x, y);
	} else {
		marker.width = state.playerRadius * 0.1;
		marker.height = state.playerRadius * 0.1;
		marker.tint = 0xff0000;
		marker.position.set(
			helicopter.x + Math.cos(angle) * distance,
			helicopter.y + Math.sin(angle) * distance,
		);
	}
	state.helicopterLayer.addChild(marker);
	anime({
		targets: marker,
		alpha: 0,
		easing: 'linear',
		duration: 500,
		complete: () => {
			state.helicopterLayer.removeChild(marker);
		},
	});
	if (!helicopter.filters?.length) {
		helicopter.filters = [new PIXI.filters.ColorMatrixFilter()];
	}
	const [filter] = helicopter.filters;
	if (isHighlighted) {
		filter.brightness(2);
	} else {
		filter.reset();
	}
}
