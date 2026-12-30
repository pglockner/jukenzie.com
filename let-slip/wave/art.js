// The meeting, and what flies between it and the bed. Reads the rules,
// changes nothing in them.
import { INK } from "../shared/colors.js";
import { write } from "../shared/font.js";
import { corners, ring } from "../shared/words.js";
import { BED } from "./field.js";
import { CART } from "./world.js";

// An eye that looks somewhere: at the bed, or politely elsewhere.
function eye(pen, x, y, r, [dx, dy], ink = INK.white) {
  ring(pen, x, y, r, ink, 1, 1.2, 9);
  pen.line(x + dx * r * 0.45, y + dy * r * 0.45, x + dx * r * 0.45, y + dy * r * 0.45, INK.white, 2, 1);
}

const DRAW = {
  // Wide and round, in a tie.
  member(pen, a, { look, time, hand, out }) {
    const ink = a.hurt ? INK.white : INK.robot, edge = out ? INK.laser : ink;
    const dome = [];
    for (let i = 0; i <= 8; i++) dome.push(Math.cos(Math.PI * (1 + i / 8)) * 9, -3 + Math.sin(Math.PI * (1 + i / 8)) * 10);
    pen.patch(dome);
    pen.path(dome, ink, 1.3, 1);
    eye(pen, 0, -6.5, 3.6, look);
    const hull = [-17, 1, -10, -3, 10, -3, 17, 1, 10, 5, -10, 5];
    pen.patch(hull);
    pen.path(hull, edge, out ? 1.9 : 1.4, 1, true);
    pen.path([-1.5, 1, 1.5, 1, 2.2, 7, 0, 10, -2.2, 7, -1.5, 1], INK.gold, 1.1, 1);
    const wave = Math.sin(time * 5 + a.seat.x) * 2;
    if (hand) pen.path([12, -2, 17, -10, 15, -20], ink, 1.4, 1); else pen.path([12, 4, 16, 9 + wave, 14, 12 + wave], ink, 1.2, 0.8);
    pen.path([-12, 4, -16, 9 - wave, -14, 12 - wave], ink, 1.2, 0.8);
  },
  // Tall and thin, with glasses, a pad and a pencil.
  clerk(pen, a, { look, time, hand, out }) {
    const ink = a.hurt ? INK.white : INK.teal;
    const body = [-6, 8, -7, -8, -4, -17, 4, -17, 7, -8, 6, 8];
    for (const k of [-5, 0, 5]) {
      const s = Math.sin(time * 4 + k) * 2.5;
      pen.path([k, 8, k + s, 14, k - s * 0.6, 20], ink, 1.2, 0.9);
    }
    pen.patch(body);
    pen.path(body, ink, 1.4, 1, true);
    eye(pen, -3.2, -9.5, 2.9, look, INK.gold);
    eye(pen, 3.2, -9.5, 2.9, look, INK.gold);
    pen.path([-15, -2, -7, -4, -5, 7, -13, 9], INK.white, 1.2, 1, true);
    pen.line(-12.5, 1, -7.5, 0, INK.white, 0.9, 0.7);
    pen.line(-12, 4, -7, 3, INK.white, 0.9, 0.7);
    // Writing: the pencil goes to the pad and does not stay still.
    const busy = a.state === "write" && a.s >= a.path.long && !a.said, w = busy ? Math.sin(time * 26) * 2.5 : 0;
    const [px, py] = busy ? [-7 + w, -1] : hand ? [12, -20] : [12, 0];
    pen.path([6, -2, (6 + px) / 2 + 3, py / 2 + 2, px, py], ink, 1.2, 1);
    pen.line(px, py, px + 4, py - 8, out ? INK.laser : INK.gold, 1.8, 1);
  },
  // The chair. It is a chair.
  chair(pen, a, { look, time, out }) {
    const ink = a.hurt ? INK.white : INK.gold, turn = Math.cos(time * 1.2 + a.spin * 0.8);
    const flip = Math.abs(turn) < 0.2 ? 0.2 * Math.sign(turn || 1) : turn;
    pen.at(0, 0, { flip }, () => {
      const back = [-12, -2, -14, -20, -9, -25, 9, -25, 14, -20, 12, -2];
      pen.patch(back);
      pen.path(back, ink, 1.5, 1, true);
      pen.path([-9, -5, -10, -18, -7, -21, 7, -21, 10, -18, 9, -5], ink, 1, 0.45);
      pen.path([-15, 3, -19, 3, -19, -8, -13, -8], ink, 1.4, 1);
      pen.path([15, 3, 19, 3, 19, -8, 13, -8], ink, 1.4, 1);
      const seat = [-15, 0, 15, 0, 13, 6, -13, 6];
      pen.patch(seat);
      pen.path(seat, out ? INK.laser : ink, 1.6, 1, true);
      pen.path([-16, 20, -13, 15, 0, 12, 13, 15, 16, 20], ink, 1.5, 1);
      pen.line(0, 12, 0, 20, ink, 1.3, 0.9);
      for (const k of [-16, 0, 16]) ring(pen, k, 22, 2, ink, 1, 1.1, 6);
    });
    pen.line(-2, 6, -2, 12, ink, 1.4, 1);
    pen.line(2, 6, 2, 12, ink, 1.4, 1);
    eye(pen, 0, -13, 5, look);
  },
};

