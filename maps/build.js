// Turns every maps/src/<name>.js into gameserver/maps/generated/<name>.txt.
// `pnpm maps` builds all, `pnpm maps <name>...` only these. README.md has more.
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { compile, picture } from './toolkit.js';

const SRC = new URL('src/', import.meta.url);
const OUT = new URL('../gameserver/maps/generated/', import.meta.url);
const LIBRARY = new URL('../gameserver/maps/library/', import.meta.url);

mkdirSync(OUT, { recursive: true });
const all = readdirSync(SRC)
	.filter((f) => f.endsWith('.js'))
	.map((f) => f.slice(0, -3))
	.sort();
const wanted = process.argv.slice(2);
const cards = [];
let failed = wanted
	.filter((n) => !all.includes(n))
	.map((n) => {
		console.log(`✗ ${n}: there is no maps/src/${n}.js`);
		return n;
	}).length;

for (const name of all) {
	if (wanted.length && !wanted.includes(name)) continue;
	try {
		if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name))
			throw new Error(
				'use small letters, digits and single dashes in the file name',
			);
		if (existsSync(new URL(`${name}.txt`, LIBRARY)))
			throw new Error('the library already has a map with this name');
		const m = (await import(new URL(`${name}.js`, SRC))).default;
		if (!m?.shapes) throw new Error('the file must `export default map(...)`');
		const { text, drawn, problems, warnings, facts } = compile(
			m,
			`maps/src/${name}.js`,
		);
		console.log(
			`${problems.length ? '✗' : '✓'} ${name} (${m.mode}): ${facts.join(', ')}`,
		);
		for (const p of problems.slice(0, 12)) console.log(`    problem: ${p}`);
		if (problems.length > 12)
			console.log(`    and ${problems.length - 12} more problems`);
		for (const w of warnings) console.log(`    warning: ${w}`);
		cards.push(
			`<figure>${picture(m, drawn)}<figcaption><b>${name}</b> ${m.mode}, ${facts.join(', ')}${[...problems, ...warnings].map((p) => `<br><i>${p.replace(/</g, '&lt;')}</i>`).join('')}</figcaption></figure>`,
		);
		if (problems.length) failed++;
		else writeFileSync(new URL(`${name}.txt`, OUT), text);
	} catch (e) {
		failed++;
		console.log(`✗ ${name}: ${e.message}`);
	}
}

// Maps whose source is gone. Files from elsewhere stay.
for (const f of readdirSync(OUT)) {
	const file = new URL(f, OUT);
	if (
		f.endsWith('.txt') &&
		!all.includes(f.slice(0, -4)) &&
		readFileSync(file, 'utf8').startsWith('# Made from maps/src/')
	) {
		rmSync(file);
		console.log(`- ${f.slice(0, -4)}: removed, its source is gone`);
	}
}

writeFileSync(
	new URL('preview.html', import.meta.url),
	`<!doctype html><meta charset="utf-8"><title>Generated maps</title>
<style>body{font:14px system-ui;margin:16px;display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(420px,1fr))}figure{margin:0}svg{width:100%;max-height:420px}i{color:#b00020}</style>
${cards.join('\n')}\n`,
);
if (failed) {
	console.log(`\n${failed} not built. Their old files, if any, were kept.`);
	process.exitCode = 1;
}
