// Who guards the lawn. Reads the rules, changes nothing in them. x, y: in the
// field's units. Red is for what can hurt; water is water, and always whole.
import { INK } from "../shared/colors.js";
import { write } from "../shared/font.js";
import { ring } from "../shared/words.js";
import { FIELD } from "./field.js";
import { headOf, jetAt, leaving, mowerAt, reachOf, stalled } from "./world.js";

const dotted = (pen, x1, y1, x2, y2, ink, light, { dash = 5, gap = 7, run = 0, width = 1 } = {}) => {
  const d = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / d, uy = (y2 - y1) / d, step = dash + gap;
  for (let s = ((run % step) + step) % step - step; s < d; s += step) {
    const a = Math.max(0, s), b = Math.min(d, s + dash);
    if (b > a) pen.line(x1 + ux * a, y1 + uy * a, x1 + ux * b, y1 + uy * b, ink, width, light);
  }
};

export function drawSprinkler(pen, j, { y, beat, time }) {
  const n = jetAt(j, beat), dy = n.at2 - n.at, dx = n.x2 - n.x, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
  if (j.kind === "sweep") {
    // How far it reaches: the ground is wet there.
    const p = [];
    for (let i = 0; i <= 36; i++) { const a = Math.PI / 2 - j.swing + (i / 36) * 2 * j.swing, far = reachOf(j, a); p.push([j.x + Math.cos(a) * far, y - Math.sin(a) * far]); }
    for (let i = 0; i < 36; i += 2) pen.line(...p[i], ...p[i + 1], INK.water, 1, 0.5);
    // Without water one still sees where it points.
    if (!n.on) dotted(pen, n.x, y, n.x2, y + dy, INK.water, 0.45 + n.soon * 0.4, { dash: 3, gap: 9 });
  } else {
    // Where it will be, also while it isn't.
    dotted(pen, n.x, y, n.x2, y, INK.water, 0.35 + n.soon * 0.4, { dash: 3, gap: 9 });
  }
  if (n.on) {
    // Two edges that spread a little, and the water running out between them.
    for (const s of [-1, 1]) pen.line(n.x - uy * s * 2, y + ux * s * 2, n.x2 - uy * s * 6, y + dy + ux * s * 6, INK.water, 1.3, 0.8);
    dotted(pen, n.x, y, n.x2, y + dy, INK.white, 1, { dash: 9, gap: 6, run: time * 330, width: 2.2 });
    for (let i = 0; i < 5; i++) {
      const a = Math.atan2(uy, ux) + (i - 2) * 0.55, r = 5 + ((time * 40 + i * 5) % 9);
      pen.line(n.x2 + Math.cos(a) * r, y + dy + Math.sin(a) * r, n.x2 + Math.cos(a) * (r + 4), y + dy + Math.sin(a) * (r + 4), INK.ice, 1.3, 0.8);
    }
  } else if (n.soon) {
    // It gurgles first: drops get as far as they can.
    dotted(pen, n.x, y, n.x + dx * n.soon * 0.4, y + dy * n.soon * 0.4, INK.ice, 1, { dash: 3, gap: 8, run: time * 120, width: 1.8 });
    ring(pen, n.x + ux * 6, y + uy * 6, 11 + (1 - n.soon) * 14, INK.white, 0.8, 1.2, 14);
  }
  // The sprinkler: a spike, a round head, and an arm that ticks.
  pen.at(j.x, y, {}, () => {
    const post = [-5, 0, -3, 12, 3, 12, 5, 0];
    pen.patch(post);
    pen.path(post, INK.ice, 1.2, 0.9);
    const head = [];
    for (let i = 0; i < 10; i++) head.push(Math.cos(i * 0.628) * 8, Math.sin(i * 0.628) * 8);
    pen.patch(head);
    pen.path(head, INK.ice, 1.5, 1, true);
    pen.line(0, 0, ux * 13, uy * 13, INK.white, 2.4, 1);
    const tick = Math.sin(time * 22) * 0.25, c = Math.cos(tick + 2.4), s = Math.sin(tick + 2.4);
    pen.line(0, 0, (ux * c - uy * s) * 12, (ux * s + uy * c) * 12, INK.ice, 1.6, 1);
  });
}

