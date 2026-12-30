// Random numbers that are the same every time for the same seed. Everything that
// is mixed for a round comes from here, and never from the clock.
export function dice(seed) {
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Around zero, mostly within the spread.
  random.about = (spread) => (random() + random() + random() + random() - 2) * 1.73 * spread;
  random.from = (low, high) => low + random() * (high - low);
  random.whole = (low, high) => low + Math.floor(random() * (high - low + 1)); // both ends count
  random.one = (list) => list[Math.floor(random() * list.length)];
  random.maybe = (chance) => random() < chance;
  random.shuffle = (list) => {
    const all = [...list];
    for (let i = all.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; }
    return all;
  };
  return random;
}
