// Jukenzie, in lines: a deep chest, a slim waist, strong hind legs, a long thin
// tail, a broad head with both ears folded over, and the widest grin in space,
// with the tongue out to one side. The rules know nothing of this; it only
// watches how the dog moves and dresses that up.
import { INK } from "./colors.js";

export const SIZE = 0.86;
const BACK = -8; // the drawing is longer than the dog's box
const mix = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// A soft line through a few points (closed).
function round(pts, parts = 3) {
  const n = pts.length / 2, out = [];
  const p = (i, k) => pts[((i + n) % n) * 2 + k];
  for (let i = 0; i < n; i++) for (let j = 0; j < parts; j++) {
    const t = j / parts, t2 = t * t, t3 = t2 * t;
    for (const k of [0, 1]) {
      const a = p(i - 1, k), b = p(i, k), c = p(i + 1, k), d = p(i + 2, k);
      out.push(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3));
    }
  }
  return out;
}

// Where the joint goes between two ends, for bones of length l1 and l2.
function joint(ax, ay, bx, by, l1, l2, side) {
  const dx = bx - ax, dy = by - ay;
  const d = Math.min(Math.max(Math.hypot(dx, dy), 0.01), l1 + l2 - 0.01);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * side;
  const k = Math.hypot(dx, dy) || 1;
  return [ax + (dx * a - dy * h) / k, ay + (dy * a + dx * h) / k];
}

// A limb with some meat on it: points along the bone and the width at each.
function limb(pen, pts, widths, light) {
  const n = widths.length, one = [], two = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    const dx = pts[b * 2] - pts[a * 2], dy = pts[b * 2 + 1] - pts[a * 2 + 1], k = widths[i] / 2 / (Math.hypot(dx, dy) || 1);
    one.push(pts[i * 2] - dy * k, pts[i * 2 + 1] + dx * k);
    two.unshift(pts[i * 2] + dy * k, pts[i * 2 + 1] - dx * k);
  }
  for (let i = 0; i < n - 1; i++) {
    const j = (n - 1 - i) * 2;
    pen.patch([one[i * 2], one[i * 2 + 1], one[i * 2 + 2], one[i * 2 + 3], two[j - 2], two[j - 1], two[j], two[j + 1]]);
  }
  pen.path([...one, ...two], INK.dog, 1, light);
}

// How the legs take turns, from a walk through a trot to a gallop.
//   falls: when in the stride each paw comes down (near front, far front, near hind, far hind)
//   down: the share of a stride a paw spends on the floor
//   reach: how far in front of and behind its place it goes
const GAITS = [
  { haste: 0, falls: [0.25, 0.75, 0, 0.5], down: 0.62, reach: 9, lift: 4, bound: 0 },
  { haste: 0.38, falls: [0.5, 1, 0, 0.5], down: 0.48, reach: 12, lift: 6, bound: 0.15 },
  { haste: 1, falls: [0.5, 0.6, 0, 0.1], down: 0.3, reach: 16, lift: 10, bound: 1 },
];
function gaitAt(haste) {
  const i = haste < GAITS[1].haste ? 0 : 1, a = GAITS[i], b = GAITS[i + 1], k = (haste - a.haste) / (b.haste - a.haste);
  const g = { falls: a.falls.map((f, n) => mix(f, b.falls[n], k)) };
  for (const n of ["down", "reach", "lift", "bound"]) g[n] = mix(a[n], b[n], k);
  return g;
}
// The floor one stride covers. A paw that is down has to go back exactly as fast
// as the dog goes forward, or it skates; this length makes that so.
const strideOf = (g) => 2 * g.reach * SIZE / g.down;

// at: 0 when the paw comes down. On the floor it goes back, in the air forward.
function pawAt(at, x, g) {
  const p = at - Math.floor(at);
  if (p < g.down) return [x + g.reach * (1 - 2 * p / g.down), 0];
  const up = (p - g.down) / (1 - g.down);
  return [x - g.reach * Math.cos(up * Math.PI), -Math.sin(up * Math.PI) * g.lift];
}

