import {
	arc,
	around,
	bar,
	curve,
	map,
	ngon,
	rect,
	ring,
	rock,
	star,
} from '../toolkit.js';

/** A bomb spot in a round temple with columns. */
const temple = (m) =>
	m
		.bomb(0, 0)
		.block(ring(0, 0, 17, 3, { gaps: 4, gap: 11 }))
		.block(around(8, ngon(11.5, 0, 1.3, 6), { angle: 22.5 }));

// Two winding rivers with fords split the field into three banks. Blue defends the
// temples behind them.
export default map({ mode: 'defuse', width: 200, height: 140 }, (m) => {
	m.spawn(-90, 0, { team: 2 }).spawn(88, 0, { team: 1 });
	// A river winds from edge to edge. The fords cut through it, each with two posts.
	const river = (x, sway, fords) => {
		const at = (y) => x + sway * Math.cos(y / 11);
		m.block(
			bar(
				Array.from({ length: 41 }, (_, i) => [at(i * 3.5 - 70), i * 3.5 - 70]),
				6,
			).map(([a, b]) => [a, Math.max(-70, Math.min(70, b))]),
		);
		for (const y of fords) {
			m.cut(rect(at(y), y, 20, 13));
			for (const s of [-1, 1])
				m.block(rect(at(y) + 8 * s, y, 2.2, 2.2, { angle: 45 }));
		}
	};
	river(-56, 8, [-50, -17, 17, 50]);
	river(-4, -8, [-56, 0, 56]);
	for (const side of [-1, 1]) {
		m.at({ x: 42, y: 45 * side, flip: side > 0 }, temple);
		// Ruins on the middle bank.
		m.at({ x: -30, y: 42 * side, angle: 20 * side }, () =>
			m
				.block(ring(0, 0, 9, 2.4, { gaps: 3, gap: 7 }))
				.block(rock(0, 0, 2.6, { seed: 5 })),
		);
		// Walls and houses of Blue's town.
		m.block(
			bar(arc(88, 0, 26, 180 + 14 * side, 180 + 62 * side, { steps: 9 }), 3.4, {
				taper: true,
			}),
		);
		m.block(rect(80, 50 * side, 14, 9, { cut: 2 }))
			.cut(rect(76, 50 * side, 9, 4))
			.block(rect(80, 34 * side, 5, 5, { angle: 45 }));
		// Red's camp.
		m.block(
			bar(arc(-90, 0, 19, -14 * side, -62 * side, { steps: 8 }), 3, {
				taper: true,
			}),
		)
			.block(rock(-82, 50 * side, 6, { seed: 8 }))
			.block(rock(-72, 40 * side, 3, { seed: 2 }));
	}
	// The mill on the middle bank, and the market behind the second river.
	m.block(star(-33, 0, 7, 4.4, 8));
	m.block(star(30, 0, 6, 3, 4)).block(
		[-1, 1].flatMap((s) => [
			bar(
				curve([
					[21, 12 * s],
					[30, 15 * s],
					[39, 12 * s],
				]),
				3,
				{ taper: true },
			),
		]),
	);
});
