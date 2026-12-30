// The page: one canvas, and the stage that is being played on it. The stages
// follow each other; ?play= and the name of one plays just that one, and ?tune lets
// one change the numbers (key ~).
import { createPen } from "./shared/lines.js";
import { createClock, STEP } from "./shared/clock.js";
import { createAway } from "./shared/away.js";
import { createInput } from "./shared/input.js";
import { createSound } from "./shared/sound.js";
import { createPanel } from "./shared/panel.js";
import { createWhole, tip } from "./shared/whole.js";
import { createFlight } from "./flight/stage.js";
import * as flight from "./flight/feel.js";
import { createWave } from "./wave/stage.js";
import * as wave from "./wave/feel.js";
import { createLawn } from "./lawn/stage.js";
import * as lawn from "./lawn/feel.js";
import { createLanding } from "./landing/stage.js";
import * as landing from "./landing/feel.js";
import { createRun } from "./run/stage.js";
import * as gravity from "./run/feel.js";
import { createRace } from "./race/stage.js";
import * as race from "./race/feel.js";
import { createWalk } from "./walk/stage.js";
import * as walk from "./walk/feel.js";
import { fresh, tuned } from "./shared/feel.js";
import { baseOf, LAST, makeRound, seedFor } from "./rounds/index.js";
import { SEEDS } from "./rounds/stock.js";
import { createScore } from "./score.js";
import first from "./run/bases/first.js";

