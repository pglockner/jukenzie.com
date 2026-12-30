// Where the bed is in the field. What lies ahead comes up from below, so there
// is far more room under it than above. Things on the lawn say how far down
// they are (at); on the screen that is y = BED.y + at - world.way.
export { FIELD } from "../shared/view.js";
export const BED = { y: 124, wide: 20, high: 14 }; // wide, high: half of what can be hit
export const EDGE = 46; // how near to the fence the bed gets
