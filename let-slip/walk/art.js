// What the walk looks like: the street, the lawn that walks, everybody along the
// way, and his house. Reads the rules, changes nothing in them.
import { INK } from "../shared/colors.js";
import { write } from "../shared/font.js";
import { scatter } from "../shared/scatter.js";
import { drawShoe } from "../shared/shoe.js";
import { drawShip } from "../shared/ship.js";
import { ring } from "../shared/words.js";
import { drawAlien } from "../wave/art.js";
import { drawSnake } from "../lawn/art.js";
import { drawChair, drawDecor, drawOne } from "../run/scene.js";
import { drawDirector } from "../run/town.js";
import { boardOf, FOLK, GAP, ground, HOME, PIANO, placeAt, SAID, SIGNS, slope, STREET_ENDS } from "./way.js";

const HIDE = INK.teal, DIRT = INK.pot;
const mix = (a, b, k) => a + (b - a) * k, clamp = (v) => Math.max(0, Math.min(1, v));

// ---- the street ----

// Cobbles that hang in space, and come together shortly before he gets there.
//   from, to: how far it goes by now; whole: no more of it is coming; down: the key he stands on, or null
export function drawStreet(pen, { from, to, whole, down }, time) {
  const half = pen.width / pen.view.scale / 2 + 40, a = Math.max(from, pen.view.x - half), b = Math.min(to, STREET_ENDS, pen.view.x + half);
  for (let x = Math.floor(a / 20) * 20; x < b; x += 20) {
    if (x < from) continue;
    const near = whole ? 1 : clamp((to - x) / 160), off = (1 - near) ** 2 * (60 + scatter(x) * 90), y = ground(x) + off, y2 = ground(x + 20) + off, light = 0.25 + near * 0.75;
    if (x >= PIANO[0] && x < PIANO[1]) {
      const key = Math.round((x - PIANO[0]) / 20), p = down === key ? 4 : 0;
      pen.path([x + 1, y + p, x + 19, y2 + p, x + 19, y2 + 24 + p, x + 1, y + 24 + p], INK.white, p ? 1.8 : 1.2, light * (p ? 1 : 0.7), true);
      if (![2, 6].includes(key % 7)) pen.path([x + 15, y2 + 4, x + 25, y2 + 4, x + 25, y2 + 15, x + 15, y2 + 15], INK.violet, 1.2, light * 0.9, true);
      continue;
    }
    pen.line(x, y, x + 20, y2, INK.violet, 1.6, light);
    const low = 8 + scatter(x + 5) * 6;
    pen.path([x + 2, y + 3, x + 3, y + low, x + 17, y2 + low + scatter(x) * 3, x + 18, y2 + 3], INK.violet, 1, light * 0.45);
  }
  // Lamps under it, like roots.
  for (let x = Math.ceil(a / 330) * 330; x < b - 160; x += 330) {
    const y = ground(x) + 12, sway = Math.sin(time * 0.8 + x) * 3;
    pen.line(x, y, x + sway * 0.6, y + 20, INK.violet, 1, 0.4);
    ring(pen, x + sway, y + 25, 5, INK.gold, 0.55, 1.2, 9);
  }
}

// ---- the lawn ----

const BODY = { low: 13, high: 30 }, REACH = 9, DOWN = 0.6, STRIDE = 2 * REACH / DOWN;
const blade = (pen, x, y, high, lean, light) => pen.path([x, y, x + lean * 0.4, y - high * 0.6, x + lean, y - high], INK.rock, 1.2, light);

// A foot: which one it is, counted from the front, and where it is just now.
function footAt(i, gone) {
  const p = ((gone / STRIDE + i * 0.37) % 1 + 1) % 1;
  if (p < DOWN) return [REACH * (1 - 2 * p / DOWN), 0];
  const up = (p - DOWN) / (1 - DOWN);
  return [-REACH * Math.cos(up * Math.PI), Math.sin(up * Math.PI) * 6];
}

