// Draws the base and its residents. Reads the world, changes nothing in it.
import { INK } from "../shared/colors.js";
import { TILE } from "./map.js";
import { ANGRY, POT, KINDS, inPicture } from "./things.js";
import { drawBigDot, drawCloth, drawDirector, drawGrown, drawPiano, keyAt, TOWN } from "./town.js";
import { textWidth, write } from "../shared/font.js";
import { clearOfButtons } from "../shared/words.js";
import { rowsOf } from "../rounds/text.js";
import { scatter } from "../shared/scatter.js";

const lerp = (a, b, k) => a + (b - a) * k;

// Everything about the base that never moves, worked out once.
export function buildScene(base, map, round) {
  const zoneAt = (c, r) => base.zones.find((z) => c >= z.from[0] && c <= z.to[0] && r >= z.from[1] && r <= z.to[1])?.color || "rock";
  const open = (c, r) => r < 0 || !map.solid(c, r);
  const walls = [], hatch = [], ribs = [], water = [], stars = [], ledges = [];

  // Edges between wall and air, joined into long lines of one color.
  const run = (n, m, edge) => {
    for (let i = 0; i <= n; i++) {
      let from = -1, color = null, side = 0;
      for (let j = 0; j <= m; j++) {
        const e = j < m ? edge(i, j) : null;
        if (e && e.color === color && e.side === side) continue;
        if (color) walls.push(n === map.h
          ? { x1: from * TILE, y1: i * TILE, x2: j * TILE, y2: i * TILE, ink: INK[color], nx: 0, ny: side }
          : { x1: i * TILE, y1: from * TILE, x2: i * TILE, y2: j * TILE, ink: INK[color], nx: side, ny: 0 });
        from = j;
        color = e?.color || null;
        side = e?.side || 0;
      }
    }
  };
  run(map.h, map.w, (r, c) => {
    const up = open(c, r - 1), down = r >= map.h ? false : open(c, r);
    return up === down ? null : up ? { color: zoneAt(c, r - 1), side: 1 } : { color: zoneAt(c, r), side: -1 };
  });
  run(map.w, map.h, (c, r) => {
    const left = c > 0 && open(c - 1, r), right = c < map.w && open(c, r);
    return left === right || c === 0 || c === map.w ? null : left ? { color: zoneAt(c - 1, r), side: 1 } : { color: zoneAt(c, r), side: -1 };
  });

  for (const w of walls) {
    // Short strokes into the rock, so that one sees which side is solid.
    const len = Math.abs(w.x2 - w.x1) + Math.abs(w.y2 - w.y1);
    for (let d = 10; d < len; d += 20) {
      const x = w.x1 + (w.x2 > w.x1 ? d : 0), y = w.y1 + (w.y2 > w.y1 ? d : 0);
      hatch.push({ x1: x, y1: y, x2: x + (w.nx || -0.7) * 7, y2: y + (w.ny || 0.7) * 7, ink: w.ink });
    }
  }

  const indoors = (c, r) => open(c, r) && map.at(c, r) !== "." && !(c < 18 && r < 5);
  for (let c = 0; c < map.w; c++) for (let r = 0; r < map.h; r++) {
    const ch = map.at(c, r);
    if (ch === "=") {
      ledges.push({ x: c * TILE, y: r * TILE, ink: INK[zoneAt(c, r)], first: !map.ledge(c - 1, r), last: !map.ledge(c + 1, r) });
    }
    if (ch === "~") water.push({ x: c * TILE, y: r * TILE });
    // Ribs along the halls, from ceiling to floor.
    if (indoors(c, r) && !indoors(c, r - 1) && c % 6 === 3 && c > 7) {
      let end = r;
      while (indoors(c, end + 1)) end++;
      if (end - r >= 2 && end - r < 10 && !base.cloth) ribs.push({ x: (c + 0.5) * TILE, y1: r * TILE, y2: (end + 1) * TILE, ink: INK[zoneAt(c, r)] });
    }
  }
  for (let i = 0; i < 420; i++) stars.push({ x: scatter(i) * 5200 - 900, y: scatter(i + 999) * 2200 - 1500, far: 0.25 + scatter(i + 77) * 0.35, big: scatter(i + 5) });
  const signs = base.signs.map(([c, r, what, size, color]) => {
    const x = (c + 0.5) * TILE, y = (r + 0.5) * TILE;
    const rows = rowsOf(round, what).map((text, i) => ({ text, size: i ? Math.min(size, 13) : size, y: y + (i ? size / 2 + 23 + (i - 1) * 27 : 0) }));
    return { x, y, rows, ink: INK[color || zoneAt(Math.round(c), Math.round(r))] };
  }).filter((s) => s.rows.length);
  return { base, map, walls, hatch, ribs, water, stars, ledges, signs, zoneAt, chairs: map.things.filter((t) => t.kind === "chair") };
}

// Stars, only where there is sky. view: the camera, in the base's own places.
export function drawSky(pen, scene, view, time, { calm, gone } = {}) {
  for (const s of scene.stars) {
    const x = s.x + view.x * (1 - s.far), y = s.y + view.y * (1 - s.far);
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
    if (!gone && r >= 0 && c >= 0 && c < scene.map.w && scene.map.at(c, r) !== ".") continue;
    const twinkle = calm ? 0.7 : 0.55 + 0.45 * Math.sin(time * (0.5 + s.big) + s.x);
    pen.line(x, y, x, y, INK.ice, 0.4 + s.big * 0.9, twinkle * 0.8);
  }
}

