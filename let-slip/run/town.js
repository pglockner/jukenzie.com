// What is only in the last base: walls of cloth, the town in the bag, a piano to
// walk on, grass that has got in, the biggest dot there is, and the Director.
// Reads the world, changes nothing in it.
import { INK } from "../shared/colors.js";
import { textWidth, write } from "../shared/font.js";
import { scatter } from "../shared/scatter.js";
import { ring } from "../shared/words.js";
import { TILE } from "./map.js";

// Cloth: floors are flat with a seam under them, everything else hangs a little
// and breathes.
export function drawCloth(pen, scene, time, calm) {
  const { view } = pen, halfW = pen.width / view.scale / 2 + 60, halfH = pen.height / view.scale / 2 + 60;
  const breath = calm ? 0 : Math.sin(time * 0.9) * 1.6;
  for (const w of scene.walls) {
    const flat = w.y1 === w.y2;
    if (flat ? Math.abs(w.y1 - view.y) > halfH : Math.abs(w.x1 - view.x) > halfW) continue;
    // Only the part of it that is in the picture.
    const [mid, half] = flat ? [view.x, halfW] : [view.y, halfH], from = flat ? w.x1 : w.y1, to = flat ? w.x2 : w.y2;
    const a = Math.max(from, Math.floor((mid - half) / 80) * 80), b = Math.min(to, Math.ceil((mid + half) / 80) * 80);
    if (a >= b) continue;
    const out = flat ? w.ny : w.nx;
    if (flat && out > 0) pen.line(a, w.y1, b, w.y1, w.ink, 1.7, 0.95);
    else for (let s = a; s < b; s = Math.floor(s / 80 + 1) * 80) {
      // Between two stitches it sags.
      const e = Math.min(b, Math.floor(s / 80 + 1) * 80), sag = (e - s) / 80 * (7 + breath * (scatter(s) > 0.5 ? 1 : -1)), pts = [];
      for (let i = 0; i <= 5; i++) { const at = s + (e - s) * i / 5, d = -out * sag * Math.sin(i / 5 * Math.PI); pts.push(...(flat ? [at, w.y1 + d] : [w.x1 + d, at])); }
      pen.path(pts, w.ink, 1.5, 0.9);
      if (s > from) pen.path(flat ? [s - 4, w.y1 + out * 5, s, w.y1, s + 4, w.y1 + out * 5] : [w.x1 + out * 5, s - 4, w.x1, s, w.x1 + out * 5, s + 4], w.ink, 1, 0.6);
    }
    for (let s = Math.ceil(a / 20) * 20 + 5; s + 9 < b; s += 20) {
      const d = out * 9;
      if (flat) pen.line(s, w.y1 + d, s + 9, w.y1 + d, w.ink, 1, 0.4); else pen.line(w.x1 + d, s, w.x1 + d, s + 9, w.ink, 1, 0.4);
    }
  }
}

// ---- floors ----

const KEY = 20; // how wide a key is
// Which key is under x, counted from the left, or null.
export function keyAt(base, x, y) {
  if (!base.piano) return null;
  const [from, to, row] = base.piano;
  return Math.abs(y - row * TILE) < 4 && x >= from * TILE && x < (to + 1) * TILE ? Math.floor((x - from * TILE) / KEY) : null;
}
// Low on the right, high on the left, the way he runs. Nobody has tuned it.
const SCALE = [0, 2, 4, 5, 7, 9, 11];
export function pitchOf(base, key) {
  const n = (base.piano[1] - base.piano[0] + 1) * TILE / KEY - 1 - key;
  return 196 * 2 ** ((SCALE[n % 7] + 12 * Math.floor(n / 7) + (scatter(key) - 0.5) * 0.7) / 12);
}
//   down: the keys that something is standing on
export function drawPiano(pen, base, down) {
  const [from, to, row] = base.piano, y = row * TILE, n = (to - from + 1) * TILE / KEY;
  for (let i = 0; i < n; i++) {
    const x = from * TILE + i * KEY, p = down.has(i) ? 4 : 0, key = [x + 1, y + p, x + KEY - 1, y + p, x + KEY - 1, y + 27 + p, x + 1, y + 27 + p];
    pen.patch([x, y - 1, x + KEY, y - 1, x + KEY, y + 32, x, y + 32]);
    pen.path(key, INK.white, p ? 1.8 : 1.2, p ? 1 : 0.6, true);
  }
  for (let i = 0; i < n - 1; i++) if (![2, 6].includes(i % 7)) {
    const x = from * TILE + (i + 1) * KEY, black = [x - 5, y + 5, x + 5, y + 5, x + 5, y + 18, x - 5, y + 18];
    pen.patch(black);
    pen.path(black, INK.violet, 1.2, 0.9, true);
  }
}

