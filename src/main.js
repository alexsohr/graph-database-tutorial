import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './style.css';
import { chapters, lessons } from './course/index.js';
import { Stage } from './scene.js';
import { esc, inline, paras, highlight, lineSet } from './text.js';
import { icon } from './icons.js';
import { pages, bindPage } from './pages.js';
import { store } from './store.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NAV = [['learn', 'Learn', 'book'], ['practice', 'Practice', 'code'], ['cheatsheets', 'Cheatsheets', 'sheet'], ['challenges', 'Challenges', 'cup'], ['progress', 'Progress', 'bars']];
const pad = (n) => String(n).padStart(2, '0');
const app = $('#app');
let cur = { lesson: null, step: 0 }, stage = null, tab = null, open = new Set();

app.className = 'app';
app.innerHTML = `
<header class="topbar">
  <button class="tool-btn tool-btn--icon topbar__menu" aria-label="Open the course menu">${icon('menu')}</button>
  <a class="brand" href="#/${lessons[0].slug}"><svg class="brand__mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" class="bm-tile"/><path class="bm-line" d="M16 10 9 21M16 10l7 11M9 21h14"/><path class="bm-top" d="m16 5.500 5 2.600-5 2.600-5-2.600z"/><path class="bm-cell" d="m9 18.500 5 2.600-5 2.600-5-2.600zM23 18.500l5 2.600-5 2.600-5-2.600z"/></svg><span class="brand__name">Graph <mark>Lab</mark></span></a>
  <nav class="nav" aria-label="Sections">${NAV.map(([id, t, i]) => `<a class="nav__item" data-nav="${id}" href="#/${id === 'learn' ? lessons[0].slug : id}">${icon(i)}<span>${t}</span></a>`).join('')}</nav>
  <div class="topbar__tools">
    <button class="search" aria-label="Search lessons">${icon('search')}<span class="search__hint">Search topics, patterns...</span><kbd>Ctrl K</kbd></button>
    <button class="tool-btn tool-btn--icon" data-theme-btn aria-label="Switch between light and dark"></button>
    <a class="author" href="https://byte-sized-algorithms.vercel.app/" target="_blank" rel="noreferrer"><span class="author__text"><small>design after</small><b><mark>Algo Lab</mark></b></span></a>
  </div>
</header>
<div class="workspace">
  <aside class="sidebar" aria-label="Course">
    <div class="sidebar__head">${icon('folder', 'sidebar__icon')}<h2>Course</h2><span>${lessons.length} lessons</span></div>
    <nav class="tree"></nav>
    <a class="progress-pill" href="#/progress"><strong>Progress</strong><span class="meter"><span></span></span><span class="progress-pill__count"></span></a>
  </aside>
  <main class="view"></main>
</div>
<div class="scrim"></div><div class="finder" hidden></div>`;
const view = $('.view'), tree = $('.tree');

function drawTree() {
  const done = store.done();
  tree.innerHTML = chapters.map((c, i) => `<div class="tree__chapter ${open.has(c.id) ? 'is-open' : ''} ${cur.lesson?.chapter === c ? 'is-current' : ''}">
    <button class="tree__row" data-ch="${c.id}" aria-expanded="${open.has(c.id)}">${icon('caret', 'tree__caret')}${icon('folder', 'tree__folder')}<span class="tree__title">${pad(i + 1)}. ${esc(c.title)}</span><span class="tree__count">${c.lessons.filter((l) => done.has(l.slug)).length}/${c.lessons.length}</span></button>
    <div class="tree__fold"><ol class="tree__lessons">${c.lessons.map((l) => `<li><a class="tree__lesson ${l === cur.lesson ? 'is-active' : ''} ${done.has(l.slug) ? 'is-done' : ''}" href="#/${l.slug}" ${l === cur.lesson ? 'aria-current="page"' : ''}>${icon('file')}<span>${esc(l.title)}</span></a></li>`).join('')}</ol></div></div>`).join('');
  $('.progress-pill .meter span').style.width = `${(done.size / lessons.length) * 100}%`;
  $('.progress-pill__count').textContent = `${done.size} / ${lessons.length}`;
}
tree.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ch]'); if (!b) return;
  const id = b.dataset.ch; open.has(id) ? open.delete(id) : open.add(id);
  b.parentElement.classList.toggle('is-open', open.has(id)); b.setAttribute('aria-expanded', open.has(id));
});

