// A map names what is written somewhere ("dot.day40"), and the round says what
// that is. What isn't such a name is the text itself; a round that has nothing
// to say in a place leaves it empty.
const NAME = /^([a-z]+)\.(\w+)$/;
export function textOf(round, what) {
  const [, story, piece] = (typeof what === "string" && NAME.exec(what)) || [];
  return story ? round[story]?.[piece] : what;
}
export const rowsOf = (round, what) => [textOf(round, what) ?? []].flat();

// What is said after a hit: the tips first, then what he makes of it, in turn.
//   about: [what it was, ...tips]; times: how often it has happened by now
export function afterHit(round, by, [what, ...tips], times) {
  const all = [...tips, ...(round.hits[by] || [])];
  return [what, all[(times - 1) % all.length]];
}
