// Explosions, blasts, flashes and confetti
import anime from 'animejs';
import * as PIXI from 'pixi.js';
import { getOwnerColor, getPlayerColor } from '../core/colors.js';
import { GameMode, Superpower } from '../core/constants.js';
import { randomInteger } from '../core/helpers.js';
import { state } from '../core/state.js';
import { createSprite } from '../skins/skins.js';

// Debris that flies in all directions, or with a velocity mostly in that one
export function showExplosion(
	color,
	x,
	y,
	{ count, size, distance, velocity },
) {
	const velocityAngle = velocity && Math.atan2(velocity.y, velocity.x);
	for (let i = 0; i < count; i++) {
		const debris = new PIXI.Sprite(state.textures.debris);
		debris.tint = color;
		debris.width = size;
		debris.height = (size / debris.texture.width) * debris.texture.height;
		const angle = velocityAngle
			? velocityAngle + Math.random() * Math.PI - Math.PI / 2
			: Math.random() * Math.PI * 2;
		const travel = Math.random() * state.playerRadius * distance;
		const spin = (Math.random() * Math.PI) / 4;
		debris.x = x + Math.cos(angle) * state.playerRadius * 0.25;
		debris.y = y + Math.sin(angle) * state.playerRadius * 0.25;
		debris.rotation = Math.random() * Math.PI * 2;
		state.helicopterLayer.addChild(debris);
		anime({
			targets: debris,
			x: x + Math.cos(angle) * travel + (velocity?.x ?? 0),
			y: y + Math.sin(angle) * travel + (velocity?.y ?? 0),
			rotation: debris.rotation + spin,
			alpha: 0,
			duration: 2000,
			easing: 'easeOutQuart',
			complete: () => {
				state.helicopterLayer.removeChild(debris);
			},
		});
	}
}

export function showDotExplosion(owner, x, y, bullet) {
	showExplosion(getOwnerColor(owner), x, y, {
		count: 6,
		size: state.dotRadius,
		distance: 2,
		velocity: bullet && { x: bullet.sx * 0.25, y: bullet.sy * 0.25 },
	});
}

export function showBlast(x, y, radius) {
	const blast = new PIXI.Sprite(
		state.textures['death-blast'] || state.textures.shoot,
	);
	blast.position.set(x, y);
	blast.anchor.set(0.5);
	blast.tint = 0xff6c19;
	state.overlayLayer.addChild(blast);
	anime({
		targets: blast,
		alpha: [1, 0],
		width: [0, radius * 2 * 1.2],
		height: [0, radius * 2 * 1.2],
		duration: 500,
		easing: 'linear',
		complete: () => {
			state.overlayLayer.removeChild(blast);
		},
	});
}

// Something a player throws: flies from one point to another in 1.5 seconds.
function throwSprite(view, textureName, size, onLanded) {
	const sprite = createSprite(state.textures[textureName], size);
	sprite.position.set(view.getFloat32(5), view.getFloat32(9));
	state.bulletLayer.addChild(sprite);
	anime({
		targets: sprite,
		duration: 1500,
		x: view.getFloat32(13),
		y: view.getFloat32(17),
		rotation: Math.PI * 2,
		easing: 'easeOutCubic',
		complete: () => onLanded(sprite),
	});
	return sprite;
}

function explodeSoon(sprite) {
	setTimeout(() => {
		state.bulletLayer.removeChild(sprite);
		showBlast(sprite.x, sprite.y, 6);
	}, 1400);
}

export function handleGrenade(view) {
	const grenade = throwSprite(view, 'grenade', state.playerRadius, explodeSoon);
	grenade.tint = getPlayerColor(view.getInt32(1));
}

export function handleFlashbang(view) {
	const playerId = view.getInt32(1);
	const isHarmless =
		playerId == state.localPlayerId ||
		(state.gameMode == GameMode.TEAM &&
			state.playerTeams[playerId] == state.localTeam) ||
		state.spectatePosition;
	throwSprite(view, 'flashbang', state.playerRadius * 0.75, (flashbang) => {
		state.bulletLayer.removeChild(flashbang);
		anime({
			targets: state.world,
			alpha: [isHarmless ? 0.5 : 0, 1],
			easing: 'easeInQuint',
			duration: 5000,
		});
	});
}

