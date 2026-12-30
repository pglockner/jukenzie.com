// The wave: the rules, without a screen or a speaker. Nothing here is left to
// chance: the same moves meet the same meeting. What happened is in world.events.
//   input: { x: -1..1, to: where the bed should go, or null, bark: held?, cone: held? }
//   world.phase: "on", "won", "lost"
import { STEP } from "../shared/clock.js";
import { BED, FIELD } from "./field.js";
import { KINDS, MEETING, SEATS } from "./meeting.js";
import { ARRIVE, createPath, DIVES, onceMore, stairs } from "./paths.js";

export const NAP = 0.9; // seconds from a hit to being up again
const GRACE = 1.6; // seconds after that in which nothing can happen to the dog
const LEAST = 11; // beats an item takes, even if it is dealt with quickly
const AGAIN = 2; // naps for another try
const DRAFT = { falls: 105, back: 330 }; // speeds of the very first bullet point

// open: has the meeting begun? Until it has, only the chair is there, and one
// can steer and try the cone, but not bark: that is what opens it.
// draft: should the first bullet point be a harmless one? acts: does what they throw also reach each other? (See reading().)
export function newWorld(feel, { naps = 3, meeting = MEETING, seats = SEATS, acts = false, open = true, draft = true } = {}) {
  const world = {
    feel, meeting, seats, acts, open, draft: draft ? "due" : null, t: 0, beat: 0, phase: "on", naps, item: 0, began: 0, nap: 0, grace: 0, hits: 0,
    bed: { x: FIELD.w / 2, px: FIELD.w / 2, v: 0 }, wait: 0,
    cone: { up: false, left: 1, held: false },
    barks: [], shots: [], aliens: [], cart: null, next: null, throws: 0, turn: 0, events: [],
    emit(type, x, y, more) { this.events.push({ type, x, y, more }); },
  };
  for (const g of meeting[0].come) comeIn(world, g);
  return world;
}

// The bark that does it is the first one that comes out.
export function callToOrder(world) {
  world.open = true;
  world.began = world.t;
  barks(world);
}

function comeIn(world, { kind, many, path, at, gap, drops }) {
  const free = world.seats[kind].filter(([x, y]) => !world.aliens.some((a) => a.seat.x === x && a.seat.y === y));
  // From the side they come in on, front row first.
  const from = ARRIVE[path][0][0] > FIELD.w / 2 ? 1 : -1;
  free.sort((p, q) => (from > 0 ? p[0] < 220 : p[0] > 220) - (from > 0 ? q[0] < 220 : q[0] > 220));
  const way = createPath(ARRIVE[path], { corners: path === "stairs" });
  free.slice(0, many).forEach(([x, y], i) => world.aliens.push({
    kind, seat: { x, y }, x: -100, y: -100, state: "away", path: way, s: 0, comes: world.beat + at + i * gap, drops: !!drops && i % 6 === 2,
    left: KINDS[kind].takes, hurt: 0, wait: 0, spin: 0, side: x < FIELD.w / 2 ? -1 : 1, went: 0,
  }));
}

// Another try, from the item it was. Whoever has left is not coming back.
export function tryAgain(world) {
  const { feel, meeting, seats, acts, item, hits } = world, again = newWorld(feel, { naps: AGAIN, meeting, seats, acts, draft: false });
  Object.assign(again, { item, hits, beat: meeting[item].from, aliens: [], next: Math.ceil(meeting[item].from) + 8, throws: meeting[item].from + 9.5 });
  for (const [kind, path] of [["member", "left"], ["clerk", "stairs"], ["chair", "above"]]) {
    comeIn(again, { kind, path, at: 1, gap: 0.5, many: world.aliens.filter((a) => a.kind === kind).length });
  }
  return again;
}

const ease = (rate) => 1 - Math.exp(-rate * STEP);

