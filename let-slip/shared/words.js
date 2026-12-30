// Words, corners and buttons over the picture. All in CSS pixels (pen.toScreen).
import { INK } from "./colors.js";
import { HIS, write, textWidth } from "./font.js";
import { GO, SCREEN, SOUND, START, told } from "./controls.js";

export const LEAST = 11; // the smallest letters over the picture
// How bright words in ice or gold are that step back: still 4.5 to 1 against the
// black.
export const DIM = 0.62;
// What waits to be pressed breathes, and never gets darker than that.
export const pulse = (time, calm) => (calm ? 1 : 0.84 + 0.16 * Math.sin(time * 3));
export const inkOf = (text) => (text[0] === HIS ? INK.his : INK.white);

// Text that always fits: several lines, none wider than the screen and none too
// small to read. A long one gets a little smaller, or goes on in another row.
//   line: [text, size, gap above it, color, light], or instead of a text
//         something that draws itself: (x, y, high) => ...
//   back: dark behind the words, so that nothing runs through them
//   to: it has the picture only as far as there; wide: and no more than that of it
export function card(pen, lines, middle, { back = false, to, wide } = {}) {
  const { rows, x } = layOut(pen, lines, middle, to, wide);
  // All of it first, so that no line darkens the one above it. A little further out
  // it is gone: whatever is there fades under the words, and nothing is cut off.
  if (back) rows.forEach((r, i) => {
    const next = rows[i + 1], half = textWidth(r.text, r.size) / 2;
    if (r.text) pen.shade(x - half, r.y, x + half, r.y, r.high * 0.95, SOFT, r.light);
    if (!r.text || !next?.text) return;
    // Between two lines as well, as far as both of them go.
    const both = Math.min(half, textWidth(next.text, next.size) / 2), y = (r.y + next.y) / 2;
    pen.shade(x - both, y, x + both, y, next.y - y, SOFT, Math.min(r.light, next.light));
  });
  for (const r of rows) if (r.draw) r.draw(x, r.y, r.high); else write(pen, r.text, x, r.y, r.size, r.ink, { width: r.width, light: r.light });
}
const SOFT = 16; // how far the dark behind the words reaches out while it fades

// Where a card is going to be: from where to where it has words.
export function cardBox(pen, lines, middle, { to, wide } = {}) {
  const { rows, x, top, tall } = layOut(pen, lines, middle, to, wide), half = Math.max(...rows.map((r) => textWidth(r.text, r.size))) / 2;
  return { left: x - half, right: x + half, top, bottom: top + tall };
}

function layOut(pen, lines, middle, to = pen.width, wide = to - 36) {
  const w = pen.width, x = to / 2, u = Math.min(1, w / 760, pen.height / 560) * (pen.width > 1500 ? 1.25 : 1);
  const rows = lines.flatMap(([text, size, gap = 0, ink = INK.white, light = 1]) => {
    if (typeof text === "function") return [{ draw: text, text: "", size: 1, high: size * u, gap: gap * u }];
    const high = Math.max(size * u, LEAST), fits = Math.min(high, wide / textWidth(text || " ", 1));
    const small = Math.max(LEAST, high * 0.75), set = { ink, light, high, width: size > 30 ? 2.2 : 1.3 };
    if (fits >= small) return [{ ...set, text, gap: gap * u, size: fits }];
    return evenRows(text, small, wide).map((row, i) => ({ ...set, text: row, gap: i ? 0 : gap * u, high: small, size: small }));
  });
  // A card too tall for its place moves before it is cut off.
  const tall = rows.reduce((sum, r) => sum + r.high * 1.75 + r.gap, 0);
  const top = Math.max(Math.min(middle - tall / 2, pen.height - tall - 3), 3);
  rows.reduce((y, r) => { r.y = y + r.gap + r.high * 0.875; return r.y + r.high * 0.875; }, top);
  return { rows, x, top, tall };
}