// What is behind the dog. gone: the base has blown up, so there are only stars.
export function drawBack(pen, scene, world, time, { calm, touch, gone } = {}) {
  drawSky(pen, scene, pen.view, time, { calm, gone });
  if (gone) return;
  for (const r of scene.ribs) {
    for (const s of [-1, 1]) pen.path([r.x + s * 16, r.y1, r.x + s * 6, r.y1 + 14, r.x + s * 6, r.y2 - 14, r.x + s * 16, r.y2], r.ink, 1, 0.16);
  }
  for (const [what, c, r, more] of scene.base.decor || []) DECOR[what](pen, (c + 0.5) * TILE, (r + 0.5) * TILE, INK[scene.zoneAt(Math.floor(c), Math.floor(r))], time, more);
  if (!scene.base.dot) drawReactor(pen, world, time, calm);
  for (const { x, y, rows, ink } of scene.signs) {
    const last = rows.at(-1).y, wide = Math.max(...rows.map((s) => textWidth(s.text, s.size))) / 2;
    const light = clearOfButtons(pen, touch, x, (y + last) / 2, wide, (last - y) / 2 + rows[0].size / 2);
    if (light > 0) for (const s of rows) write(pen, s.text, x, s.y, s.size, ink, { width: 1.2, light });
  }
  for (const w of scene.water) {
    for (const [k, l] of [[0, 0.9], [11, 0.45], [23, 0.25]]) {
      const pts = [];
      for (let i = 0; i <= 4; i++) pts.push(w.x + i * 10, w.y + 7 + k + Math.sin((w.x + i * 10) * 0.05 + time * 1.7 + k) * 3);
      pen.path(pts, INK.water, 1.2, l);
    }
    const b = (time * 0.35 + scatter(w.x)) % 1;
    circle(pen, w.x + scatter(w.x + 3) * 40, w.y + 32 - b * 30, 1.5 + scatter(w.x + 9) * 3, INK.water, 0.7, 8);
  }
}

export function drawWalls(pen, scene, time, calm) {
  if (scene.base.cloth) drawCloth(pen, scene, time, calm);
  else for (const h of scene.hatch) pen.line(h.x1, h.y1, h.x2, h.y2, h.ink, 1, 0.28);
  if (!scene.base.cloth) for (const w of scene.walls) pen.line(w.x1, w.y1, w.x2, w.y2, w.ink, 1.5, 0.95);
  for (const l of scene.ledges) {
    pen.line(l.x, l.y, l.x + TILE, l.y, l.ink, 1.6, 1);
    pen.path([l.x + (l.first ? 6 : 0), l.y + 5, l.x + TILE - (l.last ? 6 : 0), l.y + 5], l.ink, 1, 0.45);
    if (l.first) pen.line(l.x, l.y, l.x + 6, l.y + 5, l.ink, 1, 0.45);
    if (l.last) pen.line(l.x + TILE, l.y, l.x + TILE - 6, l.y + 5, l.ink, 1, 0.45);
  }
}

// Floors that are more than floors, if there are any.
export function drawFloors(pen, scene, world, time) {
  const { base } = scene;
  drawIce(pen, scene, world, time);
  if (base.piano) drawPiano(pen, base, new Set([world.dog, ...world.things].filter((t) => t === world.dog ? t.grounded : ["chair", "robot", "vacuum", "pot"].includes(t.kind) && !t.broken).map((t) => keyAt(base, t.x, t.ride ? t.ride.y : t.y)).filter((k) => k !== null)));
  for (const t of world.things) if (t.kind === "chair") drawCurbs(pen, t);
  if (world.grass) drawGrown(pen, world, time, -(base.side || 1));
}

// Where a chair stops.
function drawCurbs(pen, { from, to, y }) {
  for (const [x, s] of [[from - 21, 1], [to + 21, -1]]) {
    const curb = [x - s * 7, y, x - s * 7, y - 7, x, y - 7, x + s * 3, y];
    pen.patch(curb);
    pen.path(curb, INK.white, 1.4, 0.9);
    pen.line(x - s * 7, y - 7, x - s * 3, y, INK.white, 1, 0.5);
  }
}

// Iced floors: a thick smooth top, light that slides along it as the picture
// moves, and icicles where it hangs over. Where it has melted, a puddle.
function drawIce(pen, scene, world, time) {
  if (!world.iced) return;
  const half = pen.width / pen.view.scale / 2 + TILE;
  for (const tile of world.iced) {
    const [c, r] = tile.split(",").map(Number), x = c * TILE, y = r * TILE;
    if (Math.abs(x + TILE / 2 - pen.view.x) > half) continue;
    if (!world.ice.has(tile)) {
      const w = 13 + Math.sin(time * 1.6 + c) * 1.5;
      pen.path([x + 20 - w, y - 1, x + 13, y - 3, x + 27, y - 3, x + 20 + w, y - 1], INK.water, 1.1, 0.8);
      continue;
    }
    const first = !world.iced.has(`${c - 1},${r}`), last = !world.iced.has(`${c + 1},${r}`);
    pen.line(x, y, x + TILE, y, INK.ice, 2.6, 1);
    pen.path([x + (first ? 5 : 0), y + 9, x + TILE - (last ? 5 : 0), y + 9], INK.ice, 1, 0.55);
    if (first) pen.line(x, y, x + 5, y + 9, INK.ice, 1, 0.55);
    if (last) pen.line(x + TILE, y, x + TILE - 5, y + 9, INK.ice, 1, 0.55);
    for (const k of [0, 1]) {
      const g = ((c * 23 + k * 17 - pen.view.x * 0.35) % TILE + TILE) % TILE;
      if (g < TILE - 8) pen.line(x + g + 6, y + 1.5, x + g, y + 7.5, INK.white, 1.1, 0.75);
    }
    for (const k of [7, 19, 31]) pen.path([x + k - 2.5, y + 9, x + k, y + 13 + scatter(c * 7 + k) * 8, x + k + 2.5, y + 9], INK.ice, 1, 0.5);
  }
}

