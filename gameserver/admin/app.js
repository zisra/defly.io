const $ = (id) => document.getElementById(id);
const page = $("page");
const MODES = { 0: "FFA", 1: "Team", 2: "Defuse", 4: "1v1" };
const SKILLS = ["Player speed", "Bullet speed", "Bullet range", "Reload speed", "Build range", "Tower shield", "Tower health"];
const POWERS = ["Dual fire", "Speed boost", "Clone", "Shield", "Flashbang", "Teleport", "Grenade"];
// The numbers, names and shades of the client.
const COLORS = [["Blue", 4021759], ["Red", 16594229], ["Dark Green", 32823], ["Orange", 16747050], ["Purple", 9587711], ["Sky Blue", 5625343],
  ["Green", 1630751], ["Pink", 16144895], ["Yellow", 16252714], ["Rose", 16736174], ["Lime", 9698816], ["Turquoise", 65468]];
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const SKIN_SETS = { Tiger: [129], "Star Wars": range(114, 121), Paper: range(130, 135), Creeper: range(72, 78) };

// ---- helpers ----

/** Creates an element. Text always goes in as text, so names cannot inject HTML. */
function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...children.flat().filter((c) => c != null && c !== false));
  return e;
}
const soft = (text) => el("p", { className: "soft" }, text);
const button = (text, className, onclick, ariaLabel) => el("button", { type: "button", className, onclick, ...(ariaLabel && { ariaLabel }) }, text);
const count = (n, what) => `${n} ${what}${n === 1 ? "" : "s"}`;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let noteTimer;
function note(text, error = false) {
  $("note").textContent = text;
  $("note").className = error ? "error" : "";
  $("note").hidden = false;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => ($("note").hidden = true), error ? 8000 : 4000);
}
async function api(path, method = "GET", body, headers = {}) {
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(path, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) show(false);
  if (!res.ok) throw new Error(data.message || "The server answered with an error");
  return data;
}
/** Runs an action, reports the result and reloads what it changed. */
async function act(run, then) {
  try {
    const r = await run();
    if (r?.message) note(r.message);
    await then?.();
  } catch (e) {
    note(e.message, true);
  }
}
function table(heads, rows) {
  // A head starting with # is a column of numbers.
  const cls = heads.map((h) => (h.startsWith("#") ? "num" : ""));
  return el("div", { className: "scroll" }, el("table", {},
    el("thead", {}, el("tr", {}, heads.map((h, i) => el("th", { className: cls[i] }, h.replace("#", ""))))),
    el("tbody", {}, rows.map((r) => el("tr", {}, r.map((c, i) => el("td", { className: cls[i] }, c ?? "")))))));
}
const head = (title, ...more) => el("div", { className: "head" }, el("h1", {}, title), more);
function tabs(names, current, pick) {
  return el("div", { className: "tabs" }, Object.entries(names).map(([id, name]) => {
    const b = button(name, "", () => pick(+id));
    b.setAttribute("aria-pressed", +id === current);
    return b;
  }));
}

// ---- rooms ----

async function rooms() {
  const list = el("div");
  const banned = el("div", { className: "item" });
  const summary = el("p", { className: "soft" });
  const text = el("input", { name: "text", maxLength: 120, placeholder: "Message to all players", required: true, ariaLabel: "Message" });
  const load = async () => {
    const all = (await api("/api/admin/rooms")).rooms;
    const sum = (k) => all.reduce((n, r) => n + r.info[k], 0);
    summary.textContent = `${count(sum("players"), "player")} and ${count(sum("bots"), "bot")} in ${count(all.length, "room")}`;
    const { bans } = await api("/api/admin/bans");
    banned.replaceChildren(...(bans.length ? [el("h2", {}, "Banned"), table(["Name", "Until", ""], bans.map((b) => [b.name, new Date(b.until * 1000).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }),
      button("Lift ban", "small", () => act(() => api(`/api/admin/bans/${b.id}`, "DELETE"), load))]))] : []));
    list.replaceChildren(...(all.length ? all.map((r) => room(r, load)) : [el("p", { className: "empty" }, "No open rooms. One opens as soon as somebody plays.")]));
  };
  page.replaceChildren(head("Rooms", summary),
    el("form", { className: "actions", onsubmit: (e) => { e.preventDefault(); act(() => api("/api/admin/announce", "POST", { text: text.value }), () => (text.value = "")); } },
      el("div", { className: "grow" }, text), el("button", {}, "Send")),
    list, banned);
  await load();
  return load;
}
function room({ info, players }, load) {
  const teams = info.mode === 1 || info.mode === 2;
  const url = `/api/admin/rooms/${info.id}`;
  return el("div", { className: "item" },
    el("div", { className: "actions" },
      el("div", {}, el("h2", {}, `${MODES[info.mode]} room ${info.id}${info.tournament ? ", tournament" : ""}`),
        soft(`${info.players} of ${info.capacity} players${info.bots ? `, ${count(info.bots, "bot")}` : ""}, ${(info.mean_tick_us / 1000).toFixed(2)} ms per tick`)),
      button("Watch", "small", () => watch(info)),
      button("Close room", "small bad", () => confirm("Close this room and disconnect everybody in it?") && act(() => api(url, "DELETE"), load))),
    players.length > 0 && table(["Name", ...(teams ? ["#Team"] : []), "#Level", "#Score", "#Kills", "#Deaths", ""], players.map((p) => [
      p.name + (p.alive ? "" : " (out)"), ...(teams ? [p.team ? p.team - 1 : ""] : []), p.level, p.score, p.kills, p.deaths,
      p.bot ? "" : el("span", { className: "pair" },
        button("Kick", "small bad", () => confirm(`Remove ${p.name} from this game? They can join again.`) && act(() => api(`${url}/players/${p.id}`, "DELETE"), load)),
        button("Ban", "small bad", () => confirm(`Ban ${p.name} for 24 hours? This also keeps out others on the same internet connection.`) && act(() => api(`${url}/players/${p.id}/ban`, "POST", { name: p.name }), load))),
    ])));
}

