// Plays whole stages and measures every text as it is drawn, for the tests of
// what is written in the game (words.test.js, words.later.test.js).
import { expect, mock, test } from "bun:test";
import * as font from "../../let-slip/shared/font.js";

// Where times can be kept, the winning card has a line more.
globalThis.localStorage ??= { getItem: () => null, setItem() {} };

// How far words stand out from the black, as the web's rules for reading count it.
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const contrast = (ink, light) => ink.reduce((sum, c, i) => sum + linear(Math.min(1, c * light)) * [0.2126, 0.7152, 0.0722][i], 0) / 0.05 + 1;
const { HIS, textWidth, write } = font, real = { ...font };
let heard = null;
mock.module("../../let-slip/shared/font.js", () => ({
  ...real,
  write(pen, text, x, y, size, ink, set = {}) {
    if (heard && text && !pen.catching && (set.light ?? 1) > 0.2) {
      const wide = textWidth(text, size), left = x - (set.align < 0 ? 0 : wide / (set.align ? 1 : 2));
      const ends = [pen.where(left, y - size / 2), pen.where(left + wide, y + size / 2)], [xs, ys] = [0, 1].map((k) => ends.map((e) => e[k]));
      heard({ pen, text, clear: contrast(ink, (set.light ?? 1) * pen.dim), x: left, y: y - size / 2, wide, high: size, px: size * pen.zoom(), flat: pen.flat, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
    }
    write(pen, text, x, y, size, ink, set);
  },
}));

const { FEEL: FLIGHT } = await import("../../let-slip/flight/feel.js"), { createFlight } = await import("../../let-slip/flight/stage.js");
const { FEEL: WAVE } = await import("../../let-slip/wave/feel.js"), { createWave } = await import("../../let-slip/wave/stage.js");
const { FEEL: LAWN } = await import("../../let-slip/lawn/feel.js"), { createLawn } = await import("../../let-slip/lawn/stage.js");
const { createWalk } = await import("../../let-slip/walk/stage.js"), { FEEL: WALK } = await import("../../let-slip/walk/feel.js");
const { FEEL: LANDING } = await import("../../let-slip/landing/feel.js"), { createLanding } = await import("../../let-slip/landing/stage.js");
const { createRace } = await import("../../let-slip/race/stage.js"), { FEEL: RACE } = await import("../../let-slip/race/feel.js"), { racePlayer } = await import("./race.players.js");
const { createRun } = await import("../../let-slip/run/stage.js"), { defaultFeel } = await import("../../let-slip/run/feel.js");
const { default: base } = await import("../../let-slip/run/bases/first.js"), { default: recording } = await import("./first.run.json");
const { KINDS, blobBox } = await import("../../let-slip/run/things.js");
const { STEP } = await import("../../let-slip/shared/clock.js"), { fresh } = await import("../../let-slip/shared/feel.js");
const { inputOf } = await import("./keys.js"), { noSound, paperPen } = await import("./pen.js"), { dice } = await import("./random.js");
const { lawnPlayer } = await import("./lawn.players.js"), { wavePlayer } = await import("./wave.players.js");

const plays = (player) => () => {
  const move = player(0.6, dice(2));
  return (w) => {
    if (!w.open) return { jump: w.t > 1.2 };
    const { x, bark, cone } = move(w);
    return { x, jump: bark, down: cone };
  };
};
const nothing = () => (w) => (w.open ? {} : { jump: w.t > 1.2 });
const keys = recording.flatMap(([steps, held]) => Array(steps).fill(inputOf(held)));
const run = (kit) => createRun({ ...kit, base, feel: defaultFeel() });
// A later round is mixed and has its own texts, some of them about what he did.
const { makeRound } = await import("../../let-slip/rounds/index.js"), { EVERY } = await import("../../let-slip/run/feel.js"), { careful } = await import("./run.players.js");
const DID = { snakes: 14, robots: 12, drives: 11, finds: ["slipper", "handheld"] };
export const later = (number, seed, past) => {
  const r = makeRound(number, seed, past), more = { round: r.texts, number }, ice = fresh(EVERY);
  let way = null;
  const pressed = () => (way ||= careful(r.base, ice).path.flatMap(([steps, held]) => Array(steps).fill(inputOf(held))));
  const counted = { row: 12, best: 34, won: () => false, lost: () => 12 }; // bases in a row
  const race = (kit) => createRace({ ...kit, course: r.course, texts: r.texts.race, feel: fresh(RACE, r.feel.race) });
  const run = (kit) => createRun({ ...kit, ...more, base: r.base, feel: ice, score: counted, shown: number > 3, onward: r.course && (() => race({ ...kit, alone: false })) }), lawn = (kit) => createLawn({ ...kit, ...more, yard: r.yard, feel: fresh(LAWN, r.feel.lawn) }), wave = (kit) => createWave({ ...kit, ...more, plan: r.meeting, feel: fresh(WAVE, r.feel.wave) });
  return [
    [`round ${number}: flight`, (kit) => createFlight({ ...kit, ...more, feel: fresh(FLIGHT, r.feel.flight) }), PLAYED[0][2]],
    [`round ${number}: wave`, wave, plays(wavePlayer)], [`round ${number}: wave, asleep`, wave, nothing],
    [`round ${number}: lawn`, lawn, plays(lawnPlayer)], [`round ${number}: lawn, asleep`, lawn, nothing],
    [`round ${number}: landing`, (kit) => createLanding({ ...kit, ...more, yard: r.yard, feel: fresh(LANDING, r.feel.landing) }), PLAYED[5][2]],
    [`round ${number}: run`, run, () => { const rolls = racePlayer(1, dice(2)); return (w, i, stage) => (stage.race ? rolls(stage.race.world) : pressed()[i] || {}); }], [`round ${number}: run, too late`, run, () => (w, i) => (w.phase === "in" ? pressed()[i] : {})],
    ...(r.course ? [[`round ${number}: race`, race, () => racePlayer(1, dice(3))], [`round ${number}: race, asleep`, race, () => () => ({})]] : []),
  ];
};
export const PLAYED = [
  ["flight", (kit) => createFlight({ ...kit, feel: fresh(FLIGHT) }), () => (w) => ({ x: Math.sign(Math.round((w.balls[0]?.x ?? w.stick.x) - w.stick.x) / 6) })],
  ["wave", (kit) => createWave({ ...kit, feel: fresh(WAVE) }), plays(wavePlayer)],
  ["wave, asleep", (kit) => createWave({ ...kit, feel: fresh(WAVE) }), nothing],
  ["lawn", (kit) => createLawn({ ...kit, feel: fresh(LAWN) }), plays(lawnPlayer)],
  ["lawn, asleep", (kit) => createLawn({ ...kit, feel: fresh(LAWN) }), nothing],
  ["landing", (kit) => createLanding({ ...kit, feel: fresh(LANDING) }), () => (w) => ({ jump: w.misses < 3 ? w.angle > 1000 : w.angle > 1075 })],
  ["run", run, () => (w, i) => keys[i] || {}],
  ["run, too late", run, () => (w, i) => (w.phase === "in" ? keys[i] : {})],
];
// Wide, high, a touch screen? and does it have the button for the whole screen?
export const SIZES = [[1280, 800, false], [390, 844, true], [844, 390, true], [320, 568, true]];

// The walk, without a key, and with a stop at everything that smells.
export const WALKS = [["the walk", () => () => ({})], ["the walk, sniffing", () => (w, i) => ({ x: 1, jump: i % 420 > 260 })], ["the walk, to and fro", () => (w, i) => ({ x: i % 900 < 620 ? 1 : -1, down: i % 900 > 840 })]]
  .map(([name, player]) => [name, (kit) => createWalk({ ...kit, feel: fresh(WALK) }), player]);

// Plays a stage from its title past its last card, and tells of every picture.
function play([, make, player], [w, h, touch, whole], seen) {
  for (const carry of [undefined, { naps: 3 }]) {
    const pen = Object.assign(paperPen(w, h), { whole: whole && { on: false } }), stage = make({ pen, sound: noSound, alone: !carry, done() {} }), press = player();
    const show = () => { pen.corner = []; stage.draw(1, 1 / 20); seen?.(stage, pen); };
    stage.touch = touch;
    show();
    stage.start(carry);
    for (let i = 0; i < 260 / STEP && (stage.state === "play" || stage.world.phase === "sleeps" && stage.world.since < 14); i++) {
      // The players press keys; only the drawing thinks of thumbs.
      stage.touch = false;
      stage.world.sees = null; // the recorded runs were made with all pots awake
      stage.step({ x: 0, at: null, drag: 0, taps: 0, finger: false, jump: false, down: false, ...press(stage.world, i, stage) });
      stage.touch = touch;
      if (i % 6 === 0) show();
    }
    for (let i = 0; i < 100; i++) show();
  }
}

// Every text over the picture fits into it, and all of them can be read: they are
// big enough, and bright enough whenever one stands there for a second.
// said: texts in the world that must not be cut off at the sides either.
export function fits(list, sizes, said = []) {
  const out = new Set(), small = new Map(), all = new Map();
  for (const what of list) for (const size of sizes) {
    const [w, h] = size, where = `${what[0]} at ${w}x${h}`;
    const sizes = new Map(), still = new Map(); // of each text, when it is nearest; and since when it has been like this
    let picture = 0;
    heard = ({ pen, text, x, y, wide, high, px, clear }) => {
      if (/^[Z?]$/.test(text)) return; // drawn, not written
      if (!all.has(text)) all.set(text, what[0]);
      // On a low screen all of the picture is smaller, with the signs in it; the words over it are not.
      if (pen.flat || h >= 320) sizes.set(text, Math.max(sizes.get(text) ?? 0, px));
      // Signs far off, and those that make way for the thumbs' buttons, don't count.
      if (px >= 8.5 && (pen.flat || !size[2])) {
        const was = still.get(text), n = was?.clear.toFixed(2) === clear.toFixed(2) && was.picture >= picture - 1 ? was.n + 1 : 1;
        still.set(text, { clear, picture, n });
        if (n === 20 && clear < 4.5) out.add(`${where}, too dark, ${clear.toFixed(2)}: ${text}`);
      }
      if (pen.zoom() === 1 && (x < 2 || x + wide > w - 1 || y < 2 || y + high > h - 1)) out.add(`${where}: ${text}`);
      const left = (x - pen.view.x) * pen.view.scale + w / 2;
      if (said.includes(text) && (left < 2 || left + wide * pen.view.scale > w - 1)) out.add(`${where}, cut off: ${text}`);
    };
    play(what, size, () => picture++);
    small.set(where, [...sizes].reduce((a, b) => (b[1] < a[1] ? b : a)));
  }
  heard = null;
  if (process.env.WORDS) {
    console.log([...all].map(([text, where]) => `${where}\t${text}`).join("\n"));
    console.log([...small].map(([where, [text, px]]) => `${px.toFixed(1)} px\t${where}\t${text}`).join("\n"));
  }
  expect([...out]).toEqual([]);
  // The oldest small phones get by with less.
  for (const [where, [text, px]] of small) expect([where, text, px >= (where.includes("320x") ? 8.5 : 10.4) || px]).toEqual([where, text, true]);
}

// Which texts meet in a picture: "one | the other" and how much of it, in pixels.
// Those over the picture may lie on those in it where they have a dark ground,
// so they are only told of with `over`. The buttons in the corner count as one of them.
export const BUTTONS = "(the buttons in the corner)";
export function meeting(list, sizes, { over = false, room = 3 } = {}) {
  const met = new Map();
  for (const what of list) for (const size of sizes) {
    let lines = [];
    heard = (line) => { if (!/^[Z?]$/.test(line.text)) lines.push(line); };
    play(what, size, (stage, pen) => {
      if (pen.corner.length) lines.push({ text: BUTTONS, box: [Math.min(...pen.corner.map((b) => b.left)), 8, size[0], 50], flat: true });
      for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
        const a = lines[i], b = lines[j];
        if (!over && (a.flat || b.flat)) continue;
        const wide = Math.min(a.box[2], b.box[2], size[0]) - Math.max(a.box[0], b.box[0], 0) + room, high = Math.min(a.box[3], b.box[3], size[1]) - Math.max(a.box[1], b.box[1], 0) + room;
        if (wide <= 0 || high <= 0) continue;
        const pair = `${what[0]}: ${[a.text, b.text].sort().join(" | ")}`, was = met.get(pair);
        if (!was || was.wide * was.high < wide * high) met.set(pair, { wide: Math.round(wide), high: Math.round(high), at: size.slice(0, 2).join("x"), flat: +a.flat + +b.flat });
      }
      lines = [];
    });
  }
  heard = null;
  return met;
}

// What is written while this draws.
export function written(draw) {
  const out = [];
  heard = ({ text }) => out.push(text);
  draw();
  heard = null;
  return out;
}

// What Jukenzie notices in the run never lies over something that can hurt.
export function clear(what) {
  const over = new Set(), read = new Set();
  for (const size of SIZES) {
    let lines = [];
    heard = (line) => { if (line.text[0] === HIS && line.pen.zoom() === 1) lines.push(line); };
    play(what, size, ({ state, world }, { view, width, height }) => {
      const at = (x, y) => [view.x + (x - width / 2) / view.scale, view.y + (y - height / 2) / view.scale];
      if (state === "play" && world.nap <= 0) for (const { text, x, y, wide, high } of lines) {
        read.add(text);
        const [l, t] = at(x, y), [r, b] = at(x + wide, y + high);
        const boxes = world.blobs.map(blobBox);
        for (const o of world.things) if (KINDS[o.kind]) boxes.push(...KINDS[o.kind].hurts(o.end ? { ...o, phase: "fire" } : o));
        if (boxes.some(([x1, y1, x2, y2]) => x1 < r && x2 > l && y1 < b && y2 > t)) over.add(text);
      }
      lines = [];
    });
  }
  heard = null;
  expect([...over]).toEqual([]);
  expect(read.size).toBeGreaterThan(3);
}