// On the walls, dim, so that nobody takes them for something that matters.
const DECOR = {
  ...TOWN,
  // Somebody good-looking.
  likeness(pen, x, y) {
    pen.path([x - 30, y - 34, x + 30, y - 34, x + 30, y + 34, x - 30, y + 34], INK.gold, 1.3, 0.6, true);
    pen.path([x - 25, y - 29, x + 25, y - 29, x + 25, y + 29, x - 25, y + 29], INK.gold, 1, 0.35, true);
    circle(pen, x, y - 2, 20, INK.helmet, 0.6, 22, 1.2);
    pen.path([x - 11, y - 6, x - 14, y - 16, x - 6, y - 12, x + 6, y - 12, x + 14, y - 16, x + 11, y - 6, x + 9, y + 5, x + 4, y + 10, x - 4, y + 10, x - 9, y + 5, x - 11, y - 6], INK.dog, 1.2, 0.7);
    for (const s of [-1, 1]) circle(pen, x + s * 5, y - 4, 1.4, INK.white, 0.8, 6);
    pen.path([x - 3, y + 3, x + 3, y + 3, x, y + 6], INK.nose, 1.2, 0.8, true);
    pen.path([x - 16, y + 29, x - 12, y + 19, x + 12, y + 19, x + 16, y + 29], INK.dog, 1.1, 0.5);
  },
  // Grass, where none was sown. It waves.
  tuft(pen, x, y, ink, time) {
    for (let i = 0; i < 6; i++) {
      const at = x - 12 + i * 5, sway = Math.sin(time * 1.25 + i * 0.5 + x) * 3;
      pen.line(at, y, at + sway, y - 9 - scatter(i + x) * 7, INK.rock, 1.2, 0.9);
    }
  },
  window(pen, x, y, ink) {
    pen.path([x - 34, y - 30, x + 34, y - 30, x + 42, y - 22, x + 42, y + 22, x + 34, y + 30, x - 34, y + 30, x - 42, y + 22, x - 42, y - 22], ink, 1.2, 0.5, true);
    pen.line(x, y - 30, x, y + 30, ink, 1, 0.25);
    for (let i = 0; i < 7; i++) {
      const sx = x - 36 + scatter(x + i) * 72, sy = y - 25 + scatter(x + i + 40) * 50;
      pen.line(sx, sy, sx, sy, INK.ice, 0.5 + scatter(i + x) * 0.8, 0.6);
    }
    if (scatter(x) > 0.55) { circle(pen, x + 17, y + 4, 11, INK.pot, 0.5, 14, 1); pen.path([x, y + 9, x + 17, y + 5, x + 34, y - 1], INK.pot, 1, 0.45); }
  },
  cups(pen, x, y, ink) {
    pen.line(x - 40, y + 10, x + 40, y + 10, ink, 1.2, 0.5);
    for (const k of [-27, -9, 9, 27]) {
      pen.path([x + k - 6, y - 4, x + k - 5, y + 9, x + k + 5, y + 9, x + k + 6, y - 4, x + k - 6, y - 4], ink, 1, 0.45);
      pen.path([x + k + 6, y - 2, x + k + 10, y + 1, x + k + 5, y + 5], ink, 1, 0.45);
    }
  },
  towel(pen, x, y) {
    pen.line(x - 28, y - 16, x + 28, y - 16, INK.water, 1.3, 0.6);
    pen.path([x - 21, y - 16, x - 21, y + 24, x + 21, y + 24, x + 21, y - 16], INK.water, 1, 0.45);
    write(pen, "DOG", x, y + 3, 12, INK.water, { light: 0.75 });
  },
  // The same face every month, and more in the bag each time.
  portrait(pen, x, y, ink, time, full) {
    pen.path([x - 27, y - 18, x + 27, y - 18, x + 27, y + 18, x - 27, y + 18], INK.gold, 1.2, 0.5, true);
    pen.path([x - 19, y + 11, x - 19, y + 4, x - 15, y, x + 15, y, x + 19, y + 4, x + 19, y + 11], INK.vacuum, 1, 0.5, true);
    pen.line(x + 13, y + 4, x + 15, y + 4, INK.vacuum, 1.5, 0.5);
    const high = 3 + full * 4;
    pen.path([x - 16, y, x - 18, y - high * 0.6, x - 12, y - high, x - 3, y - high, x + 2, y - high * 0.6, x + 1, y], INK.vacuum, 1, 0.5);
  },
  // On whatever is under them: y is where they stand.
  candles(pen, x, y, ink, time) {
    pen.line(x - 62, y, x + 62, y, ink, 1, 0.4);
    for (let i = 0; i < 9; i++) {
      const cx = x - 56 + i * 14 + scatter(i + x) * 6, high = 5 + scatter(i * 3 + x) * 9, sway = Math.sin(time * 2.1 + i * 1.7) * 0.8;
      pen.path([cx - 2, y, cx - 2, y - high, cx + 2, y - high, cx + 2, y], ink, 1, 0.45);
      pen.path([cx, y - high - 1.5, cx - 1.6 + sway * 0.5, y - high - 4, cx + sway, y - high - 8, cx + 1.6 + sway * 0.5, y - high - 4, cx, y - high - 1.5], INK.gold, 1, 0.6);
    }
  },
  screen(pen, x, y, ink, time) {
    pen.path([x - 26, y - 17, x + 26, y - 17, x + 26, y + 17, x - 26, y + 17], ink, 1.1, 0.5, true);
    const pts = [];
    for (let i = 0; i <= 12; i++) pts.push(x - 21 + i * 3.5, y + Math.sin(i * 0.9 + time * 1.5 + x) * 6 * Math.sin(i / 12 * Math.PI));
    pen.path(pts, INK.white, 1, 0.45);
  },
  pipes(pen, x, y, ink) {
    for (const k of [0, 9, 18]) pen.path([x - 150, y + k, x - 40 + k, y + k, x - 26 + k, y + 14 + k, x + 150, y + 14 + k], ink, 1, 0.24);
    circle(pen, x + 60, y + 23, 8, ink, 0.4, 10, 1);
    pen.line(x + 52, y + 23, x + 68, y + 23, ink, 1, 0.4);
  },
  // The new chair, as they picture it: on castors, with ears and a tail.
  sketch(pen, x, y, ink) {
    pen.path([x - 32, y - 28, x + 32, y - 28, x + 32, y + 28, x - 32, y + 28], ink, 1.1, 0.5, true);
    pen.path([x - 16, y + 2, x + 12, y + 2, x + 12, y - 12, x + 9, y - 20, x + 15, y - 14, x + 21, y - 14, x + 26, y - 7, x + 18, y - 4, x + 18, y + 7, x - 16, y + 7, x - 16, y + 2, x - 23, y - 9], INK.white, 1.1, 0.55);
    for (const k of [-13, -6, 8, 15]) {
      pen.line(x + k, y + 7, x + k, y + 16, INK.white, 1, 0.55);
      circle(pen, x + k, y + 19, 2.5, INK.white, 0.55, 7, 1);
    }
  },
  // An anatomical chart.
  bones(pen, x, y, ink) {
    pen.path([x - 26, y - 20, x + 26, y - 20, x + 26, y + 20, x - 26, y + 20], ink, 1.1, 0.45, true);
    pen.path([x - 11, y - 4, x + 11, y - 4, x + 14, y - 9, x + 18, y - 6, x + 16, y, x + 18, y + 6, x + 14, y + 9, x + 11, y + 4, x - 11, y + 4,
      x - 14, y + 9, x - 18, y + 6, x - 16, y, x - 18, y - 6, x - 14, y - 9], INK.white, 1, 0.45, true);  },
};