// away: they look somewhere else, out of tact.
export function drawAlien(pen, a, { x, y, time, bed, away = false }) {
  const d = Math.hypot(bed.x - x, BED.y - y) || 1, look = away ? [x < 220 ? -0.9 : 0.9, -0.6] : [(bed.x - x) / d, (BED.y - y) / d];
  const hand = a.state === "hand", out = ["dive", "write", "swing"].includes(a.state);
  const lean = a.state === "dive" || a.state === "arrive" ? Math.max(-0.5, Math.min(0.5, (a.x - (a.wasX ?? a.x)) * 0.18)) : 0;
  pen.at(x, y, { turn: lean, size: 1.18 }, () => DRAW[a.kind](pen, a, { look, time, hand, out }));
  if (hand) {
    // The hand is up: a ring closes until it goes.
    ring(pen, x, y - 2, 21 + a.wait * 16, INK.white, 0.9, 1.3, 18);
    write(pen, "?", x + 16, y - 27, 9, INK.white, { width: 1.3 });
  }
}

// A bullet point: the dot, and the text that goes with it.
export function drawShot(pen, { x, y, vx, vy, back, draft }) {
  // Only what can hurt is red.
  const s = back ? -1 : 1, ink = back ? INK.helmet : draft ? INK.white : INK.laser;
  pen.at(x, y, { turn: -Math.atan2(vx, Math.abs(vy)) * s, size: 1.2 }, () => {
    const dot = [0, -6, 6, 0, 0, 6, -6, 0];
    if (!draft || back) pen.patch(dot, ink, 0.55);
    pen.path(dot, ink, 1.8, 1, true);
    pen.line(-6, -11 * s, 6, -11 * s, INK.white, 1.4, 0.85);
    pen.line(-6, -16 * s, 2, -16 * s, INK.white, 1.4, 0.6);
  });
}

const cookie = (pen, x, y, r = 4.5) => {
  ring(pen, x, y, r, INK.gold, 1, 1.4, 9);
  for (const [dx, dy] of [[-1.4, -1], [1.6, 0.2], [-0.4, 1.8]]) pen.line(x + dx, y + dy, x + dx + 0.6, y + dy, INK.gold, 1.3, 0.9);
};
// What whoever met the cart is holding.
export const drawSnack = (pen, x, y) => cookie(pen, x, y + 14, 5);

// The snack cart: a tray with a handle on two wheels, cookies below, and on top of
// it whatever has landed there. It shakes before all of that comes down.
export function drawCart(pen, cart, { x, time, calm }) {
  const { half, tall } = CART, shakes = cart.tips !== null && cart.load.length > 0;
  pen.at(x, cart.y, { turn: shakes && !calm ? Math.sin(time * 38) * 0.09 : 0 }, () => {
    const tray = [-half, -tall, half, -tall, half - 3, -tall + 5, -half + 3, -tall + 5];
    pen.patch([-half, -tall, half, -tall, half - 4, tall, -half + 4, tall]);
    pen.path(tray, INK.violet, 1.6, 1, true);
    pen.path([half * -cart.way, -tall, (half + 7) * -cart.way, -tall - 9], INK.violet, 1.6, 1);
    pen.path([-half + 5, -tall + 5, -half + 7, tall - 2, half - 7, tall - 2, half - 5, -tall + 5], INK.violet, 1.3, 0.85);
    for (const k of [-11, 0, 11]) cookie(pen, k, 3.5);
    for (const k of [-half + 9, half - 9]) {
      const turn = cart.rolled / 4;
      ring(pen, k, tall + 2, 4, INK.violet, 1, 1.3, 9);
      pen.line(k - Math.cos(turn) * 3, tall + 2 - Math.sin(turn) * 3, k + Math.cos(turn) * 3, tall + 2 + Math.sin(turn) * 3, INK.violet, 1, 0.8);
    }
    cart.load.forEach((_, i) => {
      const at = (i - (cart.load.length - 1) / 2) * 15, dot = [at, -tall - 14, at + 6, -tall - 8, at, -tall - 2, at - 6, -tall - 8];
      pen.patch(dot, INK.laser, 0.55);
      pen.path(dot, INK.laser, 1.8, 1, true);
    });
  });
}

// The cone, as a gauge below the bed: bright and whole when it can be put on, and
// an outline while it has to come back. jolt: 1..0 after a press too early
export function drawGauge(pen, x, y, { cone, jolt, time, calm }) {
  const at = x + (calm ? 0 : Math.sin(time * 55) * 3 * jolt), ready = cone.left >= 1, whole = ready || cone.up, l = at - 18, r = at + 26;
  const shape = [l - 14, y + 5, l - 10.5, y - 4, l - 6.5, y - 4, l - 3, y + 5];
  if (whole) pen.patch(shape, INK.helmet, 0.6);
  pen.path(shape, jolt > 0 ? INK.white : INK.helmet, whole ? 1.7 : 1, whole || jolt > 0 ? 1 : 0.5, true);
  pen.line(l, y, r, y, INK.helmet, 1, 0.3);
  pen.line(l, y, l + (r - l) * cone.left, y, jolt > 0 ? INK.white : INK.helmet, whole ? 3 : 1.6, whole ? 1 : 0.7);
  if (jolt > 0) corners(pen, l - 18, y - 9, r + 5, y + 10);
}

// A bark, as it looks: three curved lines, wider the further it gets.
export function drawBark(pen, { x, y, wide }) {
  for (const [k, light] of [[0, 1], [7, 0.75], [14, 0.45]]) {
    const w = wide * (1 - k * 0.022), pts = [];
    for (let i = -4; i <= 4; i++) pts.push(x + i / 4 * w, y + k + (i / 4) ** 2 * Math.min(12, w * 0.55));
    pen.path(pts, INK.dog, 1.9 - k * 0.05, light);
  }
}