// Where someone's seat is right now. The ranks sway as one, until the chair has
// gone: then everybody sways as they please.
export function seatOf(world, a) {
  const own = world.unruly ? a.seat.x * 0.031 + a.seat.y * 0.017 : 0;
  const beat = world.t / world.feel.beat;
  return [a.seat.x + Math.sin(beat * Math.PI / 4 + own) * 30, a.seat.y + Math.sin(beat * Math.PI / 2 + own * 2) * 4];
}

export function step(world, input) {
  if (world.phase !== "on") return;
  // During a nap everything stands still, so that one can see what it was.
  if (world.nap > 0) {
    world.nap -= STEP;
    if (world.nap <= 0) wake(world);
    return;
  }
  world.t += STEP;
  if (world.open) world.beat += STEP / world.feel.beat;
  world.grace = Math.max(0, world.grace - STEP);

  steer(world, input);
  wearCone(world, input);
  barking(world, input);
  if (world.open) chairing(world);
  for (const a of world.aliens) MOVES[a.state](a, world);
  if (world.cart) rolling(world, world.cart);
  for (const a of world.aliens) { a.hurt = Math.max(0, a.hurt - STEP); if (a.snack > 0) a.snack -= STEP; a.spin *= 1 - 1.5 * STEP; }
  shooting(world);
  if (!world.aliens.length && world.item === world.meeting.length - 1) {
    world.phase = "won";
    world.shots = [];
    world.emit("won", FIELD.w / 2, FIELD.h / 2);
    return;
  }
  meet(world);
}

function steer({ feel, bed, cone }, input) {
  const slow = cone.up ? 0.6 : 1, edge = (x) => Math.max(32, Math.min(FIELD.w - 32, x));
  bed.px = bed.x;
  if (input.to !== null && input.to !== undefined) {
    const most = 1000 * slow * STEP;
    bed.x += Math.max(-most, Math.min(most, (edge(input.to) - bed.x) * ease(feel.bedFollow * slow)));
    bed.v = 0;
  } else {
    bed.v += (input.x * feel.bedSpeed * slow - bed.v) * ease(feel.bedEase);
    bed.x = edge(bed.x + bed.v * STEP);
  }
}

// Is the draft on its way down? The cone lasts for as long as that takes.
const falling = ({ draft }) => !!draft && draft !== "due" && !draft.back && !draft.gone;

// One press, one cone: it stays on for a moment at most, and once it is off all of
// it has to come back before it can be worn again, however short that was. So it is
// something to time. A press too early is answered, too.
function wearCone(world, input) {
  const { cone, feel, bed } = world, was = cone.up, pressed = input.cone && !cone.held;
  cone.held = !!input.cone;
  if (pressed && !was) { if (cone.left >= 1) cone.up = true; else world.emit("notyet", bed.x, BED.y); }
  if (cone.up) {
    if (!falling(world)) cone.left -= STEP / feel.coneTime;
    if (!input.cone || cone.left <= 0) { cone.up = false; cone.left = 0; }
  } else if (cone.left < 1) {
    cone.left = Math.min(1, cone.left + STEP / feel.coneRest);
    if (cone.left >= 1) world.emit("ready", bed.x, BED.y);
  }
  if (cone.up !== was) world.emit(cone.up ? "cone" : "bare", bed.x, BED.y);
}

function barks(world) {
  const { feel, bed } = world;
  if (world.wait > 0 || world.cone.up || world.barks.length >= feel.barkMost) return;
  world.wait = feel.barkEvery;
  world.barks.push({ x: bed.x, y: BED.top - 18, wide: feel.barkWide, goes: feel.barkGoes, met: [] });
  world.emit("bark", bed.x, BED.top - 18);
}

