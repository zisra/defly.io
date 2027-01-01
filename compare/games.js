// Plays games against a pretended server. Which events come when is random, but the
// same for both versions of the client and for every run with the same seed.
window.playGame = async (name, tools) => {
	const {
		random,
		Packet,
		Socket,
		passFrames,
		takeSnapshot,
		settle,
		showPictures,
		key,
		press,
		createMouseEvent,
		fire,
		answers,
		openedFileInputs,
		attempt,
		wait,
		log,
		handlers,
		includeSkinList,
		setServerList,
	} = tools;
	const randomInt = (a, b) => a + Math.floor(random() * (b - a + 1));
	const pick = (a) => a[Math.floor(random() * a.length)];
	const chance = (p) => random() < p;
	const getElement = (id) => document.getElementById(id);
	const getSocket = () => Socket.list[Socket.list.length - 1];
	const OWN_ID = 7;
	// What the client has been told, so that later packets fit
	const world = {
		dots: new Map(),
		lines: new Map(),
		zones: new Map(),
		bullets: new Set(),
		ids: 100,
		others: [11, 12, 13, 14, 15],
		turn: 1,
		size: [200, 120],
		team: 0,
		walls: 0,
	};
	const receive = (p) => getSocket() && getSocket().get(p.buf);
	const pickOwner = (mode) =>
		mode === 1 || mode === 2
			? randomInt(1, 3)
			: pick([OWN_ID, OWN_ID, 11, 12, 13, 1]);
	const randomPlace = () => [
		randomInt(4, world.size[0] - 4),
		randomInt(4, world.size[1] - 4),
	];
	// ---- Home page ----
	const useHomePage = async () => {
		takeSnapshot('home');
		showPictures(6);
		passFrames(2);
		await settle();
		passFrames(2);
		takeSnapshot('previews');
		attempt(() => defly.chooseSkin());
		key('keydown', 'Escape', 27, {});
		for (const t of [3, 14, 16, -1]) {
			attempt(() => defly.changeSkinTab(t));
			showPictures(3);
			await settle();
			takeSnapshot('tab ' + t);
		}
		attempt(() => document.querySelectorAll('#skin-list .card')[5].click());
		attempt(() => document.querySelectorAll('#color-list .color')[4].click());
		takeSnapshot('skin and color');
		attempt(() => getElement('skin-tab-2').click());
		attempt(() => document.querySelectorAll('#skin-list .card')[2].click());
		await settle();
		passFrames(1);
		takeSnapshot('other skin');
		attempt(() => document.querySelectorAll('#badge-select img')[2].click());
		await settle();
		passFrames(2);
		await settle();
		takeSnapshot('badge');
		attempt(() => document.querySelectorAll('#badge-select span')[0].click());
		takeSnapshot('no badge');
		attempt(() => defly.closeSkinSelector());
		attempt(() => defly.chooseBadge());
		const pressEscape = (target) =>
			fire(document, 'keydown', {
				key: 'Escape',
				preventDefault() {
					log.push('prevented');
				},
			});
		pressEscape();
		pressEscape();
		attempt(() => defly.chooseSkin());
		pressEscape();
		getElement('settings-popup').style.display = 'block';
		pressEscape();
		getElement('event-popup').style.display = 'block';
		pressEscape();
		fire(document, 'keydown', { key: 'a' });
		takeSnapshot('escape');
		for (const q of [1, 0.8, 0.6, 1]) attempt(() => defly.setQuality(q));
		getElement('controls-colorblind').checked = chance(0.5);
		attempt(() => defly.changeControls());
		getElement('controls-nfs-max').value = 3;
		attempt(() => defly.changeControls());
		getElement('theme-radio2').checked = true;
		attempt(() => defly.changeTheme());
		takeSnapshot('dark');
		getElement('theme-radio1').checked = true;
		attempt(() => defly.changeTheme());
		getElement('settings-disablechat').checked = true;
		attempt(() => defly.changeChatSettings());
		for (const el of document.querySelectorAll(
			'#settings-bindings .value > div',
		)) {
			if (!chance(0.4)) continue;
			el.click();
			passFrames(1);
			if (chance(0.3))
				fire(window, 'mousedown', createMouseEvent(1, 1, randomInt(0, 4)));
			else
				key(
					'keydown',
					pick(['KeyB', 'KeyQ', 'KeyZ', 'Enter', 'ShiftLeft', '', 'Escape']),
					pick([27, 66, 81, 90, 16, 225, 777]),
				);
			passFrames(40);
		}
		takeSnapshot('bindings');
		pressEscape();
		passFrames(20);
		takeSnapshot('alerts');
		pressEscape();
		passFrames(20);
		if (name !== 'config' || window.comparison.seed)
			attempt(() => defly.resetSettings());
		takeSnapshot('reset');
		for (const el of document.querySelectorAll('.alert-popup .close-button'))
			el.click();
		passFrames(20);
		takeSnapshot('no alerts');
	};
	// ---- Packets. The numbers are those of ServerMessage in the client. ----
	const playerNames = [
		'Ann',
		'Bob <i>',
		'\u0410\u0412\u0421',
		'Zoë',
		'x\u200By',
		'TwelveLetter',
		'Ω',
	];
	const badges = {}; // the server sends one badge per player
	const sendPlayer = (id, team = -1) =>
		receive(
			new Packet(29)
				.i32(id)
				.str(pick(playerNames))
				.i32(pick([1, 2, 5, 9, 14, 20, 23]))
				.i32(team)
				.u8((badges[id] ??= pick([0, 0, 3, 70]))),
		);
	const startGame = (mode, o = {}) => {
		world.turn = o.turn ?? 1;
		world.dots.clear();
		world.lines.clear();
		world.zones.clear();
		world.bullets.clear();
		const [w, ht] = world.size;
		const p = new Packet(2).i32(OWN_ID).i32(world.turn).f32(w).f32(ht);
		for (const v of [
			1,
			0.6,
			0.3,
			0.6763066483560869,
			0.6,
			9,
			48,
			24,
			2,
			30,
			70,
			40,
			w / 2,
			ht / 2,
		])
			p.f32(v);
		p.i32(world.team)
			.i32(o.shape ?? 0)
			.u8(world.walls)
			.u8(o.flags ?? 0);
		for (let i = 0; i < 7; i++) p.u8(8);
		p.u8(4).u8(0).u8(2).u8(3).u8(5);
		p.u8(7);
		for (let i = 0; i < 7; i++) p.f32(5 + i).f32(10 + i);
		receive(p);
		world.alive = true;
	};
	const writeDot = (p, id, o, x, y) =>
		p
			.i32(id)
			.i32(o)
			.f32(x)
			.f32(y)
			.u8(randomInt(1, 4))
			.u8(4)
			.f32(pick([0, 0.4, 1]))
			.i32(Math.max(0, world.turn - randomInt(0, 400)));
	const buildLoop = (
		mode,
		o = pickOwner(mode),
		at = randomPlace(),
		n = randomInt(3, 5),
		size = randomInt(4, 14),
	) => {
		const dots = [];
		for (let i = 0; i < n; i++) {
			const a = (i / n) * 6.28;
			dots.push([
				++world.ids,
				Math.min(world.size[0] - 1, Math.max(1, at[0] + Math.cos(a) * size)),
				Math.min(world.size[1] - 1, Math.max(1, at[1] + Math.sin(a) * size)),
			]);
		}
		if (chance(0.5)) {
			const p = new Packet(49).i16(n);
			dots.forEach((d) => writeDot(p, d[0], o, d[1], d[2]));
			receive(p);
		} else
			dots.forEach((d) =>
				receive(writeDot(new Packet(6), d[0], o, d[1], d[2])),
			);
		dots.forEach((d) => world.dots.set(d[0], { o, x: d[1], y: d[2] }));
		const lines = dots.map((d, i) => [++world.ids, d[0], dots[(i + 1) % n][0]]);
		const body = (p, l) => p.i32(l[0]).i32(o).i32(l[1]).i32(l[2]).i32(0).i32(0);
		if (chance(0.5)) {
			const p = new Packet(50).i16(n);
			lines.forEach((l) => body(p, l));
			receive(p);
		} else lines.forEach((l) => receive(body(new Packet(7), l)));
		lines.forEach((l) => world.lines.set(l[0], { o, a: l[1], b: l[2] }));
		if (chance(0.85)) addZone(mode, o, dots, lines);
	};
	const writeZone = (p, id, o, lines) => {
		p.i32(id)
			.i32(o)
			.f32(pick([20, 90, 400, 1200]))
			.i16(lines.length);
		const s = randomInt(0, 1);
		lines.forEach((l) => p.i32(l[0]).u8(s));
		return p;
	};
	const writeBounds = (p, [x, y]) => {
		const d = randomInt(1, 20);
		return p
			.f32(x - d)
			.f32(x + d)
			.f32(y - d)
			.f32(y + d);
	};
	const writeOutline = (p, dots) => {
		p.i16(dots.length);
		dots.forEach((d) => p.i32(d[0]));
		return writeBounds(p, [dots[0][1], dots[0][2]]);
	};
	const addZone = (mode, o, dots, lines) => {
		const id = ++world.ids;
		const k = randomInt(0, 5);
		if (k === 0) receive(writeZone(new Packet(8), id, o, lines));
		else if (k === 1) receive(writeZone(new Packet(20), id, o, lines));
		else if (k === 2)
			receive(
				writeOutline(writeZone(new Packet(pick([8, 20])), id, o, lines), dots),
			);
		else if (k === 3)
			receive(writeZone(new Packet(51).i16(1), id, o, lines).i16(0).i16(0));
		else if (k === 4)
			receive(writeZone(new Packet(51).i16(0).i16(1), id, o, lines).i16(0));
		else
			receive(
				writeOutline(
					writeZone(
						new Packet(51).i16(0).i16(0).i16(1).u8(randomInt(0, 1)),
						id,
						o,
						lines,
					),
					dots,
				),
			);
		if (chance(0.15))
			receive(writeOutline(writeZone(new Packet(8), id, o, lines), dots));
		world.zones.set(id, { o, lines: lines.map((l) => l[0]) });
	};
	const pickId = (m) => pick([...m.keys()]) ?? 1;
	const sendPositions = (o = {}) => {
		const t = o.turn ?? world.turn;
		const list = [
			OWN_ID,
			...world.others.filter(() => chance(0.85)),
			...(world.clone ? [world.clone] : []),
		];
		const p = new Packet(4).i32(t).i16(list.length);
		list.forEach((id) => {
			const q = (world['p' + id] ??= [...randomPlace(), 0, 0]);
			q[2] = chance(0.3) ? 0 : random() * 16 - 8;
			q[3] = chance(0.3) ? 0 : random() * 16 - 8;
			q[0] = Math.min(world.size[0] - 2, Math.max(2, q[0] + q[2] / 15));
			q[1] = Math.min(world.size[1] - 2, Math.max(2, q[1] + q[3] / 15));
			if (chance(0.02)) [q[0], q[1]] = randomPlace();
			p.i32(id)
				.f32(q[0])
				.f32(q[1])
				.f32(q[2])
				.f32(q[3])
				.f32(random() * 6.28 - 3.14)
				.u8(pick([255, 255, 3, 1]));
		});
		receive(p);
	};
	const kill = (mode, id) => {
		const cause = pick([1, 1, 2, 3, 5, 0, ...(mode === 4 ? [4] : [])]);
		receive(
			new Packet(10)
				.i32(id)
				.u8(cause)
				.i32(
					cause === 2 && (mode === 1 || mode === 2)
						? randomInt(1, 3)
						: pick([OWN_ID, OWN_ID, 11, 12, world.clone || 13, 999]),
				)
				.f32(randomInt(3, 50))
				.i32(pick([0, OWN_ID, 12])),
		);
	};
	const addMapRows = (p, n) => {
		for (let i = 0; i < n; i++) {
			const a = randomInt(0, 90);
			p.u8(randomInt(0, 50))
				.u8(a)
				.u8(Math.min(95, a + randomInt(0, 8)));
		}
		return p;
	};
	const sendTeams = (count, full) => {
		const p = new Packet(35).u8(6).u8(count);
		for (let t = 1; t <= count; t++) {
			const n = randomInt(0, full ? 9 : 5);
			p.i32(t + (world.walls ? 1 : 0))
				.f32(random() * 60 - 2)
				.u8(randomInt(0, 1))
				.u8(n);
			for (let i = 0; i < n; i++) p.i32(pick([OWN_ID, 11, 12, 13, 888]));
		}
		receive(p);
	};
	// Everything that can happen in a game: how often, and what
	const createEvents = (mode) => ({
		loop: [8, () => buildLoop(mode)],
		loneDot: [
			3,
			() => {
				const id = ++world.ids;
				const [x, y] = randomPlace();
				const o = pickOwner(mode);
				receive(writeDot(new Packet(6), id, o, x, y));
				world.dots.set(id, { o, x, y });
				if (chance(0.3)) receive(new Packet(12).i32(id));
			},
		],
		again: [
			1,
			() => {
				const id = pickId(world.dots);
				const d = world.dots.get(id);
				if (d) receive(writeDot(new Packet(6), id, d.o, d.x, d.y));
				const l = pickId(world.lines);
				const q = world.lines.get(l);
				if (q)
					receive(
						new Packet(7).i32(l).i32(q.o).i32(q.a).i32(q.b).i32(0).i32(0),
					);
			},
		],
		missing: [
			1,
			() => {
				receive(
					new Packet(pick([7]))
						.i32(++world.ids)
						.i32(1)
						.i32(99999)
						.i32(pickId(world.dots))
						.i32(0)
						.i32(0),
				);
			},
		],
		bullet: [
			14,
			() => {
				const id = ++world.ids;
				const d = world.dots.get(pickId(world.dots));
				const [x, y] = d && chance(0.7) ? [d.x - 3, d.y - 2] : randomPlace();
				const o = pickOwner(mode);
				receive(
					new Packet(13)
						.i32(world.turn - randomInt(-4, 6))
						.i32(id)
						.i32(o)
						.i32(pick([OWN_ID, 11, 12]))
						.f32(x)
						.f32(y)
						.f32(randomInt(10, 50))
						.f32(randomInt(-30, 40))
						.i32(randomInt(10, 90)),
				);
				world.bullets.add(id);
				if (chance(0.1))
					receive(
						new Packet(13)
							.i32(world.turn)
							.i32(id)
							.i32(o)
							.i32(11)
							.f32(x)
							.f32(y)
							.f32(5)
							.f32(5)
							.i32(40),
					);
			},
		],
		bulletGone: [
			3,
			() => receive(new Packet(14).i32(pick([...world.bullets]) ?? 5)),
		],
		hit: [
			5,
			() =>
				receive(
					new Packet(22)
						.i32(pickId(world.dots))
						.i32(pick([...world.bullets]) ?? 5),
				),
		],
		repair: [
			3,
			() => {
				const p = new Packet(30).i32(pickId(world.dots));
				if (chance(0.7)) p.u8(randomInt(2, 6)).f32(random());
				receive(p);
			},
		],
		destroy: [
			5,
			() => {
				const id = chance(0.9) ? pickId(world.dots) : 4242;
				const p = new Packet(9).i32(id).i32(pick([...world.bullets, 0]));
				if (chance(0.7)) p.i32(pickOwner(mode)).f32(50).f32(40);
				receive(p);
				world.dots.delete(id);
				for (const [k, l] of world.lines)
					if (l.a === id || l.b === id) world.lines.delete(k);
			},
		],
		zoneGone: [
			3,
			() => {
				const id = pickId(world.zones);
				receive(new Packet(pick([15, 32])).i32(id));
				world.zones.delete(id);
			},
		],
		unload: [
			1.5,
			() => {
				const k = randomInt(16, 19);
				receive(
					new Packet(k).f32(
						k === 16
							? randomInt(0, 30)
							: k === 17
								? randomInt(150, 200)
								: k === 18
									? randomInt(0, 20)
									: randomInt(90, 120),
					),
				);
			},
		],
		territory: [0.5, () => receive(new Packet(52).i32(pickOwner(mode)))],
		board: [
			4,
			() => {
				const n = randomInt(0, 10);
				const p = new Packet(11)
					.i16(randomInt(1, 40))
					.i16(pick([-1, 0, 2, 7]))
					.i32(randomInt(0, 9999))
					.f32(pick([-5, 300, 15000, 23000, 99999]))
					.i32(0)
					.i32(0)
					.u8(n);
				for (let i = 0; i < n; i++)
					p.i32(pick([OWN_ID, 11, 12, 13, 14, 777])).i32(randomInt(0, 9000));
				receive(p);
			},
		],
		anchor: [
			3,
			() => receive(new Packet(12).i32(chance(0.3) ? 0 : pickId(world.dots))),
		],
		level: [
			3,
			() => {
				world.level = Math.min(36, (world.level || 0) + randomInt(0, 3));
				const p = new Packet(21)
					.u8(world.level)
					.f32(random())
					.u8(pick([0, 0, 1, 3, 6]));
				const zero = chance(0.3);
				for (let i = 0; i < 7; i++) p.u8(zero ? 0 : randomInt(0, 8));
				receive(p);
			},
		],
		choose: [
			1,
			() => {
				receive(new Packet(23));
				passFrames(1);
				attempt(() => defly.selectSuperpower(randomInt(0, 6)));
			},
		],
		charge: [
			4,
			() =>
				receive(
					new Packet(24).f32(pick([0, 30, 100, 130])).u8(randomInt(0, 1)),
				),
		],
		clone: [
			1,
			() => {
				world.clone = 50 + randomInt(0, 3);
				receive(new Packet(25).i32(world.clone).i32(pick([OWN_ID, 11])));
				sendPlayer(world.clone);
			},
		],
		flash: [
			1,
			() =>
				receive(
					new Packet(26)
						.i32(pick([OWN_ID, 11, 12]))
						.f32(20)
						.f32(30)
						.f32(50)
						.f32(60),
				),
		],
		emp: [
			1,
			() => receive(new Packet(43).i32(OWN_ID).f32(20).f32(30).f32(50).f32(60)),
		],
		grenade: [
			1,
			() =>
				receive(
					new Packet(53)
						.i32(pick([OWN_ID, 11]))
						.f32(20)
						.f32(30)
						.f32(50)
						.f32(60),
				),
		],
		teleport: [
			1,
			() => {
				const [x, y] = randomPlace();
				receive(
					new Packet(27)
						.i32(pick([OWN_ID, 11, 12, 444]))
						.f32(x)
						.f32(y),
				);
			},
		],
		meta: [
			2,
			() => {
				const id = pick([OWN_ID, ...world.others, 16]);
				sendPlayer(
					id,
					mode === 1 || mode === 2
						? id === OWN_ID
							? world.team
							: randomInt(1, 3)
						: -1,
				);
			},
		],
		minimap: [
			4,
			() =>
				receive(
					addMapRows(
						new Packet(31).i32(pick([-OWN_ID, -11, 0, OWN_ID, 2, 3])),
						randomInt(0, 9),
					),
				),
		],
		fullMap: [1, () => receive(addMapRows(new Packet(36), randomInt(0, 30)))],
		ownedMap: [
			1,
			() => {
				const p = new Packet(37);
				for (let i = 0; i < 20; i++) addMapRows(p.i32(pick([1, 2, 3])), 1);
				receive(p);
			},
		],
		share: [
			2,
			() =>
				receive(
					new Packet(38)
						.f32(random() * 100)
						.f32(99.95)
						.f32(3),
				),
		],
		info: [
			2,
			() =>
				receive(
					new Packet(39).str(
						pick(['Ann joined the game in team #2', 'hello <b>', '\u0410dmin']),
					),
				),
		],
		chat: [
			3,
			() =>
				receive(
					new Packet(41)
						.i32(pick([OWN_ID, 11, 12, 0, -1, -2]))
						.str(
							pick([
								'hi',
								'<b>x</b>',
								'a & b',
								'',
								'great \u0415',
								'long '.repeat(12),
							]),
						),
				),
		],
		leader: [0.7, () => receive(new Packet(54).i32(pick([0, OWN_ID, 11, 0])))],
		respawnLevel: [1, () => receive(new Packet(47).i32(randomInt(0, 9)))],
		vote: [
			0.6,
			() => {
				receive(
					new Packet(48)
						.u8(3)
						.u8(4)
						.str('Alpha')
						.u8(9)
						.str('Beta')
						.u8(2)
						.str('C'),
				);
				if (chance(0.5)) attempt(() => defly.voteForMap(randomInt(0, 2)));
			},
		],
		lose: [0.3, () => receive(new Packet(55))],
		colors: [
			0.3,
			() =>
				receive(
					new Packet(57).str(
						pick(['1-5-3 - 9-77-x-2', '5-5-5-5', '6-6-6', '2-4-8-1']),
					),
				),
		],
		teamNames: [0.2, () => receive(new Packet(59).str('One;Two;Three'))],
		forced: [
			0.2,
			() => receive(new Packet(64).str(pick(['3, 5-7', '9999 4', '']))),
		],
		watchAim: [
			0.6,
			() =>
				receive(
					new Packet(58)
						.i32(1)
						.f32(random() * 6)
						.f32(randomInt(1, 20))
						.u8(randomInt(0, 1))
						.f32(pick([NaN, 40]))
						.f32(pick([30])),
				),
		],
		wall: [
			3,
			() => {
				const q = world['p' + OWN_ID];
				if (!q) return;
				buildLoop(mode, 1, [q[0], q[1]], 3, pick([1, 2, 3]));
				key('keydown', pick(['KeyW', 'KeyS', 'KeyA', 'KeyD']), 87);
				passFrames(randomInt(5, 30));
			},
		],
		gone: [1, () => fire(window, 'beforeunload', {})],
		lostContext: [
			0.15,
			() => {
				fireOnCanvas('webglcontextlost', { preventDefault() {} });
				passFrames(40);
				fireOnCanvas('webglcontextrestored', {});
				passFrames(5);
			},
		],
		buildError: [1.5, () => receive(new Packet(5).u8(randomInt(1, 5)))],
		pong: [
			4,
			() => {
				receive(new Packet(3));
			},
		],
		ping99: [0.3, () => receive(new Packet(99))],
		unknown: [0.2, () => receive(new Packet(77))],
		unavailable: [0.15, () => receive(new Packet(1))],
		otherDies: [2, () => kill(mode, pick(world.others))],
		keys: [
			14,
			() => {
				const k = pick([
					['KeyW', 87],
					['KeyS', 83],
					['KeyA', 65],
					['KeyD', 68],
					['ArrowUp', 38],
					['ArrowRight', 39],
					['ArrowLeft', 37],
					['Space', 32],
					['KeyE', 69],
					['Tab', 9],
					['KeyC', 67],
				]);
				if (chance(0.6)) key('keydown', ...k);
				else key('keyup', ...k);
			},
		],
		digits: [
			3,
			() => {
				const d = randomInt(1, 7);
				press(chance(0.8) ? 'Digit' + d : '', 48 + d);
			},
		],
		rareKeys: [
			2,
			() =>
				press(
					...pick([
						['KeyB', 66],
						['KeyL', 76],
						['KeyI', 73],
						['KeyP', 80],
						['KeyO', 79],
						['Enter', 13],
						['KeyQ', 81],
						['F5', 116],
						['', 60],
						['KeyR', 82, { metaKey: true }],
					]),
				),
		],
		type: [
			1,
			() => {
				press('Enter', 13);
				if (document.activeElement === getElement('chat-input')) {
					getElement('chat-input').value = pick(['hello', '', 'x'.repeat(300)]);
					press('Enter', 13);
				}
			},
		],
		move: [
			14,
			() =>
				fire(
					window,
					'mousemove',
					createMouseEvent(randomInt(0, 1280), randomInt(0, 720)),
				),
		],
		shoot: [
			6,
			() => {
				const b = randomInt(0, 3);
				fireOnCanvas('mousedown', createMouseEvent(600, 300, b));
				passFrames(randomInt(0, 4));
				fire(window, 'mouseup', createMouseEvent(600, 300, b));
			},
		],
		redo: [
			1,
			() => {
				const el = getElement(
					pick(['redo-last-upgrade-yes-button', 'redo-last-upgrade-no-button']),
				);
				if (el) el.click();
			},
		],
		blur: [0.5, () => fire(window, 'blur', {})],
		resize: [0.7, () => fire(window, 'resize', {})],
		wheel: [0.3, () => fire(window, 'wheel', { deltaY: 1 })],
		controls: [
			0.6,
			() => {
				getElement('controls-mwm').checked = chance(0.5);
				getElement('controls-colorblind').checked = chance(0.5);
				attempt(() => defly.changeControls());
				getElement(pick(['theme-radio1', 'theme-radio2'])).checked = true;
				attempt(() => defly.changeTheme());
				getElement('settings-disableinfolog').checked = chance(0.3);
				getElement('settings-disablechat').checked = chance(0.2);
				attempt(() => defly.changeChatSettings());
			},
		],
		chatButton: [0.5, () => attempt(() => defly.toggleChatInput())],
		slow: [0.4, () => passFrames(1, pick([120, 400, 5000]))],
	});
	const fireOnCanvas = (type, e) => {
		const hit = handlers
			.filter((x) => x.type === type && x.target.tagName === 'CANVAS')
			.pop();
		if (hit) attempt(() => hit.fn(e));
	};
	// Fingers on the screen
	let touchCount = 0;
	const activeTouches = [];
	const touchEvents = {
		start: [
			6,
			() => {
				const t = {
					identifier: ++touchCount,
					clientX: pick([200, 300, 900, 1250]),
					clientY: pick([300, 600, 690]),
				};
				activeTouches.push(t);
				fireOnCanvas('touchstart', {
					type: 'touchstart',
					changedTouches: [t],
					preventDefault() {},
				});
			},
		],
		drag: [
			14,
			() => {
				const t = pick(activeTouches);
				if (!t) return;
				const m = {
					identifier: t.identifier,
					clientX: t.clientX + randomInt(-60, 60),
					clientY: t.clientY + randomInt(-60, 60),
				};
				fireOnCanvas('touchmove', {
					type: 'touchmove',
					changedTouches: [m],
					preventDefault() {},
				});
			},
		],
		end: [
			7,
			() => {
				const t = activeTouches.shift();
				if (t)
					fireOnCanvas(chance(0.9) ? 'touchend' : 'touchcancel', {
						type: chance(0.9) ? 'touchend' : 'touchcancel',
						changedTouches: [t],
						preventDefault() {},
					});
			},
		],
		tap2: [
			3,
			() => {
				for (let i = 0; i < 2; i++) {
					const t = { identifier: ++touchCount, clientX: 500, clientY: 200 };
					fireOnCanvas('touchstart', {
						type: 'touchstart',
						changedTouches: [t],
						preventDefault() {},
					});
					passFrames(3);
					fireOnCanvas('touchend', {
						type: 'touchend',
						changedTouches: [t],
						preventDefault() {},
					});
				}
			},
		],
	};
	const pickEvent = (table) => {
		const all = Object.entries(table);
		let n = random() * all.reduce((a, [, v]) => a + v[0], 0);
		for (const [k, v] of all) if ((n -= v[0]) <= 0) return [k, v[1]];
		return all[0];
	};
	const respawn = (mode, o) => {
		attempt(() => defly.respawn());
		passFrames(3);
		startGame(mode, o);
		sendPositions();
	};
	// Random events, with a death every 50
	const play = async (mode, count, o = {}) => {
		const table = {
			...createEvents(mode),
			...(o.touch ? touchEvents : {}),
			...(o.extra || {}),
		};
		for (let i = 0; i < count; i++) {
			const [k, fn] = pickEvent(table);
			attempt(fn);
			if (i % 2 === 0) {
				world.turn += randomInt(1, 5);
				attempt(() => sendPositions());
			}
			passFrames(randomInt(0, 3));
			if (i % 97 === 50) {
				await settle();
				passFrames(1);
			}
			if (i % 50 === 49) {
				attempt(() => kill(mode, OWN_ID));
				passFrames(randomInt(1, 120));
				receive(new Packet(34).u8(0).f32(900).f32(4000).f32(1).f32(0));
				if (chance(0.5)) receive(new Packet(28).i32(pick([11, 12, 0])));
				if (chance(0.3)) attempt(() => defly.spectate());
				fireOnCanvas('mousedown', createMouseEvent(500, 300));
				passFrames(randomInt(5, 140));
				takeSnapshot(`${i} dead`);
				if (mode !== 2)
					respawn(mode, {
						shape: o.shape ?? randomInt(0, 2),
						// Without 4, Creeper mode, which was removed in January 2027
						flags: o.flags ?? randomInt(0, 7) & 3,
					});
			}
			takeSnapshot(`${i} ${k}`, i % 3 === 0);
		}
		for (let i = 0; i < 60; i++) {
			passFrames(5);
		}
		takeSnapshot('idle');
	};
	const join = async (click = true) => {
		if (click) attempt(() => defly.clickPlay());
		passFrames(3);
		if (getSocket()) getSocket().open();
		takeSnapshot('joined');
		sendPlayer(OWN_ID, world.team || -1);
		world.others.forEach((id) =>
			sendPlayer(id, world.team ? randomInt(1, 3) : -1),
		);
		await settle();
	};
	async function playFfa() {
		attempt(() => defly.selectMode(1));
		passFrames(5);
		attempt(() => defly.selectMode(0));
		passFrames(5);
		await join();
		world.walls = name === 'ffa' ? 0 : 1;
		if (name === 'ffadark') {
			receive(new Packet(56).f32(20).f32(20).f32(120).f32(90));
			await settle();
		}
		startGame(0, { shape: 0 });
		takeSnapshot('spawned');
		await settle();
		passFrames(30);
		await play(0, 900);
		receive(new Packet(40).i32(600));
		passFrames(200);
		takeSnapshot('won');
		for (const b of document.querySelectorAll('#game-won button')) {
			b.click();
			passFrames(1);
			takeSnapshot('won button');
		}
		press('Enter', 13);
	}
	async function playTeam() {
		world.team = 2;
		world.walls = name === 'team' ? 0 : 1;
		world.size = name === 'team' ? [120, 200] : [150, 150];
		await join();
		sendTeams(3);
		takeSnapshot('choose team');
		attempt(() => defly.selectTeam(2));
		passFrames(3);
		receive(new Packet(1));
		passFrames(30);
		sendTeams(3);
		passFrames(700);
		takeSnapshot('teams again');
		if (name === 'teamwalls') {
			receive(new Packet(56).f32(20).f32(20).f32(120).f32(90));
			await settle();
		}
		startGame(1);
		takeSnapshot('spawned');
		await settle();
		await play(1, 700);
		receive(new Packet(40).i32(600));
		passFrames(100);
		takeSnapshot('won');
	}
	async function playDefuse() {
		world.team = 3;
		await join();
		sendTeams(2);
		attempt(() => defly.selectTeam(3));
		passFrames(5);
		startGame(2);
		takeSnapshot('spawned');
		for (const s of [0, 1])
			receive(
				new Packet(42)
					.i32(s)
					.f32(40 + s * 60)
					.f32(50)
					.f32(6),
			);
		receive(
			new Packet(46)
				.f32(3000)
				.f32(200)
				.f32(500)
				.u8(2)
				.u8(1)
				.u8(2)
				.u8(3)
				.u8(0)
				.u8(1),
		);
		attempt(() => defly.buyGear(101));
		attempt(() => defly.sellGear(101));
		takeSnapshot('shop');
		let phase = 1;
		await play(2, 800, {
			shape: 0,
			flags: 0,
			extra: {
				round: [
					7,
					() => {
						phase = pick([1, 2, 2, 3, 4]);
						const p = new Packet(44)
							.u8(phase)
							.f32(pick([0.6, 3, 20.5, 75, 59.9]));
						if (phase === 3) p.u8(pick([2, 3])).u8(pick([0, 1, 2, 2, 3]));
						receive(p);
						if (phase === 1) {
							startGame(2);
							for (const s of [0, 1])
								receive(
									new Packet(42)
										.i32(s)
										.f32(40 + s * 60)
										.f32(50)
										.f32(6),
								);
						}
					},
				],
				spot: [
					4,
					() =>
						receive(
							new Packet(45)
								.u8(randomInt(0, 2))
								.u8(randomInt(0, 1))
								.i32(randomInt(200, 3000)),
						),
				],
				near: [
					3,
					() => {
						world['p' + OWN_ID] = [41, 50, 0, 0];
						sendPositions();
						key('keydown', 'KeyW', 87);
						passFrames(4);
					},
				],
				money: [
					1,
					() =>
						receive(
							new Packet(46)
								.f32(randomInt(0, 9999))
								.f32(200)
								.f32(500)
								.u8(randomInt(0, 5))
								.u8(1)
								.u8(2)
								.u8(3)
								.u8(0)
								.u8(1),
						),
				],
				swap: [
					0.5,
					() => {
						world.team = pick([2, 3]);
						sendPlayer(OWN_ID, world.team);
					},
				],
			},
		});
	}
	async function playDuels() {
		await join();
		const list = () => {
			const p = new Packet(60).i32(4);
			for (const id of [OWN_ID, 11, 12, 13])
				p.i32(id).i32(randomInt(0, 9)).i32(randomInt(0, 9)).u8(randomInt(0, 2));
			receive(p);
		};
		list();
		takeSnapshot('lobby');
		for (const c of document.querySelectorAll('#gm-1v1-players-header th')) {
			c.click();
			takeSnapshot('sort');
			c.click();
			takeSnapshot('sort');
		}
		attempt(() => defly.select1v1Player(11));
		takeSnapshot('select');
		attempt(() => defly.confirmChallenge(true));
		attempt(() => defly.select1v1Player(12));
		list();
		attempt(() => defly.confirmChallenge(false));
		attempt(() => defly.select1v1Player(OWN_ID));
		attempt(() => defly.select1v1Player(13));
		attempt(() => defly.confirmChallenge(true));
		takeSnapshot('challenge');
		receive(new Packet(62).i32(12).i32(2).i32(12).i32(13));
		attempt(() => defly.answerChallenge(12, true));
		attempt(() => defly.answerChallenge(13, false));
		receive(new Packet(63).i32(11).u8(0));
		receive(new Packet(63).i32(11).u8(1));
		takeSnapshot('answers');
		press('Enter', 13);
		getElement('chat-input').value = 'hey';
		press('Enter', 13);
		for (let i = 0; i < 5; i++) {
			receive(new Packet(63).i32(11).u8(2));
			startGame(4, { shape: i % 3 });
			takeSnapshot('duel');
			await play(4, 49 * 2, { extra: { lobby: [2, list] } });
			receive(
				new Packet(40)
					.i32(pick([OWN_ID, 11, 0]))
					.i32(pick([11, OWN_ID]))
					.u8(randomInt(0, 1)),
			);
			passFrames(160);
			takeSnapshot('result');
			attempt(() => getElement('gm-1v1-button-continue').click());
			passFrames(60);
			takeSnapshot('continue');
			receive(new Packet(28).i32(11));
			takeSnapshot('spectate');
			for (const b of [
				'spectate-1v1-previous-button',
				'spectate-1v1-next-button',
				'back-to-1v1-lobby-button',
			])
				getElement(b).click();
			receive(
				new Packet(41)
					.i32(0)
					.str(
						pick([
							'1v1RESULT/0/7/11',
							'1v1RESULT/1/11/12',
							'1v1RESULT/2/12/13',
							'1v1RESULT/2/7/13',
						]),
					),
			);
			receive(new Packet(61).i32(13));
			takeSnapshot('left');
			list();
		}
		getSocket().end();
		passFrames(30);
		takeSnapshot('closed');
		for (const el of document.querySelectorAll('.alert-popup .close-button'))
			el.click();
		passFrames(20);
		takeSnapshot('after close');
	}
	async function playTournament() {
		world.walls = 1;
		answers.push(null, ' abc ');
		attempt(() => defly.joinTourney());
		attempt(() => defly.joinTourney());
		passFrames(5);
		takeSnapshot('joining');
		await join(false);
		if (!getSocket()) return;
		const mode = name === 'epic' ? 1 : 0;
		world.team = mode ? 2 : 0;
		if (mode) sendTeams(3, true);
		startGame(mode);
		takeSnapshot('spawned');
		if (name === 'organizer') receive(new Packet(28).i32(11));
		await play(mode, 500, {
			extra: {
				admin: [
					14,
					() =>
						press(
							...pick([
								['KeyJ', 74],
								['KeyI', 73],
								['KeyO', 79],
								['KeyR', 82],
								['KeyT', 84],
								['KeyY', 89],
								['KeyN', 78],
								['KeyM', 77],
								['KeyF', 70],
								['KeyH', 72],
							]),
						),
				],
				list: [
					2,
					() => {
						const l = getElement('admin-player-list');
						if (!l) sendTeams(3, true);
						passFrames(650);
					},
				],
				fullMap37: [
					2,
					() => {
						const p = new Packet(37);
						for (let i = 0; i < 20; i++) addMapRows(p.i32(pick([1, 2, 3])), 1);
						receive(p);
					},
				],
			},
		});
	}
	async function playConnection() {
		await join();
		passFrames(3);
		if (name === 'lost') {
			setServerList(() => 'not json', 200);
			attempt(() => defly.selectMode(2));
			passFrames(600, 50);
			setServerList(
				(m) => JSON.stringify({ LOCAL: { uri: 'localhost:1/' + m } }),
				500,
			);
			attempt(() => defly.selectMode(1));
			passFrames(5);
			takeSnapshot('no list');
		}
		if (name === 'direct') {
			startGame(0);
			passFrames(20);
			takeSnapshot('playing');
			await play(0, 60);
			receive(new Packet(98));
			passFrames(3);
			takeSnapshot('kicked');
			for (const el of document.querySelectorAll('.alert-popup .close-button'))
				el.click();
			passFrames(20);
			takeSnapshot('bye');
		} else {
			getSocket().end();
			takeSnapshot('failed');
			passFrames(10);
			for (const el of document.querySelectorAll('.alert-popup .close-button'))
				el.click();
			passFrames(20);
			takeSnapshot('failed ok');
			attempt(() => defly.clickPlay());
			startGame(0);
			passFrames(20);
			getSocket().end();
			passFrames(200);
			takeSnapshot('lost');
			for (const el of document.querySelectorAll('.alert-popup .close-button'))
				el.click();
			passFrames(120);
			takeSnapshot('lost ok');
			attempt(() => defly.backToHomepage());
			takeSnapshot('home again');
		}
	}
	async function playSmallMap() {
		world.size = [34, 22];
		world.walls = 1;
		takeSnapshot('start');
		await join();
		startGame(0, { shape: 0 });
		takeSnapshot('spawned');
		await play(0, 500, { shape: 0, touch: true });
	}
	async function playSavedSettings() {
		takeSnapshot('start');
		world.team = 2;
		await join();
		sendTeams(2);
		attempt(() => defly.selectTeam(2));
		startGame(2);
		await play(2, 200, { shape: 0 });
	}
	async function playPhone() {
		world.team = 2;
		await join();
		sendTeams(3);
		attempt(() => defly.selectTeam(2));
		startGame(1);
		takeSnapshot('spawned');
		await play(1, 700, { touch: true });
	}
	async function playMapEditor() {
		takeSnapshot('editor');
		const at = (x, y) => fire(window, 'mousemove', createMouseEvent(x, y));
		const ekey = (k, c, kc) => {
			key(
				'keydown',
				c ?? 'Key' + k.toUpperCase(),
				kc ?? k.toUpperCase().charCodeAt(0),
				{ key: k },
			);
			key(
				'keyup',
				c ?? 'Key' + k.toUpperCase(),
				kc ?? k.toUpperCase().charCodeAt(0),
				{ key: k },
			);
		};
		const file = async (text, type) => {
			const el = openedFileInputs.pop();
			if (!el) return;
			const dt = new DataTransfer();
			dt.items.add(new File([text], 'm.txt', { type }));
			el.files = dt.files;
			el.dispatchEvent(new Event('change'));
			await wait(60);
			await settle();
		};
		const build = (pts) => {
			for (const [x, y] of pts) {
				at(x, y);
				passFrames(2);
				key('keydown', 'Space', 32, { key: ' ' });
				passFrames(20);
				key('keyup', 'Space', 32, { key: ' ' });
			}
		};
		const squares = [
			[
				[500, 250],
				[640, 250],
				[640, 420],
				[500, 420],
				[500, 250],
			],
			[
				[800, 200],
				[900, 260],
				[850, 400],
				[800, 200],
			],
			[
				[640, 250],
				[760, 300],
				[640, 420],
			],
		];
		for (let n = 0; n < squares.length; n++) {
			build(squares[n]);
			takeSnapshot('square ' + n);
			fireOnCanvas('mousedown', createMouseEvent(5, 5, 0));
			fire(window, 'mouseup', createMouseEvent(5, 5, 0));
			passFrames(5);
			const [x, y] = [
				[570, 330],
				[840, 280],
				[680, 330],
			][n];
			at(x, y);
			ekey('f');
			passFrames(20);
			takeSnapshot('filled ' + n);
		}
		at(570, 330);
		ekey('f');
		passFrames(20);
		takeSnapshot('emptied');
		ekey('f');
		passFrames(5);
		for (const k of ['y', 'u', 'r', 'r', 'r', 'r', 't', 't', 'g', 'x']) {
			ekey(k);
			passFrames(3);
			takeSnapshot('key ' + k);
		}
		at(700, 300);
		for (const k of ['y', 'u', 'r', 't']) ekey(k);
		for (const [k, c, kc] of [
			['+', 'Equal', 187],
			['+', 'Equal', 187],
			['-', 'Minus', 189],
			['=', 'Equal', 187],
		]) {
			ekey(k, c, kc);
			passFrames(2);
			takeSnapshot('zoom ' + k);
		}
		fire(window, 'wheel', { deltaY: -1 });
		fire(window, 'wheel', { deltaY: 1 });
		answers.push('4', null);
		ekey('n');
		build([
			[300, 300],
			[350, 340],
		]);
		ekey('n');
		takeSnapshot('team color');
		attempt(() => defly.editor.toggleHelp());
		attempt(() => defly.editor.downloadMap());
		takeSnapshot('map');
		answers.push('10', '10', '60', '60');
		attempt(() => defly.editor.kothBounds());
		passFrames(2);
		takeSnapshot('koth');
		attempt(() => defly.editor.downloadMap());
		answers.push('');
		attempt(() => defly.editor.kothBounds());
		takeSnapshot('no koth');
		for (let i = 0; i < 3; i++) {
			attempt(() => defly.editor.mapShape());
			passFrames(3);
			takeSnapshot('shape');
		}
		answers.push('100', '80');
		attempt(() => defly.editor.mapDim());
		passFrames(3);
		takeSnapshot('size');
		for (const text of [
			'MAP_WIDTH 100\nMAP_HEIGHT 90\nKOTH 10 10 40 40\nt 0 20 20\nt 1 50 50 3\ns 1 30 30 2\ns 2 60 60\nd 1 10 10\nd 2 40 10\nd 3 40 40 2\nd 4 10 40\nl 1 2\nl 2 3\nl 3 4\nl 4 1\nl 4 1\nl 9 1\nl\nz 1 2 3 4\nz 1 99\n',
			'MAP_SHAPE 1\nMAP_WIDTH 100\nMAP_HEIGHT 200\nd 1 10 10 1 3\nz\n',
			'MAP_SHAPE 2\r\nMAP_WIDTH 100\r\nMAP_HEIGHT 50\r\n',
			'MAP_SHAPE 1\nMAP_WIDTH 300\nMAP_HEIGHT 50\n',
		]) {
			attempt(() => defly.editor.loadMap());
			passFrames(20);
			await file(text, 'text/plain');
			passFrames(5);
			takeSnapshot('loaded');
			attempt(() => defly.editor.downloadMap());
		}
		ekey('b');
		passFrames(20);
		const c = document.createElement('canvas');
		c.width = 30;
		c.height = 50;
		const blob = await new Promise((ok) => c.toBlob(ok));
		await file(blob, 'image/png');
		await wait(50);
		passFrames(3);
		takeSnapshot('background');
		for (let i = 0; i < 60; i++) {
			at(randomInt(0, 1280), randomInt(0, 720));
			const k = pick(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
			key(chance(0.6) ? 'keydown' : 'keyup', k, k.charCodeAt(3), { key: '' });
			if (chance(0.3)) build([[randomInt(300, 900), randomInt(100, 600)]]);
			if (chance(0.2)) {
				fireOnCanvas('mousedown', createMouseEvent(1, 1, 0));
				fire(window, 'mouseup', createMouseEvent(1, 1, 0));
			}
			if (chance(0.15)) ekey('f');
			passFrames(randomInt(1, 20));
			takeSnapshot('edit ' + i);
		}
	}
	async function playMapEditorAreas() {
		const at = (x, y) => {
			fire(window, 'mousemove', createMouseEvent(x, y));
			passFrames(12);
		};
		const ekey = (k) => {
			const p = [
				'Key' + k.toUpperCase(),
				k.toUpperCase().charCodeAt(0),
				{ key: k },
			];
			key('keydown', ...p);
			key('keyup', ...p);
			passFrames(20);
		};
		const dot = (x, y) => {
			at(x, y);
			key('keydown', 'Space', 32, { key: ' ' });
			passFrames(3);
			key('keyup', 'Space', 32, { key: ' ' });
			passFrames(20);
		};
		const cancel = () => {
			at(630, 690);
			fireOnCanvas('mousedown', createMouseEvent(5, 5, 0));
			fire(window, 'mouseup', createMouseEvent(5, 5, 0));
			passFrames(5);
		};
		const loop = (pts) => {
			for (const p of [...pts, pts[0]]) dot(...p);
			cancel();
		};
		const map = (n) => {
			attempt(() => defly.editor.downloadMap());
			takeSnapshot(n);
		};
		const s = 1 + (window.comparison.seed % 5) * 0.06;
		const T = (x, y) => [
			Math.round(640 + (x - 640) * s),
			Math.round(360 + (y - 360) * s),
		];
		const shapes = [
			[T(420, 200), T(560, 200), T(500, 320)],
			[T(700, 330), T(760, 190), T(860, 200)],
			[T(400, 420), T(560, 400), T(600, 540), T(430, 560)],
			[T(700, 420), T(700, 560), T(860, 560), T(850, 430)],
		];
		shapes.forEach((pts, n) => {
			loop(pts);
			const c = [0, 1].map(
				(i) => pts.reduce((t, p) => t + p[i], 0) / pts.length,
			);
			at(...c);
			ekey('f');
			map('fill ' + n);
		});
		for (const [n, pts] of shapes.entries()) {
			const c = [0, 1].map(
				(i) => pts.reduce((t, p) => t + p[i], 0) / pts.length,
			);
			if (n % 2) {
				at(...c);
				ekey('f');
				map('empty ' + n);
			}
		}
		at(...T(620, 360));
		ekey('f');
		map('outside');
		dot(...T(560, 200));
		dot(...T(700, 330));
		cancel();
		at(...T(640, 250));
		ekey('f');
		map('open loop');
		for (const b of [
			['20', '10', '105', '70'],
			['60', '30', '150', '100'],
			[''],
		]) {
			answers.push(...b);
			attempt(() => defly.editor.kothBounds());
			passFrames(3);
			map('koth');
		}
		answers.push('2');
		ekey('n');
		dot(...T(500, 320));
		dot(...T(640, 420));
		cancel();
		at(...T(520, 330));
		ekey('f');
		map('other team at the same place');
		for (const p of [T(480, 240), T(780, 240), T(500, 480), T(780, 500)]) {
			at(...p);
			ekey('f');
			map('toggle');
		}
	}
	async function playSkinEditor() {
		includeSkinList(true);
		passFrames(3);
		takeSnapshot('skin editor');
		const c = document.createElement('canvas');
		c.width = c.height = 32;
		c.getContext('2d').fillRect(4, 4, 20, 20);
		const blob = await new Promise((ok) => c.toBlob(ok));
		const data = c.toDataURL();
		const give = async (id, files) => {
			const dt = new DataTransfer();
			files.forEach((f) => dt.items.add(f));
			getElement(id).files = dt.files;
			getElement(id).dispatchEvent(new Event('change'));
			await wait(60);
			await settle();
			passFrames(3);
		};
		await give('skin-editor-input', [
			new File([blob], 'hull', { type: 'image/png' }),
			new File([blob], 'fan', { type: 'image/png' }),
		]);
		takeSnapshot('images');
		const change = (el, v, type) => {
			if (type === 'check') el.checked = v;
			else el.value = v;
			el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input'));
			passFrames(2);
		};
		change(getElement('skin-editor-base'), 'hull');
		change(getElement('skin-editor-notint'), 'fan');
		change(getElement('skin-editor-size'), '0.8');
		takeSnapshot('model');
		const add = () =>
			[...document.querySelectorAll('#skin-editor-rotors > button')]
				.pop()
				.click();
		add();
		add();
		takeSnapshot('rotors');
		for (const row of document.querySelectorAll('#skin-editor-rotors > div')) {
			change(row.querySelector('select'), 'fan');
			const f = row.querySelectorAll('input');
			['0.5', '-0.2', '2', '0.7', '1', String(randomInt(0, 2))].forEach(
				(v, i) => change(f[i], v),
			);
			[6, 7, 8].forEach((i) => change(f[i], chance(0.5), 'check'));
			takeSnapshot('rotor');
		}
		getElement('show-collision-circle').checked = true;
		getElement('show-collision-circle').dispatchEvent(new Event('change'));
		passFrames(5);
		takeSnapshot('circle');
		getElement('stance-idle').click();
		passFrames(3);
		takeSnapshot('idle');
		getElement('stance-moving').click();
		passFrames(3);
		takeSnapshot('moving');
		document.querySelector('#skin-editor-rotors > div button').click();
		passFrames(2);
		takeSnapshot('removed');
		attempt(() => defly.saveSkin());
		takeSnapshot('saved');
		await give('skin-upload-input', [
			new File(
				[
					JSON.stringify({
						spec: {
							base: 'a',
							notint: 'b',
							rotors: [{ img: 'a', x: 0, y: 0, speed: 3, size: 1 }],
							size: 1,
						},
						images: { a: data, b: data },
					}),
				],
				's.txt',
			),
		]);
		takeSnapshot('uploaded');
		getElement('skin-editor-game-sprites').value = 'player2';
		await give('skin-editor-input2', [
			new File([blob], 'x.png', { type: 'image/png' }),
		]);
		takeSnapshot('sprite replaced');
		attempt(() => defly.clearSkin());
		passFrames(3);
		takeSnapshot('cleared');
		attempt(() => defly.closeSkinEditor());
		passFrames(3);
		await settle();
		takeSnapshot('closed');
	}
	const games = {
		ffa: playFfa,
		ffadark: playFfa,
		team: playTeam,
		teamwalls: playTeam,
		defuse: playDefuse,
		duel: playDuels,
		organizer: playTournament,
		epic: playTournament,
		direct: playConnection,
		lost: playConnection,
		small: playSmallMap,
		config: playSavedSettings,
		mobile: playPhone,
		mapeditor: playMapEditor,
		mapfill: playMapEditorAreas,
		skineditor: playSkinEditor,
	};
	if (!['mapeditor', 'skineditor', 'mapfill'].includes(name)) {
		if (['ffa', 'organizer', 'mobile', 'config'].includes(name))
			await useHomePage();
		else {
			takeSnapshot('home');
			passFrames(70);
			takeSnapshot('home later');
		}
		includeSkinList(false);
	}
	await games[name]();
};
