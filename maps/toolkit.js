// Describes maps in a few lines. README.md explains how to use it.
//
// There are two layers:
//   Primitives, all under `m.raw`: single towers, lines and areas. They go into the
//   map file exactly as written.
//   Abstractions, everything else: shapes (`rect`, `ring`, `maze`, ...) that are lists
//   of points, and `m.block`, `m.wall`, ... that put them on the map. They follow the
//   symmetry, share towers and merge where they meet.
//
// (0, 0) is the middle of the field, x grows to the right and y down. Angles are
// in degrees, clockwise.

const RAD = Math.PI / 180;
const HELICOPTER = 0.68; // Radius.
const WALL = 0.3; // Half the width of a wall.
const SPAWN = 9; // Side of a spawn area.
const BOMB = 6; // Radius of a bomb spot.
const HILL_ROOM = 6; // Free space around the goal of King of the Hill, to surround it.
const EXCEPTIONS = ['closed', 'outside', 'towers'];
const MODES = ['ffa', 'team', 'duel', 'defuse'];
const TEAMS = [
	'Blue',
	'Red',
	'Dark Green',
	'Orange',
	'Purple',
	'Sky Blue',
	'Green',
	'Pink',
	'Yellow',
	'Rose',
	'Lime',
	'Turquoise',
];

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const turn = ([x, y], deg, [cx, cy] = [0, 0]) => {
	const [s, c] = [Math.sin(deg * RAD), Math.cos(deg * RAD)];
	return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};
const show = ([x, y]) => `(${+x.toFixed(1)}, ${+y.toFixed(1)})`;

// ---- abstractions: shapes ----

/** A rectangle around (x, y). `cut` takes off the corners. */
export function rect(x, y, w, h, { angle = 0, cut = 0 } = {}) {
	const [a, b] = [w / 2, h / 2];
	const points =
		cut > 0
			? [
					[-a + cut, -b],
					[a - cut, -b],
					[a, -b + cut],
					[a, b - cut],
					[a - cut, b],
					[-a + cut, b],
					[-a, b - cut],
					[-a, -b + cut],
				]
			: [
					[-a, -b],
					[a, -b],
					[a, b],
					[-a, b],
				];
	return points.map((p) => turn([p[0] + x, p[1] + y], angle, [x, y]));
}

/** A regular shape: 3 sides make a triangle, 12 nearly a circle. The first corner is on the right. */
export function ngon(x, y, r, sides, { angle = 0 } = {}) {
	return Array.from({ length: sides }, (_, i) =>
		turn([x + r, y], angle + (i * 360) / sides, [x, y]),
	);
}

export function star(x, y, r, inner, tips, { angle = 0 } = {}) {
	return Array.from({ length: tips * 2 }, (_, i) =>
		turn([x + (i % 2 ? inner : r), y], angle + (i * 180) / tips, [x, y]),
	);
}

/** An uneven rock. The same seed always makes the same one. */
export function rock(x, y, r, { seed = 1, corners = 9, rough = 0.3 } = {}) {
	const next = random(seed);
	return Array.from({ length: corners }, (_, i) =>
		turn(
			[x + r * (1 - rough * next()), y],
			((i + next() * 0.5) * 360) / corners,
			[x, y],
		),
	);
}

/** An open line along a circle, for `m.wall` and `bar`. More `steps` make it rounder. */
export function arc(x, y, r, from, to, { steps } = {}) {
	const n =
		steps ??
		Math.max(
			2,
			Math.ceil((Math.abs(to - from) * RAD * r) / Math.max(4, r / 4)),
		);
	return Array.from({ length: n + 1 }, (_, i) =>
		turn([x + r, y], from + ((to - from) * i) / n, [x, y]),
	);
}

