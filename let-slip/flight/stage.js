// The flight as something one can play: the rules, the picture, the sounds and
// what is said. Works alone; the page only hands it a pen, a sound box and keys.
//   done({ naps }): called when the bed has arrived and more is to come
//   again: he has been on the walk, and it can be seen again from the title
import { BALL, FIELD, HEAD, newWorld, step as stepWorld, STICK_Y } from "./world.js";
import { createBed, drawBall, drawFrame, drawLetter, drawSight, drawStick, SIGHTS } from "./scene.js";
import { createMusic, SOUNDS } from "./sounds.js";
import one from "../rounds/one.js";
import { textOf } from "../rounds/text.js";
import { CONTROLS } from "./controls.js";
import { INK } from "../shared/colors.js";
import { write, textWidth } from "../shared/font.js";
import { createHints, SOUND, STAY, told as toldHow, wayOf } from "../shared/controls.js";
import { createShards } from "../shared/shards.js";
import { drawShip } from "../shared/ship.js";
import { drawBase, drawStars } from "../shared/space.js";
import { card, cardBox, cornerOf, dark, inkOf, LEAST, numbers, pulse, ring, sitStay, topButtons, wholeButton, wordButton, wrapText } from "../shared/words.js";

const mix = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const READ = 2.5; // seconds a letter stays up before the next one is read
const TOP = -8, BOTTOM = 206; // the small game's frame, in its own units