anime.easings.flashbangCurve = (progress) =>
	progress < 0.5
		? anime.easings.easeInQuad(progress * 2) / 2
		: anime.easings.easeInQuad((0.5 - (progress - 0.5)) * 2) + 0.5;

export function handleEmp(view) {
	throwSprite(view, 'emp', state.playerRadius * 0.75, explodeSoon);
}

function createPortal(textureName, x, y) {
	const portal = createSprite(
		state.textures[textureName],
		state.playerRadius * 2,
	);
	portal.position.set(x, y);
	return portal;
}

// The player shrinks into one portal and grows out of the other one.
export function handleTeleport(view) {
	const playerId = view.getInt32(1);
	const x = view.getFloat32(5);
	const y = view.getFloat32(9);
	const duration = state.superpowerDurations[Superpower.TELEPORT] * 500;
	const helicopter = state.helicopters[playerId];
	const entryPortal = createPortal(
		'portal1',
		helicopter ? helicopter.x : -10000,
		helicopter ? helicopter.y : -10000,
	);
	const exitPortal = createPortal('portal2', x, y);
	state.helicopterLayer.addChildAt(entryPortal, 0);
	state.helicopterLayer.addChildAt(exitPortal, 1);
	const scaleX = helicopter ? helicopter.scale.x : 1;
	const scaleY = helicopter ? helicopter.scale.y : 1;
	anime({
		targets: helicopter ? helicopter.scale : { x: 1, y: 1 },
		x: 0,
		y: 0,
		easing: 'easeInCubic',
		duration,
		complete: () => {
			state.helicopterLayer.removeChild(entryPortal);
			if (!state.helicopters[playerId]) {
				state.helicopterLayer.removeChild(exitPortal);
				return;
			}
			state.helicopters[playerId].position.set(x, y);
			anime({
				targets: state.helicopters[playerId].scale,
				x: scaleX,
				y: scaleY,
				easing: 'easeOutCubic',
				duration,
				complete: () => {
					state.helicopterLayer.removeChild(exitPortal);
					state.helicopters[playerId]?.scale.set(1, 1);
				},
			});
		},
	});
}

export let confettiInterval;

// Two fountains at the bottom of the screen
export function startConfetti() {
	state.confetti = new PIXI.Container();
	const randomBetween = (min, max) => Math.random() * (max - min) + min;
	for (let i = 0; i < 300; i++) {
		const piece = new PIXI.Sprite(state.textures.confetti);
		const size = (window.innerHeight / 40) * randomBetween(0.66, 1.33);
		piece.size = size;
		piece.width = size;
		piece.height = size / 2;
		piece.x = window.innerWidth * (i < 150 ? 0.25 : 0.75);
		piece.y = window.innerHeight;
		const angle = randomBetween(
			-Math.PI / 2 - Math.PI / 8,
			-Math.PI / 2 + Math.PI / 8,
		);
		const speed = randomBetween(
			window.innerWidth * 0.05,
			window.innerWidth * 0.12,
		);
		piece.sx = Math.cos(angle) * speed;
		piece.sy = Math.sin(angle) * speed;
		piece.tint =
			(randomInteger(30, 255) << 16) +
			(randomInteger(30, 230) << 8) +
			randomInteger(30, 230);
		piece.density = Math.random() * 300 + 11;
		piece.tilt = Math.floor(Math.random() * 33) - 11;
		piece.tiltSpeed = Math.random() * 0.07 + 0.05;
		piece.tiltAngle = 0;
		piece.anchor.set(0.5);
		state.confetti.addChild(piece);
	}
	clearInterval(confettiInterval);
	confettiInterval = setInterval(() => {
		state.confetti.children.forEach((piece, i) => {
			piece.x += piece.sx;
			piece.y += piece.sy;
			piece.sx *= 0.9;
			piece.sy *= 0.9;
			piece.tiltAngle += piece.tiltSpeed;
			piece.y += (Math.cos(piece.density) + 3 + piece.size / 2) / 2;
			piece.tilt = Math.sin(piece.tiltAngle - i / 3) * 15;
			piece.rotation = piece.tilt / 30 + Math.PI / 2;
			piece.width =
				piece.size * (Math.abs(Math.sin(piece.tiltAngle)) * 0.8 + 0.2);
			piece.height =
				(piece.size / 2) * (Math.abs(Math.cos(piece.tiltAngle)) * 0.8 + 0.2);
		});
	}, 20);
}