// A lawn that has got up. Its front stands upright; the rest comes behind, as far
// back as one can see.
//   lawn: as in the rules; way: how it leans, from how fast it goes
export function drawLawn(pen, lawn, time, way = 0) {
  if (lawn.down >= 1) return;
  const half = pen.width / pen.view.scale / 2 + 60, front = lawn.x, back = Math.max(lawn.tail ?? -Infinity, pen.view.x - half), up = 1 - lawn.down;
  const lift = (x) => ground(x) + Math.sin(x * 0.035 + time * 2.6) * 2.2 * up;
  if (front - back > 20) {
    const top = [], low = [];
    for (let x = front; x > back; x -= 20) { top.push(x, lift(x) - BODY.high * up); low.unshift(x, lift(x) - BODY.low * up); }
    top.push(back, lift(back) - (BODY.high - 5) * up);
    low.unshift(back, lift(back) - (BODY.low + 3) * up);
    // Feet first: the body hides where they begin.
    for (let i = 0; ; i++) {
      const at = front - 6 - i * 15;
      if (at < back) break;
      const [dx, dy] = footAt(i, lawn.gone), x = at + dx, y = ground(x) - dy * up;
      pen.path([at, lift(at) - BODY.low * up, (at + x) / 2 + 3, y - 9 * up, x - 2, y - 5], INK.rock, 1.3, 0.8);
      drawShoe(pen, x, y, Math.floor(scatter(i * 7 + 2) * 997), undefined, { size: 0.62, turn: slope(x) + (dy ? -0.25 : 0) });
    }
    pen.patch([...top, ...low]);
    pen.path(top, INK.rock, 1.5, 1);
    pen.path(low, DIRT, 1.2, 0.7);
    for (let i = 0; ; i++) {
      const x = front - i * 5.3;
      if (x < back) break;
      blade(pen, x, lift(x) - BODY.high * up, 9 + scatter(i + 3) * 8, -way * 5 + Math.sin(time * 3 - i * 0.25) * 3, 0.95);
      if (i % 4 === 1) pen.line(x, lift(x) - BODY.low * up, x + 1, lift(x) - (BODY.low - 3 - scatter(i) * 4) * up, DIRT, 1, 0.6); // roots
    }
  }
  // Upright, a little bent over him, like somebody holding an umbrella.
  const around = Math.cos(lawn.turns * Math.PI * 2), flip = lawn.turns > 0 && lawn.turns < 3 ? (Math.sign(around) || 1) * Math.max(0.25, Math.abs(around)) : 1;
  pen.at(front, lift(front), { flip }, () => {
    const high = 148 * up, bend = (k) => Math.sin(k * 1.9 - 0.35) * 26 * k + Math.sin(time * 1.3 + k * 2) * 3 * k + way * 10 * k, wide = (k) => 25 - k * 8;
    const left = [], right = [];
    for (let i = 0; i <= 9; i++) { const k = i / 9, x = bend(k), y = -BODY.low * up - k * high; left.push(x - wide(k), y); right.unshift(x + wide(k), y); }
    const top = [bend(1), -BODY.low * up - high - 9 * up];
    const all = [...left, ...top, ...right];
    pen.patch(all);
    pen.path(all, INK.rock, 1.6, 1);
    // Blades all over it, in rows, waving.
    for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) {
      const k = (r + 0.35 + scatter(r * 9 + c) * 0.4) / 9, x = bend(k) + (c / 5 * 2 - 1) * (wide(k) - 1), y = -BODY.low * up - k * high, side = c === 0 ? -1 : c === 5 ? 1 : 0;
      const sway = Math.sin(time * 2.8 + k * 6 + c) * 3;
      blade(pen, x, y, (side ? 9 : 7) + scatter(c + r * 5) * 6, side * 10 + sway, side ? 1 : 0.4);
    }
    for (let i = 0; i < 9; i++) blade(pen, top[0] - 15 + i * 3.8, top[1] + Math.abs(i - 4) * 1.6, (13 + scatter(i) * 9) * up, (i - 4) * 2 + Math.sin(time * 2.2 + i) * 3, 1);
    if (up > 0.5) lawn.hand = [front + (bend(0.62) + 26) * flip, lift(front) - BODY.low - 0.62 * high];
  });
}