// the little staircase in the lesson header: one tread per lesson in the chapter
function stairs(n, at) {
  const w = Math.min(16, 74 / (n + 1)), U = [0.9, 0.42], V = [0.9, -0.42], d = 17, up = Math.min(5, 15 / n);
  let s = '';
  for (let i = n - 1; i >= 0; i--) {
    const x = 2 + i * w * 0.72, y = 42 - i * w * 0.335, h = 5 + i * up, L = [x, y - h], F = [x + U[0] * d, y - h + U[1] * d], R = [F[0] + V[0] * w, F[1] + V[1] * w], K = [L[0] + V[0] * w, L[1] + V[1] * w];
    const p = (a) => a.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L'), dn = (q) => [q[0], q[1] + h];
    s += `<g class="${i < at ? 'is-done' : i === at ? 'is-current' : ''}"><path class="stairs__riser" d="M${p([L, F, dn(F), dn(L)])}Z"/><path class="f-blush" d="M${p([F, R, dn(R), dn(F)])}Z"/><path fill="url(#st-h)" d="M${p([F, R, dn(R), dn(F)])}Z"/><path class="stairs__tread" d="M${p([L, F, R, K])}Z"/><path class="s-ink" d="M${p([L, F, R, K])}ZM${p([L, dn(L), dn(F), dn(R), R])}M${p([F, dn(F)])}"/></g>`;
  }
  return `<svg class="stairs" width="72" height="54" viewBox="0 0 72 54" aria-hidden="true"><defs><pattern id="st-h" width="3.200" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><rect class="p-coral" width="1.800" height="8"/></pattern></defs>${s}</svg>`;
}

