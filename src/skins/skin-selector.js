// The popup to choose a skin and its color
import { playerColors } from '../core/constants.js';
import { toCssColor } from '../core/helpers.js';
import { state } from '../core/state.js';
import { defaultSkins } from './default-skins.js';
import skinCategoriesImport from './skin-categories.json';
import { htmlSkinPreview } from './skins.js';

const skinCategories = skinCategoriesImport.categories;

// In the home page, in the popup, and then those of the list
export let skinPreviews = [];
let selectedSkinTab = -1;

export function showSkins(isRefresh) {
	const homepageCanvas = document.getElementById('skin-homepage-canvas');
	const popupCanvas = document.getElementById('skin-popup-canvas');
	const skinList = document.getElementById('skin-list');
	if (isRefresh) {
		homepageCanvas.innerHTML = '';
		popupCanvas.innerHTML = '';
		skinList.innerHTML = '';
	}
	state.assignedColors[-1] = getSelectedColor();
	skinPreviews = [
		createSkinPreview(state.selectedSkin, 150, true),
		createSkinPreview(state.selectedSkin, 100),
	];
	homepageCanvas.appendChild(skinPreviews[0]);
	popupCanvas.appendChild(skinPreviews[1]);
	document
		.getElementById('skin-tabs')
		.replaceChildren(
			createSkinTab(-1, 'All'),
			...skinCategories.map(({ name }, i) => createSkinTab(i, name)),
		);
	const skinIds =
		selectedSkinTab == -1
			? skinCategoriesImport.all
			: skinCategories[selectedSkinTab].list;
	for (const skinId of skinIds) {
		const preview = defaultSkins[skinId]
			? createSkinPreview(skinId, 64)
			: createUnknownSkinPreview();
		skinPreviews.push(preview);
		const card = document.createElement('div');
		card.className = 'card';
		card.dataset.skin = skinId;
		card.appendChild(preview);
		card.addEventListener('click', () => {
			changeSkin(skinId);
		});
		skinList.appendChild(card);
	}
	if (!isRefresh) {
		showColors();
	}
	markSelection();
}

export function changeSkinTab(tab) {
	document.getElementById(`skin-tab-${selectedSkinTab}`).className = 'skin-tab';
	document.getElementById(`skin-tab-${tab}`).className = 'skin-tab selected';
	selectedSkinTab = tab;
	showSkins(true);
}

function createSkinTab(tab, label) {
	const element = document.createElement('div');
	element.id = `skin-tab-${tab}`;
	element.className = `skin-tab${tab == selectedSkinTab ? ' selected' : ''}`;
	element.innerHTML = label;
	element.addEventListener('click', () => {
		changeSkinTab(tab);
	});
	return element;
}

// Player -1 is the one in the home page.
function createSkinPreview(skinId, size, showName = false) {
	state.playerSkins[-1] = skinId;
	return htmlSkinPreview(-1, size, showName);
}

function createUnknownSkinPreview() {
	const preview = document.createElement('div');
	preview.innerHTML = '?';
	Object.assign(preview.style, {
		width: '64px',
		height: '64px',
		position: 'relative',
		display: 'inline-block',
		lineHeight: '64px',
		fontSize: '24px',
	});
	return preview;
}

function replaceSkinPreview(index, skinId) {
	const preview = skinPreviews[index];
	const newPreview = createSkinPreview(
		skinId,
		preview.previewSize,
		preview.showName,
	);
	if (preview.parentNode) {
		preview.parentNode.replaceChild(newPreview, preview);
		skinPreviews[index] = newPreview;
	}
}

export function getSelectedColor() {
	return playerColors[state.selectedColor >= 0 ? state.selectedColor : 0];
}

function showColors() {
	playerColors.forEach((color, i) => {
		const swatch = document.createElement('div');
		swatch.className = 'color';
		swatch.dataset.color = i;
		swatch.style.backgroundColor = toCssColor(color);
		swatch.addEventListener('click', () => {
			changeSkinColor(i);
		});
		document.getElementById('color-list').appendChild(swatch);
	});
}

// Highlights the chosen skin and color in the picker.
function markSelection() {
	for (const card of document.querySelectorAll('#skin-list .card')) {
		card.classList.toggle('selected', card.dataset.skin == state.selectedSkin);
	}
	for (const color of document.querySelectorAll('#color-list [data-color]')) {
		color.classList.toggle(
			'selected',
			color.dataset.color == state.selectedColor,
		);
	}
}

export function changeSkin(skinId) {
	state.selectedSkin = skinId;
	replaceSkinPreview(0, skinId);
	replaceSkinPreview(1, skinId);
	localStorage.setItem('playerSkin', state.selectedSkin);
	markSelection();
}

export function changeSkinColor(color) {
	state.selectedColor = color;
	state.assignedColors[-1] = getSelectedColor();
	skinPreviews.forEach(({ skinId }, i) => {
		if (skinId) {
			replaceSkinPreview(i, skinId);
		}
	});
	localStorage.setItem('playerSkinColor', state.selectedColor);
	markSelection();
}
