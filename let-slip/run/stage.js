// The run as something one can play: the rules, the picture, the sounds and
// what is said. Works alone; the page only hands it a pen, a sound box and keys.
//   done({}): called when the round is won and the next one is to begin
//   score: bases in a row (../score.js), if anybody counts; shown: on the cards,
//   too; tail: the round goes
//   on right after the bang, without a card
import { newWorld, step as stepWorld, STEP, backToSwitch, dogClock, NAP, DOG_YEARS } from "./world.js";
import { breaksAfter, DEEP, WAY } from "../race/fall.js";
import { buildScene, drawBack, drawSky, drawWalls, drawThings, drawFlaps, drawArrows, drawChair, drawFloors, drawLeft, drawOne, drawPrize } from "./scene.js";
import { harmIn } from "./things.js";
import { afterHit, textOf } from "../rounds/text.js";
import one from "../rounds/one.js";
import { kept } from "../score.js";
import { createSixtieths } from "../shared/clock.js";
import { createDogArt } from "../shared/dogart.js";
import { createShards } from "../shared/shards.js";
import { createMusic, SOUNDS } from "./sounds.js";
import { INK } from "../shared/colors.js";
import { createCamera, inPicture, scaleFor, thumbRoom } from "./camera.js";
import { DOG } from "./dog.js";
import { TILE } from "./map.js";
import { CONTROLS as ALWAYS, OFF_CHAIR, ON_CHAIR } from "./controls.js";
import { keyAt, pitchOf } from "./town.js";
import { drawShoe } from "../shared/shoe.js";
import { createHints, GO, SOUND, START, STAY, told, wayOf } from "../shared/controls.js";
import { write, textWidth } from "../shared/font.js";
import { thumbs } from "../shared/thumbs.js";
import { aside, card, cardBox, corners, dark, LEAST, numbers, pulse, sitStay, verdict } from "../shared/words.js";
import { scatter } from "../shared/scatter.js";
import { drawShip } from "../shared/ship.js";

// What it was, and what helps. After that, what he makes of it (in the round).
const OUCH = {
  robot: ["A ROBOT", "JUMP ON IT FROM ABOVE."],
  pot: ["A COFFEE POT", "JUMP ON THE LID TO SHUT IT."],
  coffee: ["HOT COFFEE", "THE POT SPITS AFTER IT RATTLES."],
  laser: ["A LASER", "FIRST A DOT, THEN A LINE, THEN THE BEAM."],
  vacuum: ["THE VACUUM", "YOU CAN RIDE ON TOP OF IT."],
  angry: ["AN ANGRY VACUUM", "IT SWALLOWED A COFFEE POT. SIT ON IT TO SHUT THE LID."],
  bath: ["A BATH", "JUMP OVER THE WATER."],
};
const GONE = 5.2; // seconds from the way out to what comes after the bang
const RESTED = 0; // seconds more for the way back, for each nap saved: none until there is a score
const mix = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const FLOWN = 3.2; // the same after the race, once he is in the air
const SENSIBLE = (s) => s > 5 && s < 1e6; // seconds a run may have taken
const RISE = 12; // how fast a remark goes up

