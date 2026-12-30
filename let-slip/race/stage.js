// The race as something one can play: the rules, the picture and the sounds. Works
// alone; the page only hands it a pen, a sound box and keys.
import { newWorld, step as stepWorld } from "./world.js";
import { floorAt, slopeAt } from "./course.js";
import { drawBed, drawHose, INKS, drawLumps, drawOutside, drawRivals, drawTown, drawWay, SIDE, xOf } from "./art.js";
import { newFall, stepFall } from "./fall.js";
import { bedOf, newHome, stepHome } from "./home.js";
import { SOUNDS } from "./sounds.js";
import { CONTROLS } from "./controls.js";
import { FEEL as PAWS } from "../run/feel.js";
import { drawChair, drawVacuum } from "../run/scene.js";
import { INK } from "../shared/colors.js";
import { createHints, told, wayOf } from "../shared/controls.js";
import { createDogArt } from "../shared/dogart.js";
import { fresh } from "../shared/feel.js";
import { createSixtieths } from "../shared/clock.js";
import { thumbs } from "../shared/thumbs.js";
import { textWidth, write } from "../shared/font.js";
import { createShards } from "../shared/shards.js";
import { drawStars } from "../shared/space.js";
import { card, cardBox, cornerOf, inkOf, LEAST, ring, sitStay, topButtons } from "../shared/words.js";

const mix = (a, b, k) => a + (b - a) * k, ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (k) => k * k * (3 - 2 * k);
const READ = 3.4; // seconds to read who was first
// For the cards at the end, in the race's units: how high whoever stands there is, what
// is said below their feet, how far apart they are at most, and the least there is
// between them and the words, in pixels.
const HEAD = 112, FEET = 56, CROWD = 490, CLEAR = 16;
const SCALE = [0, 2, 4, 5, 7, 9, 11]; // the white keys