const HIDE = INK.purple;
// Two outlines and a zigzag along a line of points: scales, more or less.
function body(pen, p, thick, ink, light) {
  const one = [], two = [], zig = [];
  p.forEach(([x, y], i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = thick * Math.min(1, 0.25 + i / 4), nx = -(b[1] - a[1]) / d * t, ny = (b[0] - a[0]) / d * t;
    one.push(x + nx, y + ny);
    two.push(x - nx, y - ny);
    zig.push(x + nx * (i % 2 ? 0.7 : -0.7), y + ny * (i % 2 ? 0.7 : -0.7));
  });
  for (let i = 0; i + 1 < p.length; i++) pen.patch([one[i * 2], one[i * 2 + 1], one[i * 2 + 2], one[i * 2 + 3], two[i * 2 + 2], two[i * 2 + 3], two[i * 2], two[i * 2 + 1]]);
  pen.path(zig, INK.gold, 1, light * 0.75);
  pen.path(one, ink, 1.4, light);
  pen.path(two, ink, 1.4, light);
}

// turn: which way it looks. A forked tongue; no hose has one.
function head(pen, x, y, turn, { time, shades = false, open = false, light = 1, ink = HIDE }) {
  pen.at(x, y, { turn }, () => {
    const flick = shades ? 0 : Math.max(0, Math.sin(time * 5 + x)) * 9;
    if (flick > 1) { pen.line(12, 0, 12 + flick, 0, INK.laser, 1.3, light); for (const s of [-1, 1]) pen.line(12 + flick, 0, 16 + flick, s * 3, INK.laser, 1.2, light); }
    const skull = [-5, -5, 3, -8, 11, -5, 14, 0, 11, 5, 3, 8, -5, 5];
    pen.patch(skull);
    pen.path(skull, ink, 1.6, light, true);
    if (open) for (const s of [-1, 1]) pen.path([9, s * 5, 17, s * 6, 14, s * 2], INK.white, 1.5, light);
    if (shades) {
      for (const s of [-1, 1]) pen.path([2, s * 1.5, 7, s * 1.5, 7, s * 6, 2, s * 6], INK.white, 1.3, light, true);
      pen.line(4, -1.5, 4, 1.5, INK.white, 1.3, light);
    } else for (const s of [-1, 1]) pen.line(4, s * 3.6, 6, s * 3, INK.white, 2.2, light);
  });
}

export function drawSnake(pen, s, { y, time, sees }) {
  const gone = s.state === "leave", light = gone ? Math.max(0, 1 - s.wait) * 0.7 : 1, x = leaving(s);
  if (s.kind === "lie") {
    const p = [], n = Math.round(s.half / 5);
    for (let i = 0; i <= n; i++) p.push([x - s.half + (i / n) * 2 * s.half, y + Math.sin(i * 0.62 + time * (gone ? 16 : 1.6)) * 6]);
    body(pen, p, 5.5, HIDE, light);
    const [hx, hy] = p.at(-1);
    head(pen, hx, hy, 0, { time, shades: !gone, light });
    return;
  }
  const up = s.state === "rear" ? 1 : 0, out = s.state === "strike", h = headOf(s), hy = y + h.at - s.at;
  // Where it is going to strike, for as long as it takes.
  if (up && s.aim) {
    const ay = y + s.aim.at - s.at;
    dotted(pen, x, y, s.aim.x, ay, INK.laser, 0.9, { dash: 6, gap: 6, run: time * 60, width: 1.4 });
    ring(pen, x, y, 22 + s.wait * 20, INK.white, 0.9, 1.3, 18);
    write(pen, "!", x + (s.x < FIELD.w / 2 ? 30 : -30), y - 16, 15, INK.white, { width: 2 });
  }
  // Coiled, and never quite still.
  const p = [];
  for (let i = 0; i <= 30; i++) { const a = i * 0.42 + Math.sin(time * 2.2) * 0.15, r = 25 - i * 0.6; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.86]); }
  body(pen, p, 3, HIDE, light);
  if (s.head > 0.02) {
    const neck = [], dx = h.x - s.x, dy = hy - y, d = Math.hypot(dx, dy) || 1;
    for (let i = 0; i <= 14; i++) { const k = i / 14, w = Math.sin(k * 9) * 6 * (1 - s.head) * (1 - k); neck.push([x + dx * k - dy / d * w, y + dy * k + dx / d * w]); }
    body(pen, neck, 4.5, out ? INK.laser : HIDE, light);
    head(pen, h.x, hy, Math.atan2(dy, dx), { time, open: out, ink: out ? INK.laser : HIDE });
    return;
  }
  const to = s.aim ? Math.atan2(s.aim.at - s.at, s.aim.x - s.x) : sees ?? -Math.PI / 2, lift = 9 + up * 17 + Math.sin(time * 3 + s.x) * 1.5, hx = x + Math.cos(to) * lift, hy2 = y - 2 + Math.sin(to) * lift;
  body(pen, [[x, y], [x + Math.cos(to + 0.7) * lift * 0.5, y + Math.sin(to + 0.7) * lift * 0.5], [hx, hy2]], 5, HIDE, light);
  pen.at(hx, hy2, { size: 1.15 }, () => head(pen, 0, 0, to, { time: time + s.x, open: !!up, light }));
}