function circle(pen, x, y, r, ink, light = 1, n = 16, w = 1.2) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r);
  pen.path(pts, ink, w, light);
}
const disc = (x, y, r, n = 14) => { const p = []; for (let i = 0; i < n; i++) p.push(x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r); return p; };

function drawReactor(pen, world, time, calm) {
  const t = world.reactor, on = world.phase === "in";
  const x = t.x, y = t.y + 5 * TILE / 2 + 0; // the middle of its block
  const pace = calm ? 0.25 : on ? 0.8 : 1.6;
  // Rings around a core. After the switch the core slowly swells and sinks.
  for (let i = 0; i < 3; i++) {
    const turn = time * pace * (i % 2 ? -0.7 : 1) + i, r = 34 + i * 15, pts = [];
    for (let k = 0; k <= 22; k++) {
      const a = k / 22 * Math.PI * 2;
      pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r * (0.25 + 0.75 * Math.abs(Math.sin(turn))));
    }
    pen.path(pts, INK.gold, 1.1, 0.7);
  }
  const beat = on ? 15 : 17 + Math.sin(time * Math.PI * 1.4) * 5;
  circle(pen, x, y, beat, on ? INK.gold : INK.laser, 1, 18, 1.6);
  circle(pen, x, y, beat * 0.55, INK.white, 0.8, 12);
}

