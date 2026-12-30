// Isometric scene engine. A lesson declares its actors once; each step says
// which are on stage, where they stand and what state they are in. Any step
// can be computed from scratch, so deep links and going back both work.
import { layout, visible, shown, MINI } from './around.js';
const NS = 'http://www.w3.org/2000/svg';
const UX = 0.9063, UY = 0.4226; // the two floor axes: (UX, UY) and (UX, -UY)
const list = (s) => (s ? String(s).trim().split(/\s+/) : []);
const textW = (s, fs) => [...String(s)].reduce((w, c) => w + (/[ilI.,:;'|!()\[\] ]/.test(c) ? 0.33 : /[mwMW@]/.test(c) ? 0.86 : /[A-Z_]/.test(c) ? 0.68 : 0.56), 0) * fs;
const el = (tag, attrs = {}, html) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
  if (html != null) n.innerHTML = html;
  return n;
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f = (n) => +n.toFixed(2);
const poly = (pts, close = true) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + (close ? 'Z' : '');

// ---- actor builders used by the course files ----
export const node = (x, y, label, o = {}) => ({ type: 'node', x, y, label, ...o });
export const edge = (from, to, label = '', o = {}) => ({ type: 'edge', from, to, label, ...o });
export const slab = (x, y, label, o = {}) => ({ type: 'slab', x, y, label, a: 220, b: 130, h: 26, ...o });
export const panel = (x, y, title, rows, o = {}) => ({ type: 'panel', x, y, title, rows, ...o });

function dims(a) {
  if (a.type === 'node') {
    const fs = a.fs || (String(a.label).length <= 2 ? 19 : 13), rx = a.r || Math.max(36, textW(a.label, fs) / 2 + 15);
    return { rx, ry: a.r ? rx * 0.56 : Math.max(21, Math.min(28, rx * 0.5)), H: a.h || 17, fs };
  }
  if (a.type === 'slab') return { A: a.a, B: a.b, H: a.h, fs: 11.5 };
  const fs = 12;
  const w = a.w || Math.max(textW(a.title, 11.5) + 34, ...a.rows.map((r) => textW(r, fs) + 32), 96);
  return { w, h: 27 + a.rows.length * 25 + 6, fs };
}
const arc = (rx, ry, y, from, to, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [rx * Math.cos(t), y + ry * Math.sin(t)]; });
function outline(a) {
  const d = dims(a);
  if (a.type === 'panel') return [[-d.w / 2, -d.h / 2], [d.w / 2, -d.h / 2], [d.w / 2, d.h / 2], [-d.w / 2, d.h / 2]];
  if (a.type === 'node') return [...arc(d.rx, d.ry, -d.H / 2, 180, 360), ...arc(d.rx, d.ry, d.H / 2, 0, 180)];
  const x = ((d.A + d.B) * UX) / 2, y = ((d.A + d.B) * UY) / 2, k = ((d.A - d.B) * UX) / 2, j = ((d.A - d.B) * UY) / 2, h = d.H / 2;
  return [[-x, -j - h], [-k, -y - h], [x, j - h], [x, j + h], [k, y + h], [-x, -j + h]];
}
// where a ray from the centre in direction (dx, dy) leaves the outline
function exit(pts, dx, dy) {
  let best = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    const ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = (x1 * ey - y1 * ex) / den, s = (x1 * dy - y1 * dx) / den;
    if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.max(best, t);
  }
  return best;
}
export function tagBox(t) {
  const lines = String(t.text).split('\n');
  return { lines, w: Math.max(30, ...lines.map((l) => textW(l, 12) + 22)) + (t.tone === 'bad' || t.tone === 'good' ? 16 : 0), h: 11 + lines.length * 15.5 };
}
const DEFAULT_TAG = { dx: 0, dy: -58 };
const normTag = ([target, text, o = {}]) => ({ id: `tag:${target}:${text}`, type: 'tag', target, text, ...DEFAULT_TAG, ...o });

// how far a disc's base reaches past the two front edges of a slab it stands on:
// null when it is not on the slab, otherwise [past the right edge, past the left edge]
function overhang(slab, [sx, sy], disc, [x, y]) {
  const d = dims(disc), X = (x - sx) / UX, Y = (y + d.H / 2 - (sy - slab.h / 2)) / UY, u = (X + Y) / 2, v = (X - Y) / 2;
  if (Math.abs(u) > slab.a / 2 || Math.abs(v) > slab.b / 2) return null;
  const reach = Math.hypot(d.rx / UX, d.ry / UY) / 2 + 5;
  return [u + reach - slab.a / 2, reach - v - slab.b / 2];
}
// move discs back from a slab's front edges, so they never hide its name
function seat(scene, on, pos) {
  const at = (id) => pos[id] || [scene[id].x, scene[id].y], slabs = [...on].filter((id) => scene[id].type === 'slab');
  for (const id of on) if (scene[id].type === 'node') for (const k of slabs) {
    const o = overhang(scene[k], at(k), scene[id], at(id)); if (!o) continue;
    const du = Math.max(0, o[0]), dv = Math.max(0, o[1]), [x, y] = at(id);
    if (du || dv) pos[id] = [x + (dv - du) * UX, y - (du + dv) * UY];
  }
}
// ---- fold steps into the full state of step n ----
export function stateAt(lesson, n) {
  const ids = Object.keys(lesson.scene);
  let on = lesson.steps[0].add ? new Set() : new Set(ids);
  const pos = {};
  for (let i = 0; i <= n; i++) {
    const s = lesson.steps[i];
    list(s.add).forEach((k) => on.add(k));
    list(s.drop).forEach((k) => on.delete(k));
    Object.assign(pos, s.move || {});
  }
  const step = lesson.steps[n], st = {};
  for (const pair of list(step.state)) {
    const [id, ...cls] = pair.split(':');
    (st[id] ||= []).push(...cls);
  }
  // an edge cannot outlive either of its ends
  for (const id of ids) {
    const a = lesson.scene[id];
    if (a.type === 'edge' && !(on.has(a.from) && on.has(a.to))) on.delete(id);
  }
  seat(lesson.scene, on, pos);
  return { on, pos, st, tags: (step.tags || []).map(normTag), run: list(step.run) };
}
// the frame for step n: steps that show the wider graph get a wider frame
export function frameFor(lesson, n) {
  const wide = (i) => visible(lesson, i).size > 0, w = wide(n);
  return bounds(lesson, (i) => wide(i) === w, w ? layout(lesson).boxes : []);
}
export function bounds(lesson, use = () => true, extra = []) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const grow = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  extra.forEach((b) => { grow(b.x0, b.y0); grow(b.x1, b.y1); });
  lesson.steps.forEach((_, n) => {
    if (!use(n)) return;
    const s = stateAt(lesson, n);
    const at = (id) => s.pos[id] || [lesson.scene[id].x, lesson.scene[id].y];
    s.on.forEach((id) => {
      const a = lesson.scene[id];
      if (a.type === 'edge') return;
      const [x, y] = at(id);
      outline(a).forEach((p) => grow(x + p[0], y + p[1]));
      if (a.badge) grow(x, y - dims(a).H / 2 - dims(a).ry - 12);
    });
    s.tags.forEach((t) => {
      if (!lesson.scene[t.target]) return;
      const [x, y] = anchor(lesson, s, t.target), b = tagBox(t);
      grow(x + t.dx - b.w / 2, y + t.dy - b.h / 2); grow(x + t.dx + b.w / 2, y + t.dy + b.h / 2);
    });
  });
  const pad = 26; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  const w = Math.max(x1 - x0, 440), h = Math.max(y1 - y0, 370);
  return [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
}
function anchor(lesson, s, id) {
  const a = lesson.scene[id];
  const at = (k) => s.pos[k] || [lesson.scene[k].x, lesson.scene[k].y];
  if (a.type === 'edge') { const p = at(a.from), q = at(a.to); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }
  const [x, y] = at(id);
  return a.type === 'panel' ? [x, y - dims(a).h / 2] : [x, y - dims(a).H / 2];
}

// ---- drawing ----
// a node is a disc: the circle people draw for a graph node, given a thickness
function drawNode(a) {
  const d = dims(a), h = d.H / 2, g = el('g', { class: 'actor disc' });
  const wall = (from, to) => poly([...arc(d.rx, d.ry, -h, from, to), ...arc(d.rx, d.ry, h, to, from)]), top = poly(arc(d.rx, d.ry, -h, 0, 360, 48));
  g.innerHTML = `
    <path class="shadow" filter="url(#sc-soft)" d="${poly(arc(d.rx, d.ry, h, 0, 360, 48))}"/>
    <path class="disc__wall" d="${wall(180, 0)}"/><path class="disc__shade" d="${wall(78, 0)}"/>
    <path class="disc__hatch" d="${wall(78, 0)}" fill="url(#sc-hatch-dense)"/>
    <path class="disc__top" d="${top}"/><path class="s-ink s-node" d="${wall(180, 0)}${top}"/>
    <text class="t-face t-node" y="${f(-h)}" style="font-size:${d.fs}px">${esc(a.label)}</text>`;
  if (a.badge) {
    const w = Math.max(24, textW(a.badge, 10.5) + 14);
    g.append(el('g', { class: 'badge', transform: `translate(0 ${f(-h - d.ry - 2)})` }, `<rect x="${f(-w / 2)}" y="-9" width="${f(w)}" height="18" rx="9"/><text class="t-badge">${esc(a.badge)}</text>`));
  }
  return g;
}
function drawSlab(a) {
  const { A, B, H } = dims(a), r = Math.min(15, A / 4, B / 4), pts = [];
  const cs = [[A / 2 - r, B / 2 - r, 0], [-A / 2 + r, B / 2 - r, 90], [-A / 2 + r, -B / 2 + r, 180], [A / 2 - r, -B / 2 + r, 270]];
  for (const [u, v, s] of cs) for (let k = 0; k <= 8; k++) { const t = ((s + k * 11.25) * Math.PI) / 180; pts.push([u + r * Math.cos(t), v + r * Math.sin(t)]); }
  const top = pts.map(([u, v]) => [(u + v) * UX, (u - v) * UY - H / 2]);
  const idx = (fn) => top.reduce((b, p, i) => (fn(p, top[b]) ? i : b), 0);
  const L = idx((p, q) => p[0] < q[0]), R = idx((p, q) => p[0] > q[0]), F = idx((p, q) => p[1] > q[1]);
  const walk = (i, j) => { // from i to j along the front
    const fwd = [], n = top.length; let k = i; while (k !== j) { fwd.push(top[k]); k = (k + 1) % n; } fwd.push(top[j]);
    const back = []; k = i; while (k !== j) { back.push(top[k]); k = (k - 1 + n) % n; } back.push(top[j]);
    return fwd.length < back.length ? fwd : back;
  };
  const lf = walk(L, F), rf = walk(F, R), dn = (p) => [p[0], p[1] + H];
  const left = [...lf, ...lf.map(dn).reverse()], right = [...rf, ...rf.map(dn).reverse()];
  const g = el('g', { class: 'actor plat' });
  const m = [(top[L][0] + top[F][0]) / 2, (top[L][1] + top[F][1]) / 2 + H / 2];
  const fs = Math.min(11.5, (A * 0.86) / Math.max(1, textW(a.label, 1) + a.label.length * 0.08));
  g.innerHTML = `<path class="shadow" filter="url(#sc-soft)" d="${poly(top.map(dn))}"/>
    <path class="f-blush" d="${poly(right)}"/><path d="${poly(right)}" fill="url(#sc-hatch-wide)"/>
    <path class="f-ink" d="${poly(left)}"/><path class="f-top" d="${poly(top)}"/>
    <path class="s-ink" d="${poly(top)}"/><path class="s-ink" d="${poly([top[L], ...lf.map(dn), ...rf.map(dn), top[R]], false)}"/>
    <path class="s-ink s-stitch" d="${poly(rf, false)}"/>
    <text class="t-face t-tray" style="font-size:${f(fs)}px" transform="matrix(${UX} ${UY} 0 1 ${f(m[0])} ${f(m[1])})">${esc(a.label)}</text>`;
  return g;
}
function drawPanel(a) {
  const { w, h, fs } = dims(a), g = el('g', { class: 'actor ops' }), x = -w / 2, y = -h / 2;
  g.innerHTML = `<rect class="ops__frame" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${h}" rx="8"/>
    <path class="ops__head" d="M${f(x)} ${f(y + 25)}v-17a8 8 0 0 1 8-8h${f(w - 16)}a8 8 0 0 1 8 8v17z"/>
    <text class="ops__title" x="${f(x + 11)}" y="${f(y + 13.5)}">${esc(a.title)}</text>` +
    a.rows.map((r, i) => `<g class="ops__row" data-row="${i}"><rect x="${f(x + 6)}" y="${f(y + 30 + i * 25)}" width="${f(w - 12)}" height="21" rx="5"/><text x="${f(x + 14)}" y="${f(y + 41 + i * 25)}" style="font-size:${fs}px">${esc(r)}</text></g>`).join('') +
    `<rect class="ops__outline" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${h}" rx="8"/>`;
  return g;
}
function drawEdge(a) {
  const w = a.label ? textW(a.label, 10) + 12 : 0;
  return el('g', { class: 'actor ptr gedge' + (a.dash ? ' is-dash' : '') }, `<path class="ptr__line"/><path class="ptr__head"/>` +
    (a.label ? `<g class="elabel"><rect x="${f(-w / 2)}" y="-8.5" width="${f(w)}" height="17" rx="5"/><text class="t-edge">${esc(a.label)}</text></g>` : ''));
}
// where a tag's lead line starts, relative to its anchor: the near edge, so the
// line never crosses the label or badge of the thing it points at
function leadStart(t, a) {
  if (!a || a.type === 'edge' || a.type === 'slab') return [0, 0];
  const d = dims(a), b = tagBox(t);
  if (a.type === 'panel') return t.dy - b.h / 2 > d.h ? [0, d.h] : [0, 0];
  if (a.badge && t.dy < 0 && Math.abs(t.dx) < d.rx) return [0, -d.ry - 11];
  const len = Math.hypot(t.dx, t.dy - d.H / 2) || 1, u = t.dx / len, v = (t.dy - d.H / 2) / len, k = exit(outline(a), u, v);
  return [u * k, d.H / 2 + v * k];
}
function drawTag(t, target) {
  const [sx, sy] = leadStart(t, target).map(f);
  const b = tagBox(t), mark = t.tone === 'bad' ? '✕ ' : t.tone === 'good' ? '✓ ' : '';
  const cls = t.tone === 'bad' ? ' tag--bad' : t.tone === 'accent' ? ' tag--accent' : t.tone === 'quiet' ? ' tag--quiet' : '';
  return el('g', { class: 'actor tag' + cls }, `<path class="s-lead" d="M${sx} ${sy}L${t.dx} ${t.dy}"/><circle class="tag__dot" cx="${sx}" cy="${sy}" r="3.6"/>
    <g transform="translate(${t.dx} ${t.dy})"><rect class="tag__box" x="${f(-b.w / 2)}" y="${f(-b.h / 2)}" width="${f(b.w)}" height="${f(b.h)}" rx="7"/>
    ${b.lines.map((l, i) => `<text class="t-tag" y="${f((i - (b.lines.length - 1) / 2) * 15.5 + 0.5)}">${i ? '' : mark}${esc(l)}</text>`).join('')}</g>`);
}

function drawMini(name) {
  const { rx, ry, h } = MINI, top = poly(arc(rx, ry, -h / 2, 0, 360, 28)), side = poly([...arc(rx, ry, -h / 2, 180, 0, 14), ...arc(rx, ry, h / 2, 0, 180, 14)]);
  return el('g', { class: 'mini' }, `<path class="mini__side" d="${side}"/><path class="mini__top" d="${top}"/><text class="t-mini" y="17">${esc(shown(name))}</text>`);
}

const DEFS = `<filter id="sc-soft" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="2.4"/></filter>
  <pattern id="sc-hatch-dense" width="4.3" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><rect class="p-accent" width="2.95" height="8"/></pattern>
  <pattern id="sc-hatch-wide" width="6.4" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><rect class="p-accent" width="3" height="8"/></pattern>`;
const ease = (t) => 1 - Math.pow(1 - t, 3);
const drop = (t) => { const c = 1.25; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export class Stage {
  constructor(host) {
    this.host = host; this.actors = new Map(); this.drag = {}; this.raf = 0; this.timers = [];
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  load(lesson) {
    this.stop(); this.lesson = lesson; this.actors.clear(); this.view = null;
    const vb = bounds(lesson).map(f).join(' ');
    this.host.innerHTML = `<svg class="stage-grid" viewBox="${vb}" aria-hidden="true"><defs><pattern id="sc-floor" width="49.847" height="23.244" patternUnits="userSpaceOnUse"><path d="M0 11.622L24.923 0L49.847 11.622L24.923 23.244Z"/></pattern></defs><rect x="-3000" y="-2200" width="6700" height="4900" fill="url(#sc-floor)"/></svg>`;
    this.svg = el('svg', { class: 'scene', viewBox: vb, role: 'img', 'aria-label': `Isometric diagram for ${lesson.title}` }, `<defs>${DEFS}</defs>`);
    this.layers = ['slab', 'around', 'edge', 'panel', 'node', 'run', 'tag'].reduce((m, k) => ((m[k] = this.svg.appendChild(el('g'))), m), {});
    this.host.append(this.svg); this.grid = this.host.firstChild; this.loadAround();
    this.svg.addEventListener('pointerdown', (e) => this.grab(e));
  }
  loadAround() {
    const L = this.lesson, { pos, links } = layout(L), box = this.layers.around; this.near = { nodes: new Map(), links: [] };
    for (const [hub, name, back] of links) if ((pos[hub] || L.scene[hub]) && (pos[name] || L.scene[name])) this.near.links.push({ a: back ? name : hub, b: back ? hub : name, g: box.appendChild(el('path', { class: 'mini-link' })) });
    for (const name in pos) { const g = drawMini(name); g.setAttribute('transform', `translate(${pos[name].map(f).join(' ')})`); box.append(g); this.near.nodes.set(name, { p: pos[name], g }); }
  }
  // `near` on a step lists the actors whose surroundings the query reads,
  // or single small discs, which light up without their links
  showAround(n) {
    const step = this.lesson.steps[n], on = this.s.on, seen = visible(this.lesson, n), hubs = new Set(list(step.near).filter((k) => this.lesson.scene[k])), lit = new Set(list(step.near).filter((k) => !hubs.has(k)));
    for (const l of this.near.links) {
      const here = (k) => seen.has(k) || on.has(k), hot = hubs.has(l.a) || hubs.has(l.b);
      l.g.classList.toggle('is-on', here(l.a) && here(l.b)); l.g.classList.toggle('is-lit', hot); if (hot) lit.add(l.a).add(l.b);
    }
    let i = 0; for (const [name, m] of this.near.nodes) { m.g.classList.toggle('is-on', seen.has(name)); m.g.classList.toggle('is-lit', lit.has(name)); m.g.style.transitionDelay = this.calm ? '' : `${i++ * 14}ms`; }
    this.layers.around.classList.toggle('is-quiet', !!step.run && !step.near);
  }
  show(n, instant = false) {
    const L = this.lesson, s = stateAt(L, n), now = performance.now(); this.s = s; this.drag = {};
    this.timers.forEach(clearTimeout); this.timers = []; this.layers.run.innerHTML = '';
    const quick = instant || this.calm, to = frameFor(L, n); let k = 0; this.showAround(n);
    this.view = { from: this.view?.cur || to, cur: this.view?.cur || to, to, t0: now, dur: quick ? 0 : 620 };
    const want = new Map();
    s.on.forEach((id) => want.set(id, L.scene[id]));
    s.tags.forEach((t) => { if (L.scene[t.target] && s.on.has(t.target)) want.set(t.id, t); });
    for (const [id, a] of this.actors) if (!want.has(id)) { a.leaving = true; this.aim(a, { o: 0, z: a.def.type === 'edge' || a.def.type === 'tag' ? 0 : 22, p: a.cur.p }, now, quick ? 0 : 240, 0); }
    for (const id of Object.keys(L.scene).concat(s.tags.map((t) => t.id))) {
      if (!want.has(id)) continue;
      const def = want.get(id), isPos = def.type !== 'edge' && def.type !== 'tag';
      const [x, y] = isPos ? s.pos[id] || [def.x, def.y] : [0, 0];
      const cls = s.st[id] || [], lift = cls.includes('lifted') ? 15 : 0;
      let a = this.actors.get(id); const fresh = !a || a.leaving;
      if (!a) {
        const g = { node: drawNode, slab: drawSlab, panel: drawPanel, edge: drawEdge, tag: drawTag }[def.type](def, L.scene[def.target]);
        g.dataset.actor = id; this.layers[def.type].append(g);
        a = { id, def, g, cur: { x, y, z: isPos ? 46 : 0, o: 0, p: 0 } }; this.actors.set(id, a);
      }
      a.leaving = false;
      const wait = !fresh || quick ? 0 : def.type === 'edge' ? 260 + k++ * 40 : def.type === 'tag' ? 420 : (k++) * 55;
      this.aim(a, { x, y, z: lift, o: 1, p: 1 }, now, quick ? 0 : fresh ? 460 : 560, wait, fresh && isPos);
      const extra = { hot: 'is-hot', new: 'is-fresh-edge', active: 'is-active', found: 'is-found', out: 'is-out', lifted: 'is-lifted', ghost: 'is-ghost' };
      for (const c in extra) a.g.classList.toggle(extra[c], cls.includes(c));
      a.g.querySelectorAll('.ops__row').forEach((r) => r.classList.toggle('is-active', cls.includes('row' + r.dataset.row)));
    }
    const ns = this.layers.node; // painter's order: further back first
    [...ns.children].sort((p, q) => this.actors.get(p.dataset.actor).to.y - this.actors.get(q.dataset.actor).to.y).forEach((g) => ns.append(g));
    this.tick(); if (s.run.length > 1 && !this.calm) this.timers.push(setTimeout(() => this.runner(s.run), quick ? 200 : 850));
  }
  aim(a, to, t0, dur, wait, fall) { a.from = { ...a.cur }; a.to = { ...a.cur, ...to }; a.t0 = t0 + wait; a.dur = dur; a.fall = fall; }
  tick() { cancelAnimationFrame(this.raf); const go = (now) => { if (this.frame(now)) this.raf = requestAnimationFrame(go); }; go(performance.now()); }
  frame(now) {
    let busy = false;
    for (const [id, a] of this.actors) {
      const t = a.dur ? Math.max(0, Math.min(1, (now - a.t0) / a.dur)) : 1, e = ease(t);
      if (t < 1) busy = true;
      for (const k of ['x', 'y', 'o', 'p']) a.cur[k] = a.from[k] + (a.to[k] - a.from[k]) * (k === 'o' ? Math.min(1, t * 2.2) : e);
      a.cur.z = a.from.z + (a.to.z - a.from.z) * (a.fall ? drop(t) : e);
      if (a.leaving && t >= 1) { a.g.remove(); this.actors.delete(id); }
    }
    const v = this.view, t = v.dur ? Math.max(0, Math.min(1, (now - v.t0) / v.dur)) : 1; if (t < 1) busy = true;
    v.cur = v.to.map((x, i) => v.from[i] + (x - v.from[i]) * ease(t));
    const vb = v.cur.map(f).join(' '); this.svg.setAttribute('viewBox', vb); this.grid.setAttribute('viewBox', vb);
    this.place(); return busy;
  }
  xy(id) { const a = this.actors.get(id), d = this.drag[id] || [0, 0]; return a ? [a.cur.x + d[0], a.cur.y + d[1] - a.cur.z] : null; }
  place() {
    for (const l of this.near.links) {
      const p = this.near.nodes.get(l.a)?.p || this.xy(l.a), q = this.near.nodes.get(l.b)?.p || this.xy(l.b);
      if (!p || !q) continue;
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = (q[0] - p[0]) / len, v = (q[1] - p[1]) / len;
      const far = this.near.nodes.has(l.b) ? 1 / Math.hypot(u / MINI.rx, v / (MINI.ry + MINI.h / 2)) : exit(outline(this.lesson.scene[l.b]), u, v);
      const tip = [q[0] - u * (far + 1.5), q[1] - v * (far + 1.5)], w = (s) => `${f(tip[0] - u * 6 - v * 3 * s)} ${f(tip[1] - v * 6 + u * 3 * s)}`;
      l.g.setAttribute('d', `M${f(p[0])} ${f(p[1])}L${tip.map(f).join(' ')}M${w(1)}L${tip.map(f).join(' ')}L${w(-1)}`);
    }
    for (const [id, a] of this.actors) {
      a.g.style.opacity = f(a.cur.o);
      if (a.def.type === 'edge') this.placeEdge(a);
      else if (a.def.type === 'tag') {
        const t = this.lesson.scene[a.def.target], top = t.type === 'edge' ? this.edgeMid(t) : this.xy(a.def.target);
        if (top) a.g.setAttribute('transform', `translate(${f(top[0])} ${f(top[1] - (t.type === 'edge' ? 0 : (dims(t).H || dims(t).h) / 2))})`);
      } else {
        const p = this.xy(id); a.g.setAttribute('transform', `translate(${f(p[0])} ${f(p[1])})`);
        const sh = a.g.querySelector('.shadow'); if (sh) { sh.setAttribute('transform', `translate(0 ${f(a.cur.z)})`); sh.style.opacity = a.cur.z > 1 ? Math.min(1, a.cur.z / 12) : 0; }
      }
    }
  }
  curve(def) {
    const p = this.xy(def.from), q = this.xy(def.to); if (!p || !q) return null;
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, b = (def.bend || 0) * 2;
    return { p, q, c: [(p[0] + q[0]) / 2 - (dy / len) * b, (p[1] + q[1]) / 2 + (dx / len) * b] };
  }
  edgeMid(def) { const k = this.curve(def); return k && [k.p[0] / 4 + k.c[0] / 2 + k.q[0] / 4, k.p[1] / 4 + k.c[1] / 2 + k.q[1] / 4]; }
  placeEdge(a) {
    const k = this.curve(a.def); if (!k) return;
    const S = this.lesson.scene, cut = (from, c, def, gap) => { const dx = c[0] - from[0], dy = c[1] - from[1], len = Math.hypot(dx, dy) || 1, t = exit(outline(def), dx / len, dy / len) + gap; return [from[0] + (dx / len) * t, from[1] + (dy / len) * t]; };
    const arrow = a.def.arrow !== false, s = cut(k.p, k.c, S[a.def.from], 0), e0 = cut(k.q, k.c, S[a.def.to], arrow ? 2 : 0);
    const u = a.cur.p, e = [s[0] + (e0[0] - s[0]) * u, s[1] + (e0[1] - s[1]) * u];
    const c = a.def.bend ? [s[0] + (k.c[0] - s[0]) * u, s[1] + (k.c[1] - s[1]) * u] : [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2];
    const ang = Math.atan2(e[1] - c[1], e[0] - c[0]), back = arrow ? 7 : 0, h = [e[0] - Math.cos(ang) * back, e[1] - Math.sin(ang) * back];
    const [line, head, label] = a.g.children;
    line.setAttribute('d', `M${f(s[0])} ${f(s[1])}Q${f(c[0])} ${f(c[1])} ${f(h[0])} ${f(h[1])}`);
    if (arrow) { const w = (r, d) => `${f(e[0] + Math.cos(ang + r) * d)} ${f(e[1] + Math.sin(ang + r) * d)}`; head.setAttribute('d', `M${f(e[0])} ${f(e[1])}L${w(2.72, 11)}L${w(-2.72, 11)}Z`); }
    if (label) { const t = a.def.at || 0.5, m = [(1 - t) ** 2 * s[0] + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * c[1] + t * t * e[1]]; label.setAttribute('transform', `translate(${f(m[0])} ${f(m[1])})`); label.style.opacity = u > 0.7 ? 1 : 0; }
  }
  runner(path) {
    const g = el('g', { class: 'runner' }, '<circle r="5"/>'); this.layers.run.append(g);
    const hop = 520, rest = 1500; const t0 = performance.now(); const total = hop * (path.length - 1); let last = 0;
    const lift = (id) => { const p = this.xy(id), d = this.lesson.scene[id]; return p && [p[0], p[1] - (d.type === 'panel' ? 0 : dims(d).H / 2 - (dims(d).ry || 8) + 6)]; };
    const go = (now) => {
      if (!g.isConnected) return;
      const t = (now - t0) % (total + rest), i = Math.min(path.length - 2, Math.floor(t / hop)), u = Math.min(1, (t - i * hop) / hop);
      const p = lift(path[i]), q = lift(path[i + 1]); if (!p || !q) return g.remove();
      const e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2;
      g.setAttribute('transform', `translate(${f(p[0] + (q[0] - p[0]) * e)} ${f(p[1] + (q[1] - p[1]) * e - Math.sin(Math.PI * e) * 9)})`);
      g.style.opacity = t > total + rest - 250 ? 0 : 1;
      const at = t >= total ? path.length - 1 : i;
      if (at !== last) { last = at; const s = el('circle', { class: 'bead-pop', r: 8, cx: f(p[0]), cy: f(p[1]) }); if (t >= total) { s.setAttribute('cx', f(q[0])); s.setAttribute('cy', f(q[1])); } this.layers.run.append(s); setTimeout(() => s.remove(), 520); }
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }
  grab(e) {
    const g = e.target.closest('.disc'); if (!g) return;
    const id = g.dataset.actor, k = this.svg.getScreenCTM().a, o = this.drag[id] || [0, 0], x = e.clientX, y = e.clientY;
    e.preventDefault(); g.classList.add('is-held');
    const mv = (m) => { this.drag[id] = [o[0] + (m.clientX - x) / k, o[1] + (m.clientY - y) / k]; this.place(); };
    const up = () => { g.classList.remove('is-held'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  stop() { cancelAnimationFrame(this.raf); this.timers.forEach(clearTimeout); this.timers = []; }
}
export const geometry = { dims, outline, anchor, textW, overhang };
