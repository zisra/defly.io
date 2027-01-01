// What to do with each message of the server
import { GameMode, GameState, ServerMessage } from '../core/constants.js';
import { hideElement, showElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { handleBullet, handleBulletRemoved } from '../game/bullets.js';
import {
	handlePlayerDeath,
	handleRespawnLevel,
	requestRespawn,
} from '../game/deaths.js';
import {
	handleEmp,
	handleFlashbang,
	handleGrenade,
	handleTeleport,
} from '../game/effects.js';
import {
	handleAimMarker,
	handleClone,
	handlePlayerInfo,
	handlePlayerUpdates,
} from '../game/helicopters.js';
import { handleLevel } from '../game/levels.js';
import { handleMinimap, handlePlayerMinimap } from '../game/minimap.js';
import {
	handleDeathStats,
	handleDominantPlayer,
	handleGameWon,
	handleLeaderboard,
	handleTeamPercentages,
} from '../game/scores.js';
import {
	handleForcedSkins,
	handleKothBounds,
	handleMapVote,
	handleSpawn,
} from '../game/spawn.js';
import { handleTrackedPlayer } from '../game/spectating.js';
import { handleSuperpowerCharge } from '../game/superpowers.js';
import {
	handleActiveDot,
	handleDotAdded,
	handleDotBatch,
	handleDotDestroyed,
	handleDotHit,
	handleDotRepaired,
	handleLineAdded,
	handleLineBatch,
	handleTerritoryRemoved,
	handleZoneAdded,
	handleZoneBatch,
	handleZoneRemoved,
	unloadArea,
} from '../game/territory.js';
import {
	handleBombProgress,
	handleBombSpot,
	handleMoney,
	handleRoundState,
} from '../modes/defuse.js';
import {
	handleChallengeAnswer,
	handleChallenges,
	handleLobbyPlayerLeft,
	handleLobbyPlayers,
} from '../modes/duels.js';
import {
	handleTeamColors,
	handleTeamList,
	handleTeamNames,
	requestedTeam,
	selectTeam,
} from '../modes/teams.js';
import { handleChatMessage, handleInfoMessage } from '../page/chat.js';
import { handleBuildError } from '../page/popups.js';
import {
	handleKickedForInactivity,
	recordPing,
	startSession,
} from './connection.js';

// A message to the server: its type in the first byte, then the data
export function createPacket(type, length = 1) {
	const packet = new DataView(new ArrayBuffer(length));
	packet.setUint8(0, type);
	return packet;
}

// Strings are the number of characters in one byte, then two bytes for every character.
export function readString(view, offset) {
	const length = view.getUint8(offset);
	let text = '';
	for (let i = 0; i < length; i++) {
		text += String.fromCharCode(view.getUint16(offset + 1 + i * 2));
	}
	return text;
}

export function writeString(view, offset, text) {
	view.setUint8(offset, text.length);
	for (let i = 0; i < text.length; i++) {
		view.setUint16(offset + 1 + i * 2, text.charCodeAt(i));
	}
}

export function handleMessage(event) {
	const view = new DataView(event.data);
	const opcode = view.getUint8(0);
	switch (opcode) {
		case ServerMessage.MAP_UNAVAILABLE:
			handleMapUnavailable();
			break;
		case ServerMessage.SPAWN:
			handleSpawn(view);
			break;
		case ServerMessage.INPUT_ACK:
			recordPing(Date.now() - state.pingSendTimes.shift());
			break;
		case ServerMessage.PLAYER_UPDATES:
			handlePlayerUpdates(view);
			break;
		case ServerMessage.BUILD_ERROR:
			handleBuildError(view);
			break;
		case ServerMessage.DOT:
			handleDotAdded(view);
			break;
		case ServerMessage.DOT_BATCH:
			handleDotBatch(view);
			break;
		case ServerMessage.LINE:
			handleLineAdded(view);
			break;
		case ServerMessage.LINE_BATCH:
			handleLineBatch(view);
			break;
		case ServerMessage.ZONE:
			handleZoneAdded(view, true);
			break;
		case ServerMessage.ZONE_SILENT:
			handleZoneAdded(view, false);
			break;
		case ServerMessage.ZONE_BATCH:
			handleZoneBatch(view);
			break;
		case ServerMessage.DOT_DESTROYED:
			handleDotDestroyed(view);
			break;
		case ServerMessage.PLAYER_DEATH:
			handlePlayerDeath(view);
			break;
		case ServerMessage.TERRITORY_REMOVED:
			handleTerritoryRemoved(view);
			break;
		case ServerMessage.LEADERBOARD:
			handleLeaderboard(view);
			break;
		case ServerMessage.ACTIVE_DOT:
			handleActiveDot(view);
			break;
		case ServerMessage.BULLET:
			handleBullet(view);
			break;
		case ServerMessage.BULLET_REMOVED:
			handleBulletRemoved(view);
			break;
		case ServerMessage.ZONE_REMOVED:
			handleZoneRemoved(view);
			break;
		case ServerMessage.ZONE_REMOVED_SILENT:
			handleZoneRemoved(view, true);
			break;
		case ServerMessage.UNLOAD_LEFT:
			unloadArea(view, true, false);
			break;
		case ServerMessage.UNLOAD_RIGHT:
			unloadArea(view, true, true);
			break;
		case ServerMessage.UNLOAD_TOP:
			unloadArea(view, false, false);
			break;
		case ServerMessage.UNLOAD_BOTTOM:
			unloadArea(view, false, true);
			break;
		case ServerMessage.LEVEL:
			handleLevel(view);
			break;
		case ServerMessage.DOT_HIT:
			handleDotHit(view);
			break;
		case ServerMessage.DOT_REPAIRED:
			handleDotRepaired(view);
			break;
		case ServerMessage.SUPERPOWER_OFFER:
			showElement('choose-superpower');
			break;
		case ServerMessage.SUPERPOWER_CHARGE:
			handleSuperpowerCharge(view);
			break;
		case ServerMessage.CLONE:
			handleClone(view);
			break;
		case ServerMessage.FLASHBANG:
			handleFlashbang(view);
			break;
		case ServerMessage.EMP:
			handleEmp(view);
			break;
		case ServerMessage.GRENADE:
			handleGrenade(view);
			break;
		case ServerMessage.TELEPORT:
			handleTeleport(view);
			break;
		case ServerMessage.TRACKED_PLAYER:
			handleTrackedPlayer(view);
			break;
		case ServerMessage.PLAYER_INFO:
			handlePlayerInfo(view);
			break;
		case ServerMessage.PLAYER_MINIMAP:
			handlePlayerMinimap(view);
			break;
		case ServerMessage.DEATH_STATS:
			handleDeathStats(view);
			break;
		case ServerMessage.TEAM_LIST:
			handleTeamList(view);
			break;
		case ServerMessage.MINIMAP:
			handleMinimap(view);
			break;
		case ServerMessage.MINIMAP_WITH_OWNERS:
			handleMinimap(view, true);
			break;
		case ServerMessage.TEAM_PERCENTAGES:
			handleTeamPercentages(view);
			break;
		case ServerMessage.INFO:
			handleInfoMessage(view);
			break;
		case ServerMessage.GAME_WON:
			handleGameWon(view);
			break;
		case ServerMessage.DOMINANT_PLAYER:
			handleDominantPlayer(view);
			break;
		case ServerMessage.CHAT:
			handleChatMessage(view);
			break;
		case ServerMessage.BOMB_SPOT:
			handleBombSpot(view);
			break;
		case ServerMessage.ROUND_STATE:
			handleRoundState(view);
			break;
		case ServerMessage.BOMB_PROGRESS:
			handleBombProgress(view);
			break;
		case ServerMessage.MONEY:
			handleMoney(view);
			break;
		case ServerMessage.RESPAWN_LEVEL:
			handleRespawnLevel(view);
			break;
		case ServerMessage.MAP_VOTE:
			handleMapVote(view);
			break;
		case ServerMessage.SPAWN_LOST:
			showElement('spawn-lose');
			hideElement('respawn-button');
			break;
		case ServerMessage.KOTH_BOUNDS:
			handleKothBounds(view);
			break;
		case ServerMessage.TEAM_COLORS:
			handleTeamColors(view);
			break;
		case ServerMessage.AIM_MARKER:
			handleAimMarker(view);
			break;
		case ServerMessage.TEAM_NAMES:
			handleTeamNames(view);
			break;
		case ServerMessage.LOBBY_PLAYERS:
			handleLobbyPlayers(view);
			break;
		case ServerMessage.LOBBY_PLAYER_LEFT:
			handleLobbyPlayerLeft(view);
			break;
		case ServerMessage.CHALLENGES:
			handleChallenges(view);
			break;
		case ServerMessage.CHALLENGE_ANSWER:
			handleChallengeAnswer(view);
			break;
		case ServerMessage.FORCED_SKINS:
			handleForcedSkins(view);
			break;
		case ServerMessage.KICKED_FOR_INACTIVITY:
			handleKickedForInactivity();
			break;
		case ServerMessage.PONG:
			recordPing(Date.now() - state.pingSentAt);
			break;
		default:
			console.log('unhandled message code', opcode);
	}
}

function handleMapUnavailable() {
	console.error('received map unavailable');
	state.spawnFailures++;
	const isRespawning =
		state.gameState == GameState.PLAYING &&
		(state.gameMode == GameMode.FFA || state.gameMode == GameMode.TEAM);
	if (isRespawning) {
		setTimeout(requestRespawn, 250);
	} else if (state.gameMode == GameMode.TEAM && requestedTeam != -1) {
		setTimeout(() => {
			selectTeam(requestedTeam);
		}, 250);
	} else {
		state.isLeavingServer = true;
		state.socket.close();
		state.startSessionTimeout = setTimeout(startSession, 250);
	}
	if (state.spawnFailures >= 20) {
		showElement('spawn-warning');
	}
}
