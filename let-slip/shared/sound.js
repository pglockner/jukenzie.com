// A small box of sounds, all made here with Web Audio. Silent until start(),
// which has to be called from a key, click or tap. While the sound isn't running
// nothing is made: what is asked for is left out, or it would all come at once.
const SOON = 0.25; // seconds a sound may be late, for the start and a resume take a moment

const quiet = (promise) => promise?.catch?.(() => {}); // a browser may say no

export function createSound() {
  let ctx = null, out = null, hiss = null, rendered = false;
  const loops = {}, late = [];
  const running = () => rendered || ctx?.state === "running";
  // Now, or in a moment, or not at all.
  function make(sounds) {
    if (running()) return sounds();
    const now = performance.now() / 1000;
    while (late.length && now - late[0].asked > SOON) late.shift();
    late.push({ asked: now, sounds });
  }
  const forget = () => { late.length = 0; };
  const catchUp = () => { if (running()) for (const l of late.splice(0)) if (performance.now() / 1000 - l.asked <= SOON) l.sounds(); };
  const sound = {
    muted: false,
    get on() { return !!ctx && !sound.muted && running(); },
    get now() { return ctx ? ctx.currentTime : 0; },
    // A context can be handed in, to render the sounds without a speaker.
    start(given) {
      if (ctx) return sound.resume();
      const Kind = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!given && !Kind) return;
      // Without a speaker, or where it isn't allowed: a silent game.
      try { ctx = given || new Kind(); } catch { return; }
      rendered = !!given;
      ctx.onstatechange = catchUp;
      out = ctx.createGain();
      out.gain.value = sound.muted ? 0 : 0.5;
      // Many sounds at once bend instead of clipping. (A compressor would do
      // that too, but it swallows short quiet sounds.)
      const soft = ctx.createWaveShaper();
      soft.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.6) / 1.6 * 1.5);
      out.connect(soft).connect(ctx.destination);
      const n = ctx.sampleRate;
      hiss = ctx.createBuffer(1, n, n);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      if (!rendered) sound.resume();
    },
    pause() { forget(); quiet(ctx?.suspend?.()); },
    resume() { quiet(ctx?.resume?.()); },
    mute(to = !sound.muted) {
      sound.muted = to;
      if (out) out.gain.setTargetAtTime(to ? 0 : 0.5, ctx.currentTime, 0.02);
    },
    // f to `to` hertz over t seconds. at: seconds from now.
    tone({ f, to = f, t = 0.1, type = "sine", gain = 0.2, at = 0, pan = 0, attack = 0.004, low = 0 }) {
      if (!ctx || gain < 0.002) return;
      make(() => {
        const from = ctx.currentTime + at, o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f, from);
        if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), from + t);
        shape(o, { from, t, gain, pan, attack, low });
      });
    },
    noise({ t = 0.1, f = 1000, q = 1, gain = 0.2, at = 0, pan = 0, type = "bandpass", attack = 0.003 }) {
      if (!ctx || gain < 0.002) return;
      make(() => {
        const from = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
        s.buffer = hiss;
        s.loop = true;
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        s.connect(b);
        shape(s, { from, t, gain, pan, attack, tail: b });
      });
    },
    // A sound that goes on; level() follows how near it is. Both are called with
    // every picture, so it comes in as soon as the sound runs.
    loop(name, { f, type = "sawtooth", low = 400 }) {
      if (!ctx || !running() || loops[name]) return;
      const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      b.type = "lowpass";
      b.frequency.value = low;
      g.gain.value = 0;
      o.connect(b).connect(g).connect(out);
      o.start();
      loops[name] = { o, g };
    },
    // For when a stage is over: whatever goes on, stops.
    hush() { forget(); for (const l of Object.values(loops)) l.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); },
    level(name, gain, f) {
      const l = loops[name];
      if (!l || !running()) return;
      l.g.gain.setTargetAtTime(gain, ctx.currentTime, 0.08);
      if (f) l.o.frequency.setTargetAtTime(f, ctx.currentTime, 0.08);
    },
  };
  function shape(source, { from, t, gain, pan, attack, low, tail = source }) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, from);
    g.gain.linearRampToValueAtTime(gain, from + attack);
    g.gain.exponentialRampToValueAtTime(gain * 0.45, from + attack + (t - attack) * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, from + Math.max(t, attack + 0.01));
    let end = tail;
    if (low) {
      const b = ctx.createBiquadFilter();
      b.type = "lowpass";
      b.frequency.value = low;
      end = end.connect(b);
    }
    end = end.connect(g);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
      end = end.connect(p);
    }
    end.connect(out);
    source.start(from);
    source.stop(from + t + 0.05);
  }
  return sound;
}
