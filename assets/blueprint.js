/* Finding Home — Blueprint behaviour */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // ── helpers ────────────────────────────────────────────────
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const fmtSpec = (arr) => arr.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");

  // ── wireframe modal ────────────────────────────────────────
  const dlg = $("#wfmodal");
  const view = $("#modalView");
  const side = $("#modalSide");

  function openWF(id) {
    const w = window.WF && window.WF[id];
    if (!w || !dlg) return;
    view.innerHTML = w.draw;
    const map = w.map || {};
    side.innerHTML = `
      <div class="meta">${esc(w.id)} · ${esc(w.groupLabel)} · ${esc(w.kind)}</div>
      <h3 id="modalTitle">${esc(w.title)}</h3>
      <p class="purpose">${esc(w.purpose)}</p>
      <h4>Notes</h4>
      <ol class="notes-list">${w.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ol>
      <h4>Specification</h4>
      <dl class="spec">${fmtSpec(w.spec)}</dl>
      <h4>States &amp; data</h4>
      <div class="kvgrid">
        <div class="kv"><b>States</b>${esc(w.states)}</div>
        <div class="kv"><b>Data</b>${esc(w.data)}</div>
        <div class="kv"><b>Maps to</b>${esc(map.entities || "")} → ${esc(map.endpoints || "")}</div>
      </div>`;
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    $(".modal-close", dlg).focus();
  }
  function closeWF() {
    if (!dlg) return;
    if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
  }
  $$(".wfcard").forEach(card => card.addEventListener("click", () => openWF(card.dataset.id)));
  if (dlg) {
    $(".modal-close", dlg).addEventListener("click", closeWF);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) closeWF(); });
  }

  // ── wireframe filter ───────────────────────────────────────
  $$("[data-wfgroup]").forEach(btn => {
    if (btn.tagName !== "BUTTON") return;
    btn.addEventListener("click", () => {
      $$("[data-wfgroup]").filter(b => b.tagName === "BUTTON").forEach(b => b.classList.remove("on"));
      btn.classList.add("on");
      const g = btn.dataset.wfgroup;
      $$(".wfcard").forEach(c => { c.style.display = (g === "all" || c.dataset.wfgroup === g) ? "" : "none"; });
    });
  });

  // ── lens filter ────────────────────────────────────────────
  $$("[data-lensfilter]").forEach(btn => {
    btn.addEventListener("click", () => {
      $$("[data-lensfilter]").forEach(b => b.classList.remove("on"));
      btn.classList.add("on");
      const g = btn.dataset.lensfilter;
      $$(".lens").forEach(c => { c.style.display = (g === "all" || c.dataset.lensgroup === g) ? "" : "none"; });
    });
  });

  // ── scoring ────────────────────────────────────────────────
  const chks = $$(".scorechk");
  const scoreNow = $("#scoreNow");
  const scoreMax = $("#scoreMax");
  const total = chks.length;

  function refresh() {
    const on = chks.filter(c => c.checked).length;
    if (scoreNow) scoreNow.textContent = String(on);
    if (scoreMax) scoreMax.textContent = "/ " + total;
    document.querySelectorAll(".topscore b").forEach(b => { b.textContent = String(on); });
  }
  chks.forEach(c => c.addEventListener("change", refresh));
  refresh();

  $$("[data-reset]").forEach(b => b.addEventListener("click", () => {
    chks.forEach(c => { c.checked = c.dataset.v3 === "1"; });
    refresh();
  }));

  function csv() {
    const rows = [["Group", "Lens", "Criterion", "Check", "Round 1", "Round 2", "Round 3", "My score", "Source"]];
    chks.forEach(c => rows.push([
      c.dataset.group, c.dataset.lens, c.dataset.criterion, c.dataset.check,
      c.dataset.v1 === "1" ? "pass" : "fail",
      c.dataset.v2 === "1" ? "pass" : "fail",
      c.dataset.v3 === "1" ? "pass" : "fail",
      c.checked ? "pass" : "",
      c.dataset.source || ""
    ]));
    const out = "\uFEFF" + rows.map(r => r.map(s => '"' + String(s).replace(/"/g, '""') + '"').join(",")).join("\r\n");
    return out;
  }
  function downloadCSV() {
    const blob = new Blob([csv()], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Finding-Home-Blueprint-Scorecard.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  $$("[data-download]").forEach(b => b.addEventListener("click", downloadCSV));

  // ── scroll spy ─────────────────────────────────────────────
  const navs = $$(".topnav a");
  const ids = navs.map(a => a.getAttribute("href").slice(1));
  const sections = ids.map(id => document.getElementById(id)).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          navs.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    sections.forEach(s => io.observe(s));
  }
})();