/** Shows a room from above, as it is right now. */
function watch(info) {
  const image = el("img", { alt: "Live map of the room" });
  const status = soft("Loading");
  const d = dialog(`${MODES[info.mode]} room ${info.id}`, el("div", { className: "live" }, image, status));
  const next = () => {
    const now = new Image();
    now.onload = () => { image.src = now.src; status.textContent = "Live, every second"; timer = setTimeout(next, 1000); };
    now.onerror = () => { status.textContent = "This room is closed."; };
    now.src = `/api/admin/rooms/${info.id}/map?${Date.now()}`;
  };
  let timer;
  d.addEventListener("close", () => { clearTimeout(timer); timer = null; image.remove(); });
  next();
}

// ---- settings ----

/** { fields, modes, xp } from the server, and unsaved changes by mode. */
let schema;
const drafts = {};
let mode = 0;

/**
 * Lists the settings of a mode. `draft` holds the values that differ from
 * `defaults`; it is changed in place.
 */
function settingsForm(mode, defaults, draft, changed, skip = []) {
  const value = (key) => draft[key] ?? defaults[key];
  const rows = {};
  const set = (key, v) => {
    if (same(v, value(key))) return;
    if (same(v, defaults[key])) delete draft[key]; else draft[key] = v;
    rows[key].mark();
    // The maps hint at missing teams, and the teams warn about maps with bases.
    if (key === "TEAM_COUNT") rows.MAP_FILE?.draw();
    if (key === "MAP_FILE") {
      rows.TEAM_COUNT?.draw();
      form.refresh();
    }
    changed();
  };
  const setOther = (key, v) => {
    if (key === "TEAM_COUNT") {
      const teams = teamRows(value);
      for (let i = 0; teams.filter((t) => t.on).length < v; i++) teams[i].on = true;
      storeTeams(teams, (k, v) => k in rows && set(k, v));
    } else set(key, v);
    rows[key].draw();
  };
  const groups = new Map();
  const shown = schema.fields.filter((f) => f.modes.includes(mode) && !skip.includes(f.key));
  const teamFields = shown.filter((f) => TEAM_KEYS.includes(f.key));
  for (const field of shown) {
    if (teamFields.indexOf(field) > 0) continue; // Part of the list of teams.
    const covers = teamFields.includes(field) ? teamFields : [field];
    const f = covers === teamFields ? { ...field, label: "Teams", help: mode === 1 ? "A team without a name is called like its color." : "", kind: { type: "teams" } } : field;
    const reset = button("Reset", "small quiet", () => { for (const { key } of covers) set(key, defaults[key]); rows[f.key].draw(); });
    const control = el("div", { className: "control", role: "group", ariaLabel: f.label });
    const wide = ["skills", "powers", "times", "text", "maps", "teams", "skins"].includes(f.kind.type);
    const row = el("div", { className: `setting ${wide ? "wide" : ["bool", "off"].includes(f.kind.type) ? "toggle" : ""}`, title: covers.map((c) => c.key).join(", ") },
      el("div", {}, el("div", { className: "name" }, el("span", {}, f.label), reset), f.help && soft(f.help)), control);
    row.words = [f, ...covers].map((c) => `${c.label} ${c.help} ${c.key} ${c.group}`).join(" ").toLowerCase();
    row.rare = () => covers.every((c) => c.advanced) && !covers.some((c) => c.key in draft);
    // The open field is only played without maps.
    row.useless = () => ["MAP_SIZE", "MAP_SHAPE"].includes(f.key) && value("MAP_FILE").length > 0;
    const entry = {
      mark: () => { const c = covers.some((c) => c.key in draft); row.classList.toggle("changed", c); reset.hidden = !c; },
      draw: () => { control.replaceChildren(...[CONTROLS[f.kind.type](f, value(f.key), (v) => set(f.key, v), value, mode, setOther, (k, v) => k in rows && set(k, v))].flat()); entry.mark(); },
    };
    for (const c of covers) rows[c.key] = entry;
    entry.draw();
    if (!groups.has(f.group)) groups.set(f.group, el("section", {}, el("h2", {}, f.group)));
    groups.get(f.group).append(row);
  }
  // Rarely needed settings stay folded until they are changed, searched for or asked for.
  let words = "";
  let all = false;
  const toggle = button("", "", () => { all = !all; form.refresh(); });
  const form = el("div", {}, ...groups.values(), toggle);
  form.refresh = (find = words) => {
    words = find;
    let folded = 0;
    for (const s of groups.values()) {
      let any = false;
      for (const row of s.querySelectorAll(".setting")) {
        const rare = row.rare();
        folded += rare;
        row.hidden = words ? !row.words.includes(words) : row.useless() || (rare && !all);
        any ||= !row.hidden;
      }
      s.hidden = !any;
    }
    toggle.hidden = !!words || (!all && !folded);
    toggle.textContent = all ? "Show fewer settings" : `Show ${folded} more settings`;
  };
  form.refresh();
  return form;
}

