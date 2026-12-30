// A lawn that is mixed anew: the same guards as in yard.js, laid out by chance,
// in patterns that are fair wherever they end up. On such a lawn the guards act
// on each other (see acting() in world.js), and each part has one pattern that
// brings one of those rules about.
//   mixYard(random, hard): random from shared/dice.js, hard 0..3
import { FIELD } from "./field.js";
import { burst, coil, lie, mower, sweep, YARD } from "./yard.js";

const W = FIELD.w, FROM = 330; // how far down the first pattern begins

// Each is made for the top of the lawn and moved down later. long: how much of
// the way it takes. The other way around it is made by mirror().
const PATTERNS = {
  // Two sprinklers that hand the bed on to each other.
  fans(r, hard) {
    const gap = 285 - hard * 6;
    return {
      things: [105, 300].map((x, i) => sweep(x + r.whole(0, 35), 205 + i * gap, r.whole(195, 212), r.whole(0, 7), r.one([8, 8, 10]))),
      long: 225 + gap,
    };
  },
  // Gates of water, one after the other, as fast as the bed falls or against it.
  gates(r) {
    const n = r.whole(2, 3), by = r.one([-2, -2, 2]), from = r.whole(0, 3);
    return { things: Array.from({ length: n }, (_, i) => burst(30 + i * 114, from + i * by)).flat(), long: 60 + (n - 1) * 114 };
  },
  // Water from one side, then the other: all the time, but never all the way.
  slalom(r, hard) {
    return { things: [0, 1, 2].flatMap((i) => burst(30 + i * 150, 0, { on: 4, sides: [i % 2 ? -1 : 1], far: 262 + hard * 4 })), long: 360 };
  },
  across: () => ({ things: [lie(220, 30, 168)], long: 60 }),
  // Two that leave one gap each, not the same one.
  gaps: (r) => ({ things: [lie(r.whole(120, 140), 30, 100), lie(r.whole(300, 320), 190, 100)], long: 220 }),
  coils(r, hard) {
    const n = 2 + (hard > 1 ? 1 : r.whole(0, 1)), gap = 165 - hard * 8;
    return { things: Array.from({ length: n }, (_, i) => coil(i % 2 ? r.whole(335, 372) : r.whole(68, 105), 30 + i * gap)), long: 60 + (n - 1) * gap };
  },
  guarded: (r) => ({ things: [lie(r.whole(120, 145), 40, 100), coil(r.whole(345, 370), r.whole(70, 110))], long: 140 }),
  // Up and down, and round about.
  lane(r) { const x = r.whole(170, 270); return { things: [mower(12, r.whole(0, 11), [x, 350], [x, 30])], long: 380 }; },
  pair(r) {
    const from = r.whole(0, 15);
    return {
      things: [mower(16, from, [100, 40], [100, 310], [190, 310], [190, 40]), mower(16, from + r.one([0, 8]), [340, 310], [340, 40], [250, 40], [250, 310])],
      long: 350,
    };
  },

  // Water stops a mower: it goes to and fro under a sprinkler.
  washed(r) {
    const at = r.whole(130, 165);
    return { things: [sweep(r.whole(190, 250), 225, 200, r.whole(0, 7)), mower(12, r.whole(0, 11), [70, at], [370, at])], long: 250 };
  },
  // A mower on a hose stops the water: its stripe runs across the hose.
  kinked(r) {
    const x = r.whole(105, 140), lane = r.whole(290, 330), low = 225 + r.whole(40, 60);
    return {
      things: [{ ...sweep(x, 225, 205, r.whole(0, 7)), hose: [[x, 237], [x, low], [W, low]] }, mower(12, r.whole(0, 11), [lane, 60], [lane, low + 50])],
      long: low + 75,
    };
  },
  // A snake can drive: it lies where a mower goes by.
  driver(r) {
    const at = r.whole(92, 98);
    return { things: [lie(r.whole(130, 160), 60, 105), mower(12, r.whole(0, 11), [r.whole(70, 90), at], [370, at], [370, at - 70])], long: 140 };
  },
};

// What a part is about: the pattern that brings its rule about, and what else
// can be in it. The names say the rule, once each.
const PARTS = [
  { name: "WATER STOPS A MOWER.", has: "washed", with: ["fans", "gates", "slalom", "lane", "across"] },
  { name: "A SNAKE CAN DRIVE.", has: "driver", with: ["coils", "gaps", "across", "guarded", "lane"] },
  { name: "A MOWER STOPS WATER.", has: "kinked", with: ["pair", "lane", "slalom", "guarded", "gates"] },
];
const LAST = { name: "ALL OF IT AT ONCE", with: Object.keys(PATTERNS) };

