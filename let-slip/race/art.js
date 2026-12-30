// The hose from the inside, and what is in the way in it. Reads the rules, changes
// nothing in them. The way down goes to the left, as the way out of the base does.
import { INK } from "../shared/colors.js";
import { LEAST, ring } from "../shared/words.js";
import { floorAt, slopeAt } from "./course.js";
import { drawCart } from "../wave/art.js";
import { drawDecor, drawOne } from "../run/scene.js";
import { drawPiano } from "../run/town.js";
import { scatter } from "../shared/scatter.js";
import { drawShip } from "../shared/ship.js";

export const SIDE = -1, HIGH = 300; // HIGH: from floor to ceiling
export const xOf = (s) => s * SIDE;

//   hole: from where to where its ceiling is broken; bulge: { s }, something too big for it
export function drawHose(pen, course, [from, to], { hole = null, bulge = null } = {}) {
  const floor = [], roof = [], left = [], wide = (s) => (bulge ? 54 * Math.exp(-(((s - bulge.s) / 75) ** 2)) : 0);
  const a = Math.max(from, -560), b = Math.min(to, course.long + 40);
  for (let s = Math.floor(a / 20) * 20; s <= b; s += 20) {
    const y = floorAt(course, s), more = wide(s);
    floor.push(xOf(s), y + more);
    (!hole || s <= hole[0] ? roof : s >= hole[1] ? left : []).push(xOf(s), y - HIGH - more);
  }
  pen.path(floor, INK.teal, 1.8, 1);
  // Where it is broken, its edges hang down.
  for (const [part, end, way] of [[roof, roof.length - 2, 1], [left, 0, -1]]) {
    pen.path(part, INK.teal, 1.5, 0.8);
    if (hole && part.length) pen.path([part[end], part[end + 1], part[end] + SIDE * way * 16, part[end + 1] + 22, part[end] + SIDE * way * 9, part[end + 1] + 38, part[end] + SIDE * way * 22, part[end + 1] + 60], INK.teal, 1.5, 0.8);
  }
  // Its rings: how fast it goes is seen by them.
  for (let s = Math.floor(a / 110) * 110; s <= b; s += 110) {
    const y = floorAt(course, s), pts = [], more = wide(s), open = hole && s > hole[0] && s < hole[1] ? 3 : 0;
    for (let i = open; i <= 8; i++) pts.push(xOf(s) + Math.sin(i / 8 * Math.PI) * 26, y - HIGH - more + i / 8 * (HIGH + more * 2));
    pen.path(pts, INK.teal, 1, 0.3);
    pen.line(xOf(s), y + more, xOf(s - 10), y + more + 8, INK.teal, 1.2, 0.6);
  }
  for (const [k0, k1] of course.keys) for (let s = k0; s < k1; s += 40) {
    if (s < from - 40 || s > to + 40) continue;
    const y = floorAt(course, s), z = floorAt(course, s + 40);
    pen.path([xOf(s), y, xOf(s), y + 26, xOf(s + 40), z + 26, xOf(s + 40), z], INK.white, 1.3, 0.9);
    if (Math.round(s / 40) % 7 % 3 !== 2) pen.path([xOf(s + 32), z, xOf(s + 32), z + 15, xOf(s + 46), z + 15, xOf(s + 46), z], INK.ice, 1.3, 0.9);
  }
  // Where it ends there is light.
  if (to > course.long) for (const k of [0, 1, 2]) {
    const y = floorAt(course, course.long), x = xOf(course.long + 44 + k * 26);
    pen.path([x, y - HIGH + k * 24, x + SIDE * 16, y - HIGH / 2, x, y - k * 6], INK.white, 2 - k * 0.5, 1 - k * 0.3);
  }
}

const THINGS = {
  // A board across the hose, on two thin legs. Above: over it. Below: the chair.
  bar(pen, t, y) {
    const x = xOf(t.s), l = x - t.half, r = x + t.half, top = -t.high, low = -t.low;
    const lean = (at) => y(at) - y(x);
    for (const at of [l + 3, r - 3]) pen.line(at, low, at, lean(at), INK.gold, 1, 0.45);
    const box = [l, top, r, top, r, low, l, low];
    pen.patch(box);
    pen.path(box, INK.gold, 2, 1, true);
    for (let at = l + 2; at < r - 8; at += 14) pen.line(at, low - 2, at + 10, top + 2, INK.white, 1.2, 0.8);
  },
  lamp(pen, t) {
    const x = xOf(t.s);
    pen.line(x, -HIGH, x, -t.high, INK.white, 1.2, 0.6);
    const shade = [x - 8, -t.high, x + 8, -t.high, x + t.half, -t.low - 10, x - t.half, -t.low - 10];
    pen.patch(shade);
    pen.path(shade, INK.violet, 1.8, 1, true);
    ring(pen, x, -t.low - 7, 7, INK.gold, 1, 1.5, 10);
  },
  curb(pen, t) {
    const x = xOf(t.s), curb = [x - 8, 0, x - 8, -9, x + 8, -9, x + 8, 0];
    pen.patch(curb);
    pen.path(curb, INK.white, 1.5, 1);
  },
};