function number(f, value, set, props) {
  const input = el("input", { type: "number", value, required: true, ariaLabel: f.label, ...props });
  input.onchange = () => (input.reportValidity() ? set(+input.value) : null);
  return input;
}
const cell = (name, input) => el("label", {}, name, input);

// The server stores the teams as a number and lists by position, which may be shorter.
const TEAM_KEYS = ["TEAM_COUNT", "TEAM_COLORS", "TEAM_NAMES", "MAX_TEAM_PLAYER_PERCENTAGE"];
/** All twelve possible teams: those that play, then the others in the colors that are left. */
function teamRows(get) {
  const [colors, names, shares] = TEAM_KEYS.slice(1).map((k) => get(k) ?? []);
  const teams = range(1, get("TEAM_COUNT")).map((n, i) => ({ on: true, color: colors[i] ?? n, name: names[i] ?? "", share: shares[i] ?? 0 }));
  const free = range(1, COLORS.length).filter((c) => !teams.some((t) => t.color === c));
  return [...teams, ...free.slice(0, COLORS.length - teams.length).map((color) => ({ on: false, color, name: "", share: 0 }))];
}
function storeTeams(teams, set) {
  const on = teams.filter((t) => t.on);
  const list = (values, empty) => { while (values.length && values.at(-1) === empty) values.pop(); return values; };
  const colors = on.map((t) => t.color);
  set("TEAM_COLORS", same(colors, range(1, on.length)) ? [] : colors);
  set("TEAM_NAMES", list(on.map((t) => t.name), ""));
  set("MAX_TEAM_PLAYER_PERCENTAGE", list(on.map((t) => t.share), 0));
  set("TEAM_COUNT", on.length);
}
const CONTROLS = {
  maps: (f, v, set, get, mode, setOther) => {
    const draw = (list) => { set(list); box.replaceChildren(...content(list)); };
    const content = (list) => {
      const chosen = list.map(findMap).filter(Boolean);
      // What the chosen maps are made for, but the settings do not provide.
      const teams = mode === 1 ? Math.max(0, ...chosen.map((m) => m.teams)) : 0;
      const hints = [
        teams > get("TEAM_COUNT") && ["Some bases stay empty: a chosen map has them for " + teams + " teams.", `Use ${teams} teams`, () => setOther("TEAM_COUNT", teams)],
        mode < 2 && !get("KOTH_MODE") && chosen.some((m) => m.koth) && ["A chosen map marks a hill, but King of the hill is off.", "Turn it on", () => { setOther("KOTH_MODE", true); box.replaceChildren(...content(list)); }],
      ].filter(Boolean);
      return [
        chosen.length > 0
          ? el("div", { className: "maps small" }, chosen.map((m) => el("div", { className: "card" }, preview(m), el("span", { className: "title" }, m.title),
              button("×", "remove", () => draw(list.filter((id) => id !== m.id)), `Remove ${m.title}`))))
          : soft({ 2: "None chosen, so Crossing is played.", 4: "None chosen, so Arena is played." }[mode] ?? "None chosen, so the open field is played."),
        el("div", {}, button("Choose maps", "", () => chooseMaps(mode, list, f.kind.max, draw))),
        ...hints.map(([text, label, run]) => el("div", { className: "actions" }, soft(text), button(label, "small", run))),
      ];
    };
    const box = el("div", { className: "chosen" });
    box.append(...content(v));
    return box;
  },
  int: (f, v, set) => [number(f, v, set, { min: f.kind.min, max: f.kind.max, step: 1 }), el("span", { className: "unit" }, f.kind.unit)],
  number: (f, v, set) => [number(f, v, set, { min: f.kind.min, max: f.kind.max, step: "any" }), el("span", { className: "unit" }, f.kind.unit)],
  frames: (f, v, set) => [number(f, +(v / 60).toFixed(3), (n) => set(Math.round(n * 60)), { min: 0, max: f.kind.max / 60, step: "any" }), el("span", { className: "unit" }, "seconds")],
  share: (f, v, set) => [number(f, +(v * 100).toFixed(2), (n) => set(+(n / 100).toFixed(4)), { min: 0, max: 100, step: "any" }), el("span", { className: "unit" }, "percent")],
  // Stored as "disable", shown the right way round.
  off: (f, v, set) => CONTROLS.bool(f, !v, (on) => set(!on)),
  bool: (f, v, set) => el("input", { type: "checkbox", className: "switch", checked: v, ariaLabel: f.label, onchange: (e) => set(e.target.checked) }),
  choice: (f, v, set) => el("select", { ariaLabel: f.label, onchange: (e) => set(+e.target.value) }, f.kind.options.map((o, i) => el("option", { value: i, selected: i === v }, o))),
  xp: (f, v, set) => {
    const level = (xp) => schema.xp.findLastIndex((need) => xp >= need);
    const xp = number(f, v, (n) => { lv.value = level(n); set(n); }, { min: 0, max: schema.xp.at(-1), step: 1 });
    const lv = number(f, level(v), (n) => { xp.value = schema.xp[n]; set(schema.xp[n]); }, { min: 0, max: 32, step: 1, ariaLabel: "Starting level" });
    return [cell("Level", lv), cell("XP", xp)];
  },
  text: (f, v, set) => el("div", { className: "grow" }, el("input", { value: v, maxLength: f.kind.max, ariaLabel: f.label, onchange: (e) => set(e.target.value.trim()) })),
  times: (f, v, set) => {
    const inputs = POWERS.map((name, i) => number(f, v[i], () => set(inputs.map((n) => +n.value)), { min: f.kind.min, max: f.kind.max, step: "any", ariaLabel: `${f.label}: ${name}` }));
    return el("div", { className: "cells" }, POWERS.map((name, i) => cell(name, inputs[i])));
  },
  skills: (f, v, set) => {
    const inputs = SKILLS.map((name, i) => number(f, v[i], () => set(inputs.map((n) => +n.value)), { min: 0, max: 32, step: 1, ariaLabel: name }));
    return el("div", { className: "cells" }, SKILLS.map((name, i) => cell(name, inputs[i])));
  },
  powers: (f, v, set) => {
    const boxes = POWERS.map((_, i) => el("input", { type: "checkbox", checked: v.includes(i), onchange: () => set(range(0, 6).filter((n) => boxes[n].checked)) }));
    return el("div", { className: "checks" }, POWERS.map((name, i) => el("label", {}, boxes[i], name)));
  },
  teams: (f, v, set, get, mode, setOther, setAny) => {
    const fixed = mode !== 1; // Defuse always has a blue and a red team.
    const teams = teamRows(get).filter((t) => t.on || !fixed);
    const list = el("div", { className: "teams" });
    const store = () => storeTeams(teams, setAny);
    const draw = () => {
      const on = teams.filter((t) => t.on).length;
      list.replaceChildren(...teams.map((t) => {
        const [color, shade] = COLORS[t.color - 1];
        const swatch = el("span", { className: "swatch" });
        swatch.style.background = `#${shade.toString(16).padStart(6, "0")}`;
        const share = number({ label: `${color}: largest share of players in percent` }, t.share, (n) => { t.share = n; store(); }, { min: 0, max: 100, step: "any", disabled: !t.on });
        return el("div", { className: `team${t.on ? "" : " off"}` },
          !fixed && el("input", { type: "checkbox", className: "switch", checked: t.on, disabled: t.on && on === 2, title: t.on && on === 2 ? "At least two teams have to play" : "", ariaLabel: `${color} plays`, onchange: (e) => {
            t.on = e.target.checked;
            store();
            draw();
            list.children[teams.indexOf(t)].querySelector(".switch").focus();
          } }),
          fixed ? el("div", { className: "color" }, swatch, color) : el("div", { className: "color" }, swatch, el("select", { ariaLabel: `Color of ${t.name || color}`, disabled: !t.on, onchange: (e) => {
            const picked = +e.target.value;
            // Two teams never look the same: the other one takes the old color.
            const other = teams.find((o) => o !== t && o.color === picked);
            if (other) other.color = t.color;
            t.color = picked;
            store();
            draw();
            list.children[teams.indexOf(t)].querySelector("select").focus();
          } }, COLORS.map(([name], n) => el("option", { value: n + 1, selected: n + 1 === t.color }, name)))),
          !fixed && el("input", { className: "title", value: t.name, maxLength: 20, placeholder: color, ariaLabel: `Name of ${color}`, disabled: !t.on, onchange: (e) => { t.name = e.target.value = e.target.value.trim(); store(); } }),
          el("label", { className: "share" }, "Max", share, "%"));
      }));
    };
    draw();
    const bases = mode === 1 && (get("MAP_FILE") ?? []).map(findMap).some((m) => m?.teams > 0);
    const more = el("div", { className: "advanced" }, soft("Max is the largest share of all players a team may have. It is closed when one more would exceed that. 0 means no limit."));
    const open = (yes) => { list.classList.toggle("shares", yes); more.hidden = !yes; toggle.ariaExpanded = yes; };
    const toggle = button("Advanced", "small quiet", () => open(more.hidden));
    open(fixed || teams.some((t) => t.share > 0));
    return [bases && el("p", { className: "warning" }, "A chosen map has team bases. They go to the teams in this order, so turning one off in the middle moves the later teams to other bases."),
      !fixed && toggle, more, list].filter(Boolean);
  },
  skins: (f, v, set) => {
    const read = () => (input.value.match(/\d+/g) ?? []).map(Number);
    const input = el("input", { value: v.join(" "), placeholder: "Skin numbers, for example 114 115 129", ariaLabel: f.label, inputMode: "numeric", onchange: () => { input.value = read().join(" "); set(read()); } });
    return [el("div", { className: "grow" }, input), ...Object.entries(SKIN_SETS).map(([name, ids]) => button(name, "small", () => {
      input.value = [...new Set([...read(), ...ids])].join(" ");
      set(read());
    }))];
  },
};

