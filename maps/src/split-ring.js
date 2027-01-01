import { arc, around, bar, curve, map, ngon, rect, star } from '../toolkit.js';

// A clockwork: a gear in the middle, blades that spin around it, and a ring of
// crescents. Circling is easy, crossing is risky.
export default map({ mode: 'duel', width: 120, symmetry: 2 }, (m) => {
	m.spawn(-52, 0);
	m.once(() => {
		m.block(star(0, 0, 7, 4, 8));
		// Each blade starts near the gear and winds outwards.
		const blade = Array.from(
			{ length: 13 },
			(_, i) => arc(0, 0, 13 + i * 0.9, i * 6.5, 90)[0],
		);
		m.block(around(4, bar(blade, 4, { taper: true })));
		m.block(
			around(
				8,
				bar(arc(0, 0, 35, -15, 15, { steps: 8 }), 4.5, { taper: true }),
			),
		);
		m.block(around(8, rect(42, 0, 3.2, 3.2, { angle: 45 }), { angle: 22.5 }));
	});
	// Shells in the corners.
	for (const side of [-1, 1]) {
		const shell = [
			ngon(0, 0, 4, 8),
			bar(arc(0, 0, 11, -40, 40, { steps: 8 }), 3, { taper: true }),
		];
		m.at({ x: -51, y: 51 * side, angle: -45 * side }, () => m.block(shell));
	}
	// Fans at the top and bottom.
	m.at({ x: 0, y: -54 }, () =>
		m.block(rect(0, 0, 3.6, 3.6, { angle: 45 })).block(
			[-1, 1].map((s) =>
				bar(
					curve(
						[
							[5 * s, 0],
							[9 * s, -1.5],
							[13 * s, 0],
							[16 * s, 4],
						],
						{ steps: 3 },
					),
					2.6,
					{ taper: true },
				),
			),
		),
	);
});
