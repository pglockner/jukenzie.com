// What the page needs from a browser: fingers, a sound box that may be refused, and
// a place to keep things that may hold anything. What could quietly break: a second
// finger that takes the first one's place, a button that isn't where it is drawn,
// sounds that pile up while nothing is heard, the way home on top of some words.
import { afterEach, expect, test } from "bun:test";
import { createFlight } from "../../let-slip/flight/stage.js";
import { FEEL as FLIGHT } from "../../let-slip/flight/feel.js";
import { CONTROLS as LONGEST } from "../../let-slip/run/controls.js";
import { FEEL as RACE } from "../../let-slip/race/feel.js";
import { createRace } from "../../let-slip/race/stage.js";
import { HARD } from "../../let-slip/rounds/hard.js";
import { makeRound } from "../../let-slip/rounds/index.js";
import first from "../../let-slip/run/bases/first.js";
import { EVERY } from "../../let-slip/run/feel.js";
import { createRun } from "../../let-slip/run/stage.js";
import { KINDS } from "../../let-slip/run/things.js";
import { createLawn } from "../../let-slip/lawn/stage.js";
import { FEEL as LAWN } from "../../let-slip/lawn/feel.js";
import { createScore } from "../../let-slip/score.js";
import { createAway } from "../../let-slip/shared/away.js";
import { createSixtieths, STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { createInput } from "../../let-slip/shared/input.js";
import { createSound } from "../../let-slip/shared/sound.js";
import { createWhole, TIP, tip } from "../../let-slip/shared/whole.js";
import { sitStay, topButtons, wholeButton } from "../../let-slip/shared/words.js";
import { createWalk } from "../../let-slip/walk/stage.js";
import { FEEL as WALK } from "../../let-slip/walk/feel.js";
import { createWave } from "../../let-slip/wave/stage.js";
import { FEEL as WAVE } from "../../let-slip/wave/feel.js";
import { INK } from "../../let-slip/shared/colors.js";
import { noSound, paperPen } from "./pen.js";

const none = { x: 0, at: null, drag: 0, taps: 0, finger: false, jump: false, down: false };
const { addEventListener: listen, AudioContext: Box, document: page } = globalThis;
afterEach(() => { globalThis.addEventListener = listen; globalThis.AudioContext = Box; globalThis.document = page; });

// A picture that can be touched: hand(type, id, x, y); and mouse(type, buttons), key(type, code).
function touchable(steer, heard, whole) {
  const on = {}, add = (type, f) => (on[type] ||= []).push(f), surface = { clientWidth: 390, clientHeight: 844, addEventListener: add };
  globalThis.addEventListener = add;
  const input = createInput(surface, heard, whole);
  input.steer = steer;
  return { input, hand: (type, pointerId, clientX, clientY = 500) => on[`pointer${type}`].forEach((f) => f({ type: `pointer${type}`, pointerType: "touch", pointerId, clientX, clientY, target: surface, preventDefault() {} })),
    mouse: (type, buttons, clientX = 100, clientY = 500) => on[`pointer${type}`].forEach((f) => f({ type: `pointer${type}`, pointerType: "mouse", button: 0, buttons, clientX, clientY, target: surface })),
    key: (type, code) => on[`key${type}`].forEach((f) => f({ code, target: {}, preventDefault() {} })) };
}

test("the first finger goes on steering while a second one comes and goes, and the second one takes over from it", () => {
  const { input, hand } = touchable("point");
  hand("down", 1, 100); hand("down", 2, 300); hand("move", 1, 110);
  expect(input.state()).toMatchObject({ finger: true, drag: 10, taps: 2 });
  hand("up", 2, 300); hand("move", 1, 130);
  expect(input.state()).toMatchObject({ finger: true, drag: 20 });
  hand("down", 3, 300); hand("up", 1, 130); hand("move", 3, 305);
  expect(input.state()).toMatchObject({ finger: true, drag: 5 });
  hand("up", 3, 305);
  expect(input.state().finger).toBe(false);
});

test("the same with the stick", () => {
  const { input, hand } = touchable("stick");
  hand("down", 1, 60); hand("move", 1, 100); hand("down", 2, 150);
  expect(input.state().x).toBeGreaterThan(0.5);
  hand("up", 2, 150);
  expect(input.state().x).toBeGreaterThan(0.5);
  hand("down", 3, 150); hand("up", 1, 100);
  expect(input.state().x).toBe(0);
  hand("move", 3, 110);
  expect(input.state().x).toBeLessThan(-0.5);
  // Whatever steers by then: a finger that is gone steers nothing.
  input.steer = "point";
  hand("up", 3, 110);
  expect([input.stick, input.state().finger]).toEqual([null, false]);
});

test("a press that is over before the next step counts for one, by key, mouse or finger", () => {
  const { input, hand, key, mouse } = touchable("point"), one = (what) => { expect(input.state()).toMatchObject(what); expect(input.state()).toMatchObject({ jump: false, down: false, finger: false }); };
  key("down", "Space"); key("up", "Space"); one({ jump: true });
  mouse("down", 1); mouse("up", 0); one({ jump: true });
  mouse("down", 2); mouse("up", 0); one({ down: true });
  hand("down", 1, 100); hand("up", 1, 100); one({ finger: true, taps: 1 });
  input.steer = "stick";
  hand("down", 1, 300); hand("up", 1, 300); one({ jump: true });
  // Not one from before a new stage.
  key("down", "Space"); key("up", "Space"); input.clear();
  expect(input.state().jump).toBe(false);
});

test("a mouse button held from the stage before is no press when the mouse moves, and the next one is", () => {
  for (const steer of ["point", "stick"]) {
    const { input, mouse } = touchable(steer);
    mouse("down", 1); input.clear(); input.steer = "point"; mouse("move", 1);
    expect([steer, input.state().jump]).toEqual([steer, false]);
    // The other one, while that is still down, arrives as a move.
    mouse("move", 3);
    expect(input.state()).toMatchObject({ jump: false, down: true });
    mouse("up", 0); mouse("down", 1);
    expect(input.state()).toMatchObject({ jump: true, down: false });
  }
});

test("the corner pauses only where its buttons are drawn, and is told inside the tap", () => {
  const heard = [], { input, hand } = touchable("stick", (press) => heard.push(press));
  hand("down", 1, 380, 20); hand("up", 1, 380, 20);
  const pen = paperPen(390, 844);
  pen.begin({ x: 0, y: 0, scale: 1 });
  topButtons(pen, false);
  input.corner = pen.corner;
  hand("down", 1, 380, 20); hand("up", 1, 380, 20); hand("down", 1, 280, 20);
  expect(heard).toEqual(["go", "pause", "mute"]);
  expect(input.poll()).toEqual(heard);
});

// With the button for the whole screen in the corner, beside the others or by itself.
const cornered = (draw) => {
  const heard = [], pen = Object.assign(paperPen(390, 844), { whole: { on: false } }), all = touchable("point", (press) => heard.push(press));
  pen.begin({ x: 0, y: 0, scale: 1 });
  draw(pen);
  all.input.corner = pen.corner;
  return { ...all, heard, x: pen.corner.map((b) => (b.name === "whole" ? (b.left + b.right) / 2 : 0)).find(Boolean) };
};

test("the button for the whole screen counts when the finger is lifted on it, and does nothing else in the game", () => {
  const ways = {
    finger: ({ hand }, from, to) => { hand("down", 1, from, 30); hand("move", 1, to, 30); hand("up", 1, to, 30); },
    mouse: ({ mouse }, from, to) => { mouse("down", 1, from, 30); mouse("move", 1, to, 30); mouse("up", 0, to, 30); },
  };
  for (const [way, go] of Object.entries(ways)) for (const draw of [(pen) => topButtons(pen, false), (pen) => wholeButton(pen)]) {
    const it = cornered(draw), { input, heard, x } = it;
    go(it, x, x + 4);
    expect([way, heard.splice(0), input.poll()]).toEqual([way, ["whole"], ["whole"]]);
    // Off it again before that, or onto it from somewhere else.
    go(it, x, x - 150); go(it, x, x + 4 - 60);
    expect([way, heard.splice(0).includes("whole")]).toEqual([way, false]);
    expect(input.state()).toMatchObject({ jump: false, down: false, finger: false, taps: 0 });
    go(it, x - 200, x);
    expect([way, heard.splice(0).includes("whole")]).toEqual([way, false]);
  }
});

test("with more than one finger, only those that came down on the button for the whole screen count, once, and none that is taken away", () => {
  const cases = {
    "one steers, one on it": [({ hand }, x) => { hand("down", 1, 100); hand("down", 2, x, 30); hand("up", 2, x, 30); }, 1],
    "the one that steers ends on it": [({ hand }, x) => { hand("down", 1, 100); hand("down", 2, x, 30); hand("up", 2, x - 150, 30); hand("move", 1, x, 30); hand("up", 1, x, 30); }, 0],
    "a second one slides off it": [({ hand }, x) => { hand("down", 1, x, 30); hand("down", 2, x, 30); hand("up", 2, x - 150, 30); hand("up", 1, x, 30); }, 1],
    "two on it": [({ hand }, x) => { hand("down", 1, x, 30); hand("down", 2, x, 30); hand("up", 2, x, 30); hand("up", 1, x, 30); }, 1],
    "taken away": [({ hand }, x) => { hand("down", 1, x, 30); hand("cancel", 1, x, 30); hand("up", 1, x, 30); }, 0],
    "another one taken away": [({ hand }, x) => { hand("down", 1, x, 30); hand("down", 2, 100); hand("cancel", 2, 100); hand("up", 1, x, 30); }, 1],
    "a mouse on it, a finger elsewhere": [({ hand, mouse }, x) => { mouse("down", 1, x, 30); hand("down", 1, 100); hand("up", 1, x, 30); }, 0],
    "everything let go of in between": [({ hand, input }, x) => { hand("down", 1, x, 30); input.clear(); hand("up", 1, x, 30); }, 0],
  };
  for (const [name, [go, times]] of Object.entries(cases)) {
    const it = cornered((pen) => topButtons(pen, false));
    go(it, it.x);
    expect([name, it.heard.filter((press) => press === "whole").length]).toEqual([name, times]);
  }
});

test("Escape leaves the whole screen and is a pause only without it, and F is a key for it", () => {
  let on = false;
  const { input, key } = touchable("stick", undefined, () => on);
  key("down", "KeyF"); key("down", "Escape");
  expect(input.poll()).toEqual(["whole", "pause"]);
  on = true;
  key("down", "Escape"); key("down", "KeyP");
  expect(input.poll()).toEqual(["pause"]);
});

test("into the whole screen or out of it: play is paused, nothing is held any longer, and time goes on", () => {
  for (const event of ["fullscreenchange", "webkitfullscreenchange"]) for (const blurred of [false, true]) {
    const { input, hand, key } = touchable("stick"), on = {}, clock = { running: true }, flight = createFlight({ pen: paperPen(844, 340), sound: noSound, feel: fresh(FLIGHT), alone: false, done() {} });
    globalThis.document = { documentElement: {}, addEventListener: (type, f) => { on[type] = f; }, hasFocus: () => true };
    const away = createAway({ stage: () => flight, sound: noSound, clock, leaving: input.clear });
    createWhole(document, away.turned);
    flight.start();
    hand("down", 1, 60); hand("move", 1, 100); hand("down", 2, 300); key("down", "ArrowDown");
    expect(input.state()).toMatchObject({ x: expect.any(Number), jump: true, down: true });
    if (blurred) away.leave();
    on[event]();
    hand("move", 1, 110);
    expect([event, flight.state, clock.running, away.gone, input.state()]).toEqual([event, "pause", true, false, { ...none }]);
  }
});

test("the button's picture has its four corners far out, and near the middle once the page is on the whole screen", () => {
  const corners = (on) => {
    const pen = Object.assign(paperPen(844, 340), { whole: { on } });
    pen.begin({ x: 0, y: 0, scale: 1 });
    pen.toScreen();
    wholeButton(pen);
    // A corner is where one line ends and the next one begins.
    return pen.words.filter((l, i, all) => all[i + 1]?.ax === l.bx && all[i + 1].ay === l.by).map((l) => Math.abs(l.bx - (844 - 30)));
  };
  const [off, on] = [corners(false), corners(true)];
  expect([off.length, on.length]).toEqual([4, 4]);
  expect(Math.max(...on)).toBeLessThan(Math.min(...off) / 2);
});

test("the whole screen: refused, in an older browser or in none, nothing goes wrong, and the page always knows whether it is on", async () => {
  const pageOf = (more, root = {}) => ({ documentElement: root, addEventListener() {}, ...more });
  const no = () => Promise.reject(new TypeError("refused")), asked = [];
  const refused = createWhole(pageOf({ fullscreenEnabled: true, exitFullscreen: no }, { requestFullscreen: no }));
  refused.toggle();
  const thrown = createWhole(pageOf({ fullscreenEnabled: true, exitFullscreen() {} }, { requestFullscreen() { throw new Error("refused"); } }));
  thrown.toggle();
  // An iPad of a few years ago, which was then left by the system's own button.
  const page = pageOf({ webkitFullscreenEnabled: true, webkitExitFullscreen: () => asked.push("out") }, { webkitRequestFullscreen: () => asked.push("in") }), old = createWhole(page);
  old.toggle(); page.webkitFullscreenElement = {}; expect(old.on).toBe(true);
  old.toggle(); old.toggle(); page.webkitFullscreenElement = null; expect(old.on).toBe(false);
  old.toggle();
  expect(asked).toEqual(["in", "out", "out", "in"]);
  // Switched off for the page, or for videos only, as on an iPhone.
  for (const none of [pageOf({ fullscreenEnabled: false, exitFullscreen: no }, { requestFullscreen: no }), pageOf({ webkitFullscreenEnabled: true })]) { const whole = createWhole(none); expect([whole.can, whole.on, whole.toggle()]).toEqual([false, false, undefined]); }
  await Bun.sleep(0);
});

test("the Home Screen is only spoken of on an iPhone, and not to whoever came from there", () => {
  const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)", pad = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
  expect([tip({ userAgent: phone }, false), tip({ userAgent: phone, standalone: true }, false), tip({ userAgent: phone }, true), tip({ userAgent: pad }, false)]).toEqual([TIP, "", "", ""]);
});