// A text in as many rows as it takes. All of them are Jukenzie's if it is his.
export function wrapText(text, size, width) {
  const rows = [], his = text[0] === HIS ? HIS : "";
  for (const word of text.slice(his.length).split(" ")) {
    const longer = rows.length ? `${rows.at(-1)} ${word}` : his + word;
    if (rows.length && textWidth(longer, size) <= width) rows[rows.length - 1] = longer; else rows.push(his + word);
  }
  return rows;
}

// The same, but no row is much shorter than the others.
export function evenRows(text, size, width) {
  const rows = wrapText(text, size, width);
  for (let narrow = width; rows.length > 1; narrow -= size) {
    const next = wrapText(text, size, narrow);
    if (next.length > rows.length || next.some((r) => textWidth(r, size) > narrow)) break;
    rows.splice(0, rows.length, ...next);
  }
  return rows;
}

// Dark behind the small print, so that nothing runs through it.
export const dark = (pen, x, y, w, h) => pen.patch([x, y, x + w, y, x + w, y + h, x, y + h]);

// What Jukenzie notices, at the bottom of whatever he stands on: from y down.
export function aside(pen, text, y, small, light, free) {
  const size = Math.max(LEAST, 14 * small), rows = evenRows(text, size, Math.min(pen.width - 40, 620));
  const wide = Math.max(...rows.map((r) => textWidth(r, size))) + 20, box = [pen.width / 2 - wide / 2, y, wide, (rows.length * 1.7 + 0.3) * size];
  if (!free(...box)) return false;
  dark(pen, ...box);
  rows.forEach((r, i) => write(pen, r, pen.width / 2, y + (i * 1.7 + 1) * size, size, INK.his, { light, width: 1.2 }));
  return true;
}

// Four corners around whatever it was.
export function corners(pen, l, t, r, b) {
  for (const [x, y, dx, dy] of [[l, t, 1, 1], [r, t, -1, 1], [r, b, -1, -1], [l, b, 1, -1]]) {
    pen.path([x + dx * 10, y, x, y, x, y + dy * 10], INK.white, 2, 1);
  }
}

export function ring(pen, x, y, r, ink, light = 1, width = 1.2, n = 20) {
  const p = [];
  for (let i = 0; i <= n; i++) p.push(x + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r);
  pen.path(p, ink, width, light);
}

// The top left corner: a few numbers, and whether the sound is off. Says where
// it ends.
export function numbers(pen, lines, small, muted) {
  const size = Math.max(LEAST, 13 * small), all = muted ? [...lines, "MUTED"] : lines, top = size + 13;
  if (!all.length) return top;
  dark(pen, 10, top - size, Math.max(...all.map((t) => textWidth(t, size))) + 16, all.length * size * 1.85);
  all.forEach((t, i) => write(pen, t, 18, top + i * size * 1.85, size, INK.ice, { align: -1, light: 0.85 }));
  return top + all.length * size * 1.85;
}

// Where the buttons in the top right corner are: sound and pause, and before them the
// whole screen, where there is one (pen.whole). On a narrow phone three of them are
// closer together, so that the button in the other corner of the pause has its place.
const eachOf = (pen) => (pen.whole ? Math.min(60, (pen.width - 188) / 3) : 60);
const CORNER_HIGH = 54;
export const cornerOf = (pen) => ({ wide: (pen.whole ? 3 : 2) * eachOf(pen) - 4, high: CORNER_HIGH });

// How wide words at the top may be: on a touch screen held sideways the buttons are
// beside them, and the numbers on the other side. Upright they are below both.
export const topWide = (pen, touch) => pen.width - (touch && pen.height <= pen.width * 1.2 ? 2 * cornerOf(pen).wide + 12 : 36);

// How bright a sign in the world may be: on a touch screen it is gone before it
// slides under the buttons. x, y: its middle, wide, high: half of it.
export function clearOfButtons(pen, touch, x, y, wide, high) {
  if (!touch) return 1;
  const { view, width: w, height: h } = pen;
  const right = w / 2 + (x + wide - view.x) * view.scale, top = h / 2 + (y - high - view.y) * view.scale;
  return Math.max(0, Math.min(1, Math.max(w - cornerOf(pen).wide - right, top - cornerOf(pen).high) / 24 + 1));
}

