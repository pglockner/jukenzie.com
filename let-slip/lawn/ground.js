// The lawn itself, as the way down and the landing both see it: a long strip
// of rock in space with a fence on either side. It breathes, slowly.
// top, bottom: what part of it is in the picture, in the field's units;
// way: how far down the bed is; to: what the grass leans toward, if anything
// ({ x, y, much: 0..1 }).
import { INK } from "../shared/colors.js";
import { textWidth, write } from "../shared/font.js";
import { scatter } from "../shared/scatter.js";
import { clearOfButtons } from "../shared/words.js";
import { BED, FIELD } from "./field.js";
import { YARD } from "./yard.js";

export const yOf = (way, at) => BED.y + at - way;
export const GATE = 78, WALL = YARD.pad + 135; // how far down they are
const BAND = 57, PICKET = 19;

export function drawGround(pen, { way, top, bottom, time, to: toward }) {
  const y = (at) => yOf(way, at), from = (step) => Math.floor((top - y(0)) / step), to = (step) => Math.ceil((Math.min(bottom, y(WALL)) - y(0)) / step);
  const end = Math.min(bottom + 40, y(WALL));
  pen.patch([-10, top - 40, FIELD.w + 10, top - 40, FIELD.w + 10, end, -10, end]);
  // Every other band has been mown the other way. In, and out, in five seconds.
  for (let i = from(BAND); i < to(BAND); i++) {
    const t = y(i * BAND), breath = 1 + 0.4 * Math.sin(time * 1.25 - i * 0.35);
    for (let n = 0; n < 15; n++) {
      const x = 14 + ((n + scatter(i * 31 + n) * 0.8) / 15) * (FIELD.w - 28), h = t + scatter(i * 17 + n + 0.5) * (BAND - 12);
      if (h > end - 12) continue;
      let dx = (i % 2 ? 5 : -5) * breath, dy = -8 * breath;
      if (toward) {
        const far = Math.hypot(toward.x - x, toward.y - h) || 1, k = toward.much * Math.max(0, 1 - far / 330);
        dx += ((toward.x - x) / far * 15 - dx) * k;
        dy += ((toward.y - h) / far * 9 - 3 - dy) * k;
      }
      pen.line(x, h + 8, x + dx, h + 8 + dy, INK.rock, 0.9, i % 2 ? 0.5 : 0.28);
    }
  }
  // The fence, and what the lawn stands on.
  for (let i = from(PICKET); i < to(PICKET); i++) {
    const t = y(i * PICKET);
    if (t > end - 8) break;
    for (const s of [-1, 1]) {
      const x = s < 0 ? 0 : FIELD.w;
      pen.path([x, t + 2, x + s * 9, t + 2, x + s * 13, t + 5.5, x + s * 9, t + 9, x, t + 9], INK.white, 1, 0.5);
      const a = 24 + scatter(i * 3 + s) * 20, b = 24 + scatter((i + 1) * 3 + s) * 20;
      pen.line(x + s * a, t, x + s * b, t + PICKET, INK.rock, 1.2, 0.75);
      if (i % 5 === 0) pen.line(x + s * 14, t, x + s * a, t, INK.rock, 1, 0.35);
    }
  }
  for (const x of [0, FIELD.w]) pen.line(x, top - 20, x, end, INK.white, 1.1, 0.5);
}

// A board on a stick. It can't hurt anybody.
export const LETTERS = 12.5;
// On a small screen the letters are larger, so that they can still be read.
export function drawSign(pen, x, y, text, { size = Math.min(18, Math.max(LETTERS, 10.6 / pen.view.scale)), light = 0.85, touch = false } = {}) {
  const w = Math.max(...text.map((t) => textWidth(t, size))) / 2 + 8, h = text.length * size * 1.7 / 2 + 4;
  x = Math.max(w, Math.min(FIELD.w - w, x));
  light *= clearOfButtons(pen, touch, x, y, w, h);
  if (light < 0.02) return;
  pen.line(x, y + h, x, y + h + 13, INK.gold, 1.4, light * 0.8);
  const board = [x - w, y - h, x + w, y - h, x + w, y + h, x - w, y + h];
  pen.patch(board);
  pen.path(board, INK.gold, 1.2, light * 0.8, true);
  text.forEach((t, i) => write(pen, t, x, y + (i - (text.length - 1) / 2) * size * 1.7, size, INK.white, { width: 1.1, light }));
}

