import { arc, around, bar, map, ngon, random, rock, star } from '../toolkit.js';

// Boulders on spiral arms like the seeds of a sunflower, bigger towards the edge.
// Between them are craters with a crystal, and a flower around the hill.
export default map(
	{ mode: 'ffa', width: 500, shape: 'hexagon', symmetry: 6 },
	(m) => {
		m.hill(ngon(0, 0, 3.5, 6));
		m.once(() => {
			m.block(
				around(
					6,
					bar(arc(0, 0, 46, -21, 21, { steps: 8 }), 7, { taper: true }),
				),
			);
			m.block(
				around(
					6,
					bar(
						[
							[52, 0],
							[57, 0],
							[62, 0],
							[67, 0],
							[72, 0],
						],
						9,
						{ taper: true },
					),
					{ angle: 30 },
				),
			);
		});
		const crater = [168, 30];
		const at = (r, deg) => [
			r * Math.cos((deg * Math.PI) / 180),
			r * Math.sin((deg * Math.PI) / 180),
		];
		const [cx, cy] = at(crater[0], crater[1]);
		m.at({ x: cx, y: cy, angle: 30 }, () => {
			m.block(
				around(
					5,
					bar(arc(0, 0, 27, -26, 26, { steps: 8 }), 8, { taper: true }),
				),
			);
			m.block(star(0, 0, 9, 4, 6));
		});
		const next = random(11);
		for (let arm = 0; arm < 3; arm++) {
			for (let r = 84; r < 245; ) {
				const size = 3.5 + (r - 84) / 14;
				const [x, y] = at(r, arm * 20 + r * 0.55);
				// Around the middle six times, so compare with the nearest crater.
				const near = Math.min(
					...[0, 1, 2, 3, 4, 5].map((k) => {
						const [a, b] = at(crater[0], crater[1] + k * 60);
						return Math.hypot(a - x, b - y);
					}),
				);
				const corner = Math.min(
					...[0, 1, 2, 3, 4, 5].map((k) => {
						const [a, b] = at(228, k * 60);
						return Math.hypot(a - x, b - y);
					}),
				);
				if (
					near > 33 + size + 5 &&
					corner > size + 14 &&
					m.margin([x, y]) > size + 6
				)
					m.block(
						rock(x, y, size, {
							seed: Math.floor(next() * 1000),
							corners: 9 + Math.floor(next() * 3),
							rough: 0.25,
						}),
					);
				r += size * 2 + 9;
			}
		}
		m.block(star(228, 0, 10, 4.5, 3));
	},
);