test("a button takes the tap in all of the box that is drawn, on the title and in the pause", () => {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const pen = paperPen(w, h), flight = createFlight({ pen, sound: noSound, feel: fresh(FLIGHT), alone: false, done() {}, again: true });
    flight.touch = true;
    const box = (name) => {
      flight.draw(1, 1 / 60);
      const [b] = flight.buttons, { input, hand } = touchable("point");
      const top = pen.words.find((l) => l.ay === b.y - 16 && l.by === l.ay && l.bx - l.ax > 60), xs = [top.ax, top.bx];
      expect([w, name, b.name]).toEqual([w, name, name]);
      input.buttons = flight.buttons;
      for (const x of [Math.min(...xs) + 1, Math.max(...xs) - 1]) for (const y of [-15, 15]) { hand("down", 1, x, b.y + y); hand("up", 1, x, b.y + y); }
      expect(input.poll()).toEqual(Array(4).fill(name));
    };
    box("walk");
    flight.start();
    flight.pause();
    box("again");
  }
});

test("the way home lies on no words and no button, on the title and the pause", async () => {
  const css = await Bun.file(new URL("../../let-slip/style.css", import.meta.url)).text(), rule = (name) => css.match(new RegExp(`\\.${name} \\{([^}]*)\\}`))[1];
  const number = (from, what) => Number(from.match(new RegExp(`${what}: (\\d+)px`))[1]), high = number(rule("site-nav"), "line-height"), wide = 10 * 0.62 * number(rule("site-nav"), "font-size");
  const covered = (pen, name) => {
    const top = number(rule(name), "top") + 3, left = number(rule(name), "left"), bottom = top + high - 6;
    return pen.words.some((l) => Math.max(l.ax, l.bx) >= left && Math.min(l.ax, l.bx) <= left + wide && Math.max(l.ay, l.by) >= top && Math.min(l.ay, l.by) <= bottom);
  };
  for (const [w, h, touch] of [[1280, 800], [700, 400], [402, 675, true], [390, 844, true], [375, 548, true], [320, 454, true], [820, 1180, true], [844, 390, true], [568, 320, true], [740, 300, true], [640, 360, true], [360, 640, true]]) for (const more of [{}, { whole: { on: false } }, { tip: TIP }]) {
    const pen = Object.assign(paperPen(w, h), more), flight = createFlight({ pen, sound: noSound, feel: fresh(FLIGHT), alone: false, done() {}, again: true });
    flight.touch = !!touch;
    flight.draw(1, 1 / 60);
    expect([w, h, "title", pen.words.length > 50, covered(pen, "site-nav")]).toEqual([w, h, "title", true, false]);
    // Nothing else lies where the buttons in the corner are, and they not on each other.
    const inCorner = () => pen.words.filter((l) => l.ink !== INK.ice && Math.max(l.ax, l.bx) > Math.min(...pen.corner.map((b) => b.left)) && Math.min(l.ay, l.by) < 46).length;
    if (more.whole) expect([w, h, "title", pen.corner.map((b) => b.name), inCorner()]).toEqual([w, h, "title", ["whole"], 0]);
    pen.corner = [];
    const [again] = sitStay(pen, LONGEST, touch ? "touch" : "keys", false);
    if (touch) {
      expect([w, h, "pause", inCorner(), again.x + again.half <= Math.min(...pen.corner.map((b) => b.left))]).toEqual([w, h, "pause", 0, true]);
      expect([w, h, "SIT. STAY.", pen.words.filter((l) => l.ink === INK.white && Math.min(l.ax, l.bx) < again.x + again.half && Math.min(l.ay, l.by) < again.y + 16).length]).toEqual([w, h, "SIT. STAY.", 0]);
      for (const b of pen.corner) expect(b.right - b.left).toBeGreaterThanOrEqual(44);
    }
    expect([w, h, "cut off", pen.words.filter((l) => Math.min(l.ay, l.by) < 1 || Math.max(l.ay, l.by) > h - 1).length]).toEqual([w, h, "cut off", 0]);
    expect([w, h, "pause", pen.words.length > 50, covered(pen, touch ? "site-nav.lower" : "site-nav")]).toEqual([w, h, "pause", true, false]);
  }
});