function barking(world, input) {
  const { feel } = world;
  world.wait = Math.max(0, world.wait - STEP);
  if (input.bark && world.open) barks(world);
  for (const b of world.barks) {
    b.y -= feel.barkSpeed * STEP;
    b.wide += feel.barkGrow * STEP;
    if (world.cart && b.goes > 0 && onCart(world.cart, b, b.wide)) { b.goes = 0; world.cart.tips ??= CART.shakes; world.emit("clank", b.x, b.y, world.cart); }
    for (const a of world.aliens) {
      const k = KINDS[a.kind];
      if (a.state === "away" || b.goes <= 0 || b.met.includes(a) || Math.abs(a.x - b.x) > k.half + b.wide || Math.abs(a.y - b.y) > k.tall + 5) continue;
      b.met.push(a);
      b.goes--;
      told(world, a, feel.barkForce);
    }
  }
  world.barks = world.barks.filter((b) => b.goes > 0 && b.y > -20);
}

// Someone has been barked at.
function told(world, a, force) {
  a.left -= force;
  a.hurt = 0.25;
  a.spin += 9;
  world.emit(a.left > 0 ? "told" : "leave", a.x, a.y, a);
  if (a.left <= 0) {
    world.aliens = world.aliens.filter((b) => b !== a);
    if (a.kind === "chair") { world.unruly = true; world.emit("nochair", a.x, a.y); }
  }
}

// The agenda: which item it is, and who may leave the ranks next.
function chairing(world) {
  const more = world.meeting[world.item + 1];
  if (more && (world.beat >= more.from || (world.aliens.length <= more.left && world.t - world.began > LEAST * world.feel.beat))) {
    world.item++;
    world.began = world.t;
    // Ahead of time or not, from here on the clock is that of the agenda.
    const early = Math.max(0, more.from - world.beat);
    world.beat += early;
    for (const a of world.aliens) { a.comes += early; a.went += early; }
    world.next = Math.ceil(world.beat) + 1;
    world.throws = world.next + 1.5;
    for (const g of more.come) comeIn(world, g);
    if (more.cart && !world.cart) world.cart = { x: more.cart > 0 ? -CART.half : FIELD.w + CART.half, y: CART.y, way: more.cart, waits: 3 * world.feel.beat, load: [], tips: null, rolled: 0 };
    world.emit("item", FIELD.w / 2, 0, more);
  }
  if (world.draft && drafting(world)) return;
  const item = world.meeting[world.item];
  if (item.throws && world.beat >= world.throws) throwing(world, item);
  if (!item.every || world.beat < world.next) return;
  world.next += item.every;
  // One of them, or two at once from both sides.
  const first = raising(world, item);
  if (first && item.pairs) raising(world, item, -first.side);
}

// Someone puts a hand up, to leave the ranks. side: from this one only
function raising(world, item, side) {
  const out = world.aliens.filter((a) => a.state !== "rank" && a.state !== "home" && !a.throws).length;
  if (out >= item.most) return null;
  // Everybody in turn; whoever's turn it is but isn't there is skipped.
  for (let i = 0; i < item.who.length; i++) {
    const kind = item.who[world.turn++ % item.who.length];
    const able = world.aliens.filter((a) => a.state === "rank" && a.kind === kind && (!side || a.side === side));
    if (!able.length) continue;
    // Whoever has waited longest; from the outside in.
    const a = able.sort((p, q) => p.went - q.went || Math.abs(q.seat.x - 220) - Math.abs(p.seat.x - 220) || q.seat.y - p.seat.y)[0];
    a.went = world.beat;
    Object.assign(a, { state: "hand", wait: world.feel.hand, again: !!item.again });
    world.emit("hand", a.x, a.y, a);
    return a;
  }
  return null;
}

// From the ranks: a hand goes up there, too, and then a bullet point comes down to
// where the bed was. It is always someone a little to one side.
const offSide = (a, bed) => Math.abs(Math.abs(a.x - bed.x) - 90);
function throwing(world, item) {
  world.throws = Math.max(world.throws, world.beat) + item.throws;
  const [a] = world.aliens.filter((b) => b.kind === "member" && b.state === "rank").sort((p, q) => offSide(p, world.bed) - offSide(q, world.bed));
  if (!a) return;
  Object.assign(a, { state: "hand", wait: world.feel.hand, throws: true });
  world.emit("hand", a.x, a.y, a);
}

