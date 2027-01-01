// The skin editor (?skin-editor)
import * as PIXI from 'pixi.js';
import { RotorVisibility } from '../core/constants.js';
import { pixelRatio } from '../core/device.js';
import {
	hideElement,
	readAsDataUrl,
	readAsText,
	saveAs,
	showElement,
} from '../core/helpers.js';
import { playerSpriteScale, state } from '../core/state.js';
import { disablePlugins, turnRotor } from '../game/drawing.js';
import { createHelicopter } from '../game/helicopters.js';
import { defaultSkins } from '../skins/default-skins.js';
import { changeSkin, getSelectedColor } from '../skins/skin-selector.js';

let skinEditorInterval;
let skinEditorRenderer;
const EDITOR_SKIN_ID = 999;
const EDITOR_PLAYER_ID = -2;
let isEditorHelicopterMoving = true;
let skinEditorImages = {};

function saveSkinEditorImages() {
	localStorage.setItem('skinEditorImages', JSON.stringify(skinEditorImages));
}

function importSkinImage(file) {
	readAsDataUrl(file, (dataUrl) => {
		skinEditorImages[file.name] = dataUrl;
		state.textures[file.name] = PIXI.Texture.fromImage(dataUrl);
		saveSkinEditorImages();
		renderSkinEditor();
	});
}

function createEmptySkin() {
	return { base: '', notint: '', rotors: [], size: 1 };
}

function renderEditorHelicopter() {
	const skin = defaultSkins[EDITOR_SKIN_ID];
	const { stage } = skinEditorRenderer;
	delete state.helicopters[EDITOR_PLAYER_ID];
	state.playerSkins[EDITOR_PLAYER_ID] = EDITOR_SKIN_ID;
	const helicopter = createHelicopter(EDITOR_PLAYER_ID);
	stage.removeChildren();
	stage.addChild(helicopter);
	if (document.getElementById('show-collision-circle').checked) {
		const circle = new PIXI.Graphics();
		circle.lineStyle(1, 0xff0000);
		circle.drawCircle(
			0,
			0,
			(state.playerRadius / playerSpriteScale) * state.playerHitboxScale,
		);
		helicopter.addChild(circle);
	}
	stage.setTransform(
		skinEditorRenderer.width / 2 / skinEditorRenderer.resolution,
		skinEditorRenderer.height / 2 / skinEditorRenderer.resolution,
		1 / skin.size,
		1 / skin.size,
	);
	localStorage.setItem('skinEditorSkinModel', JSON.stringify(skin));
}

function createImageOptions(names, selectedName) {
	return names
		.map(
			(name) =>
				`<option ${name == selectedName ? 'selected ' : ''}name="${name}">${name}</option>`,
		)
		.join('');
}

