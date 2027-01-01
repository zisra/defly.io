// The server list and the connection
import {
	AdminCommand,
	BADGE_COUNT,
	ClientMessage,
	DeathCause,
	GameMode,
	GameState,
	ServerMessage,
} from '../core/constants.js';
import { hideElement, showElement } from '../core/helpers.js';
import { MainLoop } from '../core/main-loop.js';
import { state } from '../core/state.js';
import { handlePlayerDeath } from '../game/deaths.js';
import { isGameWon } from '../game/scores.js';
import { backToHomepage, showTourneyEvent } from '../page/home-page.js';
import { showAlertPopup, showToast } from '../page/popups.js';
import { createPacket, handleMessage, writeString } from './messages.js';

let serverListTimeout;
let serverListRetries = 0;

export function loadServerList() {
	clearTimeout(serverListTimeout);
	state.regions = null; // Every mode has its own list
	const mode = state.gameMode;
	const request = new XMLHttpRequest();
	request.onreadystatechange = () => {
		if (mode !== state.gameMode) {
			return; // Another mode was chosen in the meantime
		}
		if (request.readyState !== XMLHttpRequest.DONE) {
			return;
		}
		if (request.status !== 200) {
			request.onerror();
			return;
		}
		try {
			// The server list, then lines such as "event={...}"
			const [list, ...sections] = request.responseText.split(/[\n=](?=event=)/);
			state.regions = JSON.parse(list);
			if (!state.regions.LOCAL) {
				throw new Error('no server in the list');
			}
			for (const section of sections) {
				if (section.startsWith('event=')) {
					showTourneyEvent(JSON.parse(section.slice('event='.length)));
				}
			}
			if (state.isTourney && state.hasRequestedTourney && !state.socket) {
				startSession();
			}
		} catch (error) {
			console.error(error);
			serverListRetries++;
			if (serverListRetries < 100) {
				serverListTimeout = setTimeout(loadServerList, 3000);
			}
			showToast(
				`${new Date().toLocaleTimeString()} - Downloaded server list was invalid: ${request.responseText}`,
				'error',
			);
		}
	};
	request.onerror = () => {
		showToast(
			`${new Date().toLocaleTimeString()} - Error downloading server list`,
			'error',
		);
		serverListRetries++;
		if (serverListRetries < 40) {
			serverListTimeout = setTimeout(loadServerList, 3000);
		}
	};
	// ?t=<code> asks for a certain tournament instead of the next one.
	const code = new URLSearchParams(window.location.search).get('t');
	request.open(
		'GET',
		`/servers/${state.gameMode}.json${code ? `?t=${encodeURIComponent(code)}` : ''}`,
		true,
	);
	request.send();
}

export function joinGame() {
	state.hasRequestedPlay = true;
	const urlParams = new URLSearchParams(window.location.search);
	const paramServer = urlParams.get('server');
	if (paramServer) {
		state.serverUri = paramServer;
		connectToServer();
		return;
	}
	if (window.DEFLY_SERVER_URL) {
		state.serverUri = window.DEFLY_SERVER_URL;
		connectToServer();
	} else {
		startSession();
	}
}

export function startSession() {
	clearTimeout(state.startSessionTimeout);
	hideElement('play-button');
	showElement('play-spinner');
	if (!state.regions) {
		state.startSessionTimeout = setTimeout(startSession, 500); // The server list is still loading
		return;
	}
	let targetUri = ((state.isTourney && state.regions.TR) || state.regions.LOCAL)
		.uri;
	if (
		window.location.hostname !== 'localhost' &&
		window.location.hostname !== '127.0.0.1' &&
		(targetUri.includes('localhost') || targetUri.includes('127.0.0.1'))
	) {
		targetUri = window.location.host;
	}
	state.serverUri = targetUri;
	connectToServer('local-session');
}

