// HTML shared by the app and by scripts/prerender.mjs, so a built page matches what the app draws.
import { chapters, lessons } from './course/index.js';
import { sheets } from './course/cheatsheets.js';
import { cases } from './course/challenges.js';
import { seo, SITE } from './course/seo.js';
import { esc, inline, paras, highlight } from './text.js';
import { icon } from './icons.js';
import { store } from './store.js';

export const BASE = new URL(SITE).pathname;
export const url = (path = '', at = '') => BASE + (path ? `${path}/` : '') + (at ? `#${at}` : '');
const NAV_PATH = { learn: lessons[0].slug, cheatsheets: `cheatsheets/${sheets[0].id}`, challenges: `challenges/${cases[0].id}` };
export const metaFor = (path) => { const [title, description] = seo[path] || ['Page not found · Graph Lab', 'This page does not exist.']; return { title, description, canonical: SITE + (path ? `${path}/` : '') }; };

export const NAV = [['learn', 'Learn', 'book'], ['practice', 'Practice', 'code'], ['cheatsheets', 'Cheatsheets', 'sheet'], ['challenges', 'Challenges', 'cup'], ['progress', 'Progress', 'bars']];
const REPO = 'https://github.com/alexsohr/graph-database-tutorial';
const pad = (n) => String(n).padStart(2, '0');

export const shell = (tree = '', main = '') => `
<header class="topbar">
  <button class="tool-btn tool-btn--icon topbar__menu" aria-label="Open the course menu">${icon('menu')}</button>
  <a class="brand" href="${url()}"><svg class="brand__mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" class="bm-tile"/><path class="bm-line" d="M16 10 8.500 21.500M16 10l7.500 11.500M8.500 21.500h15"/><path class="bm-cell" d="M4 20.500v2a4.500 2.700 0 0 0 9 0v-2a4.500 2.700 0 0 0-9 0zM19 20.500v2a4.500 2.700 0 0 0 9 0v-2a4.500 2.700 0 0 0-9 0z"/><path class="bm-top" d="M10.500 8.700v2.600a5.500 3.300 0 0 0 11 0V8.700a5.500 3.300 0 0 0-11 0z"/></svg><span class="brand__name">Graph <mark>Lab</mark></span></a>
  <nav class="nav" aria-label="Sections">${NAV.map(([id, t, i]) => `<a class="nav__item" data-nav="${id}" href="${url(NAV_PATH[id] || id)}">${icon(i)}<span>${t}</span></a>`).join('')}</nav>
  <div class="topbar__tools">
    <button class="search" aria-label="Search lessons">${icon('search')}<span class="search__hint">Search topics, patterns...</span><kbd>Ctrl K</kbd></button>
    <button class="tool-btn tool-btn--icon" data-theme-btn aria-label="Switch between light and dark"></button>
  </div>
</header>
<div class="workspace">
  <aside class="sidebar" aria-label="Course">
    <div class="sidebar__head">${icon('folder', 'sidebar__icon')}<h2>Course</h2><span>${lessons.length} lessons</span></div>
    <nav class="tree">${tree}</nav>
    <a class="progress-pill" href="${url('progress')}"><strong>Progress</strong><span class="meter"><span style="width:0"></span></span><span class="progress-pill__count"></span></a>
  </aside>
  ${main || '<main class="view"></main>'}
</div>
<footer class="foot"><p>© 2026 <a class="foot__name" href="https://www.linkedin.com/in/sohrabkhani/" target="_blank" rel="author noreferrer">Alex Sohrabkhani</a></p><p><a href="${REPO}/blob/main/LICENSE" target="_blank" rel="license noreferrer">MIT License</a><a href="${REPO}" target="_blank" rel="noreferrer">Source on GitHub</a></p></footer>
<div class="scrim"></div><div class="finder" hidden></div>`;

export const treeHTML = (done, open, at) => chapters.map((c, i) => `<div class="tree__chapter ${open.has(c.id) ? 'is-open' : ''} ${at?.chapter === c ? 'is-current' : ''}">
    <button class="tree__row" data-ch="${c.id}" aria-expanded="${open.has(c.id)}">${icon('caret', 'tree__caret')}${icon('folder', 'tree__folder')}<span class="tree__title">${pad(i + 1)}. ${esc(c.title)}</span><span class="tree__count">${c.lessons.filter((l) => done.has(l.slug)).length}/${c.lessons.length}</span></button>
    <div class="tree__fold"><ol class="tree__lessons">${c.lessons.map((l) => `<li><a class="tree__lesson ${l === at ? 'is-active' : ''} ${done.has(l.slug) ? 'is-done' : ''}" href="${url(l.slug)}" ${l === at ? 'aria-current="page"' : ''}>${icon('file')}<span>${esc(l.title)}</span></a></li>`).join('')}</ol></div></div>`).join('');

// the small graph in the lesson header: one disc per lesson in the chapter
function chain(n, at) {
  const rx = 7, ry = 4, h = 3.5, step = Math.min(13, 78 / n), pt = (i) => [9 + i * step, i % 2 ? 12 : 31], w = 18 + (n - 1) * step, all = [...Array(n).keys()];
  const links = all.slice(1).map((i) => `M${pt(i - 1).map((v) => v.toFixed(1)).join(' ')}L${pt(i).map((v) => v.toFixed(1)).join(' ')}`).join('');
  return `<svg class="chain" width="${w.toFixed(0)}" height="46" viewBox="0 0 ${w.toFixed(0)} 46" aria-hidden="true"><path class="chain__link" d="${links}"/>${all.map((i) => { const [x, y] = pt(i); return `<g class="${i < at ? 'is-done' : i === at ? 'is-current' : ''}" transform="translate(${x.toFixed(1)} ${y})"><path class="chain__wall s-ink" style="fill:var(--iso-left)" d="M${-rx} 0v${h}a${rx} ${ry} 0 0 0 ${2 * rx} 0v${-h}z"/><ellipse class="chain__top" rx="${rx}" ry="${ry}"/><ellipse class="s-ink" rx="${rx}" ry="${ry}"/></g>`; }).join('')}</svg>`;
}

