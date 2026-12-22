// MoveWell body map: tap where it hurts, log how it feels, get matching exercises
(function () {

  // ---------- the body figure ----------
  // One figure for everyone, built from the parts you tap. Arms are held a little out so
  // every part (wrists and feet included) gets a finger-sized target.
  // viewBox 0 0 260 470. Side "a" is the left of the screen, "b" the right.
  const VB_W = 260, VB_H = 470;
  const SHAPES = {
    head: [["circle", 130, 34, 23]],
    chest: [["rect", 94, 78, 72, 64, 22]],
    neck: [["line", 130, 60, 130, 74, 20]],
    belly: [["rect", 98, 146, 64, 50, 16]],
    shoulder: [["circle", 84, 90, 15]],
    upperarm: [["line", 82, 112, 70, 158, 22]],
    forearm: [["line", 67, 172, 56, 218, 20]],
    hand: [["circle", 51, 240, 12]],
    hip: [["rect", 96, 200, 33, 42, 14]],
    thigh: [["line", 110, 256, 108, 308, 30]],
    knee: [["circle", 107, 331, 15]],
    lowerleg: [["line", 107, 360, 107, 410, 24]],
    foot: [["ellipse", 102, 436, 17, 10]],
    inner: [["line", 121, 258, 118, 300, 9]],
    tail: [["circle", 130, 236, 8]]
  };
  // tap areas, at least 40 units (about 45 px) in both directions
  const HITS = {
    head: [108, 8, 44, 46], neck: [108, 52, 44, 40], chest: [102, 92, 56, 50], belly: [102, 146, 56, 52],
    shoulder: [62, 70, 40, 40], upperarm: [56, 112, 40, 48], forearm: [40, 162, 42, 54],
    hand: [30, 218, 44, 42], hip: [88, 200, 42, 44], thigh: [86, 246, 44, 64],
    knee: [86, 312, 44, 40], lowerleg: [86, 354, 44, 62], foot: [78, 418, 52, 40]
  };
  const OLD_HITS = { neck: [108, 8, 44, 70], chest: [102, 80, 56, 62] };
  const PAIRED = ["shoulder", "upperarm", "forearm", "hand", "hip", "thigh", "inner", "knee", "lowerleg", "foot"];
  // parts across the middle. The key without a side ("lower-back") means the middle or both sides,
  // which is also what notes saved before left and right were split mean.
  const SPLIT = ["neck", "chest", "belly"];
  // too small to tap on the flat map. They are drawn when they have a note, and picked from the lists.
  const NO_TAP = ["inner", "tail"];
  // what each part means: [exercise region, name, muscles], front and back
  const PARTS = {
    front: {
      head: ["jaw", "Jaw and face", "Jaw muscles (masseter, temporalis) and face muscles"],
      neck: ["neck", "Neck", "Scalenes, sternocleidomastoid (SCM), deep neck flexors"],
      chest: ["chest", "Chest", "Pectoralis major and minor"],
      belly: ["core", "Belly and core", "Rectus abdominis, obliques, transverse abdominis"],
      shoulder: ["shoulder", "Shoulder", "Deltoid, rotator cuff"],
      upperarm: ["arms", "Upper arm", "Biceps brachii, brachialis"],
      forearm: ["elbow", "Elbow and forearm", "Wrist flexor and extensor tendons, forearm rotators"],
      hand: ["wrist", "Wrist and hand", "Finger flexors and extensors, thumb muscles"],
      hip: ["hip", "Hip", "Hip flexors (iliopsoas), adductors"],
      thigh: ["knee", "Front of thigh", "Quadriceps"],
      inner: ["hip", "Inner thigh", "Adductors, gracilis"],
      knee: ["knee", "Knee", "Quadriceps and patellar tendons, joint stabilizers"],
      lowerleg: ["ankle-foot", "Shin", "Tibialis anterior"],
      foot: ["ankle-foot", "Ankle and foot", "Ankle stabilizers, foot arch muscles"]
    },
    back: {
      neck: ["neck", "Neck", "Upper trapezius, levator scapulae, suboccipitals"],
      chest: ["upper-back", "Upper back", "Trapezius, rhomboids, lats"],
      belly: ["lower-back", "Lower back", "Erector spinae, quadratus lumborum, multifidus"],
      shoulder: ["shoulder", "Shoulder blade", "Posterior deltoid, infraspinatus, teres minor"],
      upperarm: ["arms", "Upper arm", "Triceps brachii"],
      forearm: ["elbow", "Elbow and forearm", "Triceps tendon, wrist extensor tendons"],
      hand: ["wrist", "Wrist and hand", "Wrist and finger extensors"],
      hip: ["hip", "Hip and glute", "Gluteus maximus and medius, piriformis"],
      tail: ["hip", "Tailbone", ""],
      thigh: ["hip", "Back of thigh", "Hamstrings"],
      knee: ["knee", "Back of knee", "Hamstring tendons, calf attachment"],
      lowerleg: ["ankle-foot", "Calf", "Gastrocnemius, soleus"],
      foot: ["ankle-foot", "Heel and ankle", "Achilles tendon, ankle stabilizers"]
    }
  };
  // the key saved with a pain note. Kept close to the old keys ("knee-right", "lower-back")
  // so notes logged before the redesign still light up the right part.
  const ZONE_BASE = { front: { thigh: "thigh", inner: "inner-thigh", lowerleg: "shin", upperarm: "arms", forearm: "elbow", hand: "wrist", foot: "ankle-foot" },
    back: { thigh: "hamstring", lowerleg: "calf", upperarm: "arms", forearm: "elbow", hand: "wrist", foot: "ankle-foot", hip: "hip", tail: "tailbone" } };

  const mirror = (sh) => {
    const [k, ...v] = sh;
    if (k === "circle" || k === "ellipse") return [k, VB_W - v[0], ...v.slice(1)];
    if (k === "line") return [k, VB_W - v[0], v[1], VB_W - v[2], v[3], v[4]];
    return [k, VB_W - v[0] - v[2], ...v.slice(1)];
  };
  // the exact muscles offered in each spot: [near the surface, deeper down]. Names: js/data/muscles.js
  const HIP = [["glute_max", "tfl"], ["glute_med", "glute_min", "piriformis", "hip_rot", "hip_flex"]];
  const SHOULDER = [["delt_front", "delt_side", "delt_rear"], ["supraspin", "infraspin", "subscap", "teres"]];
  const NECK = [["scm", "trap_up"], ["scalenes", "lev_scap", "neck_back", "subocc", "neck_front"]];
  const SPOTS = {
    front: { neck: NECK, chest: [["chest", "serratus"], ["chest_deep"]], belly: [["abs", "obliques"], ["hip_flex"]], shoulder: SHOULDER,
      upperarm: [["biceps", "triceps"], ["brachialis"]], forearm: [["forearm_flex", "forearm_ext"], []], hip: HIP,
      thigh: [["quads", "sartorius", "itb"], []], inner: [["adductors", "gracilis"], []], lowerleg: [["shin", "fibularis"], []] },
    back: { neck: NECK, chest: [["trap_mid", "trap_low", "lats"], ["rhomboids", "erectors"]], belly: [["lats", "obliques"], ["ql", "erectors"]], shoulder: SHOULDER,
      upperarm: [["triceps", "biceps"], ["brachialis"]], forearm: [["forearm_ext", "forearm_flex"], []], hip: HIP,
      thigh: [["hams"], []], knee: [[], ["popliteus"]], lowerleg: [["calf", "fibularis"], ["soleus", "tib_post"]] }
  };
  // spots next door that are easy to miss with a finger
  const NEAR = { "front:thigh": ["front", "inner"], "front:hip": ["front", "inner"], "back:hip": ["back", "tail"] };

  // one place on the body, ready to log or show. side is "left", "right" or "" (the middle, or both sides)
  App.bmSpot = function (view, base, side) {
    const meta = PARTS[view][base], zone = ZONE_BASE[view][base] || meta[0];
    const low = meta[1].charAt(0).toLowerCase() + meta[1].slice(1);
    return { view, base, side: side || "", region: meta[0], muscles: meta[2], zone: zone + (side ? "-" + side : ""),
      label: side ? (side === "right" ? "Right " : "Left ") + low : PAIRED.includes(base) ? meta[1] + ", both sides" : meta[1] };
  };
  App.bmHasSides = base => PAIRED.includes(base) || SPLIT.includes(base);
  App.bmIsSplit = base => SPLIT.includes(base);
  App.bmSpotMuscles = z => (SPOTS[z.view] || {})[z.base] || [[], []];
  App.bmNear = z => NEAR[z.view + ":" + z.base];
  // every spot that belongs to an exercise region, for people who pick from the written list
  App.bmRegionSpots = region => ["front", "back"].flatMap(v => Object.keys(PARTS[v]).filter(b => PARTS[v][b][0] === region).map(b => [v, b]));
  App.bmNoSide = zone => String(zone || "").replace(/-(left|right)$/, "");

  // what a pain note can say it feels like. The ids are saved, so never change them.
  const FEELS = [["achy", "Achy"], ["tight", "Tight"], ["stiff", "Stiff"], ["sharp", "Sharp"], ["burning", "Burning"], ["tingling", "Tingling or numb"]];
  // the extra detail on a note, such as "Deep side of low back, achy". Older notes have none.
  App.noteDetail = function (b) {
    const m = window.BODY_MUSCLES[b.muscle], feel = Array.isArray(b.feel) ? b.feel : [];
    const text = [m && m[0]].concat(FEELS.filter(f => feel.includes(f[0])).map(f => f[1].toLowerCase())).filter(Boolean).join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  };

  // every part of one view: key, shapes, hit box, region, label, muscles, zone key
  App.bmParts = function (view) {
    view = view === "back" ? "back" : "front";
    const front = view === "front";
    const out = [];
    // the head is tappable from the front, once there are jaw and face exercises to show
    const headOn = front && window.EXERCISES.some(e => e.region === "jaw");
    Object.keys(SHAPES).forEach(base => {
      const meta = PARTS[view][base];
      if (!meta || (base === "head" && !headOn)) return;
      const sides = PAIRED.includes(base) ? ["a", "b"] : [null];
      sides.forEach(s => {
        const shapes = s === "b" ? SHAPES[base].map(mirror) : SHAPES[base];
        // with no head zone, the neck and chest keep their old tap areas
        const h = headOn || !OLD_HITS[base] ? HITS[base] : OLD_HITS[base];
        const hit = !h ? null : s === "b" ? [VB_W - h[0] - h[2], h[1], h[2], h[3]] : h;
        // facing view: the left of the screen is the person's right. From behind, their left.
        const side = s ? ((s === "a") === front ? "right" : "left") : null;
        const spot = App.bmSpot(view, base, side);
        out.push(Object.assign(spot, { key: base + (s ? "_" + s : ""), shapes, hit, side, noTap: NO_TAP.includes(base) }));
      });
    });
    return out;
  };
  // the screen-left ("a") or screen-right ("b") half of a part that crosses the middle
  const halfSvg = (sh, s, style, cls) => {
    const mid = VB_W / 2, k = s === "a" ? -1 : 1;
    const [w, y, h, r] = sh[0] === "rect" ? [sh[3] / 2, sh[2], sh[4], sh[5]] : [sh[5] / 2, sh[2] - sh[5] / 2, sh[4] - sh[2] + sh[5], sh[5] / 2];
    const x = mid + k * w, t = s === "a" ? 0 : 1;
    return `<path class="bm-half ${cls}"${style} d="M${mid},${y} H${x - k * r} A${r},${r} 0 0 ${t} ${x},${y + r} V${y + h - r} A${r},${r} 0 0 ${t} ${x - k * r},${y + h} H${mid} Z"></path>`;
  };
  const shapeSvg = (sh, cls, extra) => {
    const [k, ...v] = sh;
    extra = extra || "";
    if (k === "circle") return `<circle class="${cls}" cx="${v[0]}" cy="${v[1]}" r="${v[2]}" ${extra}></circle>`;
    if (k === "ellipse") return `<ellipse class="${cls}" cx="${v[0]}" cy="${v[1]}" rx="${v[2]}" ry="${v[3]}" ${extra}></ellipse>`;
    if (k === "rect") return `<rect class="${cls}" x="${v[0]}" y="${v[1]}" width="${v[2]}" height="${v[3]}" rx="${v[4]}" ${extra}></rect>`;
    return `<line class="${cls} line" x1="${v[0]}" y1="${v[1]}" x2="${v[2]}" y2="${v[3]}" style="stroke-width:${v[4]}px" ${extra}></line>`;
  };
  // the figure as SVG. opts.colors: { zoneKey: css color } paints parts (used for pain over time);
  // opts.sel: zone key or "zone|label" to highlight; opts.hurt: Set of zone keys with recent pain;
  // opts.tap: false draws a picture only (no tap areas)
  App.bmFigure = function (view, opts) {
    opts = opts || {};
    const front = view !== "back", selZone = String(opts.sel || "").split("|")[0];
    const lit = z => (opts.colors && opts.colors[z]) || (opts.hurt && opts.hurt.has(z)) || selZone === z;
    const parts = this.bmParts(view).filter(p => !p.noTap || lit(p.zone));
    const head = ["circle", 130, 34, 23];
    const fat = (sh) => sh[0] === "line" ? [...sh.slice(0, 5), sh[5] + 12] : sh;
    const under = [shapeSvg(head, "bm-under")].concat(parts.filter(p => !p.noTap).flatMap(p => p.shapes.map(sh => shapeSvg(fat(sh), "bm-under")))).join("");
    const seamFor = (sh) => sh[0] === "line" ? shapeSvg([...sh.slice(0, 5), sh[5] + 5], "bm-seam") : "";
    const body = parts.map(p => {
      // a part across the middle is painted in halves when only one side has a note or is picked
      const split = SPLIT.includes(p.base);
      const halves = !split ? "" : ["a", "b"].map(s => {
        const z = p.zone + "-" + ((s === "a") === front ? "right" : "left");
        if (!lit(z) || selZone === p.zone) return "";
        const c = opts.colors && opts.colors[z];
        return p.shapes.map(sh => halfSvg(sh, s, c ? ` style="--part:${c}"` : "", selZone === z ? "sel" : c ? "" : "hurt")).join("");
      }).join("");
      const color = !split && opts.colors && opts.colors[p.zone];
      const isSel = opts.sel && (opts.sel === p.zone || opts.sel === p.zone + "|" + p.label || (split && selZone === p.zone));
      const cls = ["bm-zone", isSel ? "sel" : "", opts.hurt && opts.hurt.has(p.zone) ? "hurt" : ""].join(" ").trim();
      const style = color ? ` style="--part:${color}"` : "";
      const hit = opts.tap === false || p.noTap ? "" : `<rect class="bm-hit" x="${p.hit[0]}" y="${p.hit[1]}" width="${p.hit[2]}" height="${p.hit[3]}" rx="12"></rect>`;
      const a11y = opts.tap === false || p.noTap ? "" : ` role="button" tabindex="0" aria-label="${this.esc(p.label)}" aria-pressed="${!!isSel || (split && this.bmNoSide(selZone) === p.zone)}"`;
      return `<g class="${cls}"${style}${a11y} data-base="${p.base}" data-side="${p.side || ""}">${p.shapes.map(seamFor).join("")}${p.shapes.map(sh => shapeSvg(sh, "bm-fill")).join("")}${halves}${hit}</g>`;
    }).join("");
    return `<svg class="bodymap-svg bm-figure" viewBox="0 0 ${VB_W} ${VB_H}" xmlns="http://www.w3.org/2000/svg"${opts.tap === false ? ' aria-hidden="true"' : ""}>
      <g class="bm-shadow">${under}</g>
      ${shapeSvg(head, "bm-head")}
      ${body}
    </svg>`;
  };
  // where a note's badge goes, in viewBox units. A note for both sides of a pair gets one on each.
  App.bmCenters = function (view, zone) {
    const front = view !== "back", side = (/-(left|right)$/.exec(zone) || [])[1];
    return this.bmParts(view).filter(p => p.zone === zone || (this.bmNoSide(p.zone) === this.bmNoSide(zone) && (!side || !p.side))).map(p => {
      const sh = p.shapes[0], onA = side ? (side === "right") === front : p.key.endsWith("_a");
      const c = sh[0] === "circle" || sh[0] === "ellipse" ? { x: sh[1], y: sh[2] }
        : sh[0] === "rect" ? { x: sh[1] + sh[3] / 2, y: sh[2] + sh[4] / 2 } : { x: (sh[1] + sh[3]) / 2, y: (sh[2] + sh[4]) / 2 };
      if (side && !p.side) c.x += (onA ? -1 : 1) * (sh[0] === "rect" ? sh[3] / 4 : sh[5] / 4);
      return Object.assign(c, { side: onA ? "a" : "b" });
    });
  };
  App.BM_VIEWBOX = [VB_W, VB_H];

  // seated meditative-pose illustration for the Mind tab: a licensed icon (credited below), rendered as a
  // CSS mask so it recolors automatically for light/dark theme, with a soft halo circle behind it
  const MEDITATION_SVG = `
    <div class="bodymap-mind-halo">
      <div class="bodymap-mind-img"></div>
    </div>`;

  const PMR_STEPS = [
    ["Hands & forearms", "Squeeze both hands into tight fists"],
    ["Upper arms & shoulders", "Pull your elbows in and shrug your shoulders up"],
    ["Face", "Scrunch your whole face, eyes shut, lips pressed"],
    ["Neck & chest", "Gently tip your head back and take a deep breath in"],
    ["Stomach & back", "Pull your stomach in tight, like bracing for a poke"],
    ["Legs & feet", "Straighten your legs and curl your toes down"]
  ];

  function pmrHtml() {
    return `
      <div class="section-label" style="margin-top:1.2rem">Progressive Muscle Relaxation</div>
      <p class="bodymap-mind-text">A short way to release built-up tension, one muscle group at a time. For each step below, tense that area for about 5 seconds, then let it go and relax for 15 to 20 seconds before moving on. The whole tutorial takes about 10 to 15 minutes. Go at your own pace, and skip any step that hurts.</p>
      <div class="pmr-steps">
        ${PMR_STEPS.map((s, i) => `
          <div class="pmr-step">
            <div class="pmr-step-num">${i + 1}</div>
            <div class="pmr-step-body">
              <div class="pmr-step-name">${s[0]}</div>
              <div class="pmr-step-detail">${s[1]}, hold, then relax.</div>
            </div>
          </div>`).join("")}
      </div>`;
  }

  // ---- helpers shared with the Exercises tab (the body map now lives there) ----
  App.bmHurtSet = function () {
    const weekAgo = Date.now() - 7 * 86400000;
    return new Set(this.state.bodyLogs.filter(b => new Date(b.date).getTime() > weekAgo && b.pain >= 3)
      .flatMap(b => this.bmNoSide(b.region) === b.region ? [b.region, b.region + "-left", b.region + "-right"] : [b.region]));
  };
  App.bmSvg = function (view, selZone) {
    return this.bmFigure(view, { sel: selZone, hurt: this.bmHurtSet() });
  };
  App.openRelaxSheet = function () {
    this.pushView("relax", () => this.openRelaxSheet());
    this.openModal("Feeling tense?", `
      <div class="bodymap-mind">
        ${MEDITATION_SVG}
        <p class="bodymap-mind-text">Stress does not just stay in your head. It can tighten muscles and lower your tolerance for pain, so old aches flare up and new tension builds, especially in the neck, shoulders, and back.</p>
        <div class="bodymap-mind-source">Source: Cleveland Clinic &amp; American Psychological Association</div>
        ${pmrHtml()}
      </div>`);
  };

  App.openRegionSheet = function (regionId, zoneId, label, muscles, muscle) {
    const r = this.region(regionId), mus = window.BODY_MUSCLES[muscle];
    this.pushView("region:" + regionId + ":" + zoneId + ":" + (label || "") + ":" + (muscle || ""), () => this.openRegionSheet(regionId, zoneId, label, muscles, muscle));
    // leave out catch-all entries (general fitness, post-surgery) that read as unrelated causes
    const conds = window.CONDITIONS.filter(c => !c.hidden && c.regions.includes(regionId) && (c.commonRank ?? 999) < 999)
      .sort((a, b) => (a.commonRank ?? 999) - (b.commonRank ?? 999));
    const areaExs = window.EXERCISES.filter(e => e.region === regionId && e.type !== "yoga");
    const own = mus ? window.exercisesForMuscle(muscle) : [], exs = own.length ? own : areaExs;
    let painVal = null;
    const feel = new Set();
    // notes from before left and right were split still count as "last time"
    const last = (this.state.bodyLogs || []).filter(b => b.region === zoneId || b.region === this.bmNoSide(zoneId)).slice(-1)[0];
    const lastDetail = last ? this.noteDetail(last) : "";
    const lastWhere = last && last.region !== zoneId ? " for " + (last.label || r.name).toLowerCase() : "";
    const inFront = this.bmParts("front").some(p => p.zone === zoneId || p.zone === this.bmNoSide(zoneId));
    const WORDS = ["No pain", "Barely there", "Mild", "Mild", "Moderate", "Moderate", "Strong", "Strong", "Severe", "Severe", "Worst possible"];
    this._rsOpen = this._rsOpen || {};

    this.openModal(label || r.name, `
      <section class="fin-card rs-card">
        <div class="rs-head">
          <div class="rs-mini">${this.bmFigure(inFront ? "front" : "back", { sel: zoneId, tap: false })}</div>
          <div>
            <h2>How does it feel right now?</h2>
            ${mus ? `<p class="rs-exact">${this.esc(mus[0])} <span class="anat">(${this.esc(mus[1])})</span></p>` : ""}
            <p class="fin-hint">${last ? `Last time${this.esc(lastWhere)}: ${last.pain} out of 10, ${this.fmtDate(last.date)}.${lastDetail ? " " + this.esc(lastDetail) + "." : ""}` : "0 means no pain, 10 is the worst."}</p>
          </div>
        </div>
        <div class="pain-steps" id="rs-pain" role="group" aria-label="Pain from 0 to 10">${Array.from({ length: 11 }, (_, i) => `<button class="pain-num pain-step ${i <= 3 ? "lo" : i <= 6 ? "mid" : "hi"}" data-p="${i}" aria-label="Pain ${i}" style="height:${2.4 + i * 0.22}rem">${i}</button>`).join("")}</div>
        <div class="pain-steps-ends"><span>No pain</span><span>Worst</span></div>
        <div class="rs-word" id="rs-word" aria-live="polite">Tap a number</div>
        ${regionId === "chest" ? `<div class="exd-caution" id="rs-chest" style="display:none;margin-bottom:0.8rem">${this.icon("alert")}<span>Chest pain or pressure can be a heart problem. If it is new, or comes with trouble breathing, call 911 or your local emergency number.</span></div>` : ""}
        <div class="rs-feel">
          <h3 id="rs-feel-h">What does it feel like?</h3>
          <p class="fin-hint">Pick any that fit, or skip this.</p>
          <div class="rs-kinds" role="group" aria-labelledby="rs-feel-h">${FEELS.map(f => `<button class="opt-btn" data-feel="${f[0]}" aria-pressed="false">${f[1]}</button>`).join("")}</div>
          <div class="exd-caution" id="rs-numb" aria-live="polite" hidden>${this.icon("alert")}<span>New numbness or weakness is worth telling a doctor or physical therapist about. <button class="link-quiet" id="rs-numb-help">When to stop and get help</button></span></div>
        </div>
        <input type="text" id="rs-note" placeholder="Anything to add? Like: stiff in the morning" aria-label="Note">
        <button class="btn big grad" id="rs-log" disabled>Save how it feels</button>
      </section>
      ${muscles && !mus ? `<div class="bm-muscle-note">${this.icon("person")}<span><strong>Muscles here:</strong> ${this.esc(muscles)}</span></div>` : ""}
      <button class="re-more-toggle rs-toggle" data-sec="why" aria-expanded="${!!this._rsOpen.why}">${this.icon("bulb")}<span>Common things people notice</span>${this.icon(this._rsOpen.why ? "chevU" : "chevD")}</button>
      <div class="rs-sec" id="rs-why" ${this._rsOpen.why ? "" : "hidden"}>
        <p class="re-hint">Things many people notice in this area. These are starting points, not a diagnosis. Only a professional can tell you what is going on for you.</p>
        ${conds.map(c => `
          <button class="region-issue" data-c="${c.id}">
            <div class="region-issue-name">${this.esc(c.name)}</div>
            <div class="region-issue-blurb">${this.esc(c.blurb)}</div>
          </button>`).join("") || `<p class="home-list-empty">Nothing listed for this area.</p>`}
      </div>
      <button class="re-more-toggle rs-toggle" data-sec="ex" aria-expanded="${!!this._rsOpen.ex}">${this.icon("book")}<span>Exercises for this ${own.length ? "muscle" : "area"} (${exs.length})</span>${this.icon(this._rsOpen.ex ? "chevU" : "chevD")}</button>
      <div class="rs-sec" id="rs-ex" ${this._rsOpen.ex ? "" : "hidden"}>
        ${exs.slice(0, 5).map(ex => this.exItemHtml(ex)).join("")}
        ${exs.length > 5 ? `<button class="link-quiet rs-all" id="rs-all">See all ${exs.length} in Exercises</button>` : ""}
      </div>
      <button class="btn ghost big" id="rs-make-routine" style="margin-top:0.8rem">${this.icon("sparkle")} Make me a routine for this area</button>
    `);

    const body = document.getElementById("modal-body");
    body.querySelectorAll(".rs-toggle").forEach(t => t.onclick = () => {
      const k = t.dataset.sec, open = !this._rsOpen[k];
      this._rsOpen[k] = open;
      body.querySelector("#rs-" + k).hidden = !open;
      t.setAttribute("aria-expanded", open);
      t.lastElementChild.outerHTML = this.icon(open ? "chevU" : "chevD");
    });
    const all = body.querySelector("#rs-all");
    if (all) all.onclick = () => {
      this._lib.region = regionId;
      this._lib.muscle = own.length ? muscle : "";
      this.closeModal();
      this.showPage("library");
    };
    body.querySelectorAll("#rs-pain .pain-num").forEach(b => b.onclick = () => {
      body.querySelectorAll("#rs-pain .pain-num").forEach(x => { x.classList.remove("on"); x.style.background = ""; });
      b.classList.add("on");
      const p = Number(b.dataset.p);
      b.style.background = p <= 3 ? "var(--accent)" : p <= 6 ? "var(--yellow)" : "var(--red)";
      painVal = p;
      body.querySelector("#rs-word").textContent = p + " out of 10: " + WORDS[p].toLowerCase();
      body.querySelector("#rs-log").disabled = false;
      // the heart note only appears once someone says their chest actually hurts
      const chest = body.querySelector("#rs-chest");
      if (chest) chest.style.display = p >= 1 ? "" : "none";
    });
    body.querySelectorAll("[data-feel]").forEach(b => b.onclick = () => {
      const k = b.dataset.feel, on = !feel.has(k);
      if (on) feel.add(k); else feel.delete(k);
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
      body.querySelector("#rs-numb").hidden = !feel.has("tingling");
    });
    body.querySelector("#rs-numb-help").onclick = () => this.openHelpSheet();
    body.querySelector("#rs-log").onclick = () => {
      const entry = {
        date: new Date().toISOString(), region: zoneId, label: label || r.name,
        pain: painVal, note: body.querySelector("#rs-note").value.trim()
      };
      if (mus) entry.muscle = muscle;
      if (feel.size) entry.feel = [...feel];
      this.state.bodyLogs.push(entry);
      this.save(); this.closeModal(); this.refresh();
      if (painVal >= this.PAIN_HIGH) this.openPainCard(painVal, label || r.name);
      else this.toast("Saved. You can see it in Progress.");
    };
    body.querySelectorAll(".region-issue").forEach(n => n.onclick = () => this.openConditionSheet(n.dataset.c, regionId, label));
    body.querySelector("#rs-make-routine").onclick = () => {
      // prefer a template that targets this region, otherwise build from region's gentlest exercises
      // gym days are never the answer to "this area bothers me", and the neck gets its plain routine first
      const care = t => t.conditions.filter(c => c !== "strength-training" && c !== "conditioning");
      const prefer = { neck: "tpl-neck", knee: "tpl-knee" };
      const tpl = window.TEMPLATES.find(t => t.id === prefer[regionId]) ||
        window.TEMPLATES.find(t => care(t).some(c => this.condition(c).regions[0] === regionId)) ||
        window.TEMPLATES.find(t => care(t).some(c => this.condition(c).regions.includes(regionId)));
      let routine;
      if (tpl) routine = this.routineFromTemplate(tpl);
      else {
        routine = {
          id: this.uid(), name: r.name + (regionId === "chest" || regionId === "arms" ? " Routine" : " Care"), desc: "", onHome: true, archived: false,
          items: areaExs.slice().sort((a, b) => a.level - b.level).slice(0, 7).map(ex => ({
            exId: ex.id, sets: ex.dose.sets || 1, reps: ex.dose.reps || 0, hold: ex.dose.hold || 0,
            timeSec: ex.dose.timeSec || 0, perSide: !!ex.dose.perSide
          }))
        };
      }
      this.state.routines.push(routine);
      this.save();
      this.toast("Routine created");
      this.openRoutineEditor(routine.id);
    };
  };

  App.openConditionSheet = function (condId, regionId, backLabel) {
    const c = this.condition(condId);
    this.pushView("cond:" + condId, () => this.openConditionSheet(condId, regionId, backLabel));
    const exs = window.EXERCISES.filter(e => e.helps.includes(condId));
    const tpls = window.TEMPLATES.filter(t => t.conditions.includes(condId));
    this.openModal(c.name, `
      <p style="font-size:0.95rem;color:var(--muted);margin-bottom:1rem">${this.esc(c.blurb)}</p>
      <div class="exd-caution" style="margin-bottom:1rem">${this.icon("alert")}<span>This is general information, not a diagnosis. If pain is severe, worsening, or came from an injury, see a professional first.</span></div>
      <button class="link-quiet" id="cond-help" style="margin:-0.6rem 0 0.6rem">When to stop and get help</button>
      ${tpls.length ? `
        <div class="section-label" style="margin-top:0">Ready-made plan</div>
        ${tpls.map(t => `<button class="btn big" data-tpl="${t.id}" style="margin-bottom:0.5rem">${this.icon("sparkle")} Add “${this.esc(t.name)}” Routine</button>`).join("")}` : ""}
      <div class="section-label">Exercises often used (${exs.length})</div>
      ${exs.map(ex => this.exItemHtml(ex)).join("")}
    `);
    const body = document.getElementById("modal-body");
    body.querySelector("#cond-help").onclick = () => this.openHelpSheet();
    body.querySelectorAll("[data-tpl]").forEach(b => b.onclick = () => {
      const add = () => {
        const t = window.TEMPLATES.find(x => x.id === b.dataset.tpl);
        const routine = this.routineFromTemplate(t);
        this.state.routines.push(routine);
        this.save();
        this.toast("Routine added");
        this.openRoutineEditor(routine.id);
      };
      if (condId === "post-surgery") this.surgeryCheck(add); else add();
    });
  };
})();