// Grass, indoors. It leans to the door, in waves that go there, and it takes hold
// of whoever stands in it. way: -1 if the door is on the left
export function drawGrown(pen, world, time, way) {
  const half = pen.width / pen.view.scale / 2 + TILE, { dog } = world;
  for (const tile of world.grass) {
    const [c, r] = tile.split(",").map(Number), x = c * TILE, y = r * TILE;
    if (Math.abs(x + TILE / 2 - pen.view.x) > half) continue;
    for (let i = 0; i < 6; i++) {
      const at = x + (i + scatter(x + i)) * TILE / 6, far = at - dog.x, near = Math.abs(dog.y - y) < 6 && dog.grounded ? Math.max(0, 1 - Math.abs(far) / 60) : 0;
      const high = 9 + scatter(at) * 8 + near * 9, wave = Math.sin(time * 4 - way * at * 0.03) * 4;
      const lean = (way * 7 + wave) * (1 - near) - Math.sign(far) * near * Math.min(15, Math.abs(far));
      pen.path([at, y, at + lean * 0.35, y - high * 0.6, at + lean, y - high], INK.rock, 1.2, 0.85 + near * 0.15);
    }
  }
}

// ---- on the walls and along the streets ----

export const TOWN = {
  // Built of whatever the vacuum had. Somebody is home.
  house(pen, x, y, ink, time, kind = 1) {
    const w = 44 + scatter(kind) * 14, h = 74 + scatter(kind + 4) * 34, lean = (scatter(kind + 8) - 0.5) * 9;
    pen.path([x - w, y, x - w + lean, y - h, x + w + lean, y - h, x + w, y], ink, 1.2, 0.5);
    const roof = kind % 3;
    if (roof === 0) pen.path([x - w - 8 + lean, y - h, x + lean, y - h - 34, x + w + 8 + lean, y - h], ink, 1.2, 0.5);
    else if (roof === 1) pen.path([x - w - 6 + lean, y - h, x - w * 0.5 + lean, y - h - 22, x + w * 0.5 + lean, y - h - 22, x + w + 6 + lean, y - h], ink, 1.2, 0.5);
    else pen.path([x - w + lean, y - h, x - w + 10 + lean, y - h - 9, x + w - 10 + lean, y - h - 9, x + w + lean, y - h], ink, 1.2, 0.5);
    pen.path([x - 9, y, x - 9, y - 30, x + 9, y - 30, x + 9, y], ink, 1.1, 0.45);
    pen.line(x + 5, y - 14, x + 5, y - 14, INK.gold, 1.6, 0.6);
    for (const s of [-1, 1]) {
      const wx = x + s * w * 0.56 + lean * 0.6, wy = y - h * 0.68;
      pen.path([wx - 9, wy - 9, wx + 9, wy - 9, wx + 9, wy + 9, wx - 9, wy + 9], INK.gold, 1.2, 0.6, true);
      pen.line(wx, wy - 9, wx, wy + 9, INK.gold, 1, 0.35);
      // In one of them somebody waves, now and then.
      if ((s > 0) === (kind % 2 > 0)) {
        const up = Math.max(0, Math.sin(time * 0.7 + kind * 2)), wave = Math.sin(time * 6) * 3 * up;
        if (up > 0.1) pen.path([wx + 3, wy + 9, wx + 4, wy + 9 - up * 9, wx + 4 + wave, wy + 7 - up * 15], INK.white, 1.2, 0.6);
      }
    }
  },
  lamp(pen, x, y, ink) {
    pen.path([x - 7, y, x - 3, y - 6, x - 3, y - 96, x + 3, y - 96, x + 3, y - 6, x + 7, y], ink, 1.1, 0.5);
    pen.path([x - 9, y - 98, x - 12, y - 116, x + 12, y - 116, x + 9, y - 98], INK.gold, 1.3, 0.8, true);
    pen.path([x - 14, y - 116, x, y - 125, x + 14, y - 116], ink, 1.2, 0.6);
    for (const s of [-1, 1]) pen.line(x + s * 14, y - 92, x + s * 26, y - 74, INK.gold, 1, 0.2);
  },
  // Shelves with nothing on them but the boxes.
  shoes(pen, x, y, ink) {
    for (const k of [0, 1]) {
      const at = y + k * 34;
      pen.line(x - 62, at, x + 40, at, ink, 1.2, 0.5);
      for (let i = 0; i < 4; i++) {
        const bx = x - 58 + i * 25;
        pen.path([bx, at, bx, at - 9, bx + 18, at - 9, bx + 18, at], ink, 1, 0.45);
        pen.path([bx, at - 9, bx - 3, at - 16, bx + 15, at - 17], ink, 1, 0.4);
      }
    }
  },
  // Robots on their knee, or what they have for one. Their signs lie on the floor.
  faithful(pen, x, y, ink, time, way) {
    const bow = 0.42 + Math.sin(time * 0.8 + x) * 0.16;
    pen.at(x, y, { flip: way < 0 ? 1 : -1 }, () => {
      ring(pen, 0, -7, 7, INK.robot, 0.5, 1.1, 10);
      pen.at(0, -14, { turn: bow }, () => {
        pen.path([-9, 0, -11, -20, 11, -20, 9, 0], INK.robot, 1.2, 0.55, true);
        pen.path([-8, -22, -9, -30, -7, -35, 7, -35, 10, -30, 8, -22], INK.robot, 1.2, 0.55, true);
        ring(pen, 5, -29, 2.6, INK.white, 0.6, 1.2, 7);
        pen.path([9, -14, 19, -20, 22, -30], INK.robot, 1.1, 0.5);
      });
    });
  },
  // The way in: the end of the hose, seen from inside its brush.
  nozzle(pen, x, y, ink, time) {
    const top = y + 20, low = y + 180;
    for (const k of [0, 22, 44]) pen.path([x - 26 + k, top - 8, x - 32 + k, top - 26, x - 26 + k, top - 44, x - 14 + k, top - 26, x - 26 + k, top - 8], INK.vacuum, 1.2, 0.5);
    for (let i = 0; i < 7; i++) {
      const bx = x - 58 + i * 5, sway = Math.sin(time * 1.4 + i) * 3;
      pen.path([bx, top, bx - 3 + sway * 0.5, top + 14, bx - 6 + sway, top + 25], INK.vacuum, 1.3, 0.8);
    }
    pen.path([x - 66, top, x - 84, top + 18, x - 84, low], INK.vacuum, 1.5, 0.35);
    // Dust still goes in.
    for (let i = 0; i < 5; i++) { const p = (time * 0.35 + i / 5) % 1, dx = x - 150 + p * 150, dy = top + 40 + scatter(i) * 90; pen.line(dx, dy, dx + 6, dy, INK.vacuum, 1, Math.sin(p * Math.PI) * 0.5); }
  },
};

