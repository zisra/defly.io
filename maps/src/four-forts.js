import { arc, around, bar, map, ngon, place, rect, star } from '../toolkit.js';

/** The outline of a fort with a pointed bastion on every corner. */
const fort = around(4, [
	[
		[-34, -22],
		[-41, -26],
		[-43, -43],
		[-26, -41],
		[-22, -34],
	],
]).flat();
/** A flower bed: a stone with petals. */
const flower = (m) =>
	m.block(ngon(0, 0, 6, 8)).block(
		around(
			6,
			bar(
				[
					[11, 0],
					[15, 0],
					[19, 0],
					[23, 0],
					[27, 0],
				],
				8,
				{ taper: true },
			),
		),
	);

// Four star forts in the corners, a citadel in the middle, and gardens between them.
export default map({ mode: 'team', width: 400, symmetry: 4 }, (m) => {
	m.hill(0, 0, 50, 50);
	m.at({ x: -152, y: -152 }, () => {
		m.block(fort).cut(rect(0, 0, 58, 58, { cut: 7 }));
		m.cut(around(4, rect(32, 0, 20, 14)));
		m.base(rect(0, 0, 40, 40, { cut: 8 }));
		// Arrows in front of the gates.
		for (const angle of [0, 90])
			m.at({ angle }, () =>
				m.block(
					bar(
						[
							[46, -11],
							[56, 0],
							[46, 11],
						],
						4.5,
					),
				),
			);
	});
	// The citadel: a star with eight tips, four gates and a column behind each tip.
	m.once(() => {
		m.block(star(0, 0, 78, 57, 8))
			.cut(star(0, 0, 69, 50, 8))
			.cut(around(4, rect(56, 0, 24, 15), { angle: 22.5 }));
		m.block(around(8, ngon(48, 0, 3, 8)));
	});
	m.block(bar(arc(0, 0, 100, -24, 24, { steps: 14 }), 7, { taper: true }));
	// An avenue from every fort to the citadel.
	for (const x of [92, 106, 120, 134])
		for (const s of [-1, 1])
			m.block(
				place(rect(0, 0, 5, 5, { angle: 45 }), { x, y: 13 * s }).map(
					([a, b]) => [(a - b) * -Math.SQRT1_2, (a + b) * -Math.SQRT1_2],
				),
			);
	m.at({ x: 0, y: -162 }, flower);
	for (const s of [-1, 1]) {
		m.block(
			bar(
				arc(0, -162, 41, s > 0 ? -38 : 142, s > 0 ? 38 : 218, { steps: 12 }),
				5,
				{ taper: true },
			),
		);
		m.block(star(64 * s, -140, 8, 4, 4)).block(star(64 * s, -184, 8, 4, 4));
	}
	m.block(ngon(0, -118, 4, 6, { angle: 30 }));
});