// Every resident, by kind. x is where it is now, between two steps.
const DRAW = {
  robot(pen, t, x, time) {
    if (t.broken) return;
    if (t.awe) return inAwe(pen, t, x, time);
    const y = t.y, look = t.wait > 0 ? Math.sin(t.wait * 7) : 1;
    pen.at(x, y, { flip: t.dir }, () => {
      // One wheel, a body like a filing cabinet, one eye, and a sign.
      const turn = x * t.dir / 9;
      pen.patch(disc(0, -9, 9));
      circle(pen, 0, -9, 9, INK.robot, 1, 12);
      for (const k of [0, 1, 2]) pen.line(0, -9, Math.cos(turn + k * 2.094) * 9, -9 + Math.sin(turn + k * 2.094) * 9, INK.robot, 1, 0.7);
      const box = [-12, -38, 12, -38, 9, -18, -9, -18];
      pen.patch(box);
      pen.path(box, INK.robot, 1.4, 1, true);
      pen.line(-9.5, -28, 10.5, -28, INK.robot, 1, 0.6);
      pen.line(-3, -33, 3, -33, INK.robot, 1, 0.6);
      pen.line(-3, -23, 3, -23, INK.robot, 1, 0.6);
      const head = [-9, -54, 9, -54, 11, -47, 9, -40, -9, -40, -11, -47];
      pen.patch(head);
      pen.path(head, INK.robot, 1.4, 1, true);
      pen.line(-7, -47, 8, -47, INK.robot, 1, 0.5);
      circle(pen, look * 5, -47, 3.4, INK.white, 1, 8, 1.6);
      pen.path([11, -34, 18, -30, 18, -52], INK.robot, 1.3, 1);
    });
    const sx = x + t.dir * 18;
    const board = [sx - 24, y - 86, sx + 24, y - 86, sx + 24, y - 52, sx - 24, y - 52];
    pen.patch(board);
    pen.path(board, INK.robot, 1.3, 1, true);
    // Seen from too far away to be read, the words are only lines.
    if (t.far) for (const [half, up] of [[8, 77], [17, 61]]) pen.line(sx - half, y - up, sx + half, y - up, INK.white, 2, 0.8);
    else {
      write(pen, "NO", sx, y - 77, 11.5, INK.white, { width: 1.2 });
      write(pen, "DOGS", sx, y - 61, 11.5, INK.white, { width: 1.2 });
    }
  },

  pot(pen, t, x, time) {
    const y = t.y, cross = !t.decaf;
    const rattle = cross && t.quiet <= 0 && t.clock > POT.rest ? (t.clock - POT.rest) / POT.rattle : 0;
    const shake = rattle * Math.sin(time * 38) * 2, ink = t.decaf ? INK.rock : INK.pot, f = t.dir;
    // Steam: straight up from one with a temper, hardly any from the decaf.
    for (let i = 0; i < (t.decaf ? 1 : 3); i++) {
      const p = (time * (0.4 + rattle * 0.5) + i / 3) % 1, pts = [];
      for (let k = 0; k <= 4; k++) pts.push(x - 6 + i * 6 + Math.sin(k * 1.4 + time * 3 + i) * 2.5, y - 44 - p * 16 - k * 3.5);
      if (t.quiet <= 0) pen.path(pts, ink, 1, (1 - p) * 0.55);
    }
    pen.at(x + shake, y, { flip: f, turn: shake * 0.02 }, () => {
      const pot = [-9, -34, 9, -34, 11, -26, 16, -5, 12, 0, -12, 0, -16, -5, -11, -26];
      pen.patch(pot);
      pen.path([-11, -27, -20, -26, -22, -14, -14, -9], ink, 1.6, 1); // handle
      pen.path([11, -27, 19, -33, 17, -26, 13, -18], ink, 1.4, 1); // spout
      pen.path(pot, ink, 1.5, 1, true);
      pen.path([-13.5, -13, -6, -11, 0, -13, 6, -11, 13.5, -13], ink, 1, 0.6); // how full it is
      // The lid jumps before it spits.
      const up = t.quiet > 0 ? 0 : rattle * (3 + Math.abs(Math.sin(time * 19)) * 4);
      pen.path([-10, -35 - up, -6, -39 - up, 6, -39 - up, 10, -35 - up, -10, -35 - up], ink, 1.5, 1);
      circle(pen, 0, -41 - up, 2, ink, 1, 6);
      if (t.decaf) { // Not angry. Just disappointed.
        pen.path([1, -25, 4, -26.5], ink, 1.4, 1); pen.path([9, -25, 6.5, -26.5], ink, 1.4, 1);
        pen.line(3, -22, 3, -21, INK.white, 1.4, 1); pen.line(8, -22, 8, -21, INK.white, 1.4, 1);
        pen.line(3, -16.5, 8, -16.5, ink, 1.4, 1);
      } else {
        const cross2 = 1 + rattle * 1.5;
        pen.line(-1, -27 - cross2, 4.5, -24, INK.white, 1.7, 1); pen.line(12, -27 - cross2, 7.5, -24, INK.white, 1.7, 1);
        pen.line(3, -21.5, 3, -20.5, INK.white, 1.8, 1); pen.line(9, -21.5, 9, -20.5, INK.white, 1.8, 1);
        if (t.quiet > 0) pen.line(2, -15.5, 10, -15.5, INK.white, 1.4, 1);
        else pen.path([0.5, -14, 3, -17 - rattle, 5.5, -15, 8, -17 - rattle, 11, -14], INK.white, 1.5, 1);
      }
    });
  },

  vacuum(pen, t, x, time) {
    const y = t.y;
    if (t.angry) lidded(pen, t, x, time);
    pen.at(x, y, { flip: t.dir }, () => {
      const hull = [-24, -3, -24, -12, -18, -17, 18, -17, 24, -12, 24, -3];
      pen.patch(hull);
      pen.path(hull, INK.vacuum, 1.5, 1, true);
      pen.line(-24, -9, 24, -9, INK.vacuum, 1, 0.6);
      // The bag. Someone in it keeps feeling along the inside.
      pen.path([-21, -17, -22, -21, -17, -24, -5, -24, 0, -21, 1, -17], INK.vacuum, 1.2, 1);
      const hand = -11 + Math.sin(time * 0.9) * 6, push = Math.max(0, Math.sin(time * 2.3)) * 4;
      if (push > 0.5) pen.path([hand - 4, -24, hand - 2, -24 - push, hand + 2, -24 - push, hand + 4, -24], INK.vacuum, 1.1, 0.9);
      // Its brush never stops, and there is one light, which is on.
      const s = 0.5 + Math.sin(time * 15) * 0.5;
      const teeth = [];
      for (let i = 0; i <= 8; i++) teeth.push(14 + i * 2.2, i % 2 ? -4 + s : 0);
      pen.path(teeth, INK.white, 1.3, 1);
      pen.line(17, -13, 20, -13, t.wait > 0 ? INK.vacuum : INK.laser, 2, 1);
      const p = (time * 1.5) % 1; // dust, going in
      for (let i = 0; i < 3; i++) {
        const q = (p + i / 3) % 1;
        pen.line(48 - q * 24, -3 - i * 2, 45 - q * 24, -3 - i * 2, INK.vacuum, 1, q * 0.7);
      }
    });
  },

  // The prize from round one, at work.
  resurfacer(pen, t, x, time) {
    pen.at(x, t.y - 20, { flip: -t.dir }, () => {
      pen.patch([-36, -8, -4, -8, 2, -18, 34, -18, 37, 4, 34, 18, -34, 18]);
      machine(pen, INK.gold, x * t.dir / 8);
    });
    // Behind it, the floor steams with cold.
    for (let i = 0; i < 3; i++) {
      const p = (time * 0.5 + i / 3) % 1, at = x - t.dir * (44 + i * 9);
      pen.path([at - 3, t.y - 4 - p * 10, at + 2, t.y - 8 - p * 10, at - 1, t.y - 13 - p * 10], INK.ice, 1, (1 - p) * 0.6);
    }
  },

  // The prize from round two. It has found him.
  chair(pen, t, x, time, calm) {
    drawChair(pen, x, t.y - 29, 62, INK.gold, calm ? 0.5 : t.turn);
    if (Math.abs(t.vx) > 170) for (let i = 0; i < 4; i++) {
      const s = Math.sign(t.vx), p = (time * 5 + i * 0.27) % 1, at = x - s * (26 + p * 40);
      pen.line(at, t.y - 6 - i * 11, at - s * (8 + Math.abs(t.vx) * 0.04), t.y - 6 - i * 11, INK.gold, 1.1, (1 - p) * 0.7);
    }
  },

  director(pen, t, x, time, calm, world, talk) { drawDirector(pen, x, t.y, time, talk || {}); },

  // Four looks, each a shape of its own, so that neither color nor sound is
  // needed: a sleepy eye and a small dot, joined by specks; an eye that opens
  // while a line grows out of it and a ring closes in on the dot; for the last
  // moment a whole line and a cross; then the beam.
  laser(pen, t, x, time, calm) {
    const { v, end } = t, y = t.y, side = [v[1], v[0]], len = Math.abs(end.x - x) + Math.abs(end.y - y);
    const on = (d, s = 0) => [x + v[0] * d + side[0] * s, y + v[1] * d + side[1] * s];
    const stroke = (a, b, w, light, ink = INK.laser) => pen.line(...a, ...b, ink, w, light);
    const aim = t.phase === "aim", fire = t.phase === "fire", now = aim && t.aimed > 0.7;
    const open = fire ? 1 : aim ? Math.min(1, 0.3 + t.aimed) : 0.12;

    // What it hangs from, if the wall is not right behind it.
    const back = Math.abs(t.mount.x - x) + Math.abs(t.mount.y - y);
    if (back > 12) for (const s of [-3, 3]) stroke(on(-8, s), on(-back, s), 1.1, 0.6, INK.white);

    // The eye: a hood on the wall, a lens, and a lid that opens.
    pen.path([...on(-8, 13), ...on(1, 11), ...on(1, -11), ...on(-8, -13)], INK.white, 1.4, 0.9);
    const lens = [];
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; lens.push(...on(6 + Math.sin(a) * 6 * open, Math.cos(a) * 9)); }
    pen.path(lens, INK.white, 1.4, 1);
    if (open > 0.25) circle(pen, ...on(6), 1.5 + open * 2, INK.laser, 1, 8, 1.8);

    if (fire) {
      stroke([x, y], [end.x, end.y], 3, 1);
      stroke([x, y], [end.x, end.y], 1, 0.9, INK.white);
      // Two strands wound around the beam: dangerous also without color.
      for (const s of [-1, 1]) {
        const pts = [];
        for (let d = 0; d <= len; d += 8) pts.push(...on(d, Math.sin(d * 0.09 - (calm ? 0 : time * 14)) * 6 * s));
        pen.path(pts, INK.laser, 1.2, 0.8);
      }
      for (let i = 0; i < 5; i++) {
        const a = scatter(i + x) * Math.PI - Math.PI / 2, l = 12 + (calm ? 0 : Math.sin(time * 13 + i * 2) * 5);
        stroke(on(len), on(len - Math.cos(a) * l, Math.sin(a) * l), 1.2, 0.9, INK.pot);
      }
      return;
    }

    // Specks all the way: this dot belongs to that eye.
    for (let d = 20; d < len - 14; d += 20) stroke(on(d), on(d + 1), 1.1, aim ? 0.8 : 0.5);
    // The dot, exactly where the beam will end.
    stroke(on(len - 1.5, -3), on(len - 1.5, 3), 4, 1);
    if (aim) {
      const far = 12 + (len - 12) * Math.min(1, t.aimed / 0.7);
      stroke(on(12), on(far), now ? 1.8 : 1.2, now ? 1 : 0.85);
      const r = 26 - 18 * Math.min(1, t.aimed / 0.7);
      circle(pen, end.x, end.y, r, INK.laser, 0.9, 14, 1.4);
      if (now) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        pen.line(end.x + a * 9, end.y + b * 9, end.x + a * 19, end.y + b * 19, INK.white, 1.8, 1);
      }
    }
  },

  bed(pen, t, x, time, calm, world) {
    const on = world.bed === t, ink = on ? INK.helmet : INK.rock;
    bedShape(pen, x, t.y, ink, on ? 1 : 0.7);
    if (on) for (let i = 0; i < 3; i++) {
      const p = (time * 0.3 + i / 3) % 1;
      write(pen, "Z", x + 26 + Math.sin(p * 6) * 4 + p * 8, t.y - 22 - p * 34, 5 + p * 5, INK.helmet, { light: (1 - p) * 0.9 });
    }
  },

  find(pen, t, x, time, calm, world) {
    if (world.found.includes(t.id)) return;
    const y = t.y - 8 - (Math.sin(time * 2.2) + 1) * 2;
    if (t.what === "ball") {
      circle(pen, x, y - 9, 9, INK.vacuum, 1, 16, 1.5);
      pen.path([x - 7, y - 15, x - 2, y - 9, x - 7, y - 3], INK.white, 1.2, 0.9);
      pen.path([x + 7, y - 15, x + 2, y - 9, x + 7, y - 3], INK.white, 1.2, 0.9);
    } else if (t.what === "slipper") {
      pen.path([x - 18, y - 2, x + 16, y - 2, x + 19, y - 7, x + 11, y - 14, x + 2, y - 15, x - 4, y - 7, x - 16, y - 7, x - 19, y - 5], INK.tongue, 1.4, 1, true);
      pen.path([x - 2, y - 9, x + 3, y - 11, x + 1, y - 6], INK.white, 1.1, 0.8);
      circle(pen, x + 8, y - 17, 3, INK.white, 1, 7);
    } else {
      // A small handheld computer: a screen, a keyboard, a tiny ball.
      pen.path([x - 21, y - 25, x + 21, y - 25, x + 23, y - 22, x + 23, y, x - 23, y, x - 23, y - 22], INK.ice, 1.4, 1, true);
      pen.path([x - 16, y - 22, x + 16, y - 22, x + 16, y - 11, x - 16, y - 11], INK.gold, 1.3, 1, true);
      if (Math.floor(time * 1.2) % 2) pen.line(x - 9, y - 16.5, x - 6, y - 16.5, INK.gold, 1.6, 1);
      pen.path([x - 14, y - 19, x - 11.5, y - 16.5, x - 14, y - 14], INK.gold, 1.3, 1);
      for (const k of [0, 1]) for (let i = 0; i < 9; i++) if (k || i !== 4) pen.line(x - 17 + i * 4.2, y - 3 - k * 4, x - 15 + i * 4.2, y - 3 - k * 4, INK.ice, 1.2, 0.8);
    }
  },

  hydrant(pen, t, x) {
    const y = t.y;
    pen.path([x - 34, y, x - 30, y - 12, x + 30, y - 12, x + 34, y], INK.white, 1.2, 0.8);
    const b = y - 12;
    pen.path([x - 10, b, x - 10, b - 26, x - 7, b - 34, x, b - 37, x + 7, b - 34, x + 10, b - 26, x + 10, b], INK.gold, 1.5, 1, true);
    pen.line(x - 12, b - 26, x + 12, b - 26, INK.gold, 1.5, 1);
    circle(pen, x, b - 17, 5, INK.gold, 1, 8);
    pen.path([x - 10, b - 21, x - 15, b - 21, x - 15, b - 13, x - 10, b - 13], INK.gold, 1.3, 1);
    pen.path([x + 10, b - 21, x + 15, b - 21, x + 15, b - 13, x + 10, b - 13], INK.gold, 1.3, 1);
  },

  switch(pen, t, x, time, calm, world) {
    const y = t.y, on = world.phase === "in";
    if (world.base.dot) return drawBigDot(pen, x, y, time, !on);
    pen.path([x - 16, y, x - 12, y - 8, x + 12, y - 8, x + 16, y], INK.gold, 1.5, 1);
    const press = on ? 0 : 7;
    pen.path([x - 9, y - 8, x - 9, y - 16 + press, x + 9, y - 16 + press, x + 9, y - 8], INK.laser, 1.8, 1);
    const board = [x - 38, y - 98, x + 38, y - 98, x + 38, y - 72, x - 38, y - 72];
    pen.path(board, INK.gold, 1.4, 1, true);
    write(pen, on ? "DO NOT" : "OH NO.", x, y - 85, 13, INK.white, { width: 1.5 });
    if (on) {
      const d = Math.sin(time * 4) * 3;
      pen.path([x - 6, y - 42 + d, x, y - 34 + d, x + 6, y - 42 + d], INK.white, 1.6, 1);
      pen.line(x, y - 56 + d, x, y - 34 + d, INK.white, 1.6, 1);
    }
  },

  ship() {},
};

