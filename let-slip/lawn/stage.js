// The way down the lawn as something one can play: the rules, the picture, the
// sounds and what is said. Works alone; the page only hands it a pen, a sound
// box and keys.
//   done({ naps }): called when the bed is over the pad and more is to come
import { jetAt, mowerAt, newWorld, openGate, step as stepWorld, tryAgain } from "./world.js";
import { BED, EDGE, FIELD } from "./field.js";
import { YARD } from "./yard.js";
import one from "../rounds/one.js";
import { afterHit, rowsOf } from "../rounds/text.js";
import { drawBark, drawFeed, drawHose, drawMower, drawRoute, drawSnake, drawSprinkler } from "./art.js";
import { drawGate, drawGround, drawPad, drawSign, drawWall, GATE, yOf } from "./ground.js";
import { createMusic, SOUNDS } from "./sounds.js";
import { CONTROLS } from "./controls.js";
import { createBedArt } from "../shared/bedart.js";
import { INK } from "../shared/colors.js";
import { STEP } from "../shared/clock.js";
import { createHints, told, wayOf } from "../shared/controls.js";
import { write, textWidth } from "../shared/font.js";
import { createLift } from "../shared/lift.js";
import { createShards } from "../shared/shards.js";
import { drawStars } from "../shared/space.js";
import { viewOf } from "../shared/view.js";
import { besideField, card, corners, dark, DIM, evenRows, inkOf, LEAST, numbers, pulse, ring, sitStay, topButtons, topWide, verdict } from "../shared/words.js";

// What it was, in plain words, and then the rest. The first one also helps.
const OUCH = {
  sprinkler: ["A SPRINKLER", "BELOW IT, IT CAN'T REACH YOU.", "THE CONE BRAKES. IT DOESN'T KEEP YOU DRY."],
  snake: ["A SNAKE", "BARK, AND IT LEAVES."],
  mower: ["A LAWNMOWER", "IT NEVER LEAVES ITS STRIPE."],
};
const READ = 1; // seconds before a bark can open the gate
const SWING = 0.7; // seconds the gate takes
const mix = (a, b, k) => a + (b - a) * k;