const modeInfo = (id) => schema.modes.find((m) => m.id === id);
const unsaved = (id) => drafts[id] && !same(sorted(drafts[id]), sorted(modeInfo(id).changes));
const sorted = (o) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1));
const markNav = () => document.querySelector('nav a[href="#settings"]').classList.toggle("unsaved", !!schema && schema.modes.some((m) => unsaved(m.id)));

async function settings() {
  const here = visit;
  [schema] = await Promise.all([api("/api/admin/settings"), loadAtlas()]);
  if (here !== visit) return;
  const draw = () => {
    const info = modeInfo(mode);
    const draft = (drafts[mode] ??= { ...info.changes });
    const bar = el("div", { id: "save" });
    const changed = () => {
      markNav();
      bar.hidden = !unsaved(mode);
      const keys = new Set([...Object.keys(draft), ...Object.keys(info.changes)]);
      const n = new Set([...keys].filter((k) => !same(draft[k], info.changes[k])).map((k) => (TEAM_KEYS.includes(k) ? "teams" : k))).size;
      status.textContent = count(n, "unsaved change");
    };
    const save = (restart) => act(() => api(`/api/admin/settings/${mode}`, "PUT", { changes: draft, restart }), async () => {
      schema = await api("/api/admin/settings");
      delete drafts[mode];
      draw();
    });
    const status = el("span", { className: "grow" });
    bar.append(status,
      button("Discard", "quiet", () => { delete drafts[mode]; draw(); }),
      button("Save and restart rooms", "", () => confirm(`Everybody in a running ${MODES[mode]} room is disconnected after 10 seconds. Continue?`) && save(true)),
      button("Save", "primary", () => save(false)));
    const form = settingsForm(mode, info.defaults, draft, changed);
    const search = el("input", { type: "search", placeholder: "Find a setting", ariaLabel: "Find a setting", oninput: () => form.refresh(search.value.trim().toLowerCase()) });
    page.replaceChildren(head("Settings", tabs(MODES, mode, (id) => { mode = id; draw(); })),
      el("div", { className: "actions" }, el("div", { className: "grow" }, search),
        button("Reset all", "", () => { if (confirm(`Set everything in ${MODES[mode]} back to its default? Nothing is saved yet.`)) { drafts[mode] = {}; draw(); } })),
      el("p", { className: "soft intro" }, "Saved settings are used from the next game on."),
      form, bar);
    changed();
  };
  draw();
}