// A row with the settings of one rotor
function createRotorEditor(rotor, index) {
	const container = document.createElement('div');
	const addLabel = (text) => {
		const label = document.createElement('span');
		label.innerHTML = text;
		container.appendChild(label);
	};
	const addInput = (label, attributes) => {
		addLabel(label);
		const input = document.createElement('input');
		for (const [name, value] of Object.entries(attributes)) {
			input.setAttribute(name, value);
		}
		input.addEventListener('input', applyChanges);
		container.appendChild(input);
		return input;
	};
	const addNumber = (label, value, attributes) =>
		addInput(label, { type: 'number', ...attributes, value });
	const addCheckbox = (label, isChecked, title) =>
		addInput(label, {
			type: 'checkbox',
			title,
			...(isChecked && { checked: '' }),
		});

	addLabel('Rotor: ');
	const imageSelect = document.createElement('select');
	imageSelect.innerHTML =
		'<option name=""></option>' +
		createImageOptions(Object.keys(skinEditorImages), rotor.img);
	imageSelect.addEventListener('change', applyChanges);
	container.appendChild(imageSelect);
	const step = '0.1';
	const xInput = addNumber(' X: ', rotor.x, { step });
	const yInput = addNumber(' Y: ', rotor.y, { step });
	const speedInput = addNumber(' RPS: ', rotor.speed / Math.PI / 2, { step });
	const sizeInput = addNumber(' Size: ', rotor.size, { step });
	const layerInput = addNumber(' Layer: ', rotor.layer);
	const visibilityInput = addNumber(' Visibility: ', rotor.visibility, {
		title: '0=always\n1=only when moving\n2=only when standing still',
	});
	const fixedRotationInput = addCheckbox(
		' FixedRot',
		rotor.fixedRotation,
		'on = rotation is not cumulative with copter hull',
	);
	const noRotationInput = addCheckbox(
		' NoRot',
		rotor.noRotation,
		'on = the rotor does not rotate and has fixed direction independent from copter direction',
	);
	const tintedInput = addCheckbox(
		' Tinted',
		rotor.tinted,
		'on = rotor is tinted with player color',
	);
	function applyChanges() {
		rotor.img = imageSelect.value;
		rotor.x = parseFloat(xInput.value);
		rotor.y = parseFloat(yInput.value);
		rotor.speed = parseFloat(speedInput.value) * Math.PI * 2;
		rotor.size = parseFloat(sizeInput.value);
		rotor.layer = Math.max(0, layerInput.value);
		rotor.visibility = visibilityInput.value;
		rotor.fixedRotation = fixedRotationInput.checked;
		rotor.noRotation = noRotationInput.checked;
		rotor.tinted = tintedInput.checked;
		renderEditorHelicopter();
	}

	const removeButton = document.createElement('button');
	removeButton.className = 'button';
	removeButton.innerHTML = 'remove';
	removeButton.addEventListener('click', () => {
		defaultSkins[EDITOR_SKIN_ID].rotors.splice(index, 1);
		renderEditorHelicopter();
		renderSkinEditor();
	});
	container.appendChild(removeButton);
	return container;
}

function renderSkinEditor() {
	const skin = defaultSkins[EDITOR_SKIN_ID];
	const baseSelect = document.getElementById('skin-editor-base');
	const notintSelect = document.getElementById('skin-editor-notint');
	const options =
		'<option name=""></option>' +
		createImageOptions(Object.keys(skinEditorImages));
	baseSelect.innerHTML = options;
	notintSelect.innerHTML = options;
	document.getElementById('skin-editor-size').value = skin.size;
	const addButton = document.createElement('button');
	addButton.innerHTML = 'Add rotor';
	addButton.className = 'button';
	addButton.addEventListener('click', () => {
		skin.rotors.push({
			img: 'rotor1',
			x: 0,
			y: 0,
			speed: Math.PI * 4,
			size: 1,
		});
		renderSkinEditor();
	});
	document
		.getElementById('skin-editor-rotors')
		.replaceChildren(...skin.rotors.map(createRotorEditor), addButton);
	baseSelect.value = skin.base;
	notintSelect.value = skin.notint;
}

function restoreEditorSkin() {
	defaultSkins[EDITOR_SKIN_ID] = createEmptySkin();
	try {
		const skin = localStorage.getItem('skinEditorSkinModel');
		if (skin) {
			defaultSkins[EDITOR_SKIN_ID] = JSON.parse(skin);
		}
		const images = localStorage.getItem('skinEditorImages');
		if (images) {
			skinEditorImages = JSON.parse(images);
			for (const [name, url] of Object.entries(skinEditorImages)) {
				state.textures[name] = PIXI.Texture.fromImage(url);
			}
		}
	} catch {}
}

export function openSkinEditor() {
	state.playerRadius = 64;
	const renderer = PIXI.autoDetectRenderer(128, 128, {
		antialias: true,
		transparent: false,
		resolution: state.quality * pixelRatio,
	});
	disablePlugins(renderer);
	renderer.backgroundColor = 0xf2f2f2;
	renderer.stage = new PIXI.Container();
	renderer.stage.setTransform(
		renderer.width / 2 / state.quality,
		renderer.height / 2 / state.quality,
	);
	skinEditorRenderer = renderer;
	document.getElementById('skin-editor-canvas').appendChild(renderer.view);
	restoreEditorSkin();
	renderSkinEditor();
	state.playerSkins[EDITOR_PLAYER_ID] = EDITOR_SKIN_ID;
	state.assignedColors[EDITOR_PLAYER_ID] = getSelectedColor();
	setTimeout(renderEditorHelicopter, 0);
	skinEditorInterval = setInterval(drawSkinEditor, 1000 / 60);
	addSkinEditorListeners();
	defly.closeSkinEditor = closeSkinEditor;
	defly.saveSkin = saveEditorSkin;
	defly.clearSkin = clearEditorSkin;
	showElement('skin-editor');
}

