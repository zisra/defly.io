// The chat
import { isTeamMode } from '../core/colors.js';
import { ChatSender, ClientMessage, GameMode } from '../core/constants.js';
import { escapeText, sanitizeText } from '../core/helpers.js';
import { state } from '../core/state.js';
import { moveKeys, updateMoveDirection } from '../input/input.js';
import { showDuelResult } from '../modes/duels.js';
import { isAdminSpectator } from '../network/connection.js';
import { createPacket, readString, writeString } from '../network/messages.js';
import {
	createMessageHtml,
	renderRecentMessages,
	showAlert,
} from './popups.js';

const recentChatMessages = [];
const chatHistory = [];

function renderRecentChat() {
	renderRecentMessages('chat-history', recentChatMessages, 20000);
}

export function renderChatHistory(keepScrolledDown) {
	const container = document.getElementById('chat-history-full');
	const isAtBottom =
		container.scrollHeight - container.scrollTop - container.offsetHeight <= 1;
	container.innerHTML = chatHistory.map(createMessageHtml).join('');
	if (keepScrolledDown && isAtBottom) {
		container.scrollTop = container.scrollHeight;
	}
}

export function addChatMessage(html, className) {
	recentChatMessages.push({ time: Date.now(), html, className });
	if (recentChatMessages.length > 10) {
		recentChatMessages.shift();
	}
	renderRecentChat();
	setTimeout(renderRecentChat, 20000);
	chatHistory.push({ html, className });
	if (chatHistory.length > 100) {
		chatHistory.shift();
	}
	if (document.getElementById('chat-block').classList.contains('typing')) {
		renderChatHistory(true);
	}
}

export function addInfoMessage(text) {
	addChatMessage(text, state.isDarkTheme ? 'info-dark' : 'info');
}

export function handleChatMessage(view) {
	const senderId = view.getInt32(1);
	let text = readString(view, 5);
	if (senderId == ChatSender.ALERT) {
		showAlert(text, 5000);
		return;
	}
	if (senderId == ChatSender.SYSTEM) {
		addChatMessage(text, 'system');
		return;
	}
	if (senderId == ChatSender.INFO) {
		if (state.gameMode == GameMode.DUEL && text.startsWith('1v1RESULT/')) {
			showDuelResult(text);
			return;
		}
		text = sanitizeText(text);
		if (!state.isInfoLogDisabled) {
			addInfoMessage(text);
			return;
		}
	} else {
		text = escapeText(
			senderId == state.localPlayerId ? text : sanitizeText(text),
		);
	}
	if (text.length > 0 && !state.isChatDisabled) {
		const name = escapeText(state.playerNames[senderId]);
		addChatMessage(`<span class="name">${name}: </span><span>${text}</span>`);
	}
}

export function handleInfoMessage(view) {
	if (state.isInfoLogDisabled) {
		return;
	}
	let text = escapeText(sanitizeText(readString(view, 1)));
	if (isAdminSpectator) {
		const joinMessage = text.match(/^(.* joined the game in team )#([1-9])$/);
		if (joinMessage) {
			text =
				joinMessage[1] + state.teamColorNames[parseInt(joinMessage[2]) - 1];
		}
	}
	addInfoMessage(text);
}

export function sendChatMessage(text) {
	text = text.substring(0, 255);
	const packet = createPacket(ClientMessage.CHAT, 2 + text.length * 2);
	writeString(packet, 1, text);
	state.socket.send(packet.buffer);
}

export function showChatInput() {
	if (
		state.isChatDisabled ||
		(!isTeamMode() && state.gameMode != GameMode.DUEL && !isAdminSpectator)
	) {
		return;
	}
	renderChatHistory();
	document.getElementById('chat-block').classList.add('typing');
	const chatHistoryElement = document.getElementById('chat-history-full');
	chatHistoryElement.scrollTop = chatHistoryElement.scrollHeight;
	document.getElementById('chat-input').focus();
	moveKeys.fill(false);
	updateMoveDirection();
}

export function toggleChatInput() {
	const chatBlock = document.getElementById('chat-block');
	if (chatBlock.classList.contains('typing')) {
		document.getElementById('chat-input').blur();
		chatBlock.classList.remove('typing');
	} else {
		showChatInput();
	}
}
