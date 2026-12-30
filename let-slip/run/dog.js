// How Jukenzie moves. No screen, no sound: only position, speed and the
// kindnesses (early and late jumps, slipping around corners, a leg up).
// x is the middle of the dog, y the soles of the paws. Down is positive.
import { TILE } from "./map.js";

export const DOG = { half: 20, tall: 50 };
const EPS = 0.001;

export function newDog(x, y) {
  return {
    x, y, px: x, py: y, vx: 0, vy: 0, face: 1,
    grounded: true, jumping: false,
    held: true, // a key that is already down when a dog gets up is not a jump
    early: 0, late: 0, ride: null,
    kept: 0, keptFor: 0, // speed lost to a wall in the air, and how long it can still come back
    through: 0, // dropping through a ledge on purpose
    icy: false, // are the paws on ice?
    flung: false, // faster in the air than he can run, thanks to a chair
  };
}

const toward = (v, target, by) =>
  v < target ? Math.min(v + by, target) : Math.max(v - by, target);

// rides: things a dog can stand on, each { x, half, top, dx }. One that rolls
// takes him along, and he pushes it (see the chair in things.js).
// ice: which floor tiles are iced ("column,row"), if any.
export function stepDog(dog, input, feel, map, rides, dt, emit, ice) {
  dog.px = dog.x;
  dog.py = dog.y;

  const pressed = input.jump && !dog.held;
  dog.held = input.jump;
  dog.early = pressed ? feel.early : Math.max(0, dog.early - dt);
  dog.late = dog.grounded ? feel.late : Math.max(0, dog.late - dt);

  // Left and right.
  const seat = dog.grounded && dog.ride?.rolls ? dog.ride : null;
  const icy = dog.grounded && dog.icy, want = input.x * (icy ? feel.iceSpeed : feel.runSpeed);
  if (input.x) dog.face = input.x < 0 ? -1 : 1;
  let rate;
  if (icy) {
    rate = !input.x ? feel.iceDrag : dog.vx * input.x < 0 ? feel.iceTurn : feel.iceAccel;
  } else if ((ice || dog.flung) && !dog.grounded && dog.vx * input.x > feel.runSpeed) {
    rate = feel.airDrag; // what the ice or a chair has given him, a jump keeps
  } else if (dog.grounded) {
    rate = !input.x ? feel.stopDrag : dog.vx * input.x < 0 ? feel.turnAccel : feel.runAccel;
  } else {
    rate = input.x ? feel.airAccel : feel.airDrag;
  }
  dog.vx = seat ? seat.vx : toward(dog.vx, want, rate * dt);
  if (dog.grounded) dog.flung = false;

  // A wall that was only brushed on the way past gives the speed back.
  if (dog.keptFor > 0) {
    dog.keptFor -= dt;
    if (dog.grounded || dog.kept * input.x <= 0) dog.keptFor = 0;
    else if (!wallAt(dog, Math.sign(dog.kept), map)) { dog.vx = dog.kept; dog.keptFor = 0; }
  }

  // Jump, also when it was pressed a little early or a little late.
  if (dog.early > 0 && (dog.grounded || dog.late > 0)) {
    dog.vy = -(feel.jumpSpeed + Math.abs(dog.vx) * feel.runLift);
    dog.jumping = true;
    dog.grounded = false;
    dog.early = dog.late = 0;
    dog.ride = null;
    dog.flung = !!seat;
    emit("jump", dog.x, dog.y);
  }

  // Gravity.
  let g = dog.vy < 0 ? feel.gravityUp : feel.gravityDown;
  if (dog.vy < 0 && dog.jumping && !input.jump) g = feel.gravityCut;
  else if (input.jump && Math.abs(dog.vy) < feel.hangSpeed && !dog.grounded) g *= feel.hangGravity;
  dog.vy = Math.min(dog.vy + g * dt, feel.maxFall);
  if (dog.vy >= 0) dog.jumping = false;

  if (dog.ride) moveX(dog, dog.ride.dx, feel, map);
  if (dog.carried) moveX(dog, dog.carried, feel, map);
  const { vx } = dog;
  if (dog.ride && seat) moveX(dog, (seat.x - dog.x) * Math.min(1, dt * 14), feel, map); // to the middle of it
  else moveX(dog, vx * dt, feel, map);
  if (vx && !dog.vx && !dog.grounded && dog.keptFor <= 0) { dog.kept = vx; dog.keptFor = feel.keepSpeed; }
  dog.through = input.down ? 0.25 : Math.max(0, dog.through - dt);
  moveY(dog, dog.vy * dt, feel, map, rides, emit, ice);
}