const canvas = document.querySelector("canvas"), news = document.querySelector("[role=status]"), home = document.querySelector(".site-nav");
const pen = createPen(canvas);
if (!pen) {
  document.body.classList.add("no-lines");
} else {
  const input = createInput(canvas, heard), sound = createSound(), score = createScore(() => localStorage);

  // A stage by name: what to make, how it is steered, and its numbers. A later
  // round has other numbers to begin with, and what is changed there stays there.
  const STAGES = {
    flight: (kit, numbers) => ({ stage: createFlight({ ...kit, feel: numbers.feel }), steer: "point", feels: flight.FEELS }),
    wave: (kit, numbers) => ({ stage: createWave({ ...kit, feel: numbers.feel, plan: round.meeting }), steer: "point", feels: wave.FEELS }),
    lawn: (kit, numbers) => ({ stage: createLawn({ ...kit, feel: numbers.feel, yard: round.yard }), steer: "point", feels: lawn.FEELS }),
    landing: (kit, numbers) => ({ stage: createLanding({ ...kit, feel: numbers.feel, yard: round.yard }), steer: "point", feels: landing.FEELS }),
    run(kit, numbers) {
      const plan = round.base || first, base = { ...plan };
      numbers.groups.unshift({ values: base, table: { countdown: [plan.countdown, 15, 120, 1, "real seconds for the way back (seven dog seconds each); from the next switch on"] }, keep: `let-slip.base${numbers.later}` });
      return { stage: createRun({ ...kit, base, feel: numbers.feel, score, shown: round.number > LAST, tail: round.walk, from: tuning && asked.get("from"), onward: round.course && (() => createRace({ pen, sound, feel: numbersOf("race").feel, course: round.course, texts: round.texts.race, alone: false })) }), steer: "stick", feels: gravity.FEELS };
    },
    // Part of the way out of the last base (see run/stage.js); ?play=race is just that.
    race: (kit, numbers) => ({ stage: createRace({ ...kit, feel: numbers.feel, course: round.course, texts: round.texts.race }), steer: "stick", feels: {} }),
    walk: (kit, numbers) => ({ stage: createWalk({ ...kit, feel: numbers.feel, next: once ? null : LAST + 1, asleep: () => score.walk() }), steer: "stick", feels: walk.FEELS }),
  };
  const TABLES = { flight: [flight.FEEL, "flight"], wave: [wave.FEEL, "wave.woof"], lawn: [lawn.FEEL, "lawn"], landing: [landing.FEEL, "landing"], run: [gravity.FEEL, "feel"], race: [race.FEEL, "race"], walk: [walk.FEEL, "walk"] };
  const tableOf = (name) => (name === "run" ? { ...gravity.FEEL, ...(round.base?.ice && gravity.ICE), ...(round.base?.grass && gravity.CHAIR) } : TABLES[name][0]);
  function numbersOf(name) {
    const table = tableOf(name), [, keep] = TABLES[name], later = round.number > 1 ? `.${round.number}` : "", mine = tuned(table, round.feel?.[name]), feel = fresh(mine);
    return { feel, later, groups: [{ values: feel, table: mine, keep: `let-slip.${keep}${later}` }] };
  }

  // ?play=lawn plays just that stage, ?round=2 starts with that round, and
  // ?seed=7 says how the first later round is mixed. With ?tune, ?from=door starts the
  // last base just before it blows up, and ?from=hose near the end of the race.
  const ORDER = Object.keys(STAGES), asked = new URLSearchParams(location.search);
  // Only once, at the end of the last round there is something to tell of. Whoever
  // has seen it may see it again, from the title.
  const WALK = ORDER.pop(), RACE = ORDER.pop();
  const alone = [...ORDER, WALK, RACE].includes(asked.get("play")), tuning = asked.has("tune"), begins = Math.max(1, Math.floor(Number(asked.get("round"))) || 1);
  // The race only comes where there is a hose.
  const FIRST = asked.get("play") === RACE && (begins < LAST || baseOf(begins) !== "last") ? LAST : begins;
  let stage = null, panel = null, name = "", round = null, past = {}, had = [], wanted = 0, once = false; // once: only the walk, from the title

  // The only thing left to chance: which of the seeds it is, and not one again.
  function begin(number) {
    const seed = number > 1 ? wanted : 0;
    if (seed) wanted = 0;
    let from = seed || 1 + Math.floor(Math.random() * SEEDS);
    if (!seed) while (had.length < SEEDS / 2 && had.includes(seedFor(number, from))) from++;
    round = makeRound(number, number > 1 ? seedFor(number, from) : null, past);
    if (round.seed) had.push(round.seed);
  }
  const fromTheStart = () => { past = {}; score.lost(); wanted = Number(asked.get("seed")) || 0; begin(FIRST); };

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const settle = () => { stage.calm = calm.matches; };
  calm.addEventListener("change", settle);

  // What he did in a stage, for texts that look back on it later.
  function remember() {
    for (const [what, n] of Object.entries(stage.did || {})) past[what] = Array.isArray(n) ? [...(past[what] || []), ...n] : (past[what] || 0) + n;
  }
  function next(more) {
    remember();
    if (name === ORDER.at(-1) && round.walk) return enter(WALK, more);
    if (name === WALK && once) { fromTheStart(); return enter(ORDER[0]); }
    if (name === WALK) round.number = LAST;
    else if (name !== ORDER.at(-1)) return enter(ORDER[ORDER.indexOf(name) + 1], more);
    begin(round.number + 1);
    enter(ORDER[0], more);
  }
  // carry: what the last stage hands on ({ naps }), or nothing for the first
  // one. After the last stage comes the next round.
  function enter(which, carry) {
    if (which !== WALK) once = false;
    const numbers = numbersOf(which), made = STAGES[which]({ pen, sound, alone, round: round.texts, number: round.number, done: next, again: which === ORDER[0] && round.number === 1 && !alone && score.walked }, numbers);
    panel?.remove();
    sound.hush();
    input.clear();
    ({ stage } = made);
    name = which;
    input.steer = made.steer;
    input.buttons = [];
    // Without it, what was once changed here doesn't count.
    if (tuning) panel = createPanel({ parent: document.body, groups: numbers.groups, feels: made.feels, title: round.seed && { text: `Round ${round.number}, seed ${round.seed}`, href: `?tune&${alone ? `play=${which}&` : ""}round=${round.number}&seed=${round.seed}` } });
    if (tuning) panel.feels = Object.keys(made.feels);
    settle();
    if (carry) stage.start(carry);
  }
  fromTheStart();
  enter(alone ? asked.get("play") : ORDER[0]);
  input.touch = matchMedia("(pointer: coarse)").matches;

  const fit = () => pen.resize(canvas.clientWidth, canvas.clientHeight, Math.min(devicePixelRatio || 1, 2));
  new ResizeObserver(fit).observe(canvas);
  fit();

  // Sound may only begin inside a key press or a tap, and not a picture later; the same
  // goes for the whole screen.
  function heard(press) {
    if (press === "whole") whole.toggle();
    if (["go", "tap", "again", "walk"].includes(press) || press === "pause" && stage.state === "pause") sound.start();
  }
  const go = () => {
    sound.start();
    if (stage.state === "pause") stage.resume(); else stage.go();
  };
  const ACT = {
    go, tap: () => { if (stage.state !== "play") go(); },
    pause: () => { if (stage.state === "pause") stage.resume(); else stage.pause(); },
    mute: () => sound.mute(),
    // A whole round starts over with the takeoff; a stage played alone, with itself.
    again: () => { if (stage.state !== "title") { sound.start(); sound.resume(); if (alone) stage.start(); else { fromTheStart(); enter(ORDER[0], {}); } } },
    walk: () => { if (stage.state === "title" && stage.again) { sound.start(); once = true; enter(WALK, {}); } },
    panel: () => panel?.toggle(),
  };
  if (tuning) ["one", "two", "three"].forEach((key, i) => {
    ACT[key] = () => {
      const feel = panel.feels[i];
      // Only for comparing, so only with the panel open.
      if (feel && panel.open) { panel.wear(feel); stage.tell(`IT FEELS LIKE: ${feel}`); }
    };
  });

  // A phone only lets sound begin when the finger comes up again, and a browser that
  // said no the first time may say yes to the next key.
  const unlock = () => { if (stage.state !== "pause") sound.resume(); };
  for (const type of ["pointerup", "touchend", "click", "keydown"]) addEventListener(type, unlock);

  // For someone who can't see the picture: at least what is going on.
  let told = "";
  const tell = () => { if (stage.news !== told) news.textContent = told = stage.news; };

  // The way home is there while nothing goes on, and never during play.
  const wayHome = () => {
    home.hidden = !["title", "pause"].includes(stage.state);
    if (home.hidden && home.contains(document.activeElement)) document.activeElement.blur();
    home.classList.toggle("lower", stage.state === "pause" && input.touch);
  };

  const clock = createClock({
    seconds: STEP,
    step: () => stage.step(input.state()),
    draw: (k, dt) => {
      for (const press of input.poll()) { away.back(); ACT[press]?.(); }
      stage.touch = input.touch;
      stage.pad = input.pad;
      stage.stick = input.stick;
      pen.whole = whole.can ? { on: whole.on } : null;
      pen.corner = []; // until topButtons() draws them
      stage.draw(k, away.still ? 0 : dt);
      input.buttons = stage.buttons;
      input.corner = pen.corner;
      input.whole = whole.on;
      canvas.classList.toggle("steering", input.steer === "point" && stage.state === "play" && !panel?.open);
      wayHome();
      tell();
    },
  });

  const away = createAway({ stage: () => stage, sound, clock, leaving: input.clear });

  // The picture changes its size under the player, and Escape, which leaves the whole
  // screen, means a pause here: so play is paused whenever that happens. Should the
  // browser have taken the focus meanwhile, nothing stands still any longer than that.
  const whole = createWhole(document, () => { stage.pause(); if (document.hasFocus()) away.back(); });
  pen.tip = whole.can ? "" : tip(navigator, matchMedia("(display-mode: standalone)").matches);

  clock.start();
  // For tests that play the page, and for looking inside.
  if (tuning) window.letSlip = {
    clock, input, sound, pen, enter,
    get stage() { return stage; }, get round() { return round; }, get past() { return past; }, get name() { return name; }, get panel() { return panel; },
  };
}