// The leash. It holds on to his collar by itself.
export function drawLeash(pen, lawn, dog, time) {
  if (!lawn.leash || !lawn.hand) return;
  const [ax, ay] = lawn.hand, hold = dog.face > 0 ? 8 : 20, bx = dog.x + hold, by = ground(dog.x) - 37, k = lawn.leash, ex = mix(ax, bx, k), ey = mix(ay, by, k);
  const sag = Math.max(8, 66 - Math.hypot(bx - ax, by - ay) * 0.35), pts = [], n = 18;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push(mix(ax, ex, t), mix(ay, ey, t) + Math.sin(t * Math.PI) * sag * k + Math.sin(t * 13 - time * 3) * 1.6 * Math.sin(t * Math.PI)); }
  pen.path([ax - 7, ay + 3, ax, ay - 5, ax + 7, ay + 2, ax, ay + 7, ax - 7, ay + 3], INK.rock, 1.4, 1);
  for (const s of [-1.8, 1.8]) pen.path(pts.map((v, i) => (i % 2 ? v + s : v)), HIDE, 1.3, 0.95);
  for (let i = 2; i < n - 1; i += 2) pen.line(pts[i * 2] - 1.5, pts[i * 2 + 1] - 2, pts[i * 2] + 1.5, pts[i * 2 + 1] + 2, HIDE, 1, 0.7);
  // Its other end, close to: that is no clasp.
  const turn = Math.atan2(ey - pts[n * 2 - 3], ex - pts[n * 2 - 4]);
  pen.at(ex, ey, { turn }, () => {
    const head = [-3, -3.4, 3, -4, 7, -1.5, 7, 1.5, 3, 4, -3, 3.4];
    pen.patch(head);
    pen.path(head, HIDE, 1.3, 1, true);
    pen.line(2, -1.7, 2, -1.7, INK.white, 1.4, 1);
    if (Math.sin(time * 1.9) > 0.55) { const l = 5 + Math.sin(time * 17) * 1.2; pen.line(7, 0, 7 + l, 0, INK.tongue, 1, 1); for (const s of [-1, 1]) pen.line(7 + l, 0, 10 + l, s * 2.2, INK.tongue, 1, 1); }
  });
}

// ---- along the way ----

export function drawSign(pen, sign) {
  const { x, rows, last } = sign, { sizes, half: wide, high } = boardOf(sign), y = ground(x), top = y - 96 - high;
  for (const k of wide > 50 ? [-0.6, 0.6] : [0]) pen.line(x + wide * k, y, x + wide * k, y - 96, INK.gold, 1.6, 0.7);
  const board = [x - wide, top, x + wide, top, x + wide, y - 96, x - wide, y - 96];
  pen.patch(board);
  pen.path(board, INK.gold, 1.4, 1, true);
  rows.forEach((t, i) => write(pen, t, x, top + 18 + i * 23, sizes[i], i || last ? INK.white : INK.gold, { width: last ? 1.5 : 1.2 }));
}

const WHO = {
  // Still in their ranks, with nothing left to raise a hand for.
  meeting(pen, x, y, time) {
    drawChair(pen, x + 92, y - 30, 62, INK.gold, time * 0.8);
    [["member", -110], ["clerk", -62], ["member", -14], ["clerk", 34]].forEach(([kind, dx], i) =>
      pen.at(x + dx, y - 30 + Math.sin(time * 1.4 + i * 1.7) * 4, { size: 1.15 }, () => drawAlien(pen, { kind, state: "seat", seat: { x: i * 60 }, spin: 0 }, { x: 0, y: 0, time, bed: { x: 200 }, away: i === 2 })));
  },
  snakes(pen, x, y, time) {
    // The mower, washed, with the best seat.
    for (const [dx, r] of [[-42, 11], [6, 8]]) { ring(pen, x + dx, y - r, r, INK.ice, 0.95, 1.4, 14); ring(pen, x + dx, y - r, 3, INK.ice, 0.6, 1, 7); }
    pen.path([x - 58, y - 14, x - 58, y - 30, x - 34, y - 32, x - 28, y - 24, x + 2, y - 28, x + 16, y - 24, x + 18, y - 12, x - 58, y - 14], INK.pot, 1.5, 1);
    pen.path([x - 54, y - 32, x - 58, y - 54, x - 52, y - 55, x - 46, y - 34], INK.gold, 1.4, 1);
    pen.line(x - 22, y - 26, x - 14, y - 46, INK.white, 1.3, 0.9);
    ring(pen, x - 14, y - 47, 6, INK.white, 0.9, 1.2, 10);
    drawSnake(pen, { kind: "lie", x: x - 34, half: 24, state: "lie", at: 0, wait: 0 }, { y: y - 42, time });
    drawSnake(pen, { kind: "lie", x: x + 82, half: 46, state: "lie", at: 0, wait: 0 }, { y: y - 9, time: time + 2 });
    // One of them has a handkerchief.
    const wave = Math.sin(time * 4) * 6;
    pen.path([x + 136, y - 16, x + 142, y - 34, x + 156 + wave, y - 40, x + 152 + wave * 0.6, y - 26, x + 142, y - 28], INK.white, 1.2, 0.9);
  },
  robots(pen, x, y, time) {
    [-96, -28, 40].forEach((dx, i) => drawOne(pen, { kind: "robot", x: x + dx, y, awe: true, dir: 1 }, time + i * 0.8));
    drawDecor(pen, "candles", x + 122, y, INK.gold, time);
  },
  coffee(pen, x, y, time) {
    pen.path([x - 44, y - 34, x + 44, y - 34], INK.gold, 1.6, 0.9);
    pen.path([x, y - 34, x, y - 4, x - 14, y, x + 14, y], INK.gold, 1.3, 0.8);
    pen.path([x - 5, y - 34, x - 4, y - 43, x + 5, y - 43, x + 6, y - 34], INK.white, 1.2, 0.9);
    for (const dx of [-72, 72]) drawOne(pen, { kind: "pot", decaf: true, x: x + dx, y, quiet: 0, clock: 0, dir: -Math.sign(dx) }, time);
  },
  // Outside at last, on both sides of the piano.
  town(pen, x, y, time) {
    drawDecor(pen, "house", x - 210, ground(x - 210), INK.vacuum, time, 1);
    drawDecor(pen, "house", x + 190, ground(x + 190), INK.vacuum, time, 5);
    drawOne(pen, { kind: "vacuum", x: x + 292, y: ground(x + 292), dir: 1, wait: 1 }, time);
    drawDecor(pen, "lamp", x - 122, ground(x - 122), INK.vacuum, time);
    // The park: exactly one piece of lawn, with a bench.
    const px = x + 100, py = ground(px);
    for (let i = 0; i < 9; i++) blade(pen, px - 20 + i * 5, py, 9 + scatter(i) * 5, Math.sin(time * 2 + i) * 3, 0.9);
    pen.path([px - 15, py, px - 15, py - 12, px + 15, py - 12, px + 15, py], INK.gold, 1.2, 0.8);
    pen.line(px - 15, py - 22, px + 15, py - 22, INK.gold, 1.2, 0.8);
  },
  hydrant(pen, x, y, time) { drawOne(pen, { kind: "hydrant", x, y }, time); },
  director(pen, x, y, time) { drawDirector(pen, x, y, time); },
};

