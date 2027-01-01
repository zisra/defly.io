// Keys and mouse buttons that can be changed
import { ESCAPE_KEY_CODE, GameState } from '../core/constants.js';
import { state } from '../core/state.js';
import { showAlertPopup } from '../page/popups.js';

const keyboardCommands = {
	MUP: 'Move up',
	MDOWN: 'Move down',
	MLEFT: 'Move left',
	MRIGHT: 'Move right',
	SHOOT: 'Shoot',
	BUILD: 'Build',
	SUPERPOWER: 'Superpower',
	TLEFT: 'Turn left',
	TRIGHT: 'Turn right',
	TEAMMATES: 'Show teammates',
	MOVEWMOUSE: 'Move with mouse',
};

// For those who chose these keys with an older version of the game
export const trackPadCommands = {
	MUP: [{ code: 'KeyW', keyCode: 87 }],
	MDOWN: [{ code: 'KeyS', keyCode: 83 }],
	MLEFT: [{ code: 'KeyA', keyCode: 65 }],
	MRIGHT: [{ code: 'KeyD', keyCode: 68 }],
	SHOOT: [{ button: 0 }, { code: 'ArrowUp', keyCode: 38 }],
	TLEFT: [{ code: 'ArrowLeft', keyCode: 37 }],
	TRIGHT: [{ code: 'ArrowRight', keyCode: 39 }],
};

const keyNames = {
	3: 'Break',
	8: 'Backspace',
	9: 'Tab',
	12: 'Clear',
	13: 'Enter',
	16: 'Shift',
	17: 'Ctrl',
	18: 'Alt',
	19: 'Pause',
	20: 'Caps Lock',
	21: 'Hangul',
	22: 'Hanja',
	27: 'Escape',
	28: 'Conversion',
	29: 'Non-conversion',
	32: 'Space',
	33: 'PgUp',
	34: 'PgDown',
	35: 'End',
	36: 'Home',
	37: 'ArrowLeft',
	38: 'ArrowUp',
	39: 'ArrowRight',
	40: 'ArrowDown',
	41: 'Select',
	42: 'Print',
	43: 'Execute',
	44: 'PrtnScreen',
	45: 'Insert',
	46: 'Delete',
	47: 'Help',
	48: 'Digit0',
	49: 'Digit1',
	50: 'Digit2',
	51: 'Digit3',
	52: 'Digit4',
	53: 'Digit5',
	54: 'Digit6',
	55: 'Digit7',
	56: 'Digit8',
	57: 'Digit9',
	58: ':',
	59: '=',
	60: '<',
	61: '=',
	63: '\u00df',
	64: '@',
	65: 'a',
	66: 'b',
	67: 'c',
	68: 'd',
	69: 'e',
	70: 'f',
	71: 'g',
	72: 'h',
	73: 'i',
	74: 'j',
	75: 'k',
	76: 'l',
	77: 'm',
	78: 'n',
	79: 'o',
	80: 'p',
	81: 'q',
	82: 'r',
	83: 's',
	84: 't',
	85: 'u',
	86: 'v',
	87: 'w',
	88: 'x',
	89: 'y',
	90: 'z',
	91: 'MetaLeft',
	92: 'MetaRight',
	93: 'ContextMenu',
	95: 'Sleep',
	96: 'Numpad0',
	97: 'Numpad1',
	98: 'Numpad2',
	99: 'Numpad3',
	100: 'Numpad4',
	101: 'Numpad5',
	102: 'Numpad6',
	103: 'Numpad7',
	104: 'Numpad8',
	105: 'Numpad9',
	106: 'NumpadMultiply',
	107: 'NumpadAdd',
	108: 'Underscore',
	109: 'NumpadSubtract',
	111: 'NumpadDivide',
	112: 'F1',
	113: 'F2',
	114: 'F3',
	115: 'F4',
	116: 'F5',
	117: 'F6',
	118: 'F7',
	119: 'F8',
	120: 'F9',
	121: 'F10',
	122: 'F11',
	123: 'F12',
	144: 'NumLock',
	145: 'ScrollLock',
	160: '^',
	161: '!',
	162: '\u061b',
	163: '#',
	164: '$',
	165: '\u00f9',
	166: 'Page Backward',
	167: 'Page Forward',
	168: 'Refresh',
	173: 'Mute',
	174: 'Volume-',
	175: 'Volume+',
	176: 'Next',
	177: 'Previous',
	178: 'Stop',
	179: 'Play/pause',
	180: 'E-mail',
	181: 'Mute',
	182: 'Volume-',
	183: 'Volume+',
	186: 'BracketRight',
	187: 'Equal',
	188: 'Comma',
	189: 'Minus',
	190: 'Period',
	191: 'Slash',
	192: 'BackQuote',
	193: '?',
	194: 'Numpad.',
	219: 'BracketLeft',
	220: 'Backslash',
	221: 'BracketRight',
	222: 'Quote',
	223: '`',
	224: 'Cmd',
	225: 'AltGr',
	226: 'IntlBackslash',
};