function mountLesson(l) {
  const c = l.chapter;
  view.className = 'view view--lesson';
  view.innerHTML = `<section class="card lesson">
    <header class="lesson__head"><h1>${esc(l.title)}</h1><div class="trail"><div class="trail__text"><span class="trail__chapter"><span class="trail__num">${pad(chapters.indexOf(c) + 1)}</span>${esc(c.title)}</span><span class="trail__lesson eyebrow">Lesson ${c.lessons.indexOf(l) + 1} of ${c.lessons.length}</span></div>${stairs(c.lessons.length, c.lessons.indexOf(l))}</div></header>
    <section class="panel system-view" aria-label="Diagram"><div class="system-view__stage"></div></section>
    <section class="panel steps is-fresh"><header class="steps__head"><h2 class="eyebrow">In this lesson</h2><span class="steps__keys" aria-hidden="true"><kbd>←</kbd><kbd>→</kbd> to step</span><span data-count></span></header>
      <div class="steps__track"><button class="steps__arrow" data-scroll="-1" aria-label="Show earlier steps">${icon('prev')}</button><ol class="steps__rail">${l.steps.map((s, i) => `<li class="steps__item"><button data-step="${i}"><span class="steps__num">${i + 1}</span><span class="steps__label" data-label="${esc(s.title)}">${esc(s.title)}</span></button></li>`).join('')}</ol><button class="steps__arrow" data-scroll="1" aria-label="Show later steps">${icon('next')}</button></div></section>
  </section>
  <aside class="rail" aria-label="Explanation"><section class="card step-card is-fresh" aria-live="polite"><header class="step-card__head"><span class="eyebrow step-card__at"></span><span class="chip chip--tag"></span></header><div class="step-card__pages"></div><footer class="step-card__nav"><button class="btn" data-go="-1">${icon('left')}Back</button><button class="btn btn--primary" data-go="1"><span></span>${icon('right')}</button></footer></section>
    <section class="card quiz-card" hidden></section><section class="card code-panel is-fresh" hidden></section><section class="card facts-card is-fresh" hidden></section><section class="card source-card" hidden></section></aside>`;
  stage = new Stage($('.system-view__stage')); stage.load(l);
  const rail = $('.steps__rail'), sync = () => {
    const a = rail.scrollLeft > 4, b = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 4, any = rail.scrollWidth > rail.clientWidth + 4;
    rail.classList.toggle('has-earlier', a); rail.classList.toggle('has-later', b);
    $$('.steps__arrow').forEach((x) => { x.hidden = !any; x.disabled = x.dataset.scroll < 0 ? !a : !b; });
  };
  rail.addEventListener('scroll', sync); new ResizeObserver(sync).observe(rail);
}
function showStep(dir) {
  const { lesson: l, step: n } = cur, s = l.steps[n], last = n === l.steps.length - 1, idx = lessons.indexOf(l);
  stage.show(n);
  $('[data-count]').textContent = `Step ${n + 1} of ${l.steps.length}`;
  $$('.steps__item').forEach((li, i) => { li.classList.toggle('is-done', i < n); li.classList.toggle('is-active', i === n); i === n ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
  const act = $('.steps__item.is-active'), rail = $('.steps__rail'); rail.scrollTo({ left: act.offsetLeft - rail.clientWidth / 2 + act.clientWidth / 2, behavior: 'smooth' });
  $('.step-card__at').textContent = `Step ${n + 1} / ${l.steps.length}`;
  const chip = $('.step-card .chip'); chip.textContent = s.kind || 'Concept'; chip.dataset.tone = /\b(avoid|bad|anti)/i.test(s.kind) ? 'bad' : /\b(prefer|good|fix)/i.test(s.kind) ? 'good' : '';
  const box = $('.step-card__pages'), old = $('.step-card__page.is-current', box);
  const pg = document.createElement('div'); pg.className = 'step-card__page is-current' + (dir ? (dir > 0 ? ' from-right' : ' from-left') : '');
  pg.innerHTML = `<h2 class="step-card__title">${esc(s.title)}</h2><div class="step-card__body">${paras(s.body)}</div>${s.note ? `<div class="note"><span class="note__icon">${icon('bulb')}</span><div><h3 class="eyebrow">${esc(s.note[0])}</h3><p>${inline(s.note[1])}</p></div></div>` : ''}`;
  $$('.is-leaving', box).forEach((x) => x.remove());
  if (old) { if (dir) { old.className = 'step-card__page is-leaving ' + (dir > 0 ? 'to-left' : 'to-right'); setTimeout(() => old.remove(), 160); } else old.remove(); }
  box.append(pg);
  const [back, next] = $$('[data-go]'); back.disabled = n === 0 && idx === 0;
  const nl = lessons[idx + 1]; next.disabled = last && !nl; $('span', next).textContent = last ? (nl ? `Next lesson: ${nl.title}` : 'Course complete') : `Next: ${l.steps[n + 1].title}`;
  drawCode(s.code || Object.keys(l.code || {})[0], s.focus); drawFacts(s.facts, n);
  const q = $('.quiz-card'); q.hidden = !last || !l.quiz; if (!q.hidden) drawQuiz(q, l);
  const src = $('.source-card'); src.hidden = !last || !l.sources?.length;
  if (!src.hidden) src.innerHTML = `<h2 class="card__title">Go deeper</h2><ul>${l.sources.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noreferrer">${icon('link')}<span>${esc(t)}</span></a></li>`).join('')}</ul>`;
  $('.rail').scrollTop = 0;
  if (last && !store.done().has(l.slug)) store.finish(l.slug);
  drawTree();
}
function drawCode(key, focus) {
  const p = $('.code-panel'), all = cur.lesson.code || {}, c = all[key]; p.hidden = !c; if (!c) return;
  tab = key; const on = lineSet(focus), keys = Object.keys(all);
  const same = p.dataset.key === `${cur.lesson.slug}/${key}`; p.dataset.key = `${cur.lesson.slug}/${key}`;
  if (!same) {
    const chips = keys.length > 1 ? `<div class="code-tabs" role="tablist">${keys.map((k) => `<button role="tab" aria-selected="${k === key}" data-tab="${k}" data-tone="${all[k].tone || ''}">${all[k].tone ? icon(all[k].tone === 'bad' ? 'cross' : 'check') : ''}${esc(all[k].tab || all[k].title)}</button>`).join('')}</div>` : '';
    p.innerHTML = `<header class="code-panel__head">${icon('list', 'code-panel__icon')}<h2 class="card__title">${esc(c.title)}</h2>${chips}</header><pre class="code" tabindex="0"><code>${c.src.replace(/^\n|\s+$/g, '').split('\n').map((ln, i) => `<span class="code__line" style="--indent:${ln.search(/\S|$/)}"><i>${i + 1}</i><span>${highlight(ln, c.lang)}</span></span>`).join('')}</code></pre>`;
  }
  const lines = $$('.code__line', p); $('.code', p).classList.toggle('has-focus', on.size > 0);
  lines.forEach((x, i) => x.classList.toggle('is-focus', on.has(i + 1)));
  const first = lines[[...on][0] - 1], box = $('.code', p); if (first) box.scrollTo({ top: first.offsetTop - 40, behavior: 'smooth' });
}
function drawFacts(x, n) {
  const p = $('.facts-card'); p.hidden = !x; if (!x) return;
  p.innerHTML = `<h2 class="card__title">${esc(x.title)}</h2><dl>${x.rows.map(([k, small, v, on]) => `<div class="${on ? 'is-active' : ''} is-changed"><dt>${inline(k)}${small ? `<small>${esc(small)}</small>` : ''}</dt><dd>${[].concat(v).map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</dd></div>`).join('')}</dl>${x.note ? `<p class="facts-card__note">${inline(x.note)}</p>` : ''}`;
}
export function quizHTML(l) {
  const a = store.answer(l.slug), q = l.quiz;
  return `<ol class="quiz__opts">${q.options.map((o, i) => `<li><button data-q="${l.slug}" data-i="${i}" ${a != null ? 'disabled' : ''} class="${a == null ? '' : i === q.answer ? 'is-right' : i === a ? 'is-wrong' : 'is-rest'}"><b>${'ABCD'[i]}</b><span>${inline(o)}</span></button></li>`).join('')}</ol>${a != null ? `<div class="quiz__why"><strong>${a === q.answer ? 'Correct.' : 'Not quite.'}</strong> ${inline(q.why)} <button class="link" data-retry="${l.slug}">Try again</button></div>` : ''}`;
}
function drawQuiz(p, l) { p.innerHTML = `<header class="step-card__head"><span class="eyebrow">Quick check</span>${icon('quiz')}</header><p class="quiz__q">${inline(l.quiz.q)}</p>${quizHTML(l)}`; }

function go(d) {
  const { lesson: l, step: n } = cur; if (!l) return; const i = lessons.indexOf(l);
  if (n + d >= 0 && n + d < l.steps.length) location.hash = `#/${l.slug}/${n + d + 1}`;
  else if (d > 0 && lessons[i + 1]) location.hash = `#/${lessons[i + 1].slug}`;
  else if (d < 0 && lessons[i - 1]) location.hash = `#/${lessons[i - 1].slug}/${lessons[i - 1].steps.length}`;
}
function route() {
  const [a = '', b] = location.hash.replace(/^#\/?/, '').split('/'); app.classList.remove('is-menu-open');
  const nav = (id) => $$('.nav__item').forEach((x) => { const on = x.dataset.nav === id; x.classList.toggle('is-active', on); on ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); });
  if (pages[a]) { stage?.stop(); stage = null; if (cur.lesson) $('[data-nav=learn]').href = `#/${cur.lesson.slug}/${cur.step + 1}`; cur = { lesson: null, step: 0 }; view.className = 'view view--page'; view.innerHTML = pages[a](b); nav(a); drawTree(); document.title = `${NAV.find((x) => x[0] === a)[1]} · Graph Lab`; return; }
  const l = lessons.find((x) => x.slug === a) || lessons[0], n = Math.max(0, Math.min(l.steps.length - 1, (parseInt(b, 10) || 1) - 1));
  const fresh = l !== cur.lesson || !stage, dir = fresh ? 0 : Math.sign(n - cur.step);
  cur = { lesson: l, step: n }; if (fresh) { open.clear(); open.add(l.chapter.id); mountLesson(l); }
  nav('learn'); showStep(dir); document.title = `${l.title} · Graph Lab`;
  if (fresh) $('.tree__lesson.is-active')?.scrollIntoView({ block: 'nearest' });
}

