// The home page: modes, tournaments and the preview of the helicopter
import {
	BADGE_COUNT,
	DAY,
	GameMode,
	GameState,
	HOUR,
	MINUTE,
	SECOND,
} from '../core/constants.js';
import { isMobile, isMobileSafari } from '../core/device.js';
import { escapeText, hideElement, showElement } from '../core/helpers.js';
import { MainLoop } from '../core/main-loop.js';
import { state } from '../core/state.js';
import { joinGame, loadServerList } from '../network/connection.js';
import { skinPreviews } from '../skins/skin-selector.js';
import {
	drawTexture,
	htmlSkinPreview,
	whenBadgeLoaded,
} from '../skins/skins.js';
import { showAlertPopup } from './popups.js';

export function highlightGameMode() {
	for (let mode = 0; mode <= 4; mode++) {
		document
			.getElementById(`gamemode-${mode}`)
			?.classList.toggle('selected', state.gameMode == mode);
	}
}

export function selectMode(mode) {
	if (
		state.isTourney ||
		document.getElementById('play-button').style.display === 'none'
	) {
		return;
	}
	state.gameMode = mode;
	highlightGameMode();
	loadServerList();
	if (state.sharedServer) {
		history.replaceState(
			'',
			document.title,
			window.location.pathname + window.location.search,
		);
		readSharedLink();
	}
}

export function clickPlay() {
	if (!state.isTourneyOrganizer) {
		startPlaying();
		try {
			localStorage.setItem('gameMode', state.gameMode);
		} catch (error) {
			console.error(error);
		}
	} else if (state.regions?.TR) {
		joinTourney();
	} else {
		showAlertPopup('No tournament is open right now.');
	}
}

function startPlaying() {
	if (state.hasRequestedPlay) {
		return;
	}
	if (isMobile && !isMobileSafari) {
		enterFullscreen();
		try {
			screen.orientation.lock('landscape');
		} catch {}
	}
	joinGame();
}

function enterFullscreen() {
	try {
		if (document.body.requestFullscreen) {
			document.body.requestFullscreen();
		} else if (document.body.webkitRequestFullscreen) {
			document.body.webkitRequestFullscreen(Element.ALLOW_KEYBOARD_INPUT);
		}
	} catch (error) {
		console.error(error);
	}
}

export function joinTourney() {
	if (state.isTourneyOrganizer) {
		const code = window.prompt('Organizer code', '');
		if (!code) {
			return;
		}
		state.tourneyOrganizerCode = code.trim().toUpperCase();
	}
	state.hasRequestedPlay = true;
	state.isTourney = true;
	state.hasRequestedTourney = true;
	state.gameMode = state.tourneyEvent?.mode || GameMode.FFA;
	for (const mode of Object.values(GameMode)) {
		hideElement(`gamemode-${mode}`);
	}
	hideElement('play-button');
	showElement('play-spinner');
	loadServerList();
}

export function openHomepagePopup(id) {
	showElement(id);
	document.getElementById('homepage').classList.add('blurred');
}

export function closeHomepagePopup(id) {
	hideElement(id);
	document.getElementById('homepage').classList.remove('blurred');
}

export function backToHomepage() {
	MainLoop.stop();
	if (state.socket && state.socket.readyState == WebSocket.OPEN) {
		state.isLeavingServer = true;
		state.socket.close();
	}
	hideElement('fps');
	state.renderer.view.style.display = 'none';
	state.gameState = GameState.HOME;

	history.replaceState(
		'',
		document.title,
		window.location.pathname + window.location.search,
	);
	window.location.reload();
}

// "1d 6h 0m 5s": no units in front that are zero
function formatCountdown(milliseconds) {
	const days = Math.floor(milliseconds / DAY);
	const hours = Math.floor((milliseconds % DAY) / HOUR);
	const minutes = Math.floor((milliseconds % HOUR) / MINUTE);
	const seconds = Math.floor((milliseconds % MINUTE) / SECOND);
	let text = '';
	if (days > 0) {
		text += `${days}d `;
	}
	if (days > 0 || hours > 0) {
		text += `${hours}h `;
	}
	if (days > 0 || hours > 0 || minutes > 0) {
		text += `${minutes}m `;
	}
	return `${text}${seconds}s`;
}

function startTourneyCountdown(startsAt, duration) {
	const countdown = document.getElementById('tourney-countdown');
	const updateCountdown = () => {
		const remaining = startsAt - Date.now();
		if (remaining >= 0) {
			countdown.innerHTML = `<button class="button back disabled" onclick="defly.joinTourney()">Tourney starts in ${formatCountdown(remaining)}</button>`;
		} else if (remaining >= -duration) {
			clearInterval(state.tourneyCountdownInterval);
			countdown.innerHTML =
				'<button class="accent button animated pulse" onclick="defly.joinTourney()">Join the tournament</button>';
		} else {
			hideElement('tourney-countdown');
		}
	};
	state.tourneyCountdownInterval = setInterval(updateCountdown, SECOND);
	updateCountdown();
}

