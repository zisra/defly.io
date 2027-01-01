// The settings dialog, and what the browser remembers
import {
	GameMode,
	GameState,
	defaultKeyboardCommands,
} from '../core/constants.js';
import { pixelRatio } from '../core/device.js';
import { setChecked } from '../core/helpers.js';
import { state } from '../core/state.js';
import { resizeView } from '../game/drawing.js';
import { getDotTextureName } from '../game/territory.js';
import {
	saveBindings,
	showBindings,
	trackPadCommands,
} from '../input/key-bindings.js';
import { highlightGameMode } from './home-page.js';

export function setQuality(value) {
	state.quality = value;
	for (const [name, level] of [
		['high', 1],
		['medium', 0.8],
		['low', 0.6],
	]) {
		document
			.getElementById(`button-quality-${name}`)
			.classList.toggle('unselected', value != level);
	}
	try {
		localStorage.setItem('quality', value);
	} catch {}
	if (state.renderer) {
		state.renderer.resolution = state.quality * pixelRatio;
		if (state.renderer.rootRenderTarget) {
			state.renderer.rootRenderTarget.resolution = state.quality * pixelRatio;
		}
		resizeView();
	}
}

export function changeControls() {
	const isChecked = (id) => document.getElementById(id).checked;
	const getNumber = (id) => parseInt(document.getElementById(id).value);
	state.isColorBlindMode = isChecked('controls-colorblind');
	state.moveWithMouseEnabled = isChecked('controls-mwm');
	state.isMovingWithMouse = state.moveWithMouseEnabled;
	const min = getNumber('controls-nfs-min');
	const max = getNumber('controls-nfs-max');
	if (
		!isNaN(min) &&
		!isNaN(max) &&
		(min !== state.frameShiftMin || max !== state.frameShiftMax)
	) {
		state.showFrameShift = true;
		state.frameShiftMin = min;
		state.frameShiftMax = max;
	}
	saveSettings({
		networkFrameShiftMin: state.frameShiftMin,
		networkFrameShiftMax: state.frameShiftMax,
		moveWithMouse: state.moveWithMouseEnabled ? 1 : 0,
		colorBlindMode: state.isColorBlindMode ? 1 : 0,
	});
	if (state.gameState == GameState.PLAYING) {
		for (const dot of Object.values(state.dots)) {
			dot.texture = state.textures[getDotTextureName(dot.owner)];
		}
	}
}

export function changeTheme() {
	state.isDarkTheme = document.getElementById('theme-radio2').checked;
	state.renderer.backgroundColor = getBackgroundColor();
	saveSettings({ darkTheme: state.isDarkTheme ? 1 : 0 });
	resizeView();
	if (state.gameState == GameState.PLAYING) {
		for (const { usernameText } of Object.values(state.helicopters)) {
			// As in the live client, without drawing the text again
			usernameText._style.fill = state.isDarkTheme ? 0xffffff : 0x000000;
		}
	}
	applyTheme();
}

export function getBackgroundColor() {
	return state.isDarkTheme ? 0x000000 : 0xf2f7ff;
}

export function applyTheme() {
	for (const id of [
		'respawn',
		'respawn-gm2',
		'chat-input',
		'chat-history',
		'chat-history-full',
		'fps',
		'choose-superpower',
		'upgrade-block',
		'countdown',
	]) {
		document.getElementById(id).style.color = state.isDarkTheme ? 'white' : '';
	}
	for (const [selector, color] of [
		['#respawn, #respawn-gm2', 'rgba(255, 255, 255, 0.2)'],
		['.bars-bg', 'rgba(84, 84, 84, 0.7)'],
		['.score-bar, .xp-bar', 'rgba(255, 255, 255, 0.5)'],
	]) {
		for (const element of document.querySelectorAll(selector)) {
			element.style.backgroundColor = state.isDarkTheme ? color : '';
		}
	}
	document.body.classList.toggle('dark-theme', state.isDarkTheme);
}

export function changeChatSettings() {
	state.isChatDisabled = document.getElementById(
		'settings-disablechat',
	).checked;
	state.isInfoLogDisabled = document.getElementById(
		'settings-disableinfolog',
	).checked;
	for (const input of document.getElementsByName('settings-chat-size')) {
		if (input.checked) {
			state.chatSize = input.value;
		}
	}
	document.getElementById('chat-history').className = `size${state.chatSize}`;
	saveSettings({
		chatDisabled: state.isChatDisabled ? 1 : 0,
		infologDisabled: state.isInfoLogDisabled ? 1 : 0,
		chatSize: state.chatSize,
	});
}

