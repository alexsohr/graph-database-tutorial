// The graph around the story. A lesson's `around` text says what else is linked
// to its nodes, one line per hub: "hub: neighbour, neighbour". A hub is an actor
// id or a name used before; a name used twice is one node with two links.
// Links point from the hub to the neighbour; "<neighbour" points at the hub.
// "@slab: name, name" stands small discs on a slab; they come and go with it.
// "name#2" is shown as "name": the same thing in a second place.
// Places are worked out here, in the space the story leaves free.
import { stateAt, tagBox, geometry } from './scene.js';
const cache = new WeakMap();
export const MINI = { rx: 12, ry: 6.8, h: 6, fs: 10.5 };

export function parse(lesson) {
  const names = new Map(), links = [];
  for (const line of (lesson.around || '').trim().split('\n').filter(Boolean)) {
    const i = line.indexOf(':'), hub = line.slice(0, i).trim(), stand = hub[0] === '@' && hub.slice(1);
    for (const item of line.slice(i + 1).split(',').map((s) => s.trim()).filter(Boolean)) {
      const back = item[0] === '<', name = back ? item.slice(1).trim() : item;
      if (!lesson.scene[name] && !names.has(name)) names.set(name, { name, stand });
      if (stand) continue;
      links.push([hub, name, back]);
    }
  }
  return { names, links };
}
// names reachable from the actors on stage, without passing through another actor
// (a step marked `alone` keeps the wider graph off stage)
export function visible(lesson, n) {
  if (!lesson.around || lesson.steps[n].alone) return new Set();
  const { on } = stateAt(lesson, n);
  const { names, links } = parse(lesson), seen = new Set([...names.values()].filter((n) => on.has(n.stand)).map((n) => n.name));
  let grew = true;
  while (grew) {
    grew = false;
    for (const [a, b] of links) for (const [p, q] of [[a, b], [b, a]]) if (names.has(q) && !seen.has(q) && (seen.has(p) || on.has(p)) && (!names.get(q).stand || on.has(names.get(q).stand))) { seen.add(q); grew = true; }
  }
  return seen;
}
const hit = (a, b, gap = 0) => a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.y0 < b.y1 + gap && a.y1 > b.y0 - gap;
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
const through = (p, q, b) => { for (let i = 1; i < 12; i++) { const x = p[0] + ((q[0] - p[0]) * i) / 12, y = p[1] + ((q[1] - p[1]) * i) / 12; if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true; } return false; };
export const shown = (name) => name.split('#')[0];
const half = (n) => Math.max(MINI.rx, geometry.textW(shown(n), MINI.fs) / 2);
// is a small disc, with its name, fully on top of a slab standing at (sx, sy)?
const onTop = (s, [sx, sy], w, x, y) => [[x - w, y + 22], [x + w, y + 22], [x - 12, y - 8], [x + 12, y - 8]].every(([px, py]) => { const X = (px - sx) / 0.9063, Y = (py - sy + s.h / 2) / 0.4226; return Math.abs(X + Y) / 2 < s.a / 2 - 6 && Math.abs(X - Y) / 2 < s.b / 2 - 6; });
const mini = (w, x, y) => ({ x0: x - w, x1: x + w, y0: y - MINI.ry - MINI.h / 2, y1: y + 24 });
const unique = (xs) => [...new Map(xs.map((x) => [JSON.stringify(x), x])).values()];

