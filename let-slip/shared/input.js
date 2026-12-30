// Keys, mouse, gamepad and touch, all boiled down to { x, jump, down } plus a
// few single presses (pause, mute, whole, again, walk, panel, go). A stage says how it is
// steered:
//   "stick"  left thumb runs, right thumb jumps; the mouse only starts things
//   "point"  what is steered goes where the mouse is, or along with a finger;
//            the mouse buttons are jump and down. Adds to the state:
//            at: the mouse, 0..1 across the picture, or null; drag: how far a
//            finger went since the last step; finger: is one on the picture?
//            taps: how many have come down on it since the last step
//   A press counts for one step at least, also when it is over before that.
//   heard(press): called inside the key press or tap itself, for what a browser
//   only allows there
const HOLD = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowDown: "down", KeyS: "down",
  Space: "jump", ArrowUp: "jump", KeyW: "jump", KeyZ: "jump", KeyX: "jump", Enter: "jump",
};
const PRESS = { KeyP: "pause", Escape: "pause", KeyM: "mute", KeyF: "whole", KeyR: "again", KeyC: "walk", Backquote: "panel", IntlBackslash: "panel", Digit1: "one", Digit2: "two", Digit3: "three" };
const STICK = 14, FULL = 46; // how far a thumb moves before it counts, and for full speed