/** A smooth open line through these points. */
export function curve(points, { steps = 5 } = {}) {
	const out = [];
	for (let i = 0; i + 1 < points.length; i++) {
		const [a, b, c, d] = [
			points[i - 1] ?? points[i],
			points[i],
			points[i + 1],
			points[i + 2] ?? points[i + 1],
		];
		for (let k = 0; k < steps; k++) {
			const t = k / steps;
			out.push(
				[0, 1].map(
					(j) =>
						0.5 *
						(2 * b[j] +
							(c[j] - a[j]) * t +
							(2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
							(3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3),
				),
			);
		}
	}
	return [...out, points.at(-1)];
}

/**
 * Makes an open line `thick`, for `m.block`. `taper` narrows it to a point at both ends,
 * like a leaf or a crescent.
 */
export function bar(points, thick, { taper = false } = {}) {
	const width = (i) =>
		taper ? thick * Math.sin((Math.PI * i) / (points.length - 1)) : thick;
	const unit = (a, b) => [
		(b[0] - a[0]) / dist(a, b),
		(b[1] - a[1]) / dist(a, b),
	];
	const side = points.map((p, i) => {
		const before = i > 0 ? unit(points[i - 1], p) : unit(p, points[i + 1]);
		const after = i + 1 < points.length ? unit(p, points[i + 1]) : before;
		const n = [-(before[1] + after[1]), before[0] + after[0]];
		const k =
			width(i) / Math.max(0.5, n[0] * -before[1] + n[1] * before[0]) / 2;
		return [n[0] * k, n[1] * k];
	});
	const back = points
		.map((p, i) => [p[0] - side[i][0], p[1] - side[i][1]])
		.reverse();
	return [
		...points.map((p, i) => [p[0] + side[i][0], p[1] + side[i][1]]),
		...(taper ? back.slice(1, -1) : back),
	];
}

/** A thick ring in pieces, with `gaps` openings that are `gap` wide. The first opening is on the right. */
export function ring(x, y, r, thick, { gaps = 4, gap = 10, angle = 0 } = {}) {
	const half = Math.asin(Math.min(0.99, gap / 2 / (r - thick / 2))) / RAD;
	return Array.from({ length: gaps }, (_, i) =>
		bar(
			arc(
				x,
				y,
				r,
				angle + (i * 360) / gaps + half,
				angle + ((i + 1) * 360) / gaps - half,
			),
			thick,
		),
	);
}

/** Moves, turns, mirrors or resizes a shape, or a list of shapes. */
export function place(
	shape,
	{ x = 0, y = 0, angle = 0, scale = 1, flip = false } = {},
) {
	if (Array.isArray(shape[0][0]))
		return shape.map((s) => place(s, { x, y, angle, scale, flip }));
	return shape.map(([a, b]) => {
		const [c, d] = turn([a * scale * (flip ? -1 : 1), b * scale], angle);
		return [c + x, d + y];
	});
}

/** `count` copies of a shape, or a list of shapes, turned around the middle. */
export function around(count, shape, { angle = 0 } = {}) {
	const parts = Array.isArray(shape[0][0]) ? shape : [shape];
	return Array.from({ length: count }, (_, i) =>
		place(parts, { angle: angle + (i * 360) / count }),
	).flat();
}

/**
 * The inner walls of a maze, for `m.wall`, or `bar` for thick ones. The outside stays
 * open. `loops` is the share of dead ends that get a second way, from 0 to 1.
 */
export function maze(x, y, w, h, { cell = 12, seed = 1, loops = 0.3 } = {}) {
	const [cols, rows] = [
		Math.max(1, Math.round(w / cell)),
		Math.max(1, Math.round(h / cell)),
	];
	const next = random(seed);
	const been = new Set([0]);
	const open = new Set();
	const key = (a, b) => `${Math.min(a, b)} ${Math.max(a, b)}`;
	const around = (c) =>
		[
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		]
			.map(([dx, dy]) => [(c % cols) + dx, Math.floor(c / cols) + dy])
			.filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows)
			.map(([a, b]) => b * cols + a);
	for (const path = [0]; path.length; ) {
		const c = path.at(-1);
		const ways = around(c).filter((n) => !been.has(n));
		if (!ways.length) {
			path.pop();
			continue;
		}
		const n = ways[Math.floor(next() * ways.length)];
		been.add(n);
		open.add(key(c, n));
		path.push(n);
	}
	for (let c = 0; c < cols * rows; c++) {
		const shut = around(c).filter((n) => !open.has(key(c, n)));
		if (around(c).length - shut.length === 1 && shut.length && next() < loops)
			open.add(key(c, shut[Math.floor(next() * shut.length)]));
	}
	// Walls between closed neighbours, joined to long lines.
	const [cw, ch] = [w / cols, h / rows];
	const at = (a, b) => [x - w / 2 + a * cw, y - h / 2 + b * ch];
	const out = [];
	const run = (count, shut, line) => {
		for (let i = 0, from = -1; i <= count; i++) {
			const on = i < count && shut(i);
			if (on && from < 0) from = i;
			if (!on && from >= 0) {
				out.push(line(from, i));
				from = -1;
			}
		}
	};
	for (let a = 1; a < cols; a++)
		run(
			rows,
			(b) => !open.has(key(b * cols + a - 1, b * cols + a)),
			(b, c) => [at(a, b), at(a, c)],
		);
	for (let b = 1; b < rows; b++)
		run(
			cols,
			(a) => !open.has(key((b - 1) * cols + a, b * cols + a)),
			(a, c) => [at(a, b), at(c, b)],
		);
	return out;
}

/**
 * A natural cave: `space` is the outline of its open part and `pillars` the rocks left
 * inside. Cut the space out of a block, then put the pillars back.
 */
export function cave(x, y, w, h, { cell = 8, seed = 1, fill = 0.44 } = {}) {
	const [cols, rows] = [Math.round(w / cell), Math.round(h / cell)];
	const next = random(seed);
	const solid = (g, a, b) =>
		a < 1 || b < 1 || a >= cols - 1 || b >= rows - 1 ? 1 : g[b * cols + a];
	let grid = Array.from({ length: cols * rows }, () => +(next() < fill));
	for (let round = 0; round < 4; round++) {
		grid = grid.map((_, i) => {
			let n = 0;
			for (let dy = -1; dy <= 1; dy++)
				for (let dx = -1; dx <= 1; dx++)
					n += solid(grid, (i % cols) + dx, Math.floor(i / cols) + dy);
			return +(n >= 5);
		});
	}
	grid = grid.map((_, i) => solid(grid, i % cols, Math.floor(i / cols)));
	// Only the largest hall stays open.
	let hall = [];
	const been = new Set();
	grid.forEach((v, i) => {
		if (v || been.has(i)) return;
		const all = [i];
		been.add(i);
		for (const c of all)
			for (const n of [c - 1, c + 1, c - cols, c + cols])
				if (!grid[n] && !been.has(n)) {
					been.add(n);
					all.push(n);
				}
		if (all.length > hall.length) hall = all;
	});
	if (!hall.length)
		throw new Error(
			'this cave has no open space; use a smaller fill or another seed',
		);
	const free = new Set(hall);
	// Follows the edge between open and solid, from the middle of one side to the next.
	const ways = new Map();
	for (const c of hall) {
		const [a, b] = [c % cols, Math.floor(c / cols)];
		if (!free.has(c - cols)) ways.set(`${a} ${b} 0`, [a + 1, b]);
		if (!free.has(c + 1)) ways.set(`${a + 1} ${b} 1`, [a + 1, b + 1]);
		if (!free.has(c + cols)) ways.set(`${a + 1} ${b + 1} 2`, [a, b + 1]);
		if (!free.has(c - 1)) ways.set(`${a} ${b + 1} 3`, [a, b]);
	}
	const loops = [];
	while (ways.size) {
		let [k, to] = ways.entries().next().value;
		const loop = [];
		while (to) {
			ways.delete(k);
			const [a, b, d] = k.split(' ').map(Number);
			loop.push([
				x - w / 2 + ((a + to[0]) / 2) * (w / cols),
				y - h / 2 + ((b + to[1]) / 2) * (h / rows),
			]);
			// Turning towards the open side first keeps halls that meet at a corner apart.
			k = [1, 0, 3]
				.map((t) => `${to[0]} ${to[1]} ${(d + t) % 4}`)
				.find((n) => ways.has(n));
			to = k && ways.get(k);
		}
		// Leaves out points in the middle of straight parts.
		loops.push(
			loop.filter((q, i) => {
				const [o, n] = [loop.at(i - 1), loop[(i + 1) % loop.length]];
				return (
					Math.abs(
						(q[0] - o[0]) * (n[1] - q[1]) - (q[1] - o[1]) * (n[0] - q[0]),
					) > 1e-6
				);
			}),
		);
	}
	loops.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
	return { space: loops[0], pillars: loops.slice(1) };
}

/** Random numbers from 0 to 1 that are the same on every run. */
export function random(seed) {
	let a = Math.imul(seed + 1, 0x9e3779b9) >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = Math.imul(a ^ (a >>> 15), a | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// ---- geometry ----

const pairs = (s) =>
	(s.closed ? s.points : s.points.slice(0, -1)).map((p, i) => [
		p,
		s.points[(i + 1) % s.points.length],
	]);
const area = (p) =>
	p.reduce(
		(sum, a, i) =>
			sum + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1],
		0,
	) / 2;
function inside([x, y], poly) {
	let odd = false;
	poly.forEach((a, i) => {
		const b = poly[(i + 1) % poly.length];
		if (
			a[1] > y !== b[1] > y &&
			x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
		)
			odd = !odd;
	});
	return odd;
}
/** The nearest place on a line, from 0 (start) to 1 (end), and the distance to it. */
function near(p, a, b) {
	const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
	const t = Math.min(
		1,
		Math.max(
			0,
			((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1),
		),
	);
	return [t, dist(p, [a[0] + dx * t, a[1] + dy * t])];
}
/** Where two lines cross, or nothing. */
function cross([a, b], [c, d]) {
	const [r, s, q] = [
		[b[0] - a[0], b[1] - a[1]],
		[d[0] - c[0], d[1] - c[1]],
		[c[0] - a[0], c[1] - a[1]],
	];
	const k = r[0] * s[1] - r[1] * s[0];
	if (Math.abs(k) < 1e-9) return null;
	const [t, u] = [
		(q[0] * s[1] - q[1] * s[0]) / k,
		(q[0] * r[1] - q[1] * r[0]) / k,
	];
	return t >= 0 && t <= 1 && u >= 0 && u <= 1
		? [a[0] + r[0] * t, a[1] + r[1] * t]
		: null;
}
function apart(s, o) {
	if (
		(s.closed && inside(o.points[0], s.points)) ||
		(o.closed && inside(s.points[0], o.points))
	)
		return 0;
	let best = Infinity;
	for (const e of pairs(s)) {
		for (const f of pairs(o)) {
			if (cross(e, f)) return 0;
			best = Math.min(
				best,
				near(e[0], ...f)[1],
				near(e[1], ...f)[1],
				near(f[0], ...e)[1],
				near(f[1], ...e)[1],
			);
		}
	}
	return best;
}

// ---- the map ----

/** What a symmetry does to a point, one function per copy. */
function copies(symmetry) {
	const x = ([a, b]) => [-a, b];
	const y = ([a, b]) => [a, -b];
	const same = (p) => p;
	const named = {
		none: [same],
		mirror: [same, x],
		flip: [same, y],
		both: [same, x, y, (p) => x(y(p))],
	};
	if (named[symmetry]) return named[symmetry];
	if (Number.isInteger(symmetry) && symmetry > 0 && symmetry <= 12)
		return Array.from(
			{ length: symmetry },
			(_, i) => (p) => turn(p, (i * 360) / symmetry),
		);
	throw new Error(
		`unknown symmetry "${symmetry}": use none, mirror, flip, both or a number of turns`,
	);
}

/**
 * The primitives. Each call is one line of the map file: no symmetry, no shared or
 * added towers, no merging. `team` 0 is gray.
 */
class Raw {
	dots = [];
	lines = [];
	areas = [];

	/** A single tower. Returns it, for `line` and `area`. */
	dot(x, y, { team = 0 } = {}) {
		if (![x, y].every(Number.isFinite))
			throw new Error(`not a place for a tower: ${x}, ${y}`);
		if (!(Number.isInteger(team) && team >= 0 && team <= 12))
			throw new Error(`there is no team ${team}`);
		const d = { p: [x, y], team };
		this.dots.push(d);
		return d;
	}
	/** A line between two towers. It belongs to the team of the first one if you name none. */
	line(a, b, { team = a?.team } = {}) {
		this.#known([a, b]);
		if (a === b) throw new Error('a line needs two different towers');
		const l = { a, b, team };
		this.lines.push(l);
		return l;
	}
	/** Fills the area between towers, in the color of the first one. Lines that are missing get added. */
	area(towers) {
		if (!(towers?.length >= 3))
			throw new Error('an area needs at least three towers');
		this.#known(towers);
		towers.forEach((a, i) => {
			const b = towers[(i + 1) % towers.length];
			if (
				!this.lines.some(
					(l) => (l.a === a && l.b === b) || (l.a === b && l.b === a),
				)
			)
				this.line(a, b);
		});
		const z = { towers, team: towers[0].team };
		this.areas.push(z);
		return z;
	}
	#known(towers) {
		if (!towers.every((t) => this.dots.includes(t)))
			throw new Error('use towers made by m.raw.dot');
	}
}

class Sketch {
	constructor(o) {
		const {
			mode,
			width,
			height = width,
			shape = 'square',
			symmetry = 'none',
			allow = [],
		} = o;
		if (!MODES.includes(mode))
			throw new Error(`mode must be one of ${MODES.join(', ')}`);
		if (!['square', 'hexagon', 'circle'].includes(shape))
			throw new Error('shape must be square, hexagon or circle');
		if (!(width >= 20 && width <= 5000 && height >= 20 && height <= 5000))
			throw new Error('width and height must be between 20 and 5000');
		Object.assign(this, {
			mode,
			shape,
			width,
			height:
				shape === 'square'
					? height
					: shape === 'circle'
						? width
						: (width * Math.sqrt(3)) / 2,
		});
		const unknown = allow.find((a) => !EXCEPTIONS.includes(a));
		if (unknown)
			throw new Error(`allow knows ${EXCEPTIONS.join(', ')}, not "${unknown}"`);
		this.allow = new Set(allow);
		this.raw = new Raw();
		this.copies = copies(symmetry);
		this.frame = (p) => p;
		this.shapes = [];
		this.spawns = [];
		this.bombs = [];
		this.koth = null;
	}

	/** Solid gray: nobody gets in, bullets bounce off. Blocks that meet become one. */
	block(shape) {
		return this.#put(shape, true, true, 0);
	}
	/** Takes this shape out of the blocks drawn before. */
	cut(shape) {
		return this.#put(shape, true, true, 0, true);
	}
	/** A thin wall along these points. `closed` joins the ends. Every copy of a team's wall belongs to the next team. */
	wall(points, { closed = false, team = 0 } = {}) {
		return this.#put(points, closed, false, team);
	}
	/** Land that a team owns from the start, and where it spawns. Every copy belongs to the next team. */
	base(shape, { team = 1 } = {}) {
		return this.#put(shape, true, true, team);
	}
	/** Where a team starts in 1v1 and Defuse. Every copy belongs to the next team. */
	spawn(x, y, { team = 1 } = {}) {
		this.copies.forEach((f, i) =>
			this.spawns.push({ p: f(this.frame([x, y])), team: team + i }),
		);
		return this;
	}
	/** A bomb spot. A map has two. */
	bomb(x, y) {
		for (const f of this.copies) {
			const p = f(this.frame([x, y]));
			if (!this.bombs.some((b) => dist(b, p) < 0.1)) this.bombs.push(p);
		}
		return this;
	}
	/**
	 * The goal of King of the Hill, which teams try to surround: a block with a tower in
	 * the middle. The map file marks a rectangle around it, and the game turns all gray
	 * towers in there gold. There is only one, whatever the symmetry.
	 */
	hill(shape = rect(0, 0, 4, 4)) {
		if (this.koth) throw new Error('there can only be one hill');
		const points = shape.map(this.frame);
		const middle = [0, 1].map(
			(k) => points.reduce((n, p) => n + p[k], 0) / points.length,
		);
		const turns = pairs({ points, closed: true }).map(([a, b]) =>
			Math.sign(area([middle, a, b])),
		);
		if (points.length < 3 || !turns[0] || turns.some((t) => t !== turns[0]))
			throw new Error(
				'every corner of the hill must be visible from its middle',
			);
		const center = this.raw.dot(...middle);
		const corners = points.map((p) => this.raw.dot(...p));
		corners.forEach((c, i) =>
			this.raw.area([c, corners[(i + 1) % corners.length], center]),
		);
		const [xs, ys] = [0, 1].map((k) => points.map((p) => p[k]));
		this.koth = {
			points,
			towers: [center, ...corners],
			x0: Math.min(...xs) - 0.5,
			y0: Math.min(...ys) - 0.5,
			x1: Math.max(...xs) + 0.5,
			y1: Math.max(...ys) + 0.5,
		};
		return this;
	}
	/** Draws a piece somewhere else: moved, turned, mirrored or resized. Pieces can contain pieces. */
	at(options, draw) {
		const { frame } = this;
		this.frame = (p) => frame(place([p], options)[0]);
		try {
			draw(this);
		} finally {
			this.frame = frame;
		}
		return this;
	}
	/** Draws without the symmetry. */
	once(draw) {
		const all = this.copies;
		this.copies = copies('none');
		try {
			draw(this);
		} finally {
			this.copies = all;
		}
		return this;
	}
	/**
	 * Places up to `count` blocks at random, at least `gap` away from everything drawn
	 * before. `make(x, y, next)` returns the shape; `next()` is a random number. Places
	 * are on the whole field, also inside of `at`.
	 */
	scatter({ count, gap = 8, seed = 1 }, make) {
		const next = random(seed);
		for (
			let tries = 0, placed = 0;
			placed < count && tries < count * 60;
			tries++
		) {
			const points = make(
				(next() - 0.5) * this.width,
				(next() - 0.5) * this.height,
				next,
			);
			const all = this.#spread(points, true, true, 0);
			const keep = [
				...this.spawns.map((s) => ({
					closed: true,
					points: rect(...s.p, SPAWN, SPAWN),
				})),
				...this.bombs.map((b) => ({
					closed: true,
					points: ngon(...b, BOMB, 12),
				})),
				...(this.koth ? [{ closed: true, points: this.koth.points }] : []),
				...this.shapes,
			];
			const fits = all.every(
				(s, i) =>
					s.points.every((p) => this.margin(p) >= gap) &&
					keep.every((o) => apart(s, o) >= gap) &&
					all.every((o, j) => j <= i || apart(s, o) >= gap),
			);
			if (!fits) continue;
			this.shapes.push(...all);
			placed++;
		}
		return this;
	}

	/** Distance to the edge of the field, negative outside. */
	margin([x, y]) {
		if (this.shape === 'circle') return this.width / 2 - Math.hypot(x, y);
		if (this.shape === 'square')
			return Math.min(
				this.width / 2 - Math.abs(x),
				this.height / 2 - Math.abs(y),
			);
		return Math.min(
			...[30, 90, 150].map(
				(a) =>
					this.height / 2 -
					Math.abs(x * Math.cos(a * RAD) + y * Math.sin(a * RAD)),
			),
		);
	}

	#spread(points, closed, solid, team, cut = false) {
		const seen = new Set();
		const out = [];
		this.copies.forEach((f, i) => {
			const p = points
				.map(f)
				.map(([x, y]) => [
					Math.round(x * 100) / 100 + 0,
					Math.round(y * 100) / 100 + 0,
				]);
			const key = p.map(String).sort().join(' ');
			if (!seen.has(key))
				out.push({ points: p, closed, solid, cut, team: team && team + i });
			seen.add(key);
		});
		return out;
	}
	#put(shape, closed, solid, team, cut) {
		const parts = Array.isArray(shape?.[0]?.[0]) ? shape : [shape];
		for (const points of parts) {
			const good =
				Array.isArray(points) &&
				points.length >= (closed ? 3 : 2) &&
				points.every((p) => p?.length === 2 && p.every(Number.isFinite));
			if (!good)
				throw new Error(
					`not a list of points: ${JSON.stringify(points)?.slice(0, 80)}`,
				);
			this.shapes.push(
				...this.#spread(points.map(this.frame), closed, solid, team, cut),
			);
		}
		return this;
	}
}