// yard: what guards the lawn, from yard.js or mixed (mix.js)
export function createLawn({ pen, sound, feel, alone, done, round = one, yard = YARD }) {
  let world = newWorld(feel, { yard }), state = "title", since = 0, time = 0, gone = 0, shake = 0, gate = 0, lift = 0, beaten = 0, near = 0; // gate: how far it has opened; near: how much the grass leans
  let floats = [], said = null, ouch = null, culprit = null, aim = null, handed = false, left = 0, what = "", hosed = false, snubbed = false, braked = 0;
  const had = {}, did = { snakes: 0, drives: 0, hose: 0 }, turns = new Map(), bed = createBedArt({ y: BED.y, gaze: 1 }), shards = createShards(), thumb = createLift(), music = createMusic(sound), hints = createHints(CONTROLS);

  const lawn = {
    calm: false, touch: false, pad: false, buttons: [],
    get hints() { return hints.left; }, // what still has to be told
    get state() { return state; },
    get world() { return world; },
    get did() { return did; }, // for whoever looks back on it later
    get news() {
      return { title: "The front lawn of the base. Press Space to start.", pause: "Paused.", won: "Past the lawn. The landing pad is below.", lost: "Only a dream. Press Space to try again." }[state]
        || (world.open ? `${yard.parts[world.part].name.toLowerCase()}` : "The gate is shut. Bark to have it opened.");
    },
  };
  const go = (name) => { state = name; since = 0; };
  const say = (text, size = 15, life = 2.4) => { said = { text, size, life, age: 0 }; };
  const y = (at) => yOf(world.way, at);

  function begin(next) {
    world = next;
    shards.clear();
    turns.clear();
    floats = [];
    ouch = culprit = aim = said = null;
    handed = false;
    thumb.begin();
    gate = world.open ? 1 : 0;
    near = 0;
    beaten = Math.floor(world.beat);
    hints.rest();
    go("play");
  }
  // Coming from the wave (naps) there was no title to read, so the gate stays
  // shut until someone barks at it.
  lawn.start = ({ naps } = {}) => {
    begin(newWorld(feel, { naps, yard, open: false }));
    left = 0;
    music.restart();
    if (naps === undefined) opened(); // the title did the waiting
  };
  function opened() {
    openGate(world);
    SOUNDS.gate(sound);
    say(yard.parts[0].name);
  }
  lawn.go = () => {
    if (state === "title") lawn.start();
    else if (state === "won" && alone && since > 0.8) lawn.start();
    else if (state === "lost" && since > 0.35) { begin(tryAgain(world)); say(yard.parts[world.part].name); }
  };

  lawn.step = (input) => {
    if (state !== "play") return;
    const view = viewOf(pen.width, pen.height);
    let to = null, { jump: bark, down: cone } = input;
    if (input.at !== null) to = view.x + (input.at - 0.5) * pen.width / view.scale;
    if (lawn.touch) {
      // A thumb steers, a tap barks, and lifting the thumb is the cone, as in
      // the wave.
      if (input.finger) { aim = Math.max(EDGE, Math.min(FIELD.w - EDGE, (aim ?? world.bed.x) + input.drag * 1.35 / view.scale)); to = aim; } else aim = null;
      bark = input.taps > 0;
      cone = thumb.cone(input);
    }
    stepWorld(world, { x: input.x, to, bark, cone });
    for (const e of world.events) happened(e);
    world.events.length = 0;
    const pressed = hints.use(input, { bark, cone: world.cone.up });
    if (!world.open && pressed.includes("bark") && world.t > READ) { opened(); thumb.begin(); }
    if (world.nap <= 0) culprit = null;
    if (world.open && world.cone.up) braked += STEP;
    heard();
  };

  // The rhythm, for those who listen: whatever is in the picture is on the beat.
  function heard() {
    const beat = Math.floor(world.beat);
    if (beat === beaten || world.phase !== "on") return;
    beaten = beat;
    const pan = (x) => (x - FIELD.w / 2) / 300;
    for (const j of world.jets) {
      if (y(j.at) > FIELD.h + 120 || y(j.at) < 60) continue;
      if (j.kind === "sweep") SOUNDS.turns(sound, pan(jetAt(j, world.beat).x2));
      else if (((beat + j.from) % j.round + j.round) % j.round === 0) SOUNDS.burst(sound, pan(j.x));
    }
  }

  function happened(e) {
    SOUNDS[e.type]?.(sound, (e.x - FIELD.w / 2) / 300);
    const it = e.more;
    if (e.type === "bark") {
      bed.bark();
      const near = (x, at, far) => Math.hypot(x - e.x, at - e.at) < far;
      const h = yard.hoses.find((q) => q.at > e.at + 80 && near(q.x, q.at, 230));
      if (h && !hosed && !yard.acts) {
        hosed = true;
        did.hose++;
        floats.push({ x: h.x, at: h.at - 26, text: "JUST A HOSE.", age: -0.3 });
      }
      const m = world.mowers.map((q) => mowerAt(q, world.beat)).find((q) => near(q.x, q.at, 240));
      if (m && !snubbed && !yard.acts) { snubbed = true; floats.push({ x: m.x, at: m.at + 34, text: "MOWERS CAN'T HEAR YOU.", age: -0.3 }); }
    } else if (e.type === "gone") {
      did.snakes++;
      floats.push({ x: e.x, at: e.at - 24, text: round.lawn.parting[left++ % round.lawn.parting.length], age: 0 });
    } else if (e.type === "part") say(it.name);
    // What they do to each other, each time in a few words.
    else if (e.type === "stall") notes(e.x, e.at + 40, ["TOO WET TO MOW.", ...(round.lawn.stalled || [])]);
    else if (e.type === "dry") notes((e.x + it.jet.x) / 2, it.jet.hose[1][1] + 20, ["IT'S ON THE HOSE.", ...(round.lawn.kinked || [])]);
    else if (e.type === "drive") { did.drives++; floats = floats.filter((f) => Math.abs(f.at - e.at) > 80); notes(e.x, e.at - 30, round.lawn.drives || ["THE SNAKE IS DRIVING."]); }
    else if (e.type === "hit") {
      shards.burst(pen.catchLines(() => bed.draw(pen, world.bed.x, time, { burn: 0 })), e.x, BED.y - 10, { force: 150, life: 1.2 });
      had[it.by] = (had[it.by] || 0) + 1;
      ouch = { lines: afterHit(round, it.by, OUCH[it.by], had[it.by]), age: 0 };
      [what] = ouch.lines;
      culprit = it;
      if (!lawn.calm) shake = 5;
    } else if (e.type === "wake") {
      floats.push({ x: e.x, at: e.at - 70, text: "ONLY A DREAM.", age: 0 });
    } else if (e.type === "home") { said = null; say(round.lawn.leans, 15, 3); }
    else if (e.type === "won" || e.type === "lost") { ouch = null; if (e.type === "lost") said = null; go(e.type); }
  }

  // The first text the first time, then the others in turn.
  const noted = new Map();
  function notes(x, at, texts) {
    const n = noted.get(texts[0]) || 0;
    noted.set(texts[0], n + 1);
    floats.push({ x, at, text: texts[n % texts.length], age: 0 });
  }

  lawn.draw = (k, dt) => {
    const moving = state !== "pause", w = pen.width, h = pen.height, still = world.nap > 0;
    if (moving) {
      time += still ? dt * 0.15 : dt;
      since += dt;
      shards.step(dt);
      shake = Math.max(0, shake - dt * 12);
      if (world.open && state !== "title") gate = Math.min(1, gate + dt / SWING);
      // In front of the gate there is nothing to brake: the cone only lifts.
      lift += ((world.open || !world.cone.up ? 0 : 22) - lift) * (1 - Math.exp(-6 * dt));
      gone += (lawn.calm ? 4 : 10) * dt + world.v * dt * 0.35;
    }
    pen.calm = lawn.calm;
    const view = viewOf(w, h);
    pen.weight = Math.max(0.85, Math.min(1.7, view.scale * 0.95));
    pen.begin({ x: view.x + Math.sin(time * 41) * shake, y: view.y + Math.cos(time * 33) * shake, scale: view.scale });
    const top = view.y - h / 2 / view.scale, bottom = view.y + h / 2 / view.scale;
    pen.at(view.x - w / 2 / view.scale, top, { size: 1 / view.scale }, () => drawStars(pen, { gone: -gone, streak: 0, many: 110 }));
    // Past the mowers it leans toward the bed.
    near += ((world.phase === "on" ? 0 : 1) - near) * (1 - Math.exp(-1.2 * (moving ? dt : 0)));
    drawGround(pen, { way: world.way, top, bottom, time, to: { x: world.bed.x, y: BED.y, much: near * 0.7 } });

    const { beat } = world, seen = (at, more = 60) => y(at) > top - more && y(at) < bottom + more;
    drawWall(pen, world.way, { bottom, time, sign: rowsOf(round, "lawn.knocks") });
    if (seen(yard.pad)) drawPad(pen, FIELD.w / 2, y(yard.pad));
    for (const m of world.mowers) if (!m.out && m.route.some(([, at]) => seen(at, 400))) drawRoute(pen, m, { yOf: y, beat });
    for (const s of yard.hoses) if (seen(s.at)) drawHose(pen, s.x, y(s.at));
    for (const s of yard.signs) if (seen(s.at)) drawSign(pen, s.x, y(s.at), rowsOf(round, s.text), { touch: lawn.touch });
    if (seen(GATE)) drawGate(pen, world.way, gate * gate * (3 - 2 * gate));
    for (const j of world.jets) if (j.hose && seen(j.at, 120)) drawFeed(pen, j, { yOf: y, beat, time, by: j.dry > beat && world.mowers.map((m) => mowerAt(m, beat)).find((n) => n.at < j.hose[0][1] + 90 && n.at > j.hose[0][1] && Math.abs(n.at - j.hose[1][1]) < 20) });
    for (const m of world.mowers) {
      const n = mowerAt(m, beat);
      if (!turns.has(m)) turns.set(m, n.turn);
      const was = turns.get(m), by = Math.atan2(Math.sin(n.turn - was), Math.cos(n.turn - was));
      turns.set(m, was + by * (1 - Math.exp(-14 * (moving ? dt : 0))));
      if (seen(n.at)) drawMower(pen, m, { yOf: y, beat, time, turn: turns.get(m) });
    }
    for (const s of world.snakes) if (seen(s.at)) drawSnake(pen, s, { y: y(s.at), time, sees: Math.atan2(world.way - s.at, world.bed.x - s.x) });
    for (const j of world.jets) if (seen(j.at, j.kind === "sweep" ? j.far : 60)) drawSprinkler(pen, j, { y: y(j.at), beat, time });
    if (world.bark) drawBark(pen, { x: world.bark.x, y: y(world.bark.at) - 8, far: world.bark.far, most: feel.barkFar });
    lesson();
    for (const f of floats) {
      f.age += moving ? dt : 0;
      if (f.age < 0) continue;
      const size = Math.max(9.5, LEAST / view.scale), half = textWidth(f.text, size) / 2 + 8, fx = Math.max(half, Math.min(FIELD.w - half, f.x)), fy = y(f.at) - f.age * 12;
      dark(pen, fx - half + 2, fy - size * 0.85, half * 2 - 4, size * 1.7);
      write(pen, f.text, fx, fy, size, INK.ice, { light: Math.min(1, (2 - f.age) * 2), width: 1.2 });
    }
    floats = floats.filter((f) => f.age < 2);

    if (!still) {
      if (moving) bed.update(dt, { v: (world.bed.x - world.bed.px) * 120, up: world.cone.up });
      const x = mix(world.bed.px, world.bed.x, moving ? k : 1), rest = state === "play" && world.grace > 0;
      const by = BED.y - lift + (world.open ? 0 : Math.sin(time * 2) * 3);
      // Its shadow, for how near the ground is.
      if (state !== "lost") { const p = []; for (let i = 0; i <= 18; i++) p.push(x + Math.cos(i / 18 * 6.283) * 30, BED.y + 26 + Math.sin(i / 18 * 6.283) * 5); for (let i = 0; i + 3 < p.length; i += 4) pen.line(p[i], p[i + 1], p[i + 2], p[i + 3], INK.rock, 1.2, 0.8); }
      bed.draw(pen, x, time, { burn: state === "lost" ? 0.2 : world.cone.up ? 0.25 : 0.6, y: by, light: rest ? 0.55 : 1 });
      // Just awake: nothing can happen yet, and a ring says for how much longer.
      if (rest) ring(pen, x, BED.y - 12, 34 + world.grace * 8, INK.helmet, 0.6, 1.2, 24);
      if (world.cone.up && world.open && !lawn.calm) for (const s of [-1, 0, 1]) pen.line(x + s * 22, by - 62 - ((time * 60 + s * 9) % 16), x + s * 22, by - 70 - ((time * 60 + s * 9) % 16), INK.helmet, 1, 0.6);
    }
    shards.draw(pen);
    if (culprit) accuse(culprit);

    pen.toScreen();
    words(view, dt, moving);
    pen.end(dt);
    music.tick(false);
    if (state === "won" && !alone && !handed) { handed = true; done({ naps: world.naps }); }
  };

  // Beside the first of each kind: what helps, for whoever hasn't done it yet.
  function lesson() {
    // Whoever is in a later round has seen them all.
    if (!world.open || state !== "play" || yard.acts) return;
    const way = wayOf(lawn), key = (does) => CONTROLS.find((c) => c.does === does)[way], firstSnake = yard.things.find((t) => t.kind === "lie"), firstMower = yard.things.find((t) => t.kind === "mower");
    const rows = (at, list) => {
      const size = Math.max(10, LEAST / viewOf(pen.width, pen.height).scale);
      if (y(at) < 0 || y(at) > FIELD.h + 60) return;
      // Not wider than the lawn: beside it, on a low screen, are the controls.
      list.flatMap((t) => evenRows(t, size, FIELD.w - 12)).forEach((t, i) => {
        const half = textWidth(t, size) / 2 + 6, ty = y(at) + i * size * 1.75;
        dark(pen, FIELD.w / 2 - half, ty - size * 0.85, half * 2, size * 1.7);
        write(pen, t, FIELD.w / 2, ty, size, i ? INK.white : INK.gold, { width: 1.3 });
      });
    };
    // On a touch screen the cone goes on by itself, so once is not enough.
    if (braked < 0.6) rows(yard.things[0].at + 32, [`${key("cone")}:`, "THE CONE BRAKES. WAIT FOR A GAP."]);
    if (!left && world.snakes.some((s) => s.from === firstSnake)) rows(firstSnake.at + 30, ["A SNAKE. IT LEAVES WHEN YOU BARK.", `${key("bark")}: BARK`]);
    rows(firstMower.route[0][1] - 420, ["MOWERS CAN'T HEAR YOU.", "THEY STAY ON THEIR STRIPES."]);
  }

  // Corners around what did it, for as long as the nap lasts.
  function accuse({ by, thing }) {
    if (by === "mower") { const n = mowerAt(thing, world.beat); return corners(pen, n.x - 28, y(n.at) - 28, n.x + 28, y(n.at) + 28); }
    const half = thing.half || 0;
    corners(pen, thing.x - half - 28, y(thing.at) - 26, thing.x + half + 28, y(thing.at) + 26);
  }

  // How far it is, at the side, where there is room.
  function map(small, side) {
    if (side < 190) return;
    const t = pen.height * 0.24, b = pen.height * 0.8, x = 30, size = Math.max(LEAST, 12 * small), at = (v) => mix(t, b, Math.min(1, v / yard.pad));
    pen.line(x, t, x, b, INK.rock, 1.3, 0.8);
    yard.parts.forEach(({ name, at: from }, i) => {
      const on = i === world.part && world.open, rows = name.split(/(?<=\.) /);
      pen.line(x - 5, at(from), x + 5, at(from), INK.ice, 1.3, 0.8);
      write(pen, rows[0], x + 16, at(from), size, on ? INK.white : INK.ice, { align: -1, light: on ? 1 : DIM });
    });
    write(pen, "THE DOOR", x + 16, b, size, INK.gold, { align: -1, light: 0.8 });
    pen.path([x - 6, b - 4, x + 6, b - 4, x + 6, b + 4, x - 6, b + 4], INK.gold, 1.3, 0.9, true);
    const now = at(world.way);
    pen.path([x - 14, now - 5, x - 5, now, x - 14, now + 5], INK.white, 1.8, 1);
  }

  function words(view, dt, moving) {
    const w = pen.width, h = pen.height, small = Math.min(1, w / 700, h / 460), touch = lawn.touch, way = wayOf(lawn);
    const middle = (v) => h / 2 + (v - view.y) * view.scale;
    lawn.buttons = [];
    if (state === "title") {
      const lines = [
        ["THE FRONT LAWN", 34, 0, INK.white],
        [round.lawn.guard, 15, 8, INK.his],
        [touch ? "TAP TO GO DOWN" : "SPACE OR A CLICK: GO DOWN", 20, 22, INK.gold, pulse(time, lawn.calm)],
        ...CONTROLS.map((c, i) => [told(c, way), 14, i ? 0 : 10, INK.ice, 0.9]),
      ];
      card(pen, lines, middle(370));
      if (touch) topButtons(pen, sound.muted);
      return;
    }
    numbers(pen, [`NAPS LEFT ${world.naps}`], small, sound.muted);
    // On a small screen the last card needs the place.
    if (state !== "lost" || small === 1) map(small, (w - FIELD.w * view.scale) / 2);

    const rows = hints.show(moving ? dt : 0);
    if (state === "play" && !world.open) {
      card(pen, [
        ["THE FRONT LAWN", 28, 0, INK.white],
        [round.lawn.guard, 15, 6, INK.his],
        ...hints.rows.map((c, i) => [told(c, way), 15, i ? 2 : 20, INK.ice, c.done ? DIM : 1]),
        ["BARK TO OPEN THE GATE", 20, 20, INK.gold, world.t > READ ? pulse(time, lawn.calm) : DIM],
      ], middle(370));
    } else if (state === "play" && !(ouch && view.low)) besideField(pen, rows, { view, way, small, field: FIELD.w + 60, ...(view.tall ? { low: h * 0.13 + 36 } : {}) });
    // On a phone held upright all the words are above the bed: what lies ahead
    // comes up from below.
    if (said && !ouch) {
      said.age += moving ? dt : 0;
      const light = Math.min(1, said.age * 8, (said.life - said.age) * 3);
      if (light > 0) card(pen, [[said.text, said.size, 0, inkOf(said.text), light]], h * (view.tall ? 0.13 : 0.04), { back: true, wide: topWide(pen, touch) });
      else if (said.age > 1) said = null;
    }
    if (ouch) {
      ouch.age += moving ? dt : 0;
      const light = Math.min(1, ouch.age * 10, (2.2 - ouch.age) * 3);
      if (light > 0) verdict(pen, ouch.lines, h * (view.tall ? 0.15 : view.low ? 0.9 : 0.05), small, light, undefined, topWide(pen, touch) - 4); else if (ouch.age > 1) ouch = null;
    }
    const key = touch ? "TAP" : "SPACE";
    if (state === "won" && alone) card(pen, [["PAST THE LAWN.", 26, 0, INK.white], [`${key}: AGAIN`, 14, 12, INK.ice]], middle(420));
    if (state === "lost") card(pen, [
      ["SOUND ASLEEP.", 44, 0, INK.gold],
      [`${what}, AND NO NAPS LEFT.`, 15, 14, INK.white],
      [round.lawn.lost, 14, 4, INK.his],
      [`${key}: WAKE UP`, 16, 18, INK.ice],
    ], h * 0.55, { back: true });
    if (touch) topButtons(pen, sound.muted);
    if (state === "pause") lawn.buttons = sitStay(pen, CONTROLS, way, sound.muted);
  }

  lawn.tell = (text) => say(text, 16, 1.4);
  lawn.pause = () => { if (state === "play") { go("pause"); sound.pause(); } };
  lawn.resume = () => { if (state === "pause") { state = "play"; aim = null; world.barked = true; hints.rest(); sound.resume(); } };
  return lawn;
}