const buttonNames = ['Left Click', 'Middle Click', 'Right Click'];

export function getBindingName({ code, keyCode, button }) {
	if (code) {
		return code.replace(/^Key/, '');
	}
	if (keyCode) {
		return keyNames[keyCode] ?? keyCode;
	}
	if (button !== undefined) {
		return buttonNames[button] ?? `Mouse button ${button}`;
	}
	return '&nbsp;';
}

export function isAssigned(binding) {
	return binding && Object.keys(binding).length > 0;
}

export function showBindings() {
	const container = document.getElementById('settings-bindings');
	container.innerHTML = '';
	for (const [command, name] of Object.entries(keyboardCommands)) {
		const row = document.createElement('div');
		row.className = 'binding';
		row.innerHTML =
			`<div class="name">${name}</div>` +
			'<div class="value"><div></div></div>'.repeat(2);
		container.appendChild(row);
		row.querySelectorAll('.value > div').forEach((element, slot) => {
			const binding = state.customKeyboardCommands[command][slot];
			element.innerHTML = getBindingName(binding ?? {});
			element.addEventListener('click', () => {
				promptKeyboardCommand(element, command, slot);
			});
		});
	}
}

// The one that waits for a key
let bindingElement;
let bindingCommand;
let bindingSlot;
let lastBindingSetAt = 0;

function promptKeyboardCommand(element, command, slot) {
	if (Date.now() - lastBindingSetAt < 500) {
		return; // This click was just chosen for it.
	}
	element.innerHTML = 'Press a key / click';
	element.className = 'waiting';
	window.addEventListener('keydown', onBindingKeyDown, true);
	window.addEventListener('mousedown', onBindingMouseDown, true);
	bindingElement = element;
	bindingCommand = command;
	bindingSlot = slot;
	state.customKeyboardCommands[command][slot] = {};
}

function onBindingKeyDown(event) {
	const { code, keyCode } = event;
	if (['KeyB', 'KeyI', 'KeyL', 'Enter'].includes(code)) {
		showAlertPopup('This key is reserved');
		setBinding(null);
	} else {
		setBinding(keyCode == ESCAPE_KEY_CODE ? null : { code, keyCode });
	}
	event.preventDefault();
	event.stopPropagation();
}

function onBindingMouseDown(event) {
	setBinding({ button: event.button });
	event.preventDefault();
	event.stopPropagation();
}

// null leaves it without a key.
function setBinding(binding) {
	window.removeEventListener('keydown', onBindingKeyDown, true);
	window.removeEventListener('mousedown', onBindingMouseDown, true);
	bindingElement.className = '';
	lastBindingSetAt = Date.now();
	if (binding) {
		state.customKeyboardCommands[bindingCommand][bindingSlot] = binding;
	}
	bindingElement.innerHTML = getBindingName(binding ?? {});
	saveBindings();
}

export function saveBindings() {
	localStorage.setItem(
		'keyBindings',
		JSON.stringify(state.customKeyboardCommands),
	);
	if (state.gameState == GameState.PLAYING) {
		updateCommandMaps();
	}
}

// The commands of the keys and mouse buttons
export let commandsByCode = {};

export let commandsByButton = {};

export function updateCommandMaps() {
	commandsByCode = {};
	commandsByButton = {};
	for (const [command, bindings] of Object.entries(
		state.customKeyboardCommands,
	)) {
		for (const binding of bindings) {
			if (binding?.code !== undefined) {
				commandsByCode[binding.code] = command;
			}
			if (binding?.button !== undefined) {
				commandsByButton[binding.button] = command;
			}
		}
	}
}
