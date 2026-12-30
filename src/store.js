const K = 'graphlab:', mem = {};
const get = (k) => { try { return localStorage.getItem(K + k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } };
const set = (k, v) => { mem[k] = v; try { localStorage.setItem(K + k, v); } catch { /* private mode: keep it for this visit */ } };
const json = (k, d) => { try { return JSON.parse(get(k)) ?? d; } catch { return d; } };
export const store = {
  set, done: () => new Set(json('done', [])), finish: (s) => set('done', JSON.stringify([...store.done().add(s)])),
  answers: () => json('answers', {}), answer: (s) => json('answers', {})[s] ?? null,
  setAnswer: (s, i) => { const a = json('answers', {}); if (i == null) delete a[s]; else a[s] = i; set('answers', JSON.stringify(a)); },
  reset: () => { set('done', '[]'); set('answers', '{}'); },
};
