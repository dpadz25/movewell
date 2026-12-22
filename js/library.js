// MoveWell exercise library: browse, search, filter, exercise detail, custom exercise builder
(function () {
  App._lib = { q: "", region: "", muscle: "", type: "", equip: "", level: 0 };

  App.filteredExercises = function () {
    const f = this._lib;
    const q = f.q.toLowerCase();
    // a picked muscle narrows the list to the exercises that name it. With none, the whole area shows.
    const own = f.muscle ? window.exercisesForMuscle(f.muscle) : [];
    return window.EXERCISES.filter(ex => {
      // yoga poses stay hidden (even from All and search) unless the Yoga type filter is on
      if (ex.type === "yoga" && f.type !== "yoga") return false;
      if (own.length ? !own.includes(ex) : f.region && ex.region !== f.region) return false;
      if (f.type && ex.type !== f.type) return false;
      if (f.equip) {
        // an exercise also matches when one of its versions uses that equipment
        const gear = [ex.equipment].concat((ex.variations || []).map(v => v.equipment || []));
        if (!gear.some(list => list.includes(f.equip))) return false;
      }
      if (f.level && ex.level !== f.level) return false;
      return true;
    });
  };

  // ---------- search that also finds versions ----------
  const words = str => String(str || "").toLowerCase().replace(/['\u2019]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
  const squash = str => words(str).join("");
  // every word, plus each neighbouring pair joined, so "push down" and "pushdown" find each other
  const haystack = str => { const w = words(str); return w.concat(w.slice(1).map((x, i) => w[i] + x)).join(" "); };

  // hidden nicknames (js/data/nicknames.js). The typed text must be the start of a nickname,
  // so a short common word like "curl" does not drag in unrelated exercises.
  // returns 0 for the whole nickname, 2 for the start of one, null for no match
  const nicknameRank = (id, typed) => {
    const trim = x => x.replace(/s$/, "");
    let best = null;
    ((window.NICKNAMES || {})[id] || []).forEach(n => {
      const nick = squash(n);
      if (trim(nick) === trim(typed)) best = 0;
      else if (best === null && typed.length >= 6 && nick.startsWith(typed)) best = 2;
    });
    return best;
  };

  // returns rows of { ex, v }: v is set when the row is one version of that exercise.
  // With nothing typed, it is simply every exercise, no versions.
  App.searchExercises = function (list, query) {
    const q = words(query);
    if (!q.length) return list.map(ex => ({ ex }));
    // a typed plural also finds the singular name ("heel raises" finds "Heel Raise")
    const inHay = (hay, w) => hay.includes(w) || (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") && hay.includes(w.slice(0, -1)));
    const has = hay => q.every(w => inHay(hay, w));
    const rank = name => squash(name) === q.join("") ? 0 : has(haystack(name)) ? 1 : 2;
    // a version that is also its own exercise (Preacher Curl) is only listed once
    const taken = new Set(window.EXERCISES.map(ex => squash(ex.name)));
    const rows = [];
    list.forEach(ex => {
      const versions = ex.variations || [];
      const gear = ex.muscles + " " + ex.equipment.map(x => this.equip(x).name).join(" ");
      const versionGear = versions.map(v => (v.equipment || []).map(x => this.equip(x).name).join(" ")).join(" ");
      const all = [ex.name, gear, this.region(ex.region).name, this.typeMeta(ex.type).name, ex.alias || "",
        ex.helps.map(h => this.condition(h).name + " " + (this.condition(h).aka || "")).join(" "),
        versions.map(v => v.name).join(" "), versionGear].join(" ");
      const nick = nicknameRank(ex.id, q.join(""));
      const found = has(haystack(all));
      if (found || nick !== null) rows.push({ ex, rank: Math.min(found ? rank(ex.name) : 2, nick === null ? 2 : nick) });
      versions.forEach(v => {
        if (taken.has(squash(v.name))) return;
        const vNick = nicknameRank(ex.id + "|" + v.name, q.join(""));
        // otherwise at least one typed word has to be about the version itself
        const own = haystack(v.name);
        const ownGear = (v.equipment || []).map(x => this.equip(x).name).join(" ");
        const found = q.some(w => inHay(own, w)) && has(haystack(v.name + " " + ex.name + " " + gear + " " + ownGear));
        if (!found && vNick === null) return;
        const named = found ? Math.min(rank(v.name), rank(v.name + " " + ex.name)) : 2;
        rows.push({ ex, v, rank: vNick === null ? named : Math.min(named, vNick) });
      });
    });
    // full exercises come before versions on a tie; otherwise the usual order is kept
    return rows.sort((x, y) => x.rank - y.rank || !!x.v - !!y.v);
  };

  // a new routine entry, optionally for one version of the exercise
  App.newRoutineItem = function (ex, variant) {
    const d = ex.dose;
    const item = { exId: ex.id, sets: d.sets || 1, reps: d.reps || 0, hold: d.hold || 0, timeSec: d.timeSec || 0, perSide: !!d.perSide };
    if (variant) {
      item.variant = variant;
      if (this.isOneSided(variant)) item.perSide = true;
    }
    return item;
  };
  App.isOneSided = name => /\b(single|one)[ -](arm|leg|side)\b/i.test(name || "");

  // body areas that come in a left and a right
  const PAIRED = ["shoulder", "arms", "elbow", "wrist", "hip", "knee", "ankle-foot"];
  // these can be narrowed to a side, but "the middle or both" is a fine answer too
  const SPLIT = ["neck", "chest", "upper-back", "lower-back", "core"];
  const LEVELS = { 1: "Gentle", 2: "Moderate", 3: "Advanced" };
  const COMMON_EQUIP = ["none", "band", "dumbbell", "chair", "wall", "towel", "machine", "barbell"];
  const DEFAULT_LIB = () => ({ q: "", region: "", muscle: "", type: "", equip: "", level: 0 });

  // what the "Selected" bar and "Log how it feels" use: a side-aware zone key and a label
  App.libSelection = function () {
    const u = this._libUi, f = this._lib;
    if (u.zone) return u.zone;
    if (!f.region) return null;
    const r = this.region(f.region);
    const paired = PAIRED.includes(f.region);
    if (paired && !u.side) return { region: f.region, zone: null, label: r.name, needSide: true };
    if ((paired || SPLIT.includes(f.region)) && u.side && u.side !== "both") {
      const side = u.side === "left" ? "Left" : "Right";
      return { region: f.region, zone: f.region + "-" + u.side, label: side + " " + r.name };
    }
    return { region: f.region, zone: f.region, label: (paired ? "Both sides, " : "") + r.name };
  };

  const muscleName = k => window.BODY_MUSCLES[k][0];
  // "Left back of thigh" already says it, so do not repeat "Back of thigh" beside it
  const repeats = (label, k) => label.toLowerCase().endsWith(muscleName(k).toLowerCase());
  // the "Pick the exact muscle" list for the area that is selected, on the map or from the list
  App.muscleListHtml = function () {
    const u = this._libUi, f = this._lib, z = u.zone, onMap = u.mapOn;
    if (!f.region || (PAIRED.includes(f.region) && !z && !u.side)) return "";
    const spots = onMap ? (z ? [[z.view, z.base]] : []) : this.bmRegionSpots(f.region);
    const rows = [[], []], used = new Set();
    spots.forEach(([view, base]) => this.bmSpotMuscles({ view, base }).forEach((keys, deep) => keys.forEach(k => {
      if (used.has(k)) return;
      used.add(k); rows[deep].push([k, view, base]);
    })));
    const near = onMap ? (z && this.bmNear(z) ? [this.bmNear(z)] : []) : spots.filter(([v, b]) => b === "tail");
    if (!used.size && !near.length) return "";
    const picked = z && z.muscle;
    const btn = ([k, view, base]) => { const m = window.BODY_MUSCLES[k];
      return `<button class="mus-btn ${picked === k ? "on" : ""}" data-mus="${k}" data-spot="${view}|${base}" aria-pressed="${picked === k}"><span>${this.esc(m[0])}</span><small>${this.esc(m[1])}</small></button>`; };
    const group = (title, list) => list.length ? `<h4>${title}</h4><div class="mus-grid">${list.map(btn).join("")}</div>` : "";
    return `
      <div class="mus-list">
        ${used.size ? `<h3>Pick the exact muscle</h3>
        <button class="mus-btn mus-all ${picked ? "" : "on"}" data-mus="" aria-pressed="${!picked}"><span>All over, or not sure</span></button>` : ""}
        ${group("Near the surface", rows[0])}${group("Deeper down", rows[1])}
        ${near.length ? `<h4>Close by</h4><div class="mus-grid">${near.map(([v, b]) => { const s = this.bmSpot(v, b, ""), on = !!z && z.base === b;
          return `<button class="mus-btn ${on ? "on" : ""}" data-near="${v}|${b}" aria-pressed="${on}"><span>${this.esc(s.label.replace(", both sides", ""))}</span></button>`; }).join("")}</div>` : ""}
      </div>`;
  };
  // what the picked muscle is, and whether any exercise names it
  App.muscleInfoHtml = function () {
    const z = this._libUi.zone, k = z && z.muscle; if (!k) return "";
    const m = window.BODY_MUSCLES[k], n = window.exercisesForMuscle(k).length;
    return `
      <div class="mus-info">
        <strong>${this.esc(m[0])}</strong> <span class="anat">(${this.esc(m[1])})</span>
        <p>${this.esc(m[2])}</p>
        <p>${n ? `${n} exercise${n === 1 ? " uses" : "s use"} this. See the list below.` : "No exercise names this one yet, so the list below is for the whole area."}</p>
        ${this.wantsRehab() ? `<p class="mus-fine">This is where you feel it, not what is causing it.</p>` : ""}
      </div>`;
  };

  App.renderLibrary = function () {
    const f = this._lib;
    const u = this._libUi = this._libUi || { areaOpen: false, filtersOpen: false, mapOn: false, view: "front", side: "", zone: null, moreEquip: false };
    if (u.view !== "back") u.view = "front"; // Home can open the map before this screen has been set up
    // an area picked from the written list also shows on the map
    if (u.mapOn && f.region && !u.zone) {
      const spots = this.bmRegionSpots(f.region), s = spots.find(([v, b]) => this.bmSpot(v, b, "").zone === f.region) || spots[0];
      if (s) u.zone = this.bmSpot(s[0], s[1], this.bmHasSides(s[1]) && u.side !== "both" ? u.side : "");
    }
    const list = this.searchExercises(this.filteredExercises(), f.q);
    const filterCount = (f.type ? 1 : 0) + (f.equip ? 1 : 0) + (f.level ? 1 : 0);
    const sel = this.libSelection();
    const opt = (group, value, label, on) =>
      `<button class="opt-btn ${on ? "on" : ""}" data-g="${group}" data-v="${value}" aria-pressed="${on}">${label}</button>`;

    // removable chips for everything that is narrowing the list
    const chips = [];
    if (f.region) chips.push(["region", sel ? sel.label : this.region(f.region).name]);
    if (f.muscle && !(sel && repeats(sel.label, f.muscle))) chips.push(["muscle", muscleName(f.muscle)]);
    if (f.type) chips.push(["type", this.typeMeta(f.type).name]);
    if (f.equip) chips.push(["equip", this.equip(f.equip).name]);
    if (f.level) chips.push(["level", LEVELS[f.level]]);

    const equipShown = u.moreEquip ? window.EQUIPMENT : window.EQUIPMENT.filter(q => COMMON_EQUIP.includes(q.id) || q.id === f.equip);
    const paired = f.region && PAIRED.includes(f.region);
    const front = u.view !== "back";
    const flat = this.bodyMapFailed() || u.flatMap, close = u.mapOn && !flat && u.zone;
    // left, right or both, for places that have sides
    const sided = u.mapOn ? u.zone && this.bmHasSides(u.zone.base) : f.region && (paired || SPLIT.includes(f.region));
    const middle = u.mapOn ? u.zone && this.bmIsSplit(u.zone.base) : SPLIT.includes(f.region);
    const sideNow = u.mapOn && u.zone ? u.zone.side || "both" : u.side || (middle ? "both" : "");
    const sidePick = !sided ? "" : `
          <div class="lib-side">
            <div class="lib-side-q">Which side?</div>
            <div class="opt-grid three">
              ${opt("side", "left", "Left", sideNow === "left")}
              ${opt("side", "right", "Right", sideNow === "right")}
              ${opt("side", "both", middle ? "Middle or both" : "Both", sideNow === "both")}
            </div>
          </div>`;

    const areaPanel = `
      <section class="lib-panel" aria-label="Find by body area">
        <div class="lib-panel-head">
          <h2>Pick an area</h2>
          <label class="lib-switch">Body map
            <span class="switch"><input type="checkbox" id="lib-map" ${u.mapOn ? "checked" : ""}><span class="slider"></span></span>
          </label>
        </div>
        ${u.mapOn ? `
          <div class="seg ${flat ? "" : "seg3"}" role="tablist">
            <button role="tab" class="${front ? "on" : ""}" aria-selected="${front}" data-view="front">Front</button>
            ${flat ? "" : `<button role="tab" aria-selected="false" data-view="side">Side</button>`}
            <button role="tab" class="${!front ? "on" : ""}" aria-selected="${!front}" data-view="back">Back</button>
          </div>
          <p class="lib-map-hint">${close ? (this.bmSpotMuscles(u.zone).flat().length ? "Tap a muscle, or pick one below." : "Tap another spot, or go back to the whole body.") : this.wantsRehab() ? "Tap an area to focus on. Left and right are separate." : "Tap an area to see exercises for it."}</p>
          <div class="lib-map">
            <div class="lib-map-caps"><span>${front ? "Your right" : "Your left"}</span><span>${front ? "Your left" : "Your right"}</span></div>
            ${flat ? this.bmSvg(u.view, u.zone ? u.zone.zone + "|" + u.zone.label : null) : `<div class="b3-stage b3-map ${close ? "close" : ""}"><div class="b3-slot" id="lib-map3d"><p class="b3-wait">Loading the body...</p></div>
              ${close ? `<button class="b3-whole" id="lib-whole">${this.icon("arrowLeft")}Whole body</button>` : ""}</div>
            ${close ? "" : `<p class="b3-hint">Drag sideways to turn</p>`}`}
          </div>` : `
          <div class="opt-grid two">
            ${window.REGIONS.map(r => opt("region", r.id, this.esc(r.name), f.region === r.id)).join("")}
          </div>
          ${sidePick}`}
        ${sel ? `
          <div class="lib-sel">
            <div class="lib-sel-text"><div class="lib-sel-k">Selected</div><div class="lib-sel-v">${this.esc(sel.label)}</div>${u.zone && u.zone.muscle && !repeats(sel.label, u.zone.muscle) ? `<div class="lib-sel-m">${this.esc(muscleName(u.zone.muscle))}</div>` : ""}</div>
            ${this.wantsRehab() ? `<button class="lib-sel-btn" id="lib-log" ${sel.needSide ? "disabled" : ""}>${sel.needSide ? "Pick a side" : "Log how it feels"}</button>` : ""}
          </div>` : ""}
        ${this.muscleInfoHtml()}
        ${this.muscleListHtml()}
        ${u.mapOn ? sidePick : ""}
        <button class="lib-relax" id="lib-relax">${this.icon("sparkle")}<span>Feeling tense? Try a calm-down exercise</span>${this.icon("chevR")}</button>
      </section>`;

    const filterPanel = `
      <section class="lib-panel" aria-label="Filters">
        <div class="lib-group"><div class="lib-group-t">Kind of movement</div>
          <div class="opt-grid ${this.state.profile.textSize === "huge" ? "two" : "three"}">
            ${opt("type", "", "Any", !f.type)}
            ${window.EX_TYPES.map(t => opt("type", t.id, t.name, f.type === t.id)).join("")}
          </div></div>
        <div class="lib-group"><div class="lib-group-t">How hard</div>
          <div class="opt-grid two">
            ${opt("level", 0, "Any", !f.level)}
            ${[1, 2, 3].map(l => opt("level", l, LEVELS[l], f.level === l)).join("")}
          </div></div>
        <div class="lib-group"><div class="lib-group-t">Equipment</div>
          <div class="opt-grid two">
            ${opt("equip", "", "Any", !f.equip)}
            ${equipShown.map(q => opt("equip", q.id, this.esc(q.name), f.equip === q.id)).join("")}
          </div>
          <button class="lib-more" id="lib-more">${u.moreEquip ? "Show less" : "More equipment"}</button>
        </div>
        ${filterCount ? `<button class="lib-clear" id="lib-clear-f">Clear filters</button>` : ""}
      </section>`;

    document.getElementById("library-scroll").innerHTML = `
      <div class="page-title">Exercises</div>
      <div class="search-wrap">
        <span class="search-icon">${this.icon("search")}</span>
        <input type="text" id="lib-search" placeholder="Search, like knee or stretch" aria-label="Search exercises" value="${this.esc(f.q)}">
      </div>
      <div class="lib-toggles">
        <button class="lib-pill ${u.areaOpen ? "open" : ""} ${f.region ? "has" : ""}" id="lib-area-toggle" aria-expanded="${u.areaOpen}">
          ${this.icon("person")}<span>Body area</span>${f.region ? `<span class="lib-badge">1</span>` : ""}
        </button>
        <button class="lib-pill ${u.filtersOpen ? "open" : ""} ${filterCount ? "has" : ""}" id="lib-filter-toggle" aria-expanded="${u.filtersOpen}">
          ${this.icon("sliders")}<span>Filters</span>${filterCount ? `<span class="lib-badge">${filterCount}</span>` : ""}
        </button>
      </div>
      ${chips.length ? `<div class="lib-chips">${chips.map(c => `<button class="lib-chip" data-k="${c[0]}" aria-label="Remove ${this.esc(c[1])}">${this.esc(c[1])}${this.icon("close")}</button>`).join("")}</div>` : ""}
      ${u.areaOpen ? areaPanel : ""}
      ${u.filtersOpen ? filterPanel : ""}
      <div class="lib-list-head">
        <div class="filter-count">${this.libCountText(list.length, f.q)}</div>
        <button class="lib-create" id="lib-create">${this.icon("plus")} Make your own</button>
      </div>
      <div class="ex-grid" id="lib-list">${list.map(x => this.exItemHtml(x.ex, x.v)).join("") || `<div class="empty-state"><div class="empty-icon">${this.icon("search")}</div><p>Nothing matches those choices.<br>Try removing one of them.</p></div>`}</div>
    `;

    const scroll = document.getElementById("library-scroll");
    const $ = (sel) => scroll.querySelector(sel);
    const rerender = () => this.refresh();
    // the one place that changes the picked spot, so the area and muscle filters always match it
    const setSpot = z => { u.zone = z; f.region = z ? z.region : ""; f.muscle = (z && z.muscle) || ""; };
    // after a pick, keep the body and the Selected bar on screen together
    const showBody = () => {
      const box = document.getElementById("library-scroll"), top = box.querySelector(u.mapOn ? ".lib-panel .seg" : ".lib-sel");
      if (top) box.scrollTop += top.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
    };
    $("#lib-create").onclick = () => this.openExerciseBuilder();
    const search = $("#lib-search");
    search.oninput = () => { f.q = search.value; this.renderLibraryListOnly(); };
    $("#lib-area-toggle").onclick = () => { u.areaOpen = !u.areaOpen; rerender(); };
    $("#lib-filter-toggle").onclick = () => { u.filtersOpen = !u.filtersOpen; rerender(); };
    scroll.querySelectorAll(".lib-chip").forEach(ch => ch.onclick = () => {
      const k = ch.dataset.k;
      if (k === "region") { setSpot(null); u.side = ""; }
      else if (k === "muscle") { const r = f.region; setSpot(u.mapOn && u.zone ? Object.assign({}, u.zone, { muscle: "" }) : null); f.region = r; }
      else f[k] = k === "level" ? 0 : "";
      rerender();
    });
    scroll.querySelectorAll(".opt-btn").forEach(b => b.onclick = () => {
      const g = b.dataset.g, v = b.dataset.v;
      if (g === "region") { const r = f.region === v ? "" : v; setSpot(null); f.region = r; u.side = ""; }
      else if (g === "side") {
        u.side = v;
        if (u.zone) setSpot(Object.assign(this.bmSpot(u.zone.view, u.zone.base, v === "both" || !this.bmHasSides(u.zone.base) ? "" : v), { muscle: u.zone.muscle }));
      }
      else if (g === "level") f.level = Number(v);
      else f[g] = v;
      rerender();
    });
    const map = $("#lib-map");
    if (map) map.onchange = () => { u.mapOn = map.checked; u.zone = null; f.muscle = ""; u.flatMap = false; u.turnTo = true; rerender(); };
    scroll.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
      const v = b.dataset.view;
      if (this._turnMap && !flat) { this._turnMap(v); return; } // 3D just turns, and keeps the picked spot
      if (v === "side") return;
      u.view = v; u.zone = null; f.muscle = ""; u.turnTo = true; rerender();
    });
    scroll.querySelectorAll(".lib-map .bm-zone").forEach(z => z.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); z.onclick(); }
    });
    // z: a place from bmSpot. muscle: what was under the finger, if anything.
    const pickSpot = (z, muscle) => {
      const now = u.zone, mine = now ? this.bmSpotMuscles(now).flat() : [];
      // already close up: a tap on one of this area's muscles picks it, and a second tap lets go
      if (muscle && mine.includes(muscle) && (!now.side || !z.side || z.side === now.side)) setSpot(Object.assign({}, now, { muscle: now.muscle === muscle ? "" : muscle }));
      else if (now && now.zone === z.zone && now.label === z.label) { if (muscle) return; setSpot(null); }
      else setSpot(z);
      rerender(); showBody();
    };
    scroll.querySelectorAll(".lib-map .bm-zone").forEach(z => z.onclick = () => pickSpot(this.bmSpot(u.view, z.dataset.base, z.dataset.side)));
    const refocus = sel => { const el = document.querySelector("#library-scroll " + sel); if (el) el.focus({ preventScroll: true }); };
    scroll.querySelectorAll("[data-mus]").forEach(b => b.onclick = () => {
      const k = b.dataset.mus;
      if (u.mapOn) setSpot(Object.assign({}, u.zone, { muscle: k }));
      else if (!k) { const r = f.region; setSpot(null); f.region = r; }
      else {
        // from the written list, the muscle decides the exact place. The area button stays as picked.
        const r = f.region, [view, base] = b.dataset.spot.split("|");
        setSpot(Object.assign(this.bmSpot(view, base, !this.bmHasSides(base) || u.side === "both" ? "" : u.side), { muscle: k }));
        f.region = r;
      }
      rerender(); showBody(); refocus(`[data-mus="${k}"]`);
    });
    scroll.querySelectorAll("[data-near]").forEach(b => b.onclick = () => {
      const [view, base] = b.dataset.near.split("|"), r = f.region;
      setSpot(this.bmSpot(view, base, this.bmHasSides(base) && u.zone ? u.zone.side : ""));
      if (!u.mapOn) f.region = r;
      rerender(); showBody();
    });
    const whole = $("#lib-whole");
    if (whole) whole.onclick = () => { setSpot(null); rerender(); };
    this._turnMap = null;
    const map3d = $("#lib-map3d");
    if (map3d) {
      const caps = $(".lib-map-caps"), turnTo = u.turnTo;
      u.turnTo = false;
      this.mountBodyMap(map3d, {
        view: u.view, turnTo, hurt: this.bmHurtSet(),
        spot: u.zone, onPick: pickSpot,
        onReady: turn => { this._turnMap = turn; },
        // the side names and the Front and Back buttons follow the body as it turns
        onTurn: (v) => {
          const flatOn = v === "front" || v === "back";
          caps.style.visibility = flatOn && !u.zone ? "" : "hidden";
          if (flatOn) { u.view = v; caps.children[0].textContent = v === "front" ? "Your right" : "Your left"; caps.children[1].textContent = v === "front" ? "Your left" : "Your right"; }
          scroll.querySelectorAll(".seg [data-view]").forEach(b => { const on = b.dataset.view === v; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
        },
        // no signal, or a phone that can't draw it: use the flat map
        onFail: () => { u.flatMap = true; rerender(); }
      });
    }
    const log = $("#lib-log");
    if (log) log.onclick = () => {
      const s = this.libSelection();
      if (!s || s.needSide) return;
      this.openRegionSheet(s.region, s.zone, s.label, s.muscles || "", s.muscle || "");
    };
    const relax = $("#lib-relax");
    if (relax) relax.onclick = () => this.openRelaxSheet();
    const more = $("#lib-more");
    if (more) more.onclick = () => { u.moreEquip = !u.moreEquip; rerender(); };
    const clearF = $("#lib-clear-f");
    if (clearF) clearF.onclick = () => { f.type = ""; f.equip = ""; f.level = 0; rerender(); };
  };

  // re-render just count + list (keeps keyboard focus while typing in search)
  App.renderLibraryListOnly = function () {
    const scroll = document.getElementById("library-scroll");
    const list = this.searchExercises(this.filteredExercises(), this._lib.q);
    const count = scroll.querySelector(".filter-count");
    if (count) count.textContent = this.libCountText(list.length, this._lib.q);
    const box = scroll.querySelector("#lib-list");
    if (box) box.innerHTML = list.map(x => this.exItemHtml(x.ex, x.v)).join("") ||
      `<div class="empty-state"><div class="empty-icon">${this.icon("search")}</div><p>Nothing matches.</p></div>`;
  };

  // open the Exercises tab with the body map showing (used by Home and older links)
  App.openBodyArea = function () {
    this._libUi = Object.assign(this._libUi || {}, { areaOpen: true, mapOn: true });
    this.showPage("library");
  };

  // typed searches can list versions too, so call them results rather than exercises
  App.libCountText = function (n, q) {
    const word = String(q || "").trim() ? "result" : "exercise";
    return `${n} ${word}${n === 1 ? "" : "s"}`;
  };

  App.exItemHtml = function (ex, v) {
    const t = this.typeMeta(ex.type);
    const r = this.region(ex.region);
    const levelNames = { 1: "Gentle", 2: "Moderate", 3: "Advanced" };
    if (v) return `
      <div class="ex-item" onclick="App.openExerciseDetail('${ex.id}', { variant: ${ex.variations.indexOf(v)} })">
        <div class="ex-item-icon tile ${r.color || ""}">${this.icon(r.icon)}</div>
        <div class="ex-item-info">
          <div class="ex-item-name">${this.esc(v.name)}</div>
          <div class="ex-item-version">Version of ${this.esc(ex.name)}</div>
        </div>
        <div class="ex-item-chev">${this.icon("chevR")}</div>
      </div>`;
    return `
      <div class="ex-item" onclick="App.openExerciseDetail('${ex.id}')">
        <div class="ex-item-icon tile ${r.color || ""}">${this.icon(r.icon)}</div>
        <div class="ex-item-info">
          <div class="ex-item-name">${this.esc(ex.name)}</div>
          <div class="ex-item-meta">
            ${ex.custom ? `<span class="tag pink">${this.icon("pencil")} Custom</span>` : ""}
            <span class="tag ${t.color}">${t.name}</span>
            <span class="tag">${r.name}</span>
            <span class="tag">${levelNames[ex.level]}</span>
            ${ex.equipment.includes("none") ? `<span class="tag">${this.icon("bodyweight")} No equipment</span>` : ex.equipment.slice(0, 2).map(q => `<span class="tag">${this.icon(this.equip(q).icon)} ${this.equip(q).name}</span>`).join("")}
            ${(ex.variations && ex.variations.length) ? `<span class="tag blue">${ex.variations.length} variation${ex.variations.length === 1 ? "" : "s"}</span>` : ""}
          </div>
        </div>
        <div class="ex-item-chev">${this.icon("chevR")}</div>
      </div>`;
  };

  // annotate everyday muscle names with their anatomical names
  App.muscleDetail = function (str) {
    return String(str || "").split(/,\s*/).map(part => {
      if (part.includes("(")) return this.esc(part);
      const anat = window.MUSCLE_MAP[part.toLowerCase().trim()];
      return anat ? `${this.esc(part)} <span class="anat">(${this.esc(anat)})</span>` : this.esc(part);
    }).join(", ");
  };

  // equipment a version needs, falling back to the exercise it belongs to
  App.versionGear = (ex, v) => (v && v.equipment) || (ex && ex.equipment) || [];
  App.gearText = function (ids) {
    const list = (ids || []).filter(q => q !== "none");
    return list.length ? "Needs: " + list.map(q => this.equip(q).name).join(", ") : "No equipment needed";
  };

  // the screen leads with the essentials; longer reading folds away until tapped
  App.openExerciseDetail = function (id, opts) {
    const ex = this.ex(id);
    if (!ex) return;
    opts = opts || {};
    opts.open = opts.open || {}; // which folded sections are open, kept when coming back
    const v = opts.variant != null ? (ex.variations || [])[opts.variant] : null;
    const name = v ? v.name : ex.name;
    this.pushView("exd:" + id + (v ? ":v" + opts.variant : "") + (opts.hideAdd ? ":h" : ""), () => this.openExerciseDetail(id, opts));
    const levelNames = { 1: "Gentle", 2: "Moderate", 3: "Advanced" };
    const yt = "https://www.youtube.com/results?search_query=" + encodeURIComponent(name + " exercise how to");
    // a version with its own caution shows that one up front; the exercise's caution moves in with the steps
    const caution = (v && v.caution) || ex.caution;
    const alsoCaution = v && v.caution ? ex.caution : "";
    const careBox = text => `<div class="exd-caution">${this.icon("alert")}<span><strong>Take care:</strong> ${this.esc(text)}</span></div>`;
    const fold = (key, title, inner) => !inner ? "" : `
      <details class="exd-fold" data-fold="${key}" ${opts.open[key] ? "open" : ""}>
        <summary><span>${title}</span>${this.icon("chevR")}</summary>
        <div class="exd-fold-body">${inner}</div>
      </details>`;

    const steps = ex.howTo && ex.howTo.length ? `<ol class="exd-steps">${ex.howTo.map(s => `<li>${this.esc(s)}</li>`).join("")}</ol>` : "";
    const howTo = (alsoCaution ? careBox(alsoCaution) : "") +
      (v && steps ? `<p class="exd-note">These steps are for the standard ${this.esc(ex.name)}.</p>` : "") + steps;

    const about = [
      ex.tips && ex.tips.length ? ex.tips.map(tip => `<div class="exd-tip">${this.icon("bulb")}<span>${this.esc(tip)}</span></div>`).join("") : "",
      ex.muscles ? `<div class="exd-block"><h3>Muscles worked</h3><div>${this.muscleDetail(ex.muscles)}</div></div>` : "",
      ex.position ? `<div class="exd-block"><h3>Starting position</h3><div>${this.esc(ex.position)}</div></div>` : "",
      `<div class="exd-block"><h3>Level</h3><div>${levelNames[ex.level] || ""} · ${this.esc(this.typeMeta(ex.type).name)}${ex.custom ? " · Custom" : ""}</div></div>`,
      ex.helps && ex.helps.length ? `<div class="exd-block"><h3>Often used for</h3><div class="chip-row">${ex.helps.map(h => `<span class="tag accent">${this.esc(this.condition(h).name)}</span>`).join("")}</div></div>` : ""
    ].join("");

    const versions = v ? "" : (ex.variations || []).map((x, i) => `
      <button type="button" class="exd-variation exd-version" data-i="${i}">
        <span class="exd-version-text"><strong>${this.esc(x.name)}</strong><span>${this.esc(x.note)}</span></span>${this.icon("chevR")}
      </button>`).join("");

    this.openModal(name, `
      ${v ? `<p class="exd-of">A version of ${this.esc(ex.name)}</p>
      ${v.note ? `<p class="exd-lead">${this.esc(v.note)}</p>` : ""}` : ""}
      ${caution ? careBox(caution) : ""}
      <div class="exd-amount">${this.doseText(v && this.isOneSided(name) ? Object.assign({}, ex.dose, { perSide: true }) : ex.dose)}</div>
      <div class="exd-gear">${this.esc(this.gearText(this.versionGear(ex, v)))}</div>
      <a class="video-link" href="${yt}" target="_blank" rel="noopener">${this.icon("video")} Watch a video</a>
      ${fold("how", "How to do it", howTo)}
      ${this.musclesCardHtml(ex)}
      ${fold("about", "Tips and muscles", about)}
      ${fold("versions", "Other versions (" + (ex.variations || []).length + ")", versions)}
      ${opts.hideAdd ? "" : `<button class="btn big grad" id="exd-add">${this.icon("plus")} Add to a Routine</button>`}
      ${ex.custom && !opts.hideAdd ? `
        <div class="btn-row" style="margin-top:0.6rem">
          <button class="btn secondary" id="exd-edit">${this.icon("pencil")} Edit</button>
          <button class="btn danger" id="exd-delete">${this.icon("trash")} Delete</button>
        </div>` : ""}
    `);
    const body = document.getElementById("modal-body");
    this.bindMusclesCard(body, ex);
    body.querySelectorAll(".exd-fold").forEach(d => d.ontoggle = () => { opts.open[d.dataset.fold] = d.open; });
    body.querySelectorAll(".exd-version").forEach(b => b.onclick = () =>
      this.openExerciseDetail(ex.id, { variant: Number(b.dataset.i), hideAdd: opts.hideAdd }));
    const add = body.querySelector("#exd-add");
    if (add) add.onclick = () => this.pickRoutineFor(ex.id, v ? v.name : "");
    const edit = body.querySelector("#exd-edit");
    if (edit) edit.onclick = () => this.openExerciseBuilder(ex.id);
    const del = body.querySelector("#exd-delete");
    if (del) del.onclick = () => {
      this.confirm("Delete this exercise?", "“" + ex.name + "” will be removed from your library and from any routines that use it. Past session history is kept.", () => {
        this.state.customExercises = this.state.customExercises.filter(x => x.id !== ex.id);
        this.state.routines.forEach(r => { r.items = r.items.filter(i => i.exId !== ex.id); });
        this.syncCustomExercises();
        this.save(); this.closeModal(); this.refresh();
        this.toast("Exercise deleted");
      }, "Delete");
    };
  };

  // ---------- CUSTOM EXERCISE BUILDER ----------
  // Build or edit a user-created exercise with every field the built-in ones have.
  App.openExerciseBuilder = function (editId) {
    this.pushView("builder:" + (editId || "new"), () => this.openExerciseBuilder(editId));
    const editing = editId ? this.ex(editId) : null;
    const d = editing ? JSON.parse(JSON.stringify(editing)) : {
      name: "", region: "", type: "strengthen", equipment: [], position: "", level: 2,
      muscles: "", helps: [], dose: { sets: 3, reps: 10, hold: 0, timeSec: 0, perSide: false },
      howTo: [], tips: [], caution: "", variations: []
    };
    d.dose = Object.assign({ sets: 3, reps: 10, hold: 0, timeSec: 0, perSide: false }, d.dose);
    const levelNames = { 1: "Gentle", 2: "Moderate", 3: "Advanced" };

    // how the exercise is measured: counted reps, a still hold, or a length of time
    let mode = d.dose.timeSec > 0 ? "time" : (d.dose.hold > 0 && (!d.dose.reps || d.dose.reps <= 1)) ? "hold" : "reps";
    let moreOpen = !!editing;
    const fmtVal = (k, v) => (k === "hold" || k === "timeSec") ? this.fmtDur(v) : v;
    const stepper = (label, k, step) => `
      <div class="stepper-row">
        <div class="stepper-label">${label}</div>
        <div class="stepper"><button data-k="${k}" data-d="-${step}" aria-label="Less">${this.icon("minus")}</button><span class="stepper-val" id="cb-${k}">${fmtVal(k, d.dose[k])}</span><button data-k="${k}" data-d="${step}" aria-label="More">${this.icon("plus")}</button></div>
      </div>`;

    this.openModal(editing ? "Edit exercise" : "Make your own exercise", `
      <div class="cb">
        <section class="cb-card">
          <label class="cb-q" for="cb-name">What is it called?</label>
          <input type="text" id="cb-name" value="${this.esc(d.name)}" placeholder="For example, Wall Push-Up" autocomplete="off">
        </section>
        <section class="cb-card">
          <div class="cb-q">Which part of the body?</div>
          <div class="opt-grid two" id="cb-region">
            ${window.REGIONS.map(r => `<button class="opt-btn ${d.region === r.id ? "on" : ""}" data-v="${r.id}" aria-pressed="${d.region === r.id}">${this.esc(r.name)}</button>`).join("")}
          </div>
        </section>
        <section class="cb-card">
          <div class="cb-q">How do you do it?</div>
          <div class="seg seg3" role="tablist" id="cb-mode">
            <button role="tab" data-m="reps" class="${mode === "reps" ? "on" : ""}">Count reps</button>
            <button role="tab" data-m="hold" class="${mode === "hold" ? "on" : ""}">Hold still</button>
            <button role="tab" data-m="time" class="${mode === "time" ? "on" : ""}">For a time</button>
          </div>
          <div id="cb-dose"></div>
          <div class="toggle-row">
            <div class="stepper-label">Do each side separately</div>
            <label class="switch"><input type="checkbox" id="cb-perside" ${d.dose.perSide ? "checked" : ""}><span class="slider"></span></label>
          </div>
        </section>

        <button class="re-more-toggle" id="cb-more" aria-expanded="${moreOpen}">${this.icon("note")}<span>More details (optional)</span><span id="cb-more-chev">${this.icon(moreOpen ? "chevU" : "chevD")}</span></button>
        <div class="cb-more" id="cb-more-body" ${moreOpen ? "" : "hidden"}>
          <label class="field-label" for="cb-howto">Steps, one per line</label>
          <textarea id="cb-howto" placeholder="Stand an arm's length from a wall.&#10;Lean in slowly.&#10;Push back to start.">${this.esc((d.howTo || []).join("\n"))}</textarea>
          <label class="field-label" for="cb-muscles">Muscles it works</label>
          <input type="text" id="cb-muscles" value="${this.esc(d.muscles)}" placeholder="For example, chest and shoulders">
          <label class="field-label" for="cb-position">Starting position</label>
          <input type="text" id="cb-position" value="${this.esc(d.position)}" placeholder="For example, standing at a wall">
          <div class="field-label">Kind of movement</div>
          <div class="chip-row" id="cb-type">${window.EX_TYPES.map(t => `<button class="chip ${d.type === t.id ? "on" : ""}" data-v="${t.id}">${t.name}</button>`).join("")}</div>
          <div class="field-label">How hard</div>
          <div class="opt-grid three" id="cb-level">${[1, 2, 3].map(l => `<button class="opt-btn ${d.level === l ? "on" : ""}" data-v="${l}">${levelNames[l]}</button>`).join("")}</div>
          <div class="field-label">Equipment (tap all that apply)</div>
          <div class="chip-row" id="cb-equip">${window.EQUIPMENT.map(q => `<button class="chip ${d.equipment.includes(q.id) ? "on" : ""}" data-v="${q.id}">${this.esc(q.name)}</button>`).join("")}</div>
          <label class="field-label" for="cb-tips">Helpful tips, one per line</label>
          <textarea id="cb-tips" placeholder="Keep your back straight." style="min-height:3.6rem">${this.esc((d.tips || []).join("\n"))}</textarea>
          <label class="field-label" for="cb-caution">Take care note</label>
          <input type="text" id="cb-caution" value="${this.esc(d.caution || "")}" placeholder="For example, stop if you feel sharp pain">
          <label class="field-label" for="cb-variations">Easier or harder versions, one per line as Name: how</label>
          <textarea id="cb-variations" placeholder="Counter Push-Up: Use a kitchen counter to make it easier." style="min-height:3.6rem">${this.esc((d.variations || []).map(v => v.name + ": " + v.note).join("\n"))}</textarea>
          <div class="field-label">Often used for</div>
          <div class="chip-row" id="cb-helps">${window.CONDITIONS.filter(c => !c.hidden || d.helps.includes(c.id)).sort((a, b) => (a.commonRank ?? 999) - (b.commonRank ?? 999)).map((c, i) => { const on = d.helps.includes(c.id), extra = i >= 8 && !on; return `<button class="chip ${on ? "on" : ""} ${extra ? "cb-extra" : ""}" ${extra ? "hidden" : ""} data-v="${c.id}">${this.esc(c.name)}</button>`; }).join("")}</div>
          <button type="button" class="link-quiet" id="cb-helps-more" aria-expanded="false">Show more</button>
        </div>
        <div class="cb-foot"><button class="btn big grad" id="cb-save">${editing ? "Save changes" : "Add to my exercises"}</button></div>
      </div>
    `);

    const body = document.getElementById("modal-body");
    const renderDose = () => {
      const box = body.querySelector("#cb-dose");
      box.innerHTML = stepper("Sets", "sets", 1) +
        (mode === "reps" ? stepper("Reps", "reps", 1) + stepper("Hold each rep (seconds)", "hold", 5)
          : mode === "hold" ? stepper("Hold for", "hold", 5)
          : stepper("Keep going for", "timeSec", 15));
      box.querySelectorAll(".stepper button").forEach(b => b.onclick = () => {
        const k = b.dataset.k, delta = Number(b.dataset.d);
        const mins = { sets: 1, reps: 1, hold: mode === "hold" ? 5 : 0, timeSec: 15 };
        d.dose[k] = Math.max(mins[k], (d.dose[k] || 0) + delta);
        box.querySelector("#cb-" + k).textContent = fmtVal(k, d.dose[k]);
      });
    };
    const setMode = (m) => {
      mode = m;
      if (m === "reps") { d.dose.timeSec = 0; if (!d.dose.reps || d.dose.reps < 2) d.dose.reps = 10; }
      if (m === "hold") { d.dose.timeSec = 0; d.dose.reps = 1; if (!d.dose.hold) d.dose.hold = 30; }
      if (m === "time") { d.dose.hold = 0; d.dose.reps = 0; if (!d.dose.timeSec) d.dose.timeSec = 60; }
      body.querySelectorAll("#cb-mode button").forEach(x => x.classList.toggle("on", x.dataset.m === m));
      renderDose();
    };
    setMode(mode);
    body.querySelectorAll("#cb-mode button").forEach(b => b.onclick = () => setMode(b.dataset.m));
    body.querySelector("#cb-more").onclick = () => {
      moreOpen = !moreOpen;
      body.querySelector("#cb-more-body").hidden = !moreOpen;
      body.querySelector("#cb-more").setAttribute("aria-expanded", moreOpen);
      body.querySelector("#cb-more-chev").innerHTML = this.icon(moreOpen ? "chevU" : "chevD");
    };
    // single-select groups
    const single = (id, key, isNum) => {
      body.querySelectorAll("#" + id + " [data-v]").forEach(ch => ch.onclick = () => {
        body.querySelectorAll("#" + id + " [data-v]").forEach(x => { x.classList.toggle("on", x === ch); x.setAttribute("aria-pressed", x === ch); });
        d[key] = isNum ? Number(ch.dataset.v) : ch.dataset.v;
      });
    };
    single("cb-region", "region");
    single("cb-type", "type");
    single("cb-level", "level", true);
    // multi-select chip groups
    body.querySelectorAll("#cb-equip .chip").forEach(ch => ch.onclick = () => {
      ch.classList.toggle("on");
      d.equipment = [...body.querySelectorAll("#cb-equip .chip.on")].map(x => x.dataset.v);
    });
    body.querySelectorAll("#cb-helps .chip").forEach(ch => ch.onclick = () => {
      ch.classList.toggle("on");
      d.helps = [...body.querySelectorAll("#cb-helps .chip.on")].map(x => x.dataset.v);
    });
    const helpsMore = body.querySelector("#cb-helps-more");
    helpsMore.onclick = () => {
      const open = helpsMore.getAttribute("aria-expanded") !== "true";
      body.querySelectorAll("#cb-helps .cb-extra").forEach(ch => { ch.hidden = !open && !ch.classList.contains("on"); });
      helpsMore.setAttribute("aria-expanded", open);
      helpsMore.textContent = open ? "Show fewer" : "Show more";
    };
    body.querySelector("#cb-perside").onchange = (e) => { d.dose.perSide = e.target.checked; };

    body.querySelector("#cb-save").onclick = () => {
      d.name = body.querySelector("#cb-name").value.trim();
      d.muscles = body.querySelector("#cb-muscles").value.trim();
      d.position = body.querySelector("#cb-position").value.trim();
      d.caution = body.querySelector("#cb-caution").value.trim();
      d.howTo = body.querySelector("#cb-howto").value.split("\n").map(x => x.trim()).filter(Boolean);
      d.tips = body.querySelector("#cb-tips").value.split("\n").map(x => x.trim()).filter(Boolean);
      d.variations = body.querySelector("#cb-variations").value.split("\n").map(x => x.trim()).filter(Boolean).map(line => {
        const i = line.indexOf(":");
        return i > 0 ? { name: line.slice(0, i).trim(), note: line.slice(i + 1).trim() } : { name: line, note: "" };
      });
      if (!d.name) { this.toast("Give your exercise a name first"); body.querySelector("#cb-name").focus(); return; }
      if (!d.region) { this.toast("Pick which part of the body it is for"); body.querySelector("#cb-region").scrollIntoView({ block: "center", behavior: "smooth" }); return; }
      if (d.equipment.length === 0) d.equipment = ["none"];
      d.custom = true;

      if (editing) {
        const idx = this.state.customExercises.findIndex(x => x.id === editId);
        if (idx >= 0) this.state.customExercises[idx] = d;
      } else {
        d.id = "custom-" + this.uid();
        this.state.customExercises.push(d);
      }
      this.syncCustomExercises();
      this.save();
      this.toast(editing ? "Exercise updated" : "Added to your library");
      this.refresh();
      // the builder step is done; back from the detail view should skip past it
      this._modalStack.pop();
      this.openExerciseDetail(d.id);
    };
  };

  // lists longer than this become one button that opens a searchable list
  App.MAX_VERSION_CHIPS = 6;
  App.versionButtonHtml = function (ex, current, id) {
    const n = (ex.variations || []).length;
    return `<button type="button" class="ver-btn" id="${id}">
      <span class="ver-btn-text"><strong>${this.esc(current || ex.name)}</strong><span>${n} versions</span></span>
      <span class="ver-btn-go">Change ${this.icon("chevR")}</span></button>`;
  };
  App.openVersionPicker = function (ex, current, onPick) {
    this.pushView("vpick:" + ex.id, () => this.openVersionPicker(ex, current, onPick));
    const all = [{ name: ex.name, value: "", note: "The standard one" }]
      .concat(ex.variations.map(v => Object.assign({ value: v.name }, v)));
    this.openModal("Pick a version", `
      <div class="search-wrap"><span class="search-icon">${this.icon("search")}</span><input type="text" id="ver-search" placeholder="Search versions" aria-label="Search versions"></div>
      <div id="ver-list"></div>
    `);
    const body = document.getElementById("modal-body");
    const render = q => {
      const typed = words(q);
      const rows = all.filter(v => {
        const nick = (window.NICKNAMES || {})[ex.id + "|" + v.name] || [];
        const hay = haystack([v.name, v.note, nick.join(" ")].join(" "));
        return typed.every(w => hay.includes(w));
      });
      const list = body.querySelector("#ver-list");
      list.innerHTML = rows.map(v => {
        const on = (current || "") === v.value;
        const extra = [v.equipment ? this.gearText(v.equipment) : "", v.caution ? "Take care" : ""].filter(Boolean).join(" · ");
        return `<button type="button" class="ver-row${on ? " on" : ""}" data-v="${this.esc(v.value)}" aria-pressed="${on}">
          <span class="ver-row-text"><strong>${this.esc(v.name)}</strong><span>${this.esc(v.note || "")}</span>${extra ? `<span class="ver-row-extra">${this.esc(extra)}</span>` : ""}</span>
          ${on ? this.icon("check") : ""}</button>`;
      }).join("") || `<p class="home-list-empty">No versions match.</p>`;
      list.querySelectorAll(".ver-row").forEach(b => b.onclick = () => onPick(b.dataset.v));
    };
    body.querySelector("#ver-search").oninput = e => render(e.target.value);
    render("");
  };

  // choose which routine to add an exercise to
  App.pickRoutineFor = function (exId, variant) {
    const ex = this.ex(exId);
    this.pushView("pickfor:" + exId + ":" + (variant || ""), () => this.pickRoutineFor(exId, variant));
    const routines = this.state.routines;
    this.openModal("Add “" + (variant || ex.name) + "” to…", `
      ${routines.length ? routines.map(r => `
        <div class="ex-item" data-r="${r.id}">
          <div class="ex-item-icon tile accent">${this.icon("clipboard")}</div>
          <div class="ex-item-info"><div class="ex-item-name">${this.esc(r.name)}</div>
          <div class="ex-item-meta"><span class="tag">${r.items.length} exercises</span></div></div>
          <div class="ex-item-chev">${this.icon("plus")}</div>
        </div>`).join("") : `<p style="color:var(--muted);margin-bottom:1rem">No routines yet. Create one first.</p>`}
      <button class="btn ghost big" id="pick-new-routine" style="margin-top:0.5rem">${this.icon("plus")} Create a New Routine</button>
    `);
    const body = document.getElementById("modal-body");
    body.querySelectorAll(".ex-item[data-r]").forEach(n => n.onclick = () => {
      const r = this.state.routines.find(x => x.id === n.dataset.r);
      r.items.push(this.newRoutineItem(ex, variant));
      this.save(); this.closeModal();
      this.toast("Added to " + r.name);
      this.refresh();
    });
    body.querySelector("#pick-new-routine").onclick = () => this.createBlankRoutine(exId, variant);
  };
})();
