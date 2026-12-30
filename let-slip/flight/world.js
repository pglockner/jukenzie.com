// The flight, and the small game one can play on the way: the rules, without a
// screen or a speaker. What happened is left in world.events.
//   input: { x: -1..1, to: where the stick should go, or null, hurry: held? }
//   world.phase: "way", then "there"
// Nothing here can go wrong for the dog. The mail can only be not delivered.
import { STEP } from "../shared/clock.js";
import { WALL } from "./mail.js";

export const FIELD = 200, STICK_Y = 182, BALL = 4;
export const HEAD = 13; // the helmet behind the stick; the ball bounces off that, too
export const LETTER = { w: 32, h: 16, left: 4, top: 16 };
const ARRIVE = 3.5; // seconds left to fly once all the mail is out

export function newWorld(feel, { naps = 3, wall = WALL } = {}) {
  const letters = [];
  wall.forEach((row, r) => Array.from(row, (kind, c) => {
    if (kind !== ".") letters.push({ kind, x: LETTER.left + (c + 0.5) * LETTER.w, y: LETTER.top + (r + 0.5) * LETTER.h });
  }));
  return {
    feel, t: 0, phase: "way", way: 0, speed: 1, naps, letters, total: letters.length, cleared: false,
    stick: { x: FIELD / 2, px: FIELD / 2, v: 0 },
    balls: [], wait: feel.hold, away: 0, missed: 0, events: [],
    emit(type, x, y, more) { this.events.push({ type, x, y, more }); },
  };
}

export function step(world, input) {
  const { feel, stick } = world;
  if (world.phase === "there") return;
  world.t += STEP;

  // The trip goes on by itself, faster for whoever is in a hurry or done here.
  const want = world.cleared ? world.rush : input.hurry ? feel.hurry : 1;
  world.speed += (want - world.speed) * (1 - Math.exp(-3.5 * STEP));
  world.way = Math.min(1, world.way + world.speed * STEP / feel.trip);
  if (world.way >= 1) {
    world.phase = "there";
    world.emit("there", FIELD / 2, 0);
    return;
  }

  stick.px = stick.x;
  const ends = (x) => Math.max(feel.stickHalf, Math.min(FIELD - feel.stickHalf, x));
  if (input.to !== null && input.to !== undefined) {
    const far = ends(input.to) - stick.x, most = 1400 * STEP;
    stick.x += Math.max(-most, Math.min(most, far * (1 - Math.exp(-45 * STEP))));
    stick.v = 0;
  } else {
    stick.v += (input.x * feel.stickSpeed - stick.v) * (1 - Math.exp(-feel.stickEase * STEP));
    stick.x = ends(stick.x + stick.v * STEP);
  }

  if (world.cleared) return;
  if (!world.balls.length) return serve(world);
  for (const b of world.balls) fly(world, b);
  world.balls = world.balls.filter((b) => !b.gone);
  if (!world.letters.length) {
    world.cleared = true;
    world.rush = Math.max(feel.hurry, (1 - world.way) * feel.trip / ARRIVE);
    world.naps++;
    world.balls = [];
    world.emit("cleared", FIELD / 2, FIELD / 2);
  } else if (!world.balls.length) {
    world.missed++;
    world.away = feel.comeBack;
    world.wait = feel.hold;
  }
}

// A missed ball comes back by itself, lies on the stick for a moment, and is off.
function serve(world) {
  if (world.away > 0) {
    world.away -= STEP;
    if (world.away <= 0) world.emit("back", world.stick.x, STICK_Y);
    return;
  }
  world.wait -= STEP;
  if (world.wait > 0) return;
  const { stick } = world, side = Math.sign(stick.x - stick.px) || (stick.x > FIELD / 2 ? -1 : 1);
  const b = { x: stick.x, y: STICK_Y - BALL - HEAD };
  head(world, b, side * 0.35);
  world.balls.push(b);
  world.emit("throw", b.x, b.y);
}

const pace = ({ feel, total, letters }) => Math.min(feel.ballMost, feel.ballSpeed + (total - letters.length) * feel.ballFaster);

// Off upward, at this angle from straight up.
function head(world, b, angle) {
  const v = pace(world);
  b.vx = Math.sin(angle) * v;
  b.vy = -Math.cos(angle) * v;
}

// The angle of the bounce, bent a little toward a letter it would nearly hit:
// straight there, or off a side wall.
function aimed(world, b, angle) {
  let best = null;
  for (const l of world.letters) for (const x of [l.x, -l.x, 2 * FIELD - l.x]) {
    const a = Math.atan2(x - b.x, b.y - l.y);
    if (Math.abs(a) < 1.25 && (best === null || Math.abs(a - angle) < Math.abs(best - angle))) best = a;
  }
  return best !== null && Math.abs(best - angle) < 0.45 ? angle + (best - angle) * world.feel.aim : angle;
}

function fly(world, b) {
  const { feel, stick, letters } = world;
  b.x += b.vx * STEP;
  b.y += b.vy * STEP;
  if ((b.x < BALL && b.vx < 0) || (b.x > FIELD - BALL && b.vx > 0)) { b.vx *= -1; world.emit("wall", b.x, b.y); }
  if (b.y < BALL && b.vy < 0) { b.vy *= -1; world.emit("wall", b.x, b.y); }

  const beside = Math.abs(b.x - stick.x), top = STICK_Y - BALL - Math.sqrt(Math.max(0, HEAD * HEAD - beside * beside));
  if (b.vy > 0 && b.y > top && b.y < STICK_Y + 6 && beside < feel.stickHalf + BALL) {
    b.y = top;
    const off = Math.max(-1, Math.min(1, (b.x - stick.x) / feel.stickHalf));
    head(world, b, aimed(world, b, off * feel.spread * Math.PI / 180));
    world.emit("stick", b.x, b.y);
  }
  if (b.y > FIELD + 12) { b.gone = true; world.emit("lost", b.x, FIELD); }

  for (const l of letters) {
    const dx = b.x - l.x, dy = b.y - l.y;
    const inX = LETTER.w / 2 - 1 + BALL - Math.abs(dx), inY = LETTER.h / 2 - 1 + BALL - Math.abs(dy);
    if (inX <= 0 || inY <= 0) continue;
    // Back the way it came, on the side it came in by.
    if (inX < inY) b.vx = Math.abs(b.vx) * Math.sign(dx || 1); else b.vy = Math.abs(b.vy) * Math.sign(dy || 1);
    letters.splice(letters.indexOf(l), 1);
    world.emit(l.kind === "g" ? "gift" : "letter", l.x, l.y, l);
    if (l.kind === "g") {
      const more = { x: l.x, y: l.y };
      head(world, more, b.vx > 0 ? -0.5 : 0.5);
      world.balls.push(more);
    }
    // As fast as this many letters make it, and never so flat that it hangs about.
    const v = pace(world), k = v / Math.hypot(b.vx, b.vy);
    b.vx *= k;
    b.vy *= k;
    if (Math.abs(b.vy) < v * 0.35) { b.vy = v * 0.35 * Math.sign(b.vy || 1); b.vx = Math.sqrt(v * v - b.vy * b.vy) * Math.sign(b.vx); }
    return;
  }
}
