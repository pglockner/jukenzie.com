// Who guards a base this time, and which of its floors are iced or grown over.
// The places are in the base (see bases/); what is put there is known to be fair,
// and in some places it is something that the next one can act on.
//   guard(base, random, hard), guardLast(base, random, hard): a whole base,
//   random from shared/dice.js, hard 0..3
function kit(base, random, hard) {
  const things = { ...base.things }, quick = 1 + hard * 0.06;
  const robot = (left, right, more) => ({ kind: "robot", left, right, dir: random.one([-1, 1]), speed: Math.round(random.whole(72, 88) * quick), ...more });
  const vacuum = (left, right) => ({ kind: "vacuum", left, right });
  const pot = () => ({ kind: "pot", at: Math.round(random.from(0, 1.6) * 10) / 10 });
  const some = (chance, make) => (random.maybe(chance) ? make() : null);
  const put = (all) => { for (const [id, t] of Object.entries(all)) if (t) things[id] = t; };
  // Lasers in a row take turns, from one end or the other; how many is chance.
  const row = (ids, least) => {
    const n = random.whole(least, ids.length), used = random.shuffle(ids).slice(0, n).sort(), gap = random.one([0.9, -0.9, 1.35]);
    used.forEach((id, i) => { things[id] = { kind: "laser", aim: "down", rest: Math.round((1.3 - hard * 0.06) * 100) / 100, at: Math.round(((i * gap + 5.8) % 2.9) * 100) / 100 }; });
    return used;
  };
  // What nobody stands on this time is just floor.
  const map = () => base.map.map((line) => Array.from(line, (ch) => ("#=~<>. ".includes(ch) || things[ch] ? ch : " ")).join(""));
  return { things, robot, vacuum, pot, some, put, row, map };
}

export function guard(base, random, hard = 0) {
  const { things, robot, vacuum, pot, some, put, row, map } = kit(base, random, hard);
  const low = row(["k", "l", "m"], 1 + (hard > 1 ? 1 : 0)), mid = row(["n", "o"], 1), high = row(["p", "q", "r"], 1 + (hard > 0 ? 1 : 0));

  put({
    // The ground hall: a robot among the lasers, somebody on the ice.
    1: low.length < 3 ? some(0.75, () => robot(4, 4)) : null,
    2: random.one([() => robot(2, 8), () => vacuum(2, 8), pot])(),
    // The kitchen. A pot within reach of a vacuum doesn't last.
    ...random.one([
      () => ({ 3: vacuum(4, 8), 4: pot() }),
      () => ({ 3: pot(), 4: pot() }),
      () => ({ 3: robot(4, 6), 4: null }),
      () => ({ 3: pot(), 4: vacuum(6, 5) }),
    ])(),
    5: mid.length < 2 || hard > 1 ? random.one([() => robot(3, 4), pot, () => robot(3, 4)])() : null,
    // Upstairs. None of them comes to the bed,
    // where he may be lying, or to the shaft, where he comes up.
    ...random.one([
      () => ({ 6: vacuum(2, 4), 8: pot() }),
      () => ({ 6: robot(2, 4), 8: null }),
      () => ({ 6: pot(), 8: pot() }),
      () => ({ 6: null, 8: vacuum(6, 0) }),
    ])(),
    7: high.length < 3 ? random.one([() => robot(5, 5), () => robot(5, 5), pot])() : null,
  });

  const [always, ...more] = base.frozen, ice = [always, ...random.shuffle(more).slice(0, random.whole(2, 3 + (hard > 1 ? 1 : 0)))];
  return { ...base, map: map(), things, ice };
}

// In the streets there is something for the chair to run into, and somebody who
// would like to sit down. Where the curb throws him nobody waits, and no laser
// hangs over a street: one can't brake for it.
export function guardLast(base, random, hard = 0) {
  const { things, robot, vacuum, pot, some, put, row, map } = kit(base, random, hard);
  const up = row(["k", "l"], 1), down = hard > 1 || random.maybe(0.5) ? row(["m", "n"], 1) : [];
  put({
    ...random.one([
      () => ({ 1: robot(5, 4), 2: robot(3, 4) }),
      () => ({ 1: pot(), 2: robot(4, 4) }),
      () => ({ 1: robot(5, 3), 2: pot() }),
      () => ({ 1: pot(), 2: vacuum(5, 4) }),
    ])(),
    3: random.one([() => robot(2, 2), pot, () => null])(),
    4: up.length < 2 || hard > 1 ? random.one([() => robot(1, 2), pot])() : null,
    ...random.one([
      () => ({ 6: robot(5, 4), 7: robot(4, 3) }),
      () => ({ 6: robot(4, 4), 7: pot() }),
      () => ({ 6: pot(), 7: robot(4, 5) }),
      () => ({ 6: vacuum(3, 3), 7: pot() }),
    ])(),
    8: some(0.6, () => robot(2, 2)),
    5: down.length ? null : some(0.7, random.one([() => robot(2, 2), pot])),
  });
  const [always, too, ...more] = base.grown;
  return { ...base, map: map(), things, grass: [always, too, ...random.shuffle(more).slice(0, random.whole(1, more.length))] };
}
