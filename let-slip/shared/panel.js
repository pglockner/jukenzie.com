// The panel for tuning (key ~, only with ?tune in the address): a stage's numbers,
// changed while playing. What is changed stays in this browser, and counts only there.
//   groups: [{ values, table, keep }]   values: the live object, table: as in
//           feel.js, keep: the name it is kept under
//   feels:  whole feels for the last group (keys 1, 2, 3 while it is open)
//   title:  a line at the top: which round this is, and how to play it again
import { fresh } from "./feel.js";

export function createPanel({ parent, groups, feels = {}, title }) {
  const main = groups.at(-1);
  const changed = ({ values, table }) => Object.fromEntries(Object.keys(table).filter((n) => values[n] !== table[n][0]).map((n) => [n, values[n]]));
  const keep = () => {
    try { for (const g of groups) localStorage.setItem(g.keep, JSON.stringify(changed(g))); } catch { /* a private window */ }
  };
  for (const { values, table, keep } of groups) {
    try {
      for (const [name, value] of Object.entries(JSON.parse(localStorage.getItem(keep)) || {})) {
        if (name in table && Number.isFinite(value)) values[name] = Math.max(table[name][1], Math.min(table[name][2], value));
      }
    } catch { /* nothing kept */ }
  }

  const box = document.createElement("section");
  box.className = "panel";
  box.hidden = true;
  box.setAttribute("aria-label", "How it feels");

  const rows = groups.flatMap(({ values, table }) => Object.entries(table).map(([name, [value, low, high, step, about]]) => {
    const row = document.createElement("label"), text = document.createElement("span"), slider = document.createElement("input");
    slider.type = "range";
    Object.assign(slider, { min: low, max: high, step });
    const show = () => {
      text.textContent = `${name} ${values[name]}`;
      row.classList.toggle("changed", values[name] !== value);
    };
    row.title = `${about} (at first: ${value})`;
    slider.oninput = () => { values[name] = Number(slider.value); show(); keep(); };
    // Give the arrow keys back to the dog.
    slider.onchange = () => slider.blur();
    const note = document.createElement("small");
    note.textContent = about;
    row.append(text, slider, note);
    return { row, reset() { slider.value = values[name]; show(); } };
  }));

  const button = (text, act) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.onclick = () => { act(b); b.blur(); };
    return b;
  };
  const out = document.createElement("textarea");
  out.readOnly = true;
  out.rows = 3;
  out.hidden = true;
  const bar = document.createElement("div");
  const wear = (name) => { Object.assign(main.values, fresh(main.table, feels[name])); keep(); rows.forEach((r) => r.reset()); };
  bar.append(
    ...Object.keys(feels).map((name, i) => button(`${i + 1} ${name.toLowerCase()}`, () => wear(name))),
    button("Copy what I changed", async (b) => {
      out.value = JSON.stringify(Object.assign({}, ...groups.map(changed)));
      out.hidden = false;
      try { await navigator.clipboard.writeText(out.value); b.textContent = "Copied"; } catch { b.textContent = "Copy it from below"; }
      setTimeout(() => { b.textContent = "Copy what I changed"; }, 1600);
    }),
    button("Close", () => { box.hidden = true; }),
  );
  const top = document.createElement("p");
  if (title) { const link = document.createElement("a"); Object.assign(link, { href: title.href, textContent: title.text }); top.append(link); }
  box.append(top, bar, out, ...rows.map((r) => r.row));
  parent.append(box);
  rows.forEach((r) => r.reset());
  return { wear, toggle() { box.hidden = !box.hidden; }, remove() { box.remove(); }, get open() { return !box.hidden; } };
}
