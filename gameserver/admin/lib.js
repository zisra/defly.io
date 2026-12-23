export const MODES = { 0: "FFA", 1: "Team", 2: "Defuse", 4: "1v1" };

/** Creates an element. Text always goes in as text, so names cannot inject HTML. */
export function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...children.flat().filter((c) => c != null && c !== false));
  return e;
}
/** Replaces the contents of an element. Like in `el`, false and null stand for nothing. */
export const fill = (e, ...children) => e.replaceChildren(...children.flat().filter((c) => c != null && c !== false));
/** What decides a tournament. */
export const WINS = { difference: "Kills minus deaths", kills: "Kills", hill: "Time on the hill (KOTH)", land: "Land at the end", score: "Score" };
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
/** Heads and cells of a ranking: what decides comes first. */
export function ranking(t) {
  const all = {
    difference: ["Kills−deaths", (r) => r.kills - r.deaths], hill: ["Time on the hill", (r) => clock(r.held)], land: ["Land", (r) => `${(r.land ?? 0).toFixed(1)}%`],
    kills: ["Kills", (r) => r.kills], deaths: ["Deaths", (r) => r.deaths], score: ["Score", (r) => r.score],
  };
  const columns = [...new Set([t.win ?? "difference", "kills", "deaths", "score"])].map((k) => all[k]);
  return { heads: columns.map((c) => c[0]), cells: (r) => columns.map((c) => c[1](r)) };
}
export const when = (seconds) => new Date(seconds * 1000).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
export const length = (minutes) => (minutes ? `${minutes} minutes` : "no fixed end");

const dark = matchMedia("(prefers-color-scheme: dark)");
/** Uses the theme chosen in the dashboard, or the one of the system. */
export function paint() {
  const t = localStorage.getItem("admin-theme") ?? "";
  document.documentElement.dataset.theme = t || (dark.matches ? "dark" : "light");
  return t;
}
dark.addEventListener("change", paint);
