// Choosing a team, and the list of players for organizers
import {
	AdminCommand,
	ClientMessage,
	GameMode,
	GameState,
	MINUTE,
	WALL_COLOR,
	colorNames,
	defaultTeamColors,
	defuseColorNames,
	defuseColors,
} from '../core/constants.js';
import {
	darkenYellow,
	escapeText,
	formatPercent,
	hideElement,
	pickRandom,
	showElement,
	toCssColor,
} from '../core/helpers.js';
import { state } from '../core/state.js';
import { isAdminSpectator, sendAdminCommand } from '../network/connection.js';
import { createPacket, readString } from '../network/messages.js';

export let teamListTimeout;
let hasWallTeam = false;
export let requestedTeam = -1;

function requestTeamList() {
	state.socket.send(createPacket(ClientMessage.REQUEST_TEAM_LIST).buffer);
}

// Before a game to choose a team, for the organizer of a tournament also during it
export function handleTeamList(view) {
	const isAdminList = isAdminSpectator && state.gameState == GameState.PLAYING;
	if (state.gameMode == GameMode.DEFUSE) {
		state.teamColors = defuseColors;
		state.teamColorNames = defuseColorNames;
	}
	const maxPlayers = view.getUint8(1);
	const teams = readTeams(view);
	const html = createTeamTable(teams, maxPlayers, isAdminList);
	if (isAdminList) {
		const table = document.createElement('table');
		table.id = 'admin-player-list';
		table.innerHTML = html;
		document.body.appendChild(table);
	} else {
		document.getElementById('team-choice-table').innerHTML = html;
		hideElement('team-choice-loading');
		showElement('choose-team-popup');
		clearTimeout(teamListTimeout);
		teamListTimeout = setTimeout(
			requestTeamList,
			state.isEpicTourney ? 1000 : 10000,
		);
	}
	if (state.isTourneyOrganizer && !state.followLeaderInterval) {
		state.followLeaderInterval = setInterval(() => {
			sendAdminCommand(AdminCommand.FOLLOW_LEADER);
		}, MINUTE);
		playerListInterval = setInterval(() => {
			sendAdminCommand(AdminCommand.LIST_PLAYERS);
			setTimeout(() => {
				document.body.removeChild(document.getElementById('admin-player-list'));
			}, 10000);
		}, MINUTE);
	}
}

function readTeams(view) {
	state.teamCount = view.getUint8(2);
	let offset = 3;
	const teams = [];
	for (let i = 0; i < state.teamCount; i++) {
		const id = view.getInt32(offset);
		if (state.gameMode != GameMode.DEFUSE && !hasWallTeam && i == 0 && id > 1) {
			state.teamColors.unshift(WALL_COLOR);
			state.teamColorNames.unshift('Walls');
			hasWallTeam = true;
		}
		const mapPercent = Math.max(0, view.getFloat32(offset + 4));
		const isAvailable = view.getUint8(offset + 8) == 1;
		const memberCount = view.getUint8(offset + 9);
		offset += 10;
		const members = [];
		for (let j = 0; j < memberCount; j++) {
			members.push(view.getInt32(offset));
			offset += 4;
		}
		teams.push({ id, mapPercent, isAvailable, members });
	}
	return teams.sort((a, b) => a.id - b.id);
}

function createTeamTable(teams, maxPlayers, isAdminList) {
	const createRow = (attribute, createCell) =>
		`<tr ${attribute}>${teams.map(createCell).join('')}</tr>`;
	const getCssColor = (team) =>
		toCssColor(darkenYellow(state.teamColors[team.id - 1]));

	let html = createRow('class="team-name"', (team) => {
		const style = isAdminList
			? ` style="background-color: ${getCssColor(team)};"`
			: '';
		return `<td${style}>${state.teamColorNames[team.id - 1]}</td>`;
	});
	if (state.gameMode == GameMode.TEAM) {
		html += createRow(
			'class="map-percent"',
			(team) => `<td>${formatPercent(team.mapPercent || 0)}%</td>`,
		);
	}
	if (!isAdminList) {
		html += createRow(
			'class="player-count"',
			(team) => `<td>${team.members.length}/${maxPlayers} players</td>`,
		);
	}
	html += createRow('class="player-names"', (team) => {
		const members =
			state.isTourneyOrganizer && isAdminList && team.members.length > 6
				? pickRandom(team.members, 7)
				: team.members;
		const names = members
			.slice(0, 6)
			.map((playerId) => escapeText(state.playerNames[playerId] || 'Unknown'));
		if (members.length > 6) {
			names.push('...');
		}
		return `<td>${names.join('<br />')}</td>`;
	});
	html += '<tr></tr>';
	if (!isAdminList) {
		html += createRow('id="team-choice-buttons"', (team) =>
			team.isAvailable
				? `<td><button class="button" style="background-color: ${getCssColor(team)}" onclick="defly.selectTeam(${team.id});">Select</button></td>`
				: `<td><button class="button disabled" style="background-color: ${getCssColor(team)}">Unavailable</button></td>`,
		);
	}
	return html;
}

export function selectTeam(team) {
	clearTimeout(teamListTimeout);
	requestedTeam = team;
	const packet = createPacket(ClientMessage.SELECT_TEAM, 5);
	packet.setInt32(1, team);
	state.socket.send(packet.buffer);
	if (document.getElementById('team-choice-buttons')) {
		hideElement('team-choice-buttons');
	}
	showElement('team-choice-loading');
}

// "3-1-4": the numbers of the colors, from 1
export function handleTeamColors(view) {
	if (hasWallTeam) {
		return;
	}
	const colorIds = readString(view, 1).replace(/ +/g, '').split('-');
	colorIds.forEach((id, i) => {
		const color = parseInt(id) - 1;
		if (color >= 0 && color < defaultTeamColors.length) {
			state.teamColors[i] = defaultTeamColors[color];
			if (!state.hasCustomTeamNames) {
				state.teamColorNames[i] = colorNames[color];
			}
		}
	});
}

export function handleTeamNames(view) {
	if (hasWallTeam) {
		return;
	}
	readString(view, 1)
		.split(';')
		.forEach((name, i) => {
			state.teamColorNames[i] = name;
		});
	state.hasCustomTeamNames = true;
}

export let playerListInterval;
