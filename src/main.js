import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './style.css';
import { chapters, lessons } from './course/index.js';
import { Stage } from './scene.js';
import { esc, inline, lineSet } from './text.js';
import { icon } from './icons.js';
import { pageFor, bindPage } from './pages.js';
import { BASE, url, metaFor, shell, treeHTML, lessonHTML, stepHTML, sourcesHTML, codeHTML, quizHTML } from './render.js';
import { store } from './store.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
let cur = { lesson: null, step: 0 }, stage = null, tab = null, open = new Set();

app.className = 'app';
app.innerHTML = shell();
const view = $('.view'), tree = $('.tree');

function drawTree() {
  const done = store.done();
  tree.innerHTML = treeHTML(done, open, cur.lesson);
  $('.progress-pill .meter span').style.width = `${(done.size / lessons.length) * 100}%`;
  $('.progress-pill__count').textContent = `${done.size} / ${lessons.length}`;
}
tree.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ch]'); if (!b) return;
  const id = b.dataset.ch; open.has(id) ? open.delete(id) : open.add(id);
  b.parentElement.classList.toggle('is-open', open.has(id)); b.setAttribute('aria-expanded', open.has(id));
});

function mountLesson(l) {
  view.className = 'view view--lesson';
  view.innerHTML = lessonHTML(l);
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
  pg.innerHTML = stepHTML(s);
  $$('.is-leaving', box).forEach((x) => x.remove());
  if (old) { if (dir) { old.className = 'step-card__page is-leaving ' + (dir > 0 ? 'to-left' : 'to-right'); setTimeout(() => old.remove(), 160); } else old.remove(); }
  box.append(pg);
  const [back, next] = $$('[data-go]'); back.disabled = n === 0 && idx === 0;
  const nl = lessons[idx + 1]; next.disabled = last && !nl; $('span', next).textContent = last ? (nl ? `Next lesson: ${nl.title}` : 'Course complete') : `Next: ${l.steps[n + 1].title}`;
  drawCode(s.code || Object.keys(l.code || {})[0], s.focus); drawFacts(s.facts, n);
  $('.real-card').hidden = n > 0 || !l.real;
  const q = $('.quiz-card'); q.hidden = !last || !l.quiz; if (!q.hidden) drawQuiz(q, l);
  const src = $('.source-card'); src.hidden = !last || !l.sources?.length;
  if (!src.hidden) src.innerHTML = sourcesHTML(l);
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
    p.innerHTML = `<header class="code-panel__head">${icon('list', 'code-panel__icon')}<h2 class="card__title">${esc(c.title)}</h2>${chips}</header><pre class="code" tabindex="0"><code>${codeHTML(c.src, c.lang)}</code></pre>`;
  }
  const lines = $$('.code__line', p); $('.code', p).classList.toggle('has-focus', on.size > 0);
  lines.forEach((x, i) => x.classList.toggle('is-focus', on.has(i + 1)));
  const first = lines[[...on][0] - 1], box = $('.code', p); if (first) box.scrollTo({ top: first.offsetTop - 40, behavior: 'smooth' });
}
function drawFacts(x, n) {
  const p = $('.facts-card'); p.hidden = !x; if (!x) return;
  p.innerHTML = `<h2 class="card__title">${esc(x.title)}</h2><dl>${x.rows.map(([k, small, v, on]) => `<div class="${on ? 'is-active' : ''} is-changed"><dt>${inline(k)}${small ? `<small>${esc(small)}</small>` : ''}</dt><dd>${[].concat(v).map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</dd></div>`).join('')}</dl>${x.note ? `<p class="facts-card__note">${inline(x.note)}</p>` : ''}`;
}
function drawQuiz(p, l) { p.innerHTML = `<header class="step-card__head"><span class="eyebrow">Quick check</span>${icon('quiz')}</header><p class="quiz__q">${inline(l.quiz.q)}</p>${quizHTML(l)}`; }

function go(d) {
  const { lesson: l, step: n } = cur; if (!l) return; const i = lessons.indexOf(l);
  if (n + d >= 0 && n + d < l.steps.length) visit(url(l.slug, n + d + 1));
  else if (d > 0 && lessons[i + 1]) visit(url(lessons[i + 1].slug));
  else if (d < 0 && lessons[i - 1]) visit(url(lessons[i - 1].slug, lessons[i - 1].steps.length));
}
function visit(href) { if (href !== location.pathname + location.hash) history.pushState(null, '', href); route(); }
// links from before every page had its own address: #/slug/step, #/cheatsheets/id
function upgradeOldLink() {
  if (!location.hash.startsWith('#/')) return;
  const [a, b] = location.hash.slice(2).split('/').filter(Boolean), sub = a === 'cheatsheets' || a === 'challenges';
  history.replaceState(null, '', a ? sub && b ? url(`${a}/${b}`) : url(a, b) : url());
}
function setMeta(path) {
  const m = metaFor(path); document.title = m.title;
  $('meta[name=description]').content = m.description; $('link[rel=canonical]').href = m.canonical;
}
function route() {
  upgradeOldLink(); app.classList.remove('is-menu-open');
  const [a = '', id] = location.pathname.slice(BASE.length).split('/').filter(Boolean), at = decodeURIComponent(location.hash.slice(1));
  const nav = (id) => $$('.nav__item').forEach((x) => { const on = x.dataset.nav === id; x.classList.toggle('is-active', on); on ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); });
  const l = !id && lessons.find((x) => x.slug === a);
  if (!l) {
    const p = pageFor(a, id, at);
    stage?.stop(); stage = null; if (cur.lesson) $('[data-nav=learn]').href = url(cur.lesson.slug, cur.step + 1);
    cur = { lesson: null, step: 0 }; view.className = 'view view--page'; view.innerHTML = p.html; view.scrollTop = 0; nav(p.nav); drawTree(); setMeta(p.path); return;
  }
  const n = Math.max(0, Math.min(l.steps.length - 1, (parseInt(at, 10) || 1) - 1));
  const fresh = l !== cur.lesson || !stage, dir = fresh ? 0 : Math.sign(n - cur.step);
  cur = { lesson: l, step: n }; if (fresh) { open.clear(); open.add(l.chapter.id); mountLesson(l); }
  nav('learn'); showStep(dir); setMeta(l.slug);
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
  $('.finder__list', finder).innerHTML = hits.length ? `<div class="finder__section"><span>Lessons</span></div>` + hits.map((l, i) => { const at = l.steps.findIndex((s) => w.length && w.every((k) => (s.title + ' ' + s.body).toLowerCase().includes(k))); return `<a class="finder__row ${i === sel ? 'is-selected' : ''}" data-i="${i}" href="${url(l.slug, at > 0 ? at + 1 : '')}"><span class="finder__tile ${done.has(l.slug) ? 'is-done' : ''}">${icon('file')}</span><span class="finder__text"><span class="finder__title"><b>${esc(l.title)}</b><small>${esc(l.chapter.title)}</small></span><span class="finder__sub">${esc(at >= 0 ? `Step ${at + 1}: ${l.steps[at].title}` : l.steps.map((s) => s.title).join(' · '))}</span></span><kbd class="finder__enter">↵</kbd></a>`; }).join('') : `<div class="finder__empty"><b>Nothing found</b><span>Try “supernode”, “SHACL” or “text2cypher”.</span></div>`;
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
    if (e.key === 'Enter' && hits[sel]) { e.preventDefault(); const h = $$('.finder__row')[sel].getAttribute('href'); closeFinder(); visit(h); }
    return;
  }
  if (e.target.closest('input,textarea,select,.code') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') app.classList.remove('is-menu-open');
});
view.addEventListener('click', (e) => {
  const t = (s) => e.target.closest(s); let b;
  if ((b = t('[data-go]'))) go(+b.dataset.go);
  else if ((b = t('[data-step]'))) visit(url(cur.lesson.slug, +b.dataset.step + 1));
  else if ((b = t('[data-scroll]'))) $('.steps__rail').scrollBy({ left: +b.dataset.scroll * 260, behavior: 'smooth' });
  else if ((b = t('[data-tab]'))) drawCode(b.dataset.tab, b.dataset.tab === (cur.lesson.steps[cur.step].code || Object.keys(cur.lesson.code)[0]) ? cur.lesson.steps[cur.step].focus : '');
  else if ((b = t('[data-q],[data-retry]'))) {
    const slug = b.dataset.q || b.dataset.retry, l = lessons.find((x) => x.slug === slug); store.setAnswer(slug, b.dataset.q ? +b.dataset.i : null);
    if (cur.lesson) drawQuiz($('.quiz-card'), l); else { $(`[data-quiz="${slug}"]`).innerHTML = quizHTML(l); bindPage(view, 'score'); }
  } else bindPage(view, 'click', e);
});
const themeBtn = $('[data-theme-btn]'), paintTheme = () => { const d = document.documentElement.dataset.theme === 'dark'; themeBtn.innerHTML = icon(d ? 'sun' : 'moon'); $('meta[name=theme-color]').content = d ? '#0e0f11' : '#f6f6f4'; };
themeBtn.onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; store.set('theme', t); paintTheme(); }; paintTheme();
$('.topbar__menu').onclick = () => app.classList.toggle('is-menu-open'); $('.scrim').onclick = () => app.classList.remove('is-menu-open');
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || a.target || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.origin !== location.origin || !a.pathname.startsWith(BASE)) return;
  e.preventDefault(); visit(a.pathname + a.hash);
});
addEventListener('popstate', route); route();