// ---- tournaments ----

async function tournaments() {
  [schema] = await Promise.all([api("/api/admin/settings"), loadAtlas()]);
  const list = el("div");
  const form = el("div", { hidden: true });
  const open = button("New tournament", "primary", () => { if (form.hidden) act(() => newTournament(form, load)); else form.hidden = true; });
  const load = async () => {
    const all = (await api("/api/tournaments")).tournaments.sort((a, b) => b.starts_at - a.starts_at);
    list.replaceChildren(...(all.length ? all.map((t) => tournament(t, load, () => act(() => newTournament(form, load, t), () => scrollTo(0, 0)))) : [el("p", { className: "empty" }, "No tournaments yet.")]));
  };
  page.replaceChildren(head("Tournaments", open), form, list);
  await load();
}
function tournament(t, load, again) {
  const over = t.status === "finished";
  const held = t.settings.KOTH_MODE;
  return el("div", { className: "item" },
    el("div", { className: "actions" },
      el("div", {}, el("h2", {}, t.name), soft(`${MODES[t.mode]}, ${new Date(t.starts_at * 1000).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}, ${t.minutes} minutes, ${t.status}`),
        !over && el("p", { className: "soft" }, "To watch it as an invisible organizer, ", el("a", { href: "/?streamTourney", target: "_blank" }, "open the game"), ", join the tournament and enter ", el("code", {}, t.organizer_code))),
      button("Copy", "small", again),
      button(over ? "Delete" : "Cancel", "small bad", () => confirm(`Remove "${t.name}"${over ? " and its results" : ""}?`) && act(() => api(`/api/tournaments/${t.code}`, "DELETE"), load))),
    t.results.length > 0 && table(["#Place", "Name", "#Kills", "#Deaths", ...(held ? ["#Seconds held"] : []), "#Score"],
      t.results.slice(0, 20).map((r, i) => [i + 1, r.name, r.kills, r.deaths, ...(held ? [r.held] : []), r.score])));
}
/** The form for a new tournament. `from` is a saved config or an earlier tournament to copy. */
async function newTournament(box, load, from) {
  let presets = (await api("/api/admin/presets")).presets;
  let id = 0;
  let draft = {};
  const soon = new Date(Date.now() + 3600e3 - new Date().getTimezoneOffset() * 60e3).toISOString().slice(0, 14) + "00";
  const f = {
    name: el("input", { maxLength: 60, required: true, value: from?.name ?? "" }),
    starts: el("input", { type: "datetime-local", value: soon, required: true }),
    minutes: el("input", { type: "number", min: 1, max: 360, value: 30, required: true }),
  };
  const more = el("details", { className: "more" }, el("summary", {}, "Settings"));
  const modes = el("div");
  // Two large teams, unless something else is loaded.
  const pick = (m, values = m === 1 ? { TEAM_COUNT: 2, PLAYERS_PER_TEAM: 50, TOURNAMENT_MODE: true } : {}) => {
    id = m;
    draft = { ...values };
    modes.replaceChildren(tabs({ 0: "FFA", 1: "Team" }, m, (n) => n !== id && pick(n)));
    more.replaceChildren(more.firstChild, settingsForm(m, modeInfo(m).defaults, draft, () => {}, ["BOTS"]));
  };
  const use = (p) => {
    f.minutes.value = p.minutes;
    pick(p.mode, p.settings);
  };
  const saved = el("div", { className: "actions presets" });
  const drawSaved = (current = "") => {
    saved.hidden = !presets.length;
    const choice = el("select", { ariaLabel: "Saved config", onchange: () => {
      const p = presets.find((p) => p.name === choice.value);
      if (p) use(p); else { f.minutes.value = 30; pick(id); }
      drawSaved(choice.value);
    } }, el("option", { value: "" }, "Default settings"), presets.map((p) => el("option", { value: p.name, selected: p.name === current }, `${p.name} (${MODES[p.mode]}, ${p.minutes} min)`)));
    saved.replaceChildren(cell("Saved config", choice), ...(current ? [button("Delete config", "small bad", () => confirm(`Delete the config "${current}"? Tournaments that used it stay as they are.`)
      && act(() => api(`/api/admin/presets/${encodeURIComponent(current)}`, "DELETE"), async () => { presets = (await api("/api/admin/presets")).presets; drawSaved(); }))] : []));
  };
  /** Everything that differs from the defaults, and the team rules even if they do not. */
  const values = () => {
    const usual = modeInfo(id).defaults;
    return { ...(id === 1 && { TEAM_COUNT: usual.TEAM_COUNT, PLAYERS_PER_TEAM: usual.PLAYERS_PER_TEAM, TOURNAMENT_MODE: usual.TOURNAMENT_MODE }), ...draft };
  };
  const save = () => {
    if (!f.minutes.reportValidity()) return;
    const name = prompt("Name of the config", saved.querySelector("select")?.value || f.name.value)?.trim();
    if (!name || presets.some((p) => p.name === name) && !confirm(`Replace the config "${name}"?`)) return;
    act(() => api("/api/admin/presets", "POST", { name, mode: id, minutes: +f.minutes.value, settings: values() }), async () => {
      presets = (await api("/api/admin/presets")).presets;
      drawSaved(name);
    });
  };
  if (from) use(from); else pick(0);
  drawSaved();
  box.replaceChildren(el("form", { onsubmit: (e) => {
    e.preventDefault();
    act(async () => {
      await api("/api/tournaments", "POST", { name: f.name.value, mode: id, starts_at: Math.floor(new Date(f.starts.value) / 1000), minutes: +f.minutes.value, settings: values() });
      box.hidden = true;
      return { message: "Tournament created" };
    }, load);
  } }, saved, el("div", { className: "fields" }, cell("Name", f.name), cell("Starts", f.starts), cell("Minutes", f.minutes)),
    el("div", { className: "actions" }, modes), more,
    el("div", { className: "actions" }, el("button", { className: "primary" }, "Create"), button("Save as config", "", save))));
  box.hidden = false;
  f.name.focus();
}