// A hose: neat rings, a brass nozzle, and a tap it belongs to. It lies still.
export function drawHose(pen, x, y) {
  const side = x < FIELD.w / 2 ? 0 : FIELD.w, s = Math.sign(side - x);
  for (const r of [18, 13.5, 9]) ring(pen, x, y, r, INK.teal, 0.75, 1.5, 22);
  pen.path([x + s * 18, y, x + s * 24, y - 12, side - s * 8, y - 12], INK.teal, 1.5, 0.75);
  pen.path([side, y - 18, side - s * 8, y - 18, side - s * 8, y - 7], INK.gold, 1.4, 0.8);
  pen.line(side - s * 4, y - 23, side - s * 12, y - 23, INK.gold, 1.4, 0.8);
  pen.path([x - 4, y + 18, x + 5, y + 26, x + 12, y + 23, x + 8, y + 16], INK.gold, 1.4, 0.9, true);
}

// The hose a sprinkler hangs on, from its foot to the tap in the fence. by: what
// stands on it, if anything: there it is flat, and behind that it swells.
export function drawFeed(pen, j, { yOf, beat, time, by }) {
  const p = j.hose.map(([x, at]) => [x, yOf(at)]), dry = j.dry > beat, [tx, ty] = p.at(-1), s = tx > FIELD.w / 2 ? -1 : 1;
  for (const k of [-2.2, 2.2]) pen.path(p.flatMap(([x, y], i) => (i === 1 ? [x + k * s, y + k] : i ? [x, y + k] : [x + k * s, y])), INK.teal, 1.3, 0.85);
  // Drops run through it to the sprinkler, or don't.
  const [cx, cy] = p[1], run = Math.abs(tx - cx);
  if (!dry) for (let d = 14; d < run; d += 34) { const at = tx + s * ((d + time * 46) % run); pen.line(at, cy, at + s * 5, cy, INK.ice, 1.4, 0.9); }
  else if (by) {
    const swell = 9 + Math.sin(time * 9) * 1.5, bx = Math.min(FIELD.w - 24, Math.max(24, by.x - s * 34));
    pen.patch([bx - 13, cy, bx, cy - swell, bx + 13, cy, bx, cy + swell]);
    ring(pen, bx, cy, swell, INK.teal, 1, 1.6, 14);
  }
  pen.path([tx, ty - 9, tx + s * 10, ty - 9, tx + s * 10, ty + 4], INK.gold, 1.4, 0.9);
  pen.line(tx + s * 5, ty - 15, tx + s * 15, ty - 15, INK.gold, 1.4, 0.9);
}

