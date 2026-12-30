// Validates course data and diagram layout. Usage: node scripts/check.mjs [chapter-file ...]
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { stateAt, tagBox, geometry } from '../src/scene.js';
import { layout, parse } from '../src/around.js';
import { lineSet } from '../src/text.js';
const { dims, outline, anchor, textW, overhang } = geometry;
const only = process.argv.slice(2);
const files = only.length ? only : readdirSync('src/course').filter((f) => /^\d\d-/.test(f)).map((f) => `src/course/${f}`);
let errors = 0, lessons = 0, steps = 0; const slugs = new Set(), reals = new Set();
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const box = (pts, x, y) => ({ x0: x + Math.min(...pts.map((p) => p[0])), x1: x + Math.max(...pts.map((p) => p[0])), y0: y + Math.min(...pts.map((p) => p[1])), y1: y + Math.max(...pts.map((p) => p[1])) });
const over = (a, b, tol) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > tol && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > tol;
for (const file of files) {
  const ch = (await import(pathToFileURL(resolve(file)))).default;
  for (const l of ch.lessons) {
    lessons++;
    const bad = (m) => { errors++; console.log(`${file} › ${l.slug}: ${m}`); };
    if (!/^[a-z0-9-]+$/.test(l.slug)) bad('slug must be kebab-case');
    if (slugs.has(l.slug) || ['practice', 'cheatsheets', 'challenges', 'progress'].includes(l.slug)) bad('duplicate or reserved slug'); slugs.add(l.slug);
    if (l.title.length > 34) bad(`title too long (${l.title.length} > 34)`);
    if (l.steps.length < 4 || l.steps.length > 7) bad(`has ${l.steps.length} steps, want 4 to 7`);
    const ids = l.scene;
    for (const [id, a] of Object.entries(ids)) {
      if (/[\s:]/.test(id)) bad(`actor id "${id}" has a space or colon`);
      if (a.type === 'edge') for (const k of [a.from, a.to]) if (!ids[k] || ids[k].type === 'edge') bad(`edge ${id} points at missing actor "${k}"`);
      if (a.type === 'node' && String(a.label).length > 15) bad(`node ${id} label too long (max 15)`);
    }
    for (const [k, c] of Object.entries(l.code || {})) for (const ln of c.src.split('\n')) if (ln.length > 62) bad(`code.${k} line over 62 chars: ${ln.trim().slice(0, 40)}…`);
    const q = l.quiz; if (!q || q.options.length < 3 || q.options.length > 4 || !(q.answer >= 0 && q.answer < q.options.length) || !q.why) bad('quiz needs 3-4 options, a valid answer index and why');
    if (!l.sources?.length || l.sources.some((s) => !/^https:/.test(s[1]))) bad('needs sources as [label, https url]');
    const r = l.real; if (!r?.name || !r.text || !/^https:/.test(r.source?.[1] || '')) bad('needs real: { name, text, source: [label, https url] }, a documented case');
    else { if (words(r.text) > 60) bad(`real.text is ${words(r.text)} words, max 60`); if (r.name.length > 40) bad(`real.name too long (${r.name.length} > 40)`); if (/—/.test(r.text)) bad('real.text contains an em dash'); if (reals.has(r.text)) bad('real.text repeats another lesson'); reals.add(r.text); }
    if (l.around) { // the wider graph: every hub known, every name placed
      const { names, links } = parse(l), { missing } = layout(l);
      for (const [hub] of links) if (!ids[hub] && !names.has(hub)) bad(`around: unknown hub "${hub}"`);
      for (const k of missing) bad(`around: no room for "${k}"`);
      for (const k of names.keys()) if (k.length > 18) bad(`around: "${k}" too long (max 18)`);
    }
    l.steps.forEach((s, n) => {
      steps++; const at = `step ${n + 1}: `, sbad = (m) => bad(at + m);
      for (const k of ['title', 'kind', 'body']) if (!s[k]) sbad(`missing ${k}`);
      if (s.title?.length > 34) sbad(`title too long (${s.title.length} > 34)`);
      if (words(s.body || '') > 85) sbad(`body is ${words(s.body)} words, max 85`);
      if (/—/.test(JSON.stringify(s))) sbad('contains an em dash');
      const known = (k) => ids[k] || sbad(`unknown actor "${k}"`);
      if (s.near) { const small = parse(l).names; s.near.trim().split(/\s+/).forEach((k) => ids[k] || small.has(k) || sbad(`near: unknown "${k}"`)); }
      [s.add, s.drop, s.run].forEach((x) => x && x.trim().split(/\s+/).forEach(known)); Object.keys(s.move || {}).forEach(known);
      if (s.code && !l.code?.[s.code]) sbad(`unknown code tab ${s.code}`);
      const src = l.code?.[s.code || Object.keys(l.code || {})[0]]; if (s.focus && src) { const len = src.src.replace(/^\n|\s+$/g, '').split('\n').length; for (const i of lineSet(s.focus)) if (!(i >= 1 && i <= len)) sbad(`focus line ${i} outside 1-${len}`); }
      if (s.state) for (const p of s.state.trim().split(/\s+/)) { const [id, ...c] = p.split(':'); known(id); c.forEach((x) => /^(active|found|out|lifted|hot|new|ghost|row\d+)$/.test(x) || sbad(`unknown state ${x}`)); }
      const st = stateAt(l, n), pos = (id) => st.pos[id] || [ids[id].x, ids[id].y];
      for (const p of (s.state || '').trim().split(/\s+/).filter(Boolean)) { const id = p.split(':')[0]; if (ids[id] && !st.on.has(id)) sbad(`state set on "${id}", which is not on stage`); }
      (s.run || '').trim().split(/\s+/).filter(Boolean).forEach((id) => ids[id] && (!st.on.has(id) || ids[id].type === 'edge') && sbad(`run needs on-stage nodes, got "${id}"`));
      const boxes = [...st.on].filter((id) => ids[id].type === 'node' || ids[id].type === 'panel').map((id) => ({ id, ...box(outline(ids[id]), ...pos(id)) }));
      if (!boxes.length && ![...st.on].length) sbad('stage is empty');
      const discs = [...st.on].filter((id) => ids[id].type === 'node');
      discs.forEach((a, i) => discs.slice(i + 1).forEach((b) => { const p = pos(a), q = pos(b), m = dims(ids[a]), o = dims(ids[b]); if (Math.hypot((p[0] - q[0]) / (m.rx + o.rx), (p[1] - q[1]) / (m.ry + o.ry + 12)) < 0.98) sbad(`discs "${a}" and "${b}" touch`); }));
      for (const k of st.on) if (ids[k].type === 'slab') for (const d of st.on) if (ids[d].type === 'node') { const o = overhang(ids[k], pos(k), ids[d], pos(d)); if (o && Math.max(o[0], o[1]) > 1) sbad(`"${d}" hangs over the front of "${k}"`); }
      for (const b of boxes) { const d = ids[b.id]; if (d.badge) b.y0 -= 23; }
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (over(boxes[i], boxes[j], 14)) sbad(`"${boxes[i].id}" overlaps "${boxes[j].id}"`);
      const tb = st.tags.map((t) => { if (!ids[t.target]) { sbad(`tag on unknown actor "${t.target}"`); return null; } if (!st.on.has(t.target)) { sbad(`tag target "${t.target}" is not on stage`); return null; } const [x, y] = anchor(l, st, t.target), b = tagBox(t); return { t, x0: x + t.dx - b.w / 2, x1: x + t.dx + b.w / 2, y0: y + t.dy - b.h / 2, y1: y + t.dy + b.h / 2 }; }).filter(Boolean);
      for (const a of tb) { for (const b of boxes) if (over(a, b, 5)) sbad(`tag "${a.t.text}" covers "${b.id}"`); for (const c of tb) if (a !== c && a.t.id < c.t.id && over(a, c, 3)) sbad(`tags "${a.t.text}" and "${c.t.text}" collide`); }
      const labels = [];
      for (const id of st.on) { const e = ids[id]; if (e.type !== 'edge') continue; const p = pos(e.from), r = pos(e.to), dx = r[0] - p[0], dy = r[1] - p[1], len = Math.hypot(dx, dy) || 1, bd = (e.bend || 0), t = e.at || .5, m = [p[0] + dx * t - (dy / len) * bd * 4 * t * (1 - t), p[1] + dy * t + (dx / len) * bd * 4 * t * (1 - t)];
        if (!e.bend) for (const b of boxes) if (b.id !== e.from && b.id !== e.to) { for (let u = .08; u < .93; u += .04) { const X = p[0] + dx * u, Y = p[1] + dy * u; if (X > b.x0 + 9 && X < b.x1 - 9 && Y > b.y0 + 9 && Y < b.y1 - 9) { sbad(`edge "${id}" runs behind "${b.id}"`); break; } } }
        if (e.label) { const w = textW(e.label, 10) + 12, lb = { id, x0: m[0] - w / 2, x1: m[0] + w / 2, y0: m[1] - 8, y1: m[1] + 8 }; for (const b of boxes) if (over(lb, b, 6)) sbad(`label of edge "${id}" hits "${b.id}" (space the nodes out or set at)`); for (const o of labels) if (over(lb, o, 3)) sbad(`edge labels "${id}" and "${o.id}" collide`); for (const a of tb) if (over(lb, a, 4)) sbad(`tag "${a.t.text}" covers label of edge "${id}"`); labels.push(lb); } }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const b of [...boxes, ...tb]) { x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); y0 = Math.min(y0, b.y0); y1 = Math.max(y1, b.y1); }
      if (x1 - x0 > 760 || y1 - y0 > 560) sbad(`scene is ${Math.round(x1 - x0)}×${Math.round(y1 - y0)}, keep within 760×560`);
    });
  }
}
if (!only.length) { // every page needs its own search title and description
  const { seo } = await import('../src/course/seo.js'), { allPaths } = await import('../src/pages.js'), seen = new Set();
  const bad = (m) => { errors++; console.log(`src/course/seo.js › ${m}`); };
  for (const p of allPaths) {
    const [t, d] = seo[p] || []; if (!t || !d) { bad(`"${p}" has no title or description`); continue; }
    if (t.length > 60) bad(`"${p}" title is ${t.length} characters, max 60`); if (d.length < 100 || d.length > 160) bad(`"${p}" description is ${d.length} characters, want 100 to 160`);
    if (seen.has(t)) bad(`"${p}" repeats the title "${t}"`); seen.add(t);
  }
  for (const p of Object.keys(seo)) if (!allPaths.includes(p)) bad(`"${p}" is not a page`);
}
console.log(errors ? `\n${errors} problem(s) in ${lessons} lessons` : `OK: ${files.length} chapters, ${lessons} lessons, ${steps} steps`);
process.exit(errors ? 1 : 0);