// The first bullet point of all is only a draft. It can't hurt, it falls slowly
// and toward the bed, and nobody else leaves the ranks meanwhile: so one can see
// what the cone is for. Says whether everybody else has to wait.
function drafting(world) {
  const is = (...states) => world.aliens.some((a) => states.includes(a.state));
  if (world.draft !== "due") {
    if (world.shots.includes(world.draft)) return true;
    world.draft = null;
    world.next = Math.ceil(world.beat) + 2;
    return true;
  }
  if (is("away", "arrive", "hand")) return true;
  // From the front row, and not from right above, where the barks go.
  const off = (a) => offSide(a, world.bed) - a.seat.y * 2;
  const [a] = world.aliens.filter((b) => b.kind === "member" && b.state === "rank").sort((p, q) => off(p) - off(q));
  if (!a) return is("home");
  Object.assign(a, { state: "hand", wait: world.feel.hand, drafts: true });
  world.emit("hand", a.x, a.y, a);
  return true;
}

function follow(a, speed) {
  a.s += speed * STEP;
  [a.x, a.y] = a.path.at(a.s);
  return a.s >= a.path.long;
}

// What an alien does, by what state it is in.
const MOVES = {
  away(a, world) {
    if (world.beat < a.comes) return;
    a.state = "arrive";
    [a.x, a.y] = a.path.at(0);
  },
  arrive(a, world) {
    // Some have something to say on the way in.
    if (a.drops && a.s > 60 && a.y > 130 && a.y < 260) { a.drops = false; point(world, a, 0.4); }
    if (follow(a, a.kind === "chair" ? 170 : world.feel.comeSpeed)) a.state = "home";
  },
  // Back to the seat, gently.
  home(a, world) {
    const [x, y] = seatOf(world, a), d = Math.hypot(x - a.x, y - a.y), go = Math.min(d, Math.max(40, Math.min(260, d * 4)) * STEP);
    if (d < 2) { a.state = "rank"; return; }
    a.x += (x - a.x) / d * go;
    a.y += (y - a.y) / d * go;
  },
  rank(a, world) { [a.x, a.y] = seatOf(world, a); },
  // Nobody leaves without raising a hand first.
  hand(a, world) {
    [a.x, a.y] = seatOf(world, a);
    a.wait -= STEP;
    if (a.wait > 0) return;
    if (a.drafts) {
      a.drafts = false;
      a.state = "rank";
      world.draft = { x: a.x, y: a.y + KINDS[a.kind].tall, vx: 0, vy: DRAFT.falls, back: false, draft: true, from: a };
      world.shots.push(world.draft);
      world.emit("point", a.x, a.y, a);
      return;
    }
    if (a.throws) {
      a.throws = false;
      a.state = "rank";
      point(world, a, 0.6);
      return;
    }
    a.s = 0;
    a.said = 0;
    a.from = [a.x, a.y];
    a.state = { member: "dive", clerk: "write", chair: "swing" }[a.kind];
    if (a.kind === "member") a.path = DIVES[world.meeting[world.item].dive || "swoop"](a.x, a.y, a.side, world.bed.x);
    if (a.kind === "clerk") a.path = stairs(a.x, a.y, -a.side);
    world.emit("dive", a.x, a.y, a);
  },
  dive(a, world) {
    const over = follow(a, world.feel.diveSpeed);
    if (!a.said && a.y > 250 && world.meeting[world.item].drops) { a.said = 1; point(world, a, 0.3); }
    if (!over) return;
    // Out below, back in from above: to the seat, or right through once more.
    a.x = a.seat.x;
    a.y = -40;
    if (!a.again) { a.state = "home"; return; }
    Object.assign(a, { again: false, s: 0, said: 0, path: onceMore(a.x, a.side, world.bed.x) });
    world.emit("again", a.x, 0, a);
  },
  write(a, world) {
    if (a.s < a.path.long) {
      follow(a, world.feel.diveSpeed * 0.75);
      a.wait = 1;
      return;
    }
    a.wait -= STEP;
    if (a.wait <= 0 && !a.said) { a.said = 1; for (const s of [-1, 0, 1]) point(world, a, 0.35, s * 46); a.wait = 0.5; }
    else if (a.wait <= 0) a.state = "home";
  },
  swing(a, world) {
    a.s += STEP;
    // Four times across, lower and then higher again, on the beat.
    const q = a.s / world.feel.beat, long = 16, low = Math.sin(Math.min(1, q / long) * Math.PI);
    a.x = a.from[0] + Math.sin(q * Math.PI / 4) * 165 * Math.min(1, low * 2) + (FIELD.w / 2 - a.from[0]) * Math.min(1, q / 2);
    a.y = a.from[1] + low * 190;
    if (q > 2 + a.said * 4 && q < long - 1) { a.said++; point(world, a, 0.25); }
    if (q >= long) a.state = "home";
  },
};

