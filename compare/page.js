// Plays all games in both versions, each in a frame of its own, and tells compare/run.js
// what came out.

// Some games need a certain address.
const games = {
	ffa: '',
	ffadark: '',
	team: '',
	teamwalls: '',
	defuse: '',
	duel: '',
	mobile: '',
	small: '',
	organizer: '?streamTourney',
	epic: '?playEpicTourney',
	direct: '?server=localhost:1/0',
	lost: '',
	config: '#2-EU1:1/2',
	mapeditor: '?map-editor',
	mapfill: '?map-editor',
	skineditor: '?skin-editor',
};

async function play(side, { game, seed }, captureStep = -1) {
	const frame = document.createElement('iframe');
	frame.src = `/${side}-${game}-${seed}${games[game]}`;
	const isLoaded = new Promise((resolve) => (frame.onload = resolve));
	document.body.append(frame);
	await isLoaded;
	const result = structuredClone(
		await frame.contentWindow.runGame(captureStep),
	);
	frame.remove();
	return result;
}

// The first step that is not the same, or -1
function findDifference(a, b) {
	const count = Math.max(a.steps.length, b.steps.length);
	for (let i = 0; i < count; i++) {
		if (a.steps[i] !== b.steps[i]) {
			return i;
		}
	}
	return -1;
}

async function describeDifference(job, step, a, b) {
	const oldLines = (await play('old', job, step)).text?.split('\n') ?? [];
	const newLines = (await play('new', job, step)).text?.split('\n') ?? [];
	const getOnly = (lines, others) =>
		lines
			.filter((line) => !others.includes(line))
			.slice(0, 5)
			.map((line) => line.slice(0, 400));
	return {
		step,
		label: a.labels[step] ?? b.labels[step],
		old: getOnly(oldLines, newLines),
		new: getOnly(newLines, oldLines),
	};
}

const sendResult = (result) =>
	fetch('/result', { method: 'POST', body: JSON.stringify(result) });

const settings = await (await fetch('/settings')).json();
const jobs = settings.seeds.flatMap((seed) =>
	(settings.games.length ? settings.games : Object.keys(games)).map((game) => ({
		game,
		seed,
		name: seed == '0' ? game : `${game}, seed ${seed}`,
	})),
);
const results = [];

function showProgress(text) {
	document.getElementById('summary').textContent =
		`Compared with ${settings.version}: ${text}`;
	document.getElementById('games').textContent = results
		.map(({ name, stepCount, difference }) =>
			difference
				? `${name}: different from step ${difference.step} (${difference.label})`
				: `${name}: ${stepCount} steps, the same`,
		)
		.join('\n');
}

async function compareAll() {
	const startedAt = performance.now();
	// Several games side by side. Pages can disturb each other that way, so whatever
	// differs is repeated afterwards, with one page at a time.
	const waitingJobs = [...jobs];
	const unclearJobs = [];
	async function work() {
		for (let job; (job = waitingJobs.shift()); ) {
			const a = await play('old', job);
			const b = await play('new', job);
			if (findDifference(a, b) >= 0) {
				unclearJobs.push(job);
			} else {
				results.push({ name: job.name, stepCount: a.steps.length });
			}
			showProgress(`${results.length} of ${jobs.length} games`);
		}
	}
	const workerCount = Math.min(6, Math.ceil(navigator.hardwareConcurrency / 2));
	await Promise.all(Array.from({ length: workerCount }, work));

	for (const job of unclearJobs) {
		const a = await play('old', job);
		const b = await play('new', job);
		const step = findDifference(a, b);
		results.push({
			name: job.name,
			stepCount: a.steps.length,
			difference:
				step >= 0 ? await describeDifference(job, step, a, b) : undefined,
		});
		showProgress(`${results.length} of ${jobs.length} games`);
	}

	const differenceCount = results.filter((result) => result.difference).length;
	showProgress(
		differenceCount
			? `${differenceCount} games differ.`
			: 'everything is the same.',
	);
	return {
		games: results,
		repeated: unclearJobs.length,
		seconds: Math.round((performance.now() - startedAt) / 1000),
	};
}

try {
	await sendResult(await compareAll());
} catch (error) {
	showProgress(error.stack);
	await sendResult({ error: error.stack });
}