// Two wings, one half of the warning on each. open: 0..1
export function drawGate(pen, way, open) {
  const y = yOf(way, GATE), wide = Math.cos(open * Math.PI * 0.47);
  for (const [s, x, text] of [[1, 0, "BEWARE OF"], [-1, FIELD.w, "THE HUMANS"]]) {
    if (wide < 0.2) { pen.path([x, y + 20, x, y - 14, x + s * 6, y - 21, x + s * 12, y - 14, x + s * 12, y + 20], INK.white, 1.2, 0.8); continue; }
    pen.at(x, y, { flip: s * wide }, () => {
      for (let i = 0; i < 11; i++) {
        const at = 4 + i * 19.6, slat = [at, 20, at, -14, at + 6.5, -21, at + 13, -14, at + 13, 20];
        pen.patch(slat);
        pen.path(slat, INK.white, 1.2, 0.8);
      }
      for (const h of [-6, 12]) pen.line(0, h, 218, h, INK.white, 1.2, 0.8);
    });
    // The board hangs in front; its words are never mirrored.
    const mid = x + s * 144 * wide, half = 75 * wide;
    if (half < 14) continue;
    pen.patch([mid - half, y - 15, mid + half, y - 15, mid + half, y + 15, mid - half, y + 15]);
    pen.path([mid - half, y - 15, mid + half, y - 15, mid + half, y + 15, mid - half, y + 15], INK.gold, 1.6, 1, true);
    pen.at(mid, y, { flip: wide }, () => write(pen, text, 0, 0, 15, INK.white, { width: 1.6 }));
  }
}

// The outline of the bed from above, turned by some angle and seen at a slant.
// Everything about the landing is this shape.
export const SLANT = 0.5;
export const LENGTH = 38, DEPTH = 19;
export function oblong(angle, { more = 0, high = 0, parts = 28 } = {}) {
  const p = [], cos = Math.cos(angle), sin = Math.sin(angle);
  for (let i = 0; i < parts; i++) {
    const t = (i / parts) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const x = Math.sign(c) * Math.abs(c) ** 0.55 * (LENGTH + more), z = Math.sign(s) * Math.abs(s) ** 0.55 * (DEPTH + more);
    p.push([x * cos - z * sin, (x * sin + z * cos) * SLANT - high, x * sin + z * cos]);
  }
  return p;
}

// Where the bed goes. lit: how many of the three lamps are on; glow: 0..1, for
// when it has gone well.
export function drawPad(pen, x, y, { lit = 0, glow = 0 } = {}) {
  pen.at(x, y, {}, () => {
    const flat = (more) => oblong(0, { more }).flatMap(([a, b]) => [a, b]);
    pen.patch(flat(26));
    pen.path(flat(26), INK.ice, 1.3, 0.55 + glow * 0.45, true);
    pen.path(flat(5), INK.gold, 1.7, 1, true);
    // Ticks that point at how it should lie.
    for (const s of [-1, 1]) {
      pen.path([s * 59, -5, s * 50, 0, s * 59, 5], INK.gold, 1.6, 1);
      for (const k of [-24, 0, 24]) pen.line(k, s * 13.5, k, s * 18, INK.gold, 1.2, 0.8);
    }
    for (let i = 0; i < 3; i++) {
      const on = i < lit, at = (i - 1) * 18, lamp = [at - 5, 31, at, 27, at + 5, 31, at, 35];
      if (on) pen.patch(lamp, INK.gold, 0.6);
      pen.path(lamp, on ? INK.gold : INK.ice, on ? 1.6 : 1.1, on ? 1 : 0.5, true);
    }
  });
}

// The front of the base. Somebody is home.
export function drawWall(pen, way, { bottom, time, sign }) {
  const y = yOf(way, WALL);
  if (y > bottom + 30) return;
  const l = -46, r = FIELD.w + 46, low = Math.max(bottom + 30, y + 40);
  pen.patch([l, y, r, y, r, low, l, low]);
  pen.path([l, low, l, y, r, y, r, low], INK.blue, 1.5, 1);
  pen.line(l, y + 9, r, y + 9, INK.blue, 1, 0.5);
  // The door, and the only part of it that matters.
  pen.path([184, y + 118, 184, y + 22, 256, y + 22, 256, y + 118], INK.violet, 1.5, 1, true);
  pen.path([202, y + 118, 202, y + 82, 238, y + 82, 238, y + 118], INK.gold, 1.5, 1);
  pen.line(206, y + 87, 234, y + 87, INK.gold, 1, 0.7);
  drawSign(pen, 220, y + 45, sign);
  for (const x of [84, 356]) {
    const pane = [x - 34, y + 34, x + 34, y + 34, x + 34, y + 84, x - 34, y + 84];
    pen.path(pane, INK.violet, 1.3, 0.9, true);
    pen.line(x, y + 34, x, y + 84, INK.violet, 1, 0.6);
    pen.line(x - 34, y + 59, x + 34, y + 59, INK.violet, 1, 0.6);
  }
  // A curtain moves. A human, presumably.
  const peek = Math.sin(time * 0.5) * 7;
  pen.path([330, y + 36, 336 + peek, y + 60, 331, y + 82], INK.white, 1.1, 0.6);
  pen.path([382, y + 36, 376 - peek, y + 60, 381, y + 82], INK.white, 1.1, 0.6);
}