function getWebsocketUri(uri) {
	let clean = (uri || '').replace(/^wss?:\/\//, '');
	const isHttps = window.location.protocol.toLowerCase() === 'https:';
	const isLocal =
		clean.includes('localhost') ||
		clean.includes('127.0.0.1') ||
		clean.includes('192.168.') ||
		clean.includes('10.') ||
		clean.includes('172.16.');

	// Over HTTPS, browsers strictly require WSS (Mixed Content policy)
	if (isHttps) {
		return `wss://${clean}`;
	}

	// Local development over HTTP
	if (isLocal) {
		return `ws://${clean}`;
	}

	// Remote server: use ws if explicit port specified, otherwise wss
	return clean.includes(':') ? `ws://${clean}` : `wss://${clean}`;
}

function connectToServer(sessionToken = '') {
	if (state.socket) {
		console.error('Already connected to server');
		return;
	}
	state.welcomedTeam = 0;
	hideElement('play-button');
	showElement('play-spinner');
	state.assignedColors = {};
	state.playerSkins = {};
	state.socket = new WebSocket(getWebsocketUri(state.serverUri));
	state.socket.binaryType = 'arraybuffer';
	state.socket.addEventListener('open', () => {
		state.username =
			document.getElementById('username').value.substring(0, 12) || 'Player';
		try {
			localStorage.setItem('username', state.username);
		} catch (error) {
			console.log(error);
		}
		sendJoin(sessionToken);
		if (state.isTourneyOrganizer) {
			sendAdminCommand(AdminCommand.JOIN, state.tourneyOrganizerCode);
		}
	});
	state.socket.addEventListener('error', (event) => {
		console.error(event);
		showToast(
			`${new Date().toLocaleTimeString()} - WebSocket error ${event.type} ${event.code}`,
			'error',
		);
	});
	state.socket.addEventListener('close', () => {
		if (!state.isLeavingServer) {
			handleConnectionLost();
		}
		state.socket = null;
		state.isLeavingServer = false;
		state.pingSendTimes = [];
	});
	state.socket.addEventListener('message', handleMessage);
}

function sendJoin(sessionToken) {
	const nameLength = state.username.length * 2;
	const tokenLength = sessionToken.length * 2;
	const packet = new DataView(
		new ArrayBuffer(2 + nameLength + 1 + tokenLength + 4 + 4 + 4),
	);
	packet.setUint8(0, ClientMessage.JOIN);
	writeString(packet, 1, state.username);
	writeString(packet, 2 + nameLength, sessionToken);
	const offset = 3 + nameLength + tokenLength;
	packet.setInt32(offset, state.selectedSkin);
	packet.setInt32(offset + 4, state.gamesPlayed);
	// Without a badge, a random number that is none
	packet.setUint8(
		offset + 8,
		parseInt(localStorage.getItem('badge')) ||
			Math.floor(Math.random() * (100 - BADGE_COUNT)) + BADGE_COUNT + 1,
	);
	state.socket.send(packet.buffer);
}

function handleConnectionLost() {
	if (state.gameState == GameState.HOME) {
		showAlertPopup(
			state.wasKickedForInactivity
				? 'You have been kicked out for inactivity.'
				: 'Connection to the server failed. Please try again in a few minutes and contact us if the problem persists.',
			'',
			() => {
				window.location.reload();
			},
		);
		return;
	}
	const died =
		state.helicopters[state.localPlayerId] && !state.spectatePosition;
	if (died) {
		// As if the server had said so
		const message = new DataView(new ArrayBuffer(10));
		message.setUint8(0, ServerMessage.PLAYER_DEATH);
		message.setInt32(1, state.localPlayerId);
		message.setUint8(5, DeathCause.DISCONNECTED);
		message.setInt32(6, 0);
		handlePlayerDeath(message);
	}
	showAlertPopup(
		state.wasKickedForInactivity
			? 'You have been kicked out for inactivity.'
			: 'The connection to the server has been lost.',
		'',
		() => {
			hideElement('internet-issue');
			// Leaves "Back to homepage", which the live client hides, too.
			document.body.classList.add('connection-lost');
			MainLoop.stop();
			if (state.gameMode === GameMode.DUEL) {
				window.location.reload();
			} else if (
				!died &&
				['respawn', 'respawn-gm2'].every(
					(id) => !document.getElementById(id).getClientRects().length,
				)
			) {
				backToHomepage(); // Spectators have no end screen with that button.
			}
		},
	);
}

export function handleKickedForInactivity() {
	state.wasKickedForInactivity = true;
	console.log('Received: kicked for inactivity');
	try {
		state.socket.close();
	} catch {}
	if (state.spectatePosition || isGameWon) {
		window.location.reload();
	}
}

export function checkConnection() {
	if (
		state.gameState == GameState.PLAYING &&
		!state.spectatePosition &&
		Date.now() - state.lastServerMessageAt > 1000
	) {
		state.hasConnectionIssue = true;
		showElement('internet-issue');
	} else if (state.hasConnectionIssue) {
		hideElement('internet-issue');
		state.hasConnectionIssue = false;
	}
}

export function sendPing() {
	state.pingSentAt = Date.now();
	state.socket.send(new Uint8Array([ClientMessage.PING]));
}

// A moving average
export function recordPing(ping) {
	state.averagePing = state.averagePing
		? state.averagePing * 0.9 + ping * 0.1
		: ping;
}

export let isAdminSpectator = false;

export function sendAdminCommand(command, text = '') {
	if (state.socket?.readyState == WebSocket.OPEN) {
		const packet = createPacket(ClientMessage.ADMIN, 3 + text.length * 2);
		packet.setUint8(1, command);
		writeString(packet, 2, text);
		state.socket.send(packet.buffer);
		isAdminSpectator = true;
	}
}
