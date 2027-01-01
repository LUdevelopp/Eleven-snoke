// Compétitions : phases « toutes rondes » (rr) et à élimination (ko), communes aux championnats, coupes et tournois
import { shuffle, rnd, by } from './util.js';
import { quick } from './engine.js';
// match = [dom, ext, butsD, butsE, x?]   x = {g: groupe, p: tab, e: prolongation, w: vainqueur}

export function rrPairs(ids, rounds, dbl) {
  let t = ids.slice(); if (t.length % 2) t.push(null); const n = t.length, out = []; const R = rounds || n - 1;
  for (let r = 0; r < R; r++) { const m = []; for (let i = 0; i < n / 2; i++) { let a = t[i], b = t[n - 1 - i]; if (a == null || b == null) continue; if (i === 0 ? r % 2 : i % 2) [a, b] = [b, a]; m.push([a, b]); } out.push(m); t = [t[0], t[n - 1], ...t.slice(1, n - 1)]; }
  if (dbl) out.push(...out.map(m => m.map(([a, b]) => [b, a]))); return out;
}
export const row0 = () => [0, 0, 0, 0, 0, 0, 0]; // J G N P BP BC PTS
export function addRes(tb, h, a, s) { const H = tb[h] ||= row0(), A = tb[a] ||= row0(); const [x, y] = s; H[0]++; A[0]++; H[4] += x; H[5] += y; A[4] += y; A[5] += x; if (x > y) { H[1]++; H[6] += 3; A[3]++; } else if (x < y) { A[1]++; A[6] += 3; H[3]++; } else { H[2]++; A[2]++; H[6]++; A[6]++; } }
export const sortTb = (ids, tb) => ids.map(id => [id, tb[id] || row0()]).sort((p, q) => q[1][6] - p[1][6] || (q[1][4] - q[1][5]) - (p[1][4] - p[1][5]) || q[1][4] - p[1][4] || q[1][1] - p[1][1] || String(p[0]).localeCompare(String(q[0])));

export function mkRR(groups, dayFn, { dbl = false, rounds = 0 } = {}) {
  const st = { k: 'rr', gr: groups.map(t => ({ t: t.slice(), tb: {} })), rd: [] }; const byDay = new Map();
  groups.forEach((t, g) => rrPairs(shuffle(t), rounds, dbl).forEach((ms, r) => { const d = dayFn(r, g); if (!byDay.has(d)) byDay.set(d, { d, r, m: [] }); for (const [h, a] of ms) byDay.get(d).m.push(groups.length > 1 ? [h, a, null, null, { g }] : [h, a, null, null]); }));
  st.rd = [...byDay.values()].sort((a, b) => a.d - b.d); return st;
}
const RN = { 1: 'Finale', 2: 'Demi-finales', 4: 'Quarts de finale', 8: 'Huitièmes', 16: 'Seizièmes', 32: '32es de finale', 64: '64es de finale' };
export function mkKO(pairs, days, { legs = 1, neutral = true, finalNeutral = true, first } = {}) {
  const st = { k: 'ko', ro: [] }; let n = pairs.length, i = 0; while (n >= 1) { const l = n === 1 ? 1 : legs; st.ro.push({ n: first && i === 0 ? first : RN[n] || n + ' matchs', d: days[i], legs: l, nt: neutral || (n === 1 && finalNeutral), m: i === 0 ? pairs.map(([a, b]) => ({ h: a, a: b })) : Array.from({ length: n }, () => ({ h: null, a: null })) }); n = n >> 1; i++; } return st;
}
// têtes de série : ordre du tableau pour n équipes
export function seedOrder(n) { let o = [0]; while (o.length < n) { const m = o.length * 2 - 1; o = o.flatMap(x => [x, m - x]); } return o; }