// ---- the two that matter ----

// The vacuum's own light, from inside: the biggest dot there is. Somebody has put
// a sign on it. bitten: the light is out, and a piece is missing.
export function drawBigDot(pen, x, y, time, bitten) {
  const cy = y - 52, r = 30 + (bitten ? 0 : Math.sin(time * 1.3) * 1.5);
  pen.path([x - 26, y, x - 18, y - 14, x + 18, y - 14, x + 26, y], INK.gold, 1.5, 1);
  pen.path([x - 10, y - 14, x - 7, cy + r, x + 7, cy + r, x + 10, y - 14], INK.gold, 1.3, 0.9);
  if (!bitten) {
    for (const [k, l] of [[1, 1], [0.72, 0.6], [0.4, 0.8]]) ring(pen, x, cy, r * k, INK.laser, l, 2 - k * 0.4, 26);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + time * 0.12, d = 40 + (i % 2) * 7; pen.line(x + Math.cos(a) * d, cy + Math.sin(a) * d, x + Math.cos(a) * (d + 9), cy + Math.sin(a) * (d + 9), INK.laser, 1.2, 0.5); }
  } else {
    // The marks of a set of teeth.
    const p = [];
    for (let i = 0; i <= 22; i++) { const a = 0.55 + i / 22 * (Math.PI * 2 - 1.1); p.push(x + Math.cos(a) * r, cy + Math.sin(a) * r); }
    p.push(x + 17, cy - 13, x + 20, cy - 7, x + 12, cy - 4, x + 15, cy + 2, x + 10, cy + 6, x + 17, cy + 11, p[0], p[1]);
    pen.path(p, INK.rock, 1.6, 0.9);
  }
  const board = [x - 38, y - 134, x + 38, y - 134, x + 38, y - 108, x - 38, y - 108];
  pen.path(board, INK.gold, 1.4, 1, true);
  write(pen, bitten ? "OH NO." : "DO NOT", x, y - 121, 13, INK.white, { width: 1.5 });
}