export function layout(lesson) {
  if (cache.has(lesson)) return cache.get(lesson);
  const { names, links } = parse(lesson), S = lesson.scene, missing = [], pos = {}, put = [], drawn = [];
  const seen = lesson.steps.map((_, n) => visible(lesson, n)), stage = lesson.steps.map((_, n) => (seen[n].size ? onStage(lesson, n) : null));
  const groups = new Map(); // names that share the same steps share the same obstacles
  const around = (name) => {
    const steps = seen.flatMap((v, n) => (v.has(name) ? [n] : [])), key = steps.join(); if (!steps.length) return null;
    if (!groups.has(key)) {
      const solid = unique(steps.flatMap((n) => stage[n].solid)), span = (k, f) => f(...solid.map((b) => b[k]));
      groups.set(key, { steps, solid, lines: unique(steps.flatMap((n) => stage[n].lines)), home: Object.assign({}, ...steps.map((n) => stage[n].home).reverse()), X0: span('x0', Math.min) - 170, X1: span('x1', Math.max) + 170, Y0: span('y0', Math.min) - 120, Y1: span('y1', Math.max) + 120 });
    }
    return groups.get(key);
  };
  for (const name of names.keys()) {
    const g = around(name); if (!g) { missing.push(name); continue; }
    const { steps, solid, home, X0, X1, Y0, Y1 } = g, mx = (X0 + X1) / 2, my = (Y0 + Y1) / 2, together = (o) => o.steps.some((n) => steps.includes(n));
    const others = put.filter(together), lines = [...g.lines, ...drawn.filter(together).map((d) => d.line)], { stand } = names.get(name), w = half(name);
    const ends = links.filter((l) => l.includes(name)).map(([a, b]) => (a === name ? b : a)).filter((k) => pos[k] || home[k]).map((k) => ({ id: k, p: pos[k] || home[k] }));
    if (stand && !ends.length && home[stand]) ends.push({ id: stand, p: home[stand] });
    if (!ends.length) { missing.push(name); continue; }
    const step = stand ? [8, 6] : [16, 14]; let best = null, low = Infinity;
    for (let y = Y0; y <= Y1; y += step[1]) for (let x = X0; x <= X1; x += step[0]) {
      let c = 14 * (((x - mx) / (X1 - X0)) ** 2 + ((y - my) / (Y1 - Y0)) ** 2);
      for (const { id, p } of ends) c += Math.abs(Math.hypot(x - p[0], (y - p[1]) * 1.1) - (stand ? 50 : home[id] ? 100 : 60)) * 0.8;
      if (c >= low) continue; // cheap test first: most places are simply too far away
      if (stand && !onTop(S[stand], home[stand], w, x, y)) continue;
      const b = mini(w, x, y); if (solid.some((o) => o.id !== stand && hit(b, o, o.thin ? 1 : stand ? 3 : 7)) || others.some((o) => hit(b, o.box, stand ? 3 : 6))) continue;
      for (const { id, p } of ends) {
        if (c >= low) break;
        for (const o of solid) if (!o.thin && o.id !== id && S[o.id]?.type !== 'slab' && through(p, [x, y], o)) c += 160;
        for (const o of others) if (o.name !== id && through(p, [x, y], o.box)) c += 45;
        for (const l of lines) if (cross(p, [x, y], ...l)) c += 38;
      }
      if (c < low) { low = c; best = [x, y]; }
    }
    if (!best) { missing.push(name); continue; }
    pos[name] = best; put.push({ name, steps, box: mini(w, ...best) });
    for (const e of ends) drawn.push({ steps, line: [e.p, best] });
  }
  const out = { pos, links, missing, boxes: put.map((p) => p.box) }; cache.set(lesson, out); return out;
}
// what the story itself puts on stage in step n: boxes to keep clear of, lines, and places
function onStage(lesson, n) {
  const S = lesson.scene, solid = [], lines = [], home = {}, s = stateAt(lesson, n), at = (id) => s.pos[id] || [S[id].x, S[id].y];
  const thin = (x, y) => solid.push({ x0: x - 4, x1: x + 4, y0: y - 4, y1: y + 4, thin: true });
  for (const id of s.on) {
    const a = S[id];
    if (a.type === 'edge') {
      const p = at(a.from), q = at(a.to), len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, bd = a.bend || 0, on = (t) => [p[0] + (q[0] - p[0]) * t - ((q[1] - p[1]) / len) * bd * 4 * t * (1 - t), p[1] + (q[1] - p[1]) * t + ((q[0] - p[0]) / len) * bd * 4 * t * (1 - t)];
      for (let t = 0; t < 1; t += 0.125) lines.push([on(t), on(t + 0.125)]);
      for (let t = 0.1; t < 0.95; t += 0.08) thin(...on(t));
      if (a.label) { const [x, y] = on(a.at || 0.5), w = geometry.textW(a.label, 10) / 2 + 6; solid.push({ x0: x - w, x1: x + w, y0: y - 9, y1: y + 9 }); }
    } else {
      const [x, y] = at(id), o = geometry.outline(a); home[id] = [x, y];
      solid.push({ id, x0: x + Math.min(...o.map((p) => p[0])), x1: x + Math.max(...o.map((p) => p[0])), y0: y + Math.min(...o.map((p) => p[1])) - (a.badge ? 23 : 0), y1: y + Math.max(...o.map((p) => p[1])) });
    }
  }
  for (const t of s.tags) if (s.on.has(t.target)) {
    const [x, y] = geometry.anchor(lesson, s, t.target), b = tagBox(t); for (let k = 0.15; k < 0.9; k += 0.15) thin(x + t.dx * k, y + t.dy * k);
    solid.push({ x0: x + t.dx - b.w / 2, x1: x + t.dx + b.w / 2, y0: y + t.dy - b.h / 2, y1: y + t.dy + b.h / 2 });
  }
  return { solid, lines, home };
}
