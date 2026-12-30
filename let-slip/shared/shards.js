// Things break into their own lines. Catch a drawing with pen.catchLines,
// give its lines to burst(), and they drift apart. wait(x, y): the seconds until a line
// at that place comes loose, if not all of them do at once.
import { scatter } from "./scatter.js";

export function createShards() {
  let all = [], n = 0;
  return {
    burst(lines, x, y, { force = 150, life = 1.5, vx = 0, vy = -40, most = 260, wait = null } = {}) {
      const step = Math.max(1, Math.ceil(lines.length / most));
      for (let i = 0; i < lines.length; i += step) {
        const l = lines[i], mx = (l.ax + l.bx) / 2, my = (l.ay + l.by) / 2, seed = n++;
        const dx = mx - x, dy = my - y, d = Math.hypot(dx, dy) || 1, f = force * (0.35 + scatter(seed) * 0.9);
        all.push({
          x: mx, y: my, hx: (l.bx - l.ax) / 2, hy: (l.by - l.ay) / 2, ink: l.ink, w: l.w, light: l.light,
          vx: vx + dx / d * f + (scatter(seed + 0.3) - 0.5) * 60, vy: vy + dy / d * f + (scatter(seed + 0.6) - 0.5) * 60,
          turn: (scatter(seed + 0.9) - 0.5) * 7, angle: 0, age: 0, wait: wait ? wait(mx, my) : 0, life: life * (0.6 + scatter(seed + 0.2) * 0.6),
        });
      }
      if (all.length > 1400) all.splice(0, all.length - 1400);
    },
    step(dt) {
      for (const s of all) {
        if (s.wait > 0) { s.wait -= dt; continue; } // it still holds
        s.age += dt;
        s.vy += 90 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.angle += s.turn * dt;
      }
      all = all.filter((s) => s.age < s.life);
    },
    draw(pen) {
      for (const s of all) {
        const c = Math.cos(s.angle), i = Math.sin(s.angle), x = s.hx * c - s.hy * i, y = s.hx * i + s.hy * c;
        pen.line(s.x - x, s.y - y, s.x + x, s.y + y, s.ink, s.w, s.light * (1 - s.age / s.life));
      }
    },
    clear() { all = []; },
  };
}
