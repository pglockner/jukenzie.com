// The walk as something one can play: the rules, the picture, the sounds and what
// is said. Works alone; the page only hands it a pen, a sound box and keys.
//   next: the round that comes after it, or null for back to the title; done({}):
//   called to go on with that; asleep(): called once he is
import { newWorld, PIECE, step as stepWorld, STEP } from "./world.js";
import { BEDDED, FOLK, ground, HIS, HOME, PIANO, placeAt, SIGNS, slope, STREET_ENDS, WINDOW } from "./way.js";
import { drawFolk, drawHome, drawLawn, drawLeash, drawSign, drawStreet } from "./art.js";
import { createLullaby, playStep, SOUNDS } from "./sounds.js";
import { CONTROLS, NOTHING, NOTHING_TOUCH } from "./controls.js";
import { scaleFor } from "../run/camera.js";
import { INK } from "../shared/colors.js";
import { createHints, GO, SOUND, START, STAY, told, wayOf } from "../shared/controls.js";
import { createDogArt, drawAsleep } from "../shared/dogart.js";
import { textWidth, write } from "../shared/font.js";
import { drawShip } from "../shared/ship.js";
import { drawStars } from "../shared/space.js";
import { aside, card, cornerOf, dark, LEAST, ring, sitStay, topButtons } from "../shared/words.js";

const mix = (a, b, k) => a + (b - a) * k, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (rate, dt) => 1 - Math.exp(-rate * dt);
// When he sleeps, in seconds: the light goes on, somebody asks, he answers, both
// are gone, and one may go on.
const LAMP = 2.6, ASKS = 3.8, SAYS = 6.4, QUIET = 10.5, ON = 12;

