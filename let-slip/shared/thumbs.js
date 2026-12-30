// Where the thumbs go on a touch screen, in the stages that are steered with a
// stick: the left one runs, the right one jumps. What still has to be told is above
// them.
//   stick: where the left thumb is, or null; rows: from createHints().show()
//   free: asked whether nothing that matters is in a box: only there it is dark
import { INK } from "./colors.js";
import { textWidth, write } from "./font.js";
import { dark, LEAST, ring, topButtons } from "./words.js";

export function thumbs(pen, { stick: s, rows, free = () => true, muted }) {
  const w = pen.width, y = pen.height - 58;
  for (const c of rows) {
    const lines = c.what.split(/(?<=\.) /), half = Math.max(...lines.map((t) => textWidth(t, LEAST))) / 2 + 6;
    const x = c.does === "steer" ? 80 : w - Math.max(84, half + 4), top = y - 46 - lines.length * 19;
    const box = [x - half, top - 4, half * 2, lines.length * 19 + 2];
    if (free(...box)) dark(pen, ...box);
    lines.forEach((t, i) => write(pen, t, x, top + 7 + i * 19, LEAST, INK.white, { light: c.light }));
  }
  const cx = s ? s.x : 80, cy = s ? s.y : y;
  ring(pen, cx, cy, 40, INK.ice, 0.35);
  if (s) ring(pen, cx + s.dx * 0.7, cy, 18, INK.ice, 0.8);
  pen.path([cx - 22, cy - 9, cx - 31, cy, cx - 22, cy + 9], INK.ice, 1.5, 0.6);
  pen.path([cx + 22, cy - 9, cx + 31, cy, cx + 22, cy + 9], INK.ice, 1.5, 0.6);
  ring(pen, w - 80, y, 40, INK.ice, 0.35);
  pen.path([w - 92, y + 5, w - 80, y - 9, w - 68, y + 5], INK.ice, 1.5, 0.6);
  topButtons(pen, muted);
}
