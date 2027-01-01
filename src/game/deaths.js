// Deaths, and the screen after the own one
import {
	formatPlayerName,
	getPlayerColor,
	isTeamMode,
} from '../core/colors.js';
import {
	ClientMessage,
	DeathCause,
	GameMode,
	RoundState,
} from '../core/constants.js';
import { escapeText, hideElement, showElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { moveKeys } from '../input/input.js';
import { show1v1Lobby } from '../modes/duels.js';
import { isAdminSpectator } from '../network/connection.js';
import { createPacket } from '../network/messages.js';
import { addInfoMessage, renderChatHistory } from '../page/chat.js';
import {
	hideFadeScreen,
	showAnnouncement,
	showFadeScreen,
	showFloatingText,
} from '../page/popups.js';
import { showBlast, showExplosion } from './effects.js';
import { formatTimeAlive } from './scores.js';
import { removeTerritory } from './territory.js';

export function handlePlayerDeath(view) {
	const playerId = view.getInt32(1);
	const cause = view.getUint8(5);
	const killerId = view.getInt32(6);
	// Older servers leave out the last two.
	const blastRadius = view.byteLength >= 14 ? view.getFloat32(10) : 50;
	const creditedId = view.byteLength >= 18 ? view.getInt32(14) : 0;
	const helicopter = state.helicopters[playerId];
	const isDuelOver =
		state.gameMode == GameMode.DUEL && cause == DeathCause.DUEL_OVER;
	const isKilledByLocalPlayer =
		(cause == DeathCause.KILLED || cause == DeathCause.EXPLODED) &&
		killerId == state.localPlayerId;
	if (playerId == state.localPlayerId) {
		state.deaths++;
	}
	if (
		isKilledByLocalPlayer ||
		(cause == DeathCause.CRASHED && creditedId == state.localPlayerId) ||
		killerId == state.localCloneId
	) {
		state.kills++;
	}
	if (isTeamMode()) {
		try {
			announceTeamDeath(playerId, cause, killerId, creditedId);
		} catch {}
		if (helicopter && cause != DeathCause.DISCONNECTED) {
			showBlast(helicopter.x, helicopter.y, blastRadius);
		}
	} else {
		removeTerritory(playerId);
		if (playerId != state.localPlayerId && helicopter) {
			announceDeath(playerId, cause, killerId, creditedId);
		}
	}
	if (playerId == state.localPlayerId) {
		endLife(cause, killerId);
	} else if (playerId == state.trackedPlayerId && helicopter) {
		state.spectatePosition = helicopter.position;
	}
	if (state.gameMode == GameMode.DUEL && helicopter) {
		if (!isDuelOver) {
			helicopter.visible = false;
			helicopter.usernameText.visible = false;
			if (helicopter.badge) {
				helicopter.badge.visible = false;
			}
		}
		helicopter.moving = false;
		helicopter.sx = 0;
		helicopter.sy = 0;
	}
	if (helicopter && !isDuelOver) {
		showExplosion(getPlayerColor(playerId), helicopter.x, helicopter.y, {
			count: 10,
			size: state.playerRadius * 0.5,
			distance: 6,
		});
	}
	if (state.gameMode != GameMode.DUEL) {
		delete state.assignedColors[playerId];
		if (isKilledByLocalPlayer && helicopter) {
			showFloatingText(
				helicopter.x,
				helicopter.y,
				state.gameMode == GameMode.DEFUSE ? '+1000' : '+500',
			);
		}
	}
}

function announceKill(action, playerId) {
	showAnnouncement(`${action} ${state.playerNames[playerId]}!`);
	addInfoMessage(
		`<span>${action} </span>${getNameHtml(playerId)}<span> (kills: ${state.kills})</span>`,
	);
}

// In team modes with the color of the team
function getNameHtml(playerId) {
	return isTeamMode()
		? formatPlayerName(playerId)
		: `<span>${escapeText(state.playerNames[playerId])}</span>`;
}

function announceCrash(playerId, creditedId) {
	const isCredited = creditedId == state.localPlayerId;
	if (!state.isInfoLogDisabled) {
		addInfoMessage(
			`${getNameHtml(playerId)}<span> crashed into a wall</span>` +
				(isCredited ? '<span> (you get the kill)</span>' : ''),
		);
	}
	if (isCredited) {
		showAnnouncement(`You killed ${state.playerNames[playerId]}!`);
	}
}

function announceDeath(playerId, cause, killerId, creditedId) {
	const isOwnKill = killerId == state.localPlayerId;
	// The name may be gone: in duels, players can leave before their death arrives.
	const announce = (message) => {
		if (!state.isInfoLogDisabled) {
			addInfoMessage(`${getNameHtml(playerId)}<span> ${message}</span>`);
		}
	};
	switch (cause) {
		case DeathCause.KILLED:
			if (isOwnKill) {
				announceKill('You killed', playerId);
			} else {
				announce('has been killed');
			}
			break;
		case DeathCause.CRASHED:
			announceCrash(playerId, creditedId);
			break;
		case DeathCause.COLLISION:
			announce('died in a collision');
			break;
		case DeathCause.EXPLODED:
			if (isOwnKill) {
				announceKill('You exploded', playerId);
			} else {
				announce('has been exploded');
			}
			break;
	}
}

// Only if somebody of the own team has to do with it
function announceTeamDeath(playerId, cause, killerId, creditedId) {
	const isRelevant =
		state.playerTeams[playerId] == state.localTeam ||
		(state.isTourney && isAdminSpectator);
	switch (cause) {
		case DeathCause.KILLED:
			if (!isRelevant && state.playerTeams[killerId] != state.localTeam) {
				break;
			}
			if (killerId == state.localPlayerId) {
				announceKill('You killed', playerId);
			} else if (!state.isInfoLogDisabled) {
				addInfoMessage(
					`${getNameHtml(playerId)}<span> has been killed by </span>${getNameHtml(killerId)}`,
				);
			}
			break;
		case DeathCause.CRASHED:
			if (isRelevant || creditedId == state.localPlayerId) {
				announceCrash(playerId, creditedId);
			}
			break;
		case DeathCause.COLLISION:
			if (isRelevant && !state.isInfoLogDisabled) {
				addInfoMessage(
					`${getNameHtml(playerId)}<span> died colliding with </span>${getNameHtml(killerId)}`,
				);
			}
			break;
	}
}

function getDeathReason(cause, killerId) {
	const killer =
		state.playerNames[killerId] && escapeText(state.playerNames[killerId]);
	switch (cause) {
		case DeathCause.DISCONNECTED:
			return 'The connection with the server has been lost';
		case DeathCause.KILLED:
			return `You were killed by ${killer || 'an unknown player'}`;
		case DeathCause.CRASHED: {
			const owner = isTeamMode()
				? `Team ${state.teamColorNames[killerId - 1]}`
				: killer || 'somebody';
			return `You crashed into ${owner}'s wall`;
		}
		case DeathCause.COLLISION:
			return `You collided with ${killer || 'an unknown player'}`;
		case DeathCause.EXPLODED:
			return `You were exploded by ${killer || 'an unknown player'}`;
	}
}

export let isDeathAnimationPlaying = false;

// The local player has died.
function endLife(cause, killerId) {
	state.gamesPlayed++;
	try {
		localStorage.setItem('gamesPlayed', state.gamesPlayed);
	} catch (error) {
		console.log(error);
	}
	const helicopter = state.helicopters[state.localPlayerId];
	state.spectatePosition = helicopter?.position ?? {
		x: state.mapWidth / 2,
		y: state.mapHeight / 2,
	};
	state.deathTurn = state.currentTurn;
	state.activeDot = null;
	state.previewLine.visible = false;
	state.previewDot.visible = false;
	if (
		helicopter &&
		(state.gameMode != GameMode.DUEL || cause != DeathCause.DUEL_OVER)
	) {
		helicopter.visible = false;
	}
	const getHtml = (id) => document.getElementById(id).innerHTML;
	const setHtml = (id, html) => {
		document.getElementById(id).innerHTML = html;
	};
	if (state.gameMode == GameMode.DUEL) {
		state.pendingInputs = [];
		state.inputState.moving = false;
		helicopter.moving = false;
		moveKeys.fill(false);
		setHtml('gm-1v1-fight-duration', formatTimeAlive());
		state.duelOpponentId = 0;
	} else if (state.gameMode == GameMode.DEFUSE) {
		setHtml('respawn-kill-reason-gm2', getDeathReason(cause, killerId));
		setHtml('respawn-score-gm2', getHtml('lb-player-points'));
		setHtml('respawn-kills-gm2', state.kills);
		state.kills = 0;
		setHtml('respawn-deaths-gm2', state.deaths);
		setHtml(
			'respawn-rounds-won-gm2',
			`${state.roundsWon}/${state.roundsPlayed}`,
		);
	} else {
		setHtml('respawn-kill-reason', getDeathReason(cause, killerId));
		setHtml('respawn-score', getHtml('lb-player-points'));
		setHtml('respawn-map', `${getHtml('map-control-value')}%`);
		setHtml('respawn-alive', formatTimeAlive());
		setHtml('respawn-level', getHtml('level-value'));
	}
	hideElement('choose-superpower');
	hideElement('xp-block');
	hideElement('upgrade-block');
	hideElement('respawn-panel-earnings');
	hideElement('buy-screen');
	document.getElementById('game-won')?.remove();
	isDeathAnimationPlaying = true;
	setTimeout(() => {
		isDeathAnimationPlaying = false;
		if (isAdminSpectator) {
			return;
		}
		if (state.gameMode == GameMode.DUEL) {
			returnTo1v1Lobby();
		} else if (state.gameMode != GameMode.DEFUSE) {
			showElement('respawn');
		} else if (state.roundState != RoundState.ENDED) {
			showElement('respawn-gm2');
		}
	}, 1500);
}

// With the result of the duel above the lobby
function returnTo1v1Lobby() {
	showFadeScreen(() => {
		hideElement('gm-1v1-button-back');
		document.getElementById('gm-1v1-button-continue').style.display =
			'inline-block';
		document.getElementById('gm-1v1-main').style.gridTemplateRows = '100% 50%';
		show1v1Lobby();
		showElement('gm-1v1-result');
		hideElement('gm-1v1-noresult');
		renderChatHistory();
		const chatHistoryElement = document.getElementById('chat-history-full');
		chatHistoryElement.scrollTop = chatHistoryElement.scrollHeight;
		hideFadeScreen();
	});
}

export function handleRespawnLevel(view) {
	const level = view.getInt32(1);
	document.getElementById('respawn-button').innerHTML =
		level > 0 ? `Respawn<div>at level ${level}</div>` : 'Respawn';
}

export function requestRespawn() {
	const packet = createPacket(ClientMessage.RESPAWN, 5);
	packet.setInt32(1, state.selectedSkin);
	state.socket.send(packet.buffer);
}

export function respawn() {
	requestRespawn();
	state.kills = 0;
	document.getElementById('respawn-spinner').style.display = 'inline-block';
	hideElement('respawn-button');
	showElement('xp-bar');
}
