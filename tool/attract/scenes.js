// What the loop shows. A scene is a stage of the game, steered by hand:
//   begin(): sets it up; each(t): the input for a step at t seconds
//   from, long: which seconds of it are recorded (without from, from the start)
// Nothing of how the game ends belongs in here: the page shows it to everybody.
import { HIGH, L, NONE, pen, rig, steps, WIDE } from "./rig.js";
import { card } from "/let-slip/shared/words.js";
import { INK } from "/let-slip/shared/colors.js";

const mix = (a, b, k) => a + (b - a) * k;
const soft = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
let now = 0;

// The moment of the still picture (let-slip/preview.webp) in the run: the loop begins and
// ends there. until: so many steps of the tests' recorded run, then his own way: a hop, a
// jump held so long, and at the step `picture` he is where the picture has him. robot,
// cam: how far the robot and the view are moved to fit it. After a change to how he
// runs or jumps, or to the first base, these have to be found again.
const LEAP = { until: 320, hop: 320, jump: 421, hold: 16, picture: 431, robot: -2.8, cam: [40.6, -3.9] };
const PICTURE = (LEAP.picture + 1) / 120;

const SCENES = {
  // Asleep, with the title, and off. The camera stays with the bed.
  sleep: {
    long: 4.2,
    begin() {
      rig.hud = false;
      rig.cam = () => { const up = L.stage.state === "play"; return { x: WIDE * (up ? 0.36 : 0.5) + (up ? 14 : 0), y: HIGH * 0.46 - (up ? 56 : 20), scale: up ? 1.72 : 1.8 }; };
      rig.skip = (x, y, how) => L.stage.state === "play" && x > WIDE * 0.45 && how.size === 230 / 200; // the mail game
      rig.over = () => {
        if (L.stage.state !== "title") return;
        card(pen, [["LET SLIP THE DOG", 58, 0, INK.white]], HIGH * 0.13);
        card(pen, [["_SOMEONE IN SPACE", 34, 0, INK.his], ["_SAID 'WALK'.", 34, 0, INK.his]], HIGH * 0.86);
      };
    },
    each(t) {
      if (t >= 2.2 && L.stage.state === "title") { L.stage.go(); L.stage.world.way = 0.385; L.stage.world.speed = 2; rig.cut = true; }
      return { jump: t < 3.1 };
    },
  },
  bark: {
    long: 2.5,
    begin() {
      const S = L.stage;
      S.start();
      // Nobody raises a hand yet, and one row has gone home already.
      Object.assign(S.world, { draft: null, next: 1e9 });
      for (let n = 0; n < 1400 && S.world.aliens.some((a) => a.state !== "rank"); n++) steps(1);
      S.world.aliens = S.world.aliens.filter((a) => a.kind !== "member" || a.seat.y > 160);
      rig.hud = false;
      rig.cam = () => { const k = soft((now - 0.5) / 0.7); return { x: mix(S.world.bed.x, 220, k), y: mix(474, 142, k), scale: 2.1 }; };
      // Under one of them.
      const goal = S.world.aliens.find((a) => a.seat.x === 248 && a.seat.y > 160);
      this.goal = goal;
      for (let i = 0; i < 300; i++) steps(1, { x: Math.abs(goal.x - S.world.bed.x) < 4 ? 0 : Math.sign(goal.x - S.world.bed.x) });
    },
    each(t) { const d = this.goal.x - L.stage.world.bed.x; return { jump: t > 0.4 && t < 0.45, x: t < 0.4 && Math.abs(d) > 5 ? Math.sign(d) : 0 }; },
  },
  lawn: {
    long: 2.4,
    begin() {
      const S = L.stage;
      S.start();
      steps(200, { down: true }); // so the hint about the cone has been told
      steps(60);
      Object.assign(S.world, { way: 290, beat: 0.5 });
      rig.hud = false;
      rig.cam = () => ({ x: 176, y: 172, scale: 2 });
    },
    each: (t) => ({ down: t > 0.35 && t < 1.65 }),
  },
  land: {
    long: 3.4,
    begin() {
      const S = L.stage;
      S.start({ naps: 3 });
      S.world.feel.turn = 0.9; // twice as fast as usual (1.8), so that all three fit
      S.world.angle = 310;
      rig.hud = false;
      for (let i = 0; i < 150; i++) S.draw(1, 1 / 60);
      rig.cam = (v) => ({ x: v.x + 42, y: v.y - 14, scale: v.scale * 1.8 });
      rig.cut = true;
      let down = 0;
      rig.over = () => {
        const n = Math.min(3, Math.floor(S.world.angle / 360)), won = S.state === "won";
        if (won && !down) down = now;
        if (won && now > down + 0.5) card(pen, [["EXACTLY THE SPOT.", 48, 0, INK.white]], HIGH * 0.9);
        else if (won || n) card(pen, [[["", "ONE.", "TWO.", "THREE."][won ? 3 : n], 58, 0, INK.white]], HIGH * 0.9);
      };
    },
    each: () => ({ jump: L.stage.world.angle > 1074 }),
  },
  // The base: down the steps, and the leap of the still picture.
  run: {
    from: PICTURE - 78 / 60, long: PICTURE + 96 / 60,
    async begin() {
      const K = await import("/tests/let-slip/keys.js");
      this.rec = (await (await fetch("/tests/let-slip/first.run.json")).json()).flatMap(([n, k]) => Array(n).fill(K.inputOf(k)));
      this.i = 0;
      L.stage.start();
      // Then closer, and a little behind him, for what the robot has to say.
      rig.cam = (v) => { rig.hud = now < PICTURE + 0.4; const k = soft((now - PICTURE) / 0.8), z = soft((now - PICTURE - 0.1) / 0.6); return { x: v.x + mix(LEAP.cam[0], -75, k), y: v.y + LEAP.cam[1] * (1 - k) - 6 * z, scale: v.scale * mix(1, 1.35, z) }; };
    },
    each() {
      const i = this.i++;
      L.stage.world.sees = null;
      if (i === LEAP.picture - 90) L.stage.world.things.find((t) => t.id === "1").x += LEAP.robot;
      return i < LEAP.until ? this.rec[i] : { x: 1, down: false, jump: (i >= LEAP.hop && i < LEAP.hop + 14) || (i >= LEAP.jump && i < LEAP.jump + LEAP.hold) };
    },
  },
};

// Sets up a scene, and says how often to ask for shot(): the next picture as a PNG in
// base64, or nothing, for the game draws 60 a second and the loop has half as many.
export async function begin(name) {
  const scene = SCENES[name], from = Math.round((scene.from || 0) * 60), canvas = document.querySelector("canvas");
  let t = 0, n = 0;
  await scene.begin();
  window.shot = () => {
    for (let i = 0; i < 2; i++) { now = t; L.stage.step({ ...NONE, ...scene.each(t) }); t += 1 / 120; }
    now = t;
    L.stage.draw(1, 1 / 60);
    const shown = n >= from && (n - from) % 2 === 0;
    n++;
    return shown ? canvas.toDataURL("image/png").slice(22) : "";
  };
  return Math.round(scene.long * 60);
}