//   onward: makes the race, for a base that is left that way (base.leave)
//   from: "door" or "hose", to try just the end of that base
export function createRun({ pen, sound, base, feel, alone, done, round = one, number = 1, score = null, shown = false, tail = false, onward = null, from = null }) {
  const CONTROLS = Object.values(base.things).some((t) => t.kind === "chair") ? [...ALWAYS, ON_CHAIR, OFF_CHAIR] : ALWAYS;
  let world = newWorld(base, feel), rested = 0;
  const scene = buildScene(base, world.map, round);
  const art = createDogArt(), shards = createShards(), music = createMusic(sound), hints = createHints(CONTROLS);
  const cam = createCamera(world.dog.x, world.dog.y);
  const had = {}; // how often each thing has got the dog
  let state = "title", time = 0, since = 0, said = null, floats = [], gather = 0, paws = 0, ticked = 0, ending = null, ouch = null, culprit = null;
  // What he did here, for whoever looks back on it later. A bang takes back what
  // was only dreamed: robots stand up again.
  const did = { robots: 0, finds: [] };
  let race = null; // the race he is in on the way out; what comes after it is still its picture
  const racing = () => race && state === "play";
  let mind = null, seen = new Set(), voices = 0, quiet = 0, broken = 0; // mind: what he has just noticed; quiet: until the bag speaks again
  let steer = 0, awed = 0, before = 0, skid = 0, rolled = 0, sat = false, talk = null, then = null;
  const sixtieths = createSixtieths(), keysDown = new Map(); // which key of the piano each of them stands on

  const run = {
    calm: false, touch: false, pad: false, buttons: [],
    get hints() { return racing() ? race.hints : hints.left; }, // what still has to be told
    get state() { return racing() ? (race.state === "pause" ? "pause" : "play") : state; },
    get race() { return race; },
    get world() { return world; },
    get cam() { return cam; },
    get did() { return did; },
  };

  const say = (text, size = 26, life = 2.4, back = !!base.cloth) => { said = { text, size, age: 0, life, back }; };
  const go = (name) => { state = name; since = 0; };
  // Long enough to read it while running.
  //   keep: nothing else he notices takes its place
  const notice = (what, keep = false) => { const text = textOf(round, what); if (text) mind = { text, keep, age: 0, held: 0, life: 1.4 + text.length * 0.05 }; };

  function begin(next) {
    race = null;
    world = next;
    // Nothing is thrown at him from where he can't see it.
    world.sees = (t) => inPicture(cam, pen.width, pen.height, t);
    shards.clear();
    floats = [];
    said = null;
    mind = null;
    ouch = null;
    culprit = null;
    ending = null;
    talk = then = null;
    keysDown.clear();
    gather = 0;
    ticked = 0;
    cam.ground = world.dog.y;
    hints.rest();
    go("play");
  }
  // naps: what was not needed on the way here (see RESTED).
  run.start = ({ naps } = {}) => {
    if (naps !== undefined) rested = naps * RESTED;
    seen = new Set();
    Object.assign(did, { robots: 0, finds: [] });
    begin(newWorld(rested ? { ...base, countdown: base.countdown + rested } : base, feel));
    music.restart();
    if (from === "door" && base.leave) {
      Object.assign(world.dog, { x: 27.6 * TILE, px: 27.6 * TILE, face: -1 });
      Object.assign(world, { phase: "out", left: base.countdown * 0.6, bed: world.things.find((t) => t.kind === "bed" && t.x > 28 * TILE && t.y === world.dog.y) || world.bed });
    } else if (from === "hose" && onward) { race = onward(); race.start({ late: true, adrift: round.vacuum.adrift }); }
  };

  // The one button that means "go on", whatever that is just now.
  run.go = () => {
    if (racing()) return;
    if (state === "title") run.start();
    else if (state === "won" && tail && !alone) return; // it goes on by itself
    else if (state === "won" && since > 0.6) { if (alone) run.start(); else done({}); }
    else if (state === "lost" && since > 0.35) { did.robots = before; begin(backToSwitch(world)); }
  };

  // One step of the rules.
  run.step = (input) => {
    if (race) return rolls(input);
    if (state !== "play") return;
    steer = input.x;
    stepWorld(world, input);
    hints.use(input, input);
    for (const e of world.events) happened(e);
    world.events.length = 0;
    if (world.nap <= 0) culprit = null;
    if (world.phase === "out" && Math.ceil(world.left) !== ticked) {
      ticked = Math.ceil(world.left);
      SOUNDS.tick(sound, ticked);
    }
    look();
    if (base.piano) for (const t of [world.dog, ...world.things]) play(t);
    if (then && (then.left -= STEP) <= 0) { notice(then.what, true); then = null; }
  };

  // Down the hose, up to the cushion, and away with it. Only the last words are this
  // one's again.
  function rolls(input) {
    race.step(input);
    if (state !== "play" || !race.gone) return;
    world.t += race.world.t;
    world.naps += race.world.naps;
    finish("won");
  }

  // A few steps too early it blows up, and all of it falls into the hose. The race has
  // places of its own: s grows to the left from at.x, and down is down from at.y.
  function falls() {
    const { dog, ship } = world, at = { x: dog.x + 40 - WAY, y: ship.y + DEEP }, there = (x, y) => ({ s: at.x - x, y: y - at.y });
    const clock = world.left, [dx, dy] = base.door;
    sound.hush?.();
    blow([drawThings, drawFlaps, drawFloors].flatMap((draw) => pen.catchLines(() => draw(pen, ...(draw === drawThings ? [world, 1, time, run.calm] : [scene, world, time])))), (x, y) => (y > ship.y - 4 ? breaksAfter(dx * TILE - x, run.calm) : 0));
    said = mind = ouch = null;
    floats = [];
    race = onward();
    race.calm = run.calm;
    race.start({ adrift: round.vacuum.adrift, falls: {
      art,
      places: { dog: { ...there(dog.x, dog.y), v: -dog.vx, vy: dog.vy }, bed: there(ship.x, ship.y), door: there(dx * TILE, dy * TILE) },
      cam: { x: cam.x - at.x, y: cam.y - at.y, scale: cam.scale },
      behind(pen, dt, view, light) {
        time += dt;
        shards.step(dt);
        pen.at(-at.x, -at.y, {}, () => { pen.faint(light, () => drawSky(pen, scene, { x: view.x + at.x, y: view.y + at.y }, time, { calm: run.calm, gone: true })); shards.draw(pen); });
      },
      over(pen, dt, light) { pen.faint(light, () => countdown(clock, round.race.early)); },
    } });
  }

  // Whoever moves over the piano plays it.
  function play(t) {
    if (t !== world.dog && !["chair", "robot", "vacuum"].includes(t.kind)) return;
    const key = t.broken || t === world.dog && !t.grounded || t.on ? null : keyAt(base, t.x, t.y);
    if (key === (keysDown.get(t) ?? null)) return;
    keysDown.set(t, key);
    const near = nearness(t.x, t.y), mine = t === world.dog || world.dog.ride === t;
    if (key !== null && near > 0.05) SOUNDS.key(sound, mine ? 1 : near * 0.3, (t.x - cam.x) / 500, pitchOf(base, key));
  }

  // What he notices on the way in, and who is heard from inside a vacuum.
  function look() {
    if (world.phase !== "in" && world.phase !== "out" || world.nap > 0) return;
    const { dog } = world, c = dog.x / TILE, r = (dog.y - 1) / TILE, riding = dog.ride?.kind === "vacuum";
    if (world.phase === "in" && !mind?.keep && !then) for (const n of base.notices || []) {
      const [left, top, right, bottom] = n.at;
      if (seen.has(n) || !(n.riding && riding) && (c < left || c > right || r < top || r > bottom)) continue;
      seen.add(n);
      notice(n.say);
    }
    quiet = Math.max(0, quiet - STEP);
    const bag = quiet ? null : world.things.find((t) => t.kind === "vacuum" && Math.abs(t.x - dog.x) < 170 && Math.abs(t.y - dog.y) < 90);
    if (!bag) return;
    quiet = 3.2;
    const said = bag.angry && round.vacuum.hot || round.vacuum.bag;
    floats.push({ on: bag, up: dog.ride === bag ? 96 : 78, text: said[voices++ % said.length], ink: INK.vacuum, age: 0 });
  }

  const nearness = (x, y) => Math.max(0, 1 - Math.hypot(x - cam.x, (y - cam.y) * 1.4) / 620);

  function happened(e) {
    const near = nearness(e.x, e.y);
    if (e.type === "land") {
      art.landed(e.more);
      if (e.more < 90) return;
      for (let i = 0; i < (e.more > 250 ? 6 : 3); i++) {
        const s = i % 2 ? 1 : -1, x = e.x + s * (12 + i * 3);
        shards.burst([{ ax: x, ay: e.y - 1, bx: x + s * 6, by: e.y - 2, ink: INK.rock, w: 1.1, light: 0.9 }], e.x, e.y + 8, { force: 60 + e.more / 8, vy: -20, life: 0.45 });
      }
    }
    SOUNDS[e.type]?.(sound, near, (e.x - cam.x) / 500, e.more);
    if (e.type === "jump") {
      // A little kick-off dust: a jump should show on the first picture.
      for (let i = 0; i < 4; i++) {
        const s = i % 2 ? 1 : -1, x = e.x + s * (8 + i * 3);
        shards.burst([{ ax: x, ay: e.y - 1, bx: x + s * 5, by: e.y - 1, ink: INK.rock, w: 1.1, light: 0.8 }], e.x, e.y + 8, { force: 70, vx: -world.dog.vx * 0.2, vy: -8, life: 0.32 });
      }
    }
    if (e.type === "break") {
      shards.burst(pen.catchLines(() => drawOne(pen, { ...e.more, broken: false }, time)), e.x, e.y - 10, { force: 210, vy: -90, life: 1.6 });
      float({ x: e.x, y: e.y - 70, text: round.dot.robots[broken++ % round.dot.robots.length], ink: INK.robot, age: 0 });
      did.robots++;
    } else if (e.type === "zap") {
      shards.burst(pen.catchLines(() => drawOne(pen, { ...e.more, broken: false }, time)), e.x, e.y - 10, { force: 170, vy: -60, life: 1.8 });
      if (near > 0.1) caption(e.x, e.y - 78, round.dot.zapped, INK.robot);
    } else if (e.type === "awe") {
      if (near > 0.1) caption(e.x, e.y - 84, round.dot.awe, INK.robot);
    } else if (e.type === "swallow") {
      shards.burst(pen.catchLines(() => drawOne(pen, e.more, time)), e.x, e.y - 8, { force: 40, vy: 20, life: 0.5 });
      float({ x: e.x, y: e.y - 70, text: "IT SWALLOWED THE POT.", ink: INK.pot, age: 0 });
      quiet = 2;
    } else if (e.type === "melt" && near > 0.1) {
      const l = [-14, -6, 5, 13].map((d) => ({ ax: e.x + d, ay: e.y - 2, bx: e.x + d + 4, by: e.y - 5, ink: INK.ice, w: 1.2, light: 0.9 }));
      shards.burst(l, e.x, e.y + 6, { force: 45, vy: -40, life: 0.5 });
    } else if (e.type === "bowl") {
      shards.burst(pen.catchLines(() => drawOne(pen, { ...e.more, broken: false }, time)), e.x, e.y - 10, { force: 260, vx: world.dog.vx * 0.7, vy: -150, life: 1.6 });
      float({ x: e.x, y: e.y - 70, text: round.dot.robots[broken++ % round.dot.robots.length], ink: INK.robot, age: 0 });
      did.robots++;
    } else if (e.type === "sits") {
      if (near > 0.1) caption(e.x, e.y - 118, round.dot.sits, INK.robot);
    } else if (e.type === "sit") {
      if (!sat) notice(`${run.touch ? "LEFT THUMB" : run.pad ? "LEFT STICK" : "LEFT OR RIGHT"} ROLLS IT. JUMP GETS HIM OFF.`, true);
      sat = true;
    } else if (e.type === "curb") {
      const s = Math.sign(e.x - world.dog.x) || 1;
      for (let i = 0; i < 4; i++) shards.burst([{ ax: e.x, ay: e.y - 4, bx: e.x + s * 5, by: e.y - 6 - i * 2, ink: INK.gold, w: 1.2, light: 0.9 }], e.x - s * 6, e.y, { force: 40 + e.more / 5, vy: -40, life: 0.4 });
    } else if (e.type === "met") {
      // The Director speaks first, then he makes something of it.
      talk = { lines: round.word.director || [], since: 0 };
      then = { what: "word.met", left: 2.3 };
      mind = null;
    } else if (e.type === "shut") {
      float({ x: e.x, y: e.y - 70, text: "LID ON.", ink: INK.pot, age: 0 });
    } else if (e.type === "splat" && near > 0.1) {
      const l = [-1, -0.4, 0.4, 1].map((d) => ({ ax: e.x + d * 3, ay: e.y - 2, bx: e.x + d * 9, by: e.y - 6, ink: INK.pot, w: 1.4, light: 1 }));
      shards.burst(l, e.x, e.y + 2, { force: 80, life: 0.5 });
    } else if (e.type === "hit") {
      shards.burst(pen.catchLines(() => art.draw(pen, e.x, e.y)), e.x, e.y - 25, { force: 190, vx: world.dog.vx * 0.3, life: 1.3 });
      const { by } = e.more;
      then = null;
      had[by] = (had[by] || 0) + 1;
      mind = null;
      // On the screen, not in the room: the picture moves on to the bed. And
      // below the floor, where it covers neither the eye nor a sign.
      ouch = { lines: afterHit(round, by, OUCH[by], had[by]), age: 0 };
      culprit = { ...e.more, x: e.x, y: e.y };
      if (!run.calm) cam.shake = 5;
    } else if (e.type === "wake") {
      gather = 0.32;
      cam.ground = e.y;
      if (world.naps === 1) float({ x: e.x, y: e.y - 76, text: "ONLY A DREAM.", ink: INK.helmet, age: 0 });
    } else if (e.type === "find") {
      did.finds.push(e.more.what);
      notice(e.more.say);
    } else if (e.type === "switch") {
      mind = null;
      before = did.robots;
      if (round.dot.bitten) then = { what: "dot.bitten", left: 0.7 };
      say("GOOD DOG.", 46, 2.2);
      if (!run.calm) cam.shake = 4;
    } else if (e.type === "leaves" && onward) {
      falls();
    } else if (e.type === "leaves") finish("won");
    else if (e.type === "won" || e.type === "lost") {
      finish(e.type);
    }
  }

  // A remark where another one still hangs goes above it.
  const float = (f) => {
    const wide = (t) => textWidth(t.text, 13) / 2 + 6;
    for (const g of floats.filter((g) => !g.on).sort((a, b) => b.y - a.y)) { const now = g.y - g.age * RISE; if (Math.abs(g.x - f.x) < wide(f) + wide(g) && Math.abs(now - f.y) < 18) f.y = now - 18; }
    floats.push(f);
  };
  const caption = (x, y, texts, ink) => { if (texts) float({ x, y, text: texts[awed++ % texts.length], ink, age: 0 }); };

  function finish(how) {
    const total = world.spent + world.t;
    ending = { blown: false, total, best: false, x: world.dog.x, y: world.dog.y };
    if (score && !alone) { if (how === "won") ending.most = score.won(); else ending.row = score.lost(); ending.score = shown; }
    if (how === "won" && !from) {
      try {
        const keep = number > 1 ? `let-slip.best.${number}` : "let-slip.best", best = kept(() => localStorage, keep, SENSIBLE) ?? Infinity;
        if (total < best) { localStorage.setItem(keep, String(total)); ending.best = true; }
      } catch { /* a private window keeps no scores */ }
    }
    said = mind = ouch = null;
    go(how);
  }

  //   more: other lines that go with it; wait: for burst()
  function blow(more = [], wait = null) {
    if (ending) ending.blown = true;
    SOUNDS.boom(sound);
    const halfW = pen.width / cam.scale / 2 + 80, halfH = pen.height / cam.scale / 2 + 80, lines = more.filter((l) => Math.abs(l.ax - cam.x) < halfW && Math.abs(l.ay - cam.y) < halfH);
    for (const w of [...scene.walls, ...scene.hatch]) {
      const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), n = Math.max(1, Math.round(len / 40));
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n;
        const l = { ax: mix(w.x1, w.x2, a), ay: mix(w.y1, w.y2, a), bx: mix(w.x1, w.x2, b), by: mix(w.y1, w.y2, b), ink: w.ink, w: 1.4, light: 1 };
        if (Math.abs(l.ax - cam.x) < halfW && Math.abs(l.ay - cam.y) < halfH) lines.push(l);
      }
    }
    // From where the reactor is: below and to the right, if the base doesn't say.
    const [bx, by] = base.blast || [160, 260];
    shards.burst(lines, cam.x + bx, cam.y + by, { force: run.calm ? 90 : 230, vy: -70, life: 4.5, most: 900, wait });
    if (!run.calm) cam.shake = 7;
  }

  function camera(dt) {
    const { dog } = world, h = pen.height, w = pen.width;
    cam.scale = scaleFor(w, h);
    pen.weight = Math.max(0.85, Math.min(1.7, cam.scale * 0.95));
    const low = thumbRoom(w, h) / cam.scale;
    let to;
    if (state === "title") {
      to = { x: world.ship.x, y: world.ship.y - h / cam.scale * 0.26 + low };
    } else if (state === "won") {
      to = { x: world.ship.x + 90 * (base.side || 1), y: world.ship.y - 90 - Math.min(lift(since), 170) + low };
    } else if (world.nap > 0 && world.nap < 0.33) {
      to = { x: world.bed.x, y: world.bed.y - 70 + low };
      cam.ahead = 0;
    } else {
      // Also for the first part of a nap: then the dog, and what it was, stay put.
      to = cam.follow(world, w, h, dt, run.calm);
    }
    cam.move(to, w, h, dt, world.nap > 0 ? 9 : 6, scene.map.w * TILE);
  }
  const lift = (t) => Math.max(0, t - 0.5) ** 2 * 190;

  run.draw = (k, dt) => {
    if (race) {
      Object.assign(race, { calm: run.calm, touch: run.touch, pad: run.pad, stick: run.stick });
      if (state === "won") {
        // His time is told over what is left to see of it.
        since += dt;
        race.above = hud;
        if (tail && !alone && since > FLOWN) { go("over"); race.above = null; race.draw(k, dt); return done({}); }
      }
      race.draw(k, dt);
      if (state === "play") run.buttons = race.buttons;
      return music.tick(race.state === "play" && !race.falling);
    }
    const { dog } = world, moving = state !== "pause";
    if (moving) { time += dt; since += dt; if (talk) talk.since += dt; }
    pen.calm = run.calm;
    if (moving) camera(dt);

    if ((state === "won" && since > 1.5 || state === "lost") && !ending.blown) blow();
    if (moving) shards.step(dt);
    if (state === "won" && tail && !alone && since > GONE) { go("over"); return done({}); }

    const x = mix(dog.px, dog.x, k), y = mix(dog.py, dog.y, k);
    const s = cam.shake;
    pen.begin({ x: cam.x + Math.sin(time * 41) * s, y: cam.y + Math.cos(time * 33) * s, scale: cam.scale });

    const gone = ending?.blown;
    drawBack(pen, scene, world, time, { calm: run.calm, touch: run.touch, gone });
    if (!gone) {
      drawWalls(pen, scene, time, run.calm);
      drawFloors(pen, scene, world, time);
      drawFlaps(pen, scene, world, time);
      if (world.phase === "out") drawArrows(pen, scene, time, run.calm);
    } else if (state === "won") drawLeft(pen, cam, since, pen.height / cam.scale * 0.36, time, round.vacuum.adrift);

    const flying = state === "won" ? lift(since) : 0, burn = state === "won" ? Math.min(1, since * 1.6) : 0;
    const ship = state !== "lost";
    if (ship) drawShip(pen, world, time, { lift: flying, burn });
    if (!gone) drawThings(pen, world, k, time, run.calm, talk);

    if (state === "title") {
      drawShip(pen, world, time, { asleep: true, front: true });
      snore();
    } else {
      if (state === "won") {
        art.update({ ...dog, vx: 0, vy: 0, grounded: true, x: world.ship.x, y: world.ship.y }, dt);
        art.draw(pen, world.ship.x + 4, world.ship.y - flying - 14);
      } else if (state === "lost") {
        // Unharmed, and swimming.
        art.update({ ...dog, vx: 0, vy: 0, grounded: false }, dt);
        pen.at(cam.x, cam.y + 30, { turn: Math.sin(since * 0.6) * 0.5, size: 1.5 }, () => art.draw(pen, 0, 25));
      } else if (world.nap <= 0) {
        if (moving) dress(dt);
        // On the chair he goes around with it.
        const seat = dog.ride?.rolls && !run.calm && Math.abs(dog.ride.vx) > 90 ? dog.ride : null, around = seat && Math.cos(seat.turn);
        if (gather > 0) gathering(x, y, dt);
        else if (seat) pen.at(x, y, { flip: (Math.sign(around) || 1) * Math.max(0.3, Math.abs(around)) }, () => art.draw(pen, 0, 0));
        else art.draw(pen, x, y);
      }
      if (ship) drawShip(pen, world, time, { lift: flying, front: true });
    }
    shards.draw(pen);
    if (culprit) accuse(culprit);
    for (const f of floats) {
      f.age += moving ? dt : 0;
      write(pen, f.text, f.on ? f.on.x : f.x, (f.on ? f.on.y - f.up : f.y) - f.age * RISE, 13, f.ink, { light: Math.min(1, (1.9 - f.age) * 2), width: 1.2 });
    }
    floats = floats.filter((f) => f.age < 1.9);

    pen.toScreen();
    hud(dt);
    pen.end(dt);

    music.tick(state === "play" && world.phase === "out");
    if (sound.on) hum(dt);
  };

  // The dog as drawn: where it looks, and whether its nose is in a wall.
  function dress(dt) {
    const { dog, map } = world;
    let look = null, best = 270;
    for (const t of world.things) {
      if (t.kind !== "laser" || t.phase === "fire") continue;
      const d = Math.hypot(t.end.x - dog.x, t.end.y - (dog.y - 40));
      const behind = (t.end.x - dog.x) * dog.face < -30;
      if (d < best && !behind) { best = d; look = t.end; }
    }
    let room = 0;
    const row = Math.floor((dog.y - 38) / TILE), nose = dog.x + dog.face * 40, col = Math.floor(nose / TILE);
    if (map.solid(col, row)) room = Math.min(18, Math.abs(nose - (dog.face > 0 ? col * TILE : (col + 1) * TILE)));
    // On ice he slides on still paws, unless he runs.
    const seated = !!dog.ride?.rolls, spins = seated && Math.abs(dog.ride.vx) > 90, slides = seated || dog.icy && dog.grounded && dog.vx * steer <= 0;
    art.update(slides ? { ...dog, vx: 0, face: spins ? 1 : dog.face } : dog, dt, { look: spins ? null : look, room });
    skid += slides && !seated && steer ? Math.abs(dog.vx) * dt : 0;
    if (skid > 9) { skid = 0; spray(dog); }
    // Paws on the floor.
    paws += dog.grounded && !slides ? Math.abs(dog.vx) * dt : 0;
    if (paws > 36) { paws = 0; SOUNDS.paw(sound); }
  }

  // Ice, off his paws, where he would rather go the other way.
  function spray({ x, y, vx }) {
    const s = Math.sign(vx);
    shards.burst([{ ax: x + s * 16, ay: y - 1, bx: x + s * 22, by: y - 4, ink: INK.ice, w: 1.1, light: 0.9 }], x + s * 8, y + 5, { force: 70, vx: vx * 0.4, vy: -30, life: 0.4 });
  }

  // Up from a nap: the lines find each other again.
  function gathering(x, y, dt) {
    gather = Math.max(0, gather - dt);
    const far = (gather / 0.32) ** 2;
    pen.catchLines(() => art.draw(pen, x, y)).forEach((l, i) => {
      const a = scatter(i) * Math.PI * 2, d = far * (40 + scatter(i + 50) * 70), ox = Math.cos(a) * d, oy = Math.sin(a) * d;
      pen.line(l.ax + ox, l.ay + oy, l.bx + ox, l.by + oy, l.ink, l.w, l.light * (1 - far * 0.6));
    });
  }

  // Corners around what did it, for as long as the nap lasts.
  function accuse({ by, thing, x, y }) {
    let box;
    if (by === "laser") {
      // Around the eye, and around the dot.
      for (const p of [thing, thing.end]) corners(pen, p.x - 20, p.y - 20, p.x + 20, p.y + 20);
      return;
    }
    if (by === "bath") box = [x - 46, y - 24, x + 46, y + 26];
    else if (by === "coffee" || by === "angry") box = [thing.x - 17, thing.y - 17, thing.x + 17, thing.y + 17];
    else box = [thing.x - thing.half - 14, thing.y - thing.tall - 14, thing.x + thing.half + 14, thing.y + 6];
    corners(pen, ...box);
  }
  function snore() {
    for (let i = 0; i < 3; i++) {
      const p = (time * 0.28 + i / 3) % 1;
      write(pen, "Z", world.ship.x - 6 + Math.sin(p * 6) * 6 + p * 16, world.ship.y - 62 - p * 40, 7 + p * 8, INK.helmet, { light: Math.min(1, (1 - p) * 1.6) });
    }
  }

  function hum(dt) {
    sound.loop("vacuum", { f: 118, low: 520 });
    let v = 0;
    if (state === "play") for (const t of world.things) if (t.kind === "vacuum") v = Math.max(v, nearness(t.x, t.y));
    sound.level("vacuum", v * v * 0.13);
    if (base.ice) {
      // Paws on ice hum, higher the faster he goes.
      sound.loop("ice", { f: 700, type: "triangle", low: 1600 });
      const { dog } = world, fast = state === "play" && world.nap <= 0 && dog.icy && dog.grounded ? Math.abs(dog.vx) / 345 : 0;
      sound.level("ice", fast * 0.035, 500 + fast * 500);
    }
    if (scene.chairs.length) {
      // Its castors rumble, and all of it whirls: higher the faster it goes, and
      // up and down with every turn.
      sound.loop("chair", { f: 62, low: 420 });
      sound.loop("whirl", { f: 300, type: "triangle", low: 2200 });
      const mine = world.dog.ride?.rolls ? world.dog.ride : null;
      let seat = mine, loud = mine ? 1 : 0;
      if (!mine) for (const t of world.things) if (t.kind === "chair" && nearness(t.x, t.y) * 0.5 > loud) { seat = t; loud = nearness(t.x, t.y) * 0.5; }
      const fast = state === "play" && world.nap <= 0 && seat ? Math.min(1, Math.abs(seat.vx) / feel.rollSpeed) : 0;
      sound.level("chair", fast * loud * 0.11, 48 + fast * 70);
      sound.level("whirl", fast ** 1.5 * loud * 0.055, (250 + fast * 640) * (1 + 0.09 * Math.sin(seat ? seat.turn : 0)));
      for (let n = sixtieths(dt); n > 0; n--) {
        rolled += fast * loud * feel.rollSpeed / 60;
        if (rolled > 34) { rolled = 0; SOUNDS.castor(sound, fast * loud); }
      }
    }
    sound.loop("reactor", { f: 55, type: "triangle", low: 300 });
    const r = world.reactor, out = world.phase === "out";
    sound.level("reactor", state === "play" ? (out ? 0.1 : nearness(r.x, r.y) * 0.16) : 0, out ? 55 + (1 - world.left / base.countdown) * 45 : 55);
  }

  const counted = (small) => numbers(pen, [`NAPS TAKEN ${world.naps}`, `FOUND ${world.found.length}/3`], small, sound.muted);

  // His naps, and what is left of the time: seven years at a time, once a second. Red and boxed near the end, never flashing.
  // Without room beside the naps it goes below them.
  function countdown(left, what = "LEFT, IN DOG YEARS") {
    const w = pen.width, small = Math.min(1, w / 700, pen.height / 460), below = counted(small);
    const late = left <= 10, ink = late ? INK.laser : INK.white, size = (late ? 46 : 38) * Math.max(small, 0.7);
    const less = Math.max(LEAST, 13 * small), half = textWidth(what, less) / 2 + 12;
    const y = (w / 2 - half < 160 ? below : 14) + size * 0.7, under = y + size * 0.5 + less * 1.3, box = [w / 2 - half, y - size * 0.75, half * 2, under - y + size * 0.75 + less];
    dark(pen, ...box);
    write(pen, dogClock(left), w / 2, y, size, ink, { width: 2.2 });
    write(pen, what, w / 2, under, less, late ? INK.white : INK.gold, { light: 0.95 });
    if (late) pen.path([box[0], box[1], box[0] + box[2], box[1], box[0] + box[2], box[1] + box[3], box[0], box[1] + box[3]], ink, 1.4, 0.9, true);
    return below;
  }

  function hud(dt) {
    const w = pen.width, h = pen.height, small = Math.min(1, w / 700, h / 460), way = wayOf(run), key = GO[way];
    run.buttons = [];
    if (state === "title") {
      card(pen, [
        ["LET SLIP THE DOG", 46, 0, INK.white],
        ...round.word.title.map((t, i) => [t, 15, i ? 0 : 14, INK.his]),
      ], h * 0.24);
      card(pen, [
        [run.touch ? "TAP TO WAKE JUKENZIE" : "SPACE WAKES JUKENZIE", 20, 0, INK.gold, pulse(time, run.calm)],
        ...CONTROLS.filter((c) => !c.aside).map((c, i) => [told(c, way), 12, i ? 0 : 8, INK.ice, 0.9]),
        [run.touch ? "" : `${told(SOUND, way)}    ${told(STAY, way)}`, 12, 0, INK.ice, 0.7],
      ], h * 0.9 - 8);
      return;
    }

    if (state === "over" || state === "won" && tail && !alone) {
      // Everything goes dark, and there is more to come.
      if (since > (race ? FLOWN : GONE) - 0.9 || state === "over") pen.patch([0, 0, w, 0, w, h, 0, h], [0, 0, 0], 1);
      return;
    }
    if (state === "won" || state === "lost") {
      if (state === "won") {
        const lines = [
          ["GOOD DOG.", 54, 0, INK.white],
          [round.word.won, 17, 12, INK.his],
          ...(ending.score ? [] : [[`TIME ${mmss(ending.total)}. IN DOG YEARS, ${mmss(ending.total * DOG_YEARS)}.`, 14, 14, INK.helmet]]),
          [`FOUND ${world.found.length} OF 3. NAPS TAKEN: ${world.naps}.`, 14, 0, INK.helmet],
          ...(ending.score ? [[ending.most ? `BASES IN A ROW: ${score.row}. NEVER BEFORE SO MANY.` : `BASES IN A ROW: ${score.row}. YOUR BEST: ${score.best}.`, 18, 6, INK.white]]
            : ending.best ? [["YOUR FASTEST YET.", 14, 0, INK.white]] : []),
          ...(round.word.reward ? [
            round.word.prize === "shoe" ? [(x, y, high) => drawShoe(pen, x - high * 0.2, y + high * 0.35, 1, INK.gold, { size: high / 22 }), 62, 20]
              : round.word.prize === "chair" ? [(x, y, high) => drawChair(pen, x, y, high, INK.gold, run.calm ? 0.5 : since * 1.6), 84, 20] : [(x, y, high) => drawPrize(pen, x, y, high, INK.gold), 52, 20],
            [round.word.reward, 15, 6, INK.gold],
            [round.word.rewarded, 15, 0, INK.his],
          ] : []),
          [alone ? `${key}: AGAIN` : `${key}: ON TO ROUND ${number + 1}`, 15, 14, INK.ice],
        ], middle = h * 0.4;
        // Past the end of the hose the others stand where the words would be: the picture
        // makes room for them while he flies away.
        const to = race?.makeRoom(cardBox(pen, lines, middle));
        if (since > 1.7) card(pen, lines, middle, { back: !!race, to });
      } else if (since > 0.3) {
        // Above him and below him.
        card(pen, [["KABOOM.", 58, 0, INK.gold], ["OUT OF TIME. JUKENZIE WAS ONLY DREAMING.", 16, 14, INK.white], [round.word.lost, 15, 0, INK.his]], h * (h > w ? 0.33 : 0.27));
        card(pen, [...(ending.score && ending.row ? [[`THAT WAS ${ending.row} IN A ROW. THE COUNT STARTS OVER, THE ROUND DOES NOT.`, 14, 0, INK.helmet]] : []), [base.dot ? `${key}: WAKE UP BY THE BIG DOT` : `${key}: WAKE UP BY THE REACTOR`, 15, ending.score && ending.row ? 10 : 0, INK.ice], ...(run.touch ? [] : [[told(START, way), 12, 0, INK.ice, 0.7]])], h / 2 + 105 * cam.scale + (ending.score && ending.row ? 26 : 0));
      }
      return;
    }

    const left = 18, below = world.phase === "out" ? countdown(world.left) : counted(small);
    const rows = hints.show(state === "pause" ? 0 : dt);
    // Whether words may lie there: a box on the screen, in the world's units.
    const free = (x, y, wide, high) => {
      const { view } = pen, at = (px, py) => [view.x + (px - w / 2) / view.scale, view.y + (py - h / 2) / view.scale];
      return !harmIn(world, [...at(x, y), ...at(x + wide, y + high)]);
    };

    // On a touch screen they are at the thumbs.
    if (!run.touch) rows.forEach((c, i) => {
      const text = told(c, way), size = Math.max(LEAST, 12 * small), y = below + 10 * small + i * size * 1.9;
      dark(pen, left - 8, y - size, textWidth(text, size) + 16, size * 2);
      write(pen, text, left, y, size, INK.white, { align: -1, light: c.light });
    });

    if (said && !ouch) {
      said.age += state === "pause" ? 0 : dt;
      const light = Math.min(1, said.age * 8, (said.life - said.age) * 3);
      if (light > 0) card(pen, [[said.text, said.size, 0, INK.white, light]], h * 0.33, { back: said.back });
      if (said.age > said.life) said = said.text === "GOOD DOG." ? { text: "NOW: OUT. FOLLOW THE ARROWS.", size: 20, age: 0, life: 2.6, back: said.back } : null;
    }
    if (ouch) {
      ouch.age += state === "pause" ? 0 : dt;
      const light = Math.min(1, ouch.age * 10, (2.6 - ouch.age) * 3), y = h * (thumbRoom(w, h) ? 0.68 : 0.84);
      // Up again, he must see what comes: from then on only where nothing is.
      if (light > 0) verdict(pen, ouch.lines, y, small, light, world.nap > 0 ? undefined : free); else if (ouch.age > 1) ouch = null;
    } else if (mind) {
      // In the floor he runs on. Where that is no place for words they wait a
      // little, and then he has forgotten about it.
      const light = Math.min(1, mind.age * 8 + 0.1, (mind.life - mind.age) * 3), y = h / 2 + (cam.ground + 22 - pen.view.y) * pen.view.scale;
      const shown = light > 0 && y < h - 40 && aside(pen, mind.text, y, small, light, free);
      if (state !== "pause") { if (shown) mind.age += dt; else mind.held += dt; }
      if (mind.age > mind.life || mind.held > 3) mind = null;
    }
    if (run.touch) thumbs(pen, { stick: run.stick, rows, free, muted: sound.muted });
    if (state === "pause") run.buttons = sitStay(pen, CONTROLS, way, sound.muted);
  }

  // For someone who can't see the picture: at least what is going on.
  Object.defineProperty(run, "news", { get: () => race?.news || ({
    title: "Jukenzie is asleep in the ship. Press Space to start.", pause: "Paused.",
    won: "Good dog. Jukenzie made it back to the ship.", lost: "Kaboom. Press Space to try again from the reactor.",
  })[state] || (world.phase === "out" ? "The reactor is off. Get back to the ship." : "Find the reactor.") });

  run.tell = (text) => (race ? race.tell(text) : say(text, 16, 1.4));
  // Once he has taken off there is nothing left to pause, though the race is still the picture.
  run.pause = () => { if (racing()) race.pause(); else if (state === "play") { go("pause"); sound.pause(); } };
  run.resume = () => { if (racing()) race.resume(); else if (state === "pause") { state = "play"; world.dog.held = true; hints.rest(); sound.resume(); } };
  return run;
}