// A sound box that counts what is made in it.
function soundBox(state) {
  const made = { all: 0 }, param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() { made.set = (made.set || 0) + 1; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => { made.all++; const n = { gain: param(), frequency: param(), Q: param(), connect: (to) => to, start() {}, stop() {} }; return n; };
  globalThis.AudioContext = class {
    constructor() { made.ctx = this; }
    state = state; currentTime = 0; sampleRate = 100; destination = {};
    createGain = node; createOscillator = node; createBufferSource = node; createBiquadFilter = node; createWaveShaper = node;
    createBuffer = () => ({ getChannelData: () => new Float32Array(100) });
    suspend() {}
    resume() { made.asked = (made.asked || 0) + 1; return Promise.reject(new Error("not yet")); }
  };
  return made;
}

test("without a sound box, or with one that is refused, the game is silent and goes on", () => {
  globalThis.AudioContext = class { constructor() { throw new Error("blocked"); } };
  const sound = createSound();
  sound.start(); sound.tone({ f: 440 }); sound.loop("a", { f: 50 }); sound.hush(); sound.pause(); sound.resume(); sound.mute();
  expect(sound.on).toBe(false);
});

test("nothing piles up while the sound isn't running, and the loops come in once it is", async () => {
  const made = soundBox("suspended"), sound = createSound();
  sound.start();
  const before = made.all;
  for (let i = 0; i < 40; i++) { sound.tone({ f: 440 }); sound.noise({}); sound.loop("a", { f: 50 }); sound.level("a", 1); }
  await Bun.sleep(300);
  sound.tone({ f: 660 });
  expect([made.all, sound.on]).toEqual([before, false]);
  made.ctx.state = "running";
  made.ctx.onstatechange();
  // Only the last one is young enough: a tone and its loudness.
  expect([made.all - before, sound.on]).toEqual([2, true]);
  sound.loop("a", { f: 50 }); sound.level("a", 1);
  expect([made.all - before, made.set]).toEqual([5, 1]);
});

test("a pause or the end of a stage forgets the sounds that were still to come, and the first start asks for sound", () => {
  for (const stop of ["pause", "hush"]) {
    const made = soundBox("suspended"), sound = createSound();
    sound.start();
    expect(made.asked).toBe(1);
    const before = made.all;
    sound.tone({ f: 440 });
    sound[stop]();
    made.ctx.state = "running";
    made.ctx.onstatechange();
    expect([stop, made.all]).toEqual([stop, before]);
  }
});

test("whoever leaves finds the card after a loss, or a scene, as it was: it stands still without a sound", () => {
  const on = {}, add = (type, f) => (on[type] ||= []).push(f), tell = (type) => on[type].forEach((f) => f()), told = [];
  globalThis.addEventListener = add;
  globalThis.document = { hidden: false, addEventListener: add };
  const stage = { state: "play", pause() { if (stage.state === "play") stage.state = "pause"; } }, clock = { running: true };
  const away = createAway({ stage: () => stage, sound: { pause: () => told.push("off"), resume: () => told.push("on") }, clock });
  const now = () => [away.still, clock.running, told.splice(0).at(-1)];
  tell("blur"); expect([stage.state, ...now()]).toEqual(["pause", false, false, "off"]);
  tell("focus"); expect([stage.state, ...now()]).toEqual(["pause", false, true, undefined]); // the player goes on from here
  for (const state of ["lost", "won", "end", "over"]) {
    stage.state = state;
    document.hidden = true; tell("visibilitychange"); expect([state, ...now()]).toEqual([state, true, false, "off"]);
    document.hidden = false; tell("visibilitychange"); expect([state, ...now()]).toEqual([state, false, true, "on"]);
    tell("blur"); tell("pointerdown"); expect([state, ...now()]).toEqual([state, false, true, "on"]);
  }
});

test("what makes no sense in the browser's memory is no best score", () => {
  const holds = (row) => createScore(() => ({ getItem: (name) => (name === "let-slip.row" ? row : null), setItem() {} }));
  for (const row of ["Infinity", "-5", "3.7", "NaN", "{}", "", null]) { const s = holds(row); expect([row, s.best, s.won(), s.best]).toEqual([row, 0, true, 1]); }
  expect(holds("12").best).toBe(12);
});

test("the tap that opens the meeting is no cone, the next one that is lifted is", () => {
  const wave = createWave({ pen: paperPen(390, 844), sound: noSound, feel: fresh(WAVE), alone: false, done() {} }), hold = (n, more) => { for (let i = 0; i < n; i++) wave.step({ ...none, ...more }); };
  wave.touch = true;
  wave.start({ naps: 3 });
  hold(150);
  hold(12, { finger: true, drag: 0.5 });
  hold(12);
  expect([wave.world.open, wave.world.cone.up, wave.world.cone.left]).toEqual([true, false, 1]);
  hold(12, { finger: true });
  hold(1);
  expect(wave.world.cone.up).toBe(true);
  // Going on from the pause isn't one either, by the button or by a tap anywhere.
  const again = () => { wave.pause(); wave.resume(); }, ready = () => { hold(12, { finger: true }); while (wave.world.cone.left < 1) { wave.world.nap = 0; wave.world.shots?.splice(0); hold(1, { finger: true }); } };
  ready(); again();
  hold(12);
  expect([wave.world.cone.up, wave.world.cone.left]).toEqual([false, 1]);
  ready(); again();
  hold(12, { finger: true, drag: 0.5 });
  hold(12);
  expect([wave.world.cone.up, wave.world.cone.left]).toEqual([false, 1]);
  hold(12, { finger: true });
  hold(12);
  expect(wave.world.cone.up).toBe(true);
  // One that is on stays on.
  again();
  hold(1);
  expect(wave.world.cone.up).toBe(true);
});

test("a bark held from before the meeting is open neither comes out nor opens it, by thumb, key or gamepad", () => {
  for (const number of [1, 2, 4]) for (const touch of [true, false]) {
    const r = makeRound(number, number > 1 ? 7 : null, {}), wave = createWave({ pen: paperPen(390, 844), sound: noSound, feel: fresh(WAVE, r.feel?.wave), round: r.texts, plan: r.meeting, alone: false, done() {} });
    const held = touch ? { finger: true } : { jump: true }, hold = (n, more) => { for (let i = 0; i < n; i++) wave.step({ ...none, ...more }); };
    wave.touch = touch;
    wave.start({ naps: 3 });
    const { world } = wave, chair = world.aliens.find((a) => a.kind === "chair"), { left } = chair;
    // Longer than it takes to be rid of the chair, and through a pause as well.
    hold(12 / STEP, held);
    wave.pause(); wave.resume();
    hold(12 / STEP, held);
    // Too early, and let go of again.
    expect([number, touch, world.open, world.barks.length, chair.left, world.aliens.includes(chair)]).toEqual([number, touch, false, 0, left, true]);
    hold(12);
    hold(1, held);
    expect([number, touch, world.open, world.barks.length]).toEqual([number, touch, true, 1]);
    for (let i = 0; i < 20 / STEP && chair.left === left; i++) { world.nap = 0; hold(1, held); }
    expect(chair.left).toBeLessThan(left);
  }
});

test("the tap that opens the gate is no cone, the next one that is lifted is", () => {
  const lawn = createLawn({ pen: paperPen(390, 844), sound: noSound, feel: fresh(LAWN), alone: false, done() {} }), hold = (n, more) => { for (let i = 0; i < n; i++) lawn.step({ ...none, ...more }); };
  lawn.touch = true;
  lawn.start({ naps: 3 });
  // Before that he may try it.
  hold(12, { finger: true, drag: 3 });
  hold(1);
  expect([lawn.world.open, lawn.world.cone.up]).toEqual([false, true]);
  hold(150);
  hold(1, { finger: true, taps: 1 });
  hold(12, { finger: true, drag: 0.5 });
  hold(12);
  expect([lawn.world.open, lawn.world.cone.up]).toEqual([true, false]);
  hold(12, { finger: true });
  hold(1);
  expect(lawn.world.cone.up).toBe(true);
});

const roll = () => { const r = makeRound(3, 7, {}); return createRace({ pen: paperPen(390, 844), sound: noSound, feel: fresh(RACE, HARD.race(1)), alone: false, done() {}, course: r.course, texts: r.texts.race }); };

test("the race: going on with the space bar is no jump, and it can be paused when it is over", () => {
  const race = roll();
  race.start();
  for (let i = 0; i < 30; i++) race.step(none);
  race.pause(); race.resume();
  race.step({ ...none, jump: true });
  expect(race.world.jumps).toBe(0);
  race.world.dog.s = race.world.chair.s = race.world.course.long + 10;
  race.step(none);
  expect(race.state).toBe("won");
  race.pause();
  expect(race.state).toBe("pause");
  race.resume();
  expect(race.state).toBe("won");
});

test("the walk is over as soon as he sleeps, and that can be paused, too", () => {
  let slept = 0;
  const walk = createWalk({ pen: paperPen(390, 844), sound: noSound, feel: fresh(WALK), alone: false, done() {}, asleep() { slept++; } });
  walk.start();
  for (let i = 0; i < 150 / STEP && walk.state === "play"; i++) walk.step({ ...none, x: 1 });
  expect([walk.state, slept]).toEqual(["won", 1]);
  const { since } = walk.world;
  walk.pause();
  walk.step(none);
  expect([walk.state, walk.world.since]).toEqual(["pause", since]);
  walk.resume();
  walk.step(none);
  expect([walk.state, walk.world.since > since, slept]).toEqual(["won", true, 1]);
});

test("a sound that comes back with the time does so as often on every screen", () => {
  const times = [30, 60, 120, 144].map((hz) => { const s = createSixtieths(); let n = 0; for (let i = 0; i < 10 * hz; i++) n += s(1 / hz); return n; });
  for (const n of times) expect(Math.abs(n - 600)).toBeLessThan(2);
});

// Every pot of the three bases, and he stands where its coffee comes down.
const BASES = [["Outpost 9", first], ...[2, 3].map((n) => { const r = makeRound(n, 3, {}); return [`round ${n}`, r.base]; })];
const stand = (base, [w, h], pot, far, each) => {
  const run = createRun({ pen: paperPen(w, h), sound: noSound, base, feel: fresh(EVERY), alone: true, done() {} });
  run.start();
  const p = run.world.things.find((t) => t.id === pot.id && t.kind === "pot"), { map, dog } = run.world, col = Math.floor((p.x + far) / 40), row = Math.floor(p.y / 40);
  if (!map.solid(col, row) || map.solid(col, row - 1)) return false;
  Object.assign(dog, { x: p.x + far, y: p.y, grounded: true });
  Object.assign(run.cam, { x: dog.x, y: p.y - 98, ground: p.y });
  run.world.things = run.world.things.filter((t) => t === p || !["pot", "robot", "vacuum", "laser"].includes(t.kind));
  for (let i = 0; i < 4 / STEP; i++) { run.step(none); if (i % 4 === 0) run.draw(1, 4 * STEP); each(run, p); }
  return true;
};
test("on an upright phone a pot throws only when all of it is to be seen; on a laptop it throws as ever", () => {
  let near = 0, thrown = 0;
  for (const [name, base] of BASES) for (const pot of createRun({ pen: paperPen(9, 9), sound: noSound, base, feel: fresh(EVERY), alone: true, done() {} }).world.things.filter((t) => t.kind === "pot" && !t.decaf)) for (const far of [-225, -205, -150, 150, 205, 225]) {
    // Looked at when it leaves the pot: he may be thrown out of the picture by it.
    let bad = false, threw = false, wide = false, had = 0;
    if (!stand(base, [390, 844], pot, far, (run, p) => {
      const n = run.world.blobs.length;
      if (n > had) { threw = true; bad ||= Math.abs(p.x - run.cam.x) + p.half > 390 / run.cam.scale / 2 + 1; }
      had = n;
    })) continue;
    expect([name, pot.id, far, bad]).toEqual([name, pot.id, far, false]);
    if (Math.abs(far) === 150) { near++; thrown += threw; }
    stand(base, [1280, 800], pot, far, (run) => { wide ||= run.world.blobs.length > 0; });
    expect([name, pot.id, far, wide]).toEqual([name, pot.id, far, true]);
  }
  expect([near > 5, thrown]).toEqual([true, near]);
});

test("a pot that rattles when it leaves the picture goes on with that, once, and doesn't throw from there", () => {
  const run = createRun({ pen: paperPen(390, 844), sound: noSound, base: first, feel: fresh(EVERY), alone: true, done() {} });
  run.start();
  const { world } = run, p = world.things.find((t) => t.kind === "pot" && !t.decaf), heard = [];
  let seen = true;
  const pot = (seconds) => { for (let i = 0; i < seconds / STEP; i++) KINDS.pot.step(p, { ...world, sees: () => seen, emit: (type) => heard.push(type), blobs: world.blobs }, STEP); return heard.splice(0); };
  const until = (type) => { for (let i = 0; i < 4 / STEP; i++) if (pot(STEP * 0.9).includes(type)) return; };
  until("rattle");
  pot(0.4); seen = false;
  // Out of the picture for a moment: no second rattle, and it throws when it would have.
  expect(pot(0.2)).toEqual([]);
  seen = true;
  expect(pot(0.3)).toEqual(["spit"]);
  // Gone for longer: not a drop, and then the whole warning again.
  until("rattle");
  pot(0.4); seen = false;
  const drops = world.blobs.length;
  expect([pot(5), world.blobs.length]).toEqual([[], drops]);
  seen = true;
  expect(pot(0.7)).toEqual(["rattle"]);
  expect(pot(0.2)).toEqual(["spit"]);
});
