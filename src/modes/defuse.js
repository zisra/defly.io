// Defuse: rounds, bomb spots and the shop
import * as PIXI from 'pixi.js';
import {
	BLUE_TEAM,
	BombProgress,
	ClientMessage,
	RED_TEAM,
	RoundEndReason,
	RoundState,
} from '../core/constants.js';
import { hideElement, setText, showElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { moveKeys, updateMoveDirection } from '../input/input.js';
import { isAdminSpectator } from '../network/connection.js';
import { createPacket } from '../network/messages.js';
import { hideFadeScreen, showAlert, showFadeScreen } from '../page/popups.js';

export const capturePrompt = 'You reached 80%, now kill everyone to win!';

const roundEndMessages = [
	'You win! You protected your bomb spots until the end',
	'You win! All enemies have been killed!',
	'You win! The bomb exploded',
	'You win! You defused the bomb',
	'You lose! You failed to plant the bomb before the countdown',
	'You lose! All your teammates have been killed',
	'You lose! You failed to defuse the bomb',
	'You lose! The enemy defused the bomb',
];

export function handleBombSpot(view) {
	const spotId = view.getInt32(1);
	const x = view.getFloat32(5);
	const y = view.getFloat32(9);
	const radius = view.getFloat32(13);
	const letter = spotId == 0 ? 'A' : 'B';
	const progress = new PIXI.Graphics();
	progress.position.set(x, y);
	progress.visible = false;
	progress.alpha = 0.5;
	state.dotLayer.addChild(progress);
	const sprite = new PIXI.Sprite(state.textures[`capture-blue-${letter}`]);
	sprite.position.set(x, y);
	sprite.width = radius * 2;
	sprite.height = radius * 2;
	sprite.anchor.set(0.5);
	state.dotLayer.addChild(sprite);
	state.bombSpots[spotId] = { x, y, type: spotId, radius, progress, sprite };
	if (
		x >= -12 &&
		y >= -12 &&
		x <= state.mapWidth + 12 &&
		y <= state.mapHeight + 12
	) {
		const marker = document.createElement('div');
		marker.innerHTML = letter;
		marker.style.left = `${(x / state.mapWidth) * 100}%`;
		marker.style.top = `${(y / state.mapHeight) * 100}%`;
		document.getElementById('minimap-target-positions').appendChild(marker);
	}
}

export function handleRoundState(view) {
	const previousState = state.roundState;
	state.roundState = view.getUint8(1);
	state.roundTimeLeft = view.getFloat32(2);
	showElement('countdown');
	renderRoundCountdown();
	clearTimeout(state.spectateHintTimeout);
	state.spectateHintTimeout = null;
	if (state.roundState == previousState) {
		return;
	}
	const isBlueTeam = state.playerTeams[state.localPlayerId] == BLUE_TEAM;
	switch (state.roundState) {
		case RoundState.STARTING:
			showAlert('Round will start shortly', (state.roundTimeLeft - 1) * 1000);
			if (!isAdminSpectator) {
				prepareRound();
			}
			break;
		case RoundState.PLAYING:
			showAlert(
				isBlueTeam
					? 'Protect the blue bomb spots or kill every red player to win'
					: 'Plant the bomb at blue spots or kill every blue player to win',
				10000,
			);
			break;
		case RoundState.ENDED:
			endRound(view.getUint8(6), view.getUint8(7));
			break;
		case RoundState.BOMB_PLANTED:
			showAlert(
				isBlueTeam
					? 'The bomb has been planted! Defuse it by staying still inside the bomb spot'
					: 'Your team planted the bomb, defend it until the countdown reaches 0',
				10000,
			);
			document.getElementById('countdown-value').className =
				'animated pulse bigger';
			showElement('countdown-bomb-message');
			break;
	}
}

function prepareRound() {
	state.spectatePosition = null;
	state.trackedPlayerId = 0;
	state.activeDot = null;
	if (state.helicopters[state.localPlayerId]) {
		state.helicopters[state.localPlayerId].visible = true;
	}
	hideElement('respawn-gm2');
	document.getElementById('bs-kills').innerHTML = state.kills;
	document.getElementById('bs-deaths').innerHTML = state.deaths;
	document.getElementById('bs-rounds-won').innerHTML =
		`${state.roundsWon}/${state.roundsPlayed}`;
	showElement('buy-screen');
	moveKeys.fill(false);
	updateMoveDirection();
}

function endRound(winnerTeam, reason) {
	if (reason == RoundEndReason.BOMB_EXPLODED) {
		state.isScreenShaking = true;
		state.screenShakeStartedAt = Date.now();
	}
	const isWinner = winnerTeam == state.localTeam;
	showAlert(roundEndMessages[(isWinner ? 0 : 4) + reason], 5000);
	if (isWinner) {
		state.roundsWon++;
	}
	state.roundsPlayed++;
	document.getElementById('countdown-value').className = '';
	hideElement('countdown-bomb-message');
	hideElement('respawn-gm2');
}

function renderRoundCountdown() {
	let minutes = Math.max(0, Math.floor(state.roundTimeLeft / 60));
	let seconds = Math.ceil(state.roundTimeLeft % 60);
	if (seconds == 60) {
		seconds = 0;
		minutes++;
	}
	setText(
		'countdown-value',
		`0${minutes}:${seconds > 9 ? seconds : `0${seconds}`}`,
	);
}

export function updateRoundTime(secondsPassed) {
	const newTimeLeft = state.roundTimeLeft - secondsPassed;
	if (
		state.roundState == RoundState.BOMB_PLANTED &&
		state.roundTimeLeft > 20 &&
		newTimeLeft <= 20
	) {
		document.getElementById('countdown-value').className =
			'animated pulse huge';
	}
	if (
		state.roundState == RoundState.ENDED &&
		state.roundTimeLeft > 0.5 &&
		newTimeLeft <= 0.5
	) {
		showFadeScreen();
	}
	state.roundTimeLeft = newTimeLeft;
	renderRoundCountdown();
	const canUseBombSpot =
		(state.localTeam == BLUE_TEAM &&
			state.roundState == RoundState.BOMB_PLANTED) ||
		(state.localTeam == RED_TEAM && state.roundState == RoundState.PLAYING);
	if (!state.inputState.moving || state.spectatePosition || !canUseBombSpot) {
		return;
	}
	const helicopter = state.helicopters[state.localPlayerId];
	for (const spot of state.bombSpots) {
		if (state.roundState == RoundState.BOMB_PLANTED && !spot.progress.visible) {
			continue;
		}
		const distance = Math.sqrt(
			(spot.x - helicopter.x) ** 2 + (spot.y - helicopter.y) ** 2,
		);
		if (distance < spot.radius) {
			showAlert(
				state.localTeam == BLUE_TEAM
					? 'Stay still to defuse the bomb'
					: 'Stay still to plant the bomb',
				100,
			);
		}
	}
}

// The circle that fills while a bomb is being planted and empties while it is defused
export function handleBombProgress(view) {
	const status = view.getUint8(1);
	const { progress, radius } = state.bombSpots[view.getUint8(2)];
	const duration = view.getInt32(3);
	if (status == BombProgress.STARTED) {
		progress.clear();
		progress.visible = true;
		clearInterval(progress.animInterval);
		const startedAt = Date.now();
		progress.animInterval = setInterval(() => {
			const elapsed = Date.now() - startedAt;
			const fraction = Math.min(elapsed, duration) / duration;
			progress.clear();
			drawBombProgress(
				progress,
				radius,
				state.roundState == RoundState.BOMB_PLANTED ? 1 - fraction : fraction,
			);
			if (elapsed > duration) {
				clearInterval(progress.animInterval);
			}
		}, 20);
	} else if (status == BombProgress.STOPPED) {
		progress.visible = false;
	} else if (status == BombProgress.DONE) {
		clearInterval(progress.animInterval);
		progress.clear();
		drawBombProgress(progress, radius, 1);
	}
}

function drawBombProgress(progress, radius, fraction) {
	if (fraction > 0) {
		const startAngle = -Math.PI / 2;
		progress.beginFill(state.teamColors[2]);
		progress.arc(0, 0, radius, startAngle, startAngle + Math.PI * 2 * fraction);
		progress.lineTo(0, 0);
		progress.endFill();
	}
}

// The shop of defuse games
export function handleMoney(view) {
	document.getElementById('money-left-gm2').innerHTML = view.getFloat32(1);
	document.getElementById('money-spent-gm2').innerHTML = view.getFloat32(5);
	document.getElementById('money-earned-gm2').innerHTML = view.getFloat32(9);
	const vehicle = view.getUint8(13);
	for (let i = 0; i <= 5; i++) {
		document.getElementById(`vehicule-${i}-gm2`).className =
			vehicle == i ? 'selected' : '';
	}
	for (let i = 0; i < 5; i++) {
		document.getElementById(`gear-${100 + i}-gm2`).innerHTML = view.getUint8(
			14 + i,
		);
	}
	hideFadeScreen();
}

export function tradeGear(gear, isSold) {
	const packet = createPacket(ClientMessage.GEAR, 3);
	packet.setUint8(1, gear);
	packet.setUint8(2, isSold ? 1 : 0);
	state.socket.send(packet.buffer);
}
