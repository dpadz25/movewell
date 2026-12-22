// MoveWell core: state, storage, navigation, onboarding, home, settings
(function () {
  const STORE_KEY = "movewell-data-v1";
  const OB_DRAFT_KEY = "movewell-onboard-draft"; // answers so far, kept only until onboarding finishes

  window.App = {
    state: null,
    charts: {},

    // ---------- icons ----------
    icon(name, cls) {
      const body = window.ICONS[name] || window.ICONS.sparkle;
      return `<svg class="icn${cls ? " " + cls : ""}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
    },

    // ---------- storage ----------
    defaultState() {
      return {
        onboarded: false,
        profile: {
          name: "", textSize: "normal", conditions: [],
          sex: "", heightFt: 0, heightIn: 0, weightLb: 0,
          theme: "forest", dark: false,
          haptics: true,     // small vibration when tapping buttons
          restSec: 60,       // rest between sets, in seconds (Settings, or remembered from the rest screen)
          suggested: []      // ready-made routine ids onboarding recommended but did not add
        },
        routines: [],
        customExercises: [],
        logs: [],       // completed sessions
        // body-feel entries from the body map: {date, region, label, pain, note} and, only when picked,
        // muscle (a key in js/data/muscles.js) and feel (a list like ["achy"]). Older entries have neither.
        bodyLogs: [],
        bodyWeightLogs: [], // weigh-in history: {id, date, weightLb}
        plans: {},      // planned routines from the calendar: {"YYYY-MM-DD": routineId}
        safetyAck: false,  // has seen the safety note (onboarding sets this; older saves see it once on Home)
        lastBackup: 0,     // ms timestamp of the last saved backup file
        backupSnooze: 0    // ms timestamp until which the backup reminder stays hidden
      };
    },
    load() {
      try {
        const raw = localStorage.getItem(STORE_KEY);
        this.state = raw ? Object.assign(this.defaultState(), JSON.parse(raw)) : this.defaultState();
        this.state.profile = Object.assign(this.defaultState().profile, this.state.profile);
        if (!Array.isArray(this.state.customExercises)) this.state.customExercises = [];
        // older saves predate onboarding suggestions
        if (!Array.isArray(this.state.profile.suggested)) this.state.profile.suggested = [];
        // older saves predate the rest time setting (the timer was always 1 minute)
        const rs = Number(this.state.profile.restSec);
        this.state.profile.restSec = Number.isFinite(rs) && rs >= 15 && rs <= 600 ? Math.round(rs) : 60;
      } catch (e) {
        this.state = this.defaultState();
      }
      // older saves predate the Home/Library split, archiving, and warmups
      this.state.routines.forEach(r => {
        if (r.onHome === undefined) r.onHome = true;
        if (r.archived === undefined) r.archived = false;
        if (!Array.isArray(r.warmupItems)) r.warmupItems = [];
      });
      // older saves predate side-aware body-map regions (e.g. "hip-left" vs "hip"); the
      // side was already sitting in the free-text label, so recover it from there instead
      // of leaving old logs stuck highlighting both sides.
      if (Array.isArray(this.state.bodyLogs)) {
        this.state.bodyLogs.forEach(b => {
          if (!b.region || /-left$|-right$/.test(b.region)) return;
          const m = /^(Left|Right)\b/.exec(b.label || "");
          if (m) b.region = b.region + "-" + m[1].toLowerCase();
        });
      }
      // older saves use version names that have since been reworded
      this.state.routines.forEach(r => this.renameOldVersions((r.items || []).concat(r.warmupItems)));
      this.syncCustomExercises();
    },
    renameOldVersions(items) {
      // old "exercise|version" to where it lives now. No version means the main exercise.
      const moved = {
        "band-external-rotation|Isometric at Doorway": ["band-external-rotation", "Doorway Hold"],
        // duplicate versions that were removed, so saves point at the one exercise instead
        "upper-trap-stretch|Levator Scapulae Stretch": ["levator-stretch"],
        "levator-stretch|Armpit Sniffer": ["levator-stretch"],
        "calf-stretch-wall|Soleus Stretch": ["soleus-stretch"],
        "lying-head-lift|Head Nod": ["deep-neck-flexor-lift"]
      };
      items.forEach(it => {
        const now = it && moved[it.exId + "|" + it.variant];
        if (!now) return;
        it.exId = now[0];
        if (now[1]) it.variant = now[1];
        else delete it.variant;
      });
    },
    save() {
      // some browsers block saving (private windows, links opened inside other apps). The app
      // still has to work, so carry on and let Home explain it instead of stopping mid-tap.
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(this.state));
        this._saveFailed = false;
      } catch (e) { this._saveFailed = true; }
      return !this._saveFailed;
    },
    // saves a backup file and remembers when, so the Home reminder knows
    downloadBackup() {
      this.state.lastBackup = Date.now();
      this.save();
      const blob = new Blob([JSON.stringify(this.state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "movewell-backup-" + this.todayKey() + ".json";
      a.click();
      this.toast("Backup downloaded");
    },
    // one gentle notice at a time on Home: the safety note first, then a backup reminder
    homeNotice() {
      const s = this.state;
      if (this._saveFailed) return `
        <section class="home-notice card" id="home-nosave">
          <h2>Your progress is not being saved</h2>
          <p>This browser is not letting MoveWell save anything. Try opening the link in Safari or Chrome, and not in a private window.</p>
        </section>`;
      if (!s.safetyAck) return `
        <section class="home-notice card" id="home-safety">
          <h2>A quick safety note</h2>
          <p>MoveWell shares general exercises, not medical advice. Mild effort is normal. Stop for sharp pain, or if anything feels wrong. If available, ask your doctor or physical therapist before you begin.</p>
          <button class="btn" id="home-safety-ok">Got it</button>
        </section>`;
      const day = 86400000, now = Date.now();
      if (s.logs.length >= 3 && now - (s.lastBackup || 0) > 30 * day && now > (s.backupSnooze || 0)) return `
        <section class="home-notice card" id="home-backup">
          <h2>Save a backup</h2>
          <p>Your history is stored only on this device. Save a backup file now and then so you never lose it.</p>
          <div class="btn-row">
            <button class="btn" id="home-backup-save">Save backup</button>
            <button class="btn secondary" id="home-backup-later">Remind me later</button>
          </div>
        </section>`;
      return "";
    },
    uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },

    // merge user-created exercises into the live library
    syncCustomExercises() {
      window.EXERCISES = window.EXERCISES.filter(e => !e.custom);
      this.state.customExercises.forEach(ex => window.EXERCISES.push(ex));
    },

    // ---------- lookups ----------
    ex(id) { return window.EXERCISES.find(e => e.id === id); },
    // body-map zones store a side-aware key for paired parts (e.g. "hip-left"); strip
    // the suffix so region metadata (icon/name/color) still resolves for those entries.
    region(id) {
      const base = (id || "").replace(/-left$|-right$/, "");
      return window.REGIONS.find(r => r.id === base) || { id, name: id, icon: "core", color: "" };
    },
    condition(id) { return window.CONDITIONS.find(c => c.id === id) || { id, name: id, blurb: "" }; },
    equip(id) { return window.EQUIPMENT.find(q => q.id === id) || { id, name: id, icon: "bodyweight" }; },
    typeMeta(id) { return window.EX_TYPES.find(t => t.id === id) || { id, name: id, color: "" }; },
    routineTypeMeta(id) { return window.ROUTINE_TYPES.find(t => t.id === id) || { id, name: id, icon: "sparkle" }; },
    // a routine's type: the user's manual tag wins, otherwise the majority exercise type decides
    routineType(r) {
      if (r.kind) return r.kind;
      const map = { stretch: "stretching", strengthen: "strengthening", mobility: "mobility", "nerve-glide": "mobility", balance: "balance", lift: "gym", cardio: "cardio", yoga: "yoga", recovery: "recovery" };
      const counts = {};
      r.items.forEach(it => {
        const ex = this.ex(it.exId);
        if (!ex) return;
        const k = map[ex.type] || "mixed";
        counts[k] = (counts[k] || 0) + 1;
      });
      const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      const total = entries.reduce((n, e) => n + e[1], 0);
      if (!total) return "mixed";
      return entries[0][1] / total >= 0.6 ? entries[0][0] : "mixed";
    },

    esc(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    },

    doseText(d) {
      if (!d) return "";
      const parts = [];
      if (d.sets) parts.push(d.sets + (d.sets === 1 ? " set" : " sets"));
      if (d.timeSec) parts.push(this.fmtDur(d.timeSec));
      else if (d.reps && d.reps > 1) parts.push(d.reps + " reps");
      if (d.hold) parts.push("hold " + d.hold + "s");
      if (d.perSide) parts.push("each side");
      return parts.join(" × ").replace(/ × hold/, " · hold").replace(/ × each side/, " · each side");
    },
    fmtDur(sec) {
      if (sec >= 60 && sec % 60 === 0) return (sec / 60) + " min";
      if (sec >= 60) return Math.floor(sec / 60) + " min " + (sec % 60) + "s";
      return sec + " sec";
    },
    fmtClock(sec) {
      const m = Math.floor(sec / 60), s = sec % 60;
      return m + ":" + String(s).padStart(2, "0");
    },
    fmtDate(iso) {
      return new Date(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    },
    todayKey(d) {
      const dt = d ? new Date(d) : new Date();
      return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
    },

    // ---------- streak ----------
    streak() {
      const days = new Set(this.state.logs.map(l => this.todayKey(l.date)));
      let count = 0;
      const cur = new Date();
      // streak survives if today not yet done: start from today if done, else yesterday
      if (!days.has(this.todayKey(cur))) cur.setDate(cur.getDate() - 1);
      while (days.has(this.todayKey(cur))) {
        count++;
        cur.setDate(cur.getDate() - 1);
      }
      return count;
    },

    // ---------- toast / confirm / modal ----------
    toast(msg) {
      const t = document.getElementById("toast");
      t.textContent = msg;
      t.classList.add("show");
      clearTimeout(this._toastT);
      this._toastT = setTimeout(() => t.classList.remove("show"), 2200);
    },
    // brief top-right checkmark, for screens (like the routine editor) that autosave
    // every field with no other feedback
    flashSaveIndicator() {
      const el = document.getElementById("modal-save-indicator");
      if (!el) return;
      el.innerHTML = this.icon("check");
      el.classList.remove("show");
      void el.offsetWidth; // restart the animation if it's already mid-flash
      el.classList.add("show");
    },
    // calm: the yes button is an ordinary choice, not a destructive one, so it is not drawn in red
    confirm(title, text, onYes, yesLabel, onNo, noLabel, calm) {
      const c = document.getElementById("confirm");
      document.getElementById("confirm-title").textContent = title;
      document.getElementById("confirm-text").textContent = text;
      const yes = document.getElementById("confirm-yes");
      yes.className = calm ? "btn" : "btn danger";
      yes.textContent = yesLabel || "Yes";
      document.getElementById("confirm-no").textContent = noLabel || "Cancel";
      c.classList.add("open");
      yes.onclick = () => { c.classList.remove("open"); onYes(); };
      // onNo only fires on the explicit No button; a backdrop tap just dismisses
      document.getElementById("confirm-no").onclick = () => { c.classList.remove("open"); if (onNo) onNo(); };
      document.getElementById("confirm-backdrop").onclick = () => c.classList.remove("open");
    },
    openModal(title, bodyHtml) {
      document.getElementById("modal-title").textContent = title;
      document.getElementById("modal-body").innerHTML = bodyHtml;
      document.getElementById("modal").classList.remove("pop");
      document.getElementById("modal").classList.add("open");
      document.getElementById("modal-body").scrollTop = this._keepScroll || 0;
      this._keepScroll = 0;
      const back = document.getElementById("modal-back");
      if (back) back.style.display = this._modalStack.length > 1 ? "inline-flex" : "none";
      this.bindFilterFades(document.getElementById("modal-body"));
    },
    closeModal() {
      this._modalStack = [];
      document.getElementById("modal").classList.remove("open", "pop");
      // a pause menu closed any way (X, backdrop, Keep going) puts the session screen back in a clean state
      if (this._pauseOpen) { this._pauseOpen = false; if (this._sess) this.renderSessionStep(); }
    },

    // ---------- modal navigation stack ----------
    // Every modal screen registers itself with pushView(key, renderFn) so the
    // back arrow can return to the previous screen at its old scroll position.
    _modalStack: [],
    pushView(key, fn) {
      if (this._viewRestoring) return;
      const isOpen = document.getElementById("modal").classList.contains("open");
      if (!isOpen) this._modalStack = [];
      const top = this._modalStack[this._modalStack.length - 1];
      if (top && top.key === key) {
        // same screen re-rendering (e.g. reorder, stepper): keep place, keep scroll
        top.fn = fn;
        this._keepScroll = document.getElementById("modal-body").scrollTop;
        return;
      }
      if (top && isOpen) top.scroll = document.getElementById("modal-body").scrollTop;
      this._modalStack.push({ key, fn, scroll: 0 });
    },
    modalBack() {
      if (this._modalStack.length < 2) { this.closeModal(); return; }
      this._modalStack.pop();
      const v = this._modalStack[this._modalStack.length - 1];
      this._viewRestoring = true;
      try { v.fn(); } finally { this._viewRestoring = false; }
      document.getElementById("modal-body").scrollTop = v.scroll || 0;
      const back = document.getElementById("modal-back");
      if (back) back.style.display = this._modalStack.length > 1 ? "inline-flex" : "none";
    },

    // ---------- tap feedback ----------
    // A light buzz when a button is tapped, so people can feel that the tap landed.
    // Android: the vibrate API. iPhone Safari has no vibrate API, but toggling a hidden
    // iOS switch control plays the system's own tap feel (iOS 18 and newer). Older phones just skip it.
    haptic() {
      if (!this.state || this.state.profile.haptics === false) return;
      try {
        if (navigator.vibrate) { navigator.vibrate(10); return; }
        if (!this._hapticEl) {
          const label = document.createElement("label");
          label.className = "mw-haptic";
          label.setAttribute("aria-hidden", "true");
          label.innerHTML = '<input type="checkbox" switch tabindex="-1">';
          label.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;left:-10px;top:0";
          document.body.appendChild(label);
          this._hapticEl = label;
        }
        this._hapticEl.click();
      } catch (e) { /* no haptics on this device */ }
    },
    bindHaptics() {
      const TAPPABLE = "button, a[href], label, select, input[type=checkbox], input[type=radio], .chip, .ex-item, .cat-card, .menu-item, [role=button], [role=radio], [data-act], [onclick]";
      document.addEventListener("click", (e) => {
        if (!e.isTrusted || !e.target.closest) return; // skip our own hidden switch and scripted clicks
        const t = e.target.closest(TAPPABLE);
        if (!t || t.disabled || t.closest(".mw-haptic")) return;
        // never buzz for typing boxes or menus: on iPhone the buzz moves focus to a hidden
        // switch, which would pull the cursor out of the box so nothing could be typed
        const field = t.matches("label") ? t.control : t;
        if (field && field.matches("select, textarea, input:not([type=checkbox]):not([type=radio])")) return;
        this.haptic();
      }, true);
    },

    // fade hints on horizontally scrolling filter bars
    bindFilterFades(root) {
      (root || document).querySelectorAll(".filter-wrap").forEach(wrap => {
        const bar = wrap.querySelector(".filter-bar");
        if (!bar) return;
        const update = () => {
          const max = bar.scrollWidth - bar.clientWidth;
          wrap.classList.toggle("at-end", max <= 4 || bar.scrollLeft >= max - 4);
          wrap.classList.toggle("scrolled", bar.scrollLeft > 4);
        };
        bar.addEventListener("scroll", update, { passive: true });
        update();
      });
    },

    // ---------- navigation ----------
    showPage(name) {
      // the Body Map tab now lives inside Exercises
      if (name === "bodymap") { this.openBodyArea(); return; }
      document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
      document.getElementById("page-" + name).classList.add("active");
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.page === name));
      this.currentPage = name;
      this.renderPage(name);
    },
    renderPage(name) {
      if (name === "home") this.renderHome();
      if (name === "routines") this.renderRoutines();
      if (name === "library") this.renderLibrary();
      if (name === "progress") this.renderProgress();
    },
    refresh() {
      // re-render the current page without losing the user's scroll position
      const name = this.currentPage || "home";
      const el = document.querySelector("#page-" + name + " .scroll");
      const st = el ? el.scrollTop : 0;
      this.renderPage(name);
      const el2 = document.querySelector("#page-" + name + " .scroll");
      if (el2) el2.scrollTop = st;
    },

    // seven text sizes, smallest to largest, like the iPhone setting. Older saves used
    // normal / large / huge, which keep their exact sizes as Standard / Large / Larger.
    // rest timer choices shown in Settings, in seconds
    REST_CHOICES: [30, 60, 90, 120, 150, 180],
    TEXT_SIZES: [["xsmall", "Smallest"], ["small", "Smaller"], ["medium", "Small"], ["normal", "Standard"], ["large", "Large"], ["huge", "Larger"], ["xxlarge", "Largest"]],
    textStep(id) { const i = this.TEXT_SIZES.findIndex(t => t[0] === id); return i < 0 ? 3 : i; },
    // Safari on iPhone exposes the phone's own text size through this system font
    canMatchPhone() { return !!(window.CSS && CSS.supports && CSS.supports("font", "-apple-system-body")); },
    applyTextSize(id) {
      const p = this.state.profile, html = document.documentElement;
      const size = id || p.textSize || "normal";
      html.style.fontSize = "";
      html.setAttribute("data-textsize", size === "normal" ? "" : size);
      if (!id && p.textMatchPhone && this.canMatchPhone()) {
        const probe = document.createElement("span");
        probe.style.font = "-apple-system-body";
        probe.style.position = "absolute"; probe.style.visibility = "hidden";
        document.body.appendChild(probe);
        const phonePx = parseFloat(getComputedStyle(probe).fontSize) || 17;
        probe.remove();
        // the iPhone default is 17pt and the app's Standard is 18px, so scale to match
        html.style.fontSize = Math.max(13, Math.min(32, phonePx * 18 / 17)).toFixed(1) + "px";
      }
      // small text has room for denser layouts, large text gets roomier ones
      const px = parseFloat(getComputedStyle(html).fontSize) || 18;
      html.setAttribute("data-density", px <= 15.5 ? "compact" : px >= 23 ? "roomy" : px >= 20 ? "snug" : "");
    },

    applyAppearance() {
      const p = this.state.profile;
      this.applyTextSize();
      // only green and pink remain; older ocean, sunset and berry saves show as green
      document.documentElement.setAttribute("data-theme", p.theme === "pink" ? "pink" : "forest");
      document.documentElement.setAttribute("data-dark", p.dark ? "1" : "");
      // the phone's status bar takes the app's background color, so it blends in
      const meta = document.getElementById("meta-theme");
      if (meta) meta.setAttribute("content", p.dark ? "#14170F" : "#F5F2EA");
    },
    // people who only want fitness never see pain questions; older saves count as "both"
    wantsRehab() { return (this.state.profile.goal || "both") !== "fitness"; },
    // height of the iPhone status bar area when the app draws underneath it (0 elsewhere)
    safeTop() {
      if (!this._safeProbe) {
        const d = document.createElement("div");
        d.style.cssText = "position:fixed;top:0;left:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none";
        document.body.appendChild(d);
        this._safeProbe = d;
      }
      return this._safeProbe.offsetHeight || 0;
    },

    // ---------- HOME ----------
    // movement color for a routine's tile: therapy green, stretch coral, yoga blue, gym amber
    routineTone(r) {
      const t = this.routineType(r);
      if (t === "stretching" || t === "mobility" || t === "warmup") return "orange";
      if (t === "yoga") return "blue";
      if (t === "gym" || t === "cardio") return "yellow";
      return "accent";
    },
    // rough time estimate so people know what they are signing up for
    estMinutes(r) {
      const sec = r.items.reduce((sum, it) => {
        const per = it.timeSec > 0 ? it.timeSec : it.hold > 0 ? it.hold * Math.max(1, it.reps || 1) : (it.reps || 10) * 4;
        return sum + (per + 15) * (it.sets || 1) * (it.perSide ? 2 : 1);
      }, 0);
      return Math.max(1, Math.round(sec / 60));
    },
    lastDone(r) {
      for (let i = this.state.logs.length - 1; i >= 0; i--) if (this.state.logs[i].routineId === r.id) return this.state.logs[i].date;
      return null;
    },
    relDay(iso) {
      const d = new Date(iso), today = new Date();
      const days = Math.round((new Date(today.toDateString()) - new Date(d.toDateString())) / 86400000);
      if (days <= 0) return "today";
      if (days === 1) return "yesterday";
      if (days < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    },
    // the routine planned for a calendar day, if it still exists
    plannedRoutine(key) {
      const id = (this.state.plans || {})[key];
      return id ? this.state.routines.find(r => r.id === id && !r.archived) || null : null;
    },
    // the planned day closest to today (today included, unless today's plan is already done)
    nextPlan() {
      const todayK = this.todayKey();
      const keys = Object.keys(this.state.plans || {}).filter(k => k >= todayK).sort();
      for (const k of keys) {
        const r = this.plannedRoutine(k);
        if (!r) continue;
        if (k === todayK && this.state.logs.some(l => l.routineId === r.id && this.todayKey(l.date) === todayK)) continue;
        return { key: k, routine: r };
      }
      return null;
    },
    planLabel(key) {
      const [y, m, d] = key.split("-").map(Number);
      const dt = new Date(y, m - 1, d), today = new Date(new Date().toDateString());
      const days = Math.round((dt - today) / 86400000);
      if (days <= 0) return "Planned for today";
      if (days === 1) return "Planned for tomorrow";
      if (days < 7) return "Planned for " + dt.toLocaleDateString(undefined, { weekday: "long" });
      return "Planned for " + dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    },
    // the one routine Home suggests: the one you have gone longest without doing
    upNextRoutine(list) {
      if (!list.length) return null;
      return list.slice().sort((a, b) => {
        const la = this.lastDone(a), lb = this.lastDone(b);
        if (!la && !lb) return 0;
        if (!la) return -1;
        if (!lb) return 1;
        return new Date(la) - new Date(lb);
      })[0];
    },

    renderHome() {
      const s = this.state;
      const now = new Date();
      const hour = now.getHours();
      const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
      const name = s.profile.name ? ", " + this.esc(s.profile.name) : "";
      const dateLine = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
      const streak = this.streak();
      const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      const dayNames = ["S", "M", "T", "W", "T", "F", "S"];
      const doneDays = new Set(s.logs.map(l => this.todayKey(l.date)));
      let dots = "";
      for (let i = 0; i < 7; i++) {
        const d = new Date(weekStart); d.setDate(weekStart.getDate() + i);
        const done = doneDays.has(this.todayKey(d));
        const isToday = this.todayKey(d) === this.todayKey();
        dots += `<div class="week-dot ${done ? "done" : ""} ${isToday ? "today" : ""}"><div class="dot">${done ? this.icon("check") : ""}</div><div class="dot-label">${dayNames[i]}</div></div>`;
      }

      let doneThisWeek = 0;
      for (let i = 0; i < 7; i++) { const d = new Date(weekStart); d.setDate(weekStart.getDate() + i); if (doneDays.has(this.todayKey(d))) doneThisWeek++; }
      const homeRoutines = s.routines.filter(r => r.onHome && !r.archived);
      // a routine planned on the calendar comes first; otherwise the one you have gone longest without
      const planned = this.nextPlan();
      const next = planned ? planned.routine : this.upNextRoutine(homeRoutines);
      let top = "", list = "";
      if (s.routines.filter(r => !r.archived).length === 0) {
        top = `
          <div class="home-empty card">
            <div class="home-sprout" aria-hidden="true">
              <svg viewBox="0 0 120 110" width="120" height="110"><ellipse cx="60" cy="100" rx="38" ry="8" class="sprout-soil"></ellipse><rect class="sprout-stem" x="57" y="40" width="6" height="60" rx="3"></rect><path class="sprout-l1" d="M60 70c-4-16-18-24-34-22 2 16 16 26 34 22z"></path><path class="sprout-l2" d="M60 58c4-18 20-28 38-26-2 18-18 30-38 26z"></path></svg>
            </div>
            <h2>Let us start your first routine</h2>
            <p>Pick one that is ready to go. You can change any part of it later.</p>
            <button class="btn big" id="home-pick-tpl">Show me ready-made routines</button>
            <button class="btn big secondary" id="home-build">Build my own</button>
          </div>
          ${this.wantsRehab() ? `<button class="home-hint-row" id="home-where">${this.icon("person")}<span><strong>Not sure where to start?</strong><br>Tell us where you would like to focus</span>${this.icon("chevR")}</button>` : ""}`;
      } else if (!next) {
        top = `
          <div class="home-empty card">
            <h2>Nothing on Home yet</h2>
            <p>Pick which routines live here from your Routines list.</p>
            <button class="btn big" id="home-open-lib">Open my routines</button>
          </div>`;
      } else {
        const last = this.lastDone(next);
        top = `
          <section class="upnext" aria-label="Up next">
            <div class="upnext-top"><span class="upnext-pill">${planned ? this.icon("calendar") + " " + this.planLabel(planned.key) : "Up next"}</span><span class="upnext-last">${last ? "Last done " + this.relDay(last) : "Not done yet"}</span></div>
            <div class="upnext-name">${this.esc(next.name)}</div>
            <div class="upnext-meta">${next.items.length} exercise${next.items.length === 1 ? "" : "s"} · about ${this.estMinutes(next)} min</div>
            <button class="upnext-start" data-start="${next.id}">${this.icon("play")} Start</button>
          </section>`;
        const others = homeRoutines.filter(r => r !== next);
        list = `
          <div class="home-list-head"><h2>My routines</h2><button class="link-quiet" id="home-see-all">See all</button></div>
          <div class="home-rows">${others.map(r => `
            <div class="home-row" data-rid="${r.id}">
              <div class="tile ${this.routineTone(r)} home-row-tile">${this.icon(this.routineTypeMeta(this.routineType(r)).icon)}</div>
              <button class="home-row-info" data-act="open"><span class="home-row-name">${this.esc(r.name)}</span><span class="home-row-meta">${r.items.length} exercise${r.items.length === 1 ? "" : "s"} · ${this.estMinutes(r)} min</span></button>
              <button class="home-row-play" data-act="start" aria-label="Start ${this.esc(r.name)}">${this.icon("play")}</button>
            </div>`).join("") || `<p class="home-list-empty">Add more routines from the Routines tab.</p>`}</div>
          <button class="btn ghost big" id="home-new" style="margin-top:0.4rem">${this.icon("plus")} New routine</button>`;
      }

      document.getElementById("home-scroll").innerHTML = `
        <div class="home-date">${this.esc(dateLine)}</div>
        <div class="greeting">${greet}${name}</div>
        <div class="home-grid">
          <div class="home-col">
            ${this.homeNotice()}
            ${top}
            <section class="week-card" aria-label="This week">
              <div class="week-card-head"><span>This week</span>${streak > 0 ? `<span class="streak-chip">${this.icon("flame")} ${streak} day${streak === 1 ? "" : "s"} in a row</span>` : ""}</div>
              <div class="week-dots">${dots}</div>
              <button class="link-quiet week-plan" id="home-plan">${this.icon("calendar")} Plan your days</button>
              <div class="week-sum"><span>${doneThisWeek} of 7 days done</span><div class="week-bar" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i class="${i < doneThisWeek ? "on" : ""}"></i>`).join("")}</div></div>
            </section>
          </div>
          ${list ? `<div class="home-col">${list}</div>` : ""}
        </div>
      `;
      const root = document.getElementById("home-scroll");
      root.querySelectorAll("[data-start]").forEach(b => b.onclick = () => this.startSession(b.dataset.start));
      root.querySelectorAll(".home-row").forEach(row => {
        const rid = row.dataset.rid;
        row.querySelectorAll("[data-act]").forEach(el => el.onclick = () => {
          const act = el.dataset.act;
          if (act === "open") this.openRoutineEditor(rid);
          if (act === "start") this.startSession(rid);
          if (act === "menu") this.openRoutineMenu(rid);
        });
      });
      const on = (id, fn) => { const el = root.querySelector("#" + id); if (el) el.onclick = fn; };
      on("home-see-all", () => this.showPage("routines"));
      on("home-open-lib", () => this.showPage("routines"));
      on("home-new", () => { this.showPage("routines"); this.openNewRoutineChooser(); });
      on("home-pick-tpl", () => { this.showPage("routines"); this.openNewRoutineChooser(); });
      on("home-build", () => { this.showPage("routines"); this.createBlankRoutine(); });
      on("home-where", () => this.openBodyArea());
      on("home-safety-ok", () => { this.state.safetyAck = true; this.save(); this.renderHome(); });
      on("home-backup-save", () => { this.downloadBackup(); this.renderHome(); });
      on("home-backup-later", () => { this.state.backupSnooze = Date.now() + 14 * 86400000; this.save(); this.renderHome(); });
      on("home-plan", () => { this._heatmapMonthOffset = 0; this.showPage("progress"); });
    },

    // replaces the hidden swipe tray with a visible options sheet
    openRoutineMenu(rid) {
      const r = this.state.routines.find(x => x.id === rid);
      if (!r) return;
      this.pushView("rmenu:" + rid, () => this.openRoutineMenu(rid));
      this.openModal(r.name, `
        <div class="menu-list">
          <button class="menu-item primary" data-m="start">${this.icon("play")}<span>Start now</span></button>
          <button class="menu-item" data-m="edit">${this.icon("pencil")}<span>Change exercises</span></button>
          <button class="menu-item" data-m="up">${this.icon("arrowUp")}<span>Move up the list</span></button>
          <button class="menu-item" data-m="down">${this.icon("arrowDown")}<span>Move down the list</span></button>
          <button class="menu-item" data-m="home">${this.icon("home")}<span>${r.onHome ? "Take off Home screen" : "Put on Home screen"}</span></button>
          <button class="menu-item danger" data-m="archive">${this.icon("archive")}<span>Put away (archive)</span></button>
        </div>`);
      document.getElementById("modal-body").querySelectorAll("[data-m]").forEach(b => b.onclick = () => {
        const m = b.dataset.m;
        if (m === "edit") { this.closeModal(); this.openRoutineEditor(rid); return; }
        if (m === "up" || m === "down") { this.moveRoutine(r, m === "up" ? -1 : 1); this.toast(m === "up" ? "Moved up" : "Moved down"); return; }
        if (m === "start") { this.closeModal(); this.startSession(rid); return; }
        if (m === "home") { r.onHome = !r.onHome; this.save(); this.closeModal(); this.refresh(); this.toast(r.onHome ? "Added to your Home screen" : "Removed from your Home screen"); return; }
        if (m === "archive") { r.archived = true; this.save(); this.closeModal(); this.refresh(); this.toast("Put away. Find it at the bottom of Routines."); }
      });
    },

    // ---------- SAFETY: get-help screen, high-pain card, surgery question ----------
    // Never opens on its own. Reached from Settings, the "This hurts" pop-up, condition pages, and the pain card.
    openHelpSheet() {
      this.pushView("help", () => this.openHelpSheet());
      const list = items => `<ul>${items.map(x => `<li>${x}</li>`).join("")}</ul>`;
      this.openModal("When to stop and get help", `
        <p class="help-lead">Most aches are not an emergency. These signs are different.</p>
        <section class="help-box urgent">
          <h3>${this.icon("alert")}<span>Call 911 or your local emergency number</span></h3>
          ${list(["Chest pain or pressure", "Trouble breathing that is new or unusual", "Fainting or nearly fainting", "Sudden face drooping, arm weakness, or trouble speaking", "Back pain with numbness around your groin, trouble peeing, or weakness in both legs"])}
        </section>
        <section class="help-box soon">
          <h3>${this.icon("medical")}<span>Call your doctor or therapist soon</span></h3>
          ${list(["Numbness, tingling, or weakness that spreads or will not go away", "Pain that wakes you at night or does not ease with rest", "Pain after a fall or injury", "A painful, swollen, warm calf, especially after surgery", "No improvement after a few weeks"])}
        </section>
        <p class="help-lead">Ask your doctor before you start if you are pregnant, recently had surgery, have a heart condition or osteoporosis, or have had falls.</p>
        <p class="help-lead">MoveWell shares general exercises. It is not medical advice.</p>
      `);
    },
    // shown once, right after someone saves a pain score of 8, 9, or 10. Lower scores keep the small "Saved" message.
    PAIN_HIGH: 8,
    openPainCard(pain, label) {
      this.pushView("paincard", () => this.openPainCard(pain, label));
      this.openModal("That is a lot of pain", `
        <p class="help-lead">You logged ${pain} out of 10${label ? " for your " + this.esc(label.toLowerCase()) : ""}. It is saved.</p>
        ${pain >= 10 ? `
        <section class="help-box urgent">
          <h3>${this.icon("alert")}<span>Call 911 or your local emergency number</span></h3>
          <p>Do this if the pain came on suddenly, is the worst you have ever felt, or comes with chest pain, trouble breathing, or numbness.</p>
        </section>` : ""}
        <section class="help-box soon">
          <h3>${this.icon("heart")}<span>Take it easy today</span></h3>
          <ul><li>Rest, or do only what feels comfortable</li><li>If it does not settle in a day or two, call your doctor or therapist</li></ul>
        </section>
        <button class="menu-item" id="pc-help">${this.icon("alert")}<span>See the signs that need help now</span></button>
        <button class="btn big" id="pc-ok" style="margin-top:0.8rem">OK</button>
      `);
      const body = document.getElementById("modal-body");
      body.querySelector("#pc-help").onclick = () => this.openHelpSheet();
      body.querySelector("#pc-ok").onclick = () => this.closeModal();
    },
    // one question before any after-surgery routine is added
    surgeryCheck(onYes) {
      this.confirm("One quick check", "Has your surgeon or therapist said you can exercise?", onYes, "Yes, they have",
        () => this.toast("Check with them first. You can add this later."), "Not yet", true);
    },

    // ---------- WEIGHT LOG ----------
    openWeighInModal() {
      this.pushView("weighin", () => this.openWeighInModal());
      const logs = this.state.bodyWeightLogs;
      const last = logs[logs.length - 1];
      this.openModal("Log Weight", `
        <label class="field-label">Weight (lbs)</label>
        <input type="number" id="wi-val" min="0" max="900" step="0.1" value="${last ? last.weightLb : (this.state.profile.weightLb || "")}" placeholder="165">
        <button class="btn big grad" id="wi-save" style="margin-top:0.8rem">Save Weigh-In</button>
      `);
      document.getElementById("modal-body").querySelector("#wi-save").onclick = () => {
        const v = Number(document.getElementById("wi-val").value);
        if (!v || v <= 0) { this.toast("Enter a valid weight"); return; }
        this.state.bodyWeightLogs.push({ id: this.uid(), date: new Date().toISOString(), weightLb: v });
        this.state.profile.weightLb = v;
        this.save(); this.closeModal(); this.refresh();
        this.toast("Weight logged");
      };
    },
    openWeightLogDetail(id) {
      const entry = this.state.bodyWeightLogs.find(x => x.id === id);
      if (!entry) return;
      this.pushView("weightlog:" + id, () => this.openWeightLogDetail(id));
      this.openModal("Edit Weigh-In", `
        <label class="field-label">Weight (lbs)</label>
        <input type="number" id="wld-val" min="0" max="900" step="0.1" value="${entry.weightLb}">
        <button class="btn big grad" id="wld-save" style="margin-top:0.8rem">Save Changes</button>
        <button class="btn danger big" id="wld-delete" style="margin-top:1rem">${this.icon("trash")} Delete This Entry</button>
      `);
      const body = document.getElementById("modal-body");
      body.querySelector("#wld-save").onclick = () => {
        const v = Number(body.querySelector("#wld-val").value);
        if (!v || v <= 0) { this.toast("Enter a valid weight"); return; }
        entry.weightLb = v;
        this.save(); this.closeModal(); this.refresh();
        this.toast("Updated");
      };
      body.querySelector("#wld-delete").onclick = () => {
        this.confirm("Delete this weigh-in?", "This removes it from your history and chart. It cannot be undone.", () => {
          this.state.bodyWeightLogs = this.state.bodyWeightLogs.filter(x => x.id !== id);
          this.save(); this.closeModal(); this.refresh();
          this.toast("Entry deleted");
        }, "Delete");
      };
    },

    // reorder within the routines that are visible on Home
    moveRoutine(r, dir) {
      const arr = this.state.routines;
      const idx = arr.indexOf(r);
      let j = idx + dir;
      while (j >= 0 && j < arr.length && !(arr[j].onHome && !arr[j].archived)) j += dir;
      if (j < 0 || j >= arr.length) return;
      [arr[idx], arr[j]] = [arr[j], arr[idx]];
      this.save(); this.refresh();
    },

    // swipe left on a card to reveal its action tray
    bindSwipeCards(root) {
      const closeOthers = (except) => root.querySelectorAll(".swipe-wrap.open").forEach(w => {
        if (w === except) return;
        w.classList.remove("open");
        const c = w.querySelector(".swipe-card");
        c.style.transition = "transform .2s ease";
        c.style.transform = "translateX(0)";
      });
      root.querySelectorAll(".swipe-wrap").forEach(wrap => {
        const card = wrap.querySelector(".swipe-card");
        if (!card) return;
        const trayW = () => wrap.querySelector(".swipe-actions").offsetWidth + 6;
        const apply = (x, anim) => {
          card.style.transition = anim ? "transform .2s ease" : "none";
          card.style.transform = `translateX(${x}px)`;
        };
        let startX = 0, startY = 0, tracking = false, dragging = false, wasOpen = false, suppress = false;
        card.addEventListener("pointerdown", e => {
          tracking = true; dragging = false;
          startX = e.clientX; startY = e.clientY;
          wasOpen = wrap.classList.contains("open");
        });
        card.addEventListener("pointermove", e => {
          if (!tracking) return;
          const dx = e.clientX - startX, dy = e.clientY - startY;
          if (!dragging) {
            const ax = Math.abs(dx), ay = Math.abs(dy);
            // clearly vertical: hand the gesture to the page scroll
            if (ay > 12 && ay > ax * 1.4) { tracking = false; return; }
            // not clearly horizontal yet: keep watching
            if (ax < 8 || ax < ay) return;
            dragging = true;
            try { card.setPointerCapture(e.pointerId); } catch (err) { }
            closeOthers(wrap);
          }
          let x = (wasOpen ? -trayW() : 0) + dx;
          x = Math.min(0, Math.max(-trayW() - 18, x));
          apply(x, false);
        });
        const finish = e => {
          if (!tracking) return;
          tracking = false;
          if (!dragging) return;
          suppress = true;
          const dx = e.clientX - startX;
          const open = wasOpen ? dx < trayW() * 0.4 : dx < -trayW() * 0.4;
          wrap.classList.toggle("open", open);
          apply(open ? -trayW() : 0, true);
        };
        card.addEventListener("pointerup", finish);
        // once a sideways drag has locked in, stop the page from scrolling mid-swipe
        card.addEventListener("touchmove", e => { if (dragging) e.preventDefault(); }, { passive: false });
        card.addEventListener("pointercancel", () => {
          if (!tracking) return;
          tracking = false;
          if (dragging) apply(wrap.classList.contains("open") ? -trayW() : 0, true);
        });
        // a drag should not also fire the tap actions underneath
        card.addEventListener("click", e => {
          if (suppress) { e.stopPropagation(); e.preventDefault(); suppress = false; return; }
          if (wrap.classList.contains("open")) {
            e.stopPropagation(); e.preventDefault();
            wrap.classList.remove("open");
            apply(0, true);
          }
        }, true);
      });
    },

    // ---------- SETTINGS ----------
    openSettings() {
      this.pushView("settings", () => this.openSettings());
      const p = this.state.profile;
      const themes = [["forest", "Green"], ["pink", "Pink"]];
      const card = (title, inner) => `<section class="set-card"><h3>${title}</h3>${inner}</section>`;
      this.openModal("Settings", `
        <p class="set-note">Changes save as you make them.</p>
        ${card("Text size", `
          <div class="ts-head"><span class="ts-help">Makes everything bigger or smaller</span><span class="ts-chip" id="ts-name">${this.TEXT_SIZES[this.textStep(p.textSize)][1]}</span></div>
          <div class="ts-row" id="ts-row">
            <button class="ts-a ts-a-sm" id="ts-down" aria-label="Smaller text">A</button>
            <div class="ts-track">
              <input type="range" class="ts-range" id="ts-range" min="0" max="6" step="1" value="${this.textStep(p.textSize)}" aria-label="Text size" aria-valuetext="${this.TEXT_SIZES[this.textStep(p.textSize)][1]}">
              <div class="ts-ticks" aria-hidden="true">${this.TEXT_SIZES.map(() => "<i></i>").join("")}</div>
            </div>
            <button class="ts-a ts-a-lg" id="ts-up" aria-label="Bigger text">A</button>
          </div>
          ${this.canMatchPhone() ? `
          <div class="toggle-row ts-phone">
            <div class="stepper-label set-lbl"><span><strong>Match my iPhone</strong><br><span class="set-small">Uses the text size from your iPhone settings</span></span></div>
            <label class="switch"><input type="checkbox" id="ts-phone" ${p.textMatchPhone ? "checked" : ""} aria-label="Match my iPhone text size"><span class="slider"></span></label>
          </div>` : ""}`)}
        ${card("You", `
          <label class="field-label" for="set-name">Your name</label>
          <input type="text" id="set-name" value="${this.esc(p.name)}" placeholder="Your first name" autocomplete="given-name">
          <div class="ob-field-grid set-body">
            <div><label for="set-hft">Height (ft)</label><input type="number" id="set-hft" min="0" max="8" inputmode="numeric" value="${p.heightFt || ""}" placeholder="5"></div>
            <div><label for="set-hin">Height (in)</label><input type="number" id="set-hin" min="0" max="11" inputmode="numeric" value="${p.heightIn || ""}" placeholder="10"></div>
            <div><label for="set-wt">Weight (lb)</label><input type="number" id="set-wt" min="0" max="900" inputmode="decimal" value="${p.weightLb || ""}" placeholder="165"></div>
          </div>`)}
        ${card("What you use MoveWell for", `
          <div class="opt-grid three" id="set-goal">
            ${[["fitness", "Fitness"], ["rehab", "Aches and stiffness"], ["both", "Both"]].map(([id, l]) => `<button class="opt-btn ${(p.goal || "both") === id ? "on" : ""}" data-goal="${id}" aria-pressed="${(p.goal || "both") === id}">${l}</button>`).join("")}
          </div>
          <p class="set-small">Fitness hides the questions about how your body feels. The other two show them.</p>`)}
        ${card("Rest between sets", `
          <div class="opt-grid three" id="set-rest">
            ${this.REST_CHOICES.map(sec => `<button class="opt-btn ${p.restSec === sec ? "on" : ""}" data-sec="${sec}" aria-pressed="${p.restSec === sec}">${this.fmtClock(sec)}</button>`).join("")}
          </div>
          <p class="set-small">The rest timer starts at this time. Tapping − 15 or + 30 during a workout also changes it for next time.<span id="set-rest-now">${this.REST_CHOICES.includes(p.restSec) ? "" : " Right now it is " + this.fmtClock(p.restSec) + "."}</span></p>`)}
        ${card("Look and sound", `
          <div class="field-label">Color</div>
          <div class="ob-colors" role="radiogroup" aria-label="Color">
            ${themes.map(([id, label]) => `<button class="ob-color ${(p.theme === "pink" ? "pink" : "forest") === id ? "on" : ""}" role="radio" data-theme="${id}"><span class="sw sw-${id}"></span>${label}</button>`).join("")}
          </div>
          <div class="toggle-row">
            <div class="stepper-label set-lbl">${this.icon("moon")} Dark mode</div>
            <label class="switch"><input type="checkbox" id="set-dark" ${p.dark ? "checked" : ""} aria-label="Dark mode"><span class="slider"></span></label>
          </div>
          <div class="toggle-row">
            <div class="stepper-label set-lbl">${this.icon("speaker")} Chimes and timer sounds</div>
            <label class="switch"><input type="checkbox" id="set-sound" ${p.sound !== false ? "checked" : ""} aria-label="Sounds"><span class="slider"></span></label>
          </div>
          <div class="toggle-row">
            <div class="stepper-label set-lbl">${this.icon("sparkle")} Little buzz when you tap</div>
            <label class="switch"><input type="checkbox" id="set-haptics" ${p.haptics !== false ? "checked" : ""} aria-label="Vibrate when tapping buttons"><span class="slider"></span></label>
          </div>
          <p class="set-small">Works on most phones. Some older iPhones do not support it.</p>`)}
        ${card("Help", `
          <button class="menu-item" id="set-tour">${this.icon("sparkle")}<span>Show me around again</span></button>
          <button class="menu-item" id="set-help">${this.icon("alert")}<span>When to stop and get help</span></button>`)}
        ${card("Your data", `
          <p class="set-small">Everything stays on this device. Save a backup file now and then so you never lose your history.</p>
          <div class="btn-row">
            <button class="btn secondary" id="set-export">${this.icon("download")} Save backup</button>
            <button class="btn secondary" id="set-import">${this.icon("upload")} Load backup</button>
          </div>
          <input type="file" id="set-import-file" accept=".json" style="display:none">`)}
        <button class="btn danger big" id="set-reset">Erase everything and start over</button>
        <p class="set-foot">
          <strong>Safety note.</strong> MoveWell shares general exercises. It is not medical advice. Mild effort is normal. Stop for sharp pain, or if anything feels wrong. If available, ask your doctor or physical therapist before you begin, and always follow their guidance.<br>
          Meditation picture by <a href="https://www.vecteezy.com" target="_blank" rel="noopener">Vecteezy.com</a><br>
          3D body: <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noopener">BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International</a>. Changed for this app: simplified, recolored, and some muscles added by hand.
        </p>
      `);
      const body = document.getElementById("modal-body");
      const saved = () => { this.save(); this.flashSaveIndicator && this.flashSaveIndicator(); };
      const pick = (sel, fn) => body.querySelectorAll(sel).forEach(b => b.onclick = () => {
        body.querySelectorAll(sel).forEach(x => { x.classList.toggle("on", x === b); x.setAttribute(x.getAttribute("role") === "radio" ? "aria-checked" : "aria-pressed", x === b); });
        fn(b); this.applyAppearance(); saved();
      });
      // text size slider: the whole app resizes live while dragging, and saves on release
      const tsRange = body.querySelector("#ts-range"), tsName = body.querySelector("#ts-name"), tsRow = body.querySelector("#ts-row");
      const tsShow = (i) => {
        const [id, label] = this.TEXT_SIZES[i];
        tsRange.value = i; tsName.textContent = label; tsRange.setAttribute("aria-valuetext", label);
        tsRange.style.setProperty("--fill", (i / 6 * 100) + "%");
        tsRange.parentNode.querySelectorAll(".ts-ticks i").forEach((t, k) => t.classList.toggle("in", k <= i));
        return id;
      };
      const tsSet = (i, save) => {
        if (this.state.profile.textMatchPhone) return;
        i = Math.max(0, Math.min(6, i));
        const id = tsShow(i);
        this.applyTextSize(id);
        if (save) { this.state.profile.textSize = id; saved(); this.refresh(); }
      };
      const tsLock = () => {
        const on = !!this.state.profile.textMatchPhone;
        tsRow.classList.toggle("off", on); tsRange.disabled = on;
        body.querySelector("#ts-down").disabled = on; body.querySelector("#ts-up").disabled = on;
      };
      tsShow(this.textStep(this.state.profile.textSize)); tsLock();
      tsRange.oninput = () => tsSet(Number(tsRange.value), false);
      tsRange.onchange = () => tsSet(Number(tsRange.value), true);
      body.querySelector("#ts-down").onclick = () => tsSet(Number(tsRange.value) - 1, true);
      body.querySelector("#ts-up").onclick = () => tsSet(Number(tsRange.value) + 1, true);
      const tsPhone = body.querySelector("#ts-phone");
      if (tsPhone) tsPhone.onchange = (e) => { this.state.profile.textMatchPhone = e.target.checked; this.applyAppearance(); tsLock(); saved(); this.refresh(); };
      pick(".ob-color", b => { this.state.profile.theme = b.dataset.theme; });
      pick("#set-goal .opt-btn", b => { this.state.profile.goal = b.dataset.goal; this.refresh(); });
      pick("#set-rest .opt-btn", b => { this.state.profile.restSec = Number(b.dataset.sec); body.querySelector("#set-rest-now").textContent = ""; });
      body.querySelector("#set-dark").onchange = (e) => { this.state.profile.dark = e.target.checked; this.applyAppearance(); saved(); };
      body.querySelector("#set-sound").onchange = (e) => { this.state.profile.sound = e.target.checked; saved(); };
      body.querySelector("#set-haptics").onchange = (e) => { this.state.profile.haptics = e.target.checked; saved(); if (e.target.checked) this.haptic(); };
      body.querySelector("#set-name").onchange = (e) => { this.state.profile.name = e.target.value.trim(); saved(); this.refresh(); };
      const num = (id, key) => body.querySelector(id).onchange = (e) => { this.state.profile[key] = Number(e.target.value) || 0; saved(); };
      num("#set-hft", "heightFt"); num("#set-hin", "heightIn"); num("#set-wt", "weightLb");
      body.querySelector("#set-export").onclick = () => this.downloadBackup();
      body.querySelector("#set-import").onclick = () => body.querySelector("#set-import-file").click();
      body.querySelector("#set-import-file").onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = JSON.parse(reader.result);
            if (!data.profile) throw new Error("bad file");
            this.confirm("Import backup?", "This replaces everything currently in the app with the backup file.", () => {
              this.state = Object.assign(this.defaultState(), data);
              this.state.profile = Object.assign(this.defaultState().profile, this.state.profile);
              if (!Array.isArray(this.state.customExercises)) this.state.customExercises = [];
              (this.state.routines || []).forEach(r => this.renameOldVersions((r.items || []).concat(r.warmupItems || [])));
              this.syncCustomExercises();
              // load() brings older backups up to date, so their routines show on Home right away
              if (this.save()) this.load();
              this.applyAppearance(); this.closeModal(); this.refresh();
              this.toast("Backup restored");
            }, "Import");
          } catch (err) { this.toast("That file doesn't look like a MoveWell backup."); }
        };
        reader.readAsText(f);
      };
      body.querySelector("#set-help").onclick = () => this.openHelpSheet();
      body.querySelector("#set-tour").onclick = () => {
        this.closeModal();
        this.showPage("home");
        this.startTour();
      };
      body.querySelector("#set-reset").onclick = () => {
        this.confirm("Erase everything?", "This deletes your profile, routines, custom exercises, and all history from this device. This cannot be undone.", () => {
          localStorage.removeItem(STORE_KEY);
          this.clearSavedSession(); // a half-finished workout is part of "everything"
          location.reload();
        }, "Erase All");
      };
    },

    // ---------- ONBOARDING ----------
    startOnboarding() {
      const ob = document.getElementById("onboard");
      ob.classList.add("open");
      this._obData = { name: "", goal: "", fitGoals: [], groups: [], conditions: [], textSize: "normal", theme: "forest" };
      // if the app was closed halfway through, pick up where they left off
      let next = "name", started = false;
      try {
        const draft = JSON.parse(localStorage.getItem(OB_DRAFT_KEY) || "null");
        if (draft && draft.d && typeof draft.d === "object") {
          this._obData = Object.assign(this._obData, draft.d);
          this.applyTextSize(this._obData.textSize);
          document.documentElement.setAttribute("data-theme", this._obData.theme === "pink" ? "pink" : "forest");
          if (this.obSteps().includes(draft.step) && draft.step !== "done") next = draft.step;
          started = true;
        }
      } catch (e) { /* a bad draft just means we start fresh */ }
      // the animated welcome always comes first. Then someone who opened the link in an iPhone browser
      // is shown how to install the app, unless they already chose to try it in the browser.
      this._obAfterHello = this.needsInstall() && !started ? "install" : next;
      this.onboardStep("hello");
    },
    // iPhone and iPad keep the installed app's saved data apart from the browser's, so anyone who
    // sets up in the browser and installs later would start over. Ask them to install first.
    isAppleTouch() {
      return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    },
    needsInstall() {
      const installed = navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
      return this.isAppleTouch() && !installed;
    },
    // the steps depend on the goal: pain questions only for rehab, fitness choices only for fitness
    obSteps() {
      const g = this._obData.goal;
      // before the goal is picked we count one middle step, so the dots only change if they pick "both"
      return ["name", "look", "goal"]
        .concat(g === "fitness" || g === "both" || !g ? ["fit"] : [])
        .concat(g === "rehab" || g === "both" ? ["pain"] : [])
        .concat(["care", "done"]);
    },
    obDots(n, total) {
      return `<div class="ob-progress"><div class="ob-dots" role="progressbar" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${n}" aria-label="Step ${n} of ${total}">${Array.from({ length: total }, (_, i) => `<i class="${i + 1 === n ? "on" : i + 1 < n ? "done" : ""}"></i>`).join("")}</div><span class="ob-count" aria-hidden="true">Step ${n} of ${total}</span></div>`;
    },
    obHead(key) {
      const steps = this.obSteps(), n = steps.indexOf(key) + 1;
      return `<div class="ob-head">
        ${n > 1 ? `<button class="ob-back" id="ob-back" aria-label="Back">${this.icon("arrowLeft")}</button>` : `<span></span>`}
        ${this.obDots(n, steps.length)}
        <span></span>
      </div>`;
    },
    obGo(key, dir) {
      const steps = this.obSteps();
      this.onboardStep(steps[steps.indexOf(key) + dir] || "done");
    },
    // what each fitness choice adds as a starter routine
    OB_FIT: [
      ["home-strength", "Get stronger at home", "arms", "accent", ["tpl-home-full-body"]],
      ["gym", "Lift at the gym", "barbell", "purple", ["tpl-gym-start"]],
      ["stretch", "Stretch and loosen up", "leaf", "teal", ["tpl-full-body-stretch"]],
      ["cardio", "Cardio and stamina", "run", "red", ["tpl-cardio-start"]],
      ["yoga", "Yoga", "sun", "pink", ["tpl-yoga-gentle", "tpl-yoga-beginner-flow"]],
      ["core", "Core and posture", "core", "blue", ["tpl-core-gentle"]],
      ["balance", "Better balance", "balance", "yellow", ["tpl-balance"]],
      ["relax", "Relax and unwind", "heart", "orange", ["tpl-relax"]]
    ],
    // which ready-made routines onboarding will add, so the last step can show them
    // Only the first two are added, so a new user is not handed a crowded Routines tab.
    // The rest come back from obSuggestedTemplates() as ideas they can add themselves.
    obPlannedTemplates() { return this.obMatchedTemplates().slice(0, 2); },
    obSuggestedTemplates() { return this.obMatchedTemplates().slice(2, 6); },
    obMatchedTemplates() {
      const d = this._obData;
      const rehabList = [], fitList = [];
      let out = rehabList;
      const add = t => { if (t && !rehabList.includes(t) && !fitList.includes(t)) out.push(t); };
      const byId = id => window.TEMPLATES.find(t => t.id === id);
      const rehab = d.goal === "rehab" || d.goal === "both";
      const fit = d.goal === "fitness" || d.goal === "both";
      if (rehab) {
        d.conditions.forEach(cid => window.TEMPLATES.forEach(t => { if (t.conditions.includes(cid)) add(t); }));
        (d.groups || []).forEach(gid => {
          if (gid === "general") { add(byId("tpl-gentle-full")); return; }
          const g = window.CONDITION_GROUPS.find(x => x.id === gid);
          if (!g || g.conditions.some(c => d.conditions.includes(c))) return;
          // default to the routine for the most common item in the group, not the first one in the file
          for (const cid of g.conditions) {
            const t = window.TEMPLATES.find(x => x.conditions.includes(cid));
            if (t) { add(t); break; }
          }
        });
      }
      out = fitList;
      if (fit) (d.fitGoals || []).forEach(k => {
        const row = this.OB_FIT.find(x => x[0] === k);
        if (row) row[4].forEach(id => add(byId(id)));
      });
      // take turns between the two lists so someone with both goals starts with one of each
      const all = [];
      for (let i = 0; i < Math.max(rehabList.length, fitList.length); i++) {
        if (rehabList[i]) all.push(rehabList[i]);
        if (fitList[i]) all.push(fitList[i]);
      }
      // nothing picked at all: still hand over one gentle starter so Home is never empty
      if (!all.length) { const g = byId("tpl-gentle-full"); if (g) all.push(g); }
      return all;
    },
    onboardStep(n) {
      const inner = document.getElementById("onboard-inner");
      const d = this._obData;
      d.groups = d.groups || [];
      const ob = document.getElementById("onboard");
      ob.dataset.step = n;
      const bindHead = back => {
        const bb = inner.querySelector("#ob-back"); if (bb) bb.onclick = back;
      };
      if (n === "hello") {
        inner.innerHTML = `
          <div class="ob-welcome">
            <div class="ob-hero" aria-hidden="true">
              <div class="ob-sun"></div>
              <div class="ob-ripple"></div><div class="ob-ripple r2"></div><div class="ob-ripple r3"></div>
              <div class="ob-logo">${this.icon("leaf")}</div>
            </div>
            <h1 class="ob-rise d1">Welcome to MoveWell</h1>
            <p class="ob-rise d2">Your exercises, your pace.</p>
          </div>
          <div class="ob-foot"><button class="btn big grad ob-next ob-rise d3" id="ob-hello">Get started</button></div>
        `;
        inner.querySelector("#ob-hello").onclick = () => this.onboardStep(this._obAfterHello);
      }
      if (n === "install") {
        // browsers inside other apps (Instagram, Facebook) usually cannot install, so Safari comes first there
        const inApp = !/Safari\//.test(navigator.userAgent);
        const device = /iPhone|iPod/.test(navigator.userAgent) ? "phone" : "iPad";
        const how = (inApp ? [["swap", "Open this page in Safari", "Look for a menu or a compass picture on this screen."]] : []).concat([
          ["share", "Tap Share", "It may be behind the three dots next to the web address."],
          ["addSquare", "Tap Add to Home Screen", "Scroll down to find it. Then tap Add."],
          ["leaf", "Open MoveWell", "Tap the new MoveWell picture on your Home Screen."]
        ]);
        inner.innerHTML = `
          <h1 class="ob-title ob-install-title">Put MoveWell on your ${device}</h1>
          <p class="ob-lead ob-install-lead">It opens like any other app, and your progress stays in one place.</p>
          <ol class="ob-install ob-stag">
            ${how.map((h, i) => `<li class="ob-plan"><span class="tile accent ob-goal-icon">${this.icon(h[0])}</span><span><strong>${i + 1}. ${h[1]}</strong><span class="ob-step-sub">${h[2]}</span></span></li>`).join("")}
          </ol>
          <p class="ob-ideas">You can also try it here first. If you add it later, you will need to set it up again.</p>
          <div class="ob-foot"><button class="btn big secondary ob-next" id="ob-skip-install">Just try it here for now</button></div>
        `;
        inner.querySelector("#ob-skip-install").onclick = () => this.onboardStep("name");
      }
      if (n === "name") {
        inner.innerHTML = `
          ${this.obHead("name")}
          <h1 class="ob-title">What should we call you?</h1>
          <p class="ob-lead">A few quick questions and you are ready to move.</p>
          <label class="ob-name"><span>First name <em class="ob-opt">(optional)</em></span>
            <input type="text" id="ob-name" placeholder="Your first name" autocomplete="given-name" value="${this.esc(d.name)}">
          </label>
          <div class="ob-foot"><button class="btn big grad ob-next" id="ob-next1">Continue</button></div>
        `;
        const go = () => { d.name = inner.querySelector("#ob-name").value.trim(); this.obGo("name", 1); };
        inner.querySelector("#ob-next1").onclick = go;
        inner.querySelector("#ob-name").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
        bindHead(() => this.obGo("name", -1));
      }
      if (n === "care") {
        const lines = [
          ["heart", "General exercises, not medical advice"],
          ["alert", "Stop if you feel sharp pain or anything feels wrong"],
          ["person", "If you can, check with your doctor or physical therapist first"]
        ];
        inner.innerHTML = `
          ${this.obHead("care")}
          <h1 class="ob-title">Before we start</h1>
          <div class="ob-care ob-stag">
            ${lines.map(l => `<div class="ob-plan"><span class="ob-plan-dot">${this.icon(l[0])}</span><span>${l[1]}</span></div>`).join("")}
          </div>
          <div class="ob-foot"><button class="btn big grad ob-next" id="ob-next-care">I understand</button></div>
        `;
        inner.querySelector("#ob-next-care").onclick = () => this.obGo("care", 1);
        bindHead(() => this.obGo("care", -1));
      }
      if (n === "goal") {
        const opts = [
          ["fitness", "Get fit and stay active", "Strength, stretching, yoga, cardio and more.", "arms"],
          ["rehab", "Ease aches and stiffness", "Gentle exercises for areas that feel sore or stiff, like your back, knee, or shoulder.", "medical"],
          ["both", "A bit of both", "Stay active and focus on an area that feels sore or stiff.", "sparkle"]
        ];
        inner.innerHTML = `
          ${this.obHead("goal")}
          <h1 class="ob-title">${d.name ? "What brings you here, " + this.esc(d.name) + "?" : "What brings you here?"}</h1>
          <p class="ob-lead">This helps us show you what matters to you. You can change it later in Settings.</p>
          <div class="ob-goal-list ob-stag" role="radiogroup" aria-label="Your goal">
            ${opts.map(o => `<button class="ob-why ${d.goal === o[0] ? "on" : ""}" role="radio" aria-checked="${d.goal === o[0]}" data-goal="${o[0]}">
              <span class="tile ${o[0] === "rehab" ? "teal" : o[0] === "both" ? "blue" : "accent"} ob-goal-icon">${this.icon(o[3])}</span>
              <span class="ob-why-text"><span class="ob-goal-name">${o[1]}</span><span class="ob-why-sub">${o[2]}</span></span>
              <span class="ob-check">${this.icon("check")}</span>
            </button>`).join("")}
          </div>
          <div class="ob-foot"><button class="btn big grad ob-next" id="ob-next-goal" ${d.goal ? "" : "disabled"}>${d.goal ? "Continue" : "Pick one to continue"}</button></div>
        `;
        inner.querySelectorAll(".ob-why").forEach(b => b.onclick = () => {
          d.goal = b.dataset.goal;
          inner.querySelectorAll(".ob-why").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
          const gb = inner.querySelector("#ob-next-goal"); gb.disabled = false; gb.textContent = "Continue";
        });
        inner.querySelector("#ob-next-goal").onclick = () => { if (d.goal) this.obGo("goal", 1); };
        inner.querySelector("#ob-back").onclick = () => this.obGo("goal", -1);
      }
      if (n === "fit") {
        const render = () => {
          inner.innerHTML = `
            ${this.obHead("fit")}
            <h1 class="ob-title">What would you like to do?</h1>
            <p class="ob-lead">Pick as many as you like. We will start you off with a routine or two and suggest more.</p>
            <div class="ob-goals ob-stag">
              ${this.OB_FIT.map(f => {
                const on = d.fitGoals.includes(f[0]);
                return `<button class="ob-goal ${on ? "on" : ""}" role="checkbox" aria-checked="${on}" data-f="${f[0]}">
                  <span class="tile ${f[3]} ob-goal-icon">${this.icon(f[2])}</span>
                  <span class="ob-goal-name">${f[1]}</span>
                  <span class="ob-check">${this.icon("check")}</span>
                </button>`;
              }).join("")}
            </div>
            <div class="ob-foot"><button class="btn big grad ob-next" id="ob-next-fit">${d.fitGoals.length ? "Continue" : "Skip for now"}</button></div>
          `;
          inner.querySelectorAll(".ob-goal").forEach(b => b.onclick = () => {
            const k = b.dataset.f;
            d.fitGoals = d.fitGoals.includes(k) ? d.fitGoals.filter(x => x !== k) : d.fitGoals.concat(k);
            b.classList.toggle("on"); b.setAttribute("aria-checked", b.classList.contains("on"));
            inner.querySelector("#ob-next-fit").textContent = d.fitGoals.length ? "Continue" : "Skip for now";
          });
          inner.querySelector("#ob-next-fit").onclick = () => this.obGo("fit", 1);
          inner.querySelector("#ob-back").onclick = () => this.obGo("fit", -1);
        };
        render();
      }
      if (n === "pain") {
        // gym and fitness choices live on their own step now, so this one is only about pain
        const groups = window.CONDITION_GROUPS.filter(g => g.id !== "grp-gym");
        const render2 = () => {
          const picked = groups.filter(g => d.groups.includes(g.id) && g.conditions.length);
          // most familiar options first; the rest wait behind "Show more"
          const all = picked.flatMap(g => g.conditions).filter(c => c !== "general");
          const per = Math.max(1, Math.floor(3 / Math.max(1, picked.length)));
          const shown = d.showMore ? all : picked.flatMap(g => g.conditions.filter(c => c !== "general").slice(0, per));
          inner.innerHTML = `
            ${this.obHead("pain")}
            <h1 class="ob-title">Where would you like to focus?</h1>
            <p class="ob-lead">Pick any areas you like. We will suggest an easy routine to begin with for each one.</p>
            <div class="ob-goals ob-stag">
              ${groups.map(g => {
                const on = d.groups.includes(g.id);
                return `<button class="ob-goal ${on ? "on" : ""}" role="checkbox" aria-checked="${on}" data-g="${g.id}">
                  <span class="tile ${g.color} ob-goal-icon">${this.icon(g.icon)}</span>
                  <span class="ob-goal-name">${this.esc(g.name)}</span>
                  <span class="ob-check">${this.icon("check")}</span>
                </button>`;
              }).join("")}
            </div>
            ${picked.length ? `
              <div class="ob-more">
                <div class="ob-more-t">Anything more specific? <span>(optional)</span></div>
                <p class="ob-more-lead">These are starting points. A professional can adjust them for you.</p>
                <div class="ob-chips">
                  ${shown.map(cid => `<button class="lib-chip ob-chip ${d.conditions.includes(cid) ? "on" : ""}" data-c="${cid}" aria-pressed="${d.conditions.includes(cid)}">${this.esc(this.condition(cid).name)}</button>`).join("")}
                  <button class="lib-chip ob-chip ${d.notSure ? "on" : ""}" id="ob-notsure" aria-pressed="${!!d.notSure}">None of these, keep it general</button>
                  ${all.length > shown.length || d.showMore ? `<button class="lib-chip ob-chip ob-chip-more" id="ob-showmore" aria-expanded="${!!d.showMore}">${d.showMore ? "Show fewer" : "Show more"}</button>` : ""}
                </div>
              </div>` : ""}
            <div class="ob-foot"><button class="btn big grad ob-next" id="ob-next2">${d.groups.length ? "Continue" : "Skip for now"}</button></div>
          `;
          inner.querySelectorAll(".ob-goal").forEach(b => b.onclick = () => {
            const id = b.dataset.g;
            if (d.groups.includes(id)) {
              d.groups = d.groups.filter(x => x !== id);
              const g = groups.find(x => x.id === id);
              d.conditions = d.conditions.filter(c => !g.conditions.includes(c));
            } else d.groups.push(id);
            const st = inner.scrollTop; render2(); inner.scrollTop = st;
            inner.querySelectorAll(".ob-stag > *").forEach(x => x.style.animation = "none");
            const again = inner.querySelector('.ob-goal[data-g="' + id + '"]'); if (again) again.focus({ preventScroll: true });
          });
          inner.querySelectorAll(".ob-chip[data-c]").forEach(ch => ch.onclick = () => {
            const cid = ch.dataset.c;
            const flip = () => {
              if (d.conditions.includes(cid)) d.conditions = d.conditions.filter(x => x !== cid); else d.conditions.push(cid);
              d.notSure = false;
              const ns = inner.querySelector("#ob-notsure");
              if (ns) { ns.classList.remove("on"); ns.setAttribute("aria-pressed", "false"); }
              ch.classList.toggle("on"); ch.setAttribute("aria-pressed", ch.classList.contains("on"));
            };
            // after-surgery routines are only added once the person confirms they are cleared to exercise
            if (cid === "post-surgery" && !d.conditions.includes(cid)) this.surgeryCheck(flip); else flip();
          });
          const ns = inner.querySelector("#ob-notsure");
          if (ns) ns.onclick = () => {
            d.notSure = !d.notSure;
            if (d.notSure) d.conditions = [];
            const st = inner.scrollTop; render2(); inner.scrollTop = st;
            inner.querySelectorAll(".ob-stag > *").forEach(x => x.style.animation = "none");
            const again = inner.querySelector("#ob-notsure"); if (again) again.focus({ preventScroll: true });
          };
          const sm = inner.querySelector("#ob-showmore");
          if (sm) sm.onclick = () => {
            d.showMore = !d.showMore;
            const st = inner.scrollTop; render2(); inner.scrollTop = st;
            inner.querySelectorAll(".ob-stag > *").forEach(x => x.style.animation = "none");
            const again = inner.querySelector("#ob-showmore"); if (again) again.focus({ preventScroll: true });
          };
          inner.querySelector("#ob-next2").onclick = () => this.obGo("pain", 1);
          bindHead(() => this.obGo("pain", -1));
        };
        render2();
      }
      if (n === "look") {
        inner.innerHTML = `
          ${this.obHead("look")}
          <h1 class="ob-title">Make it easy to read</h1>
          <p class="ob-lead">Tap a size. This screen changes so you can see it. You can fine-tune it later in Settings.</p>
          <div class="ob-sizes ob-stag" role="radiogroup" aria-label="Text size">
            ${[["normal", "Standard", 1.1], ["large", "Large", 1.4], ["huge", "Larger", 1.75]].map(([id, label, px]) => `
              <button class="ob-size ${d.textSize === id ? "on" : ""}" role="radio" aria-checked="${d.textSize === id}" data-ts="${id}"><span style="font-size:${px}rem">Aa</span><span class="ob-size-l">${label}</span></button>`).join("")}
          </div>
          <div class="ob-sub-t">Pick a color</div>
          <div class="ob-colors ob-stag" role="radiogroup" aria-label="Color">
            ${[["forest", "Green"], ["pink", "Pink"]].map(([id, label]) => `
              <button class="ob-color ${d.theme === id ? "on" : ""}" role="radio" aria-checked="${d.theme === id}" data-theme="${id}"><span class="sw sw-${id}"></span>${label}</button>`).join("")}
          </div>
          <div class="ob-foot"><button class="btn big grad ob-next" id="ob-next3">Continue</button></div>
        `;
        inner.querySelectorAll(".ob-size").forEach(b => b.onclick = () => {
          d.textSize = b.dataset.ts;
          this.applyTextSize(d.textSize);
          inner.querySelectorAll(".ob-size").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
        });
        inner.querySelectorAll(".ob-color").forEach(b => b.onclick = () => {
          d.theme = b.dataset.theme;
          document.documentElement.setAttribute("data-theme", d.theme);
          inner.querySelectorAll(".ob-color").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
        });
        inner.querySelector("#ob-next3").onclick = () => this.obGo("look", 1);
        bindHead(() => this.obGo("look", -1));
      }
      if (n === "done") {
        const plan = this.obPlannedTemplates();
        const first = this.firstSessionItems(plan[0]);
        const own = first.every(it => it.srcIdx >= 0);
        const names = plan.map(t => `<strong>${this.esc(t.name)}</strong>`).join(" and ");
        const gear = this.firstSessionGear(first);
        inner.innerHTML = `
          ${this.obHead("done")}
          <div class="ob-done ob-stag">
            <h1 class="ob-title">${d.name ? "You are all set, " + this.esc(d.name) + "." : "You are all set."}</h1>
            <p class="ob-lead">${own ? "Here is a short start from your new routine." : "Here is a gentle start you can do right where you are."}</p>
            <section class="ob-first card">
              <div class="ob-first-head"><h2>Your first session</h2><span class="ob-first-time">${this.icon("clock")} About ${this.firstSessionMinutes(first)} min</span></div>
              <ol>
                ${first.map((it, i) => {
                  const dose = this.doseText(Object.assign({}, it, { sets: 0 }));
                  return `<li><span class="ob-first-num" aria-hidden="true">${i + 1}</span><span><strong>${this.esc(it.variant || this.ex(it.exId).name)}</strong><span class="ob-step-sub">${dose.charAt(0).toUpperCase() + dose.slice(1)}</span></span></li>`;
                }).join("")}
              </ol>
              ${gear ? `<p class="ob-first-gear">You will need ${gear}.</p>` : ""}
            </section>
            <p class="ob-ideas">Waiting for you on Home: ${names}. You can change ${plan.length === 1 ? "it" : "them"} any time.</p>
          </div>
          <div class="ob-foot"><button class="btn big grad ob-next" id="ob-start">${this.icon("play")} Start my first session</button><button class="btn big secondary ob-look" id="ob-finish">Look around first</button></div>
        `;
        inner.querySelector("#ob-start").onclick = () => this.finishOnboarding(true);
        inner.querySelector("#ob-finish").onclick = () => this.finishOnboarding();
        bindHead(() => this.obGo("done", -1));
      }
      inner.scrollTop = 0;
      // the welcome and install screens have no answers to keep
      if (n !== "hello" && n !== "install") try { localStorage.setItem(OB_DRAFT_KEY, JSON.stringify({ d, step: n })); } catch (e) { /* private mode: nothing to keep */ }
      // move focus to the new heading so VoiceOver announces each step
      const h = inner.querySelector("h1");
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    },
    // ---------- the short first session offered on the last onboarding step ----------
    // Three exercises, one set each, from the routine we picked. Only gentle or moderate ones that need
    // nothing more than ordinary furniture, so it can be done on the spot. srcIdx points back at the routine.
    FIRST_GEAR: { none: "", chair: "a chair", wall: "a wall", doorway: "a doorway", towel: "a towel", table: "a table" },
    firstSessionItems(t) {
      const usable = (tpl, level) => this.routineFromTemplate(tpl).items.map((it, i) => Object.assign(it, { sets: 1, srcIdx: i })).filter(it => {
        const ex = this.ex(it.exId);
        return !it.groupId && (ex.level || 1) === level && this.itemSeconds(it) <= 130 &&
          (ex.equipment || []).some(e => e in this.FIRST_GEAR);
      });
      const picked = usable(t, 1).concat(usable(t, 2)).slice(0, 3).sort((a, b) => a.srcIdx - b.srcIdx);
      // gym and cardio routines may not have three of these. Fill in from the gentle routine, but never for
      // someone who came with a sore area or after surgery: they only get what is in their own routine.
      const sore = (t.conditions || []).some(c => c !== "general");
      if (!picked.length || (picked.length < 3 && !sore)) {
        const gentle = window.TEMPLATES.find(x => x.id === "tpl-gentle-full");
        usable(gentle, 1).forEach(it => {
          if (picked.length < 3 && !picked.some(p => p.exId === it.exId)) picked.push(Object.assign(it, { srcIdx: -1 }));
        });
      }
      return picked;
    },
    itemSeconds(it) {
      const per = it.timeSec > 0 ? it.timeSec : it.hold > 0 ? it.hold * Math.max(1, it.reps || 1) : (it.reps || 10) * 4;
      return per * (it.perSide ? 2 : 1);
    },
    FIRST_REST: 30, // seconds between exercises in the first session
    firstSessionMinutes(items) {
      const sec = items.reduce((sum, it) => sum + this.itemSeconds(it) + (it.perSide ? 30 : 15), 0) + this.FIRST_REST * (items.length - 1);
      return Math.max(1, Math.round(sec / 60));
    },
    firstSessionGear(items) {
      const need = [];
      items.forEach(it => {
        const eq = this.ex(it.exId).equipment;
        if (eq.includes("none") || eq.some(e => need.includes(this.FIRST_GEAR[e]))) return;
        need.push(this.FIRST_GEAR[eq.find(e => e in this.FIRST_GEAR)]);
      });
      return need.length < 2 ? need.join("") : need.slice(0, -1).join(", ") + " and " + need[need.length - 1];
    },
    // startNow: go straight into the short first session instead of Home
    finishOnboarding(startNow) {
      if (this.state.onboarded) return; // guard against double-taps
      const d = this._obData;
      const p = this.state.profile;
      p.name = d.name;
      p.conditions = d.goal === "fitness" ? [] : d.conditions;
      p.goal = d.goal || "both";
      p.textSize = d.textSize;
      p.theme = d.theme;
      // add the starter routines shown on the last onboarding step
      const plan = this.obPlannedTemplates();
      const starters = plan.map(t => this.routineFromTemplate(t));
      this.state.routines.push(...starters);
      p.suggested = this.obSuggestedTemplates().map(t => t.id);
      try { localStorage.removeItem(OB_DRAFT_KEY); } catch (e) { /* ignore */ }
      this.state.onboarded = true;
      this.state.safetyAck = true; // they just read it on the safety step
      this.save(); this.applyAppearance();
      document.getElementById("onboard").classList.remove("open");
      this.showPage("home");
      if (startNow) this.startFirstSession(starters[0], this.firstSessionItems(plan[0]));
    },
    templateItem(entry) {
      const o = typeof entry === "string" ? { id: entry } : entry;
      const ex = this.ex(o.id);
      if (!ex) return null;
      const item = {
        exId: o.id,
        sets: o.sets != null ? o.sets : (ex.dose.sets || 1),
        reps: o.reps != null ? o.reps : (ex.dose.reps || 0),
        hold: o.hold != null ? o.hold : (ex.dose.hold || 0),
        timeSec: o.timeSec != null ? o.timeSec : (ex.dose.timeSec || 0),
        perSide: o.perSide != null ? !!o.perSide : !!ex.dose.perSide
      };
      // only keep a version the exercise really has
      if (o.variant && (ex.variations || []).some(v => v.name === o.variant)) item.variant = o.variant;
      return item;
    },
    routineFromTemplate(t) {
      const r = {
        id: this.uid(),
        name: t.name,
        desc: t.desc,
        onHome: true,
        archived: false,
        // template items are exercise ids, or objects like { id, sets: 1, variant: "Version Name" }
        // that override parts of the exercise's default dose. t.warmup uses the same format.
        warmupItems: (t.warmup || []).map(e => this.templateItem(e)).filter(Boolean),
        items: t.items.map(e => this.templateItem(e)).filter(Boolean)
      };
      if (t.kind) r.kind = t.kind;
      return r;
    }
  };

  // ---------- boot ----------
  document.addEventListener("DOMContentLoaded", () => {
    App.load();
    App.applyAppearance();
    App.bindHaptics();
    document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = App.icon(el.dataset.icon); });
    document.querySelectorAll(".nav-btn").forEach(b => b.onclick = () => App.showPage(b.dataset.page));
    document.getElementById("btn-settings").onclick = () => App.openSettings();
    document.getElementById("modal-close").onclick = () => App.closeModal();
    document.getElementById("modal-back").onclick = () => App.modalBack();
    document.getElementById("modal-backdrop").onclick = () => App.closeModal();
    if (!App.state.onboarded) App.startOnboarding();
    else {
      App.showPage("home");
      App.offerSessionResume();
    }
  });
})();