// A robot that has found the dot: under it, arms up, sign on the floor.
function inAwe(pen, t, x, time) {
  const y = t.y, sway = Math.sin(time * 2.4) * 2;
  pen.patch(disc(x, y - 9, 9));
  circle(pen, x, y - 9, 9, INK.robot, 1, 12);
  const box = [x - 12, y - 38, x + 12, y - 38, x + 9, y - 18, x - 9, y - 18];
  pen.patch(box);
  pen.path(box, INK.robot, 1.4, 1, true);
  for (const k of [-33, -28, -23]) pen.line(x - 4, y + k, x + 4, y + k, INK.robot, 1, 0.6);
  // It looks straight up.
  const head = [x - 10, y - 52, x - 6, y - 58, x + 6, y - 58, x + 10, y - 52, x + 8, y - 41, x - 8, y - 41];
  pen.patch(head);
  pen.path(head, INK.robot, 1.4, 1, true);
  circle(pen, x, y - 54, 3.6, INK.white, 1, 8, 1.6);
  for (const s of [-1, 1]) {
    pen.path([x + s * 11, y - 35, x + s * 21, y - 44, x + s * (19 + sway), y - 62], INK.robot, 1.4, 1);
    circle(pen, x + s * (19 + sway), y - 65, 2.5, INK.robot, 1, 6);
  }
  const board = [x + 18, y - 3, x + 62, y - 3, x + 58, y - 12, x + 24, y - 12];
  pen.path(board, INK.robot, 1.2, 0.7, true);
}