// In the second half the town lies in the way, and hangs in it. The same sizes, and
// the same rules: gold is to be jumped over, violet hangs above the seat.
const BACK_HALF = 0.5;
const FROM_TOWN = {
  // Short: somebody's mailbox. Long: the shelf from the shoe shop, with nothing but
  // boxes. High: a narrow house, on what it had for legs.
  bar(pen, t, y) {
    const x = xOf(t.s), l = x - t.half, r = x + t.half, top = -t.high, low = -t.low, high = t.high - t.low > 40, box = high ? [l, low, l, top + 14, x, top, r, top + 14, r, low] : [l, top, r, top, r, low, l, low];
    for (const at of [l + 3, r - 3]) pen.line(at, low, at, y(at) - y(x), INK.gold, 1, 0.45);
    pen.patch(box);
    pen.path(box, INK.gold, 2, 1, true);
    if (high) {
      pen.line(l, top + 14, r, top + 14, INK.gold, 1.2, 0.8);
      for (const at of [top + 20, top + 38]) pen.path([x - 6, at, x + 6, at, x + 6, at + 11, x - 6, at + 11], INK.white, 1.3, 0.9, true);
    } else if (t.half > 40) for (let at = l + 6; at < r - 20; at += 26) {
      pen.path([at, low - 1, at, low - 12, at + 20, low - 12, at + 20, low - 1], INK.white, 1.2, 0.8);
      pen.line(at - 2, low - 12, at + 22, low - 13, INK.white, 1.2, 0.8);
    } else {
      pen.line(l + 6, top + 9, r - 6, top + 9, INK.white, 1.4, 0.9);
      pen.path([r - 5, low - 4, r - 5, top + 4, r - 11, top + 4], INK.white, 1.3, 0.9);
    }
  },
  // The street lamp, the wrong way up.
  lamp(pen, t) {
    const x = xOf(t.s), low = -t.low, box = [x - 10, low - 28, x - t.half, low - 8, x - t.half + 6, low, x + t.half - 6, low, x + t.half, low - 8, x + 10, low - 28];
    for (const at of [-3, 3]) pen.line(x + at, -HIGH, x + at, low - 28, INK.violet, 1.3, 0.8);
    pen.path([x - 11, -HIGH, x - 4, -HIGH + 9, x + 4, -HIGH + 9, x + 11, -HIGH], INK.violet, 1.3, 0.8);
    pen.patch(box);
    pen.path(box, INK.violet, 1.8, 1, true);
    ring(pen, x, low - 12, 7, INK.gold, 1, 1.5, 10);
  },
  curb: THINGS.curb,
};
// Where the floor makes a ramp there is a house under it: it is the roof.
function drawRoofs(pen, course, from, to) {
  course.floor.forEach(([s, y], i) => {
    const next = course.floor[i + 1];
    if (!next || next[0] - s > 20 || s < course.long * BACK_HALF || s < from - 160 || s > to + 160) return;
    const at = (k) => [xOf(s + k), floorAt(course, s + k)], [x] = at(-50), base = floorAt(course, s - 110) + 62;
    pen.path([...at(-104), xOf(s - 98), base, xOf(s - 4), base, ...at(-4)], INK.ice, 1.3, 0.6);
    for (const k of [-24, 24]) pen.path([x + k - 8, y + 24, x + k + 8, y + 24, x + k + 8, y + 40, x + k - 8, y + 40], INK.gold, 1.3, 0.8, true);
  });
}