/** Describes a map. `draw` gets the map and puts everything on it. */
export function map(options, draw) {
	const m = new Sketch(options);
	draw(m);
	return m;
}

// ---- files ----

/** Turns a map into the text of a map file. Lists problems that make it unplayable, and warnings. */
export function compile(m, from) {
	const [problems, warnings] = [[], []];
	const report = (exception, text) =>
		(m.allow.has(exception) ? warnings : problems).push(text);
	const { shapes, raw } = m;
	const bases = shapes.filter((s) => s.solid && s.team);
	const what = (s) =>
		`the ${s.team ? `${s.solid ? 'base' : 'wall'} of team ${s.team}` : s.cut ? 'cut' : s.solid ? 'block' : 'wall'} at ${show(s.points[0])}`;
	/** Whether a place is gray: the last block or cut there decides. */
	const boxes = shapes
		.filter((s) => s.solid && !s.team)
		.map((s) => ({
			s,
			x0: Math.min(...s.points.map((p) => p[0])),
			x1: Math.max(...s.points.map((p) => p[0])),
		}))
		.reverse();
	const gray = (p) => {
		const top = boxes.find(
			(b) => p[0] >= b.x0 && p[0] <= b.x1 && inside(p, b.s.points),
		);
		return !!top && !top.s.cut;
	};

	for (const s of shapes) {
		const out = !s.cut && s.points.find((p) => m.margin(p) < -0.05);
		if (out) report('outside', `${what(s)} leaves the field at ${show(out)}`);
	}
	for (const d of raw.dots)
		if (m.margin(d.p) < -0.05)
			report(
				'outside',
				`the raw tower at ${show(d.p)} is outside of the field`,
			);

	// Splits lines wherever they meet, so that they share a tower.
	const edges = shapes.flatMap((s) =>
		pairs(s).map(([a, b]) => ({ s, a, b, cuts: [a, b] })),
	);
	for (let i = 0; i < edges.length; i++) {
		const e = edges[i];
		if (dist(e.a, e.b) < 0.5)
			problems.push(
				`${what(e.s)} has two corners at nearly the same place, ${show(e.a)}`,
			);
		for (let j = i + 1; j < edges.length; j++) {
			const f = edges[j];
			if (
				Math.max(e.a[0], e.b[0]) < Math.min(f.a[0], f.b[0]) - 0.1 ||
				Math.max(f.a[0], f.b[0]) < Math.min(e.a[0], e.b[0]) - 0.1 ||
				Math.max(e.a[1], e.b[1]) < Math.min(f.a[1], f.b[1]) - 0.1 ||
				Math.max(f.a[1], f.b[1]) < Math.min(e.a[1], e.b[1]) - 0.1
			)
				continue;
			const touch = [
				[e.a, f],
				[e.b, f],
				[f.a, e],
				[f.b, e],
			].filter(([p, o]) => near(p, o.a, o.b)[1] < 0.05);
			const at = touch.length
				? touch.map((t) => t[0])
				: [cross([e.a, e.b], [f.a, f.b])].filter(Boolean);
			if (e.s === f.s && e.s.solid && at.length && !touch.length)
				problems.push(`${what(e.s)} crosses itself at ${show(at[0])}`);
			if (at.length && e.s.team !== f.s.team && !e.s.cut && !f.s.cut)
				problems.push(`${what(e.s)} touches ${what(f.s)}; leave a gap`);
			e.cuts.push(...at);
			f.cuts.push(...at);
		}
	}

	const dots = [];
	const cells = new Map();
	const add = (p, team) => {
		const d = { id: dots.length + 1, p, team };
		dots.push(d);
		const key = `${Math.round(p[0])} ${Math.round(p[1])}`;
		cells.set(key, [...(cells.get(key) ?? []), d]);
		return d.id;
	};
	const dot = (p, team) => {
		for (const dx of [0, -1, 1])
			for (const dy of [0, -1, 1]) {
				const found = cells
					.get(`${Math.round(p[0]) + dx} ${Math.round(p[1]) + dy}`)
					?.find((d) => d.team === team && dist(d.p, p) < 0.08);
				if (found) return found.id;
			}
		return add(p, team);
	};
	const ids = new Map(raw.dots.map((d) => [d, add(d.p, d.team)]));
	const at = (id) => dots[id - 1].p;
	const lines = new Map(); // By their towers, so that none is there twice.
	const link = (a, b, team) =>
		lines.set(a < b ? `${a} ${b}` : `${b} ${a}`, { a, b, team });
	const areas = raw.areas.map((z) => ({
		ids: z.towers.map((d) => ids.get(d)),
		team: z.team,
	}));

	const border = new Map(); // The edge of the gray parts.
	const paths = new Map(bases.map((s) => [s, []]));
	for (const e of edges) {
		const cuts = e.cuts
			.map((p) => [near(p, e.a, e.b)[0], p])
			.sort((a, b) => a[0] - b[0])
			.map((c) => c[1]);
		const long = dist(e.a, e.b) || 1;
		const side = [
			(-(e.b[1] - e.a[1]) / long) * 0.02,
			((e.b[0] - e.a[0]) / long) * 0.02,
		];
		for (let i = 0; i + 1 < cuts.length; i++) {
			const [p, q] = [cuts[i], cuts[i + 1]];
			if (dist(p, q) < 1e-6) continue;
			const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
			const [left, right] = [
				gray([c[0] + side[0], c[1] + side[1]]),
				gray([c[0] - side[0], c[1] - side[1]]),
			];
			const base = bases.find(
				(s) =>
					s !== e.s &&
					!e.s.cut &&
					(e.s.solid || e.s.team !== s.team) &&
					inside(c, s.points) &&
					pairs(s).every((f) => near(c, ...f)[1] > 0.05),
			);
			if (base) problems.push(`${what(e.s)} overlaps ${what(base)}`);
			if (e.s.team && left && right)
				problems.push(`${what(e.s)} is inside of a block`);
			if (e.s.solid && !e.s.team) {
				if (left === right) continue; // Inside of a larger block, or cut away.
				const [a, b] = [dot(p, 0), dot(q, 0)];
				if (a !== b)
					border.set(a < b ? `${a} ${b}` : `${b} ${a}`, left ? [a, b] : [b, a]);
				continue;
			}
			if (left && right) continue; // The part of a wall inside of a block.
			const [a, b] = [dot(p, e.s.team), dot(q, e.s.team)];
			if (a === b) continue;
			link(a, b, e.s.team);
			paths.get(e.s)?.push(a);
		}
	}
	const { loops, chords } = fill(
		[...border.values()],
		at,
		(p) => dot(p, 0),
		problems,
	);
	for (const l of loops) {
		areas.push({ ids: l, team: 0 });
		l.forEach((a, i) => link(a, l[(i + 1) % l.length], 0));
	}
	for (const [s, p] of paths) areas.push({ ids: p, team: s.team });
	for (const l of raw.lines) link(ids.get(l.a), ids.get(l.b), l.team);

	// Primitives are not split, so say where they would run through something.
	const all = [...lines.values()];
	const exact = new Set(raw.dots.map((d) => ids.get(d)));
	for (const l of all.filter((l) => exact.has(l.a) && exact.has(l.b))) {
		const o = all.find(
			(o) =>
				o !== l &&
				![o.a, o.b].some((d) => d === l.a || d === l.b) &&
				cross([at(l.a), at(l.b)], [at(o.a), at(o.b)]),
		);
		if (o)
			warnings.push(
				`the raw line from ${show(at(l.a))} to ${show(at(l.b))} crosses another one without a shared tower`,
			);
	}
	if (m.mode === 'duel' && dots.length > 600)
		problems.push(
			`${dots.length} towers are too many; the server allows 600 in 1v1`,
		);
	else if (dots.length > 3000)
		report('towers', `${dots.length} towers may be slow; the limit is 3000`);

	if (m.koth) {
		const goal = new Set(m.koth.towers.map((d) => ids.get(d)));
		const other = dots.find(
			(d) =>
				!d.team &&
				!goal.has(d.id) &&
				d.p[0] >= m.koth.x0 &&
				d.p[0] <= m.koth.x1 &&
				d.p[1] >= m.koth.y0 &&
				d.p[1] <= m.koth.y1,
		);
		if (other)
			problems.push(
				`the tower at ${show(other.p)} is too close to the hill and would turn gold, too`,
			);
	}

	const linked = new Set(all.flatMap((l) => [l.a, l.b]));
	const drawn = {
		lines: all.map((l) => ({
			points: [at(l.a), at(l.b)],
			team: l.team,
			hidden: chords.has(l.a < l.b ? `${l.a} ${l.b}` : `${l.b} ${l.a}`),
		})),
		areas: areas.map((z) => ({ points: z.ids.map(at), team: z.team })),
		towers: dots.filter((d) => !linked.has(d.id)),
	};
	const facts = check(m, drawn, problems, warnings, report);
	const [w, h] = [m.width / 2, m.height / 2];
	const n = (v) => +v.toFixed(2);
	const text =
		[
			`# Made from ${from} by maps/build.js. Changes here get lost.`,
			`# Mode ${m.mode}`,
			`MAP_WIDTH ${n(m.width)}`,
			`MAP_HEIGHT ${+m.height.toFixed(4)}`,
			`MAP_SHAPE ${['square', 'hexagon', 'circle'].indexOf(m.shape)}`,
			...(m.koth
				? [
						`KOTH ${n(m.koth.x0 + w)} ${n(m.koth.y0 + h)} ${n(m.koth.x1 + w)} ${n(m.koth.y1 + h)}`,
					]
				: []),
			...m.bombs.map((b, i) => `t ${i} ${n(b[0] + w)} ${n(b[1] + h)}`),
			...m.spawns.map(
				(s) =>
					`s ${s.team} ${n(s.p[0] - SPAWN / 2 + w)} ${n(s.p[1] - SPAWN / 2 + h)} 0`,
			),
			...dots.map(
				(d) =>
					`d ${d.id} ${n(d.p[0] + w)} ${n(d.p[1] + h)}${d.team ? ` ${d.team + 1}` : ''}`,
			),
			// The owner of a line is that of its first tower, unless it says otherwise.
			...all.map(
				(l) =>
					`l ${l.a} ${l.b}${l.team === dots[l.a - 1].team ? '' : ` ${l.team + 1}`}`,
			),
			...areas.map((z) => `z ${z.ids.join(' ')}`),
		].join('\n') + '\n';
	return {
		text,
		drawn,
		problems: [...new Set(problems)],
		warnings: [...new Set(warnings)],
		facts: [
			`${n(m.width)}×${Math.round(m.height)}`,
			`${dots.length} towers`,
			...facts,
		],
	};
}