// An angry vacuum: the pot's lid sits on the bag and does what it did there.
function lidded(pen, t, x, time) {
  const rattle = !(t.quiet > 0) && t.clock > ANGRY.rest ? Math.min(1, (t.clock - ANGRY.rest) / POT.rattle) : 0;
  const up = rattle * (3 + Math.abs(Math.sin(time * 19)) * 4), y = t.y, f = t.dir, bx = x - f * 10 + rattle * Math.sin(time * 38) * 1.5;
  if (!(t.quiet > 0)) for (let i = 0; i < 3; i++) {
    const p = (time * (0.4 + rattle * 0.5) + i / 3) % 1, pts = [];
    for (let k = 0; k <= 4; k++) pts.push(bx - 6 + i * 6 + Math.sin(k * 1.4 + time * 3 + i) * 2.5, y - 42 - p * 16 - k * 3.5);
    pen.path(pts, INK.pot, 1, (1 - p) * 0.7);
  }
  const bag = [bx - 13, y - 17, bx - 14, y - 27, bx - 9, y - 32, bx + 9, y - 32, bx + 14, y - 27, bx + 13, y - 17];
  pen.patch(bag);
  pen.path(bag, INK.pot, 1.5, 1);
  pen.path([bx - 11, y - 33 - up, bx - 7, y - 37 - up, bx + 7, y - 37 - up, bx + 11, y - 33 - up, bx - 11, y - 33 - up], INK.pot, 1.5, 1);
  circle(pen, bx, y - 39 - up, 2, INK.pot, 1, 6);
  const cross = 1 + rattle * 1.5; // the same look as before
  pen.line(bx + f * -4, y - 28 - cross, bx + f * 1.5, y - 25, INK.white, 1.7, 1);
  pen.line(bx + f * 10, y - 28 - cross, bx + f * 5, y - 25, INK.white, 1.7, 1);
  for (const k of [0, 6.5]) pen.line(bx + f * k, y - 22.5, bx + f * k, y - 21.5, INK.white, 1.8, 1);
}

function bedShape(pen, x, y, ink, light) {
  const rim = [x - 34, y - 4, x - 36, y - 13, x - 28, y - 17, x - 22, y - 10, x + 22, y - 10, x + 28, y - 17, x + 36, y - 13, x + 34, y - 4, x + 26, y, x - 26, y];
  pen.patch(rim);
  pen.path(rim, ink, 1.4, light, true);
  for (const k of [-14, 0, 14]) pen.line(x + k, y - 8, x + k + 3, y - 3, ink, 1, light * 0.5);
}

// Each is as high as the opening it closes. Its lower edge swings equally far,
// however high it is, and the knob stays at the height of his nose.
export function drawFlaps(pen, scene, world, time) {
  const { map } = scene;
  for (let r = 0; r < map.h; r++) for (let c = 0; c < map.w; c++) {
    if (!map.flap(c, r) || map.flap(c, r - 1)) continue;
    const x = (c + 0.5) * TILE, y = r * TILE, d = world.dog;
    let high = TILE;
    while (map.flap(c, r + high / TILE)) high += TILE;
    const near = Math.abs(d.x - x) < 46 && d.y > y && d.y < y + high + 20 ? 1 - Math.abs(d.x - x) / 46 : 0;
    const swing = near * map.flap(c, r) * 34 + Math.sin(time * 1.3) * 1.5;
    pen.path([x - 20, y + high, x - 12, y, x + 12, y, x + 20, y + high], INK.ice, 1, 0.25);
    pen.path([x - 4, y + 2, x - 4 + swing, y + high - 6, x + 4 + swing, y + high - 6, x + 4, y + 2], INK.ice, 1.5, 1, true);
    circle(pen, x + swing * (high - 32) / high, y + high - 36, 3, INK.ice, 1, 7);
  }
}

//   talk: what the Director is saying, if anything
export function drawThings(pen, world, k, time, calm, talk) {
  const half = pen.width / pen.view.scale / 2;
  for (const t of world.things) {
    if (!inPicture(t, pen.view.x - half, pen.view.x + half)) continue;
    const x = t.dx ? lerp(t.x - t.dx, t.x, k) : t.x;
    DRAW[t.kind](pen, t, x, time, calm, world, talk);
  }
  for (const b of world.blobs) {
    const s = Math.hypot(b.vx, b.vy) || 1, tx = b.vx / s, ty = b.vy / s;
    pen.path([b.x + tx * 6, b.y + ty * 6, b.x - ty * 5, b.y + tx * 5, b.x - tx * 13, b.y - ty * 13, b.x + ty * 5, b.y - tx * 5], INK.pot, 1.6, 1, true);
    pen.line(b.x, b.y, b.x, b.y, INK.white, 1.6, 0.9);
  }
}