// How the body is held. Paws: near front, far front, near hind, far hind.
const POSES = {
  stand: (a) => ({ sink: Math.sin(a.age * 2.6) * 0.5, pitch: 0, paws: [13, 0, 18, 0, -17, 0, -12, 0], tail: -0.75, head: 0 }),
  run(a) {
    const g = gaitAt(a.haste);
    // Hind paws under the body push the chest up; then the front paws catch it.
    const turn = a.stride * Math.PI * 2, bound = g.bound;
    return {
      sink: Math.cos(2 * (turn - 1.1)) * 1.9 * bound + Math.cos(2 * turn) * 0.6 * (1 - bound),
      pitch: -Math.cos(turn - 1.1) * 0.12 * bound,
      paws: [15, 17, -15, -13].flatMap((x, i) => pawAt(a.stride - g.falls[i], x, g)),
      tail: mix(-0.6, 0.02, a.haste), head: Math.cos(turn - 1.1) * 0.07 * bound + Math.sin(2 * turn) * 0.03 * (1 - bound),
    };
  },
  rise: () => ({ sink: -1, pitch: -0.34, paws: [21, -13, 26, -9, -31, 2, -26, 5], tail: 0.45, head: 0.12 }),
  // Weightless for a moment. The only stroke this swimmer knows.
  float(a) {
    const p = a.age * 7, s = (o, k) => Math.sin(p + o) * k;
    return {
      sink: 0, pitch: -0.06 + s(0, 0.03),
      paws: [19 + s(0, 6), -7 + s(1.6, 4), 21 + s(3.1, 6), -7 + s(4.7, 4), -20 + s(3.1, 6), -4 + s(4.7, 4), -17 + s(0, 6), -4 + s(1.6, 4)],
      tail: -0.35, head: -0.05,
    };
  },
  fall: () => ({ sink: -2, pitch: 0.2, paws: [22, 3, 26, -1, -19, -7, -14, -9], tail: -1.25, head: -0.16 }),
  land: () => ({ sink: 9, pitch: 0.07, paws: [21, 0, 25, 0, -22, 0, -17, 0], tail: -1.1, head: 0.2 }),
};

export function createDogArt() {
  const a = {
    age: 0, still: 0, stride: 0, haste: 0, turn: 1, thud: 0, back: 0,
    pose: POSES.stand({ age: 0 }), look: 0, stare: 0, facing: 0, tongue: [0.6, 1], wind: [0, 1], ears: 0, wag: 0, name: "stand", held: 0,
  };

  // look: where a laser dot is, or null. room: how far back the nose must go
  // so that it isn't inside a wall.
  a.update = (dog, dt, { look = null, room = 0 } = {}) => {
    a.age += dt;
    const speed = Math.abs(dog.vx);
    a.still = dog.grounded && speed < 8 ? a.still + dt : 0;
    a.haste = Math.min(1, Math.max(0, (speed - 60) / 190));
    a.stride = (a.stride + (dog.grounded ? speed * dt / strideOf(gaitAt(a.haste)) : 0)) % 1;
    a.thud = Math.max(0, a.thud - dt);
    a.turn += (dog.face - a.turn) * ease(22, dt);
    a.back += (room - a.back) * ease(25, dt);

    const was = a.name;
    a.name = a.thud > 0.08 && speed < 200 ? "land" : dog.grounded ? (speed > 14 ? "run" : "stand")
      : dog.vy < -150 ? "rise" : dog.vy < 130 ? "float" : "fall";
    a.held = a.name === was ? a.held + dt : 0;
    // Once running, the paws go exactly where the gait says; easing would make them skate.
    const want = POSES[a.name](a), now = a.pose;
    const k = a.name === "run" ? Math.min(1, ease(20, dt) + a.held / 0.12) : ease(a.name === "land" ? 45 : 15, dt);
    for (const n of ["sink", "pitch", "tail", "head"]) now[n] = mix(now[n], want[n], k);
    now.paws = now.paws.map((v, i) => mix(v, want.paws[i], k));

    // A red dot. Everything else can wait.
    a.stare = mix(a.stare, look ? 1 : 0, ease(14, dt));
    if (look) {
      const angle = Math.atan2(look.y - (dog.y - 44), Math.abs(look.x - dog.x) + 1);
      a.look = mix(a.look, Math.max(-0.8, Math.min(0.75, angle)), ease(12, dt));
    } else a.look = mix(a.look, 0, ease(8, dt));
    a.facing = !look && a.still > 0.7 ? 1 : 0; // nothing going on: grin at whoever is watching

    // Loose parts follow late: the tongue, the ears, the tail.
    const press = a.thud > 0.05;
    const wx = press ? 1.1 : 0.45 - speed / 190, wy = press ? 0.55 : 1 - dog.vy / 300 + Math.sin(a.age * 9) * 0.08;
    a.wind[0] = mix(a.wind[0], wx, ease(press ? 40 : 9, dt));
    a.wind[1] = mix(a.wind[1], wy, ease(press ? 40 : 9, dt));
    a.tongue[0] = mix(a.tongue[0], a.wind[0], ease(12, dt));
    a.tongue[1] = mix(a.tongue[1], a.wind[1], ease(12, dt));
    a.ears = mix(a.ears, Math.max(-1, Math.min(1, speed / 420 - dog.vy / 420 + (press ? -0.8 : 0))), ease(11, dt));
    a.wag += dt * (a.still > 0.2 ? 15 : 9);
  };

  a.landed = (speed) => { a.thud = Math.min(0.24, 0.1 + speed / 2600); };

  a.draw = (pen, x, y) => {
    const flip = Math.abs(a.turn) < 0.15 ? 0.15 * Math.sign(a.turn || 1) : a.turn;
    pen.at(x, y, { flip }, () => pen.at(BACK - a.back, 0, { size: SIZE }, () => body(pen, a)));
  };
  return a;
}

