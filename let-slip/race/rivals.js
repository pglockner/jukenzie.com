// Who else is on the way down, each in a way of their own: the Director slides in
// socks, a robot rolls after the light, and the coffee is late for the meeting, on
// the snack cart. They hurt nobody. What they do is a few rules, each to be seen:
//   whatever is in the way stops one of them: the Director doesn't see boards, the
//   robot kneels under every lamp, and the cart doesn't like curbs;
//   who runs into somebody from behind pushes them on, and is slower for it;
//   the vacuum swallows whoever it gets, and spits them out again, over his head;
//   who has fallen behind makes a run for it (r.run) and comes by, until out of breath.
// They stay with him: outside the picture they are as fast or as slow as it takes. How
// good each of them really is (r.own: a race of their own, without all that) counts at
// the end: only who is ahead of him there makes a run for the light as well.
import { STEP } from "../shared/clock.js";
import { scatter } from "../shared/scatter.js";
import { floorAt, slopeAt } from "./course.js";

export const WHO = {
  director: { tall: 72, pace: 1.0, steep: 1.15, minds: "bar", waits: 1.5 },
  robot: { tall: 54, pace: 1.03, steep: 0.85, minds: "lamp", waits: 1.9 },
  coffee: { tall: 60, pace: 0.98, steep: 1.1, minds: "curb", waits: 1.1 },
};
const NEAR = 40; // so near they touch
const SHY = 2.6; // seconds after that in which he and they (shy), or they (calm), only pass each other
const SEEN = [-210, 760]; // what is in the picture, seen from him, on any screen
const LAST = 2600; // the last stretch: from here on it counts
const INSIDE = 1, FLIGHT = 1.5, OVER = 150; // in the vacuum, and out of it again: seconds, and how high
const FLING = 900; // and at most so much faster than he is

const some = (r, from, to) => from + (to - from) * scatter(r.luck + r.turns++ * 3.7);

// Waiting ahead of him, with nothing going on: at the start, and after every nap.
const afresh = (from, i) => ({ s: from + 130 + i * 115, ps: from + 130 + i * 115, v: 120, stops: 0, gone: false, inside: 0, run: false, shy: 0, calm: 0, out: null, high: 0, tilt: 0 });

export const lineUp = (course, from) => course.rivals.map((who, i) => {
  const r = { who, ...WHO[who], ...afresh(from, i), luck: course.things.at(-1).s % 997 + i * 31, turns: 0 };
  r.goal = some(r, 200, 480);
  r.good = some(r, 0.73, 1.11); // next to a chair that nothing stops
  r.own = { s: r.s, v: 120 };
  return r;
});

// After a nap: they have waited for him, or he only dreamed that they were gone.
export function gather({ rivals, dog }) {
  rivals.forEach((r, i) => Object.assign(r, afresh(dog.s, i)));
}

const downhill = ({ course, feel }, r, s) => feel.cruise * r.pace + slopeAt(course, s) * feel.steep * r.steep;
// What stops them, if they have just come to it.
const trips = ({ course }, r, from, to) => course.things.some((o) => o.kind === r.minds && from < o.s - 8 && to >= o.s - 8);

function races(world, r) {
  const { own } = r, { feel, course } = world;
  own.v += ((feel.cruise + slopeAt(course, own.s) * feel.steep) * r.good - own.v) * (1 - Math.exp(-1.8 * STEP));
  own.s += own.v * STEP;
}

