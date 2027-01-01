// 1v1: the lobby, challenges and results
import anime from 'animejs';
import { ClientMessage } from '../core/constants.js';
import { isMobile } from '../core/device.js';
import { escapeText, hideElement, showElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { spectatePlayer } from '../game/spectating.js';
import { createPacket } from '../network/messages.js';
import { addChatMessage, addInfoMessage } from '../page/chat.js';
import { backToHomepage } from '../page/home-page.js';

let is1v1LobbyReady = false;
let lobbySortColumn = 0;
const SortOrder = { NONE: 0, ASCENDING: 1, DESCENDING: 2 };
let lobbySortOrder = SortOrder.NONE;
const lobbySortKeys = ['name', 'kills', 'deaths', 'statusText'];
let selected1v1PlayerId = 0;
let canChallengeSelectedPlayer = false;

export function handleLobbyPlayers(view) {
	const isFirstList = !is1v1LobbyReady;
	if (isFirstList) {
		setUp1v1Lobby();
	}
	const count = view.getInt32(1);
	for (let i = 0; i < count; i++) {
		const offset = 5 + i * 13;
		const playerId = view.getInt32(offset);
		const name = state.playerNames[playerId];
		const status = view.getUint8(offset + 12);
		if (!isFirstList && !state.lobbyPlayers[playerId]) {
			addInfoMessage(`${escapeText(name)} entered the lobby`);
		}
		state.lobbyPlayers[playerId] = {
			name,
			kills: view.getInt32(offset + 4),
			deaths: view.getInt32(offset + 8),
			status,
		};
		if (
			selected1v1PlayerId == playerId &&
			status == (canChallengeSelectedPlayer ? 1 : 0)
		) {
			hideDuelConfirmation(); // No longer the right button for the player
		}
	}
	render1v1Lobby();
}

function setUp1v1Lobby() {
	hideElement('homepage');
	show1v1Lobby();
	addInfoMessage(
		'Welcome to the 1v1 lobby. Click a player to challenge them.' +
			(state.isChatDisabled || isMobile ? '' : ' Press ENTER to chat.'),
	);
	const onClick = (id, listener) => {
		document.getElementById(id).addEventListener('click', listener);
	};
	onClick('gm-1v1-button-continue', continueTo1v1Lobby);
	onClick('gm-1v1-button-back', backToHomepage);
	onClick('gm-1v1-button-back2', backToHomepage);
	onClick('back-to-1v1-lobby-button', () => {
		spectatePlayer(-1);
		show1v1Lobby();
	});
	onClick('spectate-1v1-previous-button', () => spectatePlayer(0, true));
	onClick('spectate-1v1-next-button', () => spectatePlayer(0, false));
	const headers = document.querySelectorAll('#gm-1v1-players-header th');
	headers.forEach((header, column) => {
		header.addEventListener('click', () => sortLobbyBy(column));
	});
	is1v1LobbyReady = true;
}

export function show1v1Lobby() {
	showElement('gm-1v1-lobby');
	document.getElementById('chat-block').classList.add('typing', 'gm-1v1-lobby');
	hideElement('spectate-1v1-ui');
}

function render1v1Lobby() {
	for (const player of Object.values(state.lobbyPlayers)) {
		if (player.challenged) {
			player.statusText = 'Asked';
		} else {
			player.statusText = player.status == 0 ? 'Lobby' : 'Arena';
		}
	}
	const playerIds = Object.keys(state.lobbyPlayers);
	if (lobbySortOrder != SortOrder.NONE) {
		const key = lobbySortKeys[lobbySortColumn];
		const direction = lobbySortOrder == SortOrder.ASCENDING ? 1 : -1;
		playerIds.sort((idA, idB) => {
			const a = state.lobbyPlayers[idA][key];
			const b = state.lobbyPlayers[idB][key];
			return (typeof a === 'string' ? a.localeCompare(b) : a - b) * direction;
		});
	}
	document
		.querySelectorAll('#gm-1v1-players-header th')
		.forEach((header, column) => {
			header.className = '';
			if (lobbySortColumn == column && lobbySortOrder != SortOrder.NONE) {
				header.className =
					lobbySortOrder == SortOrder.ASCENDING ? 'sortA' : 'sortD';
			}
		});
	let html = '';
	for (const playerId of playerIds) {
		const { name, kills, deaths, statusText } = state.lobbyPlayers[playerId];
		const className =
			playerId == state.localPlayerId ? 'class="is-local-player" ' : '';
		html += `<tr ${className}onclick="defly.select1v1Player(${playerId});"><td>${escapeText(name)}</td><td>${kills}</td><td>${deaths}</td><td>${statusText}</td></tr>`;
	}
	document.getElementById('gm-1v1-players').innerHTML = html;
}

function sortLobbyBy(column) {
	if (lobbySortColumn == column) {
		lobbySortOrder = (lobbySortOrder + 1) % 3;
	} else {
		lobbySortColumn = column;
		lobbySortOrder = SortOrder.ASCENDING;
	}
	render1v1Lobby();
}

export function handleLobbyPlayerLeft(view) {
	const playerId = view.getInt32(1);
	addInfoMessage(
		`${escapeText(state.lobbyPlayers[playerId].name)} left the lobby`,
	);
	delete state.lobbyPlayers[playerId];
	render1v1Lobby();
	delete state.assignedColors[playerId];
	delete state.playerNames[playerId];
	if (selected1v1PlayerId == playerId) {
		hideDuelConfirmation();
	}
}

export function leaveLobby() {
	hideElement('gm-1v1-lobby');
	document
		.getElementById('chat-block')
		.classList.remove('typing', 'gm-1v1-lobby');
	document.getElementById('chat-input').blur();
}

export function select1v1Player(playerId) {
	if (!playerId || playerId == state.localPlayerId) {
		showDuelConfirmation(false);
		return;
	}
	selected1v1PlayerId = playerId;
	const player = state.lobbyPlayers[playerId];
	if (player.challenged) {
		return;
	}
	const isFighting = player.status == 1;
	canChallengeSelectedPlayer = !isFighting;
	setDuelQuestion(
		`${isFighting ? 'Spectate' : 'Challenge'} ${escapeText(player.name)} ?`,
	);
	showDuelConfirmation(true);
}

// The answer to the question of select1v1Player
export function confirmChallenge(isConfirmed) {
	const playerId = selected1v1PlayerId;
	if (isConfirmed && canChallengeSelectedPlayer) {
		const player = state.lobbyPlayers[playerId];
		addChatMessage(`You challenged ${escapeText(player.name)}`, 'bold');
		const packet = createPacket(ClientMessage.CHALLENGE, 5);
		packet.setInt32(1, playerId);
		state.socket.send(packet.buffer);
		player.challenged = true;
		render1v1Lobby();
	} else if (isConfirmed) {
		spectatePlayer(playerId);
	}
	selected1v1PlayerId = 0;
	showDuelConfirmation(false);
}

function setDuelQuestion(html) {
	document.getElementById('gm-1v1-confirm-duel-text').innerHTML = html;
}

function showDuelConfirmation(isShown) {
	document.getElementById('gm-1v1-confirm-duel').style.visibility = isShown
		? 'visible'
		: 'hidden';
}

function hideDuelConfirmation() {
	document.getElementById('gm-1v1-confirm-duel').style.visibility = 'hidden';
}

export function handleChallenges(view) {
	const newestChallengerId = view.getInt32(1);
	if (newestChallengerId) {
		const name = escapeText(state.lobbyPlayers[newestChallengerId].name);
		addChatMessage(`${name} is challenging you!`, 'bold');
	}
	const count = view.getInt32(5);
	let html = '';
	for (let i = 0; i < count; i++) {
		const playerId = view.getInt32(9 + i * 4);
		const name = escapeText(state.lobbyPlayers[playerId].name);
		const createButton = (label, answer, className) =>
			`<div onclick="if (event.isTrusted) defly.answerChallenge(${playerId}, ${answer});" class="${className}">${label}</div>`;
		html +=
			`<div><div class="duel-text">${name} is challenging you, accept?</div> ` +
			`${createButton('YES', true, 'button accent')} ${createButton('NO', false, 'button')}</div>`;
	}
	document.getElementById('gm-1v1-duel-list').innerHTML = html;
}

export function answerChallenge(playerId, isAccepted) {
	const packet = createPacket(ClientMessage.ANSWER_CHALLENGE, 6);
	packet.setInt32(1, playerId);
	packet.setUint8(5, isAccepted ? 1 : 0);
	state.socket.send(packet.buffer);
	const name = escapeText(state.lobbyPlayers[playerId].name);
	addChatMessage(
		`You ${isAccepted ? 'accepted' : 'rejected'} the challenge from ${name}`,
		'bold',
	);
}

export function handleChallengeAnswer(view) {
	const playerId = view.getInt32(1);
	const answer = view.getUint8(5);
	const isRejected = answer == 0;
	const isAccepted = answer == 1;
	const hasAcceptedOther = answer == 2; // The local player has accepted.
	if (isRejected || isAccepted) {
		const name = escapeText(state.lobbyPlayers[playerId].name);
		addChatMessage(
			`${name} ${isAccepted ? 'accepted' : 'rejected'} your challenge`,
			'bold',
		);
		state.lobbyPlayers[playerId].challenged = false;
		render1v1Lobby();
	}
	if (isAccepted || hasAcceptedOther) {
		state.duelOpponentId = playerId;
		for (const player of Object.values(state.lobbyPlayers)) {
			player.challenged = false;
		}
	}
}

// "1v1RESULT/<outcome>/<loser>/<winner>"
export function showDuelResult(text) {
	const [, outcome, loserId, winnerId] = text
		.split('/')
		.map((part) => parseInt(part));
	const isLoser = loserId == state.localPlayerId;
	const isWinner = winnerId == state.localPlayerId;
	const getName = (playerId) => escapeText(state.playerNames[playerId]);
	let message;
	if (outcome == 2) {
		message =
			isLoser || isWinner
				? 'Your match was cancelled'
				: `Match between ${getName(loserId)} and ${getName(winnerId)} was cancelled`;
	} else if (outcome == 1) {
		message = `${isLoser ? 'You' : getName(loserId)} and ${isWinner ? 'you' : getName(winnerId)} stupidly collided`;
	} else {
		message = `${isWinner ? 'You are' : `${getName(winnerId)} is`} victorious over ${isLoser ? 'you' : getName(loserId)}`;
	}
	if (isLoser || isWinner) {
		addChatMessage(message, 'bold');
	} else {
		addInfoMessage(message);
	}
}

// Makes room for the lobby below the result of a duel.
function shrink1v1Result() {
	const main = document.getElementById('gm-1v1-main');
	const progress = { left: 1 };
	anime({
		targets: progress,
		left: 0,
		easing: 'easeOutQuad',
		duration: 500,
		update: () => {
			main.style.gridTemplateRows = `${50 + progress.left * 50}% 50%`;
		},
		complete: () => {
			main.style.gridTemplateRows = '50% 50%';
			hideElement('gm-1v1-continue-spinner');
			hideElement('gm-1v1-button-continue');
			document.getElementById('gm-1v1-button-back').style.display =
				'inline-block';
		},
	});
}

function continueTo1v1Lobby() {
	document.getElementById('gm-1v1-continue-spinner').style.display =
		'inline-block';
	hideElement('gm-1v1-button-continue');
	shrink1v1Result();
}
