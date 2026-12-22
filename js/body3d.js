// MoveWell 3D body: draws the muscle model with plain WebGL, no library.
// Two places use it: the muscles card on an exercise, and the body map (see the App part at the end).
// Anatomy: BodyParts3D, (c) The Database Center for Life Science, CC Attribution 4.0 International.
// Simplified and recolored for MoveWell. The lats and front belly muscles were shaped by hand.
(function () {
  // muscles that sit under others. They glow through when seen from the side listed here.
  const DEEP = {
    chest_deep: [0, 1], rhomboids: [0, -1], cuff: [0, -1], hip_rot: [0, -1], hip_flex: [0, 1], erectors: [0, -1],
    neck_back: [0, -1], brachialis: [0, 1], soleus: [0, -1], glute_med: [0, -1], teres: [0, -1], ql: [0, -1]
  };
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec2 o; layout(location=2) in vec2 f; layout(location=3) in vec2 a; layout(location=4) in float z;
  uniform vec4 zones[48]; uniform mat4 mvp; uniform mat4 mv; uniform float sc;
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
  const COLORS = { rest: "#C4A99B", skin: "#D3C4B6", bone: "#E9E1D0", tendon: "#EDE3D3", work: "#B8321F", soft: "#D58F7C" };

  function create(canvas, buf, opts) {
    opts = opts || {};
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) return null;
    const dv = new DataView(buf), hl = dv.getUint32(4, true);
    const H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
    const vb = new Uint8Array(buf, 8 + hl, H.vb), ib = new Uint8Array(buf, 8 + hl + H.vb, H.ib);
    H.g.forEach((g, i) => { g.id = i + 1; g.skin = g.k.startsWith("skin"); g.muscle = !g.skin && g.k !== "bone" && g.k !== "intercost" && g.k !== "itb"; });
    const S = { work: new Set(), focus: null, yaw: 0, tilt: 0.04, zoom: 1, cx: 0, cy: 0.86, goal: null, colors: Object.assign({}, COLORS, opts.colors) };
    // which body map area each point belongs to (0 is none). The app supplies the rule.
    const zoneOf = new Uint8Array(vb.length / 16), pos = new Int16Array(buf.slice(8 + hl, 8 + hl + H.vb));
    if (opts.zone) H.g.forEach(g => { for (let i = g.v; i < g.v + g.nv; i++) zoneOf[i] = opts.zone(g, pos[i * 8] * H.scale, pos[i * 8 + 1] * H.scale, pos[i * 8 + 2] * H.scale); });
    const zoneCol = new Float32Array(48 * 4);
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
    const on = g => S.work.has(g.k);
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
        const w = on(g), soft = w && S.focus && S.focus !== g.k;
        gl.uniform3fv(u.base, hex(g.skin ? C.skin : g.k === "bone" ? C.bone : w ? (soft ? C.soft : C.work) : C.rest));
        gl.uniform3fv(u.tendon, hex(C.tendon));
        gl.uniform1f(u.fibre, g.muscle || g.k === "itb" ? 1 : g.k === "intercost" ? 0.6 : 0);
        gl.uniform1f(u.glow, w && !soft ? 1 : 0); gl.uniform1f(u.alpha, alpha); gl.uniform1f(u.lift, lift);
        gl.bindVertexArray(vao[i]); gl.drawElements(gl.TRIANGLES, g.ni, gl.UNSIGNED_SHORT, 0);
      };
      H.g.forEach((g, i) => paint(g, i, 1, on(g) ? 0.25 : 0));
      // muscles hidden under others show through, but only from the side they lie on
      const deep = H.g.map((g, i) => [g, i]).filter(([g]) => on(g) && DEEP[g.k]);
      deep.forEach(([g, i]) => {
        const d = DEEP[g.k], face = d[0] * Math.sin(S.yaw) * -1 + d[1] * Math.cos(S.yaw);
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
      show(keys) { S.work = new Set(keys); S.focus = null; ask(); },
      focus(key) { S.focus = key; ask(); },
      // the box around some muscles, used to move the view to them
      box(keys) {
        const L = H.g.filter(g => keys.includes(g.k)); if (!L.length) return null;
        return { lo: [0, 1, 2].map(i => Math.min(...L.map(g => g.lo[i]))), hi: [0, 1, 2].map(i => Math.max(...L.map(g => g.hi[i]))) };
      }
    };
  }
  // ==================== in the app ====================
  const MODEL = "models/body-1.bin.gz"; // give the file a new number if the model ever changes
  const M = window.BODY_MUSCLES;
  // the direction that shows each muscle best, in radians: 0 front, about 3.14 back
  const FACE = { chest: 0, chest_deep: 0, delt_front: 0, biceps: 0, brachialis: 0, forearm_flex: 0, abs: 0, obliques: 0.5, quads: 0, hip_flex: 0,
    adductors: 0, sartorius: 0, shin: 0, neck_front: 0, serratus: 0.9, skin_hand: 0, skin_foot: 0.5, delt_side: 0.6, glute_med: 2.2, fibularis: 1.57 };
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
    const $ = s => card.querySelector(s), keys = window.musclesFor(ex.muscles), all = keys.length > 20;
    let b = null, focus = null;
    $("#b3-hint").textContent = all ? "This one works your whole body." : "Shown in red. Tap a name to see it up close.";
    const marks = y => card.querySelectorAll("#b3-views button").forEach(x => { const on = nearYaw(+x.dataset.y, y); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
    const aim = (ks, now) => {
      const to = { zoom: 1, cy: 0.86, yaw: bestYaw(ks) }, box = b.box(ks), c = b.canvas;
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
        if (b) { b.focus(focus); aim(focus ? [focus] : keys); }
      });
    };
    chips(); marks(bestYaw(keys));
    body("exercise", { onPick: hit => bodies.exercise.onPick(hit), onTurn: y => bodies.exercise.onTurn(y) }).then(x => {
      if (!card.isConnected) return; // they left before it loaded
      b = x; b.onTurn = marks;
      b.onPick = hit => { const k = hit && hit.group.k; if (!M[k]) return; if (!all && keys.includes(k)) { focus = k; b.focus(k); chips(); } tell(k); };
      b.canvas.setAttribute("aria-label", "3D body showing: " + (all ? "whole body" : keys.map(k => M[k][0]).join(", ")));
      place(b, $("#b3-slot")); b.show(keys); aim(keys, true);
      card.querySelectorAll("#b3-views button").forEach(v => v.onclick = () => { b.go({ yaw: +v.dataset.y }); marks(+v.dataset.y); });
    }).catch(() => { card.remove(); });
  };

  // ---------- body map ----------
  // Every tappable area keeps the same name, side and saved key as the flat map (App.bmParts),
  // so pain notes written before and after this change belong together.
  let areas = null;
  const areaList = () => areas || (areas = ["front", "back"].flatMap(v => App.bmParts(v).map(p => Object.assign({ view: v }, p))));
  const BASE = {
    chest: ["front", "chest"], chest_deep: ["front", "chest"], serratus: ["front", "chest"], abs: ["front", "belly"], obliques: ["front", "belly"],
    delt_front: ["front", "shoulder"], delt_side: ["front", "shoulder"], delt_rear: ["back", "shoulder"], cuff: ["back", "shoulder"], teres: ["back", "shoulder"],
    biceps: ["front", "upperarm"], brachialis: ["front", "upperarm"], triceps: ["back", "upperarm"], forearm_flex: ["front", "forearm"], forearm_ext: ["back", "forearm"],
    skin_hand: ["front", "hand"], neck_front: ["front", "neck"], neck_back: ["back", "neck"], trap_up: ["back", "neck"],
    trap_mid: ["back", "chest"], trap_low: ["back", "chest"], rhomboids: ["back", "chest"], lats: ["back", "chest"], erectors: ["back", "chest"],
    glute_max: ["back", "hip"], glute_med: ["back", "hip"], hip_rot: ["back", "hip"], hip_flex: ["front", "hip"], quads: ["front", "thigh"], sartorius: ["front", "thigh"],
    adductors: ["front", "thigh"], itb: ["front", "thigh"], hams: ["back", "thigh"], calf: ["back", "lowerleg"], soleus: ["back", "lowerleg"],
    shin: ["front", "lowerleg"], fibularis: ["front", "lowerleg"], skin_foot: ["front", "foot"], skin_head: ["front", "head"]
  };
  // x: the person's left is positive. y: height in meters. z: front is positive.
  function areaAt(g, x, y, z) {
    let [view, base] = BASE[g.k] || [z > 0 ? "front" : "back", ""];
    const ax = Math.abs(x);
    if (g.k === "itb" && ax < 0.03 && y > 0.8) base = "belly"; // the pale line down the middle of the belly
    if (!base) base = y > 1.42 ? "neck" : ax > 0.17 ? (y > 1.29 ? "shoulder" : y > 1.13 ? "upperarm" : "forearm") : y > 1.16 ? "chest" : y > 1.0 ? "belly" : y > 0.8 ? "hip" : y > 0.12 ? "lowerleg" : "foot";
    if (view === "back" && base === "chest" && y < 1.13) base = "belly"; // lower back
    if (view === "back" && base === "chest" && y > 1.425 && ax < 0.075) base = "neck";
    if (base === "thigh" && y > 0.82) base = "hip";
    if (ax < 0.2 && y > 0.425 && y < 0.545 && g.k !== "skin_hand") { base = "knee"; view = z > (g.k === "bone" ? -0.03 : -0.02) ? "front" : "back"; }
    else if (base === "lowerleg" && y >= 0.545) base = "thigh";
    const side = x > 0 ? "left" : "right", list = areaList();
    return list.findIndex(p => p.view === view && p.base === base && (!p.side || p.side === side)) + 1;
  }
  const cssHex = (n, fallback) => { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback; };

  // Puts the 3D body in place of the flat map. onPick gets the same details a flat map part carries.
  App.mountBodyMap = function (slot, opts) {
    body("map", { zone: areaAt, onPick: h => bodies.map.onPick(h), onTurn: y => bodies.map.onTurn(y) }).then(b => {
      if (!slot.isConnected) return;
      const list = areaList(), paint = {};
      list.forEach((p, i) => {
        if (opts.sel && (opts.sel === p.zone + "|" + p.label || opts.sel === p.zone)) paint[i + 1] = [cssHex("--accent", "#3D7548"), 0.86];
        else if (opts.hurt.has(p.zone)) paint[i + 1] = ["#E08A45", 0.72];
      });
      b.onPick = hit => { const p = hit && list[hit.zone - 1]; if (p) opts.onPick(p); };
      b.onTurn = y => opts.onTurn(nearYaw(y, 0) ? "front" : nearYaw(y, Math.PI) ? "back" : "");
      b.canvas.setAttribute("aria-label", "3D body map. To choose from a written list instead, turn off Body map.");
      const first = !b.placed; b.placed = true;
      place(b, slot); b.paintZones(paint);
      const yaw = opts.view === "back" ? Math.PI : 0;
      if (first) b.go({ yaw }, true); else if (opts.turnTo) b.go({ yaw });
      b.onTurn(opts.turnTo || first ? yaw : b.state.yaw);
    }).catch(() => opts.onFail());
  };
  App.bodyMapFailed = () => failed;
})();