function body(pen, a) {
  const { sink, pitch, paws, tail, head } = a.pose;
  const cy = -24.5 + sink, cos = Math.cos(pitch), sin = Math.sin(pitch);
  const put = (x, y) => [x * cos - y * sin, cy + x * sin + y * cos];
  const all = (pts) => { const o = []; for (let i = 0; i < pts.length; i += 2) o.push(...put(pts[i], pts[i + 1])); return o; };

  const hind = (px, py, light, dx) => {
    const [hx, hy] = put(-17 + dx, 0);
    // The hock: up and back from the paw, more so when the leg is stretched.
    const [kx, ky] = [px - 3.5, py - 7];
    const [jx, jy] = joint(hx, hy, kx, ky, 10.5, 10.5, -1);
    limb(pen, [hx, hy, jx, jy, kx, ky, px, py - 1.5, px + 5, py - 1], [15, 10, 5, 4.2, 3], light);
  };
  const front = (px, py, light, dx) => {
    const [sx, sy] = put(12 + dx, 3);
    const [jx, jy] = joint(sx, sy, px, py - 1.5, 10, 11, 1);
    limb(pen, [sx, sy, jx, jy, px, py - 1.5, px + 4.5, py - 1], [9, 6.5, 4.4, 3], light);
  };

  // Tail: long and thin, with a wave running down it.
  let [tx, ty] = put(-23, -8), dir = Math.PI + pitch - tail * 0.9;
  const tailLine = [tx, ty], swing = a.name === "stand" ? 0.34 : 0.13;
  for (let i = 0; i < 6; i++) {
    dir += Math.sin(a.wag - i * 0.75) * swing + (tail < 0 ? 0.1 : -0.02);
    tx += Math.cos(dir) * 5.2;
    ty += Math.sin(dir) * 5.2;
    tailLine.push(tx, ty);
  }

  hind(paws[6], paws[7], 0.38, 3);
  front(paws[2], paws[3], 0.38, 3);
  pen.path(tailLine, INK.dog, 1.5, 0.95);

  const trunk = round(all([14, -14, 4, -12, -8, -10, -18, -12, -25.5, -7, -26, 2, -18, 6.5, -11, 2.5, -3, 5.5, 7, 12, 16, 11.5, 22, 3, 22, -7]));
  pen.patch(trunk);
  pen.path(trunk, INK.dog, 1.3, 1, true);
  hind(paws[4], paws[5], 0.95, 0);
  front(paws[0], paws[1], 0.95, 0);
  // Where the legs join, the body goes on: hide the seams with muscle lines.
  const [cx, cy2] = put(13, 1), [rx, ry] = put(-17, -2);
  pen.patch([cx, cy2, ...ring(cx, cy2, 4.2, 8)]);
  pen.patch([rx, ry, ...ring(rx, ry, 5.6, 8)]);

  const [hx, hy] = put(25, -23);
  pen.at(hx, hy, { turn: pitch * 0.4 + head }, () => pen.at(0, 0, { size: HEAD }, () => headIn(pen, a)));
}

