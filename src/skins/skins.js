// Loading skins, and their previews
import * as PIXI from 'pixi.js';
import { getPlayerColor } from '../core/colors.js';
import { GameMode, RotorVisibility } from '../core/constants.js';
import { state } from '../core/state.js';
import { recreateHelicopter } from '../game/helicopters.js';
import { createNameField } from '../page/home-page.js';
import { defaultSkins } from './default-skins.js';
import { showSkins } from './skin-selector.js';
import addSkins from './skins.json';

// The default skin from the sprite sheet, which is always there.
export let plainHelicopter;

// Makes a skin picture available. It loads when something asks for it the first time.
function addSkinPicture(name, [file, width, height]) {
	const set = (value) =>
		Object.defineProperty(state.textures, name, {
			value,
			configurable: true,
			enumerable: true,
			writable: true,
		});
	Object.defineProperty(state.textures, name, {
		configurable: true,
		enumerable: true,
		get() {
			const url = `${import.meta.env.BASE_URL}assets/skins/${file}`;
			// With its size known, sprites have the right shape before the picture arrives.
			const texture = new PIXI.Texture(
				PIXI.BaseTexture.fromImage(url),
				new PIXI.Rectangle(0, 0, width, height),
			);
			PIXI.Texture.addToCache(texture, url);
			set(texture);
			return texture;
		},
		set,
	});
}

// The pictures of the first 25 skins are in the sprite sheets, the others are files.
export function addMoreSkins() {
	plainHelicopter = state.textures[defaultSkins[1].base];
	for (const [name, picture] of Object.entries(addSkins.images)) {
		addSkinPicture(name, picture);
	}
	const addedSkinIds = Object.keys(addSkins.specs)
		.map(Number)
		.filter((skinId) => skinId >= 26);
	for (const skinId of addedSkinIds) {
		defaultSkins[skinId] = addSkins.specs[skinId];
	}
	showSkins(true);
	for (const [playerId, helicopter] of Object.entries(state.helicopters)) {
		if (addedSkinIds.includes(state.playerSkins[playerId])) {
			const { sx, sy } = helicopter;
			recreateHelicopter(playerId);
			Object.assign(state.helicopters[playerId], { sx, sy });
		}
	}
}

// Calls back when all pictures of a skin are there, at once if they already are.
export function whenSkinLoaded(skin, done) {
	const names = [skin.base, skin.notint, ...skin.rotors.map((r) => r.img)];
	const missing = new Set(
		names
			.map((name) => state.textures[name]?.baseTexture)
			.filter((picture) => picture && !picture.hasLoaded),
	);
	if (missing.size === 0) {
		done();
		return true;
	}
	for (const picture of missing) {
		const next = () => {
			if (missing.delete(picture) && missing.size === 0) {
				done();
			}
		};
		picture.once('loaded', next);
		picture.once('error', next);
	}
	return false;
}

// Loads the skins a player may appear with, so that they are there when needed.
export function preloadSkin(id) {
	if (state.gameMode == GameMode.DEFUSE) {
		return; // Everybody looks like their vehicle.
	}
	const ids = state.forcedSkins?.length > 0 ? state.forcedSkins : [id];
	for (const skinId of ids) {
		if (defaultSkins[skinId]) {
			whenSkinLoaded(defaultSkins[skinId], () => {});
		}
	}
}

// Calls back with the picture of a badge, at once if it is already there.
export function whenBadgeLoaded(badge, done) {
	const key = `badge-${badge}`;
	if (state.textures[key]) {
		done(state.textures[key]);
		return;
	}
	const loader = new PIXI.loaders.Loader();
	loader.add(key, `img/badges/${badge}.png`);
	loader.load((_loader, resources) => {
		state.textures[key] = resources[key].texture;
		done(state.textures[key]);
	});
}

let scratchCanvas;

function getScratchCanvas(width, height) {
	if (scratchCanvas?.width != width || scratchCanvas?.height != height) {
		scratchCanvas = document.createElement('canvas');
		scratchCanvas.width = width;
		scratchCanvas.height = height;
	}
	return scratchCanvas;
}

export function drawTexture(context, texture, width, height) {
	const { x, y, width: sourceWidth, height: sourceHeight } = texture.orig;
	context.drawImage(
		texture.baseTexture.source,
		x,
		y,
		sourceWidth,
		sourceHeight,
		0,
		0,
		width,
		height,
	);
}

// A sprite that is placed by its center.
export function createSprite(texture, width, height = width) {
	const sprite = new PIXI.Sprite(texture);
	sprite.width = width;
	sprite.height = height;
	sprite.anchor.set(0.5);
	return sprite;
}

function tintCanvas(context, color) {
	const { width, height } = context.canvas;
	const image = context.getImageData(0, 0, width, height);
	const red = (color >> 16) & 0xff;
	const green = (color >> 8) & 0xff;
	const blue = color & 0xff;
	for (let i = 0; i < image.data.length; i += 4) {
		image.data[i] = (image.data[i] * red) / 255;
		image.data[i + 1] = (image.data[i + 1] * green) / 255;
		image.data[i + 2] = (image.data[i + 2] * blue) / 255;
	}
	context.putImageData(image, 0, 0);
}

const textureDataUrls = {};