export const codeHTML = (src, lang) => src.replace(/^\n|\s+$/g, '').split('\n').map((ln, i) => `<span class="code__line" style="--indent:${ln.search(/\S|$/)}"><i>${i + 1}</i><span>${highlight(ln, lang)}</span></span>`).join('');
export const stepHTML = (s) => `<h2 class="step-card__title">${esc(s.title)}</h2><div class="step-card__body">${paras(s.body)}</div>${s.note ? `<div class="note"><span class="note__icon">${icon('bulb')}</span><div><h3 class="eyebrow">${esc(s.note[0])}</h3><p>${inline(s.note[1])}</p></div></div>` : ''}`;
export const sourcesHTML = (l) => `<h2 class="card__title">Go deeper</h2><ul>${l.sources.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noreferrer">${icon('link')}<span>${esc(t)}</span></a></li>`).join('')}</ul>`;
// the documented case behind the lesson, shown beside step 1
export const realHTML = ({ name, text, source: [t, u] }) => `<span class="eyebrow">In the real world</span><h2 class="card__title">${esc(name)}</h2><p>${inline(text)}</p><a href="${esc(u)}" target="_blank" rel="noreferrer">${icon('link')}<span>${esc(t)}</span></a>`;
// every step as plain text: for reading straight through, find-in-page and search engines
const transcript = (l) => `<details class="card transcript"><summary><h2 class="card__title">Read the whole lesson</h2>${icon('caret')}</summary>${l.real ? `<section><h3>In the real world: ${esc(l.real.name)}</h3><p>${inline(l.real.text)}</p></section>` : ''}${l.steps.map((s, i) => `<section><h3>${i + 1}. ${esc(s.title)}</h3>${paras(s.body)}${s.note ? `<p><strong>${esc(s.note[0])}:</strong> ${inline(s.note[1])}</p>` : ''}</section>`).join('')}${Object.values(l.code || {}).map((c) => `<section><h3>${esc(c.title)}${c.tab && c.tab !== c.title ? ` (${esc(c.tab)})` : ''}</h3><pre class="code" tabindex="0"><code>${codeHTML(c.src, c.lang)}</code></pre></section>`).join('')}</details>`;

export function lessonHTML(l) {
  const c = l.chapter;
  return `<section class="card lesson">
    <header class="lesson__head"><h1>${esc(l.title)}</h1><div class="trail"><div class="trail__text"><span class="trail__chapter"><span class="trail__num">${pad(chapters.indexOf(c) + 1)}</span>${esc(c.title)}</span><span class="trail__lesson eyebrow">Lesson ${c.lessons.indexOf(l) + 1} of ${c.lessons.length}</span></div>${chain(c.lessons.length, c.lessons.indexOf(l))}</div></header>
    <section class="panel system-view" aria-label="Diagram"><div class="system-view__stage"></div></section>
    <section class="panel steps is-fresh"><header class="steps__head"><h2 class="eyebrow">In this lesson</h2><span class="steps__keys" aria-hidden="true"><kbd>←</kbd><kbd>→</kbd> to step</span><span data-count></span></header>
      <div class="steps__track"><button class="steps__arrow" data-scroll="-1" aria-label="Show earlier steps">${icon('prev')}</button><ol class="steps__rail">${l.steps.map((s, i) => `<li class="steps__item"><button data-step="${i}"><span class="steps__num">${i + 1}</span><span class="steps__label" data-label="${esc(s.title)}">${esc(s.title)}</span></button></li>`).join('')}</ol><button class="steps__arrow" data-scroll="1" aria-label="Show later steps">${icon('next')}</button></div></section>
  </section>
  <aside class="rail" aria-label="Explanation"><section class="card step-card is-fresh" aria-live="polite"><header class="step-card__head"><span class="eyebrow step-card__at"></span><span class="chip chip--tag"></span></header><div class="step-card__pages"><div class="step-card__page is-current">${stepHTML(l.steps[0])}</div></div><footer class="step-card__nav"><button class="btn" data-go="-1">${icon('left')}Back</button><button class="btn btn--primary" data-go="1"><span></span>${icon('right')}</button></footer></section>
    <section class="card real-card" ${l.real ? '' : 'hidden'}>${l.real ? realHTML(l.real) : ''}</section><section class="card quiz-card" hidden></section><section class="card code-panel is-fresh" hidden></section><section class="card facts-card is-fresh" hidden></section><section class="card source-card" hidden></section>${transcript(l)}</aside>`;
}

export function quizHTML(l) {
  const a = store.answer(l.slug), q = l.quiz;
  return `<ol class="quiz__opts">${q.options.map((o, i) => `<li><button data-q="${l.slug}" data-i="${i}" ${a != null ? 'disabled' : ''} class="${a == null ? '' : i === q.answer ? 'is-right' : i === a ? 'is-wrong' : 'is-rest'}"><b>${'ABCD'[i]}</b><span>${inline(o)}</span></button></li>`).join('')}</ol>${a != null ? `<div class="quiz__why"><strong>${a === q.answer ? 'Correct.' : 'Not quite.'}</strong> ${inline(q.why)} <button class="link" data-retry="${l.slug}">Try again</button></div>` : ''}`;
}