export function resetSettings() {
	setQuality(1);

	setChecked('controls-colorblind', false);
	setChecked('controls-mwm', false);
	document.getElementById('controls-nfs-min').value = 0;
	document.getElementById('controls-nfs-max').value = 2;
	changeControls();

	setChecked('theme-radio1', true);
	setChecked('theme-radio2', false);
	changeTheme();

	setChecked('settings-disablechat', false);
	setChecked('settings-disableinfolog', false);
	setChecked('settings-chat-size2', true);
	changeChatSettings();

	state.customKeyboardCommands = JSON.parse(
		JSON.stringify(defaultKeyboardCommands),
	);
	saveBindings();
	showBindings();
}

function saveSettings(settings) {
	try {
		for (const [key, value] of Object.entries(settings)) {
			localStorage.setItem(key, value);
		}
	} catch (error) {
		console.log(error);
	}
}

export function restoreSettings() {
	// Calls back with a setting that was saved, if there is one.
	const restore = (key, apply) => {
		const value = localStorage.getItem(key);
		if (value) {
			apply(value);
		}
	};
	const restoreNumber = (key, apply) => {
		const value = parseInt(localStorage.getItem(key));
		if (!isNaN(value)) {
			apply(value);
		}
	};
	if (localStorage.getItem('keyBindings')) {
		state.customKeyboardCommands = JSON.parse(
			localStorage.getItem('keyBindings'),
		);
	} else if (localStorage.getItem('trackPadFriendlyMode')) {
		if (localStorage.getItem('trackPadFriendlyMode') == '1') {
			Object.assign(state.customKeyboardCommands, trackPadCommands);
		}
		localStorage.removeItem('trackPadFriendlyMode');
		saveBindings();
	}
	restore('moveWithMouse', (value) => {
		state.moveWithMouseEnabled = value == '1';
		state.isMovingWithMouse = state.moveWithMouseEnabled;
		setChecked('controls-mwm', state.moveWithMouseEnabled);
	});
	restore('colorBlindMode', (value) => {
		state.isColorBlindMode = value == '1';
		setChecked('controls-colorblind', state.isColorBlindMode);
	});
	restoreNumber('networkFrameShiftMin', (value) => {
		state.frameShiftMin = value;
		document.getElementById('controls-nfs-min').value = value;
	});
	restoreNumber('networkFrameShiftMax', (value) => {
		state.frameShiftMax = value;
		document.getElementById('controls-nfs-max').value = value;
	});
	restore('darkTheme', (value) => {
		state.isDarkTheme = value == '1';
		setChecked('theme-radio1', !state.isDarkTheme);
		setChecked('theme-radio2', state.isDarkTheme);
		applyTheme();
	});
	restore('chatDisabled', (value) => {
		state.isChatDisabled = value == '1';
		setChecked('settings-disablechat', state.isChatDisabled);
	});
	restore('infologDisabled', (value) => {
		state.isInfoLogDisabled = value == '1';
		setChecked('settings-disableinfolog', state.isInfoLogDisabled);
	});
	restore('chatSize', (value) => {
		state.chatSize = parseInt(value);
		for (const input of document.getElementsByName('settings-chat-size')) {
			input.checked = input.value == state.chatSize;
		}
		document.getElementById('chat-history').className = `size${state.chatSize}`;
	});
	restoreGameMode();
	showBindings();
}

function restoreGameMode() {
	if (localStorage.getItem('gameMode')) {
		state.gameMode = parseInt(localStorage.getItem('gameMode'));
		if (state.gameMode == 3) {
			state.gameMode = GameMode.FFA; // Experimental FFA no longer exists
		}
		highlightGameMode();
	} else if (localStorage.getItem('initialGameMode')) {
		state.initialGameMode = parseInt(localStorage.getItem('initialGameMode'));
	} else {
		localStorage.setItem('initialGameMode', state.initialGameMode);
		localStorage.setItem('gameMode', state.initialGameMode);
		state.gameMode = state.initialGameMode;
		highlightGameMode();
	}
}
