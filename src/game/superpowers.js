// Superpowers
import anime from 'animejs';
import {
	ClientMessage,
	Superpower,
	superpowerNames,
} from '../core/constants.js';
import { isMobile } from '../core/device.js';
import { hideElement, setText, showElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { getBindingName, isAssigned } from '../input/key-bindings.js';
import { createPacket } from '../network/messages.js';

export function handleSuperpowerCharge(view) {
	state.superpowerCharge = view.getFloat32(1);
	const wasActive = state.isSuperpowerActive;
	state.isSuperpowerActive = view.getUint8(5) == 1;
	renderSuperpowerLabel();
	if (
		!wasActive &&
		state.isSuperpowerActive &&
		state.selectedSuperpowerId != Superpower.FLASHBANG &&
		state.selectedSuperpowerId != Superpower.GRENADE
	) {
		anime({
			targets: '#superpower-fuel-value',
			width: ['100%', '0%'],
			easing: 'linear',
			duration: state.superpowerDurations[state.selectedSuperpowerId] * 1000,
		});
	}
}

export function renderSuperpowerLabel() {
	const name = superpowerNames[state.selectedSuperpowerId];
	const keys = state.customKeyboardCommands.SUPERPOWER.slice(0, 2)
		.filter(isAssigned)
		.map(getBindingName)
		.join(' or ');
	let label;
	if (state.isSuperpowerActive) {
		label = `${name} active`;
	} else if (state.superpowerCharge < 100) {
		label = `Recharging ${name}...`;
	} else if (isMobile) {
		label = `${name} ready, double-tap`;
	} else {
		label = `${name} ready, press ${keys}`;
	}
	setText('superpower-label', label);
	const width = `${Math.min(100, state.superpowerCharge)}%`;
	const bar = document.getElementById('superpower-fuel-value');
	if (bar.style.width != width) {
		bar.style.width = width;
	}
}

export function useSuperpower() {
	const packet = createPacket(ClientMessage.USE_SUPERPOWER, 9);
	packet.setFloat32(1, state.inputState.aimDirection);
	packet.setFloat32(5, state.inputState.aimDistance);
	state.socket.send(packet.buffer);
}

export function selectSuperpower(superpowerId) {
	hideElement('choose-superpower');
	const packet = createPacket(ClientMessage.SELECT_SUPERPOWER, 2);
	packet.setUint8(1, superpowerId);
	state.socket.send(packet.buffer);
	state.selectedSuperpowerId = superpowerId;
	state.superpowerCharge = 0;
	showElement('superpower-fuel');
	window.event?.preventDefault();
}