export function createInput(surface, heard = () => {}) {
  const held = new Map(); // what is held, and by which keys
  const fresh = new Set(); // what has been pressed since the last step
  const presses = [];
  const input = {
    touch: false, pad: false, stick: null, steer: "stick",
    buttons: [], // on a touch screen: { name, x, y } and r, or half and tall for a box; held like a key
    corner: [], // the buttons drawn in the top right corner: { name, left, right }
    whole: false, // is the page on the whole screen? Then Escape leaves that, and is no pause
  };
  let at = null, drag = 0, finger = null, taps = 0;
  const fingers = new Map(); // which button each finger is on
  const others = new Map(); // where every finger is that could steer; the first one does
  // The one for the whole screen counts when it is let go of, still on it: a browser
  // allows that to no finger that comes down. Which pointer or touch is on it:
  let lifts = null, touch = null;
  const cornerAt = (e) => (e.clientY < 64 ? input.corner.find((b) => e.clientX >= b.left && e.clientX < b.right)?.name : undefined);
  const press = (name) => { presses.push(name); heard(name); };
  const down = (name, by) => {
    if (!held.has(name)) held.set(name, new Set());
    held.get(name).add(by);
    fresh.add(name);
    if (name === "jump") press("go");
    if (name === "walk" || name === "again") press(name);
  };
  const up = (name, by) => { held.get(name)?.delete(by); };
  const on = (name) => (held.get(name)?.size || 0) > 0;
  const clear = () => { held.clear(); fresh.clear(); input.stick = null; jumps.clear(); fingers.clear(); others.clear(); finger = lifts = touch = null; drag = taps = 0; };

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.("textarea, input[type=text]")) return;
    if (e.code === "Escape" && input.whole) return;
    if (HOLD[e.code]) {
      // A focused button or slider keeps its own keys.
      if (e.target.matches?.("button, a, input")) return;
      e.preventDefault();
      input.touch = input.pad = false;
      if (HOLD[e.code] === "left" || HOLD[e.code] === "right") at = null;
      if (!e.repeat) down(HOLD[e.code], e.code);
    } else if (!e.repeat && (PRESS[e.code] || e.key === "~" || e.key === "`")) press(PRESS[e.code] || "panel");
  });
  addEventListener("keyup", (e) => { if (HOLD[e.code]) up(HOLD[e.code], e.code); });
  addEventListener("blur", clear);

  // Touch: the left half is a stick that starts wherever the thumb lands,
  // the right half jumps. The buttons in the top right corner come first.
  const jumps = new Set();
  let buttons = 0; // of the mouse, as last seen; clear() leaves them, so that one still held is no new press
  const mouse = (e) => {
    const pressed = e.buttons & ~buttons;
    buttons = e.buttons;
    input.pad = false;
    if (input.steer !== "point") { if (e.type === "pointerdown" && e.button === 0) press("go"); return; }
    input.touch = false;
    at = surface.clientWidth ? e.clientX / surface.clientWidth : null;
    // The second button of two arrives as a move, so look at all of them each time.
    ["jump", "down"].forEach((name, i) => {
      if (pressed & (1 << i) && e.target === surface) down(name, "mouse");
      if (!(e.buttons & (1 << i))) up(name, "mouse");
    });
  };
  const start = (e) => {
    const corner = cornerAt(e);
    if (e.pointerType === "mouse") {
      if (corner !== "whole" || e.button !== 0) return mouse(e);
      lifts = e.pointerId;
      buttons = e.buttons;
      return;
    }
    e.preventDefault();
    input.touch = true;
    input.pad = false;
    const w = surface.clientWidth;
    if (corner === "whole") { lifts = e.pointerId; return; }
    if (corner) return press(corner);
    const b = input.buttons.find((b) => (b.half ? Math.abs(e.clientX - b.x) <= b.half && Math.abs(e.clientY - b.y) <= b.tall : Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r + 14));
    if (b) { fingers.set(e.pointerId, b.name); return down(b.name, e.pointerId); }
    if (input.steer === "point") {
      others.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!finger) steers(e.pointerId);
      taps++;
      return press("go");
    }
    if (e.clientX < w / 2) {
      others.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!input.stick) steers(e.pointerId);
      press("tap");
    } else { jumps.add(e.pointerId); fresh.add("jump"); press("go"); }
  };
  // This finger steers from now on, from where it is. Without one, none does.
  const steers = (id) => {
    const from = others.get(id);
    finger = input.stick = null;
    if (!from) return;
    if (input.steer === "point") finger = { id, x: from.x }; else input.stick = { id, ...from, dx: 0, dy: 0 };
  };
  const move = (e) => {
    if (e.pointerType === "mouse") return mouse(e);
    if (others.has(e.pointerId)) others.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (finger?.id === e.pointerId) { drag += e.clientX - finger.x; finger.x = e.clientX; return; }
    const s = input.stick;
    if (!s || s.id !== e.pointerId) return;
    s.dx = e.clientX - s.x;
    s.dy = e.clientY - s.y;
    // The stick follows a thumb that wanders off, so that turning back is quick.
    if (Math.abs(s.dx) > FULL) { s.x = e.clientX - Math.sign(s.dx) * FULL; s.dx = Math.sign(s.dx) * FULL; }
  };
  const end = (e) => {
    if (lifts === e.pointerId) {
      lifts = null;
      if (e.type === "pointerup" && cornerAt(e) === "whole") press("whole");
    }
    if (e.pointerType === "mouse") return mouse(e);
    if (fingers.has(e.pointerId)) { up(fingers.get(e.pointerId), e.pointerId); fingers.delete(e.pointerId); }
    jumps.delete(e.pointerId);
    // The first finger is the one that steers. Once it is gone the next one does.
    others.delete(e.pointerId);
    if ((finger || input.stick)?.id === e.pointerId) steers(others.keys().next().value);
  };
  surface.addEventListener("pointerdown", start);
  addEventListener("pointermove", move);
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
  for (const t of ["touchstart", "touchmove", "contextmenu"]) surface.addEventListener(t, (e) => e.preventDefault(), { passive: false });

  // Where there are touch events, the end of the touch: every browser allows it then.
  surface.addEventListener("touchstart", (e) => { if (lifts !== null) { lifts = null; touch = e.changedTouches[0].identifier; } });
  surface.addEventListener("touchend", (e) => {
    const mine = touch !== null && [...e.changedTouches].find((t) => t.identifier === touch);
    if (!mine) return;
    touch = null;
    if (cornerAt(mine) === "whole") press("whole");
  });
  surface.addEventListener("touchcancel", () => { touch = null; });

  let padWas = {};
  // Called once per picture.
  input.poll = () => {
    const pad = Array.from(navigator.getGamepads?.() || []).find((p) => p && p.connected);
    input.padState = null;
    if (pad) {
      const b = (i) => !!pad.buttons[i]?.pressed, ax = pad.axes[0] || 0;
      const point = input.steer === "point", now = { jump: b(0) || (point ? b(7) : b(1)), pause: b(9), again: b(8), mute: b(3), walk: b(2) };
      input.padState = { x: b(14) ? -1 : b(15) ? 1 : Math.abs(ax) > 0.25 ? Math.sign(ax) * Math.min(1, (Math.abs(ax) - 0.25) / 0.55) : 0, jump: now.jump, down: b(13) || (point && (b(1) || b(6))) || (pad.axes[1] || 0) > 0.6 };
      for (const n of ["pause", "again", "mute", "walk"]) if (now[n] && !padWas[n]) presses.push(n);
      if (now.jump && !padWas.jump) presses.push("go");
      // The one that was used last is the one the words are about.
      if (input.padState.x || input.padState.down || Object.values(now).some(Boolean)) { input.touch = false; input.pad = true; }
      if (input.padState.x) at = null;
      padWas = now;
    }
    return presses.splice(0);
  };
  input.state = () => {
    const s = input.stick, p = input.padState;
    let x = (on("right") ? 1 : 0) - (on("left") ? 1 : 0);
    if (!x && s && Math.abs(s.dx) > STICK) x = Math.sign(s.dx) * Math.min(1, 0.45 + (Math.abs(s.dx) - STICK) / (FULL - STICK));
    if (!x && p) x = p.x;
    const went = drag, came = taps;
    const jump = on("jump") || fresh.has("jump"), low = on("down") || fresh.has("down");
    drag = taps = 0;
    fresh.clear();
    return { x, at, drag: went, taps: came, finger: !!finger || came > 0, jump: jump || jumps.size > 0 || !!p?.jump, down: low || !!(s && s.dy > 60) || !!p?.down };
  };
  input.clear = clear;
  return input;
}