// A button with words on it, for a finger. Says where it is, for the input.
export function wordButton(pen, name, text, x, y, size) {
  const half = textWidth(text, size) / 2 + 14, tall = 16;
  dark(pen, x - half, y - tall, half * 2, tall * 2);
  pen.path([x - half, y - tall, x + half, y - tall, x + half, y + tall, x - half, y + tall], INK.gold, 1.2, 0.8, true);
  write(pen, text, x, y, size, INK.gold);
  return { name, x, y, half, tall: tall + 6 };
}

// The top right corner on a touch screen: pause, sound, and the whole screen. Only
// where they are drawn does a tap there mean them (pen.corner, for the input).
export function topButtons(pen, muted) {
  const w = pen.width, each = eachOf(pen), { wide, high } = cornerOf(pen), x = w - each * 1.5;
  dark(pen, w - wide + 4, 8, wide - 12, high - 12);
  pen.line(w - each / 2 - 4, 22, w - each / 2 - 4, 38, INK.ice, 2, 0.7);
  pen.line(w - each / 2 + 4, 22, w - each / 2 + 4, 38, INK.ice, 2, 0.7);
  pen.path([x - 10, 26, x - 4, 26, x + 2, 20, x + 2, 40, x - 4, 34, x - 10, 34], INK.ice, 1.4, 0.7, true);
  if (muted) pen.line(x - 14, 42, x + 8, 18, INK.ice, 1.4, 0.7);
  else pen.path([x + 7, 25, x + 10, 30, x + 7, 35], INK.ice, 1.4, 0.7);
  pen.corner = [{ name: "pause", left: w - each, right: w }, { name: "mute", left: w - each * 2, right: w - each }];
  if (pen.whole) wholeButton(pen, w - each * 3, w - each * 2);
}

// Into the whole screen, or with the corners turned inward, back out. By itself, on
// the title, it is in the very corner, for a mouse as well.
export function wholeButton(pen, left = pen.width - 60, right = pen.width) {
  if (!pen.whole) return;
  const x = (left + right) / 2, [at, arm] = pen.whole.on ? [3, 6] : [9, -6];
  for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pen.path([x + dx * (at + arm), 30 + dy * at, x + dx * at, 30 + dy * at, x + dx * at, 30 + dy * (at + arm)], INK.ice, 1.6, 0.7);
  pen.corner = [...(pen.corner || []), { name: "whole", left, right }];
}

const BUTTON = 192; // how far to the right the button in the pause's left corner reaches, and a little
const LINK = 68; // how far down the way home reaches there (.site-nav.lower in style.css)

