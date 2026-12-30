// How many bases in a row have been blown up without a KABOOM, and the most there
// ever were. That and whether he has been on the walk is all that is kept; where
// nothing can be kept, both last until the page is closed.
const ROW = "let-slip.row", WALKED = "let-slip.walked";

// What is kept can be anything: from an older version, or changed by hand. A value
// that makes no sense is none.
export function kept(store, name, makesSense) {
  try { const value = Number(store().getItem(name)); return Number.isFinite(value) && makesSense(value) ? value : null; } catch { return null; }
}

export function createScore(store) {
  const keep = (name, value) => { try { store().setItem(name, String(value)); } catch { /* a private window keeps nothing */ } };
  let row = 0, best = kept(store, ROW, (n) => Number.isInteger(n) && n > 0 && n < 1e5) ?? 0, walked = kept(store, WALKED, (n) => n > 0) !== null;
  return {
    get row() { return row; }, get best() { return best; }, get walked() { return walked; },
    // Says whether there never were as many.
    won() { row++; if (row <= best) return false; best = row; keep(ROW, best); return true; },
    lost() { const was = row; row = 0; return was; },
    walk() { walked = true; keep(WALKED, 1); },
  };
}
