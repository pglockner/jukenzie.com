// Where a straight line along the grid meets the first wall.
import { TILE } from "./map.js";

export function rayTo(map, x, y, dx, dy) {
  let c = Math.floor(x / TILE), r = Math.floor(y / TILE);
  while (!map.solid(c + dx, r + dy) && c + dx >= 0 && c + dx < map.w && r + dy >= 0 && r + dy < map.h) {
    c += dx;
    r += dy;
  }
  return {
    x: dx > 0 ? (c + 1) * TILE : dx < 0 ? c * TILE : x,
    y: dy > 0 ? (r + 1) * TILE : dy < 0 ? r * TILE : y,
  };
}
