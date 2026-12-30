// The loop in the game's card on the home page (attract.js), with stand-ins for the
// browser. What could quietly break: it fetches for somebody who doesn't want it, it
// starts again after somebody has stopped it, or it can't be stopped.
import { expect, test } from "bun:test";

const root = `${import.meta.dir}/../../`, script = await Bun.file(`${root}attract.js`).text();

function thing(more = {}) {
  const on = {}, names = new Set();
  return {
    kids: [], on, dataset: {}, attributes: {},
    classList: { toggle: (name, is) => names[is ? "add" : "delete"](name), contains: (name) => names.has(name) },
    addEventListener: (type, f) => (on[type] ||= []).push(f), tell(type) { for (const f of on[type] || []) f(); },
    setAttribute(name, value) { this.attributes[name] = value; }, append(kid) { this.kids.push(kid); },
    ...more,
  };
}

// The home page with one card. at(ratio): so much of it is on the screen.
function home({ calm = false, saveData = false, refuses = false } = {}) {
  let asked = false; // by a press; before that a browser may refuse
  const watch = [], motion = thing({ matches: calm }), link = thing({ querySelector: () => ({ src: "still" }) });
  const card = thing({ dataset: { video: "loop.mp4" }, querySelector: () => link });
  const video = () => thing({
    paused: true,
    play() {
      if (refuses && !asked) return Promise.reject(Object.assign(new Error(), { name: "NotAllowedError" }));
      if (this.paused) { this.paused = false; this.tell("play"); this.tell("playing"); }
      return Promise.resolve();
    },
    pause() { if (!this.paused) { this.paused = true; this.tell("pause"); } },
  });
  const page = thing({ hidden: false, querySelectorAll: () => [card], createElement: (tag) => (tag === "video" ? video() : thing({ focused: false, matches() { return this.focused; } })) });
  class Observer { constructor(f, { rootMargin }) { watch.push([f, rootMargin]); } observe() {} }
  const shows = thing();
  new Function("document", "matchMedia", "IntersectionObserver", "navigator", "addEventListener", script)(page, () => motion, Observer, { connection: { saveData } }, shows.addEventListener);
  return {
    page, card, motion, shows, button: card.kids[0], get video() { return link.kids[0]; },
    press() { asked = true; this.button.tell("click"); },
    near() { for (const [f, margin] of watch) if (margin) f([{ isIntersecting: true }]); },
    at(...ratios) { for (const [f, margin] of watch) f(ratios.map((r) => ({ isIntersecting: r > 0, intersectionRatio: r }))); },
    get playing() { return !!this.video && !this.video.paused; },
  };
}

test("the video is fetched when the card comes near, played in view, and never fetched with Reduce Motion or a data saver", () => {
  const h = home();
  expect(h.video).toBeUndefined();
  h.near();
  expect([h.video.src, h.playing]).toEqual(["loop.mp4", false]);
  h.at(0, 1); expect(h.playing).toBe(true);
  h.at(1, 0); expect(h.playing).toBe(false); // scrolled past between two looks
  // Muted and inline, or a phone won't start it; and nothing for the Tab key or a screen reader.
  const { muted, loop, playsInline, tabIndex, attributes } = h.video;
  expect([muted, loop, playsInline, tabIndex, attributes["aria-hidden"]]).toEqual([true, true, true, -1, "true"]);
  const late = home({ calm: true });
  late.at(1); late.at(0); late.motion.matches = false; late.motion.tell("change");
  expect(late.video).toBeUndefined(); // motion is welcome again, but the card is far away
  for (const not of [{ calm: true }, { saveData: true }]) { const q = home(not); q.at(1); expect([q.video, q.button.hidden]).toEqual([undefined, true]); }
});

test("stopped by the visitor it stays stopped, through scrolling, other tabs and the way back, until it is started again", () => {
  const h = home();
  h.at(1);
  h.page.hidden = true; h.page.tell("visibilitychange"); expect(h.playing).toBe(false);
  h.page.hidden = false; h.page.tell("visibilitychange"); expect(h.playing).toBe(true);
  h.video.paused = true; h.shows.tell("pageshow"); expect(h.playing).toBe(true); // a browser that stops it on the way out
  expect(h.button.attributes["aria-label"]).toBe("Pause the animation");
  h.button.tell("click"); expect(h.button.attributes["aria-label"]).toBe("Play the animation");
  h.at(0); h.at(1); h.page.tell("visibilitychange"); h.shows.tell("pageshow");
  expect(h.playing).toBe(false);
  h.motion.matches = true; h.motion.tell("change"); expect([h.button.hidden, h.card.classList.contains("playing")]).toEqual([true, false]);
  h.motion.matches = false; h.motion.tell("change"); expect([h.button.hidden, h.playing]).toEqual([false, false]);
  h.button.tell("click"); expect(h.playing).toBe(true);
});

test("with less than 30% of the card on the screen the button is away, unless the keyboard is on it, and never undoes a stop", () => {
  const h = home(), away = () => h.button.classList.contains("away"), label = () => h.button.attributes["aria-label"];
  h.at(1); expect(away()).toBe(false);
  h.at(0.29); expect([away(), h.playing, label()]).toEqual([true, false, "Pause the animation"]);
  h.button.focused = true; h.button.tell("focus"); expect([away(), h.playing]).toEqual([false, true]);
  h.button.tell("click"); expect([h.playing, label()]).toEqual([false, "Play the animation"]);
  h.button.tell("click"); expect([h.playing, label()]).toEqual([true, "Pause the animation"]);
  h.at(0); expect(h.playing).toBe(false);
  // Pressed out of view, by a screen reader: it does what it says there too.
  h.button.focused = false; h.button.tell("blur"); h.button.tell("click");
  expect(label()).toBe("Play the animation");
  h.at(1); expect(h.playing).toBe(false);
});

test("without the video the still picture is all there is; where it may not start by itself, the button is there to do it", async () => {
  const h = home();
  h.at(1); h.video.tell("error");
  expect([h.button.hidden, h.card.classList.contains("playing")]).toEqual([true, false]);
  const q = home({ refuses: true });
  q.at(1); await Bun.sleep(0);
  expect([q.button.hidden, q.card.classList.contains("playing"), q.button.attributes["aria-label"]]).toEqual([false, false, "Play the animation"]);
  q.press(); expect([q.playing, q.card.classList.contains("playing"), q.button.attributes["aria-label"]]).toEqual([true, true, "Pause the animation"]);
});

test("the loop is there, under a megabyte, and has no sound", async () => {
  const [, at] = (await Bun.file(`${root}index.html`).text()).match(/data-video="([^"]+)"/), file = Buffer.from(await Bun.file(root + at).arrayBuffer());
  expect(file.length).toBeLessThan(1e6);
  expect([file.includes("vide"), file.includes("soun")]).toEqual([true, false]);
});
