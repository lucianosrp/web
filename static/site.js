/* site.js: theme toggle (every page) and the home "deck": the archive list, preview card
   and isometric stack. The page works without it: the stack is drawn server-side with the
   newest post pulled out, rows and plates are plain links, tag chips link to tag pages. */
(() => {
"use strict";
const root = document.documentElement;

/* ---------- theme ---------- */
const sys = matchMedia("(prefers-color-scheme: dark)");
const themeBtn = document.querySelector("[data-theme-toggle]");
const current = () => root.dataset.theme || (sys.matches ? "dark" : "light");
const syncTheme = () => {
  const t = current();
  themeBtn?.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
  if (root.dataset.theme) {
    const bg = getComputedStyle(document.body).backgroundColor;
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", bg));
  }
};
if (themeBtn) {
  themeBtn.hidden = false;
  themeBtn.addEventListener("click", () => {
    const t = current() === "dark" ? "light" : "dark";
    root.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch (e) {}
    syncTheme();
  });
  sys.addEventListener("change", syncTheme);
  syncTheme();
}

/* ---------- home deck ---------- */
const deck = document.querySelector("[data-deck]");
if (!deck) return;
const rows = [...deck.querySelectorAll(".rows li")];
const stack = deck.querySelector(".stack");
const plates = new Map([...deck.querySelectorAll(".pl")].map(p => [+p.dataset.i, p]));
const card = deck.querySelector("[data-card]");
const c = Object.fromEntries([...card.querySelectorAll("[data-c]")].map(el => [el.dataset.c, el]));
const count = deck.querySelector("[data-count]");
const chips = [...document.querySelectorAll("[data-chips] a[data-tag]")];
const explode = deck.querySelector("[data-explode]");

let sel = 0, hover = null, tag = "";
const matches = i => !tag || rows[i].dataset.tags.includes("|" + tag + "|");

function render() {
  const a = hover ?? sel;
  plates.forEach((p, i) => {
    p.classList.toggle("on", i === a);
    p.classList.toggle("up", i < a);
    p.classList.toggle("dim", i !== a && !matches(i));
  });
  rows.forEach((r, i) => {
    r.classList.toggle("on", i === a);
    r.hidden = !matches(i);
  });
  const r = rows[a], link = r.querySelector("a");
  c.n.textContent = r.dataset.n;
  c.d.textContent = r.dataset.d;
  c.m.textContent = r.dataset.m;
  c.t.textContent = r.querySelector(".t").textContent;
  c.t.href = c.u.href = link.href;
  c.x.textContent = r.dataset.x;
  c.g.textContent = r.dataset.g;
}

// Rows preview on hover / keyboard focus; clicking still opens the post
rows.forEach((r, i) => {
  r.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { hover = i; render(); } });
  r.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { hover = null; render(); } });
  r.addEventListener("focusin", () => { hover = i; render(); });
  r.addEventListener("focusout", () => { hover = null; render(); });
});

// Prerender the post on the pulled-out plate. The speculation rules in base.html only see
// HTML <a> links, not the SVG plates, so add a list rule for that one URL. Replacing the
// script drops the previous prerender, so at most one plate is ever prerendered.
const canSpec = HTMLScriptElement.supports?.("speculationrules");
let specEl = null, specUrl = "";
function preload(i) {
  const url = rows[i].querySelector("a").href;
  if (!canSpec || url === specUrl) return;
  specUrl = url;
  specEl?.remove();
  specEl = document.createElement("script");
  specEl.type = "speculationrules";
  specEl.textContent = JSON.stringify({ prerender: [{ source: "list", urls: [url] }] });
  document.head.append(specEl);
}

// Plates: the first click pins that post in the card (and prerenders it),
// a click on the pulled-out one opens it
plates.forEach((p, i) => {
  const active = () => i === (hover ?? sel);
  let dwell;
  p.addEventListener("click", e => {
    if (active()) return;
    e.preventDefault();
    sel = i; hover = null;
    if (!matches(i)) setTag("");
    render();
    preload(i);
  });
  // Pulled-out plate: prerender after a short hover, or right away on press
  p.addEventListener("pointerenter", () => { if (active()) dwell = setTimeout(() => preload(i), 200); });
  p.addEventListener("pointerleave", () => clearTimeout(dwell));
  p.addEventListener("pointerdown", () => { if (active()) preload(i); });
});

// Tag filter: chips become toggle buttons that filter in place
function setTag(t) {
  tag = t;
  chips.forEach(ch => ch.setAttribute("aria-pressed", String(ch.dataset.tag === t)));
  const n = rows.filter((r, i) => matches(i)).length;
  count.textContent = n + (n === 1 ? " post" : " posts");
}
chips.forEach(ch => {
  ch.setAttribute("role", "button");
  const pick = e => {
    e.preventDefault();
    setTag(ch.dataset.tag);
    const first = rows.findIndex((r, i) => matches(i));
    sel = first < 0 ? 0 : first; hover = null;
    render();
  };
  ch.addEventListener("click", pick);
  ch.addEventListener("keydown", e => { if (e.key === " ") pick(e); });
});
setTag("");

// Explode / collapse the stack
if (explode && stack) {
  explode.hidden = false;
  explode.addEventListener("click", () => {
    const on = stack.classList.toggle("x");
    explode.setAttribute("aria-pressed", String(on));
    explode.querySelector("span").textContent = on ? "Collapse" : "Explode";
  });
}
})();
