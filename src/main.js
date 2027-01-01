// The client starts here. Its parts are in the folders next to this file, see docs/client.md.
import * as PIXI from 'pixi.js';
import { GameMode, GameState } from './core/constants.js';
import { pixelRatio } from './core/device.js';
import { hideElement, showElement } from './core/helpers.js';
import { MainLoop } from './core/main-loop.js';
import { state } from './core/state.js';
import { isMapEditor, startMapEditor } from './editors/map-editor.js';
import { openSkinEditor } from './editors/skin-editor.js';
import { respawn } from './game/deaths.js';
import {
	disablePlugins,
	drawGame,
	endFrame,
	resizeView,
} from './game/drawing.js';
import { answerRedoUpgrades, upgrade } from './game/levels.js';
import { voteForMap } from './game/spawn.js';
import { spectate } from './game/spectating.js';
import { selectSuperpower } from './game/superpowers.js';
import { updateGame } from './game/turns.js';
import { moveKeys, updateMoveDirection } from './input/input.js';
import { onKeyDown, onKeyUp } from './input/keyboard.js';
import { onMouseDown, onMouseMove, onMouseUp } from './input/mouse.js';
import { createControls, onTouch } from './input/touch.js';
import { tradeGear } from './modes/defuse.js';
import {
	answerChallenge,
	confirmChallenge,
	select1v1Player,
} from './modes/duels.js';
import { selectTeam } from './modes/teams.js';
import {
	isAdminSpectator,
	loadServerList,
	sendAdminCommand,
} from './network/connection.js';
import { showChatInput, toggleChatInput } from './page/chat.js';
import {
	backToHomepage,
	clickPlay,
	closeHomepagePopup,
	joinTourney,
	loadBadges,
	openHomepagePopup,
	readSharedLink,
	selectMode,
} from './page/home-page.js';
import { closePopup } from './page/popups.js';
import {
	changeChatSettings,
	changeControls,
	changeTheme,
	getBackgroundColor,
	resetSettings,
	restoreSettings,
	setQuality,
} from './page/settings.js';
import {
	changeSkinColor,
	changeSkinTab,
	showSkins,
} from './skins/skin-selector.js';
import { addMoreSkins } from './skins/skins.js';

function readPageOptions() {
	const options = new URLSearchParams(window.location.search);
	if (options.has('playEpicTourney') || options.has('streamEpicTourney')) {
		state.isTourney = true;
		state.isEpicTourney = true;
		state.gameMode = GameMode.TEAM;
		hideElement('gamemode-0');
		hideElement('gamemode-2');
		hideElement('gamemode-4');
		document.getElementById('gamemode-1').classList.add('selected');
	}
	if (options.has('streamTourney') || options.has('streamEpicTourney')) {
		state.isTourneyOrganizer = true;
		state.isTourney = true;
	}
}

// At the start, and when the browser has thrown away the graphics
function recreateRenderer() {
	let display = 'none';
	if (state.renderer) {
		display = state.renderer.view.style.display;
		state.renderer.view.remove();
	}
	state.renderer = PIXI.autoDetectRenderer(256, 256, {
		antialias: true,
		transparent: false,
		resolution: state.quality * pixelRatio,
	});
	disablePlugins(state.renderer);
	state.renderer.backgroundColor = getBackgroundColor();
	state.renderer.autoResize = true;
	const { view } = state.renderer;
	Object.assign(view.style, { position: 'fixed', top: 0, left: 0, display });
	for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
		view.addEventListener(type, onTouch, true);
	}
	view.addEventListener('mousedown', onMouseDown, true);
	view.oncontextmenu = preventContextMenu;
	view.addEventListener('webglcontextlost', (event) => {
		console.error('WebGL context lost', event);
		event.preventDefault();
		MainLoop.stop();
		setTimeout(() => {
			if (state.renderer.view.getContext('webgl').isContextLost()) {
				console.error('Context was not restored after 1 second, recreating');
				recreateRenderer();
				MainLoop.start();
			}
		}, 1000);
	});
	view.addEventListener('webglcontextrestored', () => {
		console.error('WebGL context restored, recreating');
		recreateRenderer();
		MainLoop.start();
	});
	document.body.appendChild(view);
	resizeView();
}

function preventContextMenu(event) {
	event.preventDefault();
	return false;
}

// From the bottom to the top
function createLayers() {
	const addLayer = () => state.world.addChild(new PIXI.Container());
	state.world = new PIXI.Container();
	state.gridLayer = addLayer();
	state.borderLayer = addLayer();
	state.zoneLayer = addLayer();
	state.lineLayer = addLayer();
	state.dotLayer = addLayer();
	state.nameLayer = addLayer();
	state.overlayLayer = addLayer();
	state.bulletLayer = addLayer();
	state.helicopterLayer = addLayer();
	// These do not move with the world.
	state.controlsLayer = new PIXI.Container();
	state.announcementLayer = new PIXI.Container();
}

