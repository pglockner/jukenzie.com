// A steady clock: calls step() for every STEP of time that passed, then draw()
// once, with how far we are into the next step (0..1). A long gap (a sleeping
// tab, a slow machine) is dropped instead of caught up.
export function createClock({ step, seconds, draw }) {
  let last = 0, owed = 0, request = 0;
  const clock = {
    running: true, // off: time stands still, the picture is still drawn
    speed: 1,
    frame(now) {
      const passed = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (clock.running) {
        owed += passed * clock.speed;
        while (owed >= seconds) { step(); owed -= seconds; }
      }
      draw(owed / seconds, passed);
    },
    start() {
      const tick = (now) => { request = requestAnimationFrame(tick); clock.frame(now); };
      request = requestAnimationFrame((now) => { last = now; tick(now); });
    },
    stop() { cancelAnimationFrame(request); },
  };
  return clock;
}
export const STEP = 1 / 120; // seconds of play in one step of the rules

// Says with every picture how many sixtieths of a second have passed: for what has
// to go on at the same pace on a fast screen and on a slow one.
export function createSixtieths() {
  let owed = 0;
  return (dt) => { owed += dt * 60 + 1e-6; const n = Math.floor(owed); owed -= n; return n; };
}
