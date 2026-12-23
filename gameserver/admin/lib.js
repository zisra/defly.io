export const MODES = { 0: "FFA", 1: "Team", 2: "Defuse", 4: "1v1" };

/** Creates an element. Text always goes in as text, so names cannot inject HTML. */
export function el(tag, props = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...children.flat().filter((c) => c != null && c !== false));
  return e;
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