// Matchs d'une compétition au jour d → liste de références {c, st, r, i, leg}
export function matchesOn(c, d) {
  const out = []; if (c.done || c.st >= c.sg.length) return out; const s = c.sg[c.st];
  if (s.k === 'rr') { s.rd.forEach((R, r) => { if (R.d === d) R.m.forEach((m, i) => { if (m[2] == null) out.push({ c, s, r, i, leg: 0 }); }); }); }
  else s.ro.forEach((R, r) => R.d.forEach((x, leg) => { if (x === d && leg < R.legs) R.m.forEach((m, i) => { if (m.h != null && m.a != null && !(m.s && m.s[leg])) out.push({ c, s, r, i, leg }); }); }));
  return out;
}
export function refInfo(f) {
  if (f.s.k === 'rr') { const R = f.s.rd[f.r], m = R.m[f.i]; return { h: m[0], a: m[1], d: R.d, neutral: !!f.c.nt, ko: false, agg: null, label: f.s.gr.length > 1 ? 'Groupe ' + String.fromCharCode(65 + (m[4]?.g || 0)) + ' · J' + (R.r + 1) : (f.c.lbl || 'Journée') + ' ' + (R.r + 1), s: m[2] == null ? null : [m[2], m[3]], x: m[4] }; }
  const R = f.s.ro[f.r], t = R.m[f.i], sw = f.leg === 1; const last = f.leg === R.legs - 1; return { h: sw ? t.a : t.h, a: sw ? t.h : t.a, d: R.d[f.leg], neutral: R.nt, ko: last, agg: last && R.legs === 2 && t.s?.[0] ? [t.s[0][1], t.s[0][0]] : null, label: R.n + (R.legs === 2 ? (f.leg ? ' · retour' : ' · aller') : ''), s: t.s?.[f.leg] ? (sw ? t.s[f.leg] : t.s[f.leg]) : null, x: t };
}
// Enregistre un résultat ; res = {s:[d,e], pens, et, w}
export function record(f, res) {
  if (f.s.k === 'rr') { const m = f.s.rd[f.r].m[f.i]; m[2] = res.s[0]; m[3] = res.s[1]; addRes(f.s.gr[m[4]?.g || 0].tb, m[0], m[1], res.s); return; }
  const R = f.s.ro[f.r], t = R.m[f.i]; t.s ||= []; t.s[f.leg] = res.s; if (f.leg === R.legs - 1) { const home = f.leg === 1 ? t.a : t.h, away = f.leg === 1 ? t.h : t.a; t.w = res.w === 0 ? home : away; if (res.pens) t.p = f.leg === 1 ? [res.pens[1], res.pens[0]] : res.pens; if (res.et) t.e = 1; } }
export function simRef(f, rate) { const i = refInfo(f); return quick(rate(i.h), rate(i.a), { neutral: i.neutral, ko: i.ko, agg: i.agg }); }

