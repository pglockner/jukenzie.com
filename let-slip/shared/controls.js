// What the controls are called. Each stage has one list of its own (its
// controls.js), and its title, its hints and the pause all read from that.
//   does: "steer", or the name of something held; what: what comes of it;
//   keys, touch, pad: how it is done with each; aside: only told on the pause
import { STEP } from "./clock.js";

export const GO = { what: "OK, GO", keys: "SPACE", touch: "TAP", pad: "A" };
export const START = { what: "FROM THE START", keys: "R", touch: "", pad: "BACK" }; // a button of its own for a finger, see sitStay
export const SOUND = { what: "SOUND", keys: "M", touch: "TOP CORNER", pad: "Y" };
export const SCREEN = { what: "FULL SCREEN", keys: "F", touch: "TOP CORNER", pad: "" }; // browsers don't give it to a gamepad
export const STAY = { what: "SIT, STAY", keys: "P", touch: "TOP CORNER", pad: "START" };

// Which column to read from: whatever was used last.
export const wayOf = ({ touch, pad }) => (touch ? "touch" : pad ? "pad" : "keys");
export const told = (c, way) => `${c[way]}: ${c.what}`;

// Which of them still have to be told: a hint goes once the thing has been done,
// and never because time has passed.
export function createHints(list) {
  const rows = list.filter((c) => !c.aside).map((c) => ({ ...c, light: 1, done: false, held: 0, was: true }));
  let at = null, moved = 0;
  return {
    get left() { return rows.filter((r) => !r.done).map((r) => r.does); },
    // What is still held from before isn't meant for what begins now.
    rest() { at = null; for (const r of rows) { r.was = true; r.held = 0; } },
    // Once per step. Says what has just been pressed.
    use(input, now) {
      const pressed = [];
      moved += Math.abs(input.x) * STEP / 0.2 + Math.abs(input.drag || 0) / 25;
      if (input.at != null && at !== null) moved += Math.abs(input.at - at) / 0.08;
      at = input.at ?? null;
      for (const r of rows) {
        if (r.does === "steer") { r.done ||= moved > 1; continue; }
        const is = !!now[r.does];
        if (is && !r.was) pressed.push(r.does);
        r.held = is ? r.held + STEP : 0;
        r.done ||= is && (!r.was || r.held > 1);
        r.was = is;
      }
      return pressed;
    },
    // Once per picture: what to show, the ones that are done on their way out.
    show(dt) {
      for (const r of rows) if (r.done) r.light = Math.max(0, r.light - dt * 2);
      return rows.filter((r) => r.light > 0);
    },
    rows,
  };
}