// ---- maps ----

let atlas = [];
const loadAtlas = async () => {
  atlas = (await api("/api/admin/maps")).maps.sort((a, b) => a.library - b.library || a.title.localeCompare(b.title, "en", { numeric: true }));
};
const findMap = (id) => atlas.find((m) => m.id === id);
const mapUrl = (m, what) => `/api/admin/maps/${encodeURIComponent(m.id)}/${what}`;
const preview = (m) => el("img", { src: mapUrl(m, "preview"), alt: "", loading: "lazy", draggable: false });
const facts = (m) => [`${m.width}×${m.height}${["", " hexagon", " circle"][m.shape]}`, m.teams > 0 && `${m.teams} teams`, m.koth && "hill", m.bombs > 0 && "bombs"].filter(Boolean).join(", ");
const KINDS = {
  All: () => true,
  "Team bases": (m) => m.teams > 0,
  "King of the hill": (m) => m.koth,
  Defuse: (m) => m.bombs > 0,
  "1v1": (m) => m.modes.includes(4),
  "My maps": (m) => !m.library,
};

/** Search, kinds and a grid of maps. `card` makes the entry of a map. */
function mapBrowser(all, card) {
  let kind = "All";
  const kinds = Object.keys(KINDS).filter((k) => k === "All" || (all.some(KINDS[k]) && !all.every(KINDS[k])));
  const cards = all.map((m) => [m, card(m), `${m.title} ${m.id}`.toLowerCase()]);
  const search = el("input", { type: "search", placeholder: "Find a map", ariaLabel: "Find a map", oninput: () => draw() });
  const none = el("p", { className: "empty", hidden: true }, "No map matches.");
  const bar = el("div", { className: "kinds" });
  const draw = () => {
    const words = search.value.trim().toLowerCase().split(/\s+/);
    let shown = 0;
    for (const [m, e, text] of cards) shown += !(e.hidden = !KINDS[kind](m) || !words.every((w) => text.includes(w)));
    none.hidden = shown > 0;
    bar.replaceChildren(...kinds.map((k) => el("button", { type: "button", className: "chip", ariaPressed: k === kind, onclick: () => { kind = k; draw(); } }, k)));
  };
  draw();
  return el("div", { className: "browser" }, el("div", { className: "filters" }, search, kinds.length > 1 && bar), el("div", { className: "maps" }, cards.map((c) => c[1])), none);
}
function dialog(title, ...content) {
  const d = el("dialog", { ariaLabel: title, onclose: () => d.remove(), onclick: (e) => { if (e.target === d) d.close(); } });
  d.append(el("div", { className: "sheet" }, el("div", { className: "top" }, el("h2", { className: "grow" }, title), button("×", "quiet close", () => d.close(), "Close")), ...content));
  document.body.append(d);
  d.showModal();
  return d;
}
/** Lets the admin pick the maps of a mode; the number shows the order. */
function chooseMaps(mode, list, max, done) {
  let chosen = list.filter(findMap);
  const cards = {};
  const status = el("span", { className: "grow soft" });
  const mark = () => {
    for (const [id, c] of Object.entries(cards)) {
      const n = chosen.indexOf(id) + 1;
      c.ariaPressed = n > 0;
      c.querySelector(".order").textContent = n || "";
    }
    status.textContent = chosen.length ? `${count(chosen.length, "map")} chosen${chosen.length > 1 ? ", played in this order" : ""}` : "None chosen";
  };
  const browser = mapBrowser(atlas.filter((m) => m.modes.includes(mode)), (m) => (cards[m.id] = el("button", { type: "button", className: "card", onclick: () => {
    if (chosen.includes(m.id)) chosen = chosen.filter((id) => id !== m.id);
    else if (chosen.length < max) chosen.push(m.id);
    else note(`At most ${max} maps`, true);
    mark();
  } }, preview(m), el("span", { className: "order" }), el("span", { className: "title" }, m.title), el("span", { className: "soft" }, facts(m)))));
  mark();
  const d = dialog(`Maps for ${MODES[mode]}`, browser, el("div", { className: "bottom" }, status,
    button("Clear", "quiet", () => { chosen = []; mark(); }),
    button("Use these maps", "primary", () => { d.close(); done(chosen); })));
}