function addListeners() {
	window.addEventListener('resize', resizeView, true);
	window.addEventListener('mousemove', onMouseMove, true);
	window.addEventListener('mouseup', onMouseUp, true);
	window.addEventListener('keydown', onKeyDown, true);
	document.addEventListener('keydown', closePopup);
	window.addEventListener('keyup', onKeyUp, true);
	window.oncontextmenu = preventContextMenu;
	window.addEventListener(
		'blur',
		() => {
			if (state.gameState == GameState.PLAYING) {
				moveKeys.fill(false);
				updateMoveDirection();
			}
		},
		true,
	);
	document.getElementById('chat-input').onpaste = (event) => {
		event.preventDefault();
	};
	document
		.getElementById('redo-last-upgrade-yes-button')
		.addEventListener('click', () => {
			answerRedoUpgrades(true);
		});
	document
		.getElementById('redo-last-upgrade-no-button')
		.addEventListener('click', () => {
			answerRedoUpgrades(false);
		});
}

function onAssetsLoaded(_loader, resources) {
	readPageOptions();
	loadServerList();
	const failed = Object.values(resources).find(({ error }) => error);
	if (failed) {
		console.error('error loading asset', failed.error);
	}
	state.textures = resources['img/spritesheet9.json'].textures;
	Object.assign(state.textures, resources['img/spritesheet92.json'].textures);
	state.textures.gridpixel = resources.gridpixel.texture;
	state.textures.gridpixel.baseTexture.mipmap = false;
	state.textures['wall-line'] = resources['wall-line'].texture;

	hideElement('homepage-loading');
	showElement('homepage-loaded');
	readSharedLink();
	showSkins();
	createControls();
	if (window.location.search == '?skin-editor') {
		openSkinEditor();
	}
	PIXI.loader.load(addMoreSkins);
	if (window.location.search == '?map-editor') {
		startMapEditor();
	}
}

function onLoad() {
	try {
		const savedQuality = localStorage.getItem('quality');
		if (savedQuality) {
			setQuality(savedQuality);
		}
	} catch (error) {
		console.error(error);
	}
	try {
		restoreSettings();
	} catch (error) {
		console.error(error);
	}
	PIXI.ticker.shared.stop();
	state.minimapCanvas = document.getElementById('minimap-canvas');
	state.minimapCanvasContext = state.minimapCanvas.getContext('2d');
	recreateRenderer();
	addListeners();
	createLayers();
	MainLoop.setCallbacks({ update: updateGame, draw: drawGame, end: endFrame });
	PIXI.loader
		.add('img/spritesheet9.json')
		.add('img/spritesheet92.json')
		.add('wall-line', 'img/line1.png')
		.add('gridpixel', 'img/gridpixel.png')
		.load(onAssetsLoaded);
}

window.addEventListener('beforeunload', (event) => {
	if (
		(state.gameState == GameState.PLAYING &&
			!state.spectatePosition &&
			!state.wasKickedForInactivity) ||
		isAdminSpectator ||
		isMapEditor
	) {
		event.returnValue = 'Exit the game?';
		return 'Exit the game?';
	}
});

// ---------------------------------------------------------------------------
// Functions for the HTML, and the start
// ---------------------------------------------------------------------------

// What index.html and the HTML made here call
window.defly = {
	selectMode,
	clickPlay,
	backToHomepage,
	respawn,
	spectate,
	upgrade,
	selectSuperpower,
	setQuality,
	chooseSkin: () => openHomepagePopup('skin-popup'),
	closeSkinSelector: () => closeHomepagePopup('skin-popup'),
	chooseBadge: () => openHomepagePopup('badge-popup'),
	closeBadgeSelector: () => closeHomepagePopup('badge-popup'),
	changeSkinColor,
	changeSkinTab,
	sac: sendAdminCommand,
	selectTeam,
	buyGear: (gear) => tradeGear(gear, false),
	sellGear: (gear) => tradeGear(gear, true),
	changeControls,
	changeTheme,
	changeChatSettings,
	resetSettings,
	joinTourney,
	showChatInput,
	toggleChatInput,
	voteForMap,
	recreateRenderer,
	select1v1Player,
	confirmChallenge,
	answerChallenge,
};

loadBadges();

if (document.readyState !== 'loading') {
	onLoad();
} else {
	document.addEventListener('DOMContentLoaded', onLoad, false);
}
