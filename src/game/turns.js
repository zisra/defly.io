// One turn of the simulation, 60 per second
import {
	DUEL_START_TURN,
	GameMode,
	GameState,
	MAP_OWNER,
	RoundState,
	SPEED_UPGRADE,
	Superpower,
} from '../core/constants.js';
import {
	clampToMap,
	getCollisionNormal,
	getLinesNear,
} from '../core/geometry.js';
import { playerSpriteScale, state } from '../core/state.js';
import { isMapEditor } from '../editors/map-editor.js';
import { sendPendingInput } from '../input/input.js';
import { updateRoundTime } from '../modes/defuse.js';
import { getSpeed, moveBullets } from './bullets.js';
import { applyPlayerUpdate } from './helicopters.js';
import { renderSuperpowerLabel } from './superpowers.js';
import { updateShield } from './territory.js';

// One turn (1/60 second) of the game
export function updateGame(timestep) {
	if (state.gameState == GameState.PLAYING || isMapEditor) {
		state.currentTurn++;
		moveEverything();
	}
	const allDots = Object.values(state.dots);
	for (const dot of allDots) {
		if (dot.shield) {
			updateShield(dot, allDots[allDots.length - 1]);
		}
	}
	if (state.selectedSuperpowerId >= 0) {
		state.superpowerCharge +=
			100 / (state.superpowerCooldowns[state.selectedSuperpowerId] * 60);
		if (!state.isSuperpowerActive) {
			renderSuperpowerLabel();
		}
	}
	sendPendingInput();
	if (state.gameMode == GameMode.DEFUSE && state.roundTimeLeft > 0) {
		updateRoundTime(timestep / 1000);
	}
}

function moveEverything() {
	let hasAppliedUpdate = false;
	while (state.pendingServerUpdates[0]?.turn <= state.currentTurn) {
		applyPlayerUpdate(state.pendingServerUpdates[0].dv);
		hasAppliedUpdate = true;
		state.pendingServerUpdates.shift();
	}
	const isRoundStarting =
		state.gameMode == GameMode.DEFUSE &&
		state.roundState == RoundState.STARTING;
	if (!hasAppliedUpdate && !isRoundStarting) {
		moveOtherHelicopters();
	}
	moveBullets();
	const helicopter = state.helicopters[state.localPlayerId];
	if (state.spectatePosition) {
		if (!hasAppliedUpdate && helicopter && !helicopter.visible) {
			moveHelicopter(helicopter, true);
		}
		return;
	}
	while (state.pendingInputs[0]?.turn <= state.currentTurn) {
		const { input } = state.pendingInputs.shift();
		if (helicopter) {
			Object.assign(helicopter, input);
		}
	}
	if (
		!hasAppliedUpdate &&
		!state.hasConnectionIssue &&
		(!state.isSuperpowerActive ||
			state.selectedSuperpowerId != Superpower.TELEPORT) &&
		!isRoundStarting &&
		(state.gameMode != GameMode.DUEL || state.currentTurn >= DUEL_START_TURN)
	) {
		moveHelicopter(helicopter, true);
	}
}

// One turn (1/60 second) of a helicopter that is controlled here, as the server does it
export function moveHelicopter(helicopter, isLocal) {
	helicopter.lastX = helicopter.x;
	helicopter.lastY = helicopter.y;
	let speedFactor = 1;
	if (isLocal) {
		const boost =
			state.selectedSuperpowerId == Superpower.SPEED_BOOST &&
			state.isSuperpowerActive
				? 1.5
				: 1;
		speedFactor = (1 + (state.upgrades[SPEED_UPGRADE] * 0.3) / 8) * boost;
	}
	if (helicopter.moving) {
		const { moveDirection } = helicopter;
		helicopter.sx +=
			(Math.cos(moveDirection) * state.playerAcceleration * speedFactor) / 60;
		helicopter.sy +=
			(Math.sin(moveDirection) * state.playerAcceleration * speedFactor) / 60;
	} else {
		const slowdown = Math.min(
			getSpeed(helicopter),
			(state.playerFriction * speedFactor) / 60,
		);
		const angle = Math.atan2(helicopter.sy, helicopter.sx) + Math.PI;
		helicopter.sx += Math.cos(angle) * slowdown;
		helicopter.sy += Math.sin(angle) * slowdown;
	}
	const speedLimit = state.maxPlayerSpeed * speedFactor;
	if (getSpeed(helicopter) > speedLimit) {
		const angle = Math.atan2(helicopter.sy, helicopter.sx);
		helicopter.sx = Math.cos(angle) * speedLimit;
		helicopter.sy = Math.sin(angle) * speedLimit;
	}
	helicopter.x += helicopter.sx / 60;
	helicopter.y += helicopter.sy / 60;
	clampToMap(helicopter.position);
	if (
		helicopter.moving &&
		(state.mapWallTeams >= 1 || state.gameMode == GameMode.DEFUSE) &&
		state.playerTeams[helicopter.playerId] != MAP_OWNER
	) {
		stopAtWalls(helicopter);
	}
}

// One turn of the helicopters of the others, straight on
export function moveOtherHelicopters() {
	for (const [playerId, helicopter] of Object.entries(state.helicopters)) {
		if (playerId == state.localPlayerId) {
			continue;
		}
		helicopter.lastX = helicopter.x;
		helicopter.lastY = helicopter.y;
		helicopter.x += helicopter.sx / 60;
		helicopter.y += helicopter.sy / 60;
		clampToMap(helicopter.position);
		if (
			(state.gameMode == GameMode.DEFUSE || state.gameMode == GameMode.DUEL) &&
			(helicopter.sx != 0 || helicopter.sy != 0) &&
			state.playerTeams[playerId] != MAP_OWNER
		) {
			stopAtWalls(helicopter);
		}
	}
}

// Helicopters cannot fly through the walls of the map.
function stopAtWalls(helicopter) {
	for (const line of getLinesNear(helicopter.position, 1)) {
		if (line.owner != MAP_OWNER) {
			continue;
		}
		const normal = getCollisionNormal(
			line.dot1.position,
			line.dot2.position,
			helicopter.position,
			(state.playerRadius / playerSpriteScale) * state.playerHitboxScale,
		);
		if (normal) {
			helicopter.x = helicopter.lastX + normal.x * state.lineThickness * -0.25;
			helicopter.y = helicopter.lastY + normal.y * state.lineThickness * -0.25;
			return;
		}
	}
}
