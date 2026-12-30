// How does the way down the lawn go for players of several kinds?
//   bun tests/let-slip/lawn.players.js [players]
// A player looks a second and a half ahead, picks somewhere to be, opens the
// cone if that is no use, and barks at a snake that has reared up. What it knows
// is late and not quite exact. 0 is as good as it gets, 3 is very clumsy. The
// others leave something out: the cone, the bark, or any looking at all.
import { EDGE, FIELD } from "../../let-slip/lawn/field.js";
import { FEEL } from "../../let-slip/lawn/feel.js";
import { JET, jetAt, MOWER, mowerAt, nearBed, newWorld, SNAKE, step } from "../../let-slip/lawn/world.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { dice } from "./random.js";

const AHEAD = 1.5, TICK = 0.1; // seconds it looks ahead, and in what steps

export function lawnPlayer(clumsy, random, { cone: brakes = true, bark: barks = true } = {}) {
  const late = Math.round((clumsy ? 0.16 + 0.06 * clumsy : 0) / STEP), todo = [];
  let wait = 0, off = 0, offBeat = 0, asleep = 0, told = new Map(), now = { to: FIELD.w / 2, cone: false };
  return (world) => {
    asleep -= STEP;
    if (random() < 0.0006 * clumsy) asleep = 0.5;
    if (--wait <= 0) {
      wait = 6 + Math.round(clumsy * 4 * random());
      if (random() < 0.15) { off = random.about(5 * clumsy); offBeat = random.about(0.09 * clumsy); }
      let best = null;
      for (const cone of brakes ? [false, true] : [false]) for (const d of [0, -40, 40, -90, 90, -150, 150, -230, 230]) {
        const to = Math.max(EDGE, Math.min(FIELD.w - EDGE, world.bed.x + d));
        if (d && Math.abs(to - world.bed.x) < 8) continue;
        const cost = danger(world, to, cone, { off, offBeat, clumsy }) + (cone ? 1.2 : 0) + Math.abs(d) * 0.002 + Math.abs(to - FIELD.w / 2) * 0.001;
        if (!best || cost < best.cost) best = { to, cone, cost };
      }
      if (asleep <= 0) todo.push({ at: world.t + late * STEP, ...best });
    }
    while (todo.length && todo[0].at <= world.t) now = todo.shift();
    // A snake that rears up, or one in the way.
    let bark = false;
    if (barks) for (const s of world.snakes) {
      const near = s.state === "rear" || (s.kind === "lie" && s.state === "sleep" && s.at - world.way < 200 && s.at > world.way - 20);
      if (!near) { told.delete(s); continue; }
      if (!told.has(s)) told.set(s, world.t + late * STEP + 0.05 + random() * 0.12 * clumsy);
      // Let go and pressed again, about twice a second.
      if (world.t > told.get(s) && (world.t - told.get(s)) % 0.6 < 0.1) bark = true;
    }
    const far = now.to - world.bed.x;
    return { x: Math.abs(far) < 7 ? 0 : Math.sign(far), to: null, bark, cone: now.cone };
  };
}

// How bad the next moments get on the way there.
function danger(world, to, cone, { off, offBeat, clumsy }) {
  const { feel } = world, at = { bed: { x: world.bed.x + off }, way: world.way };
  let v = world.v, bad = 0;
  for (let t = TICK / 2; t < AHEAD; t += TICK) {
    v += ((cone ? feel.coneFall : feel.fall) - v) * 0.5;
    at.way += v * TICK;
    at.bed.x += Math.max(-feel.bedSpeed * TICK, Math.min(feel.bedSpeed * TICK, to + off - at.bed.x));
    const beat = world.beat + offBeat + t / feel.beat;
    const near = (x1, at1, x2, at2, thick) => { const n = nearBed(at, x1, at1, x2, at2, thick + 5 + clumsy * 2); if (n < 1) bad += (3 - 1.4 * t) * 4; else if (n < 1.6) bad += (1.6 - n) * 0.6; };
    for (const j of world.jets) {
      if (j.at < at.way - 30 || j.at > at.way + 260) continue;
      const n = jetAt(j, beat);
      if (n.on || n.soon > 0.7) near(n.x, n.at, n.x2, n.at2, JET);
    }
    for (const m of world.mowers) {
      if (!m.route.some(([, a]) => Math.abs(a - at.way) < 500)) continue;
      const n = mowerAt(m, beat);
      near(n.x, n.at, n.x, n.at, MOWER);
    }
    for (const s of world.snakes) {
      if (s.state === "leave" || Math.abs(s.at - at.way) > 200) continue;
      const half = s.half || 0;
      near(s.x - half, s.at, s.x + half, s.at, half ? SNAKE : 13);
      if (s.aim && s.state !== "back") near(s.x, s.at, s.aim.x, s.aim.at, SNAKE);
    }
  }
  return bad;
}

export const straight = () => () => ({ x: 0, to: null, bark: false, cone: false });
export function sweeper(random) {
  let x = 1, left = 0;
  return (world) => {
    left -= STEP;
    if (left <= 0) { x = -x; left = 0.4 + random() * 1.2; }
    return { x, to: null, bark: world.t % 0.8 < 0.1, cone: false };
  };
}

export function down(feel, play, { naps = 99, most = 300, each } = {}) {
  const world = newWorld(feel, { naps });
  while (world.phase !== "won" && world.phase !== "lost" && world.t < most) { step(world, play(world)); each?.(world); world.events.length = 0; }
  return world;
}

if (import.meta.main) {
  const PLAYERS = Number(process.argv[2] || 60), feel = fresh(FEEL);
  const KINDS = {
    0: (r) => lawnPlayer(0, r), 1: (r) => lawnPlayer(1, r), 2: (r) => lawnPlayer(2, r), 3: (r) => lawnPlayer(3, r),
    "1, no cone": (r) => lawnPlayer(1, r, { cone: false }), "1, no bark": (r) => lawnPlayer(1, r, { bark: false }),
    "to and fro, barking": sweeper, "hands off": straight,
  };
  for (const [name, make] of Object.entries(KINDS)) {
    const times = [], hits = [], by = {}, where = {};
    let won = 0;
    for (let p = 0; p < PLAYERS; p++) {
      const w = down(feel, make(dice(p * 7 + 1)), { each(world) {
        for (const e of world.events) if (e.type === "hit") {
          by[e.more.by] = (by[e.more.by] || 0) + 1;
          const k = `${e.more.by} ${e.more.thing.at ?? e.more.thing.route[0][1]}`;
          where[k] = (where[k] || 0) + 1;
        }
      } });
      if (w.phase === "won" && w.hits <= 3) won++;
      times.push(w.t); hits.push(w.hits);
    }
    times.sort((a, b) => a - b); hits.sort((a, b) => a - b);
    const mid = (a, q = 0.5) => a[Math.floor(q * (PLAYERS - 1))];
    console.log(`${name}: ${Math.round(won / PLAYERS * 100)}% win with 3 naps; ${mid(times).toFixed(0)} s (${times[0].toFixed(0)} to ${times.at(-1).toFixed(0)}); hits: half ${mid(hits)}, nine of ten ${mid(hits, 0.9)}`, JSON.stringify(Object.entries(where).sort((a, b) => b[1] - a[1]).slice(0, 7)));
  }
}