// The stripes a mower goes along, and which way it goes next.
export function drawRoute(pen, m, { yOf, beat }) {
  const n = m.route.length, r = 19;
  const xs = m.route.map((p) => p[0]), ats = m.route.map((p) => p[1]);
  const [l, t, w, b] = [Math.min(...xs) - r, yOf(Math.min(...ats)) - r, Math.max(...xs) + r, yOf(Math.max(...ats)) + r];
  const lines = [[l, t, w, t], [w, t, w, b], [w, b, l, b], [l, b, l, t]];
  // Between two stripes that lie apart there is an island.
  if (n > 2 && w - l > 4 * r) lines.push([l + 2 * r, t + 2 * r, w - 2 * r, t + 2 * r], [w - 2 * r, t + 2 * r, w - 2 * r, b - 2 * r], [w - 2 * r, b - 2 * r, l + 2 * r, b - 2 * r], [l + 2 * r, b - 2 * r, l + 2 * r, t + 2 * r]);
  for (const q of lines) dotted(pen, ...q, INK.pot, 0.55, { dash: 9, gap: 6 });
  for (let i = 1; i < 7; i++) {
    const at = mowerAt(m, beat + i * 0.45 + 0.35);
    pen.at(at.x, yOf(at.at), { turn: at.turn }, () => pen.path([-4, -7, 4, 0, -4, 7], INK.pot, 1.6, 1 - i * 0.12));
  }
}

// A ride-on mower from above. Nobody rides on it, or a snake does. One that is
// too wet stands still and coughs.
export function drawMower(pen, m, { yOf, beat, time, turn }) {
  const n = mowerAt(m, beat), wet = stalled(m, beat);
  if (wet) {
    const y = yOf(n.at);
    for (let i = 0; i < 3; i++) { const p = (time * 0.6 + i / 3) % 1; ring(pen, n.x + Math.sin(i * 2.4 + p * 3) * 8, y - 16 - p * 30, 4 + p * 7, INK.ice, (1 - p) * 0.9, 1.3, 9); }
    for (let i = 0; i < 4; i++) { const p = (time * 1.1 + i * 0.27) % 1, x = n.x - 21 + i * 14; pen.line(x, y + 14 + p * 14, x, y + 19 + p * 14, INK.water, 1.6, 1 - p); }
  }
  pen.at(n.x, yOf(n.at), { turn }, () => {
    for (const [x, y] of [[-13, -13], [-13, 13], [9, -12], [9, 12]]) pen.path([x - 5, y - 3, x + 5, y - 3, x + 5, y + 3, x - 5, y + 3], INK.ice, 1.3, 1, true);
    const deck = [4, -15, 14, -15, 21, -8, 21, 8, 14, 15, 4, 15];
    pen.patch(deck);
    pen.path(deck, INK.laser, 1.8, 1, true);
    for (const k of [0, 1.57]) { const a = (wet ? 0.6 : time * 9) + k, c = Math.cos(a) * 9, s = Math.sin(a) * 9; pen.line(12 - c, -s, 12 + c, s, INK.laser, 1.6, 1); }
    const hull = [-20, -9, 3, -9, 6, 0, 3, 9, -20, 9];
    pen.patch(hull);
    pen.path(hull, INK.pot, 1.5, 1, true);
    pen.path([-17, -6, -9, -6, -9, 6, -17, 6], INK.gold, 1.3, 1, true); // the seat, free
    const w = Math.sin(time * 1.7) * 0.7;
    ring(pen, -2, 0, 4, INK.white, 1, 1.2, 9);
    pen.line(-2 - Math.cos(w) * 4, -Math.sin(w) * 4, -2 + Math.cos(w) * 4, Math.sin(w) * 4, INK.white, 1.1, 1);
    if (m.out) {
      // Coiled up in the seat, both eyes on the road.
      const p = [];
      for (let i = 0; i <= 16; i++) { const q = i * 0.5, r = 10 - i * 0.35; p.push([-13 + Math.cos(q) * r, Math.sin(q) * r]); }
      body(pen, p, 2.6, HIDE, 1);
      head(pen, -1, 0, 0, { time });
    }
  });
}

// WOOF goes out in all directions, but mostly forward.
export function drawBark(pen, { x, y, far, most }) {
  const light = Math.min(1, (1 - far / most) * 1.6);
  for (const [k, l] of [[0, 1], [9, 0.7], [18, 0.4]]) {
    const r = far - k;
    if (r < 12) continue;
    const arc = (from, to, ink) => { const p = []; for (let i = 0; i <= 16; i++) { const a = from + (to - from) * i / 16; p.push(x + Math.cos(a) * r, y + Math.sin(a) * r); } pen.path(p, INK.dog, 2, light * l * ink); };
    arc(0.45, Math.PI - 0.45, 1);
    arc(Math.PI - 0.45, Math.PI * 2 + 0.45, 0.25);
  }
}