function mirror(t) {
  const flip = (p) => p.map(([x, at]) => [W - x, at]);
  if (t.route) return { ...t, route: flip(t.route) };
  return { ...t, x: W - t.x, ...(t.dir ? { dir: -t.dir } : {}), ...(t.swing ? { from: t.from + t.round / 2 } : {}), ...(t.hose ? { hose: flip(t.hose) } : {}) };
}
function moved(t, by) {
  const down = (p) => p.map(([x, at]) => [x, at + by]);
  return t.route ? { ...t, route: down(t.route) } : { ...t, at: t.at + by, ...(t.hose ? { hose: down(t.hose) } : {}) };
}

export function mixYard(random, hard = 0) {
  const order = [...random.shuffle(PARTS), LAST], share = (YARD.long - 20 - FROM) / order.length, least = 86 - hard * 10;
  const parts = [], things = [], laid = [];
  order.forEach((part, n) => {
    // As many patterns as fit, its own among them, none of them twice.
    const made = [];
    let left = share;
    for (const name of [...(part.has ? [part.has] : []), ...random.shuffle(part.with)]) {
      const one = { name, ...PATTERNS[name](random, hard) };
      if (one.long + least > left) continue;
      left -= one.long + least;
      made.push(one);
    }
    // In any order, but nothing twice in a row across two parts, either.
    let row = random.shuffle(made);
    if (row[0].name === laid.at(-1)?.name) row = [...row.slice(1), row[0]];
    let at = FROM + share * n;
    parts.push({ name: part.name, at: n ? Math.round(at - least / 2) : 0 });
    for (const { name, things: more, long } of row) {
      at += left / row.length / 2;
      for (const t of random.maybe(0.5) ? more.map(mirror) : more) things.push(moved(t, Math.round(at)));
      laid.push({ name, at: Math.round(at) });
      at += long + least + left / row.length / 2;
    }
  });
  return { ...YARD, acts: true, parts, things, laid, ...furnish(things, random) };
}

// What can't hurt goes where the least is in its way: the signs in the order of
// their stories, and a few hoses that belong to nothing.
const SIGNS = ["lawn.grass", "lawn.water", "chair.wanted", "lawn.wakes", "lawn.mow", "chair.barks", "lawn.door"];

function furnish(things, random) {
  const boxes = things.map(boxOf), taken = [];
  const inTheWay = (x, at, wide, high) => [...boxes, ...taken].reduce((sum, [l, t, r, b]) =>
    sum + Math.max(0, Math.min(r, x + wide) - Math.max(l, x - wide)) * Math.max(0, Math.min(b, at + high) - Math.max(t, at - high)), 0);
  // The best spot near where it should be.
  const spot = (at, xs, wide, high, far) => {
    let best = null;
    for (const x of random.shuffle(xs)) for (let by = -far; by <= far; by += 20) {
      const cost = inTheWay(x, at + by, wide, high) + Math.abs(by) * 4;
      if (!best || cost < best.cost) best = { x, at: Math.round(at + by), cost };
    }
    taken.push([best.x - wide, best.at - high - 20, best.x + wide, best.at + high + 20]);
    return { x: best.x, at: best.at };
  };
  const signs = SIGNS.map((text, i) => ({ ...spot(420 + (i + 0.5) * (YARD.long - 420) / SIGNS.length, [84, 356], 80, 34, 260), text }));
  const hoses = [0.2, 0.5, 0.8].map((k) => spot(k * YARD.long, [60, 380], 34, 34, 400));
  return { signs: [...signs, YARD.signs.at(-1)], hoses };
}

function boxOf(t) {
  if (t.route) { const xs = t.route.map((p) => p[0]), ats = t.route.map((p) => p[1]); return [Math.min(...xs) - 22, Math.min(...ats) - 22, Math.max(...xs) + 22, Math.max(...ats) + 22]; }
  if (t.kind === "sweep") return [t.x - t.far, t.at - t.far, t.x + t.far, t.at + (t.hose ? 60 : 14)];
  if (t.kind === "burst") return [Math.min(t.x, t.x + t.dir * t.far), t.at - 16, Math.max(t.x, t.x + t.dir * t.far), t.at + 16];
  const half = t.half || 40;
  return [t.x - half - 20, t.at - 40, t.x + half + 20, t.at + 30];
}
