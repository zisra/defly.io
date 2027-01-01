// pnpm compare [version] [--games=ffa,team] [--seeds=0,8]
//
// Plays the same games in an older version of the client and in the one of the working
// folder, and compares everything they draw, show on the page, save and send. The
// version is anything git knows, by default the last commit. See docs/client.md.
import { execFileSync } from 'node:child_process';
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const PORT = 5199;
const project = fileURLToPath(new URL('..', import.meta.url));
// Inside of the project, so that the old version finds its packages
const oldVersion = join(project, 'node_modules/.cache/compare');

const { values: options, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		games: { type: 'string', default: '' },
		seeds: { type: 'string', default: '0' },
	},
});
const version = positionals[0] ?? 'HEAD';
const split = (text) => text.split(',').filter(Boolean);

function checkOutOldVersion() {
	const commit = execFileSync(
		'git',
		[
			'rev-parse',
			'--short',
			'--verify',
			'--end-of-options',
			`${version}^{commit}`,
		],
		{ cwd: project, encoding: 'utf8' },
	).trim();
	rmSync(oldVersion, { recursive: true, force: true });
	mkdirSync(oldVersion, { recursive: true });
	const files = execFileSync('git', ['archive', commit, 'src', 'index.html'], {
		cwd: project,
		maxBuffer: 2 ** 30,
	});
	execFileSync('tar', ['-x', '-C', oldVersion], { input: files });
	// Made by skins/build.js and not in git. Until January 2027, they were in src/ itself.
	const lists = existsSync(join(oldVersion, 'src/skins')) ? 'src/skins' : 'src';
	copyFileSync(
		join(project, 'src/skins/skins.json'),
		join(oldVersion, lists, 'skins.json'),
	);
	// The tab "All" used to be "single" and then the Harp skins.
	const skins = JSON.parse(
		readFileSync(join(project, 'src/skins/skin-categories.json'), 'utf8'),
	);
	const harp = skins.categories.find(({ name }) => name == 'Harp')?.list ?? [];
	skins.single = skins.all.filter((id) => !harp.includes(id));
	writeFileSync(
		join(oldVersion, lists, 'skin-categories.json'),
		JSON.stringify(skins),
	);
	return commit;
}

// esbuild comes with Vite.
const vite = createRequire(import.meta.url).resolve('vite/package.json');
const esbuild = createRequire(vite)('esbuild');

async function bundle(folder) {
	const source = join(folder, 'src');
	const shims = join(source, 'node-shims.js');
	// Until January 2027, the client was one file.
	const entry = existsSync(join(source, 'main.js')) ? 'main.js' : 'scripts.js';
	const result = await esbuild.build({
		stdin: {
			contents: `import 'virtual:watch-pixi'; import './${entry}';`,
			resolveDir: source,
		},
		bundle: true,
		write: false,
		format: 'iife',
		logLevel: 'warning',
		define: {
			global: 'globalThis',
			'import.meta.env.BASE_URL': '"/"',
			// The browser does not allow to replace these.
			'window.location.reload': '__reload',
			'document.location.reload': '__reload',
		},
		alias: { url: shims, path: shims },
		plugins: [
			{
				name: 'watch-pixi',
				setup({ onResolve, onLoad }) {
					onResolve({ filter: /^virtual:watch-pixi$/ }, ({ path }) => ({
						path,
						namespace: 'compare',
					}));
					onLoad({ filter: /.*/, namespace: 'compare' }, () => ({
						contents: `import * as PIXI from 'pixi.js'; window.watchPixi(PIXI);`,
						resolveDir: source,
					}));
				},
			},
		],
	});
	return result.outputFiles[0].text;
}

const types = {
	'.css': 'text/css',
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.webp': 'image/webp',
};

// The page of the client, with the pretended browser in front. Its address has no folder,
// because the client asks for "img/…".
function getGamePage(side, game, seed) {
	const comparison = JSON.stringify({ game, seed: Number(seed) });
	return readFileSync(join(folders[side], 'index.html'), 'utf8')
		.replace('./src/styles.css', `/${side}/src/styles.css`)
		.replace(
			'<head>',
			`<head><base href="/"><script>window.comparison = ${comparison};</script>` +
				'<script src="/compare/browser.js"></script><script src="/compare/games.js"></script>',
		)
		.replace(
			/<script src="\.\/src\/(main|scripts)\.js".*<\/script>/,
			`<script src="/${side}/client.js" defer></script>`,
		);
}

function findFile(path) {
	const [, first, ...rest] = path.split('/');
	const folder =
		first == 'compare'
			? join(project, 'compare')
			: first in folders
				? folders[first]
				: join(project, 'public', first);
	const file = normalize(join(folder, ...rest));
	return file.startsWith(project.replace(/[\\/]$/, '') + sep) &&
		extname(file) &&
		existsSync(file)
		? file
		: undefined;
}

function respond(request, response) {
	const path = decodeURIComponent(
		new URL(request.url, 'http://localhost').pathname,
	);
	const send = (body, type) => {
		response.writeHead(200, {
			'content-type': type,
			'cache-control': 'no-store',
		});
		response.end(body);
	};
	if (request.method == 'POST' && path == '/result') {
		let body = '';
		request.on('data', (part) => (body += part));
		request.on('end', () => {
			send('', 'text/plain');
			report(JSON.parse(body));
		});
		return;
	}
	const game = /^\/(old|new)-(\w+)-(\d+)$/.exec(path);
	const script = /^\/(old|new)\/client\.js$/.exec(path);
	if (path == '/') {
		send(readFileSync(join(project, 'compare/page.html')), types['.html']);
	} else if (path == '/settings') {
		const settings = {
			version: commit,
			games: split(options.games),
			seeds: split(options.seeds),
		};
		send(JSON.stringify(settings), types['.json']);
	} else if (game) {
		send(getGamePage(...game.slice(1)), types['.html']);
	} else if (script) {
		send(clients[script[1]], types['.js']);
	} else {
		const file = findFile(path);
		if (file) {
			send(
				readFileSync(file),
				types[extname(file)] ?? 'application/octet-stream',
			);
		} else {
			response.writeHead(404).end();
		}
	}
}

function report({ error, games = [], repeated, seconds }) {
	if (error) {
		console.log(`\nA game stopped: ${error}`);
		finish(2);
		return;
	}
	let steps = 0;
	const different = games.filter((game) => game.difference);
	for (const { name, stepCount, difference } of games) {
		steps += stepCount;
		if (!difference) {
			continue;
		}
		console.log(
			`\n${name} differs from step ${difference.step} ("${difference.label}"):`,
		);
		difference.old.forEach((line) => console.log(`  - ${line}`));
		difference.new.forEach((line) => console.log(`  + ${line}`));
	}
	console.log(
		`\n${games.length - different.length} of ${games.length} games are the same, ` +
			`${steps} steps in ${seconds} s.` +
			(repeated ? ` ${repeated} had to be repeated alone.` : ''),
	);
	finish(different.length ? 1 : 0);
}

function finish(exitCode) {
	server.close();
	server.closeAllConnections();
	process.exitCode = exitCode;
}

const commit = checkOutOldVersion();
const folders = { old: oldVersion, new: project };
const [oldClient, newClient] = await Promise.all([
	bundle(folders.old),
	bundle(folders.new),
]);
const clients = { old: oldClient, new: newClient };
const server = http.createServer(respond).listen(PORT, '127.0.0.1', () => {
	console.log(
		`Comparing with ${commit}. Open http://localhost:${PORT} in a browser.`,
	);
});