function ring(x, y, r, n, from = 0, to = Math.PI * 2) {
  const o = [];
  for (let i = 0; i <= n; i++) {
    const t = from + (to - from) * i / n;
    o.push(x + Math.cos(t) * r, y + Math.sin(t) * r);
  }
  return o;
}

export const GLASS = 17.5, HEAD = 1.24; // a big head: the grin is the point
function inGlass(x, y, r = GLASS - 1.5) {
  const d = Math.hypot(x, y);
  return d > r ? [x * r / d, y * r / d] : [x, y];
}

// Just the head, helmet and all, around its middle.
export function headIn(pen, a) {
  const glass = ring(0, 0, GLASS, 26);
  pen.patch(glass);
  if (a.facing) faceYou(pen, a); else pen.at(0, 1.5, { turn: a.look }, () => profile(pen, a));
  pen.path(glass, INK.helmet, 1.2, 0.95);
  pen.path(ring(0, 0, GLASS - 3, 6, -2.5, -1.75), INK.helmet, 1.2, 0.8);
  pen.line(-13.5, 11.5, -3, 17.5, INK.helmet, 2.2, 0.9); // the collar
}

function tongue(pen, a, x, y, len, wide) {
  let dx = a.tongue[0], dy = a.tongue[1];
  const k = Math.hypot(dx, dy) || 1;
  dx /= k; dy /= k;
  const mid = inGlass(x + (dx * 0.45 + 0.3) * len * 0.5, y + (dy * 0.45 + 0.5) * len * 0.5);
  const end = inGlass(x + dx * len, y + dy * len);
  const flat = a.thud > 0.05 ? 1.7 : 1, nx = -dy * wide / 2, ny = dx * wide / 2;
  const shape = [x - nx, y - ny, mid[0] - nx * 1.1, mid[1] - ny * 1.1, end[0] - nx * flat, end[1] - ny * flat,
    ...inGlass(end[0] + dx * 1.6, end[1] + dy * 1.6),
    end[0] + nx * flat, end[1] + ny * flat, mid[0] + nx * 1.1, mid[1] + ny * 1.1, x + nx, y + ny];
  pen.patch(shape, INK.tongue, 0.35);
  pen.path(shape, INK.tongue, 1.4, 1);
}

function profile(pen, a) {
  const shut = a.stare > 0.5, e = a.ears * 3;
  // Far ear, then the near one: up, and folded over.
  pen.path([2, -10, 3 - e, -14, 8 - e, -13, 9 - e * 0.5, -8.5], INK.dog, 1, 0.5);
  const skull = [-10.5, 7, -12, -2, -9, -8.5, -3, -10.5, 3, -9.5, 5.5, -5.5, 11.5, -5, 14, -3.2, 14, 0, 12, 1.8];
  if (shut) {
    pen.path([...skull, 4, 3, -1, 1.5], INK.dog, 1.2, 1);
    pen.path([12, 1.8, 10, 5, 3, 6, -4, 8.5], INK.dog, 1.2, 1);
    tongueTip(pen);
  } else {
    pen.path([...skull, 5, 1.6, -1, -0.4, -3.5, -2.4], INK.dog, 1.2, 1); // the grin goes up at the end
    const pant = Math.sin(a.age * 11) * 0.5;
    pen.path([-1, -0.4, 2.5, 6.5 + pant, 8.5, 8.6 + pant, 10.5, 6.6 + pant], INK.dog, 1.2, 1);
    pen.path([2.5, 6.5 + pant, -4, 9.5], INK.dog, 1, 0.9);
    tongue(pen, a, 6.5, 5 + pant, 12.5, 4.2);
  }
  // Black nose, pink patches.
  pen.path([11.5, -5, 14.4, -4.6, 15, -2.4, 13, -1.4, 11.5, -5], INK.nose, 1.3, 1);
  // Eye: happy, or very, very interested.
  if (shut) pen.path(ring(3.2, -4.2, 2, 8), INK.white, 1.2, 1);
  else pen.path([0.6, -4, 2, -5.6, 3.8, -4.4], INK.white, 1.4, 1);
  const ear = shut
    ? [-9, -7.5, -10, -14, -4.5, -15, 0, -10.5, -4, -11, -10, -14]
    : [-9.5, -7, -9 - e, -13 + Math.abs(e) * 0.4, -3 - e, -14, 0.5 - e * 1.6, -8 - e, -4.5 - e, -10.5, -9 - e, -13 + Math.abs(e) * 0.4];
  pen.patch(ear);
  pen.path(ear, INK.dog, 1.2, 1);
}

