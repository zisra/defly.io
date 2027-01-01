// Turns the skins of this folder into what the client loads: a picture per file in
// public/assets/skins, and two lists in src/skins. `pnpm dev` and `pnpm build` run it.
// The files and how to add a skin: docs/skins.md.
import { createHash } from 'node:crypto';
import {
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';

const SKINS = new URL('./', import.meta.url);
const LISTS = new URL('../src/skins/', import.meta.url);
// Served forever from the browser's cache, as a changed picture gets a new name.
const PICTURES = new URL('../public/assets/skins/', import.meta.url);
const SHEETS = new URL('../public/img/', import.meta.url);

const readJson = (url) => JSON.parse(readFileSync(url, 'utf8'));
const { all, categories } = readJson(new URL('categories.json', SKINS));

// These come with the game's sprite sheets, which are always loaded. To change one
// of them, change the sheet.
const inSpriteSheets = new Set(
	['spritesheet9', 'spritesheet92'].flatMap((sheet) =>
		Object.keys(readJson(new URL(`${sheet}.json`, SHEETS)).frames),
	),
);

/** Finds the file of every skin: "<category>/<number>.txt" or "<category>/<number>-<name>.txt". */
function findFiles() {
	const files = new Map();
	for (const { name, skins } of categories) {
		const folder = new URL(`${encodeURIComponent(name)}/`, SKINS);
		for (const file of readdirSync(folder).filter((file) =>
			file.endsWith('.txt'),
		)) {
			const id = Number(file.match(/^(\d+)(-.+)?\.txt$/)?.[1]);
			if (!id)
				throw new Error(
					`skins/${name}/${file}: the name has to start with the number of the skin`,
				);
			if (files.has(id))
				throw new Error(
					`skins/${name}/${file}: another skin has the number ${id}, too`,
				);
			if (!skins.includes(id))
				throw new Error(
					`skins/${name}/${file}: add ${id} to "${name}" in skins/categories.json`,
				);
			files.set(id, new URL(encodeURIComponent(file), folder));
		}
		for (const id of skins) {
			if (!files.has(id))
				throw new Error(
					`skins/categories.json: there is no file for skin ${id} in skins/${name}/`,
				);
		}
	}
	for (const id of all) {
		if (!files.has(id))
			throw new Error(
				`skins/categories.json: skin ${id} is in "all", but not in a category`,
			);
	}
	return files;
}

/** The type and size of a picture: PNG from the skin editor, or lossless WebP, which is much smaller. */
function measure(name, data) {
	if (data.readUInt32BE(0) === 0x89504e47) {
		return ['png', data.readUInt32BE(16), data.readUInt32BE(20)];
	}
	if (data.toString('latin1', 8, 16) === 'WEBPVP8L') {
		const size = data.readUInt32LE(21);
		return ['webp', (size & 0x3fff) + 1, ((size >> 14) & 0x3fff) + 1];
	}
	throw new Error(`${name} is neither a PNG nor a lossless WebP`);
}

/** Saves a picture and returns its file name and size, which sprites need before it has loaded. */
function savePicture(name, dataUrl) {
	const data = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
	const [type, width, height] = measure(name, data);
	const file = `${createHash('sha256').update(data).digest('hex').slice(0, 12)}.${type}`;
	writeFileSync(new URL(file, PICTURES), data);
	return [file, width, height];
}

const files = findFiles();
rmSync(PICTURES, { recursive: true, force: true });
mkdirSync(PICTURES, { recursive: true });

const specs = {};
const images = {};
for (const id of categories.flatMap(({ skins }) => skins)) {
	const skin = readJson(files.get(id));
	specs[id] = skin.spec;
	for (const [name, picture] of Object.entries(skin.images)) {
		if (!inSpriteSheets.has(name)) images[name] = savePicture(name, picture);
	}
}

writeFileSync(new URL('skins.json', LISTS), JSON.stringify({ specs, images }));
writeFileSync(
	new URL('skin-categories.json', LISTS),
	JSON.stringify({
		all,
		categories: categories
			.filter(({ hidden }) => !hidden)
			.map(({ name, skins }) => ({ name, list: skins })),
	}),
);
