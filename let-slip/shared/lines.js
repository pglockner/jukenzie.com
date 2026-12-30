// Glowing lines on black, as on a color vector screen. Everything is drawn in
// one go: a frame is one list of lines and black patches (a patch hides what
// lies behind it), then a soft bloom, then the afterglow of the last frame.
//
//   const pen = createPen(canvas)
//   pen.begin({ x, y, scale })            camera: world point in the middle
//   pen.line(x1, y1, x2, y2, color, width, light)
//   pen.path([x, y, x, y, ...], color, width, light, closed)
//   pen.patch([x, y, ...])                black, for shapes seen whole from their first point
//   pen.shade(x1, y1, x2, y2, half, soft, dark)  black along a line, with no edge to be seen
//   pen.at(x, y, { flip, turn, size }, () => ...)   draw in a moved, turned space
//   pen.catchLines(() => ...)             returns the lines instead of drawing them
//   pen.toScreen()                        from here on: CSS pixels, over everything
//   pen.wipe()                            nothing drawn so far is seen, nor its afterglow
//   pen.end(seconds since the last one)
const FLOATS = 11; // a.xy, b.xy, c.xy (a line keeps its width in c.x, a shade also how soft it is in c.y), r, g, b, light, kind

const BOX = `#version 300 es
layout(location=0) in vec4 ab; layout(location=1) in vec2 c; layout(location=2) in vec4 ink; layout(location=3) in float kind;
uniform vec2 size; uniform float reach;
out vec2 p; flat out vec3 span; flat out vec4 color; flat out float patchy;
void main() {
  int i = gl_VertexID;
  vec2 at;
  color = ink; patchy = kind;
  if (kind > 0.5) {
    at = i == 0 ? ab.xy : i == 1 ? ab.zw : c;
    p = vec2(0); span = vec3(0);
  } else {
    vec2 d = ab.zw - ab.xy; float len = length(d);
    vec2 u = len > 0.001 ? d / len : vec2(1, 0), n = vec2(-u.y, u.x);
    float w = c.x + (kind < 0.0 ? c.y : reach);
    float along = (i & 1) == 0 ? -w : len + w, side = (i & 2) == 0 ? -w : w;
    at = ab.xy + u * along + n * side;
    p = vec2(along, side); span = vec3(len, c);
  }
  gl_Position = vec4(at / size * 2.0 - 1.0, 0, 1);
  gl_Position.y = -gl_Position.y;
}`;

const INK = `#version 300 es
precision highp float;
in vec2 p; flat in vec3 span; flat in vec4 color; flat in float patchy;
uniform float reach;
out vec4 o;
void main() {
  if (patchy > 0.5) { o = vec4(color.rgb * color.a, 1); return; }
  float d = length(vec2(p.x - clamp(p.x, 0.0, span.x), p.y));
  if (patchy < 0.0) { o = vec4(0, 0, 0, (1.0 - smoothstep(span.y, span.y + span.z, d)) * color.a); return; }
  float core = smoothstep(span.y + 0.6, span.y - 0.6, d);
  float far = max(d - span.y, 0.0) / reach;
  float halo = max(1.0 - far, 0.0); halo = halo * halo * halo * 0.13;
  // A hot line turns white in the middle.
  vec3 hot = mix(color.rgb, vec3(1), core * 0.22 * color.a);
  o = vec4((hot * core + color.rgb * halo) * color.a, 0);
}`;

const FULL = `#version 300 es
out vec2 uv;
void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2.0 - 1.0, 0, 1); }`;

const COPY = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D pic; out vec4 o;
void main() { o = texture(pic, uv); }`;

const BLUR = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D pic; uniform vec2 by; out vec4 o;
void main() {
  o = texture(pic, uv) * 0.227;
  o += (texture(pic, uv + by * 1.385) + texture(pic, uv - by * 1.385)) * 0.316;
  o += (texture(pic, uv + by * 3.231) + texture(pic, uv - by * 3.231)) * 0.0703;
}`;