/**
 * Finds the areas within a border whose gray is on the left. An area of a map file
 * cannot have holes, so those with holes get split by a line through each hole.
 */
function fill(border, at, dot, problems) {
	const name = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`);
	const trace = (halves) => {
		const from = new Map();
		for (const h of halves) from.set(h[0], [...(from.get(h[0]) ?? []), h]);
		const angle = (a, b) =>
			Math.atan2(at(b)[1] - at(a)[1], at(b)[0] - at(a)[0]);
		const left = new Set(halves);
		const loops = [];
		for (const start of halves) {
			if (!left.has(start)) continue;
			const loop = [];
			for (let h = start; h && left.has(h); ) {
				left.delete(h);
				loop.push(h[0]);
				const back = angle(h[1], h[0]);
				const turned = (o) =>
					(((back - angle(o[0], o[1])) % (2 * Math.PI)) + 4 * Math.PI) %
						(2 * Math.PI) || 2 * Math.PI;
				h = (from.get(h[1]) ?? []).reduce(
					(best, o) => (!best || turned(o) < turned(best) ? o : best),
					null,
				);
				if (!h)
					problems.push(
						`the blocks around ${show(at(loop[0]))} have details that are too fine`,
					);
			}
			if (loop.length > 2) loops.push(loop);
		}
		return loops;
	};
	const chords = new Set();
	let edges = [...border];
	const holes = trace(edges).filter((l) => area(l.map(at)) < 0);
	for (const hole of holes) {
		const xs = hole.map((i) => at(i)[0]);
		const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
		// As far as possible from every corner.
		const corners = [...new Set(edges.flat())].map((i) => at(i)[0]);
		const x = Array.from(
			{ length: 41 },
			(_, i) => x0 + ((x1 - x0) * (i + 1)) / 42,
		)
			.map((v) => [Math.min(...corners.map((c) => Math.abs(c - v))), v])
			.sort((a, b) => b[0] - a[0])[0][1];
		const hits = edges
			.flatMap(([a, b]) => {
				const [p, q] = [at(a), at(b)];
				return p[0] > x === q[0] > x
					? []
					: [{ y: p[1] + ((x - p[0]) * (q[1] - p[1])) / (q[0] - p[0]), a, b }];
			})
			.sort((a, b) => a.y - b.y);
		const mine = new Set(hole);
		const own = hits.filter((h) => mine.has(h.a) && mine.has(h.b));
		const [top, bottom] = [hits.indexOf(own[0]), hits.indexOf(own.at(-1))];
		for (const [i, j] of [
			[top - 1, top],
			[bottom, bottom + 1],
		]) {
			if (!hits[i] || !hits[j]) continue;
			const [p, q] = [hits[i], hits[j]].map((h) => {
				h.id ??= dot([x, h.y]);
				const k = edges.findIndex((e) => e[0] === h.a && e[1] === h.b);
				if (k >= 0 && h.id !== h.a && h.id !== h.b)
					edges.splice(k, 1, [h.a, h.id], [h.id, h.b]);
				return h.id;
			});
			if (p === q || chords.has(name(p, q))) continue;
			chords.add(name(p, q));
			edges.push([p, q], [q, p]);
		}
	}
	const loops = trace(edges).filter((l) => area(l.map(at)) > 0);
	return { loops, chords };
}

/** Flies through the map: is everything within reach, and how far is it? */
function check(m, drawn, problems, warnings, report) {
	const step = Math.max(m.width, m.height) > 1000 ? 1 : 0.5;
	const [cols, rows] = [Math.ceil(m.width / step), Math.ceil(m.height / step)];
	const at = (i) => [
		((i % cols) + 0.5) * step - m.width / 2,
		(Math.floor(i / cols) + 0.5) * step - m.height / 2,
	];
	const cell = ([x, y]) =>
		Math.min(rows - 1, Math.max(0, Math.floor((y + m.height / 2) / step))) *
			cols +
		Math.min(cols - 1, Math.max(0, Math.floor((x + m.width / 2) / step)));
	// Teams can fly over their own walls and bases, so those do not count.
	const walls = [
		...drawn.lines.filter((l) => !l.team),
		...drawn.towers.filter((d) => !d.team).map((d) => ({ points: [d.p, d.p] })),
	];
	const solid = drawn.areas.filter((z) => !z.team);
	const box = (points, by, visit) => {
		const xs = points.map((p) => p[0] + m.width / 2);
		const ys = points.map((p) => p[1] + m.height / 2);
		const [x0, x1] = [
			Math.max(0, Math.floor((Math.min(...xs) - by) / step)),
			Math.min(cols - 1, Math.floor((Math.max(...xs) + by) / step)),
		];
		const [y0, y1] = [
			Math.max(0, Math.floor((Math.min(...ys) - by) / step)),
			Math.min(rows - 1, Math.floor((Math.max(...ys) + by) / step)),
		];
		for (let y = y0; y <= y1; y++)
			for (let x = x0; x <= x1; x++) visit(y * cols + x);
	};
	/** 1 where somebody with this much space around them can be. */
	const free = (space) => {
		const f = new Uint8Array(cols * rows).fill(1);
		for (let i = 0; i < f.length; i++)
			if (m.margin(at(i)) < Math.min(space, HELICOPTER)) f[i] = 0;
		for (const {
			points: [a, b],
		} of walls) {
			const parts = Math.max(1, Math.ceil(dist(a, b) / 20)); // Long slanted lines have large boxes.
			const on = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
			for (let k = 0; k < parts; k++)
				box([on(k / parts), on((k + 1) / parts)], space, (i) => {
					if (f[i] && near(at(i), a, b)[1] < space) f[i] = 0;
				});
		}
		for (const z of solid)
			box(z.points, 0, (i) => {
				if (f[i] && inside(at(i), z.points)) f[i] = 0;
			});
		return f;
	};
	/** Distances from a place, -1 where nobody gets. */
	const flood = (f, start, seen = new Float32Array(f.length).fill(-1)) => {
		const buckets = Array.from({ length: 8 }, () => []);
		buckets[0].push(start);
		seen[start] = 0;
		for (let cost = 0, idle = 0; idle < 8; cost++) {
			const now = buckets[cost % 8];
			idle = now.length ? 0 : idle + 1;
			buckets[cost % 8] = [];
			for (const i of now) {
				if (seen[i] !== cost) continue;
				const [x, y] = [i % cols, Math.floor(i / cols)];
				for (let dy = -1; dy <= 1; dy++)
					for (let dx = -1; dx <= 1; dx++) {
						const [a, b] = [x + dx, y + dy];
						const j = b * cols + a;
						if (a < 0 || b < 0 || a >= cols || b >= rows || !f[j]) continue;
						const c = cost + (dx && dy ? 7 : 5);
						if (seen[j] < 0 || c < seen[j]) {
							seen[j] = c;
							buckets[c % 8].push(j);
						}
					}
			}
		}
		return seen;
	};
	const length = (cost) => Math.round((cost / 5) * step);

	const open = free(HELICOPTER + WALL);
	const total = open.reduce((a, b) => a + b, 0);
	if (!total) {
		problems.push('there is no free space');
		return [];
	}
	// Every separate room; the largest is where the game happens.
	const rooms = [];
	const seen = new Float32Array(open.length).fill(-1);
	for (let i = 0; i < open.length; i++) {
		if (!open[i] || seen[i] >= 0) continue;
		const size = seen.reduce((n, v) => n + (v >= 0), 0);
		flood(open, i, seen);
		rooms.push({
			start: i,
			size: seen.reduce((n, v) => n + (v >= 0), 0) - size,
		});
		if (rooms.length > 40) break;
	}
	rooms.sort((a, b) => b.size - a.size);
	const main = flood(open, rooms[0].start);
	for (const r of rooms.slice(1)) {
		const size = r.size * step * step;
		if (size > 4)
			report(
				'closed',
				`nobody gets into the ${Math.round(size)} square units around ${show(at(r.start))}; fill them or open a way`,
			);
	}

	const places = [
		...m.spawns.map((s) => ({
			name: `the spawn of ${TEAMS[s.team - 1]}`,
			p: s.p,
			box: SPAWN,
		})),
		...m.bombs.map((p, i) => ({ name: `bomb ${'AB'[i] ?? i + 1}`, p, box: 2 })),
		...drawn.areas
			.filter((s) => s.team)
			.map((s) => ({
				name: `the base of ${TEAMS[s.team - 1]}`,
				p: [0, 1].map(
					(k) => s.points.reduce((n, q) => n + q[k], 0) / s.points.length,
				),
				box: 4,
			})),
	];
	const wide = flood(free(2), cell(m.spawns[0]?.p ?? at(rooms[0].start)));
	for (const q of places) {
		let blocked = false;
		box(rect(...q.p, q.box, q.box), 0, (i) => {
			blocked ||= main[i] < 0;
		});
		if (blocked)
			problems.push(
				`${q.name} at ${show(q.p)} needs ${q.box}×${q.box} free units within reach`,
			);
		else if (m.spawns.length && wide[cell(q.p)] < 0)
			warnings.push(`the way to ${q.name} is narrower than 4 units somewhere`);
	}

	if (m.koth) {
		const sides = pairs({ points: m.koth.points, closed: true });
		let blocked = false;
		box(m.koth.points, HILL_ROOM, (i) => {
			const away = inside(at(i), m.koth.points)
				? 0
				: Math.min(...sides.map((s) => near(at(i), ...s)[1]));
			blocked ||= away > 2 * HELICOPTER && away < HILL_ROOM && main[i] < 0;
		});
		if (blocked)
			problems.push(
				`the hill needs ${HILL_ROOM} free units on every side, or nobody can surround it`,
			);
	}

	const bases = [
		...new Set(
			[...drawn.areas, ...drawn.lines, ...drawn.towers].map((s) => s.team),
		),
	].filter(Boolean);
	const need = (ok, text) => {
		if (!ok) problems.push(text);
	};
	if (m.mode === 'duel') {
		need(
			m.shape === 'square' && m.width <= 240 && m.height <= 240,
			'1v1 maps are square and at most 240 wide and high',
		);
		need(
			!m.bombs.length && !m.koth && !bases.length,
			'1v1 maps have no bombs, hill or bases',
		);
	}
	if (m.mode === 'ffa')
		need(
			!m.bombs.length && !bases.length,
			'FFA maps have no bombs or anything that belongs to a team',
		);
	if (m.mode === 'team') need(!m.bombs.length, 'only Defuse maps have bombs');
	if (m.mode === 'defuse')
		need(
			m.bombs.length === 2,
			`a Defuse map has 2 bomb spots, not ${m.bombs.length}`,
		);
	if (['duel', 'defuse'].includes(m.mode))
		need(
			m.spawns.length === 2 &&
				m.spawns.every((s) => [1, 2].includes(s.team)) &&
				m.spawns[0].team !== m.spawns[1].team,
			'this mode needs a spawn for team 1 and one for team 2',
		);
	else
		need(
			!m.spawns.length,
			'only 1v1 and Defuse use spawns; teams start in their base',
		);
	need(
		bases.every((t) => t <= 12),
		'there are at most 12 teams',
	);

	const field = open.reduce((n, _, i) => n + (m.margin(at(i)) > 0), 0);
	const facts = [`${Math.round((total * 100) / field)}% open`];
	if (problems.length) return facts;
	const from = m.spawns.map((s) => flood(open, cell(s.p)));
	if (m.mode === 'duel') {
		facts.push(
			`${length(from[0][cell(m.spawns[1].p)])} units between the players`,
		);
		const sight = [m.spawns[0].p, m.spawns[1].p];
		if (!walls.some((s) => cross(sight, s.points)))
			warnings.push('the players see each other from the start');
	}
	if (m.mode === 'defuse') {
		m.spawns.forEach((s, i) =>
			facts.push(
				`${TEAMS[s.team - 1]} flies ${m.bombs.map((b, k) => `${length(from[i][cell(b)])} to ${'AB'[k]}`).join(', ')}`,
			),
		);
		const way = (team) =>
			Math.min(
				...m.bombs.map(
					(b) => from[m.spawns.findIndex((s) => s.team === team)][cell(b)],
				),
			);
		if (way(2) < way(1))
			warnings.push(
				'Red plants the bombs, but starts closer to them than Blue, who defends',
			);
	}
	if (bases.length) facts.push(`${bases.length} teams`);
	if (m.koth) facts.push('hill');
	return facts;
}

/** A picture of the map. */
export function picture(m, drawn) {
	const colors = [
		'#4d4d4d',
		'#3d5dff',
		'#fd3535',
		'#008037',
		'#ff8b42',
		'#924bff',
		'#55d5ff',
		'#18e21f',
		'#f65aff',
		'#f7fe3a',
		'#ff5fae',
		'#93fd00',
		'#00ffbc',
	];
	const [w, h] = [m.width, m.height];
	const path = (points, closed) =>
		`M${points.map((p) => p.map((v) => +v.toFixed(2)).join(' ')).join('L')}${closed ? 'Z' : ''}`;
	const field =
		m.shape === 'circle'
			? `<circle r="${w / 2}"`
			: `<path d="${path(m.shape === 'square' ? rect(0, 0, w, h) : ngon(0, 0, w / 2, 6), true)}"`;
	const line = Math.max(w, h) / 250;
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-w / 2 - line} ${-h / 2 - line} ${w + 2 * line} ${h + 2 * line}">` +
		`${field} fill="#f3f8ff" stroke="#9aa3b2" stroke-width="${line}"/>` +
		drawn.areas
			.map(
				(s) =>
					`<path d="${path(s.points, true)}" fill="${colors[s.team]}" fill-opacity=".45"/>`,
			)
			.join('') +
		drawn.lines
			.filter((l) => !l.hidden)
			.map(
				(l) =>
					`<path d="${path(l.points)}" stroke="${colors[l.team]}" stroke-width="${line}" stroke-linecap="round"/>`,
			)
			.join('') +
		(m.koth
			? `<path d="${path(m.koth.points, true)}" fill="#eeaf2f" stroke="#eeaf2f" stroke-width="${line}"/>`
			: '') +
		drawn.towers
			.map(
				(d) =>
					`<circle cx="${d.p[0]}" cy="${d.p[1]}" r="${line * 1.5}" fill="${colors[d.team]}"/>`,
			)
			.join('') +
		m.spawns
			.map(
				(s) =>
					`<path d="${path(rect(...s.p, SPAWN, SPAWN), true)}" fill="${colors[s.team]}"/>`,
			)
			.join('') +
		m.bombs
			.map(
				(b, i) =>
					`<circle cx="${b[0]}" cy="${b[1]}" r="${BOMB}" fill="#e07000"/><text x="${b[0]}" y="${b[1] + 3}" text-anchor="middle" font-family="sans-serif" font-size="9" font-weight="700" fill="#fff">${'AB'[i]}</text>`,
			)
			.join('') +
		'</svg>'
	);
}