// ---- search ----
const finder = $('.finder'); let hits = [], sel = 0, before = null;
const index = lessons.map((l) => ({ l, t: l.title.toLowerCase(), all: [l.title, l.chapter.title, ...l.steps.flatMap((s) => [s.title, s.body])].join(' ').toLowerCase() }));
function openFinder() { before = document.activeElement; finder.hidden = false; finder.innerHTML = `<div class="finder__panel" role="dialog" aria-modal="true" aria-label="Search lessons"><label class="finder__field">${icon('search')}<input type="search" placeholder="Search topics, patterns..." aria-label="Search" autocomplete="off"/><kbd>Esc</kbd></label><div class="finder__list"></div><footer class="finder__foot"><span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd>↵</kbd> to open</span><span class="finder__count"></span></footer></div>`; $('input', finder).focus(); sel = 0; find(''); }
function closeFinder() { finder.hidden = true; finder.innerHTML = ''; before?.focus?.(); }
function find(q) {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean);
  hits = index.map((x) => ({ x, s: w.reduce((s, k) => s + (x.t.includes(k) ? 5 : x.all.includes(k) ? 1 : -99), 0) })).filter((h) => h.s >= 0).sort((a, b) => b.s - a.s).map((h) => h.x.l);
  sel = Math.min(sel, Math.max(0, hits.length - 1)); const done = store.done();
  $('.finder__list', finder).innerHTML = hits.length ? `<div class="finder__section"><span>Lessons</span></div>` + hits.map((l, i) => { const at = l.steps.findIndex((s) => w.length && w.every((k) => (s.title + ' ' + s.body).toLowerCase().includes(k))); return `<a class="finder__row ${i === sel ? 'is-selected' : ''}" data-i="${i}" href="#/${l.slug}${at > 0 ? '/' + (at + 1) : ''}"><span class="finder__tile ${done.has(l.slug) ? 'is-done' : ''}">${icon('file')}</span><span class="finder__text"><span class="finder__title"><b>${esc(l.title)}</b><small>${esc(l.chapter.title)}</small></span><span class="finder__sub">${esc(at >= 0 ? `Step ${at + 1}: ${l.steps[at].title}` : l.steps.map((s) => s.title).join(' · '))}</span></span><kbd class="finder__enter">↵</kbd></a>`; }).join('') : `<div class="finder__empty"><b>Nothing found</b><span>Try “supernode”, “SHACL” or “text2cypher”.</span></div>`;
  $('.finder__count', finder).textContent = `${hits.length} lesson${hits.length === 1 ? '' : 's'}`;
}
finder.addEventListener('input', (e) => { sel = 0; find(e.target.value); });
finder.addEventListener('click', (e) => { if (e.target === finder || e.target.closest('.finder__row')) closeFinder(); });
$('.search').onclick = openFinder;

