// A repeatable scatter: the same stars and the same sparks every time.
export const scatter = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
