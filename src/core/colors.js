// Colors of players and teams
import { GameMode, playerColors } from './constants.js';
import { escapeText, randomItem, shadeColor, toCssColor } from './helpers.js';
import { state } from './state.js';

export function getPlayerColor(ownerId) {
	if (state.assignedColors[ownerId]) {
		return state.assignedColors[ownerId];
	}
	if (state.playerTeams[ownerId]) {
		state.assignedColors[ownerId] =
			state.teamColors[state.playerTeams[ownerId] - 1];
		return state.assignedColors[ownerId];
	}
	if (ownerId == state.localPlayerId && state.selectedColor >= 0) {
		state.assignedColors[ownerId] = playerColors[state.selectedColor];
		return state.assignedColors[ownerId];
	}
	let color;
	do {
		color = randomItem(playerColors);
	} while (
		ownerId != state.localPlayerId &&
		state.assignedColors[state.localPlayerId] == color
	);
	state.assignedColors[ownerId] = color;
	return color;
}

export function getTeamColor(team) {
	return state.teamColors[team - 1];
}

export function isTeamMode() {
	return state.gameMode == GameMode.TEAM || state.gameMode == GameMode.DEFUSE;
}

// In team modes, everything belongs to a team, otherwise to a player.
export function getOwnerColor(owner) {
	return isTeamMode() ? getTeamColor(owner) : getPlayerColor(owner);
}

// With color blind mode on, enemies have their own textures.
export function isMarkedAsEnemy(owner) {
	if (!state.isColorBlindMode) {
		return false;
	}
	return isTeamMode()
		? owner != state.localTeam
		: state.gameMode == GameMode.FFA && owner != state.localPlayerId;
}

// The color of texts about the local player
export function getHighlightColor() {
	return state.isDarkTheme
		? 0xffffff
		: shadeColor(getPlayerColor(state.localPlayerId), -0.7);
}

export function formatPlayerName(playerId) {
	const color = toCssColor(getPlayerColor(playerId));
	const name = escapeText(state.playerNames[playerId]);
	const team = state.isColorBlindMode
		? ` (${state.teamColorNames[state.playerTeams[playerId] - 1]})`
		: '';
	return `<span style="font-weight:700;color:${color}">${name}${team}</span>`;
}
