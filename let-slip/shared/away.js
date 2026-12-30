// When somebody leaves the page: play is paused. What can't be, a scene that goes on
// by itself or the card after one, stands still without a sound until they are back.
//   stage(): the one that is on; leaving(): called first
export function createAway({ stage, sound, clock, leaving = () => {} }) {
  const away = {
    gone: false,
    // The title and the pause don't stand still: nothing goes on in them.
    get still() { return away.gone && !["title", "pause"].includes(stage().state); },
    leave() {
      leaving();
      stage().pause();
      sound.pause();
      clock.running = false;
      away.gone = true;
    },
    back() {
      if (!away.gone) return;
      away.gone = false;
      clock.running = true;
      if (stage().state !== "pause") sound.resume();
    },
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) away.leave(); else away.back(); });
  for (const type of ["blur", "pagehide"]) addEventListener(type, away.leave);
  // A tap or a key says as much as the focus does.
  for (const type of ["focus", "pageshow", "pointerdown", "keydown"]) addEventListener(type, away.back);
  return away;
}
