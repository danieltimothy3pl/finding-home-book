/* Finding Home — production site behaviour (no trackers, local-first) */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // ── reader: size & theme ──────────────────────────────────
  const reader = $("#reader");
  const chapter = $("#chapter");
  const sizes = [19, 21, 24];
  const themes = ["paper", "sepia", "night"];
  let size = Math.min(2, Math.max(0, parseInt(store.get("fh-size", "0"), 10) || 0));
  let theme = store.get("fh-theme", "paper");
  if (!themes.includes(theme)) theme = "paper";

  function applyReader() {
    if (!reader) return;
    reader.dataset.theme = theme;
    if (chapter) chapter.style.fontSize = sizes[size] + "px";
    $$("[data-theme-btn]").forEach(b => b.classList.toggle("on", b.dataset.themeBtn === theme));
    $$("[data-size-btn]").forEach(b => {
      const v = b.dataset.sizeBtn;
      b.classList.toggle("on", (v === "down" && size === 0) || (v === "up" && size === 2));
    });
    const lbl = $("#sizeLabel");
    if (lbl) lbl.textContent = sizes[size] + " px";
  }
  $$("[data-size-btn]").forEach(b => b.addEventListener("click", () => {
    size = Math.min(2, Math.max(0, size + (b.dataset.sizeBtn === "up" ? 1 : -1)));
    store.set("fh-size", String(size)); applyReader();
  }));
  $$("[data-theme-btn]").forEach(b => b.addEventListener("click", () => {
    theme = b.dataset.themeBtn; store.set("fh-theme", theme); applyReader();
  }));
  const resetBtn = $("[data-reset-reader]");
  if (resetBtn) resetBtn.addEventListener("click", () => {
    size = 0; theme = "paper"; store.set("fh-size", "0"); store.set("fh-theme", "paper"); applyReader();
  });
  applyReader();

  // ── reading progress bar ──────────────────────────────────
  const bar = $("#readBar");
  const readWrap = $("#read");
  function progress() {
    if (!bar || !readWrap) return;
    const r = readWrap.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const total = Math.max(1, r.height - vh * .35);
    const p = Math.min(1, Math.max(0, (-r.top + vh * .2) / total));
    bar.style.width = (p * 100).toFixed(1) + "%";
  }
  window.addEventListener("scroll", progress, { passive: true });
  window.addEventListener("resize", progress);
  progress();

  // ── scroll spy ────────────────────────────────────────────
  const navs = $$(".s-nav a[href^='#']");
  const secs = navs.map(a => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
  if ("IntersectionObserver" in window && secs.length) {
    const io = new IntersectionObserver((es) => es.forEach(e => {
      if (e.isIntersecting) navs.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-40% 0px -55% 0px" });
    secs.forEach(s => io.observe(s));
  }

  // ── timeline filter ───────────────────────────────────────
  $$(".tl-chip").forEach(btn => btn.addEventListener("click", () => {
    $$(".tl-chip").forEach(b => b.classList.remove("on"));
    btn.classList.add("on");
    const f = btn.dataset.filter;
    $$(".tl-item").forEach(it => it.classList.toggle("hide", !(f === "all" || it.dataset.decade === f)));
  }));

  // ── companion editor (local-first, never sent) ────────────
  const prompts = $$(".s-prompt");
  const eprompt = $("#eprompt");
  const ta = $("#reflection");
  const saved = $("#savedNote");
  let current = 0;
  function loadPrompt(i) {
    current = i;
    prompts.forEach((p, j) => p.classList.toggle("on", j === i));
    if (eprompt) eprompt.textContent = prompts[i].dataset.q || "";
    if (ta) ta.value = store.get("fh-reflection-" + i, "");
    if (saved) saved.textContent = ta && ta.value ? "Restored from this device" : "Nothing written yet — saved on this device as you type";
  }
  prompts.forEach((p, i) => p.addEventListener("click", () => loadPrompt(i)));
  let saveTimer = null;
  if (ta) ta.addEventListener("input", () => {
    const v = ta.value;
    if (saved) saved.textContent = "Saving…";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      store.set("fh-reflection-" + current, v);
      const t = new Date();
      if (saved) saved.textContent = "Saved on this device · " + String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0") + " · never sent";
    }, 500);
  });
  const dl = $("#downloadReflection");
  if (dl) dl.addEventListener("click", () => {
    const i = current;
    const body = (eprompt ? eprompt.textContent + "\n\n" : "") + (ta ? ta.value : "") + "\n\n— Finding Home · Dayo Odutayo";
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "finding-home-reflection-" + (i + 1) + ".txt";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  if (prompts.length) loadPrompt(0);

  // ── editions dialog (honest preview state) ────────────────
  const dlg = $("#notifyDialog");
  function openNotify(name) {
    if (!dlg) return;
    const t = $("#notifyName");
    if (t && name) t.textContent = name;
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  $$("[data-notify]").forEach(b => b.addEventListener("click", () => openNotify(b.dataset.notify)));
  if (dlg) {
    $$("[data-close]", dlg).forEach(b => b.addEventListener("click", () => {
      if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
    }));
    dlg.addEventListener("click", e => { if (e.target === dlg) { if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); } });
  }
})();
