// Leaderboard, map control and the end of a game
import anime from 'animejs';
import { getPlayerColor, getTeamColor, isTeamMode } from '../core/colors.js';
import { GameMode } from '../core/constants.js';
import { isMobile } from '../core/device.js';
import { mapArea } from '../core/geometry.js';
import {
	darkenYellow,
	escapeText,
	formatPercent,
	shadeColor,
	toCssColor,
	toggleElement,
} from '../core/helpers.js';
import { state } from '../core/state.js';
import { capturePrompt } from '../modes/defuse.js';
import { isAdminSpectator } from '../network/connection.js';
import { backToHomepage } from '../page/home-page.js';
import { alertBanner, showAlert } from '../page/popups.js';
import { confettiInterval, startConfetti } from './effects.js';

export function handleLeaderboard(view) {
	const playerCount = view.getInt16(1);
	const ownRank = view.getInt16(3);
	const ownPoints = view.getInt32(5);
	const ownArea = Math.max(0, view.getFloat32(9));
	const topCount = view.getUint8(21);
	const shownCount = isMobile ? Math.min(5, topCount) : topCount;
	let html = '';
	for (let i = 0; i < shownCount; i++) {
		const playerId = view.getInt32(22 + i * 8);
		const points = view.getInt32(26 + i * 8);
		const color = isTeamMode()
			? getTeamColor(state.playerTeams[playerId])
			: getPlayerColor(playerId);
		html += `<div class="lb-item${ownRank == i ? ' is-self' : ''}"><span class="color" style="background-color: ${toCssColor(color)}"></span><span class="rank">${i + 1}.</span><span class="player-name${i + 1 >= 10 ? ' l' : ''}">${escapeText(state.playerNames[playerId])}</span><span class="points">${points}</span></div>`;
	}
	document.getElementById('lb-top').innerHTML = html;
	document.getElementById('player-count').innerHTML = playerCount;
	document.getElementById('lb-player-rank').innerHTML =
		ownRank >= 0 ? ownRank + 1 : '-';
	document.getElementById('lb-player-points').innerHTML = ownPoints;
	// Below the list, unless the player is in it
	document.getElementById('lb-player-line').style.display =
		ownRank < (isMobile ? 5 : topCount) ? 'none' : 'block';
	if (!isAdminSpectator) {
		showMapControl((ownArea * 100) / mapArea);
	}
	if (state.gameMode != GameMode.DUEL) {
		document.getElementById('leaderboard-block').style.display =
			state.spectatePosition && !isAdminSpectator ? 'none' : 'block';
	}
}

let mapControlPercent = 0;

function showMapPercent(percent) {
	document.getElementById('map-control-value').innerHTML = formatPercent(
		percent > 99.9 ? 100 : percent,
	);
	document.getElementById('map-control-bar-value').style.width = `${percent}%`;
}

function showMapControl(percent) {
	if (state.gameMode != GameMode.TEAM) {
		showMapPercent(percent);
	}
	if (
		state.gameMode != GameMode.DEFUSE &&
		mapControlPercent < 80 &&
		percent >= 80 &&
		!isGameWon
	) {
		showAlert(capturePrompt, 20000);
	}
	mapControlPercent = percent;
}

export function handleTeamPercentages(view) {
	const firstTeam = state.mapWallTeams >= 1 ? 2 : 1;
	const count = Math.floor((view.byteLength - 1) / 4);
	for (let i = 0; i < count; i++) {
		const percent = view.getFloat32(1 + i * 4);
		if (
			state.gameMode == GameMode.TEAM &&
			firstTeam + i == state.localTeam &&
			!isAdminSpectator
		) {
			showMapPercent(percent);
		}
		const bar = document.getElementById(
			`map-control-bar-team-${(state.mapWallTeams >= 1 ? 2 : 0) + i}`,
		);
		if (bar) {
			bar.style.width = `${percent}%`;
		}
	}
}

function createTeamBars(getId) {
	const firstTeam = state.mapWallTeams >= 1 ? 1 : 0; // The first color is that of the walls.
	let bars = '';
	for (let i = 0; i < state.teamCount; i++) {
		const color = darkenYellow(state.teamColors[i + firstTeam]);
		bars += `<div class="bar" id="${getId(i)}" style="background: linear-gradient(to bottom, ${toCssColor(color)}, ${toCssColor(shadeColor(color, 0.2))});"></div>`;
	}
	return bars;
}

export function showTeamScoreBars() {
	const firstTeam = state.mapWallTeams >= 1 ? 1 : 0;
	document.getElementById('score-bars').innerHTML = createTeamBars((i) =>
		state.localTeam == i + 1 + firstTeam
			? 'map-control-bar-value'
			: `map-control-bar-team-${i + firstTeam * 2}`,
	);
}

export function toggleTeamBars() {
	const xpBlock = document.getElementById('xp-block');
	toggleElement('xp-block');
	xpBlock.getElementsByClassName('xp-bar')[0].style.display = 'none';
	xpBlock.getElementsByClassName('text')[1].style.display = 'none';
	const firstTeam = state.mapWallTeams >= 1 ? 1 : 0;
	document.getElementById('score-bars').innerHTML = createTeamBars(
		(i) => `map-control-bar-team-${i + firstTeam}`,
	);
}