function tongueTip(pen) {
  pen.path([9, 3, 9.6, 5.6, 11.4, 5.4, 11.4, 2.4], INK.tongue, 1.3, 1);
}

function faceYou(pen, a) {
  const pant = Math.sin(a.age * 11) * 0.6;
  pen.path([-9, 5.5, -9.8, -2, -7.5, -8, 0, -9.3, 7.5, -8, 9.8, -2, 9, 5.5], INK.dog, 1.2, 1);
  // Ears: up, out, and folded over at the tips.
  for (const s of [-1, 1]) {
    const ear = [s * 4.5, -9, s * 7.5, -13.6, s * 11.6, -11.4, s * 13, -6.4, s * 9.3, -8.2, s * 7.5, -13.6];
    pen.patch(ear);
    pen.path(ear, INK.dog, 1.2, 1);
    pen.path([s * 2.8, -3.2, s * 4.2, -4.6, s * 5.8, -3.4], INK.white, 1.4, 1);
  }
  pen.path([-2.4, -0.6, 2.4, -0.6, 1.6, 1.8, 0, 2.6, -1.6, 1.8], INK.nose, 1.4, 1, true);
  // The grin, from ear to ear.
  pen.path([-9, 1.2, -6.6, 4.4, -2.6, 4.6, 0, 2.8, 2.6, 4.6, 6.6, 4.4, 9, 1.2], INK.dog, 1.2, 1);
  pen.path([-8, 3.4, -5.4, 9.6 + pant, 0, 12 + pant, 5.4, 9.6 + pant, 8, 3.4], INK.dog, 1.2, 1);
  const t = [0.4, 6.4, 0.8, 11, 2.4, 15 + pant, 5.2, 15 + pant, 6.2, 11.6, 5.2, 6.4];
  pen.patch(t, INK.tongue, 0.35);
  pen.path(t, INK.tongue, 1.4, 1, true);
  pen.line(2.9, 7.5, 3.6, 12, INK.tongue, 1, 0.8);
}

// Asleep: a dog the shape of a doughnut. x, y is the bottom of the doughnut.
export function drawAsleep(pen, x, y, age) {
  const s = 1 + Math.sin(age * 1.6) * 0.015;
  pen.at(x, y, { size: 0.95 }, () => {
    const trunk = round([-27, -9, -24, -21 * s, -10, -29 * s, 8, -29 * s, 23, -20 * s, 27, -8, 20, 0, 0, 1.5, -20, 0]);
    pen.patch(trunk);
    pen.path(trunk, INK.dog, 1.3, 1, true);
    pen.path([26, -10, 20, -15, 9, -14, 2, -7, 5, -1], INK.dog, 1.1, 0.8); // a hind leg, tucked in
    pen.path([20, 0, 6, -2.5, -4, -1.5, -10, -4], INK.dog, 1.4, 0.9); // the tail comes all the way around
    pen.at(-17, -15, { flip: -1, turn: 0.22, size: HEAD * 0.92 }, () => {
      const glass = ring(0, 0, GLASS, 26);
      pen.patch(glass);
      pen.path([-10.5, 7, -12, -2, -9, -8.5, -3, -10.5, 3, -9.5, 5.5, -5.5, 11.5, -5, 14, -3.2, 14, 0, 12, 1.8, 4, 3, -2, 1], INK.dog, 1.2, 1);
      pen.path([12, 1.8, 10, 5, 3, 6, -4, 8.5], INK.dog, 1.2, 1);
      pen.path([11.5, -5, 14.4, -4.6, 15, -2.4, 13, -1.4, 11.5, -5], INK.nose, 1.3, 1);
      pen.path([0.8, -4.6, 2.4, -3.6, 4, -4.4], INK.white, 1.4, 1);
      const ear = [-9.5, -7, -9, -13, -3, -14, 0.5, -8, -4.5, -10.5, -9, -13];
      pen.patch(ear);
      pen.path(ear, INK.dog, 1.2, 1);
      tongueTip(pen);
      pen.path(glass, INK.helmet, 1.2, 0.95);
      pen.path(ring(0, 0, GLASS - 3, 6, -2.5, -1.75), INK.helmet, 1.2, 0.8);
    });
  });
}