// Whoever it is, and what is said by now: high enough for the lawn to pass below.
//   near: seconds that he has been near each of them, by name
export function drawFolk(pen, time, near) {
  const half = pen.width / pen.view.scale / 2;
  for (const f of FOLK) {
    if (Math.abs(f.x - pen.view.x) > half + 330) continue;
    const y = ground(f.x);
    WHO[f.what](pen, f.x, y, time);
    const t = near[f.what] || 0, each = 2.6;
    f.says.forEach((text, i) => {
      const light = clamp((t - i * each) * 4);
      if (light) write(pen, text, f.x, y - 182 - (f.says.length - 1 - i) * 24, SAID, INK.white, { width: 1.2, light: light * clamp((half + 60 - Math.abs(f.x - pen.view.x)) / 60) });
    });
  }
}

// ---- home ----

const at = (pen, angle, draw) => { const [x, y] = placeAt(angle); pen.at(x, y, { turn: angle }, draw); };

//   lawn: down: how much of the hole is filled; lit: how bright the window is;
//   shoes: seconds since they have been taken off, or null
export function drawHome(pen, { lawn, lit, shoes }, time) {
  if (Math.abs(HOME.x - pen.view.x) > pen.width / pen.view.scale / 2 + HOME.r + 60) return;
  const { x, y, r } = HOME, arc = (a, b, d = 0) => { const p = [], n = Math.max(2, Math.ceil((b - a) / 0.05)); for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; p.push(x + Math.sin(t) * (r - d), y - Math.cos(t) * (r - d)); } return p; };
  const round = arc(0, Math.PI * 2);
  pen.patch(round);
  const [a, b] = GAP, deep = 17 * (1 - lawn.down);
  pen.path(arc(b, a + Math.PI * 2), INK.blue, 1.7, 1);
  for (const [t, d, s] of [[0.5, 90, 26], [-0.35, 150, 34], [0.9, 170, 18], [0.05, 250, 22], [-0.95, 120, 20]]) { const [cx, cy] = [x + Math.sin(t) * (r - d), y - Math.cos(t) * (r - d)]; ring(pen, cx, cy, s, INK.blue, 0.3, 1.1, 16); }
  // What is missing: straight down at both ends, bare earth, a few roots.
  if (lawn.down < 1) {
    const edge = arc(a, a + 0.0001).slice(0, 2), other = arc(b, b + 0.0001).slice(0, 2);
    pen.path([...edge, ...arc(a, b, deep), ...other], DIRT, 1.6, 1);
    for (let i = 1; i < 13; i++) { const t = a + (b - a) * i / 13, p = arc(t, t + 0.0001, deep), q = arc(t + 0.004 * (i % 3 - 1), t + 0.01, deep + 5 + scatter(i) * 5); pen.line(p[0], p[1], q[0], q[1], DIRT, 1, 0.6); }
  }
  // The grass on both sides of it ends as if cut with a ruler.
  const grow = (from, to, light, seed) => { for (let t = from, i = 0; t < to; t += 0.0125, i++) { const [gx, gy] = placeAt(t); pen.at(gx, gy, { turn: t }, () => blade(pen, 0, 0, 8 + scatter(i + seed) * 6, Math.sin(time * 1.3 + i * 0.5 + seed) * 2.5, light)); } };
  grow(-0.6, a + 0.002, 0.7, 1);
  grow(b + 0.002, 0.16, 0.7, 40);
  if (lawn.down > 0.5) grow(a + 0.006, b, (lawn.down - 0.5) * 2, 80);
  at(pen, -0.575, () => {
    // The mailbox is still full.
    pen.line(0, 0, 0, -34, INK.rock, 1.6, 1);
    pen.path([-16, -34, -16, -50, -12, -57, 12, -57, 17, -50, 17, -34], INK.helmet, 1.4, 1, true);
    pen.path([10, -57, 10, -69, 19, -69, 19, -63, 10, -63], INK.pot, 1.3, 1);
    for (const k of [-9, -3, 4]) pen.path([k - 4, -46, k + 5, -48, k + 6, -41, k - 3, -39], INK.white, 1, 0.8, true);
  });
  at(pen, 0.34, () => {
    const wall = [-74, 6, -74, -78, 74, -78, 74, 6];
    pen.patch([-74, 0, -74, -78, 74, -78, 74, 0]);
    pen.path(wall, INK.blue, 1.6, 1);
    pen.patch([-90, -76, 0, -132, 90, -76]);
    pen.path([-90, -76, 0, -132, 90, -76, -90, -76], INK.pot, 1.6, 1);
    pen.path([40, -107, 40, -134, 56, -134, 56, -97], INK.pot, 1.4, 0.9);
    // The door, with a flap in it for somebody.
    pen.path([-56, 0, -56, -52, -24, -52, -24, 0], INK.gold, 1.5, 1);
    pen.path([-50, 0, -50, -21, -30, -21, -30, 0], INK.gold, 1.1, 0.8);
    pen.line(-30, -27, -30, -27, INK.gold, 2, 1);
    const pane = [2, -58, 52, -58, 52, -24, 2, -24];
    if (lit) pen.patch(pane, INK.gold, 0.5 * lit);
    pen.path(pane, lit ? INK.gold : INK.blue, 1.5, 0.8 + 0.2 * lit, true);
    pen.line(27, -58, 27, -24, lit ? INK.gold : INK.blue, 1.2, 0.8);
    pen.line(2, -41, 52, -41, lit ? INK.gold : INK.blue, 1.2, 0.8);
    if (lit) for (let i = 0; i < 4; i++) pen.line(10 + i * 14, -20, 4 + i * 16, -8, INK.gold, 1, 0.4 * lit);
  });
  // The bed is back already.
  at(pen, 0.72, () => { drawShip(pen, { ship: { x: 0, y: 0 } }, time); drawShip(pen, { ship: { x: 0, y: 0 } }, time, { front: true }); });
  if (shoes !== null) drawRow(pen, shoes);
}

// All of the shoes, on their way to the door by themselves, and then in a row.
const PLACES = [...[0, 1, 2, 3, 4, 5].map((i) => 0.5 - i * 0.038), ...[0, 1, 2, 3, 4, 5].map((i) => 0.15 - i * 0.038)];
export const ROW_TAKES = 0.17 * PLACES.length + 2.6;
function drawRow(pen, since) {
  PLACES.forEach((goal, i) => {
    const k = clamp((since - i * 0.17) / 2.6), on = k * k * (3 - 2 * k), from = mix(GAP[0] + 0.04, GAP[1] - 0.02, scatter(i + 11)), hop = k > 0 && k < 1 ? Math.abs(Math.sin(k * 26 + i)) * 7 : 0;
    if (since > i * 0.17) at(pen, mix(from, goal, on), () => drawShoe(pen, 0, -hop, Math.floor(scatter(i * 7 + 2) * 997), undefined, { size: 0.68, turn: hop ? -0.2 : 0 }));
  });
}
