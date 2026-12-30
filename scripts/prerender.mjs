// Writes one HTML file per page into dist/, plus sitemap.xml and 404.html. Runs after `vite build`.
// Search engines and link previews get the real text, title and description without running the app.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chapters, lessons } from '../src/course/index.js';
import { SITE } from '../src/course/seo.js';
import { allPaths, pageFor } from '../src/pages.js';
import { lessonHTML, metaFor, shell, treeHTML } from '../src/render.js';
import { esc } from '../src/text.js';

const template = readFileSync('dist/index.html', 'utf8');
const block = /<!-- page:[\s\S]*?<!-- \/page -->/, mount = '<div id="app"></div>';
if (!block.test(template) || !template.includes(mount)) throw new Error('index.html lost its page block or #app');

const site = { '@type': 'WebSite', name: 'Graph Lab', url: SITE };
const course = { '@type': 'Course', '@id': `${SITE}#course`, name: metaFor('').title, description: metaFor('').description, url: SITE, inLanguage: 'en', isAccessibleForFree: true, provider: { '@type': 'Organization', name: 'Graph Lab', url: SITE } };
function data(path, m, lesson) {
  if (!path) return [site, { ...course, hasPart: chapters.map((c) => ({ '@type': 'LearningResource', name: c.title, hasPart: c.lessons.map((l) => ({ '@type': 'LearningResource', name: l.title, url: metaFor(l.slug).canonical })) })) }];
  const crumbs = [['Graph Lab', SITE], [lesson ? lesson.title : m.title, m.canonical]];
  return [
    { '@type': 'LearningResource', name: m.title, description: m.description, url: m.canonical, inLanguage: 'en', isAccessibleForFree: true, learningResourceType: lesson ? 'Lesson' : path.split('/')[0], isPartOf: { '@id': course['@id'] }, ...(lesson && { about: lesson.chapter.title }) },
    { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
  ];
}
function head(path, m, lesson, index) {
  const tags = [`<title>${esc(m.title)}</title>`, `<meta name="description" content="${esc(m.description)}" />`];
  if (!index) return [...tags, '<meta name="robots" content="noindex" />', `<link rel="canonical" href="${m.canonical}" />`].join('\n    ');
  const og = { type: path ? 'article' : 'website', site_name: 'Graph Lab', url: m.canonical, title: m.title, description: m.description, image: `${SITE}social-preview.jpg` };
  return [...tags, `<link rel="canonical" href="${m.canonical}" />`,
    ...Object.entries(og).map(([k, v]) => `<meta property="og:${k}" content="${esc(v)}" />`), '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data(path, m, lesson) }).replace(/</g, '\\u003c')}</script>`].join('\n    ');
}
function page(path, index = true) {
  const lesson = lessons.find((l) => l.slug === path), m = metaFor(path);
  const main = lesson ? `<main class="view view--lesson">${lessonHTML(lesson)}</main>` : `<main class="view view--page">${pageFor(...path.split('/')).html}</main>`;
  const body = shell(treeHTML(new Set(), new Set(lesson ? [lesson.chapter.id] : []), lesson), main);
  return template.replace(block, () => head(path, m, lesson, index)).replace(mount, () => `<div id="app" class="app">${body}</div>`);
}

const hidden = new Set(['progress']); // personal to each browser, nothing to find
for (const path of allPaths) {
  if (path) mkdirSync(`dist/${path}`, { recursive: true });
  writeFileSync(`dist/${path ? `${path}/` : ''}index.html`, page(path, !hidden.has(path)));
}
// the bare section address shows its first entry, and its canonical link names that entry
for (const s of ['cheatsheets', 'challenges']) writeFileSync(`dist/${s}/index.html`, page(allPaths.find((p) => p.startsWith(`${s}/`))));
writeFileSync('dist/404.html', page('404', false));
const listed = allPaths.filter((p) => !hidden.has(p));
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((p) => `  <url><loc>${metaFor(p).canonical}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Wrote ${allPaths.length} pages, ${listed.length} in sitemap.xml`);
