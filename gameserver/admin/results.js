import { el, fill, length, MODES, paint, ranking, when } from './lib.js';

paint();
const page = document.getElementById('results');
const url = location.pathname.replace(/\/$/, '');
const HEADS = {
	nickname: 'Nickname',
	dot_destroyed: 'Dots destroyed',
	kills: 'Kills',
	max_level: 'Max level',
	plays: 'Plays',
	max_area_pct: 'Highest area',
	max_score: 'Highest score',
	playtime: 'Playtime',
	kills_plays_ratio: 'Kills/plays',
	kills_minus_plays: 'Kills−plays',
};
let sort = { key: 'kills', down: true };

/** Reads CSV text; quoted fields may contain commas, quotes and line breaks. */
function parse(text) {
	const rows = [['']];
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		const row = rows.at(-1);
		if (quoted) {
			if (c !== '"') row[row.length - 1] += c;
			else if (text[i + 1] === '"') row[row.length - 1] += text[++i];
			else quoted = false;
		} else if (c === '"') quoted = true;
		else if (c === ',') row.push('');
		else if (c === '\n') rows.push(['']);
		else if (c !== '\r') row[row.length - 1] += c;
	}
	const [heads, ...lines] = rows.filter((r) => r.length > 1);
	return lines.map((l) =>
		Object.fromEntries(heads.map((h, i) => [h, l[i] ?? ''])),
	);
}
const seconds = (time) => time.split(':').reduce((sum, n) => sum * 60 + +n, 0);
const value = (row, key) =>
	key === 'nickname'
		? name(row).toLowerCase()
		: key === 'playtime'
			? seconds(row[key])
			: +row[key];
// An apostrophe keeps spreadsheets from running names as formulas.
const name = (row) => row.nickname.replace(/^'(?=[=+\-@])/, '');
const show = (row, key) =>
	key === 'nickname'
		? name(row)
		: key === 'playtime'
			? row[key]
			: key === 'max_area_pct'
				? `${+row[key]}%`
				: `${+(+row[key]).toFixed(2)}`;

function players(rows) {
	const box = el('div', { className: 'scroll' });
	const draw = () => {
		const sorted = [...rows].sort((a, b) => {
			const [x, y] = [value(a, sort.key), value(b, sort.key)];
			return (x < y ? -1 : x > y ? 1 : 0) * (sort.down ? -1 : 1);
		});
		const left = box.scrollLeft;
		box.replaceChildren(
			el(
				'table',
				{ className: 'stats' },
				el(
					'thead',
					{},
					el(
						'tr',
						{},
						Object.entries(HEADS).map(([key, title]) => {
							const on = sort.key === key;
							const pick = el(
								'button',
								{
									type: 'button',
									onclick: () => {
										sort = { key, down: on ? !sort.down : key !== 'nickname' };
										draw();
										box.querySelector('[aria-sort] button').focus();
									},
								},
								title,
								el(
									'span',
									{ ariaHidden: 'true' },
									on ? (sort.down ? '▾' : '▴') : '',
								),
							);
							return el(
								'th',
								{
									className: key === 'nickname' ? '' : 'num',
									...(on && {
										ariaSort: sort.down ? 'descending' : 'ascending',
									}),
								},
								pick,
							);
						}),
					),
				),
				el(
					'tbody',
					{},
					sorted.map((r) =>
						el(
							'tr',
							{},
							Object.keys(HEADS).map((key) =>
								el(
									'td',
									{ className: key === 'nickname' ? '' : 'num' },
									show(r, key),
								),
							),
						),
					),
				),
			),
		);
		box.scrollLeft = left;
	};
	draw();
	return box;
}

async function load() {
	const [info, table] = await Promise.all([
		fetch(`${url}.json`),
		fetch(`${url}.csv`),
	]);
	if (!info.ok || !table.ok) {
		fill(
			page,
			el('div', { className: 'head' }, el('h1', {}, 'No results yet')),
			el(
				'p',
				{ className: 'soft' },
				'They are published when the tournament is over.',
			),
		);
		return false;
	}
	const [t, rows] = [await info.json(), parse(await table.text())];
	const running = t.status !== 'finished';
	const { heads, cells } = ranking;
	const day = new Date(t.starts_at * 1000).toISOString().slice(0, 10);
	document.title = `${t.name}: results`;
	fill(
		page,
		el(
			'div',
			{ className: 'head' },
			el(
				'div',
				{},
				el('h1', {}, t.name),
				el(
					'p',
					{ className: 'soft' },
					`${MODES[t.mode]}, ${when(t.starts_at)}, ${length(t.minutes)}`,
				),
			),
			rows.length > 0 &&
				el(
					'a',
					{
						className: 'button',
						href: `${url}.csv`,
						download: `stats-${day}.csv`,
					},
					'Download CSV',
				),
		),
		t.results.length > 0 &&
			el(
				'section',
				{},
				el('h2', {}, 'Ranking'),
				el(
					'div',
					{ className: 'scroll' },
					el(
						'table',
						{},
						el(
							'thead',
							{},
							el(
								'tr',
								{},
								['Name', ...heads].map((h, i) =>
									el('th', { className: i ? 'num' : '' }, h),
								),
							),
						),
						el(
							'tbody',
							{},
							t.results.slice(0, 12).map((r) =>
								el(
									'tr',
									{},
									[r.name, ...cells(r)].map((c, i) =>
										el('td', { className: i ? 'num' : '' }, c),
									),
								),
							),
						),
					),
				),
			),
		el(
			'section',
			{},
			el('h2', {}, 'Players'),
			rows.length
				? players(rows)
				: el('p', { className: 'empty' }, 'Nobody has played.'),
		),
	);
	return running;
}
const refresh = async () => {
	if (await load().catch(() => true)) setTimeout(refresh, 10000);
};
refresh();
