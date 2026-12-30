// How does the wave go for players of several kinds?
//   bun tests/let-slip/wave.players.js [players] [YAP|WOOF|BOOF]
// A player keeps under someone to bark at, and gets out of the way of what it
// sees coming: late, not quite exactly, and now and then not at all. 0 is as
// good as it gets, 3 is very clumsy. The last one only goes to and fro, barks all
// the time and minds nothing. Only conePlayer uses the cone.
import { BED, FIELD } from "../../let-slip/wave/field.js";
import { FEEL, FEELS } from "../../let-slip/wave/feel.js";
import { newWorld, step } from "../../let-slip/wave/world.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { dice } from "./random.js";

export function wavePlayer(clumsy, random, { ahead = 1.3 } = {}) {
  const late = Math.round((clumsy ? 0.15 + 0.07 * clumsy : 0.02) / STEP), seen = [];
  let off = 0, todo = 0, x = 0, asleep = 0;
  return (world) => {
    // What it knows: where things were a moment ago, and which way they went.
    seen.push({
      shots: world.shots.filter((s) => !s.back).map((s) => ({ x: s.x, y: s.y, vx: s.vx, vy: s.vy })),
      aliens: world.aliens.filter((a) => a.state !== "away").map((a) => ({ x: a.x, y: a.y, state: a.state, id: a })),
    });
    if (seen.length > late + 13) seen.shift();
    asleep -= STEP;
    if (--todo > 0) return { x, to: null, bark: asleep <= 0, cone: false };
    todo = 6 + Math.round(clumsy * 4 * random());
    if (random() < 0.006 * clumsy) asleep = 0.7;
    const { shots, aliens } = seen[Math.max(0, seen.length - 1 - late)], before = seen[Math.max(0, seen.length - 13 - late)];
    if (random() < 0.12) off = random.about(13 * clumsy);
    const { bed, feel } = world;
    if (asleep > 0) return { x: x = 0, to: null, bark: false, cone: false };

    // Everything that will be at the bed's height soon, and where.
    const threats = shots.map((s) => ({ t: (BED.top - s.y) / s.vy, x: s.x + s.vx * (BED.top - s.y) / s.vy, wide: 30 }));
    for (const a of aliens) if (a.state === "dive" && a.y > 260) {
      const p = before.aliens.find((b) => b.id === a.id) || a, vy = Math.max(60, (a.y - p.y) / 0.1), vx = (a.x - p.x) / 0.1;
      const t = (BED.top - a.y) / vy;
      threats.push({ t, x: a.x + vx * t * 0.6, wide: 44 });
    }
    const soon = threats.filter((h) => h.t > -0.2 && h.t < ahead);
    // Of a few places to be in a moment: safe first, then under someone.
    let best = null;
    for (const to of [-90, -60, -30, 0, 30, 60, 90].map((d) => bed.x + d)) {
      if (to < 34 || to > FIELD.w - 34) continue;
      let bad = 0;
      for (const h of soon) bad += Math.max(0, h.wide + 6 - Math.abs(h.x + off - to)) * 8 / (0.3 + Math.max(0, h.t));
      const prey = aliens.filter((a) => a.y > 10 && a.y < 440).map((a) => {
        const p = before.aliens.find((b) => b.id === a.id) || a;
        return Math.abs(a.x + (a.x - p.x) / 0.1 * ((BED.y - a.y) / feel.barkSpeed) + off - to);
      });
      const cost = bad + Math.min(200, ...prey) * 0.5;
      if (!best || cost < best.cost) best = { to, cost };
    }
    const far = (best?.to ?? bed.x) - bed.x;
    x = Math.abs(far) < 8 ? 0 : Math.sign(far);
    return { x, to: null, bark: true, cone: false };
  };
}

// Somebody who plays by hand, and doesn't practice: moves around and barks, sees
// what comes only when it is near, and then puts the cone on for a moment. Tries
// that whether or not there is anything left of the cone; now and then something
// isn't noticed at all.
export function conePlayer(random, { clumsy = 3, ahead = 0.7, misses = 0.12, near = 0.5 } = {}) {
  const move = wavePlayer(clumsy, random, { ahead }), late = Math.round(0.3 / STEP), seen = [], unseen = new Map();
  let holds = 0;
  return (world) => {
    const { bed } = world, does = move(world);
    const red = [
      ...world.shots.filter((s) => !s.back && !s.draft).map((s) => ({ id: s, x: s.x, y: s.y, vx: s.vx, vy: s.vy, wide: 34 })),
      ...world.aliens.filter((a) => a.state === "dive").map((a) => ({ id: a, x: a.x, y: a.y, vx: 0, vy: world.feel.diveSpeed, wide: 46 })),
    ];
    seen.push(red);
    if (seen.length > late) seen.shift();
    for (const h of seen[0]) {
      const y = h.y + h.vy * 0.3, t = (BED.top - y) / h.vy, x = h.x + h.vx * (t + 0.3);
      if (t > near || t < -0.1 || Math.abs(x - bed.x) > h.wide) continue;
      if (!unseen.has(h.id) || h.id.y < 300) unseen.set(h.id, random() < misses);
      if (!unseen.get(h.id)) holds = Math.max(holds, 0.25);
    }
    holds -= STEP;
    return holds > 0 ? { ...does, bark: false, cone: true } : does;
  };
}

export function sweeper(random) {
  let x = 1, left = 0;
  return () => {
    left -= STEP;
    if (left <= 0) { x = -x; left = 0.4 + random() * 1.2; }
    return { x, to: null, bark: true, cone: false };
  };
}

if (import.meta.main) {
  const PLAYERS = Number(process.argv[2] || 60), feel = fresh(FEEL, FEELS[process.argv[3] || "WOOF"]);
  for (const clumsy of [0, 1, 2, 3, "sweeper"]) {
    const times = [], hits = [], by = {};
    let won = 0;
    for (let p = 0; p < PLAYERS; p++) {
      const world = newWorld(feel, { naps: 99 }), play = clumsy === "sweeper" ? sweeper(dice(p)) : wavePlayer(clumsy, dice(p * 11 + clumsy));
      while (world.phase === "on" && world.t < 300) {
        step(world, play(world));
        for (const e of world.events) if (e.type === "hit") by[e.more.by] = (by[e.more.by] || 0) + 1;
        world.events.length = 0;
      }
      if (world.phase === "won" && world.hits <= 3) won++;
      times.push(world.t);
      hits.push(world.hits);
    }
    times.sort((a, b) => a - b);
    hits.sort((a, b) => a - b);
    const mid = (a, q = 0.5) => a[Math.floor(q * (PLAYERS - 1))];
    console.log(`${clumsy}: ${Math.round(won / PLAYERS * 100)}% win at the first try with 3 naps; ${mid(times).toFixed(0)} s (slowest ${times.at(-1).toFixed(0)}); hits: half ${mid(hits)} or fewer, nine of ten ${mid(hits, 0.9)}; by ${JSON.stringify(by)}`);
  }
}
