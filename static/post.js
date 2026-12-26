/* post.js: reading tools for a single post (loaded by page.html only).
   Copy buttons, footnote previews, reading progress, TOC scroll-spy, section bar, j/k/c keys. */
(() => {
"use strict";

// Copy button on code blocks
document.querySelectorAll(".prose pre > code").forEach(code => {
  const pre = code.parentElement;
  const wrap = document.createElement("div");
  wrap.className = "code-card";
  pre.replaceWith(wrap);
  wrap.appendChild(pre);
  const btn = document.createElement("button");
  btn.className = "copy-btn";
  btn.type = "button";
  btn.textContent = "Copy";
  btn.addEventListener("click", () => {
    navigator.clipboard.writeText(code.innerText).then(() => {
      btn.textContent = "Copied";
      setTimeout(() => { btn.textContent = "Copy"; }, 1500);
    });
  });
  wrap.appendChild(btn);
});

// Footnote hover previews: clone each note into a popover under its marker
document.querySelectorAll(".footnote-reference a").forEach(ref => {
  const note = document.getElementById(ref.getAttribute("href").split("#")[1]);
  if (!note || !note.querySelector("p")) return;
  const pop = document.createElement("span");
  pop.className = "footnote-popover";
  pop.setAttribute("role", "tooltip");
  pop.innerHTML = note.querySelector("p").innerHTML;
  pop.querySelector('a[href*="#fr-"]')?.remove();
  ref.parentElement.appendChild(pop);
});

// Wide screens show the TOC as a sticky rail, which is never collapsed
const tocWide = matchMedia("(min-width: 1200px)");
const tocOpen = () => { if (tocWide.matches) document.querySelector(".toc")?.setAttribute("open", ""); };
tocWide.addEventListener("change", tocOpen);
tocOpen();

// Reading progress (top bar + rail bar) and TOC scroll-spy.
// Each TOC link's underline fills (--p, 0..1) with how far the reader is through
// that section; a section runs to the next heading of the same or higher level.
const READ_LINE = 120;   // a heading above this line counts as being read
const JUMP_TO = 100;     // where j/k land a heading
const topBar = document.querySelector(".read-bar");
const rail = document.querySelector(".toc-rail");
const railBar = document.querySelector(".rail-bar");
const railPct = document.querySelector(".rail-pct");
const railMinutes = rail ? +rail.dataset.minutes : 0;
const railLeft = document.querySelector(".rail-left");
const railNext = document.querySelector(".rail-next");
const railCopy = document.querySelector(".rail-copy");

// Footnotes whose markers are on screen are mirrored into the rail
const railNotes = document.querySelector(".rail-notes");
const noteRefs = [...document.querySelectorAll(".footnote-reference a")];
let shownNotes = "";
const updateNotes = () => {
  if (!railNotes || !noteRefs.length) return;
  const ids = [...new Set(noteRefs
    .filter(r => { const b = r.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; })
    .map(r => r.hash.slice(1)))];
  const key = ids.join();
  if (key === shownNotes) return;
  shownNotes = key;
  railNotes.hidden = !ids.length;
  railNotes.querySelector("ol").innerHTML = ids.map(id => {
    const note = document.getElementById(id)?.querySelector("p");
    if (!note) return "";
    const body = note.cloneNode(true);
    body.querySelector('a[href*="#fr-"]')?.remove();
    return `<li><a class="rail-note-num" href="#${id}">[${id.replace("fn-", "")}]</a> ${body.innerHTML}</li>`;
  }).join("");
};
const tocItems = [...document.querySelectorAll('.toc a[href*="#"]')]
  .map(a => ({ a, h: document.getElementById(decodeURIComponent(a.hash.slice(1))) }))
  .filter(t => t.h);
const levels = tocItems.map(t => +t.h.tagName[1]);
const contentEnd = document.querySelector(".post-nav") || document.querySelector("article");

// Narrow screens: a sticky "Section › Subsection" bar replaces the rail
const sectionBar = document.querySelector(".section-bar");
const sbLinks = sectionBar ? [sectionBar.querySelector(".sb-h2"), sectionBar.querySelector(".sb-h3")] : [];
let sbKey = "";
const updateSectionBar = (active, reading, endTop) => {
  if (!sectionBar) return;
  let parent = -1;
  for (let j = active - 1; j >= 0 && levels[active] > levels[0]; j--) {
    if (levels[j] < levels[active]) { parent = j; break; }
  }
  const trail = parent >= 0 ? [tocItems[parent], tocItems[active]] : [tocItems[active]];
  const key = trail.map(t => t.h.id).join();
  if (key !== sbKey) {
    sbKey = key;
    sbLinks.forEach((a, i) => {
      a.textContent = trail[i] ? trail[i].a.textContent : "";
      if (trail[i]) a.href = trail[i].a.getAttribute("href"); else a.removeAttribute("href");
    });
    sectionBar.classList.toggle("has-sub", trail.length > 1);
  }
  sectionBar.classList.toggle("show", reading && endTop > sectionBar.offsetHeight);
};

let activeId = null;
let ticking = false;
const update = () => {
  ticking = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const done = max > 0 ? Math.min(1, scrollY / max) : 1;
  if (topBar) topBar.style.transform = `scaleX(${done})`;
  if (railBar) {
    railBar.style.setProperty("--done", done.toFixed(3));
    railPct.textContent = Math.round(done * 100) + "%";
    const left = Math.ceil(railMinutes * (1 - done));
    railLeft.textContent = done >= 1 ? "Done" : left <= 1 ? "< 1 min left" : `~${left} min left`;
    railNext?.classList.toggle("show", done >= 0.9);
    updateNotes();
  }
  if (!tocItems.length) return;
  const tops = tocItems.map(t => t.h.getBoundingClientRect().top);
  const endTop = contentEnd.getBoundingClientRect()[contentEnd.matches("article") ? "bottom" : "top"];
  let active = 0;
  tocItems.forEach((t, i) => {
    if (tops[i] <= READ_LINE) active = i;
    let j = i + 1;
    while (j < tocItems.length && levels[j] > levels[i]) j++;
    const stop = j < tocItems.length ? tops[j] : endTop;
    const p = done >= 1 ? 1 : Math.min(1, Math.max(0, (READ_LINE - tops[i]) / (stop - tops[i])));
    t.a.style.setProperty("--p", p.toFixed(3));
  });
  tocItems.forEach((t, i) => t.a.classList.toggle("active", i === active));
  activeId = tops[0] <= READ_LINE ? tocItems[active].h.id : null;
  updateSectionBar(active, activeId !== null, endTop);
};
const schedule = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", schedule);
update();

// Copy a link to the section being read (canonical URL, not localhost)
const copyLink = () => {
  const url = rail.dataset.permalink + (activeId ? "#" + activeId : "");
  navigator.clipboard.writeText(url).then(() => {
    railCopy.textContent = "Copied";
    setTimeout(() => { railCopy.textContent = "Copy link"; }, 1500);
  });
};
railCopy?.addEventListener("click", copyLink);

// j / k: jump to the next / previous section heading; c: copy section link
if (tocItems.length) {
  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key === "c" && railCopy && getSelection().isCollapsed) { e.preventDefault(); copyLink(); return; }
    if (e.key !== "j" && e.key !== "k") return;
    const tops = tocItems.map(t => t.h.getBoundingClientRect().top);
    const i = e.key === "j"
      ? tops.findIndex(t => t > JUMP_TO + 2)
      : tops.findLastIndex(t => t < JUMP_TO - 2);
    if (i < 0) return;
    e.preventDefault();
    scrollTo({ top: scrollY + tops[i] - JUMP_TO });
  });
}
})();