// The Director, behind the counter of an empty shop, both feet up. In socks.
//   lines: what is said, one line after the other; since: for how long
export function drawDirector(pen, x, y, time, { lines = [], since = 0 } = {}) {
  const nod = Math.sin(time * 1.1) * 1.5, hx = x + 14, hy = y - 78 + nod;
  // The one who sits there, leaning back.
  pen.path([hx - 10, y - 30, hx - 13, y - 62, hx + 13, y - 62, hx + 18, y - 30], INK.white, 1.4, 0.95);
  pen.path([hx - 2, y - 62, hx + 1, y - 57, hx - 2, y - 40, hx - 6, y - 57, hx - 2, y - 62], INK.gold, 1.2, 0.95);
  ring(pen, hx, hy, 12, INK.white, 0.95, 1.4, 18);
  for (const s of [-1, 1]) ring(pen, hx - 3 + s * 4.6, hy - 1, 3.4, INK.gold, 0.95, 1.2, 9);
  pen.line(hx - 6, hy + 6, hx + 1, hy + 6.5, INK.white, 1.2, 0.9);
  pen.path([hx - 11, hy - 6, hx - 6, hy - 13, hx + 2, hy - 11, hx + 7, hy - 14, hx + 12, hy - 5], INK.white, 1.2, 0.9);
  // The counter, and on it the reason.
  const desk = [x - 56, y, x - 52, y - 32, x + 40, y - 32, x + 44, y];
  pen.patch(desk);
  pen.path(desk, INK.purple, 1.5, 1, true);
  pen.line(x - 58, y - 32, x + 46, y - 32, INK.purple, 1.8, 1);
  write(pen, "SOLD OUT", x - 6, y - 15, 11, INK.purple, { width: 1.1, light: 0.95 });
  for (const [k, tilt] of [[0, 0], [15, 0.12]]) {
    const wiggle = Math.sin(time * 2.2 + k) * 0.07;
    pen.at(x - 40 + k, y - 33, { turn: tilt + wiggle }, () => {
      const sock = [-5, 0, -9, -12, -12, -22, -5, -26, 0, -20, 3, -8, 22, -5, 22, 0];
      pen.patch(sock);
      pen.path(sock, INK.ice, 1.4, 1, true);
      pen.line(-10, -16, 1, -17, INK.ice, 1, 0.7);
      if (!k) pen.path([-11, -22, -14, -27, -10, -29, -7, -25], INK.nose, 1.2, 1); // a toe
    });
  }
  // What has been said stays, for as long as one stands there, and whole: at the
  // edge of the picture the words come along.
  const wide = Math.max(0, ...lines.map((t) => textWidth(t, 13))), room = Math.max(0, pen.width / pen.view.scale / 2 - wide / 2 - 10);
  const at = Math.max(pen.view.x - room, Math.min(pen.view.x + room, x + 30));
  lines.forEach((t, i) => {
    const light = Math.max(0, Math.min(1, (since - i * 1.1) * 4));
    if (light) write(pen, t, at, y - 122 - (lines.length - 1 - i) * 22, 13, INK.white, { width: 1.2, light });
  });
}
