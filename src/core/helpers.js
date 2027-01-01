// Small helpers for the page, texts and numbers
import { DARK_YELLOW, YELLOW } from './constants.js';

export function showElement(id) {
	document.getElementById(id).style.display = 'block';
}

export function hideElement(id) {
	document.getElementById(id).style.display = 'none';
}

// For texts that are set on every frame: writing the same text again would make the
// browser lay out that part of the page again.
export function setText(id, text) {
	const element = document.getElementById(id);
	if (element.textContent != text) {
		element.textContent = text;
	}
}

export function toggleElement(id) {
	const { style } = document.getElementById(id);
	style.display = style.display == 'block' ? 'none' : 'block';
}

export function setChecked(id, isChecked) {
	document.getElementById(id).checked = isChecked;
}

export function clamp(value, min, max) {
	return Math.min(Math.max(value, min), max);
}

export function mix(from, to, ratio) {
	return from * (1 - ratio) + to * ratio;
}

export function randomInteger(min, max) {
	return min + Math.floor(Math.random() * (max - min));
}

export function randomItem(list) {
	return list[Math.floor(Math.random() * list.length)];
}

export function pickRandom(list, count) {
	const picked = new Set();
	while (picked.size < count) {
		picked.add(Math.floor(Math.random() * list.length));
	}
	return [...picked].map((index) => list[index]);
}

export function removeItem(list, item) {
	list.splice(list.indexOf(item), 1);
}

export function escapeText(text) {
	return text
		.replace(/&/g, '&amp;')
		.replace(/>/g, '&gt;')
		.replace(/</g, '&lt;')
		.replace(/"/g, '&quot;');
}

const invisibleCharacters =
	/[\u2588\u2e3b\u534d\u5350\ufdfd\u{1242b}\u0bf5\u102a\u00AD\u200A\u200B\u200C\u200D\u200E\u200F\u2060\ufeff\u05BC\u202e\u202f\u{1f595}]/gu;

// Greek and Cyrillic letters that look like Latin ones
const lookalikes = {
	'\u0391': 'A',
	'\u0392': 'B',
	'\u0395': 'E',
	'\u0396': 'Z',
	'\u0397': 'H',
	'\u039A': 'K',
	'\u039C': 'M',
	'\u039D': 'N',
	'\u039F': 'O',
	'\u03A1': 'P',
	'\u03A4': 'T',
	'\u03A5': 'Y',
	'\u03A7': 'X',
	'\u03BF': 'o',
	'\u0405': 'S',
	'\u0410': 'A',
	'\u0412': 'B',
	'\u0415': 'E',
	'\u041A': 'K',
	'\u041C': 'M',
	'\u041D': 'H',
	'\u041E': 'O',
	'\u0420': 'P',
	'\u0421': 'C',
	'\u0422': 'T',
	'\u0425': 'X',
};

export function sanitizeText(text) {
	return text
		.replace(invisibleCharacters, '')
		.replace(/[\u0391-\u0425]/g, (letter) => lookalikes[letter] ?? letter);
}

export function toCssColor(color) {
	const red = (color >>> 16) & 0xff;
	const green = (color >>> 8) & 0xff;
	const blue = color & 0xff;
	return `rgb(${red},${green},${blue})`;
}

export function shadeColor(color, amount) {
	const target = amount < 0 ? 0 : 255;
	const strength = amount < 0 ? amount * -1 : amount;
	const red = color >> 16;
	const green = (color >> 8) & 0xff;
	const blue = color & 0xff;
	return (
		(Math.round((target - red) * strength) + red) * 65536 +
		(Math.round((target - green) * strength) + green) * 256 +
		(Math.round((target - blue) * strength) + blue)
	);
}

// Yellow is hard to see behind white text.
export function darkenYellow(color) {
	return color == YELLOW ? DARK_YELLOW : color;
}

export function formatPercent(value) {
	return value.toFixed(2).replace(/[.]?0+$/, '');
}

export function readAsText(file, done) {
	const reader = new FileReader();
	reader.onload = () => {
		done(reader.result);
	};
	reader.readAsText(file);
}

export function readAsDataUrl(file, done) {
	const reader = new FileReader();
	reader.onload = () => {
		const bytes = new Uint8Array(reader.result);
		done(`data:image/png;base64,${btoa(String.fromCharCode(...bytes))}`);
	};
	reader.readAsArrayBuffer(file);
}

export function pickFile(accept, onPicked) {
	const input = document.createElement('input');
	input.type = 'file';
	input.accept = accept;
	input.addEventListener('change', () => {
		onPicked(input.files[0]);
	});
	setTimeout(() => {
		input.click();
	}, 200);
}

export function saveAs(blob, filename) {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.rel = 'noopener';
	link.download = filename;
	link.href = url;
	setTimeout(() => link.dispatchEvent(new MouseEvent('click')), 0);
	setTimeout(() => URL.revokeObjectURL(url), 40000);
}