// A bullet point falls, leaning a little toward the bed.
function point(world, a, lean, vx = 0) {
  if (a.y > 340 || a.y < 20) return; // never from so near that one couldn't get away
  const v = world.feel.shotSpeed, side = Math.max(-70, Math.min(70, (world.bed.x - a.x) * lean));
  world.shots.push({ x: a.x, y: a.y + KINDS[a.kind].tall, vx: side + vx, vy: v, back: false, from: a });
  world.emit("point", a.x, a.y, a);
}

function shooting(world) {
  for (const s of world.shots) {
    if (s.draft) aimed(world, s);
    s.x += s.vx * STEP;
    s.y += s.vy * STEP;
    // Sent back off the cone, it counts against whoever wrote it.
    if (s.back) for (const a of world.aliens) {
      const k = KINDS[a.kind];
      if (!s.gone && a.state !== "away" && Math.abs(a.x - s.x) < k.half + 7 && Math.abs(a.y - s.y) < k.tall + 7) { s.gone = true; told(world, a, 1); }
    }
  }
  if (world.acts) reading(world);
  world.shots = world.shots.filter((s) => !s.gone && s.y < FIELD.h + 12 && s.y > -12 && s.x > -12 && s.x < FIELD.w + 12);
}

// What one of them has thrown and another one flies into is read by that one,
// who then has no more time for the bed.
function reading(world) {
  for (const a of world.aliens) if (a.reads > 0) a.reads -= STEP;
  for (const s of world.shots) if (!s.back && !s.draft && !s.gone) {
    const a = world.aliens.find((b) => b.state === "dive" && b !== s.from && Math.abs(b.x - s.x) < KINDS[b.kind].half + 14 && Math.abs(b.y - s.y) < KINDS[b.kind].tall + 14);
    if (!a) continue;
    s.gone = true;
    a.state = "home";
    a.reads = 1.4;
    world.emit("read", a.x, a.y, a);
  }
}

// The snack cart rolls through between them and the bed, and hurts nobody. But what
// is thrown lands on it and piles up, and when that is enough, or somebody barks at
// it, all of it slides off at once. A diver who meets the cart takes a cookie and
// goes home.
export const CART = { y: 292, half: 27, tall: 11, rolls: 46, holds: 3, shakes: 0.45 };
const onCart = (cart, { x, y }, wide = 0) => !cart.waits && Math.abs(x - cart.x) < CART.half + wide && Math.abs(y - cart.y) < CART.tall + 4;

