// A pen without a screen: it remembers where in the picture lines were drawn.
export function paperPen(width, height) {
  let m, view, drawn = [], caught = null, over = 0, flat = false, dim = 1;
  const at = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const pen = {
    width, height, weight: 1, calm: false,
    get lines() { return drawn; }, get view() { return view; },
    begin(v) { view = v; drawn = []; pen.toWorld(); },
    where: at, // where in the picture something ends up
    get flat() { return flat; }, // drawing over the picture, not in it
    toWorld() { flat = false; const s = view.scale; m = [s, 0, 0, s, width / 2 - view.x * s, height / 2 - view.y * s]; },
    toScreen() { flat = true; m = [1, 0, 0, 1, 0, 0]; over = drawn.length; },
    get words() { return drawn.slice(over); }, // what lies over the picture
    get catching() { return !!caught; }, // nothing is drawn now
    wipe() { drawn = []; over = 0; },
    line(x1, y1, x2, y2, ink, w = 1, light = 1) {
      const [ax, ay] = at(x1, y1), [bx, by] = at(x2, y2);
      if (caught) caught.push({ ax, ay, bx, by, ink, w, light });
      else if (light > 0.2) drawn.push({ ax, ay, bx, by, ink });
    },
    path(pts, ink, w, light) { for (let i = 0; i + 3 < pts.length; i += 2) pen.line(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], ink, w, light); },
    patch() {},
    shade() {},
    at(x, y, { flip = 1, turn = 0, size = 1 }, draw) {
      const was = m, cos = Math.cos(turn) * size, sin = Math.sin(turn) * size, [a, b, c, d, e, f] = m;
      m = [(a * cos + c * sin) * flip, (b * cos + d * sin) * flip, c * cos - a * sin, d * cos - b * sin, a * x + c * y + e, b * x + d * y + f];
      draw();
      m = was;
    },
    faint(light, draw) { const was = dim; dim *= light; draw(); dim = was; },
    get dim() { return dim; },
    catchLines(draw) { const was = m; m = [1, 0, 0, 1, 0, 0]; caught = []; draw(); const got = caught; caught = null; m = was; return got; },
    zoom: () => Math.hypot(m[0], m[1]),
    end() {},
  };
  return pen;
}
export const noSound = { on: false, muted: true, tone() {}, noise() {}, loop() {}, level() {}, pause() {}, resume() {} };
