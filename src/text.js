export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[\s(“])_([^_]+)_(?=[\s.,;:)?!”]|$)/g, '$1<em>$2</em>');
export const paras = (s) => String(s).trim().split(/\n\s*\n/).map((p) => `<p>${inline(p.replace(/\s*\n\s*/g, ' '))}</p>`).join('');

const KW = {
  cypher: 'MATCH OPTIONAL WHERE RETURN CREATE MERGE SET DELETE DETACH REMOVE WITH UNWIND AS ORDER BY LIMIT SKIP ON AND OR NOT IN IS NULL DISTINCT CALL YIELD CONSTRAINT INDEX FOR REQUIRE UNIQUE KEY EXISTS SHORTEST ANY ALL USING JOIN PROFILE EXPLAIN IF TRANSACTIONS ROWS OF COUNT CASE WHEN THEN ELSE END ALTER CURRENT GRAPH TYPE NEXT FILTER LET TRAIL ACYCLIC SIMPLE WALK FOREACH STARTS CONTAINS VECTOR FULLTEXT SEARCH SHOW DROP DENY GRANT TRAVERSE READ TO',
  sql: 'SELECT FROM WHERE JOIN LEFT INNER ON AND OR NOT IN IS NULL GROUP BY ORDER LIMIT AS WITH RECURSIVE UNION ALL INSERT INTO VALUES CREATE TABLE PRIMARY KEY FOREIGN REFERENCES INTERLEAVE PARENT DELETE CASCADE INDEX STORING GRAPH_TABLE MATCH COLUMNS DISTINCT PROPERTY GRAPH VERTEX EDGE TABLES SOURCE DESTINATION LABEL PROPERTIES CONSTRAINT ENFORCED COUNT',
  sparql: 'PREFIX SELECT WHERE FILTER OPTIONAL ASK CONSTRUCT GRAPH UNION BIND AS DISTINCT ORDER BY LIMIT INSERT DELETE DATA SERVICE NOT EXISTS VALUES GROUP COUNT a',
  turtle: 'PREFIX VERSION a',
  python: 'def return if else elif for in while import from as with not and or None True False class try except raise async await lambda',
  gremlin: 'g V E has hasLabel out in both outE inV values repeat times until emit simplePath path limit dedup where as select count addV addE property',
  text: 'if for each while return repeat else then when never always',
};
export function highlight(line, lang) {
  if (!line.trim()) return ' ';
  const kw = new Set((KW[lang] || KW.text).split(' '));
  const com = lang === 'python' || lang === 'turtle' || lang === 'sparql' ? /^#(?!>).*/ : lang === 'sql' ? /^--.*/ : /^\/\/.*/;
  let out = '', i = 0, prev = ' ';
  while (i < line.length) {
    const r = line.slice(i); let m;
    if (/\s|^$/.test(prev) && (m = com.exec(r))) { out += `<span class="tok-com">${esc(m[0])}</span>`; i += m[0].length; }
    else if ((m = /^("[^"]*"|'[^']*')/.exec(r))) { out += `<span class="tok-str">${esc(m[0])}</span>`; i += m[0].length; }
    else if ((m = /^<https?:[^>]*>/.exec(r))) { out += `<span class="tok-str">${esc(m[0])}</span>`; i += m[0].length; }
    else if ((m = /^([$?][A-Za-z_]\w*)/.exec(r))) { out += `<span class="tok-op">${esc(m[0])}</span>`; i += m[0].length; }
    else if ((lang === 'turtle' || lang === 'sparql') && (m = /^[A-Za-z][\w-]*:[\w-]*/.exec(r))) { out += `<span class="tok-op">${esc(m[0])}</span>`; i += m[0].length; }
    else if ((lang === 'cypher') && (m = /^:[A-Z]\w*/.exec(r))) { out += `<span class="tok-op">${esc(m[0])}</span>`; i += m[0].length; }
    else if ((m = /^[A-Za-z_]\w*/.exec(r))) { out += kw.has(m[0]) ? `<span class="tok-kw">${m[0]}</span>` : esc(m[0]); i += m[0].length; }
    else { out += esc(r[0]); i++; }
    prev = line[i - 1];
  }
  return out;
}
export function lineSet(spec) {
  const s = new Set();
  String(spec || '').split(',').filter(Boolean).forEach((p) => { const [a, b = a] = p.split('-').map(Number); for (let i = a; i <= b; i++) s.add(i); });
  return s;
}