function textureToDataUrl(texture, size) {
	const key = `${texture.textureCacheIds[0]}-${size}`;
	if (!textureDataUrls[key]) {
		let width = size;
		let height = size;
		if (texture.width > texture.height) {
			height = (size / texture.width) * texture.height;
		} else if (texture.width < texture.height) {
			width = (size / texture.height) * texture.width;
		}
		const canvas = getScratchCanvas(width, height);
		const context = canvas.getContext('2d');
		context.clearRect(0, 0, width, height);
		drawTexture(context, texture, width, height);
		textureDataUrls[key] = canvas.toDataURL('image/png');
	}
	return textureDataUrls[key];
}

// Pictures in the skin list load when they are scrolled into view.
const previewsToDraw = new WeakMap();

const previewObserver = new IntersectionObserver((entries) => {
	for (const { isIntersecting, target } of entries) {
		if (isIntersecting) {
			previewObserver.unobserve(target);
			previewsToDraw.get(target)();
		}
	}
});

// The pictures in the list show these skins standing still, all others moving.
const skinsShownStanding = [
	57, 62, 63, 70, 81, 82, 83, 84, 85, 86, 87, 88, 90, 95,
];

function createSkinImage(src, left, top, width, height) {
	const image = document.createElement('img');
	image.src = src;
	image.draggable = false;
	image.style.position = 'absolute';
	image.style.left = `${left}px`;
	image.style.top = `${top}px`;
	image.style.width = `${width}px`;
	image.style.height = `${height}px`;
	image.style.cursor = 'pointer';
	image.addEventListener('click', () => {
		defly.chooseSkin();
	});
	return image;
}

function drawSkinPreview(container, skin, skinId, size, color) {
	const isLoaded = (name) => state.textures[name]?.baseTexture.hasLoaded;
	const canvas = getScratchCanvas(256, 256);
	const context = canvas.getContext('2d', { willReadFrequently: true });
	context.clearRect(0, 0, 256, 256);
	context.globalCompositeOperation = 'source-over';
	if (isLoaded(skin.base)) {
		drawTexture(context, state.textures[skin.base], 256, 256);
		tintCanvas(context, color);
	}
	if (isLoaded(skin.notint)) {
		drawTexture(context, state.textures[skin.notint], 256, 256);
	}
	const bodySize = size * 0.9;
	const margin = (size * (1 - 0.9)) / 2;
	// The name may already be there.
	const name = container.firstChild;
	container.insertBefore(
		createSkinImage(
			canvas.toDataURL('image/png'),
			margin,
			margin,
			bodySize,
			bodySize,
		),
		name,
	);

	const hiddenRotors = skinsShownStanding.includes(skinId)
		? RotorVisibility.MOVING
		: RotorVisibility.STANDING;
	for (const rotor of skin.rotors) {
		if (!isLoaded(rotor.img) || parseInt(rotor.visibility) === hiddenRotors) {
			continue;
		}
		const texture = state.textures[rotor.img];
		let src;
		if (rotor.tinted) {
			context.clearRect(0, 0, 256, 256);
			context.save();
			if (rotor.size < 0) {
				context.translate(256, 0);
				context.scale(-1, 1);
			}
			drawTexture(context, texture, 256, 256);
			context.restore();
			tintCanvas(context, color);
			src = canvas.toDataURL('image/png');
		} else {
			src = textureToDataUrl(texture, 256);
		}
		const width = bodySize * Math.abs(rotor.size);
		const height = (width / texture.orig.width) * texture.orig.height;
		const image = createSkinImage(
			src,
			margin + (rotor.x * 0.9 * size) / 2 - width / 2 + bodySize / 2,
			margin + (rotor.y * 0.9 * size) / 2 - height / 2 + bodySize / 2,
			width,
			height,
		);
		if (rotor.speed > 0) {
			image.style.animation = `spinInverse ${(Math.PI * 2) / rotor.speed}s linear infinite`;
		} else if (rotor.speed < 0) {
			image.style.animation = `spin ${(Math.PI * 2) / -rotor.speed}s linear infinite`;
		}
		const nextImage =
			rotor.layer !== undefined && container.childNodes[rotor.layer];
		container.insertBefore(image, nextImage || name);
	}
}

export function htmlSkinPreview(ownerId, size, showName = false) {
	const skinId = parseInt(state.playerSkins[ownerId]) || 1;
	let skin = defaultSkins[skinId];
	if (!skin && window.location.search === '?skin-editor') {
		skin = defaultSkins[1];
	}
	const container = document.createElement('div');
	container.skinId = skinId;
	container.previewSize = size;
	container.showName = showName;
	container.style.position = 'relative';
	container.style.display = 'inline-block';
	container.style.width = `${size}px`;
	container.style.height = `${size + (showName ? 40 : 0)}px`; // leave space for name
	if (!skin) {
		container.className = 'loading';
		return container;
	}
	const color = getPlayerColor(ownerId);
	const pictures = [skin.base, skin.notint].concat(
		skin.rotors.map((rotor) => rotor.img),
	);
	// Asking for a picture loads it, so look only at those that were asked for.
	const known = pictures.every(
		(name) =>
			Object.getOwnPropertyDescriptor(state.textures, name)?.get === undefined,
	);
	if (known && whenSkinLoaded(skin, () => {})) {
		drawSkinPreview(container, skin, skinId, size, color);
	} else {
		container.className = 'loading';
		previewsToDraw.set(container, () =>
			whenSkinLoaded(skin, () => {
				container.className = '';
				drawSkinPreview(container, skin, skinId, size, color);
			}),
		);
		previewObserver.observe(container);
	}
	if (showName) {
		container.appendChild(createNameField());
	}
	return container;
}
