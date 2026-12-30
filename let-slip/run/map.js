// Reads a base (see bases/first.js) into something the rules can ask about.
//   # wall   = ledge, solid only from above   ~ bath
//   < >  dog flap: opens only that way        . open space, a blank is indoors
//   any other character is a thing, described in the base's `things`
export const TILE = 40;

export function readMap(base) {
  const rows = base.map;
  const w = rows[0].length, h = rows.length;
  rows.forEach((r, i) => {
    if (r.length !== w) throw new Error(`${base.name}: row ${i} is ${r.length} wide, not ${w}`);
  });
  const at = (c, r) => (c < 0 || c >= w ? "#" : r < 0 ? "." : r >= h ? "#" : rows[r][c]);
  const map = {
    w, h, at,
    solid: (c, r) => at(c, r) === "#",
    ledge: (c, r) => at(c, r) === "=",
    flap: (c, r) => { const t = at(c, r); return t === "<" ? -1 : t === ">" ? 1 : 0; },
    bath: (c, r) => at(c, r) === "~",
    things: [],
  };
  rows.forEach((line, r) => {
    for (let c = 0; c < w; c++) {
      if ("#=~<>. ".includes(line[c])) continue;
      const about = base.things[line[c]];
      if (!about) throw new Error(`${base.name}: nothing says what "${line[c]}" is (${c}, ${r})`);
      map.things.push({ ...about, id: line[c], x: (c + 0.5) * TILE, y: (r + 1) * TILE, col: c, row: r });
    }
  });
  return map;
}