function drawSkinEditor() {
	const helicopter = state.helicopters[EDITOR_PLAYER_ID];
	for (const rotor of helicopter.rotors) {
		turnRotor(rotor, helicopter.rotation, 1000 / 60);
		// As in the live client, a visibility that was changed here is a text and has no
		// effect before the skin is used in the game.
		if (rotor.visibility === RotorVisibility.MOVING) {
			rotor.sprite.visible = isEditorHelicopterMoving;
		} else if (rotor.visibility === RotorVisibility.STANDING) {
			rotor.sprite.visible = !isEditorHelicopterMoving;
		}
	}
	skinEditorRenderer.render(skinEditorRenderer.stage);
}

function addSkinEditorListeners() {
	const skinInput = document.getElementById('skin-upload-input');
	skinInput.addEventListener('change', loadEditorSkin);
	const imagesInput = document.getElementById('skin-editor-input');
	imagesInput.addEventListener('change', () => {
		for (const file of imagesInput.files) {
			importSkinImage(file);
		}
	});

	const onChange = (id, type, change) => {
		const input = document.getElementById(id);
		input.addEventListener(type, () => {
			change(defaultSkins[EDITOR_SKIN_ID], input.value);
			renderEditorHelicopter();
		});
	};
	onChange('skin-editor-size', 'input', (skin, value) => {
		skin.size = parseFloat(value);
	});
	onChange('skin-editor-base', 'change', (skin, value) => {
		skin.base = value;
	});
	onChange('skin-editor-notint', 'change', (skin, value) => {
		skin.notint = value;
	});
	document
		.getElementById('show-collision-circle')
		.addEventListener('change', renderEditorHelicopter);

	const idleButton = document.getElementById('stance-idle');
	const movingButton = document.getElementById('stance-moving');
	const setMoving = (isMoving) => {
		isEditorHelicopterMoving = isMoving;
		idleButton.classList.toggle('back', isMoving);
		movingButton.classList.toggle('back', !isMoving);
	};
	idleButton.addEventListener('click', () => setMoving(false));
	movingButton.addEventListener('click', () => setMoving(true));

	// Replaces a picture of the game.
	const spriteSelect = document.getElementById('skin-editor-game-sprites');
	spriteSelect.innerHTML = createImageOptions(Object.keys(state.textures));
	const spriteInput = document.getElementById('skin-editor-input2');
	spriteInput.addEventListener('change', () => {
		readAsDataUrl(spriteInput.files[0], (dataUrl) => {
			state.textures[spriteSelect.value] = PIXI.Texture.fromImage(dataUrl);
			spriteInput.value = '';
		});
	});
}

function closeSkinEditor() {
	clearInterval(skinEditorInterval);
	hideElement('skin-editor');
	changeSkin(EDITOR_SKIN_ID);
}

function clearEditorSkin() {
	localStorage.removeItem('skinEditorImages');
	localStorage.removeItem('skinEditorSkinModel');
	defaultSkins[EDITOR_SKIN_ID] = createEmptySkin();
	skinEditorImages = {};
	renderEditorHelicopter();
	renderSkinEditor();
}

function saveEditorSkin() {
	const spec = defaultSkins[EDITOR_SKIN_ID];
	const names = [spec.base, spec.notint, ...spec.rotors.map(({ img }) => img)];
	const images = Object.fromEntries(
		names.map((name) => [name, skinEditorImages[name]]),
	);
	saveAs(
		new Blob([JSON.stringify({ spec, images })], {
			type: 'text/plain;charset=utf-8',
		}),
		`${new Date().toISOString()} defly.io skin.txt`,
	);
}

function loadEditorSkin() {
	const input = document.getElementById('skin-upload-input');
	readAsText(input.files[0], (text) => {
		const { spec, images } = JSON.parse(text);
		defaultSkins[EDITOR_SKIN_ID] = spec;
		for (const [name, url] of Object.entries(images)) {
			skinEditorImages[name] = url;
			state.textures[name] = PIXI.Texture.fromImage(url);
		}
		saveSkinEditorImages();
		renderEditorHelicopter();
		renderSkinEditor();
		input.value = '';
	});
}
