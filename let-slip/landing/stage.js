// The landing as something one can play: the rules, the picture, the sounds and
// what is said. Works alone; the page only hands it a pen, a sound box and keys.
//   done({ naps }): called when Jukenzie lies down and more is to come
import { FULL, newWorld, step as stepWorld, TURNS } from "./world.js";
import { createTurningBed, drawFootprint } from "./art.js";
import { createMusic, SOUNDS } from "./sounds.js";
import { CONTROLS } from "./controls.js";
import { BED, FIELD } from "../lawn/field.js";
import { drawGround, drawPad, drawSign, drawWall, yOf } from "../lawn/ground.js";
import { ABOVE } from "../lawn/world.js";
import { YARD } from "../lawn/yard.js";
import one from "../rounds/one.js";
import { rowsOf } from "../rounds/text.js";
import { INK } from "../shared/colors.js";
import { createHints, told, wayOf } from "../shared/controls.js";
import { write } from "../shared/font.js";
import { scatter } from "../shared/scatter.js";
import { createShards } from "../shared/shards.js";
import { drawStars } from "../shared/space.js";
import { viewOf } from "../shared/view.js";
import { card, cardBox, cornerOf, inkOf, numbers, pulse, sitStay, topButtons } from "../shared/words.js";

const WAY = YARD.pad - ABOVE, X = FIELD.w / 2, Y = yOf(WAY, YARD.pad); // the pad, on the screen
const COUNT = ["", "ONE.", "TWO.", "THREE."];
const EARLY = ["THAT WAS ONE. IT TAKES THREE.", "THAT WAS TWO. IT TAKES THREE."];
const AGAIN = "NOT QUITE. THREE MORE TURNS.";
const TITLE = ["A DOG TURNS THREE TIMES", 26, 0, INK.white], WHY = ["BEFORE HE LIES DOWN. SO DOES THIS BED.", 14, 6, INK.white, 0.85];
const LAST = 3; // seconds from lying down to the run
const mix = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const soft = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

