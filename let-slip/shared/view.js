// The field of the wave and the lawn, and where it is in the picture. No drawing
// here, so that a test can check the promise: all of the field is always to be
// seen, and nothing outside of it can hurt, so nothing hurts unseen.
export const FIELD = { w: 440, h: 560 };

export function viewOf(width, height) {
  // On a phone held upright a thumb needs the bottom of the screen, and the
  // words fit above the field.
  const tall = height > width * 1.2;
  // Without room for the hints at the side, they go below the field.
  const low = tall || (width - FIELD.w * height / FIELD.h) / 2 < 130, below = low ? height * 0.14 : 0;
  const scale = Math.min(width / FIELD.w, (height - below) / FIELD.h);
  return { tall, low, scale, x: FIELD.w / 2, y: FIELD.h - (height / 2 - below) / scale };
}