export function stepRivals(world) {
  const { course, dog, chair, vacuum, rivals } = world, left = course.long - dog.s;
  for (const r of rivals) {
    races(world, r);
    r.ps = r.s;
    r.shy = Math.max(0, r.shy - STEP);
    r.calm = Math.max(0, r.calm - STEP);
    const first = r.own.s > dog.s, counts = left < LAST;
    if (r.gone) {
      r.s = vacuum.s;
      if ((r.inside -= STEP) > 0) continue;
      Object.assign(r, { gone: false, inside: 0, run: false, shy: SHY, out: { t: 0, to: counts && !first ? -70 : some(r, 210, 330) } });
      world.emit("spits", r.s, floorAt(course, r.s), r);
    }
    if (r.out) { flies(world, r); continue; }
    r.stops = Math.max(0, r.stops - STEP);
    const far = r.s - dog.s, own = downhill(world, r, r.s);
    if (far < SEEN[0] && r.turns % 3) r.stops = 0; // nobody sees how long it takes, except the vacuum
    if (far < -150 || counts && first && far < 90) r.run = true;
    if (far > (counts && !first ? -90 : r.goal)) { if (r.run) r.goal = some(r, 200, 480); r.run = false; }
    // Somebody ahead looks around more, somebody behind hurries.
    let pace = own * (1 + Math.max(-0.16, Math.min(0.12, -far / 2600))), eager = 1.8;
    if (r.stops) { pace = 0; eager = 9; }
    else if (far < SEEN[0]) { pace = Math.max(own, dog.v) + 260; eager = 5; }
    else if (far > SEEN[1]) { pace = Math.min(own, dog.v) * 0.6; eager = 5; }
    else if (r.run) { eager = 3; pace = Math.max(own, Math.min(own + 340, dog.v + 200)); }
    else if (counts && !first && far > -60) pace = Math.min(pace, own * 0.72); // out of breath
    r.v += (pace - r.v) * (1 - Math.exp(-eager * STEP));
    r.s += r.v * STEP;
    if (r.run && far < -120 && r.s - dog.s >= -120) world.emit("runs", r.s, floorAt(course, r.s), r); // here comes somebody
    if (!r.stops && trips(world, r, r.ps, r.s)) { r.stops = r.waits; r.run = false; world.emit("stops", r.s, floorAt(course, r.s), r); }
    if (vacuum.s > r.s - 20) { r.gone = true; r.inside = INSIDE; r.stops = 0; world.emit("swallows", r.s, floorAt(course, r.s), r); continue; }
    if (!r.calm) for (const o of rivals) if (o !== r && !o.gone && !o.out && o.s > r.s && o.s - r.s < NEAR && r.v > o.v + 30) { push(world, r, o); r.v *= 0.6; r.calm = SHY; }
    if (chair.air || !dog.on || r.shy) continue;
    const ahead = r.s - chair.s;
    if (ahead > 0 && ahead < NEAR && chair.v > r.v + 15) { r.shy = SHY; push(world, chair, r); chair.v *= 0.75; }
    else if (ahead < 0 && ahead > -NEAR && !r.run && r.v > chair.v + 15) { r.shy = SHY; chair.v += 50; r.v *= 0.7; world.emit("shove", r.s, floorAt(course, r.s), { by: r }); }
  }
}

// Out of the vacuum, over his head, and down in front of him.
function flies({ course, dog, events }, r) {
  const { out } = r, left = FLIGHT - out.t;
  out.t += STEP;
  r.v = Math.max(120, dog.v + Math.min(FLING, (dog.s + out.to - r.s) / Math.max(STEP, left)));
  r.s += r.v * STEP;
  const k = Math.min(1, out.t / FLIGHT);
  r.high = 4 * OVER * k * (1 - k);
  r.tilt = -Math.PI * 2 * k;
  if (k < 1) return;
  Object.assign(r, { out: null, high: 0, tilt: 0, v: dog.v });
  events.push({ type: "spat", s: r.s, y: floorAt(course, r.s), more: r });
}

function push(world, by, r) {
  r.v = Math.max(r.v, by.v) * 1.1 + 50;
  r.stops = 0;
  world.emit("shove", r.s, floorAt(world.course, r.s), { by, r });
}

// Whose head he comes down on, if anybody's: from above it is fine, as always. But
// where the seat is below him it is the seat he gets.
export function headUnder({ course, feel, dog, chair, rivals }) {
  if (Math.abs(chair.s - dog.s) <= feel.catches) return;
  return rivals.find((r) => {
    const d = Math.abs(r.s - dog.s), top = floorAt(course, r.s) - r.tall;
    return !r.gone && !r.out && !r.shy && d < 24 && dog.py <= top + 6 && dog.y >= top;
  });
}

// One more than are ahead of him.
export const placeOf = ({ dog, rivals }) => 1 + rivals.filter((r) => !r.gone && r.s > dog.s).length;