function rowsOf(dog) {
  return [Math.floor((dog.y - DOG.tall + EPS) / TILE), Math.floor((dog.y - EPS) / TILE)];
}

function wallAt(dog, dir, map) {
  const col = Math.floor((dog.x + dir * (DOG.half + 2)) / TILE), [top, bottom] = rowsOf(dog);
  for (let row = top; row <= bottom; row++) if (map.solid(col, row) || map.flap(col, row) === -dir) return true;
  return false;
}

function moveX(dog, dx, feel, map) {
  if (!dx) return;
  const dir = dx < 0 ? -1 : 1;
  const before = Math.floor((dog.x + dir * (DOG.half - EPS)) / TILE);
  dog.x += dx;
  const col = Math.floor((dog.x + dir * (DOG.half - EPS)) / TILE);
  const [top, bottom] = rowsOf(dog);
  // A flap only stops a dog that is not already in it.
  const stops = (row) => map.solid(col, row) || (col !== before && map.flap(col, row) === -dir);
  let low = false, high = false;
  for (let row = top; row <= bottom; row++) {
    if (!stops(row)) continue;
    if (row === bottom) low = true; else high = true;
  }
  if (!low && !high) return;
  const ledge = bottom * TILE;
  if (low && !high && dog.y - ledge <= feel.stepUp && dog.vy >= 0
      && !stops(Math.floor((ledge - DOG.tall + EPS) / TILE))) {
    dog.y = ledge;
    return;
  }
  dog.x = dir > 0 ? col * TILE - DOG.half : (col + 1) * TILE + DOG.half;
  dog.vx = 0;
}

function moveY(dog, dy, feel, map, rides, emit, ice) {
  const from = dog.y;
  dog.y += dy;
  const left = Math.floor((dog.x - DOG.half + EPS) / TILE);
  const right = Math.floor((dog.x + DOG.half - EPS) / TILE);

  if (dy < 0) {
    const row = Math.floor((dog.y - DOG.tall) / TILE);
    let hitL = false, hitR = false;
    for (let col = left; col <= right; col++) {
      if (!map.solid(col, row)) continue;
      if (col === left) hitL = true;
      if (col === right) hitR = true;
    }
    if (hitL !== hitR) {
      // Only one shoulder touches: slip around the corner if it is close.
      const x = hitL ? (left + 1) * TILE + DOG.half : right * TILE - DOG.half;
      if (Math.abs(x - dog.x) <= feel.nudge) { dog.x = x; return; }
    }
    if (hitL || hitR) {
      dog.y = (row + 1) * TILE + DOG.tall;
      dog.vy = 0;
      emit("bump", dog.x, dog.y);
    }
    dog.grounded = false;
    dog.ride = null;
    return;
  }

  let floor = Infinity, ride = null;
  // Paws that come down just short of a ledge get the last bit for free.
  const reach = dog.grounded ? EPS : feel.stepUp;
  const row = Math.floor(dog.y / TILE);
  for (let col = left; col <= right; col++) {
    if (map.solid(col, row) || (map.ledge(col, row) && !dog.through && from <= row * TILE + reach)) {
      floor = row * TILE;
    }
  }
  for (const r of rides) {
    if (Math.abs(dog.x - r.x) < r.half + DOG.half * 0.6 && from <= r.top + 4 && dog.y >= r.top && r.top < floor) {
      floor = r.top;
      ride = r;
    }
  }
  if (floor === Infinity) {
    dog.grounded = false;
    dog.ride = null;
    return;
  }
  if (!dog.grounded) emit("land", dog.x, floor, dog.vy);
  if (ride?.rolls && ride !== dog.ride) { ride.vx = dog.vx; emit("sit", dog.x, floor, ride); } // the speed he comes with is the chair's
  dog.y = floor;
  dog.vy = 0;
  dog.grounded = true;
  dog.jumping = false;
  dog.ride = ride;
  dog.icy = !!ice && !ride && ice.has(`${Math.floor(dog.x / TILE)},${Math.round(floor / TILE)}`);
}
