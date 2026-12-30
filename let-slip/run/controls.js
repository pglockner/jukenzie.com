export const CONTROLS = [
  { does: "steer", what: "RUN", keys: "ARROWS", touch: "LEFT THUMB", pad: "LEFT STICK" },
  { does: "jump", what: "JUMP. HOLD IT TO FLOAT.", keys: "SPACE", touch: "RIGHT THUMB", pad: "A" },
  { does: "down", what: "DROP THROUGH A SHELF", keys: "DOWN ARROW", touch: "LEFT THUMB DOWN", pad: "STICK DOWN", aside: true },
];
// Only where there is a chair.
export const ON_CHAIR = { does: "roll", what: "RUN INTO THE CHAIR, THEN ROLL IT", keys: "LEFT OR RIGHT", touch: "LEFT THUMB", pad: "LEFT STICK", aside: true };
export const OFF_CHAIR = { does: "off", what: "GET OFF THE CHAIR", keys: "SPACE", touch: "RIGHT THUMB", pad: "A", aside: true };