const SHOW = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D pic, bloom, past; uniform float keep, glow; uniform vec2 moved; out vec4 o;
void main() {
  // The brighter of now and a moment ago: what stands still gets no brighter.
  // The bit taken off lets the faintest trails end instead of staying forever.
  vec3 c = max(texture(pic, uv).rgb, texture(past, uv + moved).rgb * keep - 0.006) + texture(bloom, uv).rgb * glow;
  o = vec4(c, 1);
}`;

export function createPen(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return null;

  let kit = null;
  let data = new Float32Array(FLOATS * 4096), count = 0;
  let width = 1, height = 1, ratio = 1;
  let view = { x: 0, y: 0, scale: 1 }, was = view, over = 0;
  let m = [1, 0, 0, 1, 0, 0], caught = null, dim = 1, wiped = false, empty = false;
  const pen = { calm: false, get width() { return width; }, get height() { return height; }, get view() { return view; }, get count() { return count; } };

  function program(vert, frag, names) {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return { p, u: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) };
  }

  function target(w, h) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  }

  function build() {
    kit = {
      ink: program(BOX, INK, ["size", "reach"]),
      copy: program(FULL, COPY, ["pic"]),
      blur: program(FULL, BLUR, ["pic", "by"]),
      show: program(FULL, SHOW, ["pic", "bloom", "past", "keep", "glow", "moved"]),
      buffer: gl.createBuffer(), lines: gl.createVertexArray(), none: gl.createVertexArray(), room: 0,
    };
    gl.bindVertexArray(kit.lines);
    gl.bindBuffer(gl.ARRAY_BUFFER, kit.buffer);
    for (const at of [0, 1, 2, 3]) { gl.enableVertexAttribArray(at); gl.vertexAttribDivisor(at, 1); }
    point(0);
  }

  // Which line of the buffer to start from.
  function point(first) {
    for (const [at, n, from] of [[0, 4, 0], [1, 2, 4], [2, 4, 6], [3, 1, 10]]) {
      gl.vertexAttribPointer(at, n, gl.FLOAT, false, FLOATS * 4, (first * FLOATS + from) * 4);
    }
  }

  function targets() {
    if (kit.pic) for (const t of [kit.pic, kit.a, kit.b, kit.now, kit.past, ...kit.steps]) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); }
    const w = canvas.width, h = canvas.height, s = ratio > 1.4 ? 8 : 4;
    // Halved step by step, so that no thin line slips between the samples.
    kit.steps = [];
    for (let k = 2; k <= s; k *= 2) kit.steps.push(target(Math.ceil(w / k), Math.ceil(h / k)));
    kit.pic = target(w, h);
    kit.a = target(Math.ceil(w / s), Math.ceil(h / s));
    kit.b = target(Math.ceil(w / s), Math.ceil(h / s));
    kit.now = target(Math.ceil(w / 2), Math.ceil(h / 2));
    kit.past = target(Math.ceil(w / 2), Math.ceil(h / 2));
  }

  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); kit = null; });
  canvas.addEventListener("webglcontextrestored", () => { build(); targets(); });
  build();

  // Without any size there is nothing to draw, and nothing to divide by: the last
  // one stays until there is one again.
  pen.resize = (w, h, r) => {
    empty = !(w > 0 && h > 0);
    if (empty) return;
    width = w; height = h; ratio = r;
    canvas.width = Math.max(1, Math.round(w * r));
    canvas.height = Math.max(1, Math.round(h * r));
    if (kit) targets();
  };

  pen.begin = (v) => {
    was = view;
    view = v;
    count = 0;
    over = 0;
    wiped = false;
    pen.toWorld();
  };
  pen.wipe = () => { count = over = 0; wiped = true; };
  // The camera's space, and the screen's (0,0 top left, in CSS pixels).
  pen.toWorld = () => { const s = view.scale; m = [s, 0, 0, s, width / 2 - view.x * s, height / 2 - view.y * s]; };
  pen.toScreen = () => { m = [1, 0, 0, 1, 0, 0]; over = count; };

  function add(ax, ay, bx, by, cx, cy, ink, light, kind) {
    if ((count + 1) * FLOATS > data.length) {
      const more = new Float32Array(data.length * 2);
      more.set(data);
      data = more;
    }
    const i = count++ * FLOATS;
    data[i] = ax * ratio; data[i + 1] = ay * ratio; data[i + 2] = bx * ratio; data[i + 3] = by * ratio;
    data[i + 4] = cx * ratio; data[i + 5] = cy * ratio;
    data[i + 6] = ink[0]; data[i + 7] = ink[1]; data[i + 8] = ink[2]; data[i + 9] = light * dim; data[i + 10] = kind;
  }

  pen.line = (x1, y1, x2, y2, ink, w = 1, light = 1) => {
    const ax = m[0] * x1 + m[2] * y1 + m[4], ay = m[1] * x1 + m[3] * y1 + m[5];
    const bx = m[0] * x2 + m[2] * y2 + m[4], by = m[1] * x2 + m[3] * y2 + m[5];
    if (caught) { caught.push({ ax, ay, bx, by, ink, w, light: light * dim }); return; }
    if ((ax < -20 && bx < -20) || (ay < -20 && by < -20) || (ax > width + 20 && bx > width + 20) || (ay > height + 20 && by > height + 20)) return;
    add(ax, ay, bx, by, w * pen.weight * 0.56, 0, ink, light, 0);
  };
  pen.path = (pts, ink, w = 1, light = 1, closed = false) => {
    for (let i = 0; i + 3 < pts.length; i += 2) pen.line(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], ink, w, light);
    if (closed) pen.line(pts[pts.length - 2], pts[pts.length - 1], pts[0], pts[1], ink, w, light);
  };
  pen.patch = (pts, ink = [0, 0, 0], light = 1) => {
    if (caught) return;
    const at = (i) => [m[0] * pts[i] + m[2] * pts[i + 1] + m[4], m[1] * pts[i] + m[3] * pts[i + 1] + m[5]];
    const [ax, ay] = at(0);
    for (let i = 2; i + 3 < pts.length; i += 2) {
      const [bx, by] = at(i), [cx, cy] = at(i + 2);
      add(ax, ay, bx, by, cx, cy, ink, light, 1);
    }
  };
  pen.shade = (x1, y1, x2, y2, half, soft, dark = 1) => {
    if (caught) return;
    const size = pen.zoom();
    add(m[0] * x1 + m[2] * y1 + m[4], m[1] * x1 + m[3] * y1 + m[5], m[0] * x2 + m[2] * y2 + m[4], m[1] * x2 + m[3] * y2 + m[5], half * size, soft * size, [0, 0, 0], dark, -1);
  };
  pen.at = (x, y, { flip = 1, turn = 0, size = 1 }, draw) => {
    const was = m, cos = Math.cos(turn) * size, sin = Math.sin(turn) * size;
    const [a, b, c, d, e, f] = m;
    // flip can be anything from -1 to 1: a drawing turning around like paper.
    m = [(a * cos + c * sin) * flip, (b * cos + d * sin) * flip, c * cos - a * sin, d * cos - b * sin, a * x + c * y + e, b * x + d * y + f];
    draw();
    m = was;
  };
  pen.faint = (light, draw) => { const was = dim; dim *= light; draw(); dim = was; };
  // The lines of a drawing in world units, for taking it apart.
  pen.catchLines = (draw) => {
    const was = m;
    m = [1, 0, 0, 1, 0, 0];
    caught = [];
    draw();
    const got = caught;
    caught = null;
    m = was;
    return got;
  };
  // How many CSS pixels one unit is just now.
  pen.zoom = () => Math.hypot(m[0], m[1]);
  // Line width in CSS pixels, a little heavier on a big screen.
  pen.weight = 1;

  pen.end = (dt = 1 / 60) => {
    if (!kit?.pic || empty) return;
    if (!over) over = count;
    const quad = (prog, to, w, h) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to);
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog.p);
    };
    const tex = (slot, where, t) => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(where, slot); };

    // The lines themselves.
    const reach = 7 * ratio;
    quad(kit.ink, kit.pic.f, kit.pic.w, kit.pic.h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(kit.ink.u.size, width * ratio, height * ratio);
    gl.uniform1f(kit.ink.u.reach, reach);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(kit.lines);
    gl.bindBuffer(gl.ARRAY_BUFFER, kit.buffer);
    if (kit.room < data.length) { gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); kit.room = data.length; }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * FLOATS);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, over);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(kit.none);

    // The screen's phosphor: what was drawn a moment ago fades out. It moves
    // along with the camera, so only what really moves leaves a trail.
    const keep = pen.calm || wiped ? 0 : 0.72 ** (dt * 60);
    const moved = [(view.x - was.x) * view.scale / width, -(view.y - was.y) * view.scale / height];
    const show = (to, w, h, past, glow) => {
      quad(kit.show, to, w, h);
      tex(0, kit.show.u.pic, kit.pic.t);
      tex(1, kit.show.u.bloom, kit.b.t);
      tex(2, kit.show.u.past, kit.past.t);
      gl.uniform1f(kit.show.u.keep, past);
      gl.uniform1f(kit.show.u.glow, glow);
      gl.uniform2f(kit.show.u.moved, moved[0], moved[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    if (keep) show(kit.now.f, kit.now.w, kit.now.h, keep, 0);

    // Text over the picture leaves no trail.
    if (count > over) {
      quad(kit.ink, kit.pic.f, kit.pic.w, kit.pic.h);
      gl.enable(gl.BLEND);
      gl.bindVertexArray(kit.lines);
      point(over);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count - over);
      point(0);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(kit.none);
    }

    // A soft bloom: small copies, blurred both ways, twice.
    let from = kit.pic;
    for (const t of kit.steps) {
      quad(kit.copy, t.f, t.w, t.h);
      tex(0, kit.copy.u.pic, from.t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      from = t;
    }
    for (const wide of [1, 2]) {
      quad(kit.blur, kit.a.f, kit.a.w, kit.a.h);
      tex(0, kit.blur.u.pic, from.t);
      gl.uniform2f(kit.blur.u.by, wide / kit.a.w, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      quad(kit.blur, kit.b.f, kit.b.w, kit.b.h);
      tex(0, kit.blur.u.pic, kit.a.t);
      gl.uniform2f(kit.blur.u.by, 0, wide / kit.b.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      from = kit.b;
    }

    show(null, canvas.width, canvas.height, keep * 0.4, 0.85);
    if (keep) [kit.now, kit.past] = [kit.past, kit.now];
  };
  return pen;
}
