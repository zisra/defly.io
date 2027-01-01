// A browser without chance: runs before the client and replaces its clock, random
// numbers, connection, storage and dialogs, so that two versions of the client can
// be compared step by step. See docs/client.md.
(() => {
	const RealDate = Date;
	// Timers of a worker are not slowed down while the page is hidden.
	const worker = new Worker(
		URL.createObjectURL(
			new Blob([
				'onmessage = (e) => setTimeout(() => postMessage(e.data[0]), e.data[1]);',
			]),
		),
	);
	const waiting = new Map();
	let waits = 0;
	worker.onmessage = (e) => {
		const ok = waiting.get(e.data);
		waiting.delete(e.data);
		ok();
	};
	const wait = (ms) =>
		new Promise((ok) => {
			waiting.set(++waits, ok);
			worker.postMessage([waits, ms]);
		});
	const createRandom = (a) => () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const game = window.comparison.game;
	// ---- Clock: time only passes in passFrames() ----
	const START_TIME = 1900000000000;
	let clock = START_TIME - 1e6;
	let nextId = 1;
	let timers = new Map();
	let frames = new Map();
	window.setTimeout = (fn, d, ...a) => {
		timers.set(nextId, { at: clock + Math.max(1, +d || 0), fn, a });
		return nextId++;
	};
	window.setInterval = (fn, d, ...a) => {
		timers.set(nextId, {
			at: clock + Math.max(1, +d || 0),
			fn,
			a,
			every: Math.max(1, +d || 0),
		});
		return nextId++;
	};
	window.clearTimeout = window.clearInterval = (id) => {
		timers.delete(id);
	};
	window.requestAnimationFrame = (fn) => {
		frames.set(nextId, fn);
		return nextId++;
	};
	window.cancelAnimationFrame = (id) => {
		frames.delete(id);
	};
	window.Date = class extends RealDate {
		constructor(...a) {
			if (a.length) super(...a);
			else super(clock);
		}
		static now() {
			return Math.trunc(clock);
		}
	};
	performance.now = () => clock - START_TIME + 2e6;
	let random = createRandom(1);
	Math.random = () => random();
	const log = [];
	let errors = 0;
	// An error is part of the result: the old client may fail at the same place.
	// Except for badges that changed while loading, see docs/client.md.
	const attempt = (fn) => {
		try {
			return fn();
		} catch (e) {
			errors++;
			if (!/reading 'texture'/.test(e.message)) log.push('throws ' + e.name);
			lastErrors.push(String(e.stack).slice(0, 300));
		}
	};
	const lastErrors = [];
	function advance(ms) {
		const end = clock + ms;
		for (let guard = 0; guard < 5000; guard++) {
			let best = null;
			let id = 0;
			for (const [k, t] of timers)
				if (
					t.at <= end &&
					(!best || t.at < best.at || (t.at === best.at && k < id))
				) {
					best = t;
					id = k;
				}
			if (!best) break;
			clock = Math.max(clock, best.at);
			if (best.every) best.at = clock + best.every;
			else timers.delete(id);
			attempt(() => best.fn(...best.a));
		}
		clock = end;
		const list = [...frames.values()];
		frames.clear();
		for (const fn of list) attempt(() => fn(performance.now()));
	}
	// ---- Browser: what would ask, leave or download is only written down ----
	window.__reload = () => log.push('reload');
	window.onerror = (m, s, l, c, e) => {
		log.push('uncaught ' + (e && e.name));
		lastErrors.push(String(e && e.stack));
	};
	for (const k of ['log', 'error'])
		console[k] = (...a) =>
			log.push(
				k +
					' ' +
					a
						.map((x) =>
							x instanceof Error
								? x.name
								: typeof x === 'object' && x
									? '[object]'
									: String(x),
						)
						.join(' '),
			);
	const answers = [];
	window.prompt = (...a) => {
		log.push('prompt ' + a.join('|'));
		return answers.length ? answers.shift() : null;
	};
	window.open = (...a) => {
		log.push('open ' + a.join());
	};
	const handlers = [];
	const addListener = EventTarget.prototype.addEventListener;
	EventTarget.prototype.addEventListener = function (type, fn, o) {
		handlers.push({ target: this, type, fn });
		return addListener.call(this, type, fn, o);
	};
	const removeListener = EventTarget.prototype.removeEventListener;
	EventTarget.prototype.removeEventListener = function (type, fn, o) {
		const i = handlers.findIndex(
			(h) => h.target === this && h.type === type && h.fn === fn,
		);
		if (i >= 0) handlers.splice(i, 1);
		return removeListener.call(this, type, fn, o);
	};
	const fire = (target, type, event) => {
		for (const h of handlers.filter(
			(h) => h.target === target && h.type === type,
		))
			attempt(() => h.fn.call(target, event));
	};
	const RealBlob = Blob;
	window.Blob = class extends RealBlob {
		constructor(parts, o) {
			super(parts, o);
			if (typeof parts[0] === 'string')
				log.push('blob ' + parts.join('') + JSON.stringify(o));
		}
	};
	URL.createObjectURL = () => 'blob:fake';
	URL.revokeObjectURL = () => {};
	HTMLAnchorElement.prototype.dispatchEvent = function () {
		log.push('download ' + this.download + ' ' + this.getAttribute('href'));
		return true;
	};
	const inputClick = HTMLInputElement.prototype.click;
	const openedFileInputs = [];
	HTMLInputElement.prototype.click = function () {
		if (this.type === 'file') {
			log.push('file dialog');
			openedFileInputs.push(this);
		} else inputClick.call(this);
	};
	const observed = [];
	window.IntersectionObserver = class {
		constructor(cb) {
			this.cb = cb;
		}
		observe(t) {
			observed.push([this, t]);
		}
		unobserve() {}
	};
	const showPictures = (n) => {
		for (const [o, t] of observed.splice(0, n))
			attempt(() => o.cb([{ isIntersecting: true, target: t }]));
	};
	class Socket extends EventTarget {
		static list = [];
		static CONNECTING = 0;
		static OPEN = 1;
		static CLOSING = 2;
		static CLOSED = 3;
		constructor(url) {
			super();
			this.url = url;
			this.readyState = 0;
			Socket.list.push(this);
			log.push('connect ' + url);
		}
		send(d) {
			const b = new Uint8Array(d.buffer || d);
			sent++;
			log.push('send ' + [...b].join(','));
		}
		close() {
			log.push('close');
			if (this.readyState < 2) {
				this.readyState = 2;
				window.setTimeout(() => this.end(), 5);
			}
		}
		end() {
			this.readyState = 3;
			attempt(() => fire(this, 'close', { type: 'close' }));
		}
		open() {
			this.readyState = 1;
			fire(this, 'open', {});
		}
		get(b) {
			fire(this, 'message', { data: b });
		}
	}
	let sent = 0;
	window.WebSocket = Socket;
	const event = {
		id: 1,
		title: 'Cup <b>',
		details: 'All & more',
		ts: String(START_TIME + 3600e3 * 30),
		duration: 2,
	};
	let serverText = (mode) =>
		JSON.stringify({
			LOCAL: { uri: 'localhost:1/' + mode },
			...(['organizer', 'epic'].includes(game)
				? { TR: { uri: 'localhost:1/t' } }
				: {}),
		}) +
		(game === 'ffa'
			? ''
			: '\nevent=' +
				JSON.stringify({
					...event,
					...(game === 'team'
						? { ts: String(START_TIME - 60e3) }
						: game === 'organizer'
							? { results: '/results/1', code: 'ABC' }
							: game === 'duel'
								? { ts: String(START_TIME + 20e3) }
								: {}),
				}));
	let serverStatus = 200;
	const RealXMLHttpRequest = XMLHttpRequest;
	window.XMLHttpRequest = class extends RealXMLHttpRequest {
		open(m, u, ...a) {
			if (String(u).startsWith('/servers/')) {
				this.fake = u;
				log.push('list ' + u);
			} else super.open(m, u, ...a);
		}
		send(...a) {
			if (!this.fake) return super.send(...a);
			const mode = this.fake.match(/\d/)[0];
			window.setTimeout(() => {
				Object.defineProperty(this, 'readyState', { value: 4 });
				Object.defineProperty(this, 'status', { value: serverStatus });
				Object.defineProperty(this, 'responseText', {
					value: serverText(mode),
				});
				this.onreadystatechange();
			}, 40);
		}
	};
	// Every image load is tracked, so that settle() can wait for all of them.
	// They load one after another, because the order they finish in decides the order of some sprites.
	const loading = new Set();
	const queue = [];
	const srcProperty = Object.getOwnPropertyDescriptor(
		HTMLImageElement.prototype,
		'src',
	);
	const nextImage = () => {
		if (!queue.length) return;
		const [img, v] = queue[0];
		const done = () => {
			queue.shift();
			loading.delete(img);
			nextImage();
		};
		addListener.call(img, 'load', done, { once: true });
		addListener.call(img, 'error', done, { once: true });
		srcProperty.set.call(img, v);
	};
	Object.defineProperty(HTMLImageElement.prototype, 'src', {
		...srcProperty,
		get() {
			return (
				queue.find(([img]) => img === this)?.[1] ?? srcProperty.get.call(this)
			);
		},
		set(v) {
			if (!v || this.isConnected || this.dataset.plain)
				return srcProperty.set.call(this, v);
			loading.add(this);
			queue.push([this, v]);
			if (queue.length === 1) nextImage();
		},
	});
	if (game === 'mobile') {
		Object.defineProperty(navigator, 'userAgent', {
			value: 'Mozilla/5.0 (Linux; Android 14) Mobile Chrome/130',
		});
		document.addEventListener('x', () => {});
		Element.prototype.requestFullscreen = () => log.push('fullscreen');
	}
	// Every frame has a storage of its own, so that several can run side by side.
	{
		const items = {};
		const own = {
			getItem: (k) => (Object.hasOwn(items, k) ? items[k] : null),
			setItem: (k, v) => {
				items[k] = String(v);
			},
			removeItem: (k) => {
				delete items[k];
			},
			clear: () => {
				for (const k in items) delete items[k];
			},
		};
		Object.defineProperty(window, 'localStorage', {
			configurable: true,
			value: new Proxy(own, {
				get: (t, k) => t[k] ?? items[k],
				ownKeys: () => Object.keys(items),
				getOwnPropertyDescriptor: (t, k) =>
					Object.hasOwn(items, k)
						? { value: items[k], enumerable: true, configurable: true }
						: undefined,
			}),
		});
	}
	localStorage.clear();
	// Saved settings of some games
	const store =
		{
			ffadark: {
				darkTheme: 1,
				moveWithMouse: 1,
				username: 'Dark',
				playerSkin: 5,
				playerSkinColor: 3,
				badge: 4,
				quality: 0.8,
				chatSize: 3,
				gameMode: 0,
			},
			team: { gameMode: 1, colorBlindMode: 1, chatSize: 1 },
			teamwalls: { gameMode: 1, infologDisabled: 1, trackPadFriendlyMode: 1 },
			defuse: { gameMode: 2, darkTheme: 1 },
			duel: { gameMode: 4, networkFrameShiftMin: 1, networkFrameShiftMax: 5 },
			mobile: { gameMode: 1, gamesPlayed: 3 },
			lost: { gameMode: 3, quality: 0.6 },
			organizer: { badge: 7 },
			small: { gameMode: 0, darkTheme: 1, initialGameMode: 1 },
			config: {
				chatDisabled: 1,
				infologDisabled: 1,
				initialGameMode: 2,
				keyBindings: JSON.stringify({
					SHOOT: [{ button: 0 }, { code: 'KeyF', keyCode: 70 }],
					UP: [{ code: 'KeyG', keyCode: 71 }, {}],
					...(window.comparison.seed
						? {
								MUP: [null, { keyCode: 90 }],
								MDOWN: [{}, { button: 4 }],
								MLEFT: [],
								MRIGHT: [{ code: 'KeyP' }],
								BUILD: [{ button: 2 }],
								SUPERPOWER: [{ keyCode: 222 }],
								TLEFT: [],
								TRIGHT: [],
								TEAMMATES: [],
								MOVEWMOUSE: [{ code: 'KeyC', keyCode: 67 }],
							}
						: {}),
				}),
				skinEditorImages: '{}',
			},
		}[game] || {};
	for (const [k, v] of Object.entries(store)) localStorage.setItem(k, v);
	// ---- Snapshots: the page and all sprites as text ----
	let PIXI;
	let roots = [];
	window.watchPixi = (p) => {
		PIXI = p;
		for (const R of [p.WebGLRenderer, p.CanvasRenderer]) {
			const render = R.prototype.render;
			R.prototype.render = function (root, ...a) {
				roots.push(root);
				return render.call(this, root, ...a);
			};
		}
	};
	// What PixiJS counts for itself, and copies that the cleanup of 2027-01 removed
	const skipKeys = new Set([
		'uid',
		'_uid',
		'dirty',
		'clearDirty',
		'fastRectDirty',
		'boundsDirty',
		'cachedSpriteDirty',
		'_transformID',
		'_textureID',
		'_transformTrimmedID',
		'_textureTrimmedID',
		'vertexDirty',
		'_boundsID',
		'_lastBoundsID',
		'_localBoundsID',
		'localStyleID',
		'canvasPadding',
		'_lastUpdate',
		'styleID',
		'canvasTintDirty',
		'filling',
		'name',
		'r',
		'startTime',
		'animInterval',
	]);
	// Properties with another name before that cleanup
	const RENAMED = { density: 'd', tiltSpeed: 'tiltAngleIncremental' };
	const formatNumber = (v) => (Object.is(v, -0) ? '0' : String(v));
	function describeSprite(o, depth = 0) {
		if (depth > 8) return '';
		let s =
			(o instanceof PIXI.Text
				? 'Text'
				: o instanceof PIXI.Graphics
					? 'Graphics'
					: o instanceof PIXI.Sprite
						? 'Sprite'
						: 'Container') +
			`(${formatNumber(o.x)},${formatNumber(o.y)};${formatNumber(o.scale?.x)},${formatNumber(o.scale?.y)};${formatNumber(o.rotation)})`;
		for (const k0 of Object.keys(o).sort((a, b) =>
			(RENAMED[a] ?? a) < (RENAMED[b] ?? b) ? -1 : 1,
		)) {
			const k = RENAMED[k0] ?? k0;
			const v = o[k0];
			if (
				!skipKeys.has(k) &&
				!k.startsWith('_') &&
				['number', 'string', 'boolean'].includes(typeof v)
			)
				s += ` ${k}=${typeof v === 'number' ? formatNumber(v) : v}`;
		}
		if (o._texture)
			s +=
				' tex=' +
				(o instanceof PIXI.Text ? '' : o._texture.textureCacheIds?.[0]) +
				' tint=' +
				o.tint +
				' w=' +
				formatNumber(o._width) +
				' h=' +
				formatNumber(o._height);
		if (o instanceof PIXI.Text)
			s +=
				' text=' +
				o._text +
				JSON.stringify(o._style?._fill) +
				o._style?._fontSize;
		if (o.graphicsData)
			s +=
				' g=' +
				o.graphicsData
					.map((g) =>
						[
							g.lineWidth,
							g.lineColor,
							g.lineAlpha,
							g.fillColor,
							g.fillAlpha,
							!!g.fill,
							JSON.stringify(
								g.shape.points
									? [...g.shape.points]
									: {
											x: g.shape.x,
											y: g.shape.y,
											w: g.shape.width,
											r: g.shape.radius,
										},
							),
						].join(),
					)
					.join('/');
		if (o.linePath) s += ' path=' + o.linePath.map((l) => l && l.lineId).join();
		if (o.lines) s += ' lines=' + o.lines.map((l) => l.lineId).join();
		if (o.shield)
			s +=
				' shield{' +
				[
					o.shield.state,
					o.shield.appearPercent,
					o.shield.lastAppearTurn,
					formatNumber(o.shield.alpha),
					o.shield.visible,
				] +
				'}';
		if (o.shieldAppearAnim !== undefined) s += ' saa=' + !!o.shieldAppearAnim;
		if (o.dotBlastAnim !== undefined) s += ' dba=' + !!o.dotBlastAnim;
		if (o.rotors)
			s +=
				' rotors=' +
				o.rotors
					.map((r) => formatNumber(r.sprite.rotation) + r.sprite.visible)
					.join();
		return (
			s +
			'\n' +
			(o.children || [])
				.map((c) => ' '.repeat(depth + 1) + describeSprite(c, depth + 1))
				.join('')
		);
	}
	const shorten = (v) =>
		v.length > 300 && v.startsWith('data:') ? 'data:' + hash(v) : v;
	let withSkins = true;
	function describeElement(e) {
		if (e.nodeType === 3) return e.nodeValue.replace(/\s+/g, ' ').trim();
		if (e.nodeType !== 1 || e.tagName === 'SCRIPT') return '';
		if (!withSkins && ['skin-popup', 'badge-popup'].includes(e.id)) return '';
		let s = '<' + e.tagName;
		for (const a of [...e.attributes]
			.filter((k) => k.name !== 'class' || k.value)
			.sort((p, q) => (p.name < q.name ? -1 : 1))) {
			if (e.tagName === 'TR' && (a.value === 'gm1-player-' || a.name === '+id'))
				continue; // a typo in the live client
			s += ` ${a.name}=${shorten(a.name === 'style' ? a.value.split(/;\s*/).filter(Boolean).sort().join('; ') : a.value)}`;
		}
		if ('value' in e && typeof e.value === 'string')
			s += ' v=' + shorten(e.value);
		if (e.checked) s += ' checked';
		if (e === document.activeElement) s += ' focus';
		if (e.id === 'minimap-canvas')
			s +=
				' map=' +
				hash(
					String(e.width + 'x' + e.height) +
						(e.width
							? [
									...e.getContext('2d').getImageData(0, 0, e.width, e.height)
										.data,
								].join('')
							: ''),
				);
		s += '>';
		for (const c of e.childNodes) s += describeElement(c);
		return s + '</>\n';
	}
	function hash(s) {
		let a = 0xdeadbeef;
		let b = 0x41c6ce57;
		for (let i = 0; i < s.length; i++) {
			const c = s.charCodeAt(i);
			a = Math.imul(a ^ c, 2654435761);
			b = Math.imul(b ^ c, 1597334677);
		}
		return (a >>> 0).toString(36) + (b >>> 0).toString(36);
	}
	const steps = [];
	const labels = [];
	let capture = -1;
	let text = null;
	function takeSnapshot(label, full = true) {
		const s =
			label +
			'\n' +
			log.splice(0).join('\n') +
			'\n' +
			(full
				? describeElement(document.body) +
					'\n' +
					JSON.stringify(Object.entries(localStorage).sort()).replace(
						/data:[^"\\]+/g,
						shorten,
					) +
					location.hash +
					'\n'
				: '') +
			[...new Set(roots)].map((r) => describeSprite(r)).join('\n');
		roots = [];
		if (steps.length === capture) text = s;
		steps.push(hash(s));
		labels.push(label);
	}
	const passFrames = (n, ms = 1000 / 60) => {
		for (let i = 0; i < n; i++) {
			roots = [];
			advance(ms);
		}
	};
	async function settle() {
		// real time, until all pictures are there
		for (let i = 0; i < 400; i++) {
			await wait(5);
			const busy =
				loading.size > 0 ||
				Object.values(PIXI.utils.BaseTextureCache).some((t) => t.isLoading) ||
				PIXI.loader.loading ||
				(PIXI.loader.progress > 0 && PIXI.loader.progress < 100) ||
				[...document.images].some((im) => im.src && !im.complete);
			if (!busy) {
				if (i > 1) return;
			} else i = Math.min(i, 390);
		}
	}
	// ---- Packets and input ----
	class Packet {
		constructor(op) {
			this.b = [op];
		}
		num(n, f, v) {
			const d = new DataView(new ArrayBuffer(n));
			d[f](0, v);
			for (let i = 0; i < n; i++) this.b.push(d.getUint8(i));
			return this;
		}
		u8(v) {
			this.b.push(v & 255);
			return this;
		}
		i16(v) {
			return this.num(2, 'setInt16', v);
		}
		i32(v) {
			return this.num(4, 'setInt32', v);
		}
		f32(v) {
			return this.num(4, 'setFloat32', v);
		}
		str(s) {
			this.u8(s.length);
			for (const c of s)
				this.b.push(c.charCodeAt(0) >> 8, c.charCodeAt(0) & 255);
			return this;
		}
		get buf() {
			return new Uint8Array(this.b).buffer;
		}
	}
	const key = (type, code, keyCode, extra = {}) => {
		const e = Object.create(KeyboardEvent.prototype);
		const p = {
			isTrusted: true,
			code,
			keyCode,
			key: extra.key ?? code,
			metaKey: false,
			preventDefault() {},
			stopPropagation() {},
			returnValue: undefined,
			...extra,
		};
		for (const k in p)
			Object.defineProperty(e, k, { value: p[k], writable: true });
		fire(window, type, e);
	};
	const press = (code, kc, extra) => {
		key('keydown', code, kc, extra);
		key('keyup', code, kc, extra);
	};
	const createMouseEvent = (x, y, b = 0) => ({
		clientX: x,
		clientY: y,
		button: b,
		target: document.body,
		preventDefault() {},
		stopPropagation() {},
	});
	window.runGame = async (captureStep) => {
		capture = captureStep;
		for (let i = 0; i < 2000; i++) {
			advance(1000 / 60);
			await wait(3);
			if (
				document.getElementById('homepage-loaded').style.display === 'block' &&
				i > 20 &&
				document.querySelectorAll('#skin-list .card').length > 0
			)
				break;
		}
		await settle();
		passFrames(5);
		await settle();
		// From here on everything is deterministic.
		const still = (o) => {
			if (o.rotors) o.rotors.forEach((x) => (x.sprite.rotation = 0));
			(o.children || []).forEach(still);
		};
		clock = START_TIME;
		random = createRandom(7);
		passFrames(2);
		[...new Set(roots)].forEach(still);
		await settle();
		clock = START_TIME + 1000;
		random = createRandom(7);
		log.length = 0;
		roots = [];
		await window.playGame(game, {
			random: createRandom(
				[...game].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) +
					window.comparison.seed * 977,
			),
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
			includeSkinList: (isIncluded) => (withSkins = isIncluded),
			setServerList: (getText, status) => {
				serverText = getText;
				serverStatus = status;
			},
		});
		return {
			steps,
			labels,
			text,
			sent,
			errors,
			lastErrors: lastErrors.slice(0, 12),
		};
	};
})();
