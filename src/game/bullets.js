// Bullets
import anime from 'animejs';
import { getOwnerColor, isMarkedAsEnemy } from '../core/colors.js';
import { ShieldState } from '../core/constants.js';
import {
	getCircleSegmentIntersection,
	getDotsNear,
	getLinesNear,
	getPointOnLine,
	getSideOfLine,
	projectOnLine,
	reflect,
} from '../core/geometry.js';
import { shadeColor } from '../core/helpers.js';
import { state } from '../core/state.js';
import { createSprite } from '../skins/skins.js';

export function handleBullet(view) {
	const bulletId = view.getInt32(5);
	const bullet = state.bullets[bulletId] ?? createBullet(view, bulletId);
	bullet.initialTurn = view.getInt32(1);
	bullet.initialX = view.getFloat32(17);
	bullet.initialY = view.getFloat32(21);
	bullet.x = bullet.initialX;
	bullet.y = bullet.initialY;
	bullet.sx = view.getFloat32(25);
	bullet.sy = view.getFloat32(29);
	bullet.lifetime = view.getInt32(33);
	advanceBullet(bullet, state.currentTurn - bullet.initialTurn);
}

function createBullet(view, bulletId) {
	const owner = view.getInt32(9);
	const isEnemy = isMarkedAsEnemy(owner);
	const bullet = createSprite(
		state.textures[isEnemy ? 'shoot-enemy' : 'shoot'],
		state.bulletRadius * 2,
	);
	bullet.owner = owner;
	bullet.creator = view.getInt32(13);
	bullet.tint = shadeColor(getOwnerColor(owner), isEnemy ? 0 : -0.2);
	bullet.shootId = bulletId;
	state.bulletLayer.addChild(bullet);
	state.bullets[bulletId] = bullet;
	return bullet;
}

export function handleBulletRemoved(view) {
	removeBullet(view.getInt32(1));
}

export function removeBullet(bulletId) {
	const bullet = state.bullets[bulletId];
	if (bullet) {
		delete state.bullets[bulletId];
		state.bulletLayer.removeChild(bullet);
	}
}

export function advanceBullets(turns) {
	for (const bulletId in state.bullets) {
		advanceBullet(state.bullets[bulletId], turns);
	}
}

function advanceBullet(bullet, turns) {
	if (state.currentTurn + turns <= bullet.initialTurn) {
		bullet.x = bullet.initialX;
		bullet.y = bullet.initialY;
		return;
	}
	bullet.lifetime -= turns;
	bullet.x += (bullet.sx / 60) * turns;
	bullet.y += (bullet.sy / 60) * turns;
}

// One turn (1/60 second) of all bullets
export function moveBullets() {
	for (const [bulletId, bullet] of Object.entries(state.bullets)) {
		bullet.lifetime--;
		if (bullet.lifetime <= 0) {
			removeBullet(bulletId);
			continue;
		}
		bullet.lastPosition = bullet.position.cpy();
		bullet.x += bullet.sx / 60;
		bullet.y += bullet.sy / 60;
		if (!bullet.endoflife && bullet.lifetime <= 20) {
			bullet.endoflife = true;
			anime({
				targets: bullet,
				alpha: 0,
				width: bullet.width * 1.25,
				height: bullet.height * 1.25,
				duration: 1000 / 3,
				easing: 'easeInCubic',
			});
		}
	}
	for (const bullet of Object.values(state.bullets)) {
		const isEnemy = (item) => item.owner != bullet.owner;
		if (bullet.initialTurn < state.currentTurn) {
			getDotsNear(bullet.position, 0).some(
				(dot) => isEnemy(dot) && bounceOffShield(bullet, dot),
			);
		}
		getLinesNear(bullet.position, 0).some(
			(line) => isEnemy(line) && bounceOffLine(bullet, line),
		);
	}
}

// Returns whether the bullet hit the shield of the dot.
function bounceOffShield(bullet, dot) {
	const { position, lastPosition } = bullet;
	const radius = state.dotRadius + state.bulletRadius;
	if (
		dot.shield?.state != ShieldState.ON ||
		!lastPosition ||
		!(position.dst(dot.position) < radius)
	) {
		return false;
	}
	const intersection = getCircleSegmentIntersection(
		lastPosition,
		position,
		dot.position,
		radius,
	);
	if (!intersection) {
		return false;
	}
	const normal = dot.position.cpy().sub(intersection).nor();
	const direction = reflect(position.cpy().sub(lastPosition), normal).nor();
	const distanceLeft = intersection.dst(position);
	position.set(intersection.x, intersection.y);
	position.add(direction.scl(distanceLeft));
	turnBullet(bullet, direction);
	return true;
}

// Returns whether the bullet hit the line and came from that side.
function bounceOffLine(bullet, line) {
	const { position, lastPosition } = bullet;
	const start = line.dot1.position;
	const end = line.dot2.position;
	const fraction = projectOnLine(start, end, position);
	if (!lastPosition || !(fraction >= 0 && fraction <= 1)) {
		return false;
	}
	const closest = getPointOnLine(start, end, fraction);
	const distance = closest.dst(position);
	if (distance >= state.bulletRadius) {
		return false;
	}
	const movement = position.cpy().sub(lastPosition);
	const normal = position.cpy().sub(closest).nor();
	const side = Math.sign(getSideOfLine(position, start, end));
	const lastSide = Math.sign(getSideOfLine(lastPosition, start, end));
	if (side != lastSide) {
		normal.scl(-1); // It is already on the other side.
	}
	if (movement.dot(normal) >= 0) {
		return false;
	}
	const lineNormal = end.cpy().sub(start).rotate90().nor();
	const direction = reflect(movement, lineNormal);
	position
		.sub(movement.scl(distance / state.dotRadius))
		.add(direction.cpy().scl(state.dotRadius - distance / state.dotRadius));
	turnBullet(bullet, direction);
	return true;
}

// Changes only the direction of a bullet, not its speed.
function turnBullet(bullet, direction) {
	const velocity = direction.cpy().nor().scl(getSpeed(bullet));
	bullet.sx = velocity.x;
	bullet.sy = velocity.y;
}

export function getSpeed({ sx, sy }) {
	return Math.sqrt(sx * sx + sy * sy);
}
