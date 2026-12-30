// The buttons in the top right corner lie on a dark box of their own: what is written
// under them can't be read. On a low phone held sideways there is little room beside them.
import { expect, test } from "bun:test";
import { BUTTONS, later, meeting, PLAYED, WALKS, written } from "./words.js";
const { sitStay } = await import("../../let-slip/shared/words.js"), { SCREEN } = await import("../../let-slip/shared/controls.js"), { CONTROLS } = await import("../../let-slip/run/controls.js"), { paperPen } = await import("./pen.js");

const LOW = [[844, 340, true, true], [740, 300, true, true], [640, 360, true, true]];
const under = (list, sizes = LOW) => [...meeting(list, sizes, { over: true, room: 0 })].filter(([pair, m]) => pair.includes(BUTTONS) && m.flat === 2);
test("round one: nothing is written under the buttons in the corner", () => expect(under(PLAYED)).toEqual([]), 60000);
test("a later round and the walk: the same", () => expect(under([...later(3, 3, {}), ...WALKS])).toEqual([]), 60000);
// Which remarks come up depends on how somebody plays: so the longest there is, everywhere.
test("the same for a remark as long as the longest one", () => {
  const LONGEST = "THE SNACK CART SPILLS WHEN IT IS FULL OR BARKED AT. NOW.";
  const telling = PLAYED.filter(([name]) => /^(flight|wave|lawn|landing)$/.test(name)).map(([name, make]) => [name, (kit) => {
    const stage = make(kit), draw = stage.draw;
    let pictures = 0;
    stage.draw = (...all) => {
      if (stage.state === "play") { if (++pictures > 30) stage.pause(); else stage.tell(LONGEST); }
      draw(...all);
    };
    return stage;
  }, () => () => ({})]);
  expect(under(telling)).toEqual([]);
}, 60000);

test("the pause lists the whole screen only where a browser gives it", () => {
  const listed = (whole) => written(() => { const pen = Object.assign(paperPen(844, 340), { whole }); pen.begin({ x: 0, y: 0, scale: 1 }); sitStay(pen, CONTROLS, "touch", false); }).includes(SCREEN.what);
  expect([listed(null), listed({ on: false }), listed({ on: true })]).toEqual([false, true, true]);
});
