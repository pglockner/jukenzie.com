// Two players for any base: a careful one, who thinks far ahead and keeps away
// from everything (it finds out whether there is a way at all), and a clumsy one
// for how it goes for a person.
import { KINDS } from "../../let-slip/run/things.js";
import { backToSwitch, newWorld, step, STEP } from "../../let-slip/run/world.js";
import { inputOf } from "./keys.js";
import { clone, distances, heap, secondsLeft } from "./search.js";

const KEYS = ["R", "L", "RJ", "LJ", "J", ""];
const lie = { x: 0, jump: false, down: false };

// The careful one decides eight times a second at most, and everything that
// hurts reaches further for it than in the game.
const CHUNK = 15, CAREFUL = { half: 16, top: 46, bottom: 0 };

//   leg(start, goal, done): { world, path: [steps, keys], looked }, or null if
//   it finds no way after looking at `most` places
export function leg(start, goal, done, { most = Infinity, pull = 1.6 } = {}) {
  const far = distances(start.map, goal), seen = new Set(), open = heap();
  open.push({ w: start, f: 0, from: null, keys: null });
  let looked = 0;
  while (open.size && looked < most) {
    const n = open.pop();
    if (done(n.w)) {
      const path = [];
      for (let k = n; k.from; k = k.from) path.push([k.steps, k.keys]);
      return { world: n.w, path: path.reverse(), looked };
    }
    looked++;
    for (const keys of KEYS) {
      const w = clone(n.w), input = inputOf(keys);
      let steps = 0;
      while (steps < CHUNK && !w.dead && !done(w)) { step(w, input); steps++; }
      if (w.dead) continue;
      const e = w.dog;
      const key = [e.x / 16 | 0, e.y / 16 | 0, Math.round(e.vx / 95), Math.round(e.vy / 110), e.held ? 1 : 0, w.t * 3 | 0].join();
      if (seen.has(key)) continue;
      seen.add(key);
      const h = secondsLeft(far, w);
      if (h !== Infinity) open.push({ w, f: w.t - start.t + pull * h, from: n, keys, steps });
    }
  }
  return null;
}

// The whole way, by way of some beds or finds if they are named: { inward,
// outward, left, path }, or null.
export function careful(base, feel, by = [], set) {
  let from = clone(newWorld(base, feel));
  from.soft = CAREFUL;
  const start = from, goal = (id) => start.things.find((t) => t.kind === id || t.id === id), path = [];
  for (const id of by) {
    const part = leg(from, goal(id), (w) => w.found.includes(id) || w.bed.id === id, set);
    if (!part) return null;
    path.push(...part.path);
    from = part.world;
  }
  const inward = leg(from, goal("switch"), (w) => w.phase === "out", set);
  const outward = inward && leg(inward.world, goal("ship"), (w) => w.phase === "won", set);
  if (!outward) return null;
  return { inward: inward.world.t, outward: outward.world.t - inward.world.t, left: outward.world.left, path: [...path, ...inward.path, ...outward.path] };
}

// The clumsy one follows the arrows, but minds a laser only once it aims, and
// that a quarter of a second late; a laser that has got it once it knows from
// then on. Its fingers are early or late, and now and then it slips.
const LATE = 0.25, LOOK = 260, FAR = 24;

// A laser as the player has it in mind: off, or in the way until further notice.
const mindful = () => { KINDS.beam ||= { step() {}, hurts: (t) => KINDS.laser.hurts(t) }; };

const near = ({ dog }, t) => t.end
  ? Math.min(Math.abs(t.x - dog.x), Math.abs(t.end.x - dog.x)) < 350 && Math.min(Math.abs(t.y - dog.y), Math.abs(t.end.y - dog.y)) < 250
  : Math.abs(t.x - dog.x) < 450 && Math.abs(t.y - dog.y) < 300;

function inMind(world, seen, known) {
  // Only what is near: nobody minds a laser two floors up.
  const things = world.things.filter((t) => t === world.ship || t === world.reactor || t === world.bed || near(world, t));
  const w = clone({ ...world, things, rides: world.rides.filter((t) => things.includes(t)) });
  w.soft = { half: 14, top: 43, bottom: 2 };
  for (const t of w.things) if (t.kind === "laser" && !known.has(t.id)) Object.assign(t, { kind: "beam", phase: seen.get(t.id) === "rest" ? "rest" : "fire" });
  return w;
}

// The next second or so, as well as one can think it through at a glance.
function plan(world, seen, known, far) {
  const start = inMind(world, seen, known), open = heap(), done = new Set(), from = secondsLeft(far, start);
  const there = (w) => w.phase !== world.phase && w.phase !== "lost";
  open.push({ w: start, f: 0, h: from, back: null });
  let best = null, hope = null; // where one can stand, or failing that, a leap toward it
  for (let looked = 0; looked < LOOK && open.size; looked++) {
    const n = open.pop(), firm = n.w.dog.grounded || there(n.w);
    if (n.back && firm && (!best || n.h < best.h)) best = n;
    if (n.back && !firm && (!hope || n.h < hope.h)) hope = n;
    if (firm && (there(n.w) || n.h < from - 0.8)) break;
    for (const keys of KEYS) {
      const w = clone(n.w), input = inputOf(keys);
      for (let i = 0; i < FAR && !w.dead && w.phase === world.phase; i++) step(w, input);
      if (w.dead || w.phase === "lost") continue;
      const d = w.dog, h = there(w) ? 0 : secondsLeft(far, w);
      const key = [d.x / 16 | 0, d.y / 16 | 0, Math.round(d.vx / 95), Math.round(d.vy / 110), d.held].join();
      if (h === Infinity || done.has(key)) continue;
      done.add(key);
      open.push({ w, h, f: w.t - start.t + 3 * h, back: n, keys });
    }
  }
  const path = [];
  if ((!best || best.h > from - 0.1) && hope && hope.h < from - 0.3) best = hope;
  for (let n = best; n?.back; n = n.back) path.unshift([FAR, n.keys]);
  return path;
}

