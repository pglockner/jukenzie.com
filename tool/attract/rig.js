// Inside the game's page (?tune): takes over its clock and its pen, so that each picture
// is made when it is asked for. The game's own files stay as they are.
export const WIDE = 640, HIGH = 480; // drawn at one and a half times that, as the still picture was
const L = window.letSlip, { pen } = L;
L.clock.stop();
L.clock.running = false;
L.enter(L.name); // afresh, however long the page has been running: the same loop every time
pen.resize(WIDE, HIGH, 1.5);
pen.resize = () => {}; // and not as large as the window
// cam(view): another view of the same scene. hud: the stage's own words over the
// picture. over(pen): words of our own instead, in the game's letters. skip(x, y, how):
// leaves out what the stage draws there. cut: no afterglow of the picture before.
export const rig = { cam: null, hud: true, over: null, skip: null, cut: true };
let mute = false;
const own = Object.fromEntries(["begin", "toScreen", "end", "line", "patch", "shade", "at"].map((n) => [n, pen[n]]));
for (const n of ["line", "patch", "shade"]) pen[n] = (...a) => { if (!mute) own[n](...a); };
pen.at = (x, y, how, draw) => { if (!rig.skip?.(x, y, how)) own.at(x, y, how, draw); };
pen.begin = (v) => { mute = false; const to = rig.cam ? { ...v, ...rig.cam(v) } : v; pen.weight *= (to.scale / v.scale) ** 0.75; own.begin(to); };
pen.toScreen = () => { own.toScreen(); mute = !rig.hud; };
pen.end = (dt) => { mute = false; rig.over?.(pen); own.end(rig.cut ? 1 : dt); rig.cut = false; };

export const NONE = { x: 0, at: null, drag: 0, taps: 0, finger: false, jump: false, down: false };
export const steps = (n, input) => { for (let i = 0; i < n; i++) L.stage.step({ ...NONE, ...(typeof input === "function" ? input(i) : input) }); };
export { L, pen };
