// On a touch screen one thumb does it all where the bed is steered: down it steers,
// lifted it is the cone. The tap that gets something going isn't meant for that.
const STEERS = 12; // how far a thumb goes before a tap has become steering

export function createLift() {
  let tapped = true, went = 0, meant = false;
  const lift = {
    // The next thumb down, or the one that is down, only gets something going. A cone
    // that is on stays on until then.
    begin(on = false) { tapped = true; went = 0; meant = on; },
    // Is it the cone now? waiting: nothing has begun yet, whatever the thumb does
    cone({ finger, drag }, waiting = false) {
      if (waiting) lift.begin();
      else if (!finger) tapped = false;
      else meant = !tapped || (went += Math.abs(drag)) > STEERS;
      return meant && !finger;
    },
  };
  return lift;
}
