// What part of the base is in the picture. No drawing here, so that a test can
// check the one promise it makes: a laser never hits with its eye off screen.
import { TILE } from "./map.js";

const mix = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const EDGE = 16; // how far inside the picture an eye is kept

export const scaleFor = (width, height) => Math.min(height / (height < 500 ? 380 : 440), width / 400);

// On a phone held upright the thumbs need the bottom of the screen.
export const thumbRoom = (width, height) => (height > width * 1.2 ? height * 0.1 : 0);

// Is all of it in the picture? Asked before a pot throws. Where the picture is so
// wide that whatever can reach him is always in it, it needn't be: only on a phone
// held upright does this ever keep a pot waiting.
const WIDE = 335; // half of it: as far as coffee flies (225), the pot, and how far the picture runs ahead (95)
export function inPicture({ x, y, scale }, width, height, { x: tx, y: ty, half, tall }) {
  const hw = width / scale / 2, hh = height / scale / 2;
  return hw >= WIDE || Math.abs(tx - x) + half <= hw && ty <= y + hh && ty - tall >= y - hh;
}

export function createCamera(x, y) {
  const cam = { x, y: y - 90, ahead: 0, ground: y, shake: 0, scale: 1 };

  // Where the picture wants to be while the dog is up and about.
  cam.follow = ({ dog, things }, width, height, dt, calm) => {
    cam.ahead = mix(cam.ahead, (calm ? 40 : 95) * (dog.vx / 285), ease(2.2, dt));
    // Small hops don't move the picture up and down; climbs and falls do.
    if (dog.grounded || dog.y > cam.ground) cam.ground = dog.y;
    else if (dog.y < cam.ground - 125) cam.ground = dog.y + 125;
    const to = {
      x: dog.x + cam.ahead,
      y: cam.ground - 98 + Math.max(0, dog.vy) * 0.22 * (dog.y >= cam.ground ? 1 : 0) + thumbRoom(width, height) / cam.scale,
    };
    keepEyes(to, dog, things, width / cam.scale / 2 - EDGE, height / cam.scale / 2 - EDGE);
    return to;
  };

  cam.move = (to, width, height, dt, rate, mapW) => {
    cam.x = mix(cam.x, to.x, ease(rate, dt));
    cam.y = mix(cam.y, to.y, ease(rate * 0.8, dt));
    const hw = width / cam.scale / 2;
    cam.x = mapW > hw * 2 ? Math.max(hw - TILE, Math.min(mapW - hw + TILE, cam.x)) : mapW / 2;
    cam.shake = Math.max(0, cam.shake - dt * 12);
  };
  return cam;
}

// A laser that aims or fires where the dog is about to be: its eye stays in the
// picture. That only works while a beam is shorter than the smallest picture.
function keepEyes(to, dog, things, hw, hh) {
  const near = (t) => Math.hypot(t.x - dog.x, t.y - dog.y);
  const eyes = things.filter((t) => t.end && t.phase !== "rest"
    && dog.x > Math.min(t.x, t.end.x) - 160 && dog.x < Math.max(t.x, t.end.x) + 160
    && dog.y > Math.min(t.y, t.end.y) - 160 && dog.y - 50 < Math.max(t.y, t.end.y) + 160);
  // The nearest one last, so that it has the last word.
  for (const t of eyes.sort((a, b) => near(b) - near(a))) {
    to.x = Math.min(t.x + hw, Math.max(t.x - hw, to.x));
    to.y = Math.min(t.y + hh, Math.max(t.y - hh, to.y));
  }
}