// Goes on until the phase is another one, or `most` seconds are over.
//   known: the lasers it knows; hits: what got it, added to
function go(w, level, random, known, hits, most) {
  const about = (spread) => (random() + random() + random() + random() - 2) * 1.73 * spread, phase = w.phase;
  const fingers = 0.05 * level, slips = 0.07 * level;
  const far = distances(w.map, phase === "in" ? w.reactor : w.ship), past = [];
  let todo = [], since = 0, keys = "", planned = null;
  for (let n = 0; n < most / STEP && w.phase === phase; n++) {
    past.push(new Map(w.things.filter((t) => t.kind === "laser").map((t) => [t.id, t.phase])));
    if (past.length > LATE / STEP) past.shift();
    const seen = past[0], news = w.things.filter((t) => t.kind === "laser" && near(w, t)).map((t) => t.id + (seen.get(t.id) === "rest")).join();
    since++;
    if (w.nap > 0) { todo = []; keys = ""; planned = null; }
    else if (!todo.length || (since > 50 && w.dog.grounded) || (planned !== news && since > 12)) {
      todo = plan(w, seen, known, far).slice(0, 8);
      // Presses that belong together, each a little early or late.
      todo = todo.reduce((a, [n, k]) => { if (a.at(-1)?.[1] === k) a.at(-1)[0] += n; else a.push([n, k]); return a; }, [])
        .map(([n, k]) => [Math.max(3, n + Math.round(about(fingers) / STEP)), k]);
      if (todo.length && random() < slips) todo[random() * todo.length | 0][0] += 24 + random() * 30 | 0;
      if (!todo.length) todo = [[12, ""]];
      since = 0;
      planned = news;
    }
    if (todo.length) { keys = todo[0][1]; if (--todo[0][0] <= 0) todo.shift(); }
    step(w, inputOf(keys));
    w.each?.(w);
    for (const e of w.events) if (e.type === "hit") {
      if (e.more.by === "laser") known.add(e.more.thing.id);
      hits.push(e.more.by === "laser" ? `laser ${e.more.thing.id}` : e.more.by);
    } else w.told?.(e);
    w.events.length = 0;
  }
}

// Only the way back, from the reactor: { made, left, hits }.
export function back(base, feel, level, random, known = new Set()) {
  mindful();
  const w = newWorld(base, feel), hits = [];
  w.bed = w.things.find((t) => t.id === base.wakeAfterSwitch);
  w.dog.x = w.bed.x; w.dog.y = w.bed.y;
  for (let i = random() * 1200; i > 0; i--) step(w, lie); // so that no two tries meet the lasers alike
  w.dog.x = w.reactor.x; w.dog.y = w.reactor.y;
  step(w, lie);
  go(w, level, random, known, hits, Infinity);
  return { made: w.phase === "won", left: w.left, hits };
}

// Up from the bed by the switch, to press it again, with keys and nothing else:
// the seconds it took. A base where that can't be done is broken, so it says so.
export function again(w, level, random, known = new Set(), hits = [], most = 20) {
  mindful();
  const from = w.t + w.spent;
  go(w, level, random, known, hits, most);
  if (w.phase === "in") throw new Error(`${w.base.name}: he can't get back to the switch from ${w.dog.x / 40 | 0}, ${w.dog.y / 40 | 0}`);
  return w.t + w.spent - from;
}

// In and out, as often as it takes to get out: { inward, seconds, tries, won,
// hitsIn, hits, told }. told: how often what happened. each: sees every step.
export function clumsy(base, feel, level, random, { tries = 4, most = 240, each } = {}) {
  mindful();
  const known = new Set(), hitsIn = [], hits = [], told = {}, tell = (e) => { told[e.type] = (told[e.type] || 0) + 1; };
  let w = Object.assign(newWorld(base, feel), { told: tell, each }), n = 1;
  go(w, level, random, known, hitsIn, most);
  const inward = w.t + w.spent;
  if (w.phase !== "out") return { inward: Infinity, seconds: Infinity, tries: 0, won: false, hitsIn, hits, told, at: [w.dog.x / 40 | 0, w.dog.y / 40 | 0] };
  for (; ; n++) {
    go(w, level, random, known, hits, Infinity);
    if (w.phase === "won" || n >= tries) break;
    w = Object.assign(backToSwitch(w), { told: tell, each });
    again(w, level, random, known, hits);
  }
  return { inward, seconds: w.t + w.spent, tries: n, won: w.phase === "won", left: w.left, hitsIn, hits, told };
}
