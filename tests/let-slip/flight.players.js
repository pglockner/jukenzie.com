// How long does it take to deliver all the mail, for players of several kinds?
//   bun tests/let-slip/flight.players.js [players]
// A player looks where the ball will come down, late and not quite exactly, and
// moves the arrow keys. 0 is as good as it gets, 3 is very clumsy.
import { FEEL } from "../../let-slip/flight/feel.js";
import { BALL, FIELD, newWorld, step, STICK_Y } from "../../let-slip/flight/world.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { dice } from "./random.js";

export function comesDown(b) {
  const t = (STICK_Y - BALL - b.y) / b.vy, span = FIELD - 2 * BALL;
  const x = ((b.x + b.vx * t - BALL) % (2 * span) + 2 * span) % (2 * span);
  return { t, x: BALL + (x > span ? 2 * span - x : x) };
}

export function flightPlayer(clumsy, random) {
  const late = Math.round((clumsy ? 0.1 + 0.07 * clumsy : 0) / STEP), seen = [];
  let off = 0, ball = null, asleep = 0;
  return (world) => {
    seen.push(world.balls.map((b) => ({ ...b, id: b })));
    if (seen.length > late + 1) seen.shift();
    const down = seen[0].filter((b) => b.vy > 0).sort((a, b) => comesDown(a).t - comesDown(b).t)[0];
    let x = 0;
    if (down) {
      if (down.id !== ball) {
        ball = down.id;
        off = random.about(world.feel.stickHalf * (0.35 + clumsy * 0.33));
        if (random() < 0.04 * clumsy) asleep = 0.6;
      }
      const far = comesDown(down).x + off - world.stick.x;
      x = Math.abs(far) < 4 ? 0 : Math.sign(far);
    } else ball = null;
    asleep -= STEP;
    return { x: asleep > 0 ? 0 : x, to: null, hurry: false };
  };
}

if (import.meta.main) {
  const PLAYERS = Number(process.argv[2] || 200), feel = { ...fresh(FEEL), trip: 1e6 };
  for (const clumsy of [0, 1, 2, 3]) {
    const times = [];
    let missed = 0;
    for (let p = 0; p < PLAYERS; p++) {
      const world = newWorld(feel), play = flightPlayer(clumsy, dice(p * 7 + clumsy));
      while (!world.cleared && world.t < 400) { step(world, play(world)); world.events.length = 0; }
      times.push(world.cleared ? world.t : Infinity);
      missed += world.missed;
    }
    times.sort((a, b) => a - b);
    const at = (q) => times[Math.floor(q * (PLAYERS - 1))].toFixed(0);
    const share = (s) => `${s} s: ${Math.round(times.filter((t) => t <= s).length / PLAYERS * 100)}%`;
    console.log(`clumsiness ${clumsy}: half are done in ${at(0.5)} s, nine of ten in ${at(0.9)} s; within ${[45, 60, 75, 90].map(share).join(", ")}; ${(missed / PLAYERS).toFixed(1)} balls missed`);
  }
}