// The rivals. x is the middle, the floor is at 0.
const RIVAL = {
  // Standing up, for once. In socks, and they slide.
  director(pen, r, time) {
    const stopped = r.stops > 0, sway = stopped ? 0 : Math.sin(time * (r.run ? 15 : 7)) * (r.run ? 6 : 3), lean = stopped ? 0.5 : r.run ? -0.3 : -0.12;
    pen.at(0, 0, { turn: lean * SIDE * -1 }, () => {
      for (const s of [-1, 1]) {
        pen.path([s * 3, -30, s * 9 + sway * 0.4, -16, s * 13, -4], INK.white, 1.5, 0.95);
        pen.path([s * 13 + 4, -6, s * 13 + 3, -1, s * 13 - 11, -1, s * 13 - 11, -5, s * 13 - 4, -7], INK.ice, 1.5, 1);
      }
      pen.patch([-8, -56, 8, -56, 6, -28, -6, -28]);
      pen.path([-8, -56, 8, -56, 6, -28, -6, -28], INK.white, 1.5, 0.95, true);
      pen.path([-1.5, -55, 1.5, -52, -1, -38, -4, -52, -1.5, -55], INK.gold, 1.2, 1);
      for (const s of [-1, 1]) pen.path([s * 8, -54, s * 20, -50 - sway * s, s * 28, -60 - sway * s * 2], INK.white, 1.4, 0.95);
      ring(pen, 0, -66, 9.5, INK.white, 1, 1.4, 16);
      for (const s of [-1, 1]) ring(pen, SIDE * 2 + s * 4, -67, 2.9, INK.gold, 1, 1.2, 8);
      pen.path([-9, -70, -5, -76, 1, -74, 5, -77, 9, -70], INK.white, 1.2, 0.9);
      if (stopped) for (let i = 0; i < 3; i++) { const a = time * 3 + i * 2.1; pen.line(Math.cos(a) * 15 - 2, -82 + Math.sin(a) * 4, Math.cos(a) * 15 + 2, -82 + Math.sin(a) * 4, INK.gold, 1.5, 0.9); }
    });
  },
  robot(pen, r, time) {
    const far = pen.view.scale * 11.5 < LEAST;
    if (r.stops > 0 || r.awed) drawOne(pen, { kind: "robot", far, x: 0, y: 0, dir: SIDE, wait: 0, awe: { x: 0, y: -160, phase: "rest", v: [0, 1], end: { x: 0, y: 0 } } }, time);
    else pen.at(0, 0, { turn: SIDE * (r.run ? 0.28 : 0.1) }, () => drawOne(pen, { kind: "robot", far, x: 0, y: 0, dir: SIDE, wait: 0 }, time));
  },
  coffee(pen, r, time, calm) {
    drawCart(pen, { y: -17, way: SIDE, load: [], tips: null, rolled: r.s }, { x: 0, time, calm });
    drawOne(pen, { kind: "pot", x: 0, y: -28, dir: SIDE, quiet: 0, clock: r.stops > 0 ? 2.1 : 0 }, time);
  },
};
export const INKS = { director: INK.white, robot: INK.robot, coffee: INK.pot };
export function drawRivals(pen, { course, rivals }, k, time, calm, [from, to]) {
  for (const r of rivals) {
    const s = r.ps + (r.s - r.ps) * k;
    if (r.gone || r.inside || s < from || s > to) continue;
    if (r.run) for (let i = 0; i < 3; i++) { const p = (time * 5 + i * 0.33) % 1, x = xOf(s) - SIDE * (30 + p * 34), y = floorAt(course, s) - 14 - i * 15; pen.line(x, y, x - SIDE * 26, y, INKS[r.who], 1.2, (1 - p) * 0.75); }
    pen.at(xOf(s), floorAt(course, s) - (r.high || 0), { turn: Math.atan(slopeAt(course, s)) * SIDE + (calm ? 0 : r.tilt) }, () => RIVAL[r.who](pen, r, time, calm));
  }
}

// Outside, past the end of it: a piece of rock to come to rest on.
export function drawOutside(pen, course, [, to]) {
  if (to < course.long) return;
  const a = course.long + 40, b = Math.min(to, course.long + 1700), rock = [];
  for (let s = a; s <= b; s += 20) rock.push(xOf(s), floorAt(course, s));
  pen.path(rock, INK.rock, 1.8, 1);
  for (let s = a + 10; s < b; s += 20) { const y = floorAt(course, s); pen.line(xOf(s), y, xOf(s) - 5, y + 6, INK.rock, 1.1, 0.7); }
}

// The dog bed on the ground, or a little above it.
export function drawBed(pen, x, y, time, { turn = 0, lift = 0, burn = 0, front = false } = {}) {
  pen.at(x, y - lift, { turn }, () => {
    if (!front) pen.patch([0, -18, -52, -18, -56, -32, -48, -39, -30, -34, 0, -32, 30, -34, 48, -39, 56, -32, 52, -18]); // nobody shows through
    drawShip(pen, { ship: { x: 0, y: 0 } }, time, { burn, front });
  });
}

// Pieces of the ground, on the way down.
export function drawLumps(pen, lumps) {
  for (const { s, y, size, seed, tilt = 0, down, inside } of lumps) {
    if (down || inside) continue;
    const rock = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, r = size * (0.7 + scatter(seed * 6 + i) * 0.5); rock.push(Math.cos(a) * r * 1.3, Math.sin(a) * r); }
    pen.at(xOf(s), y, { turn: tilt }, () => { pen.patch(rock); pen.path(rock, INK.rock, 1.4, 0.9, true); });
  }
}

// What comes past him on the way down, a little further off. The piano is as many keys
// as fitted through the door.
const KEYS = { piano: [-3, 2, 0] };
export function drawTown(pen, town, time) {
  for (const { what, kind, s, y, turn, light } of town) if (light) pen.at(xOf(s), y, { turn: turn * -SIDE, size: 0.85 }, () => pen.faint(light * 0.7, () => {
    if (what === "piano") pen.at(0, -16, {}, () => drawPiano(pen, { piano: KEYS.piano }, new Set([Math.floor(time * 6) % 12])));
    else pen.at(0, what === "lamp" ? 60 : what === "house" ? 48 : 20, {}, () => drawDecor(pen, what, 0, 0, INK.ice, time, kind));
  }));
}

export function drawWay(pen, course, [from, to]) {
  drawRoofs(pen, course, from, to);
  for (const t of course.things) if (t.s > from - 120 && t.s < to + 120) {
    const y = floorAt(course, t.s);
    pen.at(0, y, {}, () => (t.s > course.long * BACK_HALF ? FROM_TOWN : THINGS)[t.kind](pen, t, (x) => floorAt(course, x * SIDE)));
  }
}