// The same words for a pause everywhere, and how this stage is played.
//   list: the stage's controls; way: "keys", "touch" or "pad". Says which buttons
//   there are.
export function sitStay(pen, list, way, muted) {
  const w = pen.width, h = pen.height, tall = h > w * 1.1;
  pen.wipe();
  pen.patch([0, 0, w, 0, w, h, 0, h], [0, 0, 0.02], 1);
  const sit = [["SIT. STAY.", 54, 0, INK.white], ["GOOD.", 18, 10, INK.gold]], { left, top: above, bottom: below } = cardBox(pen, sit, h / 2);
  // On a small phone it makes room for the button, and held upright for the way home, too.
  const over = way !== "touch" ? 0 : tall ? LINK : left < BUTTON ? CORNER_HIGH : 0, middle = Math.max(h * (tall ? 0.17 : 0.2), over && over + (below - above) / 2);
  card(pen, sit, middle);
  const rows = [...list, null, GO, START, SOUND, ...(pen.whole ? [SCREEN] : [])].filter((c) => !c || c[way]);
  // The quiet line at the bottom has its place first (see tip in whole.js).
  const tips = pen.tip ? evenRows(pen.tip, LEAST, w - 36) : [], floor = h * 0.95 - tips.length * LEAST * 1.7;
  tips.forEach((t, i) => write(pen, t, w / 2, floor + (i + 0.9) * LEAST * 1.7, LEAST, INK.ice, { light: 0.8 }));
  const widest = (name) => Math.max(...rows.map((c) => (c ? textWidth(c[name], 1) : 0)));
  // Side by side, or on a phone held upright one above the other.
  const wide = tall ? Math.max(widest(way), widest("what")) : 2 * Math.max(widest(way), widest("what")) + 2;
  let top = h * (tall ? 0.29 : 0.4), each = tall ? 3.9 : 2.1;
  const fits = () => Math.min(15, (w - 36) / wide, (floor - top) / ((rows.length - 0.5) * each));
  // On a low screen they move up and together before they get too small.
  if (!tall && fits() < 12) { top = cardBox(pen, sit, middle).bottom + 4; each = 1.8; }
  const size = fits();
  let y = top + size;
  for (const c of rows) {
    if (!c) { y += size * each * 0.5; continue; }
    if (tall) {
      write(pen, c[way], w / 2, y, size, INK.gold);
      write(pen, c.what, w / 2, y + size * 1.65, size, INK.white);
    } else {
      write(pen, c[way], w / 2 - size, y, size, INK.gold, { align: 1 });
      write(pen, c.what, w / 2 + size, y, size, INK.white, { align: -1 });
    }
    y += size * each;
  }
  if (way !== "touch") return [];
  topButtons(pen, muted);
  return [wordButton(pen, "again", START.what, 18 + textWidth(START.what, LEAST) / 2 + 14, 30, LEAST)];
}

// What still has to be told, beside the field or, without room there, in rows
// from low down, where nothing comes by.
//   rows: from createHints().show(); view: from viewOf()
export function besideField(pen, rows, { view, way, small, field, low = pen.height * 0.86 + 16 }) {
  const w = pen.width, h = pen.height, side = (w - field * view.scale) / 2;
  if (view.low) {
    const size = Math.min(LEAST, (w - 30) / Math.max(1, ...rows.map((c) => textWidth(told(c, way), 1))));
    rows.forEach((c, i) => {
      const y = low + i * size * 1.75, half = textWidth(told(c, way), size) / 2 + 6;
      dark(pen, w / 2 - half, y - size * 0.9, half * 2, size * 1.8);
      write(pen, told(c, way), w / 2, y, size, INK.ice, { light: c.light });
    });
    return;
  }
  // On the right, from the bottom up.
  const size = Math.max(LEAST, 12 * small), wide = Math.min(side - 30, 280);
  let y = h - 22;
  for (const c of rows.toReversed()) {
    const how = wrapText(c[way], size, wide), lines = [...how, ...wrapText(c.what, size, wide)];
    lines.forEach((t, i) => write(pen, t, w - side + 14, y - (lines.length - 1 - i) * size * 1.7, size, i < how.length ? INK.gold : INK.ice, { align: -1, light: c.light }));
    y -= (lines.length * 1.7 + 0.8) * size;
  }
}

// What it was, in plain words, and then the rest.
//   free: asked whether nothing that matters is in this box, or it isn't drawn
//   within: how wide it may be
export function verdict(pen, [what, rest], y, small, light, free = () => true, within = pen.width - 40) {
  const size = Math.max(16, 24 * small), less = Math.max(LEAST, 13 * small), rows = evenRows(rest, less, within);
  const wide = Math.max(textWidth(what, size), ...rows.map((r) => textWidth(r, less))) + 32, first = y + size * 0.5 + less * 1.5;
  const box = [pen.width / 2 - wide / 2, y - size, wide, first - y + size + ((rows.length - 1) * 1.7 + 1.1) * less];
  if (!free(...box)) return;
  dark(pen, ...box);
  write(pen, what, pen.width / 2, y, size, INK.white, { width: 1.8, light });
  rows.forEach((r, i) => write(pen, r, pen.width / 2, first + i * less * 1.7, less, r[0] === HIS ? INK.his : INK.gold, { light }));
}