export function createWalk({ pen, sound, feel, alone, done, next = 4, asleep = () => {} }) {
  let world = newWorld(feel), state = "title", time = 0, since = 0, mind = null, smelled = "", taps = 0, swish = 0, sniffs = 0, near = {}, seen = new Set(), handed = false, was = "play"; // was: what the pause goes back to
  const art = createDogArt(), hints = createHints(CONTROLS), lullaby = createLullaby(sound), cam = { x: 0, y: -70, scale: 1 };

  const walk = {
    calm: false, touch: false, pad: false, stick: null, buttons: [],
    get hints() { return hints.left; },
    get state() { return state; },
    get world() { return world; },
    get cam() { return cam; },
    get news() {
      return { title: "The walk. Press Space to begin.", pause: "Paused.", won: "Jukenzie is asleep on the lawn, at home." }[state]
        || (world.phase === "alone" ? "Jukenzie is alone among the stars." : "Jukenzie is on a walk. Nothing can go wrong here.");
    },
  };
  const notice = (text, life = 1.6 + text.length * 0.06) => { mind = { text, age: 0, life }; };

  walk.start = () => {
    world = newWorld(feel);
    mind = null;
    smelled = "";
    near = {};
    seen = new Set();
    handed = false;
    state = "play";
    since = 0;
    Object.assign(cam, { x: 0, y: -70 });
    lullaby.restart();
    hints.rest();
  };
  walk.go = () => {
    if (state === "title") walk.start();
    else if (state === "won" && world.since > ON && !handed) { if (alone) walk.start(); else { handed = true; done({}); } }
  };

  walk.step = (input) => {
    // The end goes on being looked at.
    if (state !== "play" && state !== "won") return;
    const sniff = !!(input.jump || input.down), on = world.phase === "walk";
    if (on) hints.use(input, { sniff });
    stepWorld(world, { x: input.x, sniff });
    for (const e of world.events) happened(e);
    world.events.length = 0;
    const { dog, phase } = world;
    if (phase === "alone" && world.since > 2.6 && !seen.has("bed")) { seen.add("bed"); notice(HIS.bed); }
    if (on) {
      if (dog.x > PIANO[0] - 30 && !seen.has("town")) { seen.add("town"); notice(HIS.town); }
      for (const f of FOLK) if (Math.abs(f.x - dog.x) < 300) near[f.what] = (near[f.what] || 0) + STEP;
      if (world.sniffed > 0.8) smell(dog.x); else if (!world.sniff) smelled = "";
    }
  };

  // What he makes of it. Out of reach of everybody it is the lawn that he smells,
  // and at the last sign he only looks.
  function smell(x) {
    if (smelled) return;
    const f = FOLK.find((f) => Math.abs(f.x - x) < 190), last = SIGNS.at(-1).x;
    smelled = f?.sniff || (Math.abs(last - x) < 420 ? "-" : HIS.lawn);
    if (smelled !== "-") notice(smelled);
  }

  function happened({ type, more }) {
    const { dog } = world;
    if (type === "step") playStep(sound, more, { piano: dog.x > PIANO[0] && dog.x < PIANO[1] });
    else if (type === "walk") { SOUNDS.walk(sound); }
    else if (type === "turn") SOUNDS.turn(sound, more);
    else if (type === "lies") SOUNDS.lies(sound);
    else if (type === "sleeps") { state = "won"; if (!alone) asleep(); }
  }

  // Many feet, more of them the faster it goes.
  function feet(dt) {
    const { lawn, phase } = world, went = Math.abs(lawn.x - lawn.px) / STEP, coming = phase === "comes" ? clamp(world.since / 3) : phase === "fits" && world.since < 6.4 ? 1 : 0.55;
    taps += dt * (went > 8 || phase === "fits" && lawn.tail && world.since < 6 ? 26 : 0);
    while (taps > 1) { taps--; SOUNDS.shoe(sound, 0.055 * coming, -0.35); }
    swish += dt;
    if (swish > 0.62 && went > 8) { swish = 0; SOUNDS.grass(sound, 0.03 * coming); }
    if (world.sniff && world.sniffed > 0.8) { sniffs -= dt; if (sniffs <= 0) { sniffs = 1.3; SOUNDS.sniff(sound); } } else sniffs = 0;
  }

  // From beside him, a little ahead; in the end from far enough to see where he is.
  function camera(dt) {
    const w = pen.width, h = pen.height, usual = scaleFor(w, h), { dog, phase } = world;
    const home = ["looks", "fits", "lies", "sleeps"].includes(phase), k = home ? 0.9 : 2.2;
    const late = phase === "lies" || phase === "sleeps", wide = home ? Math.min(usual, w / (late ? 500 : 560), h / (late ? 540 : 700)) : usual;
    const to = home ? { x: HOME.x + (phase === "looks" ? -60 : 10), y: ground(HOME.x) + h / wide * 0.12 - 40 }
      : phase === "alone" || phase === "comes" ? { x: mix(dog.x, dog.x - 60, phase === "comes" ? clamp(world.since / 3) : 0), y: -78 }
        : { x: dog.x + Math.min(70, w / usual * 0.1), y: ground(dog.x) - 78 };
    cam.x += (to.x - cam.x) * ease(k, dt);
    cam.y += (to.y - cam.y) * ease(k, dt);
    cam.scale += (wide - cam.scale) * (since < 0.1 && !home ? 1 : ease(home ? 0.8 : 4, dt));
  }

  walk.draw = (k, dt) => {
    const moving = state !== "pause", { dog, lawn, phase } = world;
    if (moving) { time += dt; since += dt; }
    pen.calm = walk.calm;
    if (moving) camera(dt);
    pen.weight = Math.max(0.85, Math.min(1.7, cam.scale * 0.95));
    pen.begin({ x: cam.x, y: cam.y, scale: cam.scale });
    pen.toScreen();
    // It gets light slowly, after the bang. And there are more stars from where
    // somebody has counted them.
    const light = state === "title" ? 1 : clamp(since / 1.6);
    pen.faint(light, () => drawStars(pen, { gone: cam.x * 0.35, side: true, many: 210 + 520 * clamp((cam.x - 2550) / 500) }));
    pen.toWorld();
    pen.faint(light, () => scene(k, dt, moving));
    pen.toScreen();
    words(dt, moving);
    pen.end(dt);
    if (sound.on && moving && state !== "title") { feet(dt); if (phase === "sleeps" && world.since > 0.8) lullaby.tick(dt); }
  };

  function scene(k, dt, moving) {
    const { dog, lawn, phase } = world, x = mix(dog.px, dog.x, k), t = walk.calm ? time * 0.5 : time;
    const after = phase === "lies" ? 1 : phase === "sleeps" ? 2 : 0, taken = phase === "fits" && world.since > 6.3 ? world.since - 6.3 : after ? 1.7 + (after > 1 ? 3.4 : 0) + world.since : null;
    // The bed, on its way home without him.
    const gone = phase === "alone" || phase === "comes" ? world.t : 99;
    if (gone < 9) pen.at(150 + gone * gone * 9, -150 - gone * 34, { size: Math.max(0.12, 0.8 - gone * 0.09), turn: 0.2 }, () => { drawShip(pen, { ship: { x: 0, y: 0 } }, t, { burn: 0.7 }); drawShip(pen, { ship: { x: 0, y: 0 } }, t, { front: true }); });
    drawHome(pen, { lawn, lit: phase === "sleeps" ? clamp((world.since - LAMP) * 6) : 0, shoes: taken }, t);
    // The street is a piece at first; the rest comes with the lawn, and from then
    // on there is always enough of it.
    const grown = phase === "alone" ? 0 : phase === "comes" ? world.since * 110 : 9999;
    drawStreet(pen, { from: phase === "alone" ? -PIECE : -PIECE - grown, to: phase === "alone" ? PIECE : Math.max(PIECE, Math.min(PIECE + grown, Math.max(world.far, x) + 560)), whole: phase === "alone", down: dog.x > PIANO[0] && dog.x < PIANO[1] ? Math.round((dog.x - PIANO[0]) / 20) : null }, t);
    const half = pen.width / cam.scale / 2 + 160;
    drawFolk(pen, t, near);
    for (const s of SIGNS) if (Math.abs(s.x - cam.x) < half && (phase === "walk" || phase === "looks")) drawSign(pen, s);
    const beside = { ...lawn, x: mix(lawn.px, lawn.x, k) }; // drawing it says where its hand is
    drawLawn(pen, beside, t, clamp(Math.abs(dog.vx) / 180) * Math.sign(dog.vx || 1));
    drawLeash(pen, beside, { ...dog, x }, t);
    himself(x, dt, moving, t);
  }

  function himself(x, dt, moving, t) {
    const { dog, phase } = world, turn = slope(x);
    if (phase === "sleeps") {
      const [bx, by] = placeAt(BEDDED);
      pen.at(bx, by, { turn: BEDDED }, () => {
        drawAsleep(pen, 0, 1, t);
        // A few blades, over him, where a blanket would go.
        const tuck = clamp((world.since - 0.6) / 2.2);
        for (let i = 0; i < 4; i++) { const at = 30 - i * 7, up = (20 + (i % 2) * 5) * tuck; pen.path([at, 0, at + 2, -up * 0.7, at - 4 * tuck, -up - 2, at - 13 * tuck, -up + 3 - i], INK.rock, 1.5, tuck); }
      });
      if (world.since > 1.5) for (let i = 0; i < 3; i++) {
        const p = (t * 0.22 + i / 3) % 1;
        write(pen, "Z", bx - 34 + Math.sin(p * 6) * 5 - p * 12, by - 48 - p * 44, 7 + p * 8, INK.helmet, { light: Math.min(1, (1 - p) * 1.6) });
      }
      return;
    }
    if (moving) {
      art.update({ ...dog, x, y: ground(x) }, dt, { look: phase === "comes" && world.since > 1 && world.since < 5.4 ? { x: world.lawn.x, y: -110 } : null });
      // Nose to the ground.
      const down = phase === "looks" ? clamp(Math.min(world.since - 1, 3.6 - world.since) * 2) : world.sniffed;
      if (down) { art.pose.pitch = mix(art.pose.pitch, 0.24, down); art.pose.head = mix(art.pose.head, 0.5, down); art.pose.sink = mix(art.pose.sink, 5, down); art.facing = 0; }
    }
    pen.at(x, ground(x), { turn }, () => art.draw(pen, 0, 0));
  }

  function words(dt, moving) {
    const w = pen.width, h = pen.height, small = Math.min(1, w / 700, h / 460), way = wayOf(walk), key = GO[way], { phase } = world;
    const put = (x, y) => [w / 2 + (x - cam.x) * cam.scale, h / 2 + (y - cam.y) * cam.scale];
    walk.buttons = [];
    if (state === "title") {
      card(pen, [["LET SLIP THE DOG", 46, 0, INK.white]], h * 0.2);
      card(pen, [[`${key}: ${GO.what}`, 20, 0, INK.gold], ...CONTROLS.map((c, i) => [told(c, way), 12, i ? 0 : 8, INK.ice, 0.9]), [walk.touch ? "" : `${told(SOUND, way)}    ${told(STAY, way)}`, 12, 0, INK.ice, 0.7]], h * 0.84);
      return;
    }
    if (state === "pause") return void (walk.buttons = sitStay(pen, CONTROLS, way, sound.muted));

    // The word that all of it was about.
    if (phase === "walk" && world.since < 4.6) card(pen, [[HIS.walk, 34, 0, INK.his, clamp(Math.min((world.since - 0.3) * 3, (4.6 - world.since) * 2))]], h * (h > w ? 0.2 : 0.17));
    if (phase === "walk") thumbsAndHints(dt, w, h, small, way);
    if (phase === "sleeps") {
      const [hx, hy] = put(HOME.x, ground(HOME.x)), size = Math.max(LEAST, 17 * cam.scale), s = world.since, high = hy - 196 * cam.scale, corner = cornerOf(pen);
      const line = (text, x, y, from, to, big = size) => { const l = clamp(Math.min((s - from) * 3, (to - s) * 1.5)); if (l) write(pen, text, Math.max(textWidth(text, big) / 2 + 12, Math.min(w - textWidth(text, big) / 2 - (walk.touch && y < corner.high + big ? corner.wide + 8 : 12), x)), y, big, text[0] === "_" ? INK.his : INK.white, { light: l, width: 1.4 }); };
      const [bx, by] = put(...placeAt(BEDDED));
      line(HIS.good, bx, by - 118 * cam.scale, -0.9, LAMP - 0.1);
      line(WINDOW, hx + 40 * cam.scale, high, ASKS, QUIET);
      line(HIS.tomorrow, bx, by - 118 * cam.scale, SAYS, QUIET, size * 1.15);
      if (s > ON) card(pen, [[alone ? `${key}: ONCE MORE` : next ? `${key}: ON TO ROUND ${next}` : `${key}: ${START.what}`, 14, 0, INK.ice, clamp(s - ON) * 0.9]], h * 0.94);
      if (walk.touch) topButtons(pen, sound.muted);
      return;
    }
    if (phase === "lies" && world.since > 2.5) {
      const [bx, by] = put(...placeAt(BEDDED)), size = Math.max(LEAST, 17 * cam.scale);
      write(pen, HIS.good, bx, by - 118 * cam.scale, size, INK.his, { light: clamp((world.since - 2.5) * 3), width: 1.4 });
    }
    if (mind) {
      if (moving) mind.age += dt;
      const [, y] = put(0, ground(world.dog.x) + 48), l = clamp(Math.min(mind.age * 5, (mind.life - mind.age) * 3));
      if (l) aside(pen, mind.text, Math.min(y, h - 60), small, l, () => true);
      if (mind.age > mind.life) mind = null;
    }
    if (walk.touch) topButtons(pen, sound.muted);
  }

  function thumbsAndHints(dt, w, h, small, way) {
    const rows = hints.show(dt), size = Math.max(LEAST, 12 * small);
    if (!walk.touch) {
      const all = [...rows.map((c) => [told(c, way), c.light]), ...(rows.length ? [[NOTHING, Math.max(...rows.map((c) => c.light))]] : [])];
      all.forEach(([t, l], i) => write(pen, t, 20, 26 + i * size * 1.9, size, INK.white, { align: -1, light: l }));
      return;
    }
    const y = h - 58, s = walk.stick, cx = s ? s.x : 80, cy = s ? s.y : y;
    for (const c of rows) {
      const lines = c.what.split(/, |(?<=STOP) /), half = Math.max(...lines.map((t) => textWidth(t, LEAST))) / 2 + 8, x = c.does === "steer" ? Math.max(80, half) : w - Math.max(80, half);
      lines.forEach((t, i) => write(pen, t, x, y - 46 - (lines.length - 1 - i) * 18, LEAST, INK.white, { light: c.light }));
    }
    if (rows.length) write(pen, NOTHING_TOUCH, w / 2, h - 12, Math.min(LEAST, (w - 20) / textWidth(NOTHING_TOUCH, 1)), INK.white, { light: Math.max(...rows.map((c) => c.light)) });
    ring(pen, cx, cy, 34, INK.ice, 0.35);
    if (s) ring(pen, cx + s.dx * 0.7, cy, 16, INK.ice, 0.8);
    for (const d of [-1, 1]) pen.path([cx + d * 18, cy - 8, cx + d * 26, cy, cx + d * 18, cy + 8], INK.ice, 1.5, 0.6);
    // A nose.
    ring(pen, w - 80, y, 34, INK.ice, 0.35);
    pen.path([w - 90, y - 6, w - 70, y - 6, w - 73, y + 4, w - 80, y + 9, w - 87, y + 4], INK.nose, 1.5, 0.8, true);
  }

  walk.tell = (text) => notice(text, 1.4);
  walk.pause = () => { if (state === "play" || state === "won") { was = state; state = "pause"; sound.pause(); } };
  walk.resume = () => { if (state === "pause") { state = was; hints.rest(); sound.resume(); } };
  return walk;
}