export function createFlight({ pen, sound, feel, alone, done, round = one, number = 1, again = false }) {
  let world = newWorld(feel), state = "title", since = 0, time = 0, gone = 0;
  let mail = null, told = 0, waiting = false, said = null, handed = false, turn = 0, aim = null;
  const bed = createBed(), shards = createShards(), music = createMusic(sound), hints = createHints(CONTROLS);
  const face = { facing: 1, age: 0, ears: 0, look: 0, stare: 0, thud: 0, tongue: [0.4, 1], tilt: 0 };

  const flight = {
    calm: false, touch: false, pad: false, buttons: [], again,
    get hints() { return hints.left; }, // what still has to be told
    get state() { return state; },
    get world() { return world; },
    get news() {
      return { title: "Jukenzie is asleep in the bed. Press Space to take off.", pause: "Paused.", end: "The base is ahead. There are aliens in the way." }[state]
        || (world.cleared ? "All the mail is delivered. That earned a nap." : "Flying to the base. The mail game is in the corner. Nothing can go wrong here.");
    },
  };
  const go = (name) => { state = name; since = 0; };
  const say = (text, size = 20, life = 2.4) => { said = { text, size, life, age: 0 }; };

  flight.start = ({ naps } = {}) => {
    world = newWorld(feel, { naps });
    shards.clear();
    mail = null;
    told = 0;
    waiting = false;
    said = null;
    if (number > 1) say(`ROUND ${number}`, 34, 2.4);
    handed = false;
    hints.rest();
    music.restart();
    SOUNDS.start(sound);
    go("play");
  };
  flight.go = () => {
    if (state === "title") flight.start();
    else if (state === "end" && alone && since > 0.6) flight.start();
  };

  flight.step = (input) => {
    if (state !== "play") return;
    let to = null;
    if (input.at !== null && !input.finger) to = ((input.at - 0.5) * 1.3 + 0.5) * FIELD; // the middle of the desk is enough
    // Where the thumb wants it, kept from step to step: the stick needs a few to get there.
    if (input.finger) to = aim = Math.max(0, Math.min(FIELD, (aim ?? world.stick.x) + input.drag * 1.5 / box().k)); else aim = null;
    hints.use(input, { hurry: input.jump });
    stepWorld(world, { x: input.x, to, hurry: input.jump });
    for (const e of world.events) happened(e);
    world.events.length = 0;
  };

  function happened(e) {
    const n = world.total - world.letters.length;
    SOUNDS[e.type]?.(sound, n);
    if (e.type === "letter" || e.type === "gift") {
      shards.burst(pen.catchLines(() => drawLetter(pen, e.more)), e.x, e.y + 6, { force: 70, vy: -10, life: 0.7 });
      waiting = true;
      if (e.type === "gift") say(round.word.present, 16, 2);
    } else if (e.type === "stick") {
      face.tilt = (e.x - world.stick.x) / feel.stickHalf * 0.28;
    } else if (e.type === "back" && world.missed === 1) {
      say(round.word.ballBack, 14, 2.6);
    } else if (e.type === "cleared") {
      say("ALL THE MAIL IS OUT: ONE NAP MORE.", 20, 3.2);
    } else if (e.type === "there") {
      go("end");
    }
  }

  // Where the small game sits: bottom right, or, on a phone held upright, below.
  function box() {
    const w = pen.width, h = pen.height, tall = h > w * 1.1;
    const size = tall ? Math.min(w - 56, h * 0.37, 420) : Math.max(Math.min(h * 0.45, w * 0.32, 460), Math.min(230, h * 0.6));
    const k = size / FIELD, below = tall ? h * 0.09 : 24;
    return { k, tall, x: tall ? (w - size) / 2 : w - size - 26, y: h - below - (BOTTOM + 5) * k, size };
  }

  flight.draw = (k, dt) => {
    const moving = state !== "pause", w = pen.width, h = pen.height;
    if (moving) { time += dt; since += dt; shards.step(dt); }
    pen.calm = flight.calm;
    const b = box(), title = state === "title", scale = b.tall ? w / 330 : Math.min(h / 440, w / 700);
    pen.weight = Math.max(0.85, Math.min(1.7, scale * 0.8));
    const speed = title ? 0.12 : world.speed;
    if (moving) gone += speed * (flight.calm ? 60 : 210) * dt;

    // Screen pixels all through: the camera flies along.
    pen.begin({ x: w / 2, y: h / 2, scale: 1 });
    drawStars(pen, { gone, side: true, streak: flight.calm ? 0 : Math.min(150, speed * speed * 5 + 2) });

    const bx = w * (b.tall || title ? 0.5 : 0.36) + (world.stick.x / FIELD - 0.5) * 70 * scale + (state === "end" ? since * since * 90 * scale : 0);
    const by = h * (b.tall ? (title ? 0.42 : 0.27) : 0.46) + Math.sin(time * 1.1) * 7 * scale;
    base(w, h, scale, b);
    const near = sights(bx, by, w, scale, b.tall);

    if (title) {
      pen.at(bx, by + 24 * scale, { size: scale * 1.15 }, () => {
        drawShip(pen, { ship: { x: 0, y: 0 } }, time);
        drawShip(pen, { ship: { x: 0, y: 0 } }, time, { asleep: true, front: true });
        for (let i = 0; i < 3; i++) {
          const p = (time * 0.28 + i / 3) % 1;
          write(pen, "Z", -6 + Math.sin(p * 6) * 6 + p * 16, -62 - p * 40, 7 + p * 8, INK.helmet, { light: Math.min(1, (1 - p) * 1.6) });
        }
      });
    } else {
      if (moving) {
        const slide = (world.stick.x - world.stick.px) * 120 / 300;
        bed.update(dt, { speed, steer: Math.max(-1, Math.min(1, slide)), look: near ? Math.max(-0.7, Math.min(0.5, Math.atan2(near.y - by + 60 * scale, Math.abs(near.x - bx) + 60))) : 0 });
      }
      bed.draw(pen, bx, by + 20 * scale, time, scale * 1.25);
      if (state !== "end") small(b, k, dt, moving);
    }

    pen.toScreen();
    words(b, dt, moving);
    pen.end(dt);
    music.tick(state === "play" && world.speed > 2);
    if (sound.on) {
      sound.loop("boosters", { f: 48, low: 210 });
      sound.level("boosters", state === "play" ? Math.min(0.2, 0.05 + world.speed * 0.022) : 0, 44 + speed * 5);
    }
    if (state === "end" && since > 1.5 && !alone && !handed) { handed = true; done({ naps: world.naps }); }
  };

  // The base, small at first. It is what all this is about.
  function base(w, h, scale, b) {
    if (state === "title") return;
    const way = world.way, size = mix(0.05, 0.78, way ** 2.6) * scale;
    pen.faint(Math.min(1, 0.35 + size), () => drawBase(pen, w * mix(0.9, b.tall ? 0.76 : 0.8, way), h * (b.tall ? 0.17 : 0.24), size, time));
  }

  // What goes by. Says which one Jukenzie would like a closer look at. On an
  // upright screen the signs pass above the bed: below it are the letters.
  function sights(bx, by, w, scale, tall) {
    let look = null;
    if (state === "title") return look;
    for (const s of SIGHTS) {
      const x = bx + (s.at - world.way) * feel.trip * 105 * s.near * scale, up = tall && s.what === "sign", y = by + (up ? -0.53 : s.y) * 170 * scale;
      if (x < -140 * scale || x > w + 140 * scale) continue;
      drawSight(pen, { ...s, text: textOf(round, s.text) }, x, y, scale * (0.55 + s.near * 0.6), time);
      if (s.what !== "sign" && x > bx - 10 && x < bx + 330 * scale) look = { x, y };
    }
    return look;
  }

  function small(b, k, dt, moving) {
    const { stick } = world;
    pen.at(b.x, b.y, { size: b.k }, () => {
      drawFrame(pen, 0, TOP, FIELD, BOTTOM);
      if (world.cleared) {
        write(pen, "ALL DELIVERED", FIELD / 2, 74, 13, INK.gold);
        write(pen, "+1 NAP", FIELD / 2, 106, 24, INK.white, { width: 1.6 });
      }
      for (const l of world.letters) drawLetter(pen, l);
      const x = mix(stick.px, stick.x, k);
      if (moving) {
        face.age += dt;
        face.ears = mix(face.ears, 0, ease(8, dt));
        face.tilt = mix(face.tilt, 0, ease(6, dt));
        turn += dt * 5;
      }
      drawStick(pen, x, feel.stickHalf, face);
      const s = moving ? k / 120 : 0;
      for (const ball of world.balls) if (ball.y < FIELD) drawBall(pen, ball.x + ball.vx * s, ball.y + ball.vy * s, turn);
      if (!world.balls.length && !world.cleared && world.away <= 0) drawBall(pen, x, STICK_Y - HEAD - BALL, 0);
      shards.draw(pen);
    });
  }

  // The letter that was just opened, above the small game.
  function reading(b, dt, moving) {
    if (moving && mail) mail.age += dt;
    if (waiting && told < round.mail.length && (!mail || mail.age > READ)) { mail = { lines: round.mail[told++], age: 0 }; waiting = false; }
    if (!mail || mail.age > READ + 2.5) return;
    const size = Math.max(LEAST, Math.min(13, b.k * 7.6)), light = Math.min(1, mail.age * 6, (READ + 2.5 - mail.age) * 2);
    // Beside the button for a thumb, if there is one above the small game.
    let right = b.x + b.size - (flight.touch && b.tall ? 70 : 0), left, rows, y;
    const place = () => {
      left = Math.max(20, Math.min(b.x, right - 250));
      rows = wrapText(mail.lines[1], size, right - left);
      y = b.y + (TOP - 12) * b.k - (rows.length + 0.7) * size * 1.7;
    };
    place();
    // And beside those in the corner, if it reaches up to them.
    const corner = cornerOf(pen);
    if (flight.touch && y - size < corner.high) { right = Math.min(right, pen.width - corner.wide - 12); place(); }
    dark(pen, left - 6, y - size, right - left + 12, (rows.length + 1.3) * size * 1.7);
    write(pen, mail.lines[0], left, y, Math.min(size, (right - left) / textWidth(mail.lines[0], 1)), INK.gold, { align: -1, light });
    for (const row of rows) write(pen, row, left, y += size * 1.7, size, INK.white, { align: -1, light });
  }

  // On a phone held sideways the letters reach far to the left, for the buttons are in
  // the corner. What Jukenzie says ends before them.
  const besideMail = (b) => (flight.touch && !b.tall ? Math.min(b.x, pen.width - cornerOf(pen).wide - 262) - 6 : 0);

  function words(b, dt, moving) {
    const beside = besideMail(b);
    const w = pen.width, h = pen.height, small = Math.min(1, w / 700, h / 460), touch = flight.touch, way = wayOf(flight);
    flight.buttons = [];
    if (state === "title") {
      card(pen, [
        ["LET SLIP THE DOG", 46, 0, INK.white],
        ...round.word.title.map((t, i) => [t, 15, i ? 0 : 14, INK.his]),
      ], Math.max(h * 0.17, h > w ? 88 : 0)); // below the button in the corner, also on the smallest phone
      card(pen, [
        [touch ? "TAP TO WAKE JUKENZIE" : "SPACE OR A CLICK WAKES JUKENZIE", 20, 0, INK.gold, pulse(time, flight.calm)],
        ...CONTROLS.map((c, i) => [toldHow(c, way), 12, i ? 0 : 8, INK.ice, 0.9]),
        [touch ? "ONE THUMB IS ENOUGH." : `${toldHow(SOUND, way)}    ${toldHow(STAY, way)}`, 12, 0, INK.ice, 0.7],
      ], h * 0.88);
      if (again) {
        const text = "THE WALK AGAIN", x = w / 2, y = h * (h > w ? 0.71 : 0.7), size = Math.max(LEAST, 13 * small);
        if (touch) flight.buttons = [wordButton(pen, "walk", text, x, y, size)];
        else write(pen, `${way === "pad" ? "X" : "C"}: ${text}`, x, y, size, INK.gold);
      }
      wholeButton(pen);
      return;
    }
    const under = numbers(pen, [`NAPS LEFT ${world.naps}`], small, sound.muted);

    if (state !== "end") {
      reading(b, dt, moving);
      if (touch) {
        const r = 30, x = b.tall ? b.x + b.size - 28 : 60, y = b.tall ? b.y - 56 : h - 60;
        flight.buttons = [{ name: "jump", x, y, r }];
        ring(pen, x, y, r, INK.pot, world.speed > 2 ? 1 : 0.55, 1.3);
        for (const d of [-8, 3]) pen.path([x + d - 3, y - 8, x + d + 6, y, x + d - 3, y + 8], INK.pot, 1.6, 0.9);
      }
      // What to do, until it has been done. On a phone held upright below the small
      // game, where no letter covers it.
      const rows = hints.show(moving ? dt : 0);
      if (world.t > 0.8 && !world.cleared && rows.length) {
        const at = b.tall ? b.x : touch ? 110 : 24, y = b.tall ? b.y + (BOTTOM + 5) * b.k + 16 : h - 78 * small;
        const size = Math.min(Math.max(LEAST, 12.5 * small), ((b.tall ? w : b.x) - at - 24) / Math.max(...rows.map((c) => textWidth(toldHow(c, way), 1))));
        rows.forEach((c, i) => write(pen, toldHow(c, way), at, y + i * size * 1.9, size, INK.ice, { align: -1, light: Math.min(0.9, (world.t - 0.8) * 3, c.light) }));
      }
    }
    if (said) {
      said.age += moving ? dt : 0;
      const light = Math.min(1, said.age * 8, (said.life - said.age) * 3);
      const line = [[said.text, said.size, 0, inkOf(said.text), light]], middle = h * (b.tall ? 0.09 : beside ? 0.16 : 0.12), box = cardBox(pen, line, middle, { to: beside || w });
      // On a low screen the numbers reach down to there.
      if (light > 0) card(pen, line, beside ? Math.max(middle, under - 4 + (box.bottom - box.top) / 2) : middle, { to: beside || w }); else if (said.age > 1) said = null;
    }
    if (state === "end") {
      card(pen, alone ? [
        ["THERE IS A MEETING IN THE WAY.", 24, 0, INK.white],
        [`${touch ? "TAP" : "SPACE"}: AGAIN`, 14, 16, INK.ice],
      ] : [["THERE IS A MEETING IN THE WAY.", 24, 0, INK.white, Math.min(1, since * 4)]], h * 0.62);
    }
    if (touch) topButtons(pen, sound.muted);
    if (state === "pause") flight.buttons = sitStay(pen, CONTROLS, way, sound.muted);
  }

  flight.tell = (text) => say(text, 16, 1.4);
  flight.pause = () => { if (state === "play") { go("pause"); sound.pause(); } };
  flight.resume = () => { if (state === "pause") { state = "play"; hints.rest(); sound.resume(); } };
  return flight;
}