function rolling(world, cart) {
  if (cart.waits > 0) {
    cart.waits = Math.max(0, cart.waits - STEP);
    if (!cart.waits) world.emit("cart", FIELD.w / 2, CART.y, cart);
    return;
  }
  cart.px = cart.x;
  cart.x += cart.way * CART.rolls * STEP;
  cart.rolled += CART.rolls * STEP;
  if (cart.x < -CART.half || cart.x > FIELD.w + CART.half) { world.cart = null; return; }
  for (const s of world.shots) if (!s.back && !s.draft && cart.load.length < CART.holds && onCart(cart, s)) {
    s.gone = true;
    cart.load.push(s.from);
    world.emit("lands", s.x, s.y, cart);
  }
  for (const a of world.aliens) if (a.state === "dive" && onCart(cart, a, 8)) {
    Object.assign(a, { state: "home", again: false, snack: 1.6 });
    world.emit("snack", a.x, a.y, a);
  }
  if (cart.load.length >= CART.holds) cart.tips ??= CART.shakes;
  if (cart.tips === null) return;
  cart.tips -= STEP;
  if (cart.tips > 0) return;
  cart.tips = null;
  if (!cart.load.length) return;
  const mid = (cart.load.length - 1) / 2;
  cart.load.forEach((from, i) => world.shots.push({ x: cart.x + (i - mid) * 15, y: cart.y + CART.tall + 8, vx: (i - mid) * 46, vy: world.feel.shotSpeed, back: false, from }));
  cart.load = [];
  world.emit("spill", cart.x, cart.y, cart);
}

// The draft: down to the bed, and from the cone back to whoever wrote it.
function aimed({ bed, aliens }, s) {
  if (!s.back) s.vx = Math.max(-150, Math.min(150, (bed.x - s.x) * 2));
  else if (aliens.includes(s.from)) s.vx = (s.from.x - s.x) / Math.max(0.05, (s.y - s.from.y) / DRAFT.back);
}

function hit(world, by, thing) {
  world.nap = NAP;
  world.hits++;
  world.emit("hit", world.bed.x, BED.y, { by, thing });
}

function meet(world) {
  const { bed, cone } = world;
  if (cone.up) {
    const near = (o, more) => Math.hypot(o.x - bed.x, o.y - (BED.top + 6)) < BED.reach + more;
    for (const s of world.shots) if (!s.back && near(s, 5)) {
      s.back = true;
      s.vy = -Math.abs(s.vy) * 1.8;
      s.vx = (s.x - bed.x) * 4;
      if (s.draft) s.vy = -DRAFT.back;
      world.emit("bounce", s.x, s.y, s);
    }
    for (const a of world.aliens) if (a.state === "dive" && near(a, 10)) {
      a.state = "home";
      told(world, a, 1);
      world.emit("bounce", a.x, a.y);
    }
    return;
  }
  const { draft } = world;
  if (falling(world) && Math.abs(draft.x - bed.x) < BED.half + 3 && draft.y > BED.top - 3) {
    draft.gone = true;
    world.emit("noted", draft.x, draft.y);
  }
  if (world.grace > 0) return;
  const s = world.shots.find((s) => !s.back && !s.draft && Math.abs(s.x - bed.x) < BED.half + 3 && s.y > BED.top - 3 && s.y < BED.bottom);
  if (s) return hit(world, "point", s);
  const a = world.aliens.find((a) => a.state === "dive" && Math.abs(a.x - bed.x) < BED.half + 10 && a.y > BED.top - 8 && a.y < BED.bottom + 6);
  if (a) hit(world, a.kind, a);
}

function wake(world) {
  world.nap = 0;
  if (world.naps <= 0) {
    world.phase = "lost";
    world.emit("lost", world.bed.x, BED.y);
    return;
  }
  world.naps--;
  world.grace = GRACE;
  // The meeting waits for nobody, but it does start over with this item.
  world.shots = [];
  if (world.cart) Object.assign(world.cart, { load: [], tips: null });
  for (const a of world.aliens) if (["dive", "write", "swing", "hand"].includes(a.state)) { a.state = "home"; a.throws = false; }
  if (world.next !== null) world.next = Math.ceil(world.beat) + 3;
  world.throws = Math.ceil(world.beat) + 4.5;
  world.emit("wake", world.bed.x, BED.y);
}