// The player who has 80% of the map, or 0
export function handleDominantPlayer(view) {
	const playerId = view.getInt32(1);
	if (playerId == state.localPlayerId) {
		showAlert(capturePrompt, 20000, true);
	} else if (!state.spectatePosition) {
		if (playerId != 0) {
			showAlert(
				'A player reached 80%, your position is shown to them!',
				20000,
				true,
			);
		} else if (dominantPlayerId != 0) {
			showAlert('Your position is no longer being shown!', 5000, true);
		}
	}
	dominantPlayerId = playerId;
}

export let dominantPlayerId = 0;
export let isGameWon = false;

export function handleGameWon(view) {
	if (state.gameMode == GameMode.DUEL) {
		document.getElementById('gm-1v1-result-title').innerHTML =
			getDuelResultTitle(view);
		return;
	}
	if (alertBanner.element?.textContent === capturePrompt) {
		alertBanner.hide();
	}
	document.getElementById('game-won')?.remove();
	isGameWon = true;
	const panel = document.createElement('div');
	panel.id = 'game-won';
	if (state.isDarkTheme) {
		panel.style.color = 'white';
	}
	document.body.appendChild(panel);
	const title = state.spectatePosition ? panel : addWinnerStats(panel);
	anime({
		targets: panel,
		delay: 1000,
		opacity: [0, 1],
		easing: 'linear',
		duration: 500,
	});
	let secondsLeft = Math.round(view.getInt32(1) / 60);
	setInterval(() => {
		secondsLeft--;
		title.innerHTML =
			(state.spectatePosition
				? 'Game has been won!'
				: 'Congratulations, You won the game !') +
			`<div class="sub"> (server will restart in ${secondsLeft} seconds...)</div>`;
	}, 1000);
	if (!state.spectatePosition) {
		startConfetti();
		setTimeout(() => {
			clearInterval(confettiInterval);
			state.confetti = null;
		}, 10000);
	}
}

function getDuelResultTitle(view) {
	const winnerId = view.getInt32(1);
	const loserId = view.getInt32(5);
	const isCancelled = view.byteLength >= 10 && view.getUint8(9) == 1;
	if (isCancelled) {
		return 'Match cancelled (opponent disconnected)';
	}
	if (winnerId == 0) {
		return 'No winner, rematch?';
	}
	return winnerId == state.localPlayerId
		? `You defeated ${escapeText(state.playerNames[loserId])}`
		: `You lost to ${escapeText(state.playerNames[winnerId])}`;
}

// Returns the element for the title.
function addWinnerStats(panel) {
	const title = document.createElement('div');
	panel.appendChild(title);

	const tableContainer = document.createElement('div');
	tableContainer.className = 'table-container';
	const table = document.createElement('table');
	const score = document.getElementById('lb-player-points').innerHTML;
	const mapControl = document.getElementById('map-control-value').innerHTML;
	table.innerHTML =
		`<tr><td class="stat">Score:</td><td class="value" >${score}</td></tr>` +
		`<tr><td class="stat">Map controlled:</td><td class="value">${mapControl}%</td></tr>` +
		`<tr><td class="stat">Time Alive:</td><td class="value">${formatTimeAlive()}</td></tr>` +
		`<tr><td class="stat">Kills:</td><td class="value">${state.kills}</td></tr>`;
	tableContainer.appendChild(table);
	panel.appendChild(tableContainer);

	const buttons = document.createElement('div');
	buttons.className = 'buttons';
	const addButton = (className, label, onClick) => {
		const button = document.createElement('button');
		button.type = 'button';
		button.className = className;
		button.innerHTML = label;
		button.addEventListener('click', onClick);
		buttons.appendChild(button);
	};
	addButton('back button', 'Keep playing', () => {
		tableContainer.style.display = 'none';
		buttons.style.display = 'none';
	});
	addButton('button homepage', 'Back to homepage', backToHomepage);
	panel.appendChild(buttons);
	return title;
}

export function formatTimeAlive() {
	const secondsAlive = state.currentTurn / 60;
	const minutes = Math.floor(secondsAlive / 60);
	const seconds = Math.floor(secondsAlive % 60);
	return `${minutes > 0 ? `${minutes} min. ` : ''}${seconds} s`;
}

export function handleDeathStats(view) {
	// Byte 1 is not used, and the rest was the coins of the player's account.
	const maxArea = view.getFloat32(2);
	const maxScore = view.getFloat32(6);
	if (state.gameMode == GameMode.DEFUSE) {
		return;
	}
	const label = document.getElementById('respawn-max-control-label');
	if (state.gameMode == GameMode.TEAM && label) {
		label.innerHTML = 'Territory  built by you: ';
	}
	document.getElementById('respawn-max-control').innerHTML = formatPercent(
		(maxArea * 100) / mapArea,
	);
	document.getElementById('respawn-max-score').innerHTML = Math.floor(maxScore);
	document.getElementById('respawn-panel-earnings').style.display =
		'table-cell';
}