// ---- events ----
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return finder.hidden ? openFinder() : closeFinder(); }
  if (!finder.hidden) {
    if (e.key === 'Escape') closeFinder();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); $$('.finder__row').forEach((r, i) => { r.classList.toggle('is-selected', i === sel); if (i === sel) r.scrollIntoView({ block: 'nearest' }); }); }
    if (e.key === 'Enter' && hits[sel]) { e.preventDefault(); const h = $$('.finder__row')[sel].getAttribute('href'); closeFinder(); location.hash = h; }
    return;
  }
  if (e.target.closest('input,textarea,select,.code') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') app.classList.remove('is-menu-open');
});
view.addEventListener('click', (e) => {
  const t = (s) => e.target.closest(s); let b;
  if ((b = t('[data-go]'))) go(+b.dataset.go);
  else if ((b = t('[data-step]'))) location.hash = `#/${cur.lesson.slug}/${+b.dataset.step + 1}`;
  else if ((b = t('[data-scroll]'))) $('.steps__rail').scrollBy({ left: +b.dataset.scroll * 260, behavior: 'smooth' });
  else if ((b = t('[data-tab]'))) drawCode(b.dataset.tab, b.dataset.tab === (cur.lesson.steps[cur.step].code || Object.keys(cur.lesson.code)[0]) ? cur.lesson.steps[cur.step].focus : '');
  else if ((b = t('[data-q],[data-retry]'))) {
    const slug = b.dataset.q || b.dataset.retry, l = lessons.find((x) => x.slug === slug); store.setAnswer(slug, b.dataset.q ? +b.dataset.i : null);
    if (cur.lesson) drawQuiz($('.quiz-card'), l); else { $(`[data-quiz="${slug}"]`).innerHTML = quizHTML(l); bindPage(view, 'score'); }
  } else bindPage(view, 'click', e);
});
const themeBtn = $('[data-theme-btn]'), paintTheme = () => { const d = document.documentElement.dataset.theme === 'dark'; themeBtn.innerHTML = icon(d ? 'sun' : 'moon'); $('meta[name=theme-color]').content = d ? '#0b0c0e' : '#f7f4ee'; };
themeBtn.onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; store.set('theme', t); paintTheme(); }; paintTheme();
$('.topbar__menu').onclick = () => app.classList.toggle('is-menu-open'); $('.scrim').onclick = () => app.classList.remove('is-menu-open');
addEventListener('hashchange', route); route();
