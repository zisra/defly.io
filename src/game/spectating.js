// Watching other players
import {
	AdminCommand,
	ClientMessage,
	GameMode,
	RoundState,
} from '../core/constants.js';
import { isMobile } from '../core/device.js';
import { hideElement, showElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { leaveLobby } from '../modes/duels.js';
import { isAdminSpectator, sendAdminCommand } from '../network/connection.js';
import { createPacket } from '../network/messages.js';
import { showAlert } from '../page/popups.js';

export function isSpectating() {
	return (
		!state.helicopters[state.localPlayerId] ||
		!!state.spectatePosition ||
		!!state.trackedPlayerId
	);
}

export function handleTrackedPlayer(view) {
	state.trackedPlayerId = view.getInt32(1);
	if (state.gameMode == GameMode.DEFUSE && !state.spectatePosition) {
		spectateRound();
	} else if (state.gameMode == GameMode.DUEL && state.trackedPlayerId != 0) {
		if (state.helicopters[state.localPlayerId]) {
			state.helicopters[state.localPlayerId].visible = false;
		}
		leaveLobby();
		showElement('spectate-1v1-ui');
	}
	if (
		state.isTourneyOrganizer &&
		state.followLeaderInterval &&
		isAdminSpectator &&
		state.trackedPlayerId == 0
	) {
		setTimeout(() => {
			sendAdminCommand(AdminCommand.NEXT_PLAYER);
		}, 3000);
	}
}

// Without a player: the next or previous one
export function spectatePlayer(playerId = 0, isPrevious = false) {
	const packet = createPacket(ClientMessage.SPECTATE, playerId ? 6 : 2);
	packet.setUint8(1, isPrevious ? 1 : 0);
	if (playerId) {
		packet.setInt32(2, playerId);
	}
	state.socket.send(packet.buffer);
}

function spectateInDefuse() {
	hideElement('respawn-gm2');
	showAlert(
		`${isMobile ? 'Tap' : 'Click'} anywhere to spectate next player`,
		10000,
	);
}

export function spectate() {
	if (state.gameMode == GameMode.DEFUSE) {
		spectateInDefuse();
	} else {
		hideElement('respawn');
	}
}

// For players who join a defuse game in the middle of a round
function spectateRound() {
	state.spectatePosition = state.helicopters[state.localPlayerId].position;
	state.deathTurn = -1000;
	state.helicopters[state.localPlayerId].visible = false;
	state.roundsPlayed = -1;
	hideElement('buy-screen');
	showAlert('You are spectating until end of round', 10000);
	state.spectateHintTimeout = setTimeout(() => {
		if (state.roundState == RoundState.PLAYING) {
			showAlert(
				`${isMobile ? 'Tap' : 'Click'} anywhere to spectate next teammate`,
				10000,
			);
		}
		state.spectateHintTimeout = null;
	}, 10000);
}