const mapsOf = (mode) => modeInfo(mode).changes.MAP_FILE ?? modeInfo(mode).defaults.MAP_FILE;
async function maps() {
  const box = el("div");
  const load = async () => {
    [schema] = await Promise.all([api("/api/admin/settings"), loadAtlas()]);
    box.replaceChildren(mapBrowser(atlas, (m) => {
      const used = m.modes.filter((id) => mapsOf(id).includes(m.id)).map((id) => MODES[id]);
      return el("button", { type: "button", className: "card", onclick: () => mapDetails(m, load) }, preview(m), el("span", { className: "title" }, m.title),
        el("span", { className: "soft" }, facts(m)), used.length > 0 && el("span", { className: "used" }, `Used in ${used.join(", ")}`));
    }));
  };
  const file = el("input", { type: "file", accept: ".txt", multiple: true, hidden: true, onchange: () => {
    const files = [...file.files];
    file.value = "";
    if (files.length) act(async () => {
      for (const f of files) {
        try { await api("/api/createMap", "POST", { name: f.name.replace(/\.txt$/i, ""), data: await f.text() }); }
        catch (e) { throw new Error(`${f.name}: ${/UNIQUE/.test(e.message) ? "this map is already stored" : e.message}`); }
      }
      return { message: `${count(files.length, "map")} uploaded` };
    }).then(() => act(load));
  } });
  page.replaceChildren(head("Maps", el("div", { className: "actions" }, button("Upload files", "", () => file.click()), el("a", { className: "button", href: "/?map-editor" }, "Open map editor"), file)), box);
  await load();
}
function mapDetails(m, load) {
  const use = (mode, on) => {
    const list = mapsOf(mode).filter((id) => id !== m.id);
    if (on) list.push(m.id);
    return act(async () => {
      await api(`/api/admin/settings/${mode}`, "PUT", { changes: { ...modeInfo(mode).changes, MAP_FILE: list } });
      if (drafts[mode]) drafts[mode].MAP_FILE = list;
      return { message: on ? `${MODES[mode]} plays ${m.title} from the next game on` : `Taken out of ${MODES[mode]}` };
    }, load);
  };
  const file = async () => (await fetch(mapUrl(m, "file"))).text();
  const d = dialog(m.title, el("div", { className: "details" }, preview(m), el("div", {},
    soft(`${facts(m)}, ${count(m.towers, "tower")}`),
    el("h3", {}, "Play in"),
    m.modes.map((mode) => {
      const box = el("input", { type: "checkbox", className: "switch", checked: mapsOf(mode).includes(m.id), onchange: async () => { await use(mode, box.checked); box.checked = mapsOf(mode).includes(m.id); } });
      return el("label", { className: "row" }, MODES[mode], box);
    }),
    el("div", { className: "actions" },
      el("a", { className: "button small", href: mapUrl(m, "file"), download: `${m.library ? m.id : m.title}.txt` }, "Download"),
      !m.library && button("Rename", "small", () => {
        const name = prompt("New name", m.title)?.trim();
        if (name) act(async () => api("/api/updateMap", "PATCH", { id: m.id, name, data: await file() }), async () => { d.close(); await load(); });
      }),
      !m.library && button("Delete", "small bad", () => confirm(`Delete the map "${m.title}"? This cannot be undone.`) && act(() => api(`/api/deleteMap/${m.id}`, "DELETE"), async () => { d.close(); await load(); }))))));
}

