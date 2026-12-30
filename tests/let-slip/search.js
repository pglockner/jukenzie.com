// The parts that finding a way needs: copies of a world, how far it is from
// everywhere, and a queue. Used by run.players.js.
import { TILE } from "../../let-slip/run/map.js";

export function clone(w) {
  const things = w.things.map((t) => ({ ...t }));
  const twin = (t) => (t ? things[w.things.indexOf(t)] : t);
  const c = { ...w, things, rides: w.rides.map(twin), blobs: w.blobs.map((b) => ({ ...b })), events: [], found: [...w.found],
    bed: twin(w.bed), ship: twin(w.ship), reactor: twin(w.reactor) };
  for (const t of things) { if (t.awe) t.awe = twin(t.awe) || { phase: "rest" }; if (t.on) t.on = twin(t.on) || t.on; if (t.taken) t.taken = twin(t.taken) || t.taken; }
  c.dog = { ...w.dog, ride: twin(w.dog.ride) };
  c.emit = (type) => { if (type === "hit") c.dead = true; };
  return c;
}

// Tiles to go from everywhere to the goal, walls respected. Of gravity only this:
// nobody gets higher than a jump above something to stand on nearby.
const JUMP = 4;
function heights(map) {
  const stands = (c, r) => !map.solid(c, r) && (map.solid(c, r + 1) || map.ledge(c, r + 1)), can = new Set();
  for (let r = 0; r < map.h; r++) for (let c = 0; c < map.w; c++) if (stands(c, r)) {
    for (let up = 1; up <= JUMP; up++) for (let side = -JUMP; side <= JUMP; side++) can.add((r - up) * map.w + c + side);
  }
  return can;
}
export function distances(map, goal) {
  const can = heights(map);
  const far = new Float64Array(map.w * map.h).fill(Infinity);
  let edge = [[goal.col, goal.row]];
  far[goal.row * map.w + goal.col] = 0;
  while (edge.length) {
    const next = [];
    for (const [c, r] of edge) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c2 = c + dc, r2 = r + dr;
      if (c2 < 0 || r2 < 0 || c2 >= map.w || r2 >= map.h || map.solid(c2, r2) || map.bath(c2, r2)) continue;
      if (map.flap(c, r) && map.flap(c, r) !== -dc) continue; // flaps open one way
      if (map.ledge(c, r) && dr === -1) continue; // no way down through a ledge
      if (dr === 1 && !can.has(r * map.w + c)) continue; // too high to get up there
      const d = far[r * map.w + c] + 1;
      if (d < far[r2 * map.w + c2]) { far[r2 * map.w + c2] = d; next.push([c2, r2]); }
    }
    edge = next;
  }
  return far;
}

export function heap() {
  const a = [];
  const swap = (i, j) => { [a[i], a[j]] = [a[j], a[i]]; };
  return {
    get size() { return a.length; },
    push(n) {
      a.push(n);
      for (let i = a.length - 1; i && a[(i - 1) >> 1].f > a[i].f; i = (i - 1) >> 1) swap(i, (i - 1) >> 1);
    },
    pop() {
      const top = a[0], last = a.pop();
      if (a.length) {
        a[0] = last;
        for (let i = 0; ;) {
          let m = i;
          for (const k of [2 * i + 1, 2 * i + 2]) if (k < a.length && a[k].f < a[m].f) m = k;
          if (m === i) break;
          swap(i, m);
          i = m;
        }
      }
      return top;
    },
  };
}

// Seconds of running left from where the dog is.
export const secondsLeft = (far, w) =>
  far[Math.floor((w.dog.y - 25) / TILE) * w.map.w + Math.floor(w.dog.x / TILE)] * TILE / w.feel.runSpeed;