// Something from the walls, somewhere else.
export const drawDecor = (pen, what, x, y, ink, time, more) => DECOR[what](pen, x, y, ink, time, more);

// Just one, for taking it apart.
export const drawOne = (pen, t, time) => DRAW[t.kind](pen, t, t.x, time, true);

// The prize, on the winning card: a big box on four wheels, a seat, and the
// smooth stripe it leaves. x, y: its middle; high: how high it is.
export function drawPrize(pen, x, y, high, ink) {
  pen.at(x, y, { size: high / 40 }, () => {
    machine(pen, ink);
    pen.line(-88, 20, -46, 20, INK.white, 1.6, 0.9);
    for (const k of [44, 56, 70, 80]) pen.line(k, 20 + scatter(k) * 2, k + 7, 20 - scatter(k + 1) * 2, INK.ice, 1, 0.5);
  });
}

//   turn: how far its wheels have turned
function machine(pen, ink, turn) {
  for (const k of [-22, 20]) for (const r of [8, 3]) circle(pen, k, 12, r, INK.white, 0.95, 12, 1.3);
  if (turn !== undefined) for (const k of [-22, 20]) pen.line(k, 12, k + Math.cos(turn) * 8, 12 + Math.sin(turn) * 8, INK.white, 1, 0.8);
  pen.path([-13, 10, 11, 10], ink, 1.4, 1);
  pen.path([-31, 10, -36, 10, -36, -8, -4, -8, 2, -18, 34, -18, 37, 4, 34, 10, 29, 10], ink, 1.5, 1);
  pen.line(-36, -2, 36, -2, ink, 1, 0.5);
  pen.path([-24, -8, -24, -14, -14, -14, -14, -8], ink, 1.2, 0.9); // the seat, free
  pen.path([-28, -22, -24, -14], ink, 1.2, 0.9);
  pen.path([-8, -8, -10, -17], ink, 1.2, 0.9);
  circle(pen, -11, -18, 4, INK.white, 0.9, 9);
  pen.path([-36, 10, -46, 16, -46, 20, -30, 20], ink, 1.2, 0.9);
}

// The vacuum by itself, for wherever else it turns up.
export const drawVacuum = (pen, t, x, time) => DRAW.vacuum(pen, t, x, time);

// The other prize: the chair. It spins; turn: how far. x, y: its middle.
export function drawChair(pen, x, y, high, ink, turn) {
  const wide = Math.cos(turn), deep = Math.sin(turn);
  pen.at(x, y, { size: high / 62 }, () => {
    for (let i = 0; i < 5; i++) {
      const a = turn * 0.3 + i * Math.PI * 0.4, fx = Math.cos(a) * 21, fy = 26 + Math.sin(a) * 4;
      pen.line(0, 21, fx, fy, INK.white, 1.4, 0.9);
      circle(pen, fx, fy + 3, 2.6, INK.white, 0.9, 7, 1.2);
    }
    pen.line(0, 6, 0, 21, INK.white, 2, 0.9);
    const seat = [];
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; seat.push(Math.cos(a) * 20, 3 + Math.sin(a) * 5); }
    const back = () => {
      // Its back, wide when it is seen from the front, and thin from the side.
      const bx = deep * 15, by = -wide * 3, w = Math.max(3.5, Math.abs(wide) * 17), b = [bx - w * 0.9, 1 + by, bx - w, -24 + by, bx - w * 0.7, -31 + by, bx + w * 0.7, -31 + by, bx + w, -24 + by, bx + w * 0.9, 1 + by];
      pen.patch(b);
      pen.path(b, ink, 1.6, 1, true);
      if (Math.abs(wide) > 0.35) for (const s of [-0.45, 0, 0.45]) circle(pen, bx + w * s, -16 + by, 1.2, ink, 0.8, 6);
    };
    const front = () => { pen.patch(seat); pen.path(seat, ink, 1.6, 1, true); };
    if (wide > 0) { back(); front(); } else { front(); back(); }
    for (const s of [-1, 1]) {
      const ax = wide * 21 * s, ay = -deep * 4 * s;
      pen.path([ax, 3 + ay, ax, -9 + ay, ax + deep * 11, -9 + ay - wide], ink, 1.3, 0.9);
    }
  });
}

// What is left of the base, drifting by: the vacuum, still on, and a piece of
// lawn that leans after the bed. low: how far down there is room for it.
//   voices: what is said in the bag by now
export function drawLeft(pen, { x, y }, since, low, time, voices) {
  const vx = x - 190 + since * 9, vy = y + low, lx = x + 150 - since * 5, ly = y + low + 34;
  pen.at(vx, vy, { turn: Math.sin(since * 0.3) * 0.35 }, () => DRAW.vacuum(pen, { x: 0, y: 8, dir: 1, wait: 1 }, 0, time));
  const said = (since - 3) % 6;
  if (said > 0 && said < 3) write(pen, voices[Math.min(voices.length - 1, Math.floor((since - 3) / 6))], vx, vy - 34, 13, INK.vacuum, { light: Math.min(1, said * 3, (3 - said) * 3) });
  pen.path([lx - 44, ly, lx + 44, ly, lx + 34, ly + 9, lx + 12, ly + 15, lx - 20, ly + 12, lx - 44, ly], INK.rock, 1.2, 0.9);
  for (let i = 0; i < 15; i++) {
    const at = lx - 42 + i * 6, sway = Math.sin(time * 1.25 + i * 0.4) * 1.5;
    pen.line(at, ly, at - 7 + sway, ly - 9 - scatter(i) * 4, INK.rock, 1.1, 0.95);
  }
}

export function drawArrows(pen, scene, time, calm) {
  const TURN = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
  for (const [c, r, way] of scene.base.arrows) {
    pen.at((c + 0.5) * TILE, (r + 0.5) * TILE, { turn: TURN[way] }, () => {
      pen.path([-26, -9, 4, -9, 4, -20, 28, 0, 4, 20, 4, 9, -26, 9], INK.white, 1.6, 0.9, true);
      // A light walks along it, slowly.
      const p = calm ? 0.5 : (time * 0.9) % 1;
      const x = -22 + p * 34;
      pen.path([x, -5, x + 6, 0, x, 5], INK.helmet, 1.6, 1);
    });
  }
}