// ---- frame ----

const PAGES = { rooms, settings, tournaments, maps };
let timer;
let visit = 0;
async function open() {
  const here = ++visit;
  const name = location.hash.slice(1) in PAGES ? location.hash.slice(1) : "rooms";
  for (const a of document.querySelectorAll("nav a")) a.hash === `#${name}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  clearInterval(timer);
  page.replaceChildren();
  document.querySelectorAll("dialog").forEach((d) => d.close());
  scrollTo(0, 0);
  await act(async () => {
    const reload = await PAGES[name]();
    if (reload && here === visit) timer = setInterval(() => { if (!document.hidden) reload().catch(() => {}); }, 3000);
  });
}
function show(app) {
  $("login").hidden = app;
  $("app").hidden = !app;
  clearInterval(timer);
  if (app) open();
}

const THEMES = { "": "Theme: system", light: "Theme: light", dark: "Theme: dark" };
const dark = matchMedia("(prefers-color-scheme: dark)");
function paint() {
  const t = localStorage.getItem("admin-theme") ?? "";
  document.documentElement.dataset.theme = t || (dark.matches ? "dark" : "light");
  $("theme").textContent = THEMES[t];
}
$("theme").onclick = () => {
  const all = Object.keys(THEMES);
  localStorage.setItem("admin-theme", all[(all.indexOf(localStorage.getItem("admin-theme") ?? "") + 1) % all.length]);
  paint();
};
dark.onchange = paint;
paint();

$("login").onsubmit = (e) => {
  e.preventDefault();
  const f = e.target;
  const secret = String.fromCharCode(...new TextEncoder().encode(`${f.user.value}:${f.password.value}`));
  act(async () => {
    try { await api("/login", "POST", undefined, { Authorization: `Basic ${btoa(secret)}` }); }
    catch (err) { throw new Error(err.message === "Authentication required" ? "Wrong user or password. If ADMIN_PASS is not set on the server, the login is off." : err.message); }
    f.password.value = "";
    show(true);
  });
};
$("logout").onclick = () => act(async () => { await api("/logout", "POST"); show(false); });
addEventListener("hashchange", open);
addEventListener("beforeunload", (e) => { if (schema?.modes.some((m) => unsaved(m.id))) e.preventDefault(); });
fetch("/api/session").then((r) => show(r.ok), () => show(false));
