// A stage's numbers: a table of name: [value, lowest, highest, step, what it
// does], and whole feels that change some of them.
export const fresh = (table, over = {}) => ({ ...Object.fromEntries(Object.entries(table).map(([n, row]) => [n, row[0]])), ...over });
// The same table with other values to begin with: how a later round is played.
export const tuned = (table, over = {}) => Object.fromEntries(Object.entries(table).map(([n, row]) => [n, n in over ? [over[n], ...row.slice(1)] : row]));