// The box about the next or last tournament on the home page
export function showTourneyEvent(event) {
	state.tourneyEvent = event;
	event.date ||= new Date(parseInt(event.ts)).toLocaleString([], {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: '2-digit',
	});
	const startsAt = new Date(
		event.ts ? parseInt(event.ts) : event.date,
	).getTime();
	const untilStart = startsAt - Date.now();
	const duration = (event.duration || 1) * HOUR;
	const placeholder = document.getElementById('event-placeholder');
	if (!placeholder) {
		return;
	}

	if (event.results || untilStart >= -DAY - duration) {
		const title = escapeText(event.title);
		const eventElement = document.createElement('div');
		eventElement.className = 'event';
		eventElement.innerHTML =
			`<span class="name">${title}</span>` +
			`<span class="date">${event.results ? 'Finished' : event.date}</span>` +
			(event.results
				? `<a href="${escapeText(event.results)}" target="_blank">Player stats</a>`
				: "<a onclick=\"document.getElementById('event-popup').style.display='block';\">Details</a>");
		placeholder.parentNode.replaceChild(eventElement, placeholder);
		document.getElementById('event-title').innerHTML =
			`${title}<span class="date">${event.date}</span>`;
		document.getElementById('event-content').innerHTML = escapeText(
			event.details,
		);
	}
	if (event.results) {
		if (event.code && state.isTourneyOrganizer) {
			document.getElementById('tourney-countdown').innerHTML =
				'<button class="accent button" onclick="defly.joinTourney()">Look around</button>';
		}
	} else if (untilStart >= -duration) {
		startTourneyCountdown(startsAt, duration);
	}
}

// The badges to choose from on the home page
export function loadBadges() {
	const badgeSelect = document.getElementById('badge-select');
	const currentBadge = parseInt(localStorage.getItem('badge')) || 0;

	const addOption = (element, badge) => {
		if (badge === currentBadge) {
			element.classList.add('selected');
		}
		element.addEventListener('click', () => {
			localStorage.setItem('badge', badge);
			for (const selected of document.querySelectorAll(
				'#badge-select .selected',
			)) {
				selected.classList.remove('selected');
			}
			element.classList.add('selected');
			refreshHomepagePreview();
		});
		badgeSelect.appendChild(element);
	};

	const empty = document.createElement('span');
	empty.classList.add('empty');
	empty.textContent = 'NONE';
	addOption(empty, 0);
	for (let badge = 1; badge <= BADGE_COUNT; badge++) {
		const image = document.createElement('img');
		image.src = `img/badges/${badge}.png`;
		addOption(image, badge);
	}
}

function refreshHomepagePreview() {
	state.playerSkins[-1] = state.selectedSkin;
	const currentPreview = skinPreviews[0];
	const updatedPreview = htmlSkinPreview(-1, 150, true);
	if (currentPreview.parentNode !== null) {
		currentPreview.parentNode.replaceChild(updatedPreview, currentPreview);
		skinPreviews[0] = updatedPreview;
	}
}

// The name of the player and their badge, below the skin on the home page.
export function createNameField() {
	const input = document.createElement('input');
	input.maxLength = 12;
	input.placeholder = 'Player';
	input.title = 'Click to change your name';
	input.spellcheck = false;
	input.id = 'username';
	input.value = localStorage.getItem('username') || 'Player';
	input.addEventListener('change', (event) => {
		localStorage.setItem('username', event.target.value);
	});

	const badgeButton = document.createElement('div');
	badgeButton.className = 'skin-badge';
	badgeButton.title = 'Choose a badge';
	badgeButton.addEventListener('click', () => {
		defly.chooseBadge();
	});
	const badge = parseInt(localStorage.getItem('badge'));
	if (badge) {
		const image = document.createElement('img');
		image.draggable = false;
		badgeButton.appendChild(image);
		if (badge > 0) {
			whenBadgeLoaded(badge, (texture) => {
				const canvas = document.createElement('canvas');
				canvas.width = texture.width;
				canvas.height = texture.height;
				drawTexture(
					canvas.getContext('2d'),
					texture,
					canvas.width,
					canvas.height,
				);
				image.src = canvas.toDataURL('image/png');
			});
		}
	} else {
		const dot = document.createElement('div');
		dot.className = 'no-badge';
		badgeButton.appendChild(dot);
	}

	const wrapper = document.createElement('div');
	wrapper.className = 'skin-name';
	wrapper.appendChild(input);
	wrapper.appendChild(badgeButton);
	return wrapper;
}

export function readSharedLink() {
	state.sharedServer = null;
	const [mode, ...server] = window.location.hash.replace(/^#/, '').split('-');
	if (server.length > 0) {
		// A shared link: the server itself is always the same, only the mode counts.
		const isKnownMode = Object.values(GameMode).includes(parseInt(mode));
		state.gameMode = isKnownMode ? parseInt(mode) : GameMode.FFA;
		highlightGameMode();
		loadServerList(); // The list of this mode; the one of FFA may already be loading
		state.sharedServer = server.join('-');
	}
}
