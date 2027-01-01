import { bar, map, rect, star } from '../toolkit.js';

/** A square spiral, as on Greek vases. */
const key = (m) =>
	m.block(
		bar(
			[
				[0, 26],
				[0, 0],
				[30, 0],
				[30, 20],
				[11, 20],
				[11, 10],
				[20, 10],
			],
			3,
		),
	);
/** Steps against the edge of the field, 5 high per step. */
const steps = (n, w) =>
	Array.from({ length: n }, (_, i) =>
		rect(0, i * 4 + 2, w * (1 - i / n), 4.02),
	);

// Long hooked walls like a Greek key make three lanes that meet around the temple.
export default map(
	{ mode: 'duel', width: 150, height: 100, symmetry: 2 },
	(m) => {
		m.spawn(-68, 0);
		m.at({ x: -53, y: -37 }, key).at(
			{ x: -53, y: 37, angle: 180, flip: true },
			key,
		);
		// Shuts the view from one start to the other.
		m.block(rect(-54, 0, 4, 12, { cut: 1.5 }));
		// The temple.
		m.once(() => m.block(star(0, 0, 6, 3.4, 4)));
		for (const [x, y] of [
			[-1, -1],
			[-1, 1],
		])
			m.block(
				bar(
					[
						[14 * x, 5 * y],
						[14 * x, 14 * y],
						[5 * x, 14 * y],
					],
					3,
				),
			);
		m.block(rect(-14, 0, 3, 3, { angle: 45 })).block(
			rect(0, -14, 3, 3, { angle: 45 }),
		);
		// Steps at the top and bottom, and in the corners.
		m.at({ x: 0, y: -50 }, () => m.block(steps(4, 32)));
		m.at({ x: 0, y: -28 }, () => m.block(rect(0, 0, 4, 4, { angle: 45 })));
	},
);
