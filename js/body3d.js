// MoveWell 3D body: draws the muscle model with plain WebGL, no library.
// Two places use it: the muscles card on an exercise, and the body map (see the App part at the end).
// Anatomy: BodyParts3D, (c) The Database Center for Life Science, CC Attribution 4.0 International.
// Simplified and recolored for MoveWell. The lats, front belly and QL muscles were shaped by hand.
(function () {
  // Muscles that sit under others glow through when seen from their own side. This is the angle, in
  // radians from the front toward the side the muscle is on: 0 front, 1.57 side, 3.14 back.
  const DEEP = { chest_deep: 0, scalenes: 1.1, lev_scap: 2.6, subocc: 3.14, neck_back: 3.14, neck_front: 0.3, supraspin: 3.14, infraspin: 3.14, subscap: 0, teres: 3.14,
    rhomboids: 3.14, ql: 2.9, erectors: 3.14, hip_flex: 0, piriformis: 3.14, hip_rot: 3.14, glute_min: 2.2, glute_med: 2.2, soleus: 3.14, tib_post: 3.14, popliteus: 3.14, brachialis: 0 };
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec2 o; layout(location=2) in vec2 f; layout(location=3) in vec2 a; layout(location=4) in float z;
  uniform vec4 zones[64]; uniform mat4 mvp; uniform mat4 mv; uniform float sc;
  out vec3 vn; out vec3 vp; out vec2 vf; out vec2 va; out vec4 vz; flat out float zid;
  void main() {
    vec3 n = vec3(o, 1.0 - abs(o.x) - abs(o.y));
    if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
    vec4 w = vec4(p * sc, 1.0);
    vn = mat3(mv) * normalize(n); vp = (mv * w).xyz; vf = f / 20000.0; va = a; zid = z; vz = zones[int(z)];
    gl_Position = mvp * w;
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vn; in vec3 vp; in vec2 vf; in vec2 va; in vec4 vz;
  uniform vec3 base; uniform vec3 tendon; uniform float fibre; uniform float alpha; uniform float lift; uniform float glow;
  out vec4 c;
  float h(vec2 q) { q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
  float ns(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    vec3 n = normalize(vn); vec3 v = normalize(-vp);
    if (dot(n, v) < 0.0) n = -n;
    // muscle fibres: fine lines that run along each muscle, plus broader bundles
    float fine = ns(vf * 900.0), bun = ns(vf * 260.0 + 7.0);
    float s = (fine * 0.55 + bun * 0.45 - 0.5) * fibre;
    // fade the lines out once they get smaller than a pixel
    float w = length(fwidth(vf)) * 900.0; s *= clamp(1.6 - w, 0.25, 1.0);
    vec3 g = dFdx(vp), k = dFdy(vp);
    vec3 r1 = cross(k, n), r2 = cross(n, g); float d = dot(g, r1);
    vec3 bump = (r1 * dFdx(s) + r2 * dFdy(s)) * sign(d) / max(abs(d), 1e-9);
    n = normalize(n - clamp(bump * 0.0011, -0.45, 0.45));
    float ao = mix(pow(va.x, 0.85), 1.0, lift);
    // vz paints whole body areas on the body map (rgb is already multiplied by its strength)
    vec3 col = mix(base * (1.0 + s * 0.42), tendon, va.y * 0.8);
    col = col * (1.0 - vz.a) + vz.rgb * (1.0 + s * 0.3);
    vec3 L = normalize(vec3(-0.45, 0.62, 0.75)), F = normalize(vec3(0.8, 0.1, 0.45));
    float dl = dot(n, L); float key = max(0.0, dl * 0.8 + 0.2);
    vec3 lit = col * (key * vec3(1.0, 0.965, 0.92) * 0.86 * mix(0.55, 1.0, ao)
      + max(0.0, dot(n, F)) * vec3(0.80, 0.88, 1.0) * 0.2 * ao
      + mix(vec3(0.40, 0.35, 0.33), vec3(0.62, 0.64, 0.68), n.y * 0.5 + 0.5) * 0.62 * ao);
    vec3 H = normalize(L + v);
    lit += vec3(1.0, 0.96, 0.92) * pow(max(dot(n, H), 0.0), 34.0) * 0.16 * ao * (0.6 + 0.6 * fine);
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    lit += mix(vec3(0.16, 0.17, 0.2) * ao, base * 0.30, glow) * rim;
    lit += base * glow * 0.05;
    c = vec4(lit * alpha, alpha);
  }`;
  const PICK = `#version 300 es
  precision highp float; uniform vec3 id; flat in float zid; out vec4 c; void main() { c = vec4(id.x, zid / 255.0, 0.0, 1.0); }`;

  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const COLORS = { rest: "#C4A99B", skin: "#D3C4B6", bone: "#E9E1D0", tendon: "#EDE3D3", work: "#B8321F", soft: "#D58F7C", near: "#CE9C86" };

  function create(canvas, buf, opts) {
    opts = opts || {};
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) return null;
    const dv = new DataView(buf), hl = dv.getUint32(4, true);
    const H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
    const vb = new Uint8Array(buf, 8 + hl, H.vb), ib = new Uint8Array(buf, 8 + hl + H.vb, H.ib);
    H.g.forEach((g, i) => { g.id = i + 1; g.skin = g.k.startsWith("skin"); g.muscle = !g.skin && g.k !== "bone" && g.k !== "intercost" && g.k !== "itb"; });
    const S = { work: new Set(), focus: null, near: new Set(), yaw: 0, tilt: 0.04, zoom: 1, cx: 0, cy: 0.86, goal: null, colors: Object.assign({}, COLORS, opts.colors) };
    // which body map area each point belongs to (0 is none). The app supplies the rule.
    const zoneOf = new Uint8Array(vb.length / 16), pos = new Int16Array(buf.slice(8 + hl, 8 + hl + H.vb));
    if (opts.zone) H.g.forEach(g => { for (let i = g.v; i < g.v + g.nv; i++) zoneOf[i] = opts.zone(g, pos[i * 8] * H.scale, pos[i * 8 + 1] * H.scale, pos[i * 8 + 2] * H.scale); });
    const zoneCol = new Float32Array(64 * 4);
    let P, Q, vao, raf = 0, lost = false;

    function program(fs) {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
        const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      });
      gl.linkProgram(p);
      const u = {}; ["mvp", "mv", "sc", "base", "tendon", "fibre", "alpha", "lift", "glow", "id", "zones[0]"].forEach(n => u[n] = gl.getUniformLocation(p, n));
      return { p, u };
    }
    function init() {
      P = program(FS); Q = program(PICK);
      vao = H.g.map(g => {
        const a = gl.createVertexArray(); gl.bindVertexArray(a);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, vb.subarray(g.v * 16, (g.v + g.nv) * 16), gl.STATIC_DRAW);
        [[0, 3, gl.SHORT, false, 0], [1, 2, gl.BYTE, true, 6], [2, 2, gl.SHORT, false, 8], [3, 2, gl.UNSIGNED_BYTE, true, 12]].forEach(([l, n, t, nm, o]) => {
          gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, 16, o);
        });
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, zoneOf.subarray(g.v, g.v + g.nv), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.UNSIGNED_BYTE, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ib.subarray(g.i * 2, (g.i + g.ni) * 2), gl.STATIC_DRAW);
        return a;
      });
      gl.bindVertexArray(null);
    }
    init();

    function matrices() {
      const asp = canvas.width / canvas.height, fov = 0.36, half = 0.93 / S.zoom;
      const fit = Math.max(half, 0.40 / S.zoom / asp), dist = fit / Math.tan(fov / 2) + 0.15;
      const f = 1 / Math.tan(fov / 2), n = 0.3, r = 12;
      const pr = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]);
      const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), ct = Math.cos(S.tilt), st = Math.sin(S.tilt);
      const rot = [cy, st * sy, -ct * sy, 0, 0, ct, st, 0, sy, -st * cy, ct * cy, 0, 0, 0, 0, 1];
      const X = -S.cx, Y = -S.cy;
      const mv = new Float32Array(rot);
      mv[12] = rot[0] * X + rot[4] * Y; mv[13] = rot[1] * X + rot[5] * Y; mv[14] = rot[2] * X + rot[6] * Y - dist;
      return { mv, mvp: mul(pr, mv) };
    }
    // a muscle can be named on its own ("ql", both sides) or with a side ("ql|l")
    const named = (set, g) => set.has(g.k) || set.has(g.k + "|" + g.s), on = g => named(S.work, g);
    function draw() {
      raf = 0;
      if (lost || !canvas.width) return;
      const M = matrices(), C = S.colors;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.useProgram(P.p); const u = P.u;
      gl.uniformMatrix4fv(u.mvp, false, M.mvp); gl.uniformMatrix4fv(u.mv, false, M.mv); gl.uniform1f(u.sc, H.scale); gl.uniform4fv(u["zones[0]"], zoneCol);
      const paint = (g, i, alpha, lift) => {
        const w = on(g), soft = w && S.focus && !S.focus.has(g.k);
        gl.uniform3fv(u.base, hex(g.skin ? C.skin : g.k === "bone" ? C.bone : w ? (soft ? C.soft : C.work) : named(S.near, g) ? C.near : C.rest));
        gl.uniform3fv(u.tendon, hex(C.tendon));
        gl.uniform1f(u.fibre, g.muscle || g.k === "itb" ? 1 : g.k === "intercost" ? 0.6 : 0);
        gl.uniform1f(u.glow, w && !soft ? 1 : 0); gl.uniform1f(u.alpha, alpha); gl.uniform1f(u.lift, lift);
        gl.bindVertexArray(vao[i]); gl.drawElements(gl.TRIANGLES, g.ni, gl.UNSIGNED_SHORT, 0);
      };
      H.g.forEach((g, i) => paint(g, i, 1, on(g) ? 0.25 : 0));
      // muscles hidden under others show through, but only from the side they lie on
      const deep = H.g.map((g, i) => [g, i]).filter(([g]) => on(g) && g.k in DEEP);
      deep.forEach(([g, i]) => {
        const face = Math.cos(S.yaw - (g.s === "l" ? -1 : 1) * DEEP[g.k]);
        const a = Math.max(0, Math.min(1, (face + 0.15) / 0.5)) * 0.72;
        if (a <= 0.01) return;
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.colorMask(false, false, false, false); paint(g, i, 1, 1);
        gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        paint(g, i, a, 0.75); gl.disable(gl.BLEND);
      });
      gl.bindVertexArray(null);
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function tick() {
      const g = S.goal; raf = 0;
      if (g) {
        const t = Math.min(1, (performance.now() - g.t0) / g.ms), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        ["yaw", "zoom", "cx", "cy"].forEach(k => S[k] = g.from[k] + (g.to[k] - g.from[k]) * e);
        if (t >= 1) { S.goal = null; } 
      }
      draw();
      if (S.goal) ask();
    }
    function go(to, instant) {
      to = Object.assign({ yaw: S.yaw, zoom: S.zoom, cx: S.cx, cy: S.cy }, to);
      const two = Math.PI * 2; to.yaw = S.yaw + ((((to.yaw - S.yaw) % two) + two * 1.5) % two) - Math.PI;
      if (instant || calm()) { Object.assign(S, to); S.goal = null; } else S.goal = { from: { yaw: S.yaw, zoom: S.zoom, cx: S.cx, cy: S.cy }, to, t0: performance.now(), ms: 750 };
      ask();
    }
    function resize() {
      const d = Math.min(window.devicePixelRatio || 1, 2.5);
      const w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
      if (w && h && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; draw(); }
    }
    const ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas); resize();

    // what is under a finger: the muscle and the body map area. A near miss counts, so thin
    // parts like wrists get a finger-sized target.
    function pick(x, y) {
      const r = canvas.getBoundingClientRect(), W = canvas.width, Hh = canvas.height, k = W / r.width;
      const fb = gl.createFramebuffer(), t = gl.createRenderbuffer(), z = gl.createRenderbuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.bindRenderbuffer(gl.RENDERBUFFER, t); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, W, Hh);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, t);
      gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, Hh);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
      const px = Math.round((x - r.left) * k), py = Math.round(Hh - (y - r.top) * k), R = Math.round(20 * k), n = 2 * R + 1;
      gl.viewport(0, 0, W, Hh); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(px - R, py - R, n, n);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      gl.useProgram(Q.p); const M = matrices();
      gl.uniformMatrix4fv(Q.u.mvp, false, M.mvp); gl.uniformMatrix4fv(Q.u.mv, false, M.mv); gl.uniform1f(Q.u.sc, H.scale);
      H.g.forEach((g, i) => { gl.uniform3f(Q.u.id, g.id / 255, 0, 0); gl.bindVertexArray(vao[i]); gl.drawElements(gl.TRIANGLES, g.ni, gl.UNSIGNED_SHORT, 0); });
      const o = new Uint8Array(n * n * 4); gl.readPixels(px - R, py - R, n, n, gl.RGBA, gl.UNSIGNED_BYTE, o);
      gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(t); gl.deleteRenderbuffer(z); gl.bindVertexArray(null);
      let best = null, bd = R * R + 1;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const q = (j * n + i) * 4, d = (i - R) * (i - R) + (j - R) * (j - R);
        if (o[q] && d < bd) { bd = d; best = q; }
      }
      return best === null ? null : { group: H.g.find(g => g.id === o[best]), zone: o[best + 1] };
    }

    // drag sideways to turn. Up and down still scrolls the page.
    let down = null;
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, yaw: S.yaw, moved: false, id: e.pointerId }; });
    canvas.addEventListener("pointermove", e => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x;
      if (!down.moved && Math.abs(dx) > 6) { down.moved = true; S.goal = null; down.yaw = S.yaw; down.x = e.clientX; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} return; }
      if (down.moved) { S.yaw = down.yaw + dx * 0.011; ask(); if (opts.onTurn) opts.onTurn(S.yaw); }
    });
    canvas.addEventListener("pointerup", e => {
      const d = down; down = null;
      if (d && !d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8 && opts.onPick) opts.onPick(pick(e.clientX, e.clientY));
    });
    canvas.addEventListener("pointercancel", () => { down = null; });
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; });
    canvas.addEventListener("webglcontextrestored", () => { lost = false; init(); draw(); });

    return {
      canvas, groups: H.g, state: S, draw, go, resize, pick,
      // colors for body map areas: { areaNumber: ["#hex", strength 0 to 1] }
      paintZones(map) { zoneCol.fill(0); Object.entries(map).forEach(([i, [h, a]]) => zoneCol.set([...hex(h).map(c => c * a), a], i * 4)); ask(); },
      show(keys, near) { S.work = new Set(keys); S.near = new Set(near || []); S.focus = null; ask(); },
      focus(keys) { S.focus = keys ? new Set(keys) : null; ask(); },
      // the box around some muscles, used to move the view to them
      box(keys, side) {
        const L = H.g.filter(g => keys.includes(g.k) && (!side || g.s === side)); if (!L.length) return null;
        return { lo: [0, 1, 2].map(i => Math.min(...L.map(g => g.lo[i]))), hi: [0, 1, 2].map(i => Math.max(...L.map(g => g.hi[i]))) };
      },
      // the box around some body map areas
      zoneBox(ids) {
        const lo = [9, 9, 9], hi = [-9, -9, -9];
        zoneOf.forEach((z, i) => { if (ids.includes(z)) for (let a = 0; a < 3; a++) { const v = pos[i * 8 + a] * H.scale; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; } });
        return hi[0] < lo[0] ? null : { lo, hi };
      }
    };
  }
  // ==================== in the app ====================
  const MODEL = "models/body-2.bin.gz"; // give the file a new number if the model ever changes
  const M = window.BODY_MUSCLES, GROUPS = window.BODY_GROUPS;
  // "rotator cuff" is several pieces in the model
  const pieces = keys => keys.flatMap(k => GROUPS[k] || [k]);
  // the direction that shows each muscle best, in radians: 0 front, about 3.14 back
  const FACE = { chest: 0, chest_deep: 0, delt_front: 0, biceps: 0, brachialis: 0, forearm_flex: 0, abs: 0, obliques: 0.5, quads: 0, hip_flex: 0,
    adductors: 0, thigh_inner: 0, gracilis: 0, sartorius: 0, itb: 1.57, shin: 0, neck_sides: 0, neck_front: 0, scm: 0.6, scalenes: 1.1, lev_scap: 2.6, subscap: 0.3, serratus: 0.9,
    skin_hand: 0, skin_foot: 0.5, delt_side: 0.6, hip_side: 2.2, glute_med: 2.2, glute_min: 2.2, tfl: 0.8, fibularis: 1.57 };
  function bestYaw(keys) {
    let x = 0, y = 0;
    keys.forEach(k => { const f = k in FACE ? FACE[k] : Math.PI; x += Math.sin(f); y += Math.cos(f); });
    const lean = Math.max(-0.6, Math.min(0.6, x / keys.length));
    if (Math.abs(y) < 0.3 && Math.abs(x) < 0.3) return 0.5;
    return y < 0 ? Math.PI - lean : lean + (keys.length === 1 ? 0 : 0.3);
  }
  const nearYaw = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.6;

  // The model is fetched once, the first time it is needed. If that fails (no signal, or a
  // phone too old for it) the flat body map and the written muscle names are used instead.
  let model = null, failed = false;
  function load() {
    if (failed || !window.WebGL2RenderingContext || !window.DecompressionStream) return Promise.reject(new Error("3D not supported"));
    if (!model) model = fetch(MODEL).then(r => { if (!r.ok) throw new Error("model " + r.status); return r.arrayBuffer(); }).then(b => {
      const u = new Uint8Array(b);
      return u[0] === 0x1f && u[1] === 0x8b ? new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : b;
    }).catch(e => { model = null; throw e; });
    return model;
  }
  // One body per place, kept for as long as the app is open and moved into the page when needed.
  const bodies = {};
  function body(name, opts) {
    return load().then(buf => {
      if (!bodies[name]) {
        const c = document.createElement("canvas"); c.className = "b3-canvas"; c.setAttribute("role", "img");
        try { bodies[name] = create(c, buf, opts); } catch (e) { failed = true; throw e; }
        if (!bodies[name]) { failed = true; throw new Error("3D not supported"); }
      }
      return bodies[name];
    });
  }
  function place(b, slot) { slot.replaceChildren(b.canvas); b.resize(); }

  // ---------- muscles card on an exercise ----------
  App.musclesCardHtml = function (ex) {
    if (failed || !window.musclesFor(ex.muscles).length) return "";
    return `<section class="b3-card" id="b3-card" aria-label="Muscles worked">
      <h3>Muscles worked</h3>
      <div class="b3-stage" id="b3-slot"><p class="b3-wait">Loading the body...</p></div>
      <div class="seg seg3" id="b3-views"><button data-y="0">Front</button><button data-y="1.5708">Side</button><button data-y="3.1416">Back</button></div>
      <p class="b3-hint" id="b3-hint"></p>
      <div class="b3-chips" id="b3-chips"></div>
      <div class="b3-info" id="b3-info" aria-live="polite" hidden></div>
    </section>`;
  };
  App.bindMusclesCard = function (root, ex) {
    const card = root.querySelector("#b3-card"); if (!card) return;
    const $ = s => card.querySelector(s), keys = window.musclesFor(ex.muscles), all = keys.length > 20, groupOf = k => keys.find(x => (GROUPS[x] || []).includes(k)) || k;
    let b = null, focus = null;
    $("#b3-hint").textContent = all ? "This one works your whole body." : "Shown in red. Tap a name to see it up close.";
    const marks = y => card.querySelectorAll("#b3-views button").forEach(x => { const on = nearYaw(+x.dataset.y, y); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
    const aim = (ks, now) => {
      const to = { zoom: 1, cy: 0.86, yaw: bestYaw(ks) }, box = b.box(pieces(ks)), c = b.canvas;
      const h = (box.hi[1] - box.lo[1]) / 2 + 0.13, w = Math.max(box.hi[0], -box.lo[0]) + 0.06;
      const z = Math.min(2.6, 0.93 / h, 0.93 * (c.clientWidth / c.clientHeight || 1) / w);
      if (z > 1.12) { to.zoom = z; to.cy = (box.hi[1] + box.lo[1]) / 2; }
      b.go(to, now); marks(to.yaw);
    };
    const tell = k => {
      const m = M[k], el = $("#b3-info"); el.hidden = !m; if (!m) return;
      el.innerHTML = `<strong>${App.esc(m[0])}</strong> <span class="anat">(${App.esc(m[1])})</span><p>${App.esc(m[2])}</p>`;
    };
    const chips = () => {
      $("#b3-chips").innerHTML = all ? "" : keys.map(k => `<button data-k="${k}" class="${k === focus ? "on" : ""}" aria-pressed="${k === focus}">${App.esc(M[k][0])}</button>`).join("");
      $("#b3-chips").querySelectorAll("button").forEach(x => x.onclick = () => {
        focus = focus === x.dataset.k ? null : x.dataset.k; chips(); tell(focus);
        if (b) { b.focus(focus && pieces([focus])); aim(focus ? [focus] : keys); }
      });
    };
    chips(); marks(bestYaw(keys));
    body("exercise", { onPick: hit => bodies.exercise.onPick(hit), onTurn: y => bodies.exercise.onTurn(y) }).then(x => {
      if (!card.isConnected) return; // they left before it loaded
      b = x; b.onTurn = marks;
      b.onPick = hit => { const k = hit && groupOf(hit.group.k); if (!M[k]) return; if (!all && keys.includes(k)) { focus = k; b.focus(pieces([k])); chips(); } tell(k); };
      b.canvas.setAttribute("aria-label", "3D body showing: " + (all ? "whole body" : keys.map(k => M[k][0]).join(", ")));
      place(b, $("#b3-slot")); b.show(pieces(keys)); aim(keys, true);
      card.querySelectorAll("#b3-views button").forEach(v => v.onclick = () => { b.go({ yaw: +v.dataset.y }); marks(+v.dataset.y); });
    }).catch(() => { card.remove(); });
  };

  // ---------- body map ----------
  // Every tappable area keeps the same name and saved key as the flat map (App.bmParts), so pain
  // notes written before and after a change here belong together. The neck, chest, belly and back
  // have a left, a right, and a strip down the middle.
  let areas = null;
  const areaList = () => areas || (areas = ["front", "back"].flatMap(v => App.bmParts(v).flatMap(p =>
    App.bmIsSplit(p.base) ? ["left", "right", ""].map(s => App.bmSpot(v, p.base, s)) : [App.bmSpot(v, p.base, p.side)])));
  const BASE = {
    chest: ["front", "chest"], chest_deep: ["front", "chest"], serratus: ["front", "chest"], abs: ["front", "belly"], obliques: ["front", "belly"],
    delt_front: ["front", "shoulder"], delt_side: ["front", "shoulder"], delt_rear: ["back", "shoulder"], teres: ["back", "shoulder"],
    supraspin: ["back", "shoulder"], infraspin: ["back", "shoulder"], subscap: ["back", "shoulder"],
    biceps: ["front", "upperarm"], brachialis: ["front", "upperarm"], triceps: ["back", "upperarm"], forearm_flex: ["front", "forearm"], forearm_ext: ["back", "forearm"],
    skin_hand: ["front", "hand"], neck_front: ["front", "neck"], scm: ["front", "neck"], scalenes: ["front", "neck"],
    neck_back: ["back", "neck"], subocc: ["back", "neck"], lev_scap: ["back", "neck"], trap_up: ["back", "neck"],
    trap_mid: ["back", "chest"], trap_low: ["back", "chest"], rhomboids: ["back", "chest"], lats: ["back", "chest"], erectors: ["back", "chest"], ql: ["back", "belly"],
    glute_max: ["back", "hip"], glute_med: ["back", "hip"], glute_min: ["back", "hip"], piriformis: ["back", "hip"], hip_rot: ["back", "hip"],
    hip_flex: ["front", "hip"], tfl: ["front", "hip"], quads: ["front", "thigh"], sartorius: ["front", "thigh"], itb: ["front", "thigh"],
    adductors: ["front", "inner"], gracilis: ["front", "inner"], hams: ["back", "thigh"],
    calf: ["back", "lowerleg"], soleus: ["back", "lowerleg"], tib_post: ["back", "lowerleg"], popliteus: ["back", "knee"],
    shin: ["front", "lowerleg"], fibularis: ["front", "lowerleg"], skin_foot: ["front", "foot"], skin_head: ["front", "head"]
  };
  // x: the person's left is positive. y: height in meters. z: front is positive.
  function areaAt(g, x, y, z) {
    let [view, base] = BASE[g.k] || [z > 0 ? "front" : "back", ""];
    const ax = Math.abs(x);
    if (g.k === "itb" && ax < 0.03 && y > 0.8) base = "belly"; // the pale line down the middle of the belly
    // the belly's side muscle wraps around the waist, so seen from behind it is the back
    if (g.k === "obliques" && z < 0) { view = "back"; base = "chest"; }
    if (!base) base = y > 1.42 ? "neck" : ax > 0.17 ? (y > 1.29 ? "shoulder" : y > 1.13 ? "upperarm" : "forearm") : y > 1.16 ? "chest" : y > 1.0 ? "belly" : y > 0.8 ? "hip" : y > 0.12 ? "lowerleg" : "foot";
    if (view === "back" && base === "chest" && y < 1.13) base = "belly"; // lower back
    if (view === "back" && base === "chest" && y > 1.425 && ax < 0.075) base = "neck";
    if (view === "back" && ax < 0.03 && y > 0.8 && y < 0.95 && (base === "belly" || base === "hip")) base = "tail";
    if (base === "thigh" && y > 0.82) base = "hip";
    if (ax < 0.2 && y > 0.425 && y < 0.545 && g.k !== "skin_hand") { base = "knee"; view = z > (g.k === "bone" ? -0.03 : -0.02) ? "front" : "back"; }
    else if (base === "lowerleg" && y >= 0.545) base = "thigh";
    const side = !App.bmHasSides(base) || (App.bmIsSplit(base) && ax < 0.02) ? "" : x > 0 ? "left" : "right";
    return areaList().findIndex(p => p.view === view && p.base === base && p.side === side) + 1;
  }
  const cssHex = (n, fallback) => { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback; };

  // the angle that shows an area best once it is picked, measured like DEEP
  const SPOT_FACE = { "front:neck": 0.8, "back:neck": 2.6, "front:shoulder": 0.9, "back:shoulder": 2.6, "back:belly": 2.85, "back:hip": 2.6, "front:hip": 0.5, "front:inner": -0.15,
    "front:lowerleg": 0.5, "front:foot": 0.5, "back:chest": 3, "front:chest": 0.2, "front:belly": 0.3, "front:head": 0, "back:tail": 3.14 };
  const MUSCLE_FACE = Object.assign({}, FACE, DEEP, { trap_up: 2.8, chest: 0.2, chest_deep: 0.2, serratus: 1.1, delt_front: 0.3, delt_side: 1.2, delt_rear: 2.6, supraspin: 2.8, infraspin: 3,
    subscap: 0.3, teres: 2.8, lats: 2.7, ql: 2.85, obliques: 1.2, glute_max: 2.9, piriformis: 2.95, hip_rot: 2.95, quads: 0.2, adductors: -0.15, gracilis: -0.5, soleus: 2.8, shin: 0.5, triceps: 2.8, forearm_ext: 2.8 });

  // Puts the 3D body in place of the flat map. opts.spot is the picked place (from App.bmSpot, plus
  // an optional muscle): the view moves in on it. onPick gets a place and the muscle under the finger.
  App.mountBodyMap = function (slot, opts) {
    body("map", { zone: areaAt, onPick: h => bodies.map.onPick(h), onTurn: y => bodies.map.onTurn(y) }).then(b => {
      if (!slot.isConnected) return;
      const list = areaList(), paint = {}, z = opts.spot, c = b.canvas;
      const sides = z && z.side ? [z.side[0]] : ["l", "r"], sided = ks => ks.flatMap(k => sides.map(s => k + "|" + s));
      const mine = z ? list.map((p, i) => p.zone === z.zone && p.label === z.label || (!z.side && App.bmNoSide(p.zone) === z.zone && p.base === z.base) ? i + 1 : 0).filter(Boolean) : [];
      if (!z) list.forEach((p, i) => { if (opts.hurt.has(p.zone)) paint[i + 1] = ["#E08A45", 0.72]; });
      else if (!z.muscle) mine.forEach(i => { paint[i] = [cssHex("--accent", "#3D7548"), 0.6]; });
      b.show(z && z.muscle ? sided([z.muscle]) : [], z ? sided(App.bmSpotMuscles(z).flat()) : []);
      b.onPick = hit => {
        let p = hit && list[hit.zone - 1]; if (!p) return;
        // the neck has the same name front and back, so keep facing the way they were looking
        if (p.base === "neck") p = App.bmSpot(Math.cos(b.state.yaw) < 0 ? "back" : "front", "neck", p.side);
        opts.onPick(p, hit.group.k);
      };
      const viewOf = y => nearYaw(y, 0) ? "front" : nearYaw(y, Math.PI) ? "back" : Math.abs(Math.sin(y)) > 0.8 ? "side" : "";
      b.onTurn = y => opts.onTurn(viewOf(y));
      c.setAttribute("aria-label", (z ? "3D body, close up: " + z.label + (z.muscle ? ", " + M[z.muscle][0] : "") : "3D body map") + ". To choose from a written list instead, turn off Body map.");
      const first = !b.placed; b.placed = true;
      place(b, slot); b.paintZones(paint);

      const toward = f => z && z.side ? (z.side === "left" ? -f : f) : Math.cos(f) < 0 ? Math.PI : 0;
      const key = z ? z.view + z.zone + z.base + (z.muscle || "") : "", moved = key !== (b.spotKey || "");
      b.spotKey = key;
      let to = null;
      if (z && (moved || first)) {
        const B = b.zoneBox(mine), m = z.muscle && b.box([z.muscle], z.side && z.side[0]);
        // a long muscle may run past the area. Show more of it, but stay close.
        if (B && m) { B.lo[1] = Math.max(m.lo[1], Math.min(B.lo[1], m.hi[1]) - 0.08); B.hi[1] = Math.min(m.hi[1], B.hi[1] + 0.08); if (B.hi[1] - B.lo[1] < 0.12) { const y = (B.hi[1] + B.lo[1]) / 2; B.lo[1] = y - 0.06; B.hi[1] = y + 0.06; } }
        if (B) {
          const h = (B.hi[1] - B.lo[1]) / 2 + 0.05, w = (B.hi[0] - B.lo[0]) / 2 + 0.06;
          const face = z.muscle ? MUSCLE_FACE[z.muscle] : SPOT_FACE[z.view + ":" + z.base];
          to = { zoom: Math.min(5, 0.93 / h, 0.93 * (c.clientWidth / c.clientHeight || 1) / w), cx: (B.lo[0] + B.hi[0]) / 2 * 0.8, cy: (B.lo[1] + B.hi[1]) / 2,
            yaw: toward(face === undefined ? (z.view === "back" ? 2.9 : 0.2) : face) };
        }
      } else if (!z && (moved || first || opts.turnTo)) to = { zoom: 1, cx: 0, cy: 0.86, yaw: opts.turnTo || first ? (opts.view === "back" ? Math.PI : 0) : Math.cos(b.state.yaw) < 0 ? Math.PI : 0 };
      if (to) b.go(to, first);
      b.onTurn(to ? to.yaw : b.state.yaw);
      // the Front, Side and Back buttons. Side shows the side they picked.
      opts.onReady(v => { const yaw = v === "back" ? Math.PI : v === "side" ? (z && z.side === "left" ? -1.5708 : 1.5708) : 0; b.go({ yaw }); b.onTurn(yaw); });
    }).catch(e => { console.warn("3D body map:", e); opts.onFail(); });
  };
  App.bodyMapFailed = () => failed;
})();
