// The wave as something one can play: the rules, the picture, the sounds and
// what is said. Works alone; the page only hands it a pen, a sound box and keys.
//   done({ naps }): called when the way is free and more is to come
import { callToOrder, newWorld, step as stepWorld, tryAgain } from "./world.js";
import { BED, FIELD } from "./field.js";
import { KINDS } from "./meeting.js";
import one from "../rounds/one.js";
import { afterHit } from "../rounds/text.js";
import { drawAlien, drawBark, drawCart, drawGauge, drawShot, drawSnack } from "./art.js";
import { createMusic, SOUNDS } from "./sounds.js";
import { CONTROLS } from "./controls.js";
import { createBedArt } from "../shared/bedart.js";
import { INK } from "../shared/colors.js";
import { createHints, told, wayOf } from "../shared/controls.js";
import { write, textWidth } from "../shared/font.js";
import { createLift } from "../shared/lift.js";
import { createShards } from "../shared/shards.js";
import { drawBase, drawStars } from "../shared/space.js";
import { viewOf } from "../shared/view.js";
import { besideField, card, corners, DIM, inkOf, LEAST, numbers, pulse, ring, sitStay, topButtons, topWide, verdict } from "../shared/words.js";

// What it was, in plain words, and then the rest. The first one also helps.
const OUCH = {
  point: ["A BULLET POINT", "THE CONE SENDS THEM BACK."],
  member: ["AN ALIEN", "THEY RAISE A HAND BEFORE THEY COME."],
};
const CART_HINT = "THE SNACK CART SPILLS WHEN IT IS FULL OR BARKED AT.";
const READ = 1; // seconds before a bark can call the meeting to order
const mix = (a, b, k) => a + (b - a) * k;

