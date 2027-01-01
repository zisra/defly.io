// Popups, alerts, announcements and the info log
import anime from 'animejs';
import * as PIXI from 'pixi.js';
import { getHighlightColor } from '../core/colors.js';
import { hideElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { answerRedoUpgrades } from '../game/levels.js';

export function showAlertPopup(html, className, onClose) {
	const popup = document.createElement('div');
	popup.className = `alert-popup${className ? ` ${className}` : ''}`;
	const backdrop = document.createElement('div');
	backdrop.className = 'popup-outer';
	popup.appendChild(backdrop);
	const wrapper = document.createElement('div');
	wrapper.className = 'wrapper';
	popup.appendChild(wrapper);
	const content = document.createElement('div');
	content.innerHTML = html;
	wrapper.appendChild(content);
	const closeButton = document.createElement('div');
	closeButton.className = 'close-button';
	closeButton.textContent = 'OK';
	wrapper.appendChild(closeButton);
	document.body.appendChild(popup);

	const fade = (opacity, complete) => {
		anime({
			targets: popup,
			duration: 100,
			easing: 'easeInQuad',
			opacity,
			complete,
		});
	};
	const close = () => {
		fade([1, 0], () => {
			document.body.removeChild(popup);
			if (typeof onClose === 'function') {
				onClose();
			}
		});
	};
	fade([0, 1]);
	backdrop.addEventListener('click', close);
	closeButton.addEventListener('click', close);
}

// Escape closes the popup on top. While a key is being assigned, it never gets here.
export function closePopup(event) {
	if (event.key !== 'Escape') {
		return;
	}
	// One that was just closed still fades out for a moment.
	const dialogs = document.querySelectorAll(
		'.alert-popup:not([data-closed]), .confirm-popup:not([data-closed])',
	);
	const isOpen = (id) => {
		const popup = document.getElementById(id);
		return (
			popup &&
			popup.offsetHeight > 0 &&
			getComputedStyle(popup).display !== 'none'
		);
	};
	if (dialogs.length > 0) {
		const top = dialogs[dialogs.length - 1];
		top.dataset.closed = '';
		top.querySelector('.close-button, .no-button').click();
	} else if (document.getElementById('skin-popup').style.display === 'block') {
		defly.closeSkinSelector();
	} else if (document.getElementById('badge-popup').style.display === 'block') {
		defly.closeBadgeSelector();
	} else if (isOpen('event-popup')) {
		hideElement('event-popup');
	} else if (isOpen('settings-popup')) {
		hideElement('settings-popup');
	} else if (document.querySelector('#upgrade-block.ask-redo')) {
		answerRedoUpgrades(false);
	} else {
		return;
	}
	event.preventDefault();
}

// A message on the screen that fades away after some time.
class Banner {
	constructor(id) {
		this.id = id;
	}

	get element() {
		return document.getElementById(this.id);
	}

	show(html, duration) {
		let element = this.element;
		if (!element) {
			element = document.createElement('div');
			element.className = this.id;
			element.id = this.id;
			document.body.appendChild(element);
		}
		element.innerHTML = html;
		element.style.opacity = 1;
		this.stopTimers();
		this.timeout = setTimeout(() => {
			const startedAt = Date.now();
			this.fadeInterval = setInterval(() => {
				const elapsed = Date.now() - startedAt;
				if (elapsed > 500) {
					this.hide();
				} else {
					element.style.opacity = 1 - elapsed / 500;
				}
			}, 20);
		}, duration);
	}

	hide() {
		this.stopTimers();
		this.element?.remove();
	}

	stopTimers() {
		clearTimeout(this.timeout);
		clearInterval(this.fadeInterval);
	}
}

export const alertBanner = new Banner('user-info');
const buildErrorBanner = new Banner('user-error');

const buildErrors = [
	"Can't cross enemy lines",
	"Can't build: too close from existing dot",
	"Can't build line so long",
	"Can't build line on existing dot",
	"Can't build dot on existing line",
];

let lineTooLongCount = 0;

export function showAlert(html, duration, shouldReplace = false) {
	if (shouldReplace) {
		alertBanner.hide();
	}
	alertBanner.show(html, duration);
	if (state.isDarkTheme) {
		alertBanner.element.style.color = 'white';
	}
}

export function handleBuildError(view) {
	const errorCode = view.getUint8(1);
	if (errorCode == 3) {
		return;
	}
	if (errorCode == 2 && ++lineTooLongCount > 10) {
		return; // They know by now.
	}
	buildErrorBanner.show(buildErrors[errorCode - 1], 1000);
}

const toasts = [];

export function createMessageHtml({ html, className }) {
	return `<div${className ? ` class="${className}"` : ''}>${html}</div>`;
}

// Removes the messages that are too old.
export function renderRecentMessages(containerId, messages, lifetime) {
	const now = Date.now();
	while (messages.length > 0 && now - messages[0].time >= lifetime) {
		messages.shift();
	}
	document.getElementById(containerId).innerHTML = messages
		.map(createMessageHtml)
		.join('');
}

function renderToasts() {
	renderRecentMessages('toasts', toasts, 9900);
}

export function showToast(html, className) {
	toasts.push({ time: Date.now(), html, className });
	renderToasts();
	setTimeout(renderToasts, 10000);
}

export function showFadeScreen(onComplete) {
	let fadeScreen = document.getElementById('fade-screen');
	if (!fadeScreen) {
		fadeScreen = document.createElement('div');
		fadeScreen.id = 'fade-screen';
		document.body.appendChild(fadeScreen);
	}
	anime({
		targets: fadeScreen,
		opacity: [0, 1],
		easing: 'linear',
		duration: 500,
		complete: onComplete,
	});
}

export function hideFadeScreen(onComplete) {
	const fadeScreen = document.getElementById('fade-screen');
	if (fadeScreen) {
		anime({
			targets: fadeScreen,
			opacity: [1, 0],
			easing: 'linear',
			duration: 500,
			complete: () => {
				document.body.removeChild(fadeScreen);
				onComplete?.();
			},
		});
	}
}

export function showAnnouncement(text) {
	const label = new PIXI.Text(text, {
		fontFamily: 'Arial',
		fontWeight: 'bold',
		fontSize: Math.round(Math.min(window.innerHeight, window.innerWidth) / 30),
		fill: getHighlightColor() || 0x00dd00,
		align: 'center',
	});
	label.anchor.set(0.5);
	label.position.set(window.innerWidth / 2, window.innerHeight * 0.1);
	state.announcementLayer.addChild(label);
	anime({
		targets: label,
		easing: 'linear',
		alpha: [1, 0],
		y: window.innerHeight * 0.02,
		duration: 2000,
		complete: () => {
			state.announcementLayer.removeChild(label);
		},
	});
	anime({
		targets: label.scale,
		x: [0.5, 1],
		y: [0.5, 1],
		easing: 'easeOutBack',
		duration: 500,
	});
}

export function showFloatingText(x, y, text) {
	const label = new PIXI.Text(text, {
		fontFamily: 'Arial',
		fontSize: 26,
		fontWeight: 700,
		fill: getHighlightColor(),
		align: 'center',
	});
	label.position.set(x, y);
	label.anchor.set(0.5);
	label.scale.set(0.03);
	state.dotLayer.addChild(label);
	anime({
		targets: label,
		y: y - 5,
		alpha: { value: 0, easing: 'easeInQuad' },
		easing: 'linear',
		duration: 1000,
		complete: () => {
			state.dotLayer.removeChild(label);
		},
	});
}