export function createLanding({ pen, sound, feel, alone, done, round = one, yard = YARD }) {
  let world = newWorld(feel), state = "title", since = 0, time = 0, gone = 0, zoom = 0, high = ABOVE, shown = 0, naps, handed = false, said = null, count = null;
  const bed = createTurningBed(), shards = createShards(), music = createMusic(sound), hints = createHints(CONTROLS);

  const landing = {
    calm: false, touch: false, pad: false, buttons: [],
    get hints() { return hints.left; },
    get state() { return state; },
    get world() { return world; },
    get news() {
      return { title: "The landing pad. Press Space to start.", pause: "Paused.", won: "Jukenzie has landed." }[state]
        || (world.phase === "sigh" ? "Not quite. Three more turns." : `The bed turns: ${world.turn}. Press on three.`);
    },
  };
  const go = (name) => { state = name; since = 0; };
  const say = (text, size = 16, life = 1.8) => { said = { text, size, life, age: 0 }; };

  // naps: only passed on; nothing here costs one.
  landing.start = (carry = {}) => {
    ({ naps } = carry);
    world = newWorld(feel);
    shards.clear();
    said = count = null;
    handed = false;
    high = ABOVE;
    shown = 0;
    hints.rest();
    music.restart();
    go("play");
  };
  landing.go = () => { if (state === "title" || (state === "won" && alone && since > 0.8)) landing.start(); };

  landing.step = (input) => {
    if (state !== "play" && state !== "won") return;
    // Any of the buttons will do.
    const lie = landing.touch ? input.taps > 0 : input.jump || input.down;
    if (state === "play") {
      stepWorld(world, { lie });
      for (const e of world.events) happened(e);
      world.events.length = 0;
    }
    // The hint has done its work once the bed has landed.
    if (state === "won") for (const r of hints.rows) r.done = true;
  };

  function happened(e) {
    SOUNDS[e.type]?.(sound, e.more);
    if (e.type === "round" && e.more <= TURNS) count = { text: COUNT[e.more], age: 0 };
    else if (e.type === "early") say(EARLY[e.more - 1]);
    else if (e.type === "sigh") { count = null; say(world.misses % 3 === 1 ? AGAIN : round.lawn.sighs[(world.misses + 1) % 3 % round.lawn.sighs.length], 16, feel.sigh + 0.4); }
    else if (e.type === "down") { said = null; if (!e.more) count = null; bed.thump(); dust(e.more); go("won"); }
  }

  // What was on the ground gets out of the way.
  function dust(lovely) {
    const many = lovely ? 54 : 26;
    shards.burst(Array.from({ length: many }, (_, i) => {
      const a = (i / many) * Math.PI * 2, x = X + Math.cos(a) * 58, y = Y + Math.sin(a) * 26;
      return { ax: x, ay: y, bx: x + Math.cos(a) * 7, by: y + Math.sin(a) * 3, ink: lovely && i % 2 ? INK.gold : INK.rock, w: 1.3, light: 1 };
    }), X, Y, { force: lovely ? 90 : 60, vy: -14, life: 1.1 });
  }

  landing.draw = (k, dt) => {
    const moving = state !== "pause", w = pen.width, h = pen.height;
    if (moving) {
      time += dt; since += dt; gone += (landing.calm ? 4 : 10) * dt;
      shards.step(dt);
      zoom += ((state === "title" || state === "play" || state === "won" ? 1 : 0) - zoom) * ease(1.6, dt);
      // A little lower with every turn, and on the ground at the end.
      const to = state === "won" ? 0 : state === "title" ? 46 : world.phase === "sigh" ? 40 : [58, 44, 28][world.turn - 1];
      high += (to - high) * ease(state === "won" ? 7 : 2.6, dt);
      const lying = state === "won" ? 1 : 0;
      if (lying) shown += (TURNS * FULL - shown) * ease(9, dt);
      else if (world.phase === "sigh") shown += (Math.round(world.angle / FULL) * FULL - shown) * (world.since > 0.7 ? ease(6, dt) : 0);
      else shown = world.angle;
      bed.update(dt, { turning: state === "play" && world.phase === "turn", look: world.phase === "sigh" ? 0.5 : 0 });
    }
    pen.calm = landing.calm;
    const from = viewOf(w, h), near = from.tall ? 1.25 : 1.35, scale = mix(from.scale, from.scale * near, zoom);
    // The words go above and below it.
    const view = { x: X, y: mix(from.y, Y - (from.tall ? 0 : 10), zoom), scale };
    pen.weight = Math.max(0.85, Math.min(1.9, scale * 0.95));
    pen.begin(view);
    const top = view.y - h / 2 / scale, bottom = view.y + h / 2 / scale;
    pen.at(view.x - w / 2 / scale, top, { size: 1 / scale }, () => drawStars(pen, { gone: -gone, many: 110 }));
    drawGround(pen, { way: WAY, top, bottom, time, to: { x: X, y: Y, much: state === "won" ? mix(0.7, 1, soft(since * 0.8)) : 0.7 } });
    drawWall(pen, WAY, { bottom, time, sign: rowsOf(round, "lawn.knocks") });
    for (const s of yard.signs) if (yOf(WAY, s.at) > top - 40) drawSign(pen, s.x, yOf(WAY, s.at), rowsOf(round, s.text), { touch: landing.touch });

    const angle = shown * Math.PI / 180, won = state === "won", glow = won ? soft(since * 3) * (world.lovely ? 1 : 0.4) : 0;
    const lit = won ? 3 : world.phase === "sigh" ? 0 : Math.min(3, Math.floor(world.angle / FULL));
    drawPad(pen, X, Y, { lit, glow });
    if (won && world.lovely) for (let i = 0; i < 3; i++) {
      // Rings run outward over the lawn, slowly.
      const r = (since - i * 0.35) * 95;
      if (r > 0 && r < 230) pen.at(X, Y, {}, () => { const p = []; for (let n = 0; n <= 40; n++) p.push(Math.cos(n / 20 * Math.PI) * (62 + r), Math.sin(n / 20 * Math.PI) * (31 + r * 0.5)); pen.path(p, INK.gold, 1.5, (1 - r / 230) * 0.9); });
    }
    if (!won && state !== "title") {
      const off = Math.abs(world.angle - TURNS * FULL), third = world.phase === "turn" && world.angle > (TURNS - 1) * FULL;
      drawFootprint(pen, X, Y, angle, third && off < feel.lovely ? 2 : third && off < world.close ? 1 : 0);
    }
    shards.draw(pen);
    const curled = won ? soft((since - 0.35) * 2.2) : 0;
    bed.draw(pen, X, Y - high - (won ? 0 : Math.sin(time * 2) * 1.5), angle, time, { burn: won ? Math.max(0, 1 - since * 4) : 0.8, curled, sad: world.phase === "sigh" ? soft(world.since * 3) : 0 });
    if (won && since > 0.9) for (let i = 0; i < 3; i++) {
      const p = ((time * 0.4 + i / 3) % 1);
      write(pen, "Z", X + 6 + Math.sin(p * 6) * 4 + p * 12, Y - 38 - p * 32, 6 + p * 6, INK.helmet, { light: Math.min(1, (1 - p) * 1.6) });
    }
    if (world.phase === "sigh" && world.since < 1) for (const s of [0, 1, 2]) {
      // One can see it.
      const r = world.since * 26 + s * 6;
      pen.line(X + 26 + r, Y - high - 28 + scatter(s) * 8, X + 33 + r, Y - high - 29 + scatter(s) * 8, INK.ice, 1.4, 1 - world.since);
    }

    pen.toScreen();
    words(dt, moving, (v) => h / 2 + (v - view.y) * scale);
    pen.end(dt);
    music.tick(false);
    if (won && since > LAST && !alone && !handed) { handed = true; done({ naps }); }
  };

  function words(dt, moving, at) {
    const w = pen.width, h = pen.height, small = Math.min(1, w / 700, h / 460), touch = landing.touch, way = wayOf(landing), key = touch ? "TAP" : "SPACE";
    const upper = h * (h > w * 1.2 ? 0.16 : 0.07), lower = Math.min(h * 0.86, at(Y + 88));
    // Held sideways, the buttons are beside them.
    const beside = touch && h <= w * 1.2 ? { wide: Math.min(w - 36, w - 2 * cornerOf(pen).wide - 12) } : {};
    landing.buttons = [];
    if (state === "title") {
      card(pen, [TITLE, WHY], upper + 12 * small, beside);
      card(pen, [[touch ? "TAP TO START" : "SPACE OR A CLICK: START", 20, 0, INK.gold, pulse(time, landing.calm)], ...CONTROLS.map((c) => [told(c, way), 14, 8, INK.ice, 0.9])], lower);
      if (touch) topButtons(pen, sound.muted);
      return;
    }
    numbers(pen, naps === undefined ? [] : [`NAPS LEFT ${naps}`], small, sound.muted);
    const rows = hints.show(moving ? dt : 0);
    // On a low screen there is no place between them and the bed: he is counted beside it,
    // and what is said comes instead of them.
    const low = state === "play" && at(Y - 126) - 24 * small < cardBox(pen, [TITLE, WHY], upper + 12 * small, beside).bottom;
    if (state === "play") {
      if (!low || !said) card(pen, [TITLE, WHY], upper + 12 * small, beside);
      const now = world.phase === "turn" && world.turn === TURNS;
      card(pen, rows.flatMap((c) => [[`${c[way]}: LIE DOWN`, 22, 0, INK.gold, now ? 1 : 0.7], ["ON THE THIRD TURN, WHEN IT FITS THE PAD", 14, 4, INK.white, now ? 1 : 0.8]]), lower);
    }
    if (count) {
      count.age += moving ? dt : 0;
      const light = Math.min(1, count.age * 10, (1.3 - count.age) * 2.5);
      const size = 40 * (low ? small * 0.85 : Math.max(0.7, small));
      if (light > 0) write(pen, count.text, low ? w / 2 - (at(70) - at(0)) : w / 2, at(low ? Y - 40 : Y - 126), size, INK.white, { width: 2.4, light, align: low ? 1 : 0 }); else if (count.age > 1) count = null;
    }
    if (said) {
      said.age += moving ? dt : 0;
      const light = Math.min(1, said.age * 8, (said.life - said.age) * 3);
      if (light > 0 && !(count && count.age < 1.3)) card(pen, [[said.text, said.size, 0, inkOf(said.text), light]], at(Y - 126), { back: true }); else if (said.age > said.life) said = null;
    }
    if (state === "won" && since > 0.5) {
      const light = Math.min(1, (since - 0.5) * 3, alone ? 1 : (LAST - since) * 4);
      if (light > 0) {
        card(pen, [[world.lovely ? "EXACTLY THE SPOT." : "CLOSE ENOUGH.", 34, 0, INK.white, light], [round.lawn.warm, 16, 8, INK.his, light]], upper + 12 * small);
        if (alone) card(pen, [[`${key}: AGAIN`, 15, 0, INK.ice, light]], lower);
      }
    }
    if (touch) topButtons(pen, sound.muted);
    if (state === "pause") landing.buttons = sitStay(pen, CONTROLS, way, sound.muted);
  }

  landing.tell = (text) => say(text, 16, 1.4);
  landing.pause = () => { if (state === "play") { go("pause"); sound.pause(); } };
  landing.resume = () => { if (state === "pause") { state = "play"; world.was = true; hints.rest(); sound.resume(); } };
  return landing;
}