// plan: who meets, if not the first meeting: { meeting, seats, acts } (mix.js)
export function createWave({ pen, sound, feel, alone, done, round = one, plan = {} }) {
  let world = newWorld(feel, plan), state = "title", since = 0, time = 0, gone = 0, shake = 0, gather = 0;
  let floats = [], said = null, ouch = null, culprit = null, aim = null, left = 0, reads = 0, returned = false, jolt = 0, back = 9, early = 0, carts = 0, snacks = 0, handed = false, what = "";
  const had = {}, bed = createBedArt({ y: BED.y }), shards = createShards(), thumb = createLift(), music = createMusic(sound), hints = createHints(CONTROLS);

  const wave = {
    calm: false, touch: false, pad: false, buttons: [],
    get hints() { return hints.left; }, // what still has to be told
    get state() { return state; },
    get world() { return world; },
    get news() {
      return { title: "Aliens are holding a meeting in the way. Press Space to start.", pause: "Paused.", won: "The way is free. The base is ahead.", lost: "Only a dream. Press Space to try again." }[state]
        || (world.open ? "" : "The aliens are waiting. Bark to begin.")
        || `${round.chair.agenda[world.item].toLowerCase()}. Bark at the aliens.`;
    },
  };
  const WAITING = [["THERE IS A MEETING IN THE WAY.", 28, 0, INK.white], [round.chair.waiting, 15, 10, INK.his]];
  const go = (name) => { state = name; since = 0; };
  const say = (text, size = 20, life = 2.2) => { said = { text, size, life, age: 0 }; };

  function begin(next) {
    world = next;
    shards.clear();
    floats = [];
    ouch = culprit = aim = said = null;
    handed = false;
    thumb.begin();
    hints.rest();
    go("play");
  }
  const item = (i) => say(`ITEM ${i + 1}: ${round.chair.agenda[i]}`, 15, 2.4);
  // Coming from the flight (naps) there was no title to read, so the meeting
  // waits until someone speaks up.
  wave.start = ({ naps } = {}) => {
    begin(newWorld(feel, { ...plan, naps, open: naps === undefined, draft: !returned && !plan.acts }));
    left = reads = 0;
    music.restart();
    if (world.open) opened();
  };
  const opened = () => { item(0); SOUNDS.item(sound); };
  wave.go = () => {
    if (state === "title") wave.start();
    else if (state === "won" && alone && since > 1.2) wave.start();
    else if (state === "lost" && since > 0.35) { begin(tryAgain(world)); say("WHOEVER HAS LEFT STAYS GONE.", 15, 2.6); }
  };

  wave.step = (input) => {
    if (state !== "play") return;
    const view = viewOf(pen.width, pen.height);
    let to = null, { jump: bark, down: cone } = input;
    if (input.at !== null) to = view.x + (input.at - 0.5) * pen.width / view.scale;
    if (wave.touch) {
      // A thumb down steers and barks; lifted, it's the cone's turn.
      if (input.finger) { aim = Math.max(20, Math.min(FIELD.w - 20, (aim ?? world.bed.x) + input.drag * 1.35 / view.scale)); to = aim; } else aim = null;
      bark = input.finger;
      cone = thumb.cone(input, !world.open);
    }
    for (const a of world.aliens) a.wasX = a.x;
    stepWorld(world, { x: input.x, to, bark, cone });
    for (const e of world.events) happened(e);
    world.events.length = 0;
    const pressed = hints.use(input, { bark, cone: world.cone.up });
    if (!world.open && pressed.includes("bark") && world.t > READ) { callToOrder(world); opened(); }
    if (world.nap <= 0) culprit = null;
  };

  function happened(e) {
    SOUNDS[e.type]?.(sound, (e.x - FIELD.w / 2) / 300, e, feel);
    const a = e.more;
    if (e.type === "bark") bed.bark();
    else if (e.type === "notyet") {
      jolt = 1;
      // The first few times in words, too. A lifted thumb is no press.
      if (!wave.touch && early++ < 3) floats.push({ x: e.x, y: BED.y - 52, text: "THE CONE ISN'T BACK YET.", age: 0 });
    } else if (e.type === "ready") back = 0;
    else if (e.type === "cart") say((carts++ && round.chair.cookies) || CART_HINT, 15, 3);
    else if (e.type === "snack") {
      const texts = round.chair.snacks || ["OH. COOKIES."];
      floats.push({ x: a.x, y: a.y - 24, text: texts[snacks++ % texts.length], age: 0 });
    }
    else if (e.type === "leave") {
      shards.burst(pen.catchLines(() => drawAlien(pen, { ...a, hurt: 0, state: "rank" }, { x: a.x, y: a.y, time, bed: world.bed })), a.x, a.y + 8, { force: 150, vy: -40, life: 1.1 });
      if (left++ % 4 === 0) floats.push({ x: a.x, y: a.y - 14, text: round.chair.parting[Math.floor(left / 4) % round.chair.parting.length], age: 0 });
    } else if (e.type === "nochair") say(round.chair.gone, 16, 3.4);
    else if (e.type === "item") item(world.meeting.indexOf(a));
    else if (e.type === "bounce") {
      shards.burst([-1, 0, 1].map((d) => ({ ax: e.x + d * 4, ay: e.y - 3, bx: e.x + d * 9, by: e.y - 9, ink: INK.helmet, w: 1.4, light: 1 })), e.x, e.y + 6, { force: 90, life: 0.4 });
      // a: the bullet point, if it was one
      if (a?.back && !returned) { returned = true; say("RETURNED TO SENDER.", 15, 2.2); }
    } else if (e.type === "read") {
      const texts = round.chair.reads || ["IT'S READING IT."];
      floats.push({ x: a.x, y: a.y - 20, text: texts[reads++ % texts.length], age: 0 });
    } else if (e.type === "noted") floats.push({ x: e.x, y: BED.y - 50, text: "NO HARM DONE.", age: 0 });
    else if (e.type === "cone" && hints.left.includes("cone")) {
      say(round.chair.away, 15, 2.4);
    } else if (e.type === "hit") {
      shards.burst(pen.catchLines(() => bed.draw(pen, world.bed.x, time, { burn: 0 })), e.x, BED.y - 10, { force: 150, life: 1.2 });
      const { by } = a;
      had[by] = (had[by] || 0) + 1;
      ouch = { lines: afterHit(round, by, OUCH[by], had[by]), age: 0 };
      [what] = ouch.lines;
      culprit = a;
      if (!wave.calm) shake = 5;
    } else if (e.type === "wake") {
      gather = 0.4;
      floats.push({ x: e.x, y: BED.y - 62, text: "ONLY A DREAM.", age: 0 });
    } else if (e.type === "won" || e.type === "lost") {
      said = ouch = null;
      go(e.type);
    }
  }

  wave.draw = (k, dt) => {
    const moving = state !== "pause", w = pen.width, h = pen.height, still = world.nap > 0;
    if (moving) { time += still ? dt * 0.15 : dt; since += dt; shards.step(dt); shake = Math.max(0, shake - dt * 12); gather = Math.max(0, gather - dt); }
    pen.calm = wave.calm;
    const view = viewOf(w, h);
    pen.weight = Math.max(0.85, Math.min(1.7, view.scale * 0.95));
    const hurry = state === "won" ? Math.min(6, 1 + since * 2) : still ? 0.1 : 1;
    if (moving) gone += hurry * (wave.calm ? 25 : 80) * dt;

    pen.begin({ x: view.x + Math.sin(time * 41) * shake, y: view.y + Math.cos(time * 33) * shake, scale: view.scale });
    // The stars are in pixels, everything else in the field's units.
    pen.at(view.x - w / 2 / view.scale, view.y - h / 2 / view.scale, { size: 1 / view.scale }, () => drawStars(pen, { gone, streak: wave.calm ? 0 : hurry * 5 }));
    const s = moving && !still ? k : 1, bx = mix(world.bed.px, world.bed.x, s);

    if (state === "won") drawBase(pen, FIELD.w / 2, mix(-140, 170, 1 - Math.exp(-since * 1.3)) + since * 8, 1.15 + since * 0.05, time);
    // The chair has left, but it is still looking.
    if (state === "won") drawAlien(pen, { kind: "chair", state: "rank", spin: 0, hurt: 0 }, { x: 64 + since * 9, y: 300 - since * 20, time: time * 0.6, bed: world.bed });
    for (const a of world.aliens) if (a.state !== "away") {
      const x = mix(a.wasX ?? a.x, a.x, s);
      drawAlien(pen, a, { x: Math.abs(a.x - x) > 20 ? a.x : x, y: a.y, time, bed: world.bed, away: world.cone.up });
      if (a.snack > 0) drawSnack(pen, x, a.y);
      // Whoever has caught a page holds on to it.
      if (a.reads > 0) {
        const page = [x - 9, a.y + 8, x + 9, a.y + 8, x + 9, a.y + 24, x - 9, a.y + 24];
        pen.patch(page);
        pen.path(page, INK.ice, 1.3, 1, true);
        for (const r of [12, 16, 20]) pen.line(x - 6, a.y + r, x + 6 - (r % 3) * 2, a.y + r, INK.ice, 1, 0.8);
      }
    }
    if (world.cart && !world.cart.waits) drawCart(pen, world.cart, { x: mix(world.cart.px ?? world.cart.x, world.cart.x, s), time, calm: wave.calm });
    for (const b of world.barks) drawBark(pen, b);
    for (const shot of world.shots) drawShot(pen, shot);
    drafted(view);

    if (state !== "lost" && !still) {
      if (moving) bed.update(dt, { v: (world.bed.x - world.bed.px) * 120, up: world.cone.up });
      // The way is free: up to the base, and in.
      const up = state === "won" ? Math.max(0, since - 2) ** 2 * 130 : 0, near = Math.min(1, up / 330);
      const rest = state === "play" && world.grace > 0;
      if (near < 1) bed.draw(pen, mix(bx, FIELD.w / 2, near), time, { burn: state === "won" ? 1 : 0.45, y: BED.y - up, light: rest ? 0.55 : Math.min(1, (1 - near) * 4) });
      // Just awake: nothing can happen yet, and a ring says for how much longer.
      if (rest) ring(pen, bx, BED.y - 14, 34 + world.grace * 8, INK.helmet, 0.6, 1.2, 24);
      if (moving) { jolt = Math.max(0, jolt - dt * 2.5); back += dt; }
      if (state === "play" || state === "pause") drawGauge(pen, bx, BED.y + 19, { cone: world.cone, jolt, time, calm: wave.calm });
      if (back < 0.45) ring(pen, bx, BED.y - 14, 22 + back * 50, INK.helmet, 1 - back / 0.45, 1.6, 24);
    }
    if (state === "lost") bed.draw(pen, bx, time, { burn: 0.2 });
    shards.draw(pen);
    if (culprit) accuse(culprit);
    for (const f of floats) {
      f.age += moving ? dt : 0;
      const size = Math.max(9, LEAST / view.scale), half = textWidth(f.text, size) / 2 + 6;
      const x = Math.max(half, Math.min(FIELD.w - half, f.x)), y = f.y - f.age * 16;
      const light = Math.min(1, (1.7 - f.age) * 2) * (inTheWay(x, y, half, size) ? 0.2 : 1);
      write(pen, f.text, x, y, size, INK.ice, { light, width: 1.1 });
    }
    floats = floats.filter((f) => f.age < 1.7);

    pen.toScreen();
    words(view, dt, moving);
    pen.end(dt);
    music.tick(false);
    if (state === "won" && since > 4 && !alone && !handed) { handed = true; done({ naps: world.naps }); }
  };

  // Words step back where something is coming, or about to.
  function inTheWay(x, y, half, size) {
    const near = (o, wide, tall) => Math.abs(o.x - x) < half + wide && Math.abs(o.y - y) < size + tall;
    return world.shots.some((o) => near(o, 9, 14)) || world.aliens.some((a) => !["away", "rank"].includes(a.state) && near(a, 26, 30));
  }

  // Corners around what did it, for as long as the nap lasts.
  function accuse({ by, thing }) {
    const k = by === "point" ? { half: 9, tall: 14 } : KINDS[by];
    corners(pen, thing.x - k.half - 9, thing.y - k.tall - 9, thing.x + k.half + 9, thing.y + k.tall + 7);
  }

  // Beside the first bullet point: that it can't hurt, and, for whoever
  // hasn't worn the cone yet, what to do about it.
  function drafted(view) {
    const s = world.draft;
    if (!world.shots.includes(s) || s.back || state === "won") return;
    const rows = hints.left.includes("cone") ? [...`${CONTROLS.find((c) => c.does === "cone")[wayOf(wave)]}:`.split(/ (?=OR )/), "SEND IT BACK"] : [];
    const size = Math.max(9, 11 / view.scale), side = s.x > FIELD.w / 2 ? -1 : 1, gap = size * 1.7;
    // Below the ranks when it leaves them, above the bed when it gets there.
    const top = s.y - (rows.length + 1.5) * gap * Math.min(1, Math.max(0, (s.y - 210) / 260));
    ["THIS ONE", "CAN'T HURT.", ...rows].forEach((row, i) => write(pen, row, s.x + side * 24, top + i * gap, size, i > 1 && i <= rows.length ? INK.gold : INK.white, { align: -side, width: 1.2 }));
  }

  // What is on, and what was: at the side, or in one line on a phone.
  function agenda(view, small) {
    const side = (pen.width - FIELD.w * view.scale) / 2, size = Math.max(LEAST, 12 * small);
    // Or it lies beside what has to be read first; on a small screen the last card needs the place.
    if (side < 190 || !world.open || state === "lost" && small < 1) return;
    // The letters don't get smaller than that, so the rows don't move closer either.
    const under = Math.max(18 * small, size * 1.4), item = Math.max(44 * small, under * 2 + size * 0.7), head = Math.max(30 * small, size * 1.9);
    const y = Math.min(pen.height * 0.3, pen.height - 12 - head - item * (round.chair.agenda.length - 1) - under);
    write(pen, "AGENDA", 24, y, Math.max(LEAST, 14 * small), INK.gold, { align: -1 });
    round.chair.agenda.forEach((name, i) => {
      const rows = name.length > 18 ? [name.slice(0, name.lastIndexOf(" ", 18)), name.slice(name.lastIndexOf(" ", 18) + 1)] : [name];
      const top = y + head + i * item, on = world.open && i === world.item, over = i < world.item || state === "won";
      write(pen, `${i + 1}`, 24, top, size, INK.ice, { align: -1, light: on ? 1 : DIM });
      rows.forEach((row, n) => {
        const at = top + n * under;
        write(pen, row, 44, at, size, on && !over ? INK.white : INK.ice, { align: -1, light: on && !over ? 1 : DIM });
        if (over) pen.line(42, at, 48 + textWidth(row, size), at, INK.ice, 1.2, 0.7);
      });
    });
  }

  function words(view, dt, moving) {
    const w = pen.width, h = pen.height, small = Math.min(1, w / 700, h / 460), touch = wave.touch, way = wayOf(wave);
    wave.buttons = [];
    if (state === "title") {
      card(pen, [
        ...WAITING,
      ], h * 0.3);
      card(pen, [
        [touch ? "TAP TO START" : "SPACE OR A CLICK: START", 20, 0, INK.gold, pulse(time, wave.calm)],
        ...CONTROLS.map((c, i) => [told(c, way), 14, i ? 0 : 8, INK.ice, 0.9]),
      ], h * 0.62);
      return;
    }
    numbers(pen, [`NAPS LEFT ${world.naps}`, `ALIENS ${world.aliens.filter((a) => a.state !== "away").length}`], small, sound.muted);
    agenda(view, small);

    const rows = hints.show(moving ? dt : 0);
    if (state === "play" && !world.open) {
      card(pen, [
        ...WAITING,
        ...hints.rows.map((c, i) => [told(c, way), 15, i ? 2 : 22, INK.ice, c.done ? DIM : 1]),
        ["BARK TO BEGIN", 20, 22, INK.gold, world.t > READ ? pulse(time, wave.calm) : DIM],
      ], h / 2 + (290 - view.y) * view.scale);
    } else if (state === "play" && !(ouch && view.low)) besideField(pen, rows, { view, way, small, field: FIELD.w });
    if (said && !ouch) {
      said.age += moving ? dt : 0;
      const light = Math.min(1, said.age * 8, (said.life - said.age) * 3);
      // Above everybody's heads: nothing that falls is ever behind it.
      if (light > 0) card(pen, [[said.text, said.size, 0, inkOf(said.text), light]], h * (view.tall ? 0.15 : 0.035), { wide: topWide(pen, touch) }); else if (said.age > 1) said = null;
    }
    if (ouch) {
      ouch.age += moving ? dt : 0;
      const light = Math.min(1, ouch.age * 10, (2.2 - ouch.age) * 3), y = h * (view.low ? 0.9 : 0.62);
      // Between the agenda and the controls, where they are at the sides.
      if (light > 0) verdict(pen, ouch.lines, y, small, light, undefined, view.low ? undefined : FIELD.w * view.scale + 16);
      else if (ouch.age > 1) ouch = null;
    }
    const key = touch ? "TAP" : "SPACE";
    // Out of the way when the bed comes through, and back if this is all there is.
    const read = Math.min(1, (since - 0.3) * 4, since < 4 ? (2.8 - since) * 4 : (since - 4) * 4);
    if (state === "won" && read > 0 && (since < 4 || alone)) card(pen, [
      [round.chair.won, 26, 0, INK.white, read],
      [round.chair.search, 15, 12, INK.his, read],
      [since > 4 ? `${key}: AGAIN` : "", 14, 16, INK.ice, read],
    ], h * 0.66);
    if (state === "lost") card(pen, [
      ["SOUND ASLEEP.", 44, 0, INK.gold],
      [`${what}, AND NO NAPS LEFT.`, 15, 14, INK.white],
      [round.chair.lost, 14, 4, INK.his],
      [`${key}: WAKE UP`, 16, 18, INK.ice],
    ], h * (view.tall ? 0.61 : 0.55), { back: true });
    if (touch) topButtons(pen, sound.muted);
    if (state === "pause") wave.buttons = sitStay(pen, CONTROLS, way, sound.muted);
  }

  wave.tell = (text) => say(text, 16, 1.4);
  wave.pause = () => { if (state === "play") { go("pause"); sound.pause(); } };
  wave.resume = () => { if (state === "pause") { state = "play"; aim = null; thumb.begin(world.cone.up); hints.rest(); sound.resume(); } };
  return wave;
}