//   course: from mixCourse(); texts: what is said, by the name of what happens
export function createRace({ pen, sound, feel, alone, done, course, texts }) {
  const paws = fresh(PAWS);
  let world = newWorld(course, feel, paws), state = "title", time = 0, since = 0, turn = 0, spin = 0, key = null, rolled = 0, floats = [], gather = 0, said = null, telling = false, was = "play"; // was: what the pause goes back to
  const sixtieths = createSixtieths();
  // falls: how he gets here from the base, if he does (see start); fall: that, as it
  // goes (see fall.js); home: what comes after the race (see home.js)
  let falls = null, fall = null, home = null, shake = 0, cut = false, adrift = null;
  let zoom = 1, place = null; // how the picture makes room for a card (see makeRoom)
  const spoken = {}; // how often each of them has said what
  let art = createDogArt();
  const shards = createShards(), hints = createHints(CONTROLS), cam = { x: 0, y: 0, scale: 1 };

  const race = {
    calm: false, touch: false, pad: false, stick: null, buttons: [],
    get hints() { return hints.left; },
    get state() { return state; },
    get world() { return world; },
    get cam() { return cam; },
    get fall() { return fall; },
    get home() { return home; },
    get falling() { return !!fall && !fall.over; },
    // He has read it, and is on his way.
    get gone() { return !!home && home.phase === "flies" && home.since > 0.9 && home.t > READ; },
    above: null, // what else is written over the picture, if anything
    get news() { return { title: "The chair rolls down through the hose. Press Space to start.", pause: "Paused.", won: "Jukenzie is out of the hose." }[state] || "Jukenzie rolls down through the hose on a chair. Jump over what is in the way."; },
  };
  // Ahead of him, and further the faster he is, since the picture comes after him.
  // On foot he has to see what comes from behind as well.
  const look = () => ({ x: xOf(world.dog.s) + SIDE * (pen.width / cam.scale * (world.dog.foot ? 0.08 : 0.27) + world.dog.v / 9), y: floorAt(course, world.dog.s + 60) - 105 });

  //   falls: { art: himself, as he ran, places: for newFall(), cam: where the picture is just now, in the race's
  //     own places, behind(pen, dt): what is left of the base, over(pen, dt, light): what
  //     stands over the picture meanwhile, }
  //   late: begins at the last of its stops; adrift: what is said from inside the vacuum
  race.start = ({ falls: from = null, late = false, adrift: words = null } = {}) => {
    world = newWorld(course, feel, paws, late ? course.stops.at(-1) : undefined);
    falls = from;
    fall = falls && newFall(world, falls.places, race.calm);
    home = place = null;
    zoom = 1;
    cut = !!falls;
    adrift = words;
    if (falls) art = falls.art;
    shards.clear();
    floats = [];
    spin = gather = 0;
    say(texts.starts, 3.2);
    state = "play";
    since = 0;
    frame();
    Object.assign(cam, look(), falls?.cam);
    shake = fall && !race.calm ? 7 : 0;
    if (fall) SOUNDS.crack(sound, fall.long);
    hints.rest();
  };
  race.go = () => { if (state === "title") race.start(); else if (state === "won" && since > 1) { if (alone) race.start(); else done({}); } };

  const tellAll = () => { const { events } = world; for (const e of events) happened(e); events.length = 0; };
  race.step = (input) => {
    if (state === "won" && home) { stepHome(world, home); return tellAll(); }
    if (state !== "play") return;
    if (fall && fall.bed.s < world.dog.s + 1800) {
      const was = fall.over;
      stepFall(world, fall, { x: input.x * SIDE });
      tellAll();
      if (!was) return;
    }
    hints.use(input, input);
    stepWorld(world, { x: input.x * SIDE, jump: input.jump });
    tellAll();
    // The piano: whatever rolls or runs over a key plays it.
    const { dog, chair } = world, on = !chair.air && course.keys.find(([a, b]) => chair.s > a && chair.s < b), now = on ? Math.floor((chair.s - on[0]) / 40) : null;
    if (now !== null && now !== key) SOUNDS.key(sound, 0.8, 0, 220 * 2 ** ((SCALE[now % 7] + Math.floor(now / 7) * 12) / 12));
    key = now;
    if (dog.foot) { rolled += dog.v / 120; if (rolled > 36) { rolled = 0; SOUNDS.paw(sound); } }
  };

  const say = (text, life = 1.6 + text.length * 0.05) => { said = { text, life, age: 0 }; };
  // A word from one of the others, below them in the floor, where nothing is. Two of
  // them at a time are enough to read, and none while he is told what to press.
  function speaks(r, what) {
    const all = texts[r.who][what], n = `${r.who} ${what}`;
    if (!all || telling || Math.abs(r.s - world.dog.s) > 420 || (spoken[n] || 0) >= all.length) return; // said once is enough
    floats = floats.filter((f) => f.on !== r);
    if (floats.filter((f) => f.on).length > 1) return;
    spoken[n] = (spoken[n] || 0) + 1;
    floats.push({ on: r, text: all[spoken[n] - 1], age: 0, ink: INKS[r.who] });
  }
  const puff = (s, y, ink, force = 80) => shards.burst([-1, -0.4, 0.4, 1].map((d) => ({ ax: xOf(s) + d * 8, ay: y - 2, bx: xOf(s) + d * 15, by: y - 6, ink, w: 1.4, light: 1 })), xOf(s), y + 3, { force, life: 0.5, vx: SIDE * world.dog.v * 0.4 });
  function happened({ type, s, y, more }) {
    if (type === "jump") SOUNDS.jump(sound);
    else if (type === "lands") {
      SOUNDS.lands(sound, more);
      if (more.good) { spin = 1; puff(s, y, INK.gold, 130); }
      if (more.row > 1) floats = floats.filter((f) => !f.count);
      if (more.row > 1) floats.push({ count: true, s, y: 0, text: `${more.row} IN A ROW`, age: 0 });
    } else if (type === "sit") SOUNDS.sit(sound, 1, 0);
    else if (type === "foot") { SOUNDS.land(sound, 1, 0, 300); puff(s, y, INK.ice); }
    else if (type === "bump") { SOUNDS.knock(sound); puff(s, y - 40, INK.gold, 160); }
    else if (type === "curb") SOUNDS.curb(sound, 1, 0, 300);
    else if (type === "flies") SOUNDS.toss(sound, 1, 0, 200);
    else if (type === "drops") { SOUNDS.curb(sound, 1, 0, Math.min(500, more)); puff(s, y, INK.white); }
    else if (type === "hit") { SOUNDS.hit(sound); shards.burst(pen.catchLines(() => art.draw(pen, xOf(s), y)), xOf(s), y - 25, { force: 190, life: 1.3 }); }
    else if (type === "stops") speaks(more, "stops");
    else if (type === "swallows") { if (world.dog.s - s < 420) { SOUNDS.swallow(sound, 1, 0); speaks(more, "swallowed"); } }
    else if (type === "runs") speaks(more, "runs");
    else if (type === "spits") { if (world.dog.s - s < 620) SOUNDS.spit(sound, 0.8, 0.3); }
    else if (type === "spat") { SOUNDS.thud(sound, 0.4); puff(s, y, INK.vacuum, 110); speaks(more, "spat"); }
    else if (type === "hops") { SOUNDS.hops(sound); speaks(more, "hopped"); }
    else if (type === "shove") {
      const near = Math.max(0, 1 - Math.abs(s - world.dog.s) / 500);
      if (near) SOUNDS.shove(sound, near);
      if (more.r) speaks(more.r, "shoved");
    } else if (type === "wake") { SOUNDS.wake(sound); gather = 0.4; Object.assign(cam, look()); floats.push({ s, y: y - 76, text: "ONLY A DREAM.", age: 0 }); }
    else if (type === "won") { state = "won"; since = 0; said = null; floats = []; home = newHome(world); SOUNDS.won(sound); }
    else if (type === "falls in") {
      // Down on the seat: from here on it is the race, as it always begins.
      world = newWorld(course, feel, paws);
      hints.rest();
      SOUNDS.lands(sound, { good: true, row: 1 });
      SOUNDS.curb(sound, 1, 0, 300);
      spin = race.calm ? 0 : 1;
      if (!race.calm) shake = 4;
      puff(s, world.chair.y, INK.gold, 150);
    } else if (type === "thuds") {
      const bed = more === fall.bed, lump = fall.lumps.includes(more);
      SOUNDS.thud(sound, lump ? 0.4 : 1);
      if (bed) SOUNDS.slides(sound);
      puff(s, y, bed ? INK.blue : lump ? INK.rock : INK.white, lump ? 110 : 150);
    } else if (type === "plays") SOUNDS.key(sound, 0.75 - more * 0.07, 0, [523, 494, 415, 370, 311, 262][more] * (1 - more * 0.012)); // it falls out of tune, too
    else if (type === "hops on") SOUNDS.jump(sound);
    else if (type === "takes off") { SOUNDS.bed(sound); SOUNDS.boosts(sound); }
    else if (type === "peeks") { if (adrift) floats.push({ s, y: y + 38, text: adrift[0], age: 0, ink: INK.vacuum, stays: 2.2 }); }
    else if (type === "gulps") {
      SOUNDS.gulp(sound);
      puff(s, y - 40, INK.vacuum, 160);
      floats = adrift ? [{ s: s + 60, y: y + 38, text: adrift.at(-1), age: -0.5, ink: INK.vacuum, stays: 2.4 }] : [];
    }
  }

  const usual = () => Math.min(pen.height / 500, pen.width / 800);
  const frame = () => { cam.scale = usual() * zoom; pen.weight = Math.max(0.85, Math.min(1.7, cam.scale)); };

  // At the end nobody stands behind the words: all of them are below, and where the
  // picture is too low for that, beside them.
  //   box: from cardBox(); rises: how high he is by now, if he is still to be seen.
  //   Says how much of the picture is left to the card, if not all.
  race.makeRoom = (box, rises = 0) => {
    const w = pen.width, h = pen.height, most = usual(), wide = box.right - box.left;
    const below = Math.min(1, (h - box.bottom - CLEAR) / (HEAD + FEET) / most), beside = Math.min(1, (w - wide - 36 - CLEAR) / CROWD / most);
    if (below < 0.6 && beside > below) {
      const all = [home.bed, world.chair.s, ...world.rivals.filter((r) => !r.gone).map((r) => r.waits)], to = wide + 37;
      place = { zoom: beside, mid: xOf((Math.min(...all) + Math.max(...all)) / 2), x: (to + w) / 2 };
      return to;
    }
    const scale = most * Math.max(0.3, below);
    place = { zoom: scale / most, ground: Math.min(h - FEET * scale, box.bottom + CLEAR + (HEAD + rises) * scale) };
  };

  race.draw = (k, dt) => {
    const moving = state !== "pause", { dog, chair, vacuum } = world;
    if (moving) { time += dt; since += dt; shake = Math.max(0, shake - dt * 12); shards.step(dt); spin = Math.max(0, spin - dt * 1.8); gather = Math.max(0, gather - dt); }
    pen.calm = race.calm;
    frame();
    const to = look();
    if (race.falling) follows(k, moving ? dt : 0);
    else if (home) {
      // Room for the end of the hose, the cushion and whoever waits behind it, and a
      // little up with it.
      if (moving) {
        zoom = mix(zoom, place?.zoom ?? 1, ease(3, dt));
        frame();
        const half = pen.width / cam.scale / 2, y = home.y - 105 - Math.min(home.lift, 90);
        cam.x = mix(cam.x, place?.x ? place.mid - (place.x - pen.width / 2) / cam.scale : xOf(Math.max(home.bed - 140, home.far + 46 - half)), ease(2.4, dt));
        cam.y = mix(cam.y, place?.ground ? Math.min(y, home.y - (place.ground - pen.height / 2) / cam.scale) : y, ease(3, dt));
      }
    } else if (state === "title") Object.assign(cam, to);
    else if (moving && state === "play") { cam.x = mix(cam.x, to.x, ease(9, dt)); cam.y = mix(cam.y, to.y, ease(7, dt)); }
    pen.begin({ x: cam.x + Math.sin(time * 41) * shake, y: cam.y + Math.cos(time * 33) * shake, scale: cam.scale });
    // The places have other numbers here than in the base: nothing to compare with.
    if (cut) { pen.wipe(); cut = false; }
    const outside = clamp((world.dog.s - course.long + 150) / 500);
    if (outside) { pen.toScreen(); pen.faint(outside, () => drawStars(pen, { gone: cam.x * 0.35, side: true, many: 210 })); pen.toWorld(); }
    if (fall && fall.t < 6) falls.behind(pen, moving ? dt : 0, cam, clamp(2.2 - fall.t / fall.long * 2.4));
    if (fall) drawTown(pen, fall.town, time);
    const half = pen.width / cam.scale / 2, mid = cam.x * SIDE, sees = [mid - half - 60, mid + half + 60];
    const hose = () => drawHose(pen, course, sees, { hole: fall?.hole, bulge: home?.bulge });
    if (race.falling) pen.faint(clamp(fall.t * 2.5), hose); else hose();
    drawOutside(pen, course, sees);
    const cs = mix(chair.ps, chair.s, k), cy = mix(chair.py, chair.y, k), ds = mix(dog.ps, dog.s, k), dy = mix(dog.py, dog.y, k), fast = Math.abs(chair.v);

    // The chair whirls the faster it rolls, and once more for a good landing.
    turn += moving && state !== "title" ? chair.v * dt / 34 : 0;
    const now = race.calm ? 0.5 : turn + (1 - (1 - spin) ** 2) * Math.PI * -4 * (spin > 0 ? 1 : 0);
    const vs = mix(vacuum.ps, vacuum.s, k);
    if (fall && fall.bed.s < sees[1] + 100) {
      const { bed } = fall, x = xOf(mix(bed.ps, bed.s, k)), y = mix(bed.py, bed.y, k), turn = (bed.down ? Math.atan(slopeAt(course, bed.s)) * SIDE : 0) + (bed.tilt || 0);
      for (const front of [false, true]) drawBed(pen, x, y, time, { turn, front });
      if (bed.down) for (let i = 0; i < 4; i++) { const p = (time * 5 + i * 0.27) % 1, at = x - SIDE * (62 + p * 50); pen.line(at, y - 3 - i * 8, at - SIDE * 34, y - 3 - i * 8, INK.blue, 1.2, (1 - p) * 0.8); }
    }
    // The cushion, at rest where the hose ends.
    const rest = home || { s: 0, lift: 0, bed: bedOf(course), y: floorAt(course, bedOf(course)) }, burn = home?.phase === "flies" ? Math.min(1, home.since * 1.6) : 0;
    if (vs > sees[0] && !vacuum.gone && !vacuum.inside) pen.at(xOf(vs), floorAt(course, vs) - (vacuum.high || 0), { turn: Math.atan(slopeAt(course, vs)) * SIDE + (vacuum.tilt || 0), size: 1.5 }, () => drawVacuum(pen, { x: 0, y: 0, dir: SIDE, wait: 0 }, 0, time));
    drawRivals(pen, world, k, time, race.calm, sees);
    // Whoever was faster has rolled past behind it.
    if (rest.bed < sees[1] + 100) drawBed(pen, xOf(rest.bed), rest.y, time, { lift: rest.lift, burn });
    if (!chair.inside) pen.at(xOf(cs), cy - 29, { turn: chair.tilt || 0 }, () => drawChair(pen, 0, 0, 62, INK.gold, now));
    if (fast > 300 && !race.falling) for (let i = 0; i < 4; i++) { const p = (time * 5 + i * 0.27) % 1, at = xOf(cs) - SIDE * (26 + p * 40); pen.line(at, cy - 6 - i * 11, at - SIDE * fast * 0.06, cy - 6 - i * 11, INK.gold, 1.1, (1 - p) * 0.7); }
    drawWay(pen, course, sees);
    if (world.nap <= 0) {
      if (moving) art.update({ x: xOf(ds), y: dy, vx: dog.on ? 0 : dog.v * SIDE, vy: dog.on || dog.foot ? 0 : dog.vy - slopeAt(course, dog.s) * dog.v, grounded: dog.on || dog.foot || home?.phase === "flies", face: dog.on && !race.calm ? 1 : SIDE }, dt);
      const around = Math.cos(now);
      if (gather > 0) pen.faint(1 - gather / 0.4, () => art.draw(pen, xOf(ds), dy));
      else if (dog.on && !race.calm) pen.at(xOf(ds), dy, { flip: (Math.sign(around) || 1) * Math.max(0.3, Math.abs(around)) }, () => art.draw(pen, 0, 0));
      else art.draw(pen, xOf(ds), dy);
      // Where the seat is, as long as he is in the air.
      if (!dog.on && !dog.foot && !home && !chair.inside) ring(pen, xOf(cs), cy - 28, 26, INK.gold, 0.55, 1.2, 18);
    }
    if (rest.bed < sees[1] + 100) drawBed(pen, xOf(rest.bed), rest.y, time, { lift: rest.lift, front: true });
    if (race.falling) drawLumps(pen, fall.lumps);
    shards.draw(pen);
    const taken = [];
    for (const f of floats) { f.age += moving ? dt : 0; spoke(f, taken); }
    floats = floats.filter((f) => f.age < lasts(f));
    pen.toScreen();
    words(dt);
    race.above?.(dt);
    pen.end(dt);
    if (sound.on) hum(fast, vacuum, dt);
  };

  // On the way down the picture falls with him, and becomes the one of the race.
  function follows(k, dt) {
    const p = smooth(clamp(fall.t / fall.long)), { dog } = world, { cam: was, places } = falls, scale = was.scale * (cam.scale / was.scale) ** p, end = pen.width / cam.scale * 0.27 + 13;
    const x = xOf(mix(dog.ps, dog.s, k)), y = mix(dog.py, dog.y, k), to = {
      x: x + mix(was.x - xOf(places.dog.s), SIDE * end, p),
      y: y + mix(was.y - places.dog.y, floorAt(course, dog.s + 60) - 105 - floorAt(course, dog.s) + 28, p) + dog.vy / 18 + 130 * Math.sin(p * Math.PI), // the cushion falls ahead of him
    };
    cam.scale = scale;
    pen.weight = Math.max(0.85, Math.min(1.7, scale));
    cam.x = to.x;
    cam.y = mix(cam.y, to.y, ease(12, dt));
  }

  const lasts = (f) => f.stays || (f.on ? 2 : 1.3);
  // At the edge of the picture the words come along; where some are already, the
  // next ones go below them.
  function spoke(f, taken) {
    const size = Math.max(13, LEAST / cam.scale), wide = textWidth(f.text, size) / 2 + 8, room = Math.max(0, pen.width / cam.scale / 2 - wide);
    const x = Math.max(cam.x - room, Math.min(cam.x + room, xOf(f.on ? f.on.s : f.count ? world.dog.s : f.stays ? f.s : f.s + f.age * 260))), line = size * 1.6;
    let y = f.on ? Math.max(...[-wide, 0, wide].map((d) => floorAt(course, (x + d) * SIDE))) + 32 + line / 2 : f.count ? floorAt(course, world.dog.s) - 175 - f.age * 25 : f.stays ? f.y : f.y + f.age * 60;
    if (f.on) for (const o of taken) if (Math.abs(o.x - x) < o.wide + wide && Math.abs(o.y - y) < line) y = o.y + line;
    if (f.on) taken.push({ x, y, wide });
    write(pen, f.text, x, y, size, f.ink || INK.gold, { light: clamp(Math.min(f.stays ? f.age * 6 : 1, (lasts(f) - f.age) * 3)), width: 1.3 });
  }

  function hum(fast, vacuum, dt) {
    const on = state === "play" && world.nap <= 0, { chair, dog } = world, loud = !on ? 0 : dog.on ? 1 : 0.7, f = Math.min(1, fast / 430);
    sound.loop("chair", { f: 62, low: 420 });
    sound.loop("whirl", { f: 300, type: "triangle", low: 2200 });
    sound.loop("vacuum", { f: 118, low: 520 });
    sound.level("chair", chair.air ? 0 : f * loud * 0.11, 48 + f * 70);
    sound.level("whirl", f ** 1.5 * loud * 0.055, (250 + f * 640 + spin * 300) * (1 + 0.09 * Math.sin(turn)));
    sound.level("vacuum", on && !race.falling ? Math.max(0, 1 - (dog.s - vacuum.s) / 600) ** 2 * 0.16 : 0);
    for (let n = sixtieths(dt); n > 0; n--) if (on && !chair.air && dog.on) { rolled += fast / 60; if (rolled > 34) { rolled = 0; SOUNDS.castor(sound, f * loud); } }
  }

  function words(dt) {
    const w = pen.width, h = pen.height, way = wayOf(race), key = race.touch ? "TAP" : "SPACE", small = Math.min(1, w / 700, h / 460), moving = state !== "pause";
    race.buttons = [];
    if (state === "title") {
      card(pen, [["THE LONG HOSE", 34, 0, INK.white], [texts.starts, 15, 12, INK.his]], h * 0.2);
      card(pen, [[`${key}: START`, 20, 0, INK.gold], ...CONTROLS.map((c, i) => [told(c, way), 13, i ? 0 : 8, INK.ice, 0.9])], h * 0.84);
      return;
    }
    // In the air, what stood there in the base stays a little longer.
    const past = fall ? clamp((fall.t - fall.long - 1) * 3) : 1;
    if (past < 1) falls.over(pen, moving ? dt : 0, 1 - past);
    // How far it still is: the cushion is there.
    const l = race.touch ? Math.max(48, w * 0.08) : w * 0.3, r = race.touch ? Math.min(w * 0.6, w - cornerOf(pen).wide - 14) : w * 0.7, at = Math.min(1, world.dog.s / course.long), gone = SIDE < 0 ? r - (r - l) * at : l + (r - l) * at;
    if (past && !home) pen.faint(past, () => {
      pen.line(l, 22, r, 22, INK.teal, 1.2, 0.5);
      for (const front of [false, true]) pen.at(l - 22, 28, { size: 0.24 }, () => drawBed(pen, 0, 0, 0, { front }));
      ring(pen, gone, 22, 5, INK.white, 1, 1.6, 9);
    });
    const asks = state === "play" && !race.falling ? hints.show(moving ? dt : 0) : [];
    telling = asks.length > 0;
    // Above the thumb on a phone held upright; sideways that would be over the chair.
    const above = race.touch && h > w;
    if (race.touch && home) { if (alone || !race.gone) topButtons(pen, sound.muted); }
    else if (race.touch) thumbs(pen, { stick: race.stick, rows: above ? asks : [], muted: sound.muted });
    if (!above) asks.forEach((c) => card(pen, [[told(c, way), 15 * Math.max(small, LEAST / 15), 0, INK.ice, c.light]], h * 0.9));
    if (said && past === 1) {
      said.age += moving ? dt : 0;
      const light = Math.min(1, said.age * 6, (said.life - said.age) * 3);
      const line = [[said.text, 16, 0, inkOf(said.text), light]], { wide, high } = cornerOf(pen);
      // Below the buttons in the corner, if it reaches as far as that.
      const low = race.touch && cardBox(pen, line, h * 0.13).right > w - wide;
      if (light > 0) card(pen, line, low ? Math.max(h * 0.13, high + 14) : h * 0.13, { back: true }); else if (said.age > 1) said = null;
    }
    if (state === "won" && (alone || home.t < READ)) {
      const light = alone ? 1 : clamp((READ - home.t) * 4), middle = h * 0.36, lines = [
        [`${["FIRST", "SECOND", "THIRD", "LAST"][world.place - 1]} OUT OF THE HOSE.`, 34, 0, INK.white], [texts.places[world.place - 1], 15, 12, INK.his],
        [`BACK ON THE CHAIR AFTER ${world.landed} OF ${world.jumps} JUMPS.`, 14, 10, INK.gold], [alone && since > 1 ? `${key}: ONCE MORE` : "", 14, 16, INK.ice],
      ].map((line) => [...line, light]);
      const to = race.makeRoom(cardBox(pen, lines, middle), home.lift);
      // Over the line in the middle of a jump, he lands first.
      if (home.down) card(pen, lines, middle, { back: true, to });
    }
    if (state === "pause") race.buttons = sitStay(pen, CONTROLS, way, sound.muted);
  }

  race.tell = (text) => floats.push({ s: world.dog.s, y: world.dog.y - 90, text, age: 0 });
  race.pause = () => { if (state === "play" || state === "won") { was = state; state = "pause"; sound.pause(); } };
  // The key that goes on isn't meant for a jump.
  race.resume = () => { if (state === "pause") { state = was; world.dog.held = true; hints.rest(); sound.resume(); } };
  return race;
}