// Fait avancer la compétition quand un tour est terminé. Renvoie true si terminée.
export function progress(c, day) {
  if (c.done) return; const s = c.sg[c.st];
  if (s.k === 'rr') { if (s.rd.some(R => R.m.some(m => m[2] == null))) return; if (c.next) { const nx = NEXT[c.next](c, s); if (nx) { c.sg.push(nx); c.st++; byes(nx); return; } } const o = sortTb(s.gr[0].t, s.gr[0].tb); c.win = o[0][0]; c.run = o[1]?.[0]; c.done = true; return true; }
  byes(s); for (let r = 0; r < s.ro.length; r++) { const R = s.ro[r]; if (R.m.some(m => m.w == null)) return; if (r + 1 < s.ro.length) { const N = s.ro[r + 1]; if (N.m[0].h == null && N.m.every(m => m.h == null)) { const w = R.m.map(m => m.w); if (s.redraw) { const q = s.redraw === 'seed' && r === 0 ? s.pre.map((x, i) => [x, w[i]]) : pairUp(shuffle(w)); N.m.forEach((m, i) => { m.h = q[i][1]; m.a = q[i][0]; if (R.legs === 1) [m.h, m.a] = [m.a, m.h]; }); if (s.redraw === 'seed') s.redraw = r === 0 ? null : s.redraw; } else N.m.forEach((m, i) => { const a = w[i * 2], b = w[i * 2 + 1]; if (rnd() < .5) { m.h = a; m.a = b; } else { m.h = b; m.a = a; } }); return; } } }
  const F = s.ro[s.ro.length - 1].m[0]; c.win = F.w; c.run = F.w === F.h ? F.a : F.h; c.done = true; return true;
}
const pairUp = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
function byes(s) { if (s.k !== 'ko') return; for (const m of s.ro[0].m) if (m.w == null) { if (m.h != null && m.a == null) m.w = m.h; else if (m.a != null && m.h == null) m.w = m.a; } }
const NEXT = {
  // Coupes d'Europe : 1-8 exemptés, 9-24 en barrages
  euro(c, s) { const o = sortTb(s.gr[0].t, s.gr[0].tb).map(x => x[0]); const st = mkKO(Array.from({ length: 8 }, (_, i) => [o[23 - i], o[8 + i]]), c.kd, { legs: 2, neutral: false, first: 'Barrages' }); st.ro = []; const n = ['Barrages', 'Huitièmes', 'Quarts de finale', 'Demi-finales', 'Finale']; const size = [8, 8, 4, 2, 1]; size.forEach((z, i) => st.ro.push({ n: n[i], d: c.kd[i], legs: z === 1 ? 1 : 2, nt: z === 1, m: Array.from({ length: z }, (_, k) => i === 0 ? { h: o[23 - k], a: o[8 + k] } : { h: null, a: null }) })); st.redraw = 'seed'; st.pre = [7, 0, 3, 4, 1, 6, 2, 5].map(i => o[i]); c.rank = o; return st; },
  // Tournois : 2 premiers + meilleurs troisièmes
  tour(c, s) {
    const G = s.gr.map((g, i) => sortTb(g.t, g.tb).map((x, k) => ({ id: x[0], r: x[1], g: i, k }))); const need = c.ko; const cmp = (a, b) => b.r[6] - a.r[6] || (b.r[4] - b.r[5]) - (a.r[4] - a.r[5]) || b.r[4] - a.r[4]; const f = G.map(g => g[0]).sort(cmp), se = G.map(g => g[1]).sort(cmp), th = G.map(g => g[2]).filter(Boolean).sort(cmp).slice(0, Math.max(0, need - f.length - se.length)); const all = [...f, ...se, ...th].slice(0, need);
    const o = seedOrder(need).map(i => all[i]); const P = pairUp(o); for (let i = 0; i < P.length; i++) if (P[i][0].g === P[i][1].g) { for (let j = 0; j < P.length; j++) if (j !== i && P[j][1].g !== P[i][0].g && P[i][1].g !== P[j][0].g && Math.abs(P[j][1].k - P[i][1].k) <= 1) { [P[i][1], P[j][1]] = [P[j][1], P[i][1]]; break; } }
    return mkKO(P.map(p => p.map(x => x.id)), c.kd, { legs: c.legs || 1, neutral: c.legs !== 2 });
  },
};
export function cupBracket(ids, rate) { let n = 1; while (n < ids.length) n *= 2; const s = ids.slice().sort((a, b) => rate(b) - rate(a)); const o = seedOrder(n).map(i => s[i] ?? null); const p = pairUp(o); const half = p.length / 4 | 0; return half > 1 ? jitter(p) : p; }
function jitter(p) { // mélange des adversaires à l'intérieur des quarts de tableau
  const lows = p.map(x => x[1]); const nn = lows.map((v, i) => v == null ? -1 : i).filter(i => i >= 0); const sh = shuffle(nn.map(i => lows[i])); nn.forEach((i, k) => p[i][1] = sh[k]); const pb = shuffle(p.slice()); return pb; }
