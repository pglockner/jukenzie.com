// A line font of our own: every letter is a few straight strokes on a grid
// 4 wide and 6 high. "064600" is a line from (0,6) to (4,6) to (0,0).
const G = {
  A: "0602204246 0444", B: "00063645443303 0030414233", C: "4130100105163645", D: "00062644422000",
  E: "40000646 0333", F: "400006 0333", G: "41301001051636454323", H: "0006 4046 0343", I: "1030 2026 1636",
  J: "4045361605", K: "0006 400346", L: "000646", M: "0600234046", N: "06004640", O: "100105163645413010",
  P: "06003041423303", Q: "100105163645413010 2446", R: "06003041423303 2346", S: "413010010213334445361605",
  T: "0040 2026", U: "000516364540", V: "002640", W: "0016233640", X: "0046 4006", Y: "002340 2326", Z: "00400646",
  0: "100105163645413010 2224", 1: "112026 1636", 2: "01103041420646", 3: "01103041423323 334445361605",
  4: "300444 3036", 5: "400002324345361605", 6: "30100105163645443303", 7: "004016",
  8: "103041423313020110 133344453616050413", 9: "16364541301001021343",
  ".": "2626", ",": "2517", "!": "2024 2626", "?": "01103041422324 2626", "-": "1333", "'": "2021", ":": "2222 2525",
  "/": "4006", "(": "30121436", ")": "10323416", "+": "2125 0343", "%": "4006 1111 3535", "~": "0413243342",
};

const SHAPES = {};
for (const [ch, text] of Object.entries(G)) {
  SHAPES[ch] = text.split(" ").map((s) => Array.from(s, Number));
}

// What Jukenzie notices is written at a slant, and only that. In the texts it
// starts with a _, which is not drawn.
export const HIS = "_";
const LEAN = 0.3; // how far to the right a letter goes for its height
const plain = (text) => (text[0] === HIS ? text.slice(1) : text);

export const LETTER = 5.6; // advance, in grid units
export const textWidth = (text, size) => (plain(text).length * LETTER - 1.6 + (text[0] === HIS ? 6 * LEAN : 0)) * size / 6;

// x, y: middle of the line of text (align 0), its left (-1) or right end (1).
export function write(pen, text, x, y, size, ink, { align = 0, width = 1, light = 1 } = {}) {
  const k = size / 6, lean = text[0] === HIS ? LEAN : 0;
  width *= Math.min(1, 0.35 + size * pen.zoom() / 26); // small letters need thin lines
  let left = x - (align < 0 ? 0 : textWidth(text, size) / (align ? 1 : 2));
  const top = y - size / 2, at = (s, i) => [left + (s[i] + (6 - s[i + 1]) * lean) * k, top + s[i + 1] * k];
  for (const ch of plain(text)) {
    for (const s of SHAPES[ch] || []) {
      if (s.length === 2) pen.line(...at(s, 0), ...at(s, 0), ink, width, light);
      for (let i = 0; i + 3 < s.length; i += 2) pen.line(...at(s, i), ...at(s, i + 2), ink, width, light);
    }
    left += LETTER * k;
  }
}
