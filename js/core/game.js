// État du jeu, calendrier et déroulement
import { D, ymd, clamp, rnd, rf, ri, pick, chance, shuffle, by, gauss, money, hash, avg, wpick, nice } from './util.js';
import { LEAGUES, RESERVES, TIERS, EURO_SLOTS, EURO_EXTRA, WORLD_EXTRA, NATIONS, NAT, TV } from './world.js';
import { makeSquad, makePlayer, numberSquad, ageYear, wageFor, refresh, st0, SQUAD_SHAPE, setNid, getNid, value, fname, pname, GROUP, natFor } from './players.js';
import { newTac, autoPick, bestForm, xiScore, takers } from './tactics.js';
import * as K from './comp.js';
import { quick } from './engine.js';

export let G = null; export const setG = g => { G = g; if (g) setNid(g.nid); _load = null; };
export const LG = Object.fromEntries(LEAGUES.map(l => [l.id, l]));
let _load = null;
export const P = id => G.P[id];
export const club = id => typeof id === 'string' && id.startsWith('N:') ? nation(id.slice(2)) : G.clubs[id];
export const team = club;
const NC = {}; export function nation(c) { const n = NAT[c]; return NC[c] ||= { id: 'N:' + c, n: n.name, code: c.replace('gb-', '').toUpperCase(), c1: n.c1, c2: n.c2, nat: c, r: n.r, isN: true, cap: 60000 }; }
export const me = () => G.club != null ? G.clubs[G.club] : null;
export const myNat = () => G.nt ? 'N:' + G.nt.code : null;
export const isMine = id => id != null && (id === G.club || id === myNat());
export const squad = c => { c = typeof c === 'object' ? c : club(c); if (c.isN) return natSquad(c.nat).ids.map(P).filter(Boolean); if (!c.sq) loadSquad(c); return c.sq.map(P).filter(Boolean); };
export const mySquad = () => squad(me());

function code3(n) { const s = n.normalize('NFD').replace(/[^A-Za-z ]/g, '').toUpperCase().split(' '); return s.length > 1 && s[s.length - 1].length > 2 ? s[0].slice(0, 2) + s[s.length - 1][0] : s[0].slice(0, 3); }
const PAT = ['uni', 'uni', 'rayures', 'moitie', 'bande', 'cerceaux', 'manches', 'chevron', 'ceinture'];
export function mkCrest(id, c1, c2) { const h = hash('cr' + id); return { s: h % 8, p: (h >>> 4) % 9, i: (h >>> 9) % 24, c1, c2, c3: '#ffffff' }; }
export function mkKits(id, c1, c2) { const h = hash('k' + id); const dark = '#14171c', pat = PAT[h % PAT.length]; const alt = ['#ffffff', '#111318', '#e9e4d4', '#1c2f4f', '#c9e265', '#f0762e'][(h >>> 5) % 6]; return [{ p: pat, c1, c2, sh: (h >>> 8) % 2 ? c1 : c2, so: c1 }, { p: PAT[(h >>> 11) % PAT.length], c1: c1.toLowerCase() === '#ffffff' ? c2 : '#ffffff', c2: c1.toLowerCase() === '#ffffff' ? '#ffffff' : c1, sh: c1.toLowerCase() === '#ffffff' ? c2 : '#ffffff', so: c1.toLowerCase() === '#ffffff' ? c2 : '#ffffff' }, { p: 'uni', c1: alt, c2: dark, sh: alt, so: alt }]; }
function mkClub(id, n, c1, c2, cap, nat, lg, r) { return { id, n, code: code3(n), c1, c2, cap, nat, lg, r: +r.toFixed(1), r0: +r.toFixed(1), sq: null, f: [], cr: mkCrest(n, c1, c2) }; }
export function loadSquad(c) { const s = makeSquad(c.r, c.nat); numberSquad(s); c.sq = s.map(p => { p.c = c.id; p.wage = wageFor(p); p.end = G.season + ri(1, 4); G.P[p.id] = p; return p.id; }); const L = c.lg && G.comps[c.lg]; if (L) backfill(c, L); G.nid = getNid(); return c.sq; }
// Attribue après coup buts et matchs à un effectif chargé en cours de saison
function backfill(c, L) { const row = L.sg[0].gr[0].tb[c.id]; if (!row || !row[0]) return; const ps = c.sq.map(P); for (let i = 0; i < row[0]; i++) for (const p of lineup(c)) { p.s.m++; p.s.rt += clamp(gauss(6.8, .5), 5, 9); } for (let g = 0; g < row[4]; g++) { const s = scorer(ps); s.s.g++; const a = assister(ps, s); if (a) a.s.as++; } }
export const loadLeague = id => { for (const t of G.comps[id].sg[0].gr[0].t) { const c = G.clubs[t]; if (!c.sq) loadSquad(c); } };
const lineup = c => { const ps = c.sq.map(P).filter(p => p && !p.inj); const need = { G: 1, D: 4, M: 3, A: 3 }; const o = []; for (const g in need) o.push(...ps.filter(p => GROUP[p.pos] === g).sort((a, b) => b.ovr + rnd() * 5 - a.ovr - rnd() * 5).slice(0, need[g])); return o; };
const scorer = ps => wpick(ps, p => ({ BU: 9, AG: 5, AD: 5, MOC: 4, MG: 2.5, MD: 2.5, MC: 1.8, MDC: .8, DC: .7, DG: .5, DD: .5, GB: 0 })[p.pos] * Math.pow(p.ovr / 70, 5) * (p.a[4] / 70));
const assister = (ps, s) => chance(.75) ? wpick(ps.filter(p => p !== s), p => ({ AG: 5, AD: 5, MOC: 6, MG: 5, MD: 5, MC: 3, DG: 2, DD: 2, BU: 2, MDC: 1.2, DC: .4, GB: .1 })[p.pos] * Math.pow(p.ovr / 70, 4)) : null;

/* ---------- Création ---------- */
export function newWorld(season = 2026, short = false) {
  setNid(1); G = { v: 1, mode: 'career', season, short, day: D(season, 7, 1), start: D(season, 7, 1), clubs: {}, P: {}, comps: {}, ns: {}, hist: [], nid: 1, club: null, nt: null, news: [], extra: [] }; _load = null; let id = 1;
  for (const l of LEAGUES) { const e = l.clubs.split('|'); const n = e.length; const lo = l.id.endsWith('1') ? l.rep - 15 : l.rep - 8, hi = l.id.endsWith('1') ? l.rep + (TIERS[l.code] ? 5 : 3) : l.rep + 2; l._ids = e.map((x, i) => { const [nm, a, b, cap] = x.split(':'); const t = i / (n - 1); const c = mkClub(id, nm, '#' + a, '#' + b, (+cap || 10) * 1000, l.code, l.id, hi - (hi - lo) * Math.pow(t, .72) + gauss(0, .7)); G.clubs[id] = c; return id++; }); }
  const ex = (s, k) => s.split('|').map(x => { const [n, nat, r] = x.split(':'); const h = hash(n), cols = ['#c8102e', '#1c4fa0', '#0a7a3c', '#111111', '#7a1530', '#ffd400', '#5b2a86', '#f47b20', '#1c9ad6']; const c1 = cols[h % 9]; let c2 = ['#ffffff', '#ffffff', '#111111', '#ffd400'][(h >>> 6) % 4]; if (c1 === c2) c2 = '#ffffff'; G.clubs[id] = mkClub(id, n, c1, c2, 20000 + (h % 30) * 1000, nat, null, +r); return id++; }); G.exE = ex(EURO_EXTRA); G.exW = ex(WORLD_EXTRA);
  return G;
}
export const S0 = y => { let d = D(y, 8, 14); while (ymd(d).w !== 6) d++; return d; };
const BRK = [3, 8, 13, 31], EUW = [4, 6, 9, 11, 14, 16, 22, 23], EUK = [[26, 27], [29, 30], [33, 34], [36, 37]], CUPW = [2, 5, 10, 15, 24, 32, 39], FREEW = [1, 7, 12, 17, 18, 20, 21, 25, 35, 38, 40, 0];
export function leagueDays(R, y, short) {
  const s = S0(y), sat = []; for (let i = 0; i <= 40; i++) if (!BRK.includes(i)) sat.push(s + 7 * i); if (R > sat.length) { const add = FREEW.slice(0, R - sat.length).map(i => s + 7 * i + 4); return [...sat, ...add].sort((a, b) => a - b); } const o = []; for (let i = 0; i < R; i++) o.push(sat[Math.round(i * (sat.length - 1) / (R - 1))]); return o;
}
export const rate = id => { const c = club(id); return c.isN ? c.r + (G.ns[c.nat]?.d || 0) : c.r; };
export function startSeason(prev) {
  const y = G.season, s = S0(y); G.comps = {}; G.start = D(y, 7, 1); const sh = G.short;
  for (const l of LEAGUES) { const t = l._ids && !prev ? l._ids : G.lt[l.id]; const R = (t.length - 1) * (sh ? 1 : 2); const ds = leagueDays(R + (t.length % 2 ? 2 : 0), y); G.comps[l.id] = { id: l.id, ty: 'league', n: l.name, nat: l.code, sg: [K.mkRR([t], r => ds[r], { dbl: !sh })], st: 0 }; for (const i of t) G.clubs[i].f = []; }
  G.lt = Object.fromEntries(LEAGUES.map(l => [l.id, G.comps[l.id].sg[0].gr[0].t.slice()]));
  const nats = [...new Set(LEAGUES.map(l => l.code))]; const W = i => s + 7 * i + 4;
  for (const n of nats) { const ids = LEAGUES.filter(l => l.code === n).flatMap(l => G.lt[l.id]); const br = K.cupBracket(ids, rate); const rr = Math.log2(br.length) + 1; const ds = CUPW.slice(7 - rr).map(i => [W(i)]); const c = G.comps['CUP_' + n] = { id: 'CUP_' + n, ty: 'cup', n: 'Coupe ' + ofNat(n), nat: n, sg: [K.mkKO(br, ds, { neutral: false })], st: 0 }; K.progress(c); }
  // Qualifiés continentaux
  const pos = lid => prev ? prev.rank[lid] : LEAGUES.find(l => l.id === lid)._ids.slice().sort((a, b) => rate(b) - rate(a) + gauss(0, 1.5)); const C = [[], [], []]; for (const [lid, sl] of Object.entries(EURO_SLOTS)) { const o = pos(lid); let k = 0; sl.forEach((n, q) => { for (let i = 0; i < n; i++) C[q].push(o[k++]); }); } const ex = G.exE.slice().sort((a, b) => rate(b) - rate(a)); let xi = 0; for (let q = 0; q < 3; q++) while (C[q].length < 36) { const v = xi < ex.length ? ex[xi++] : null; if (v == null) { const all = Object.keys(EURO_SLOTS).flatMap(l => pos(l).slice(sum3(EURO_SLOTS[l]))).filter(i => !C.flat().includes(i)); C[q].push(all.sort((a, b) => rate(b) - rate(a))[0]); } else C[q].push(v); }
  const kd = [...EUK.map(p => p.map(W)), [s + 7 * 41]]; ['Or', 'Argent', 'Bronze'].forEach((nm, q) => { const o = C[q].slice().sort((a, b) => rate(b) - rate(a)); const t = []; for (let i = 0; i < 9; i++) for (let p = 0; p < 4; p++) t.push(o[p * 9 + i]); G.comps['EU' + (q + 1)] = { id: 'EU' + (q + 1), ty: 'euro', n: 'Coupe d\'Europe ' + nm, tier: q, sg: [K.mkRR([t], r => W(EUW[r]) - (q ? (q === 1 ? -1 : -1) : 0), { rounds: 8 })], st: 0, next: 'euro', kd: kd.map(a => a.map((d, i) => a.length === 1 ? d - (q === 1 ? 3 : q === 2 ? 4 : 0) : d + (q ? 1 : 0))) }; });
  const exw = c => G.exW.filter(i => c.includes(NAT[G.clubs[i].nat]?.conf)); const cont = (id, n, ids, g, ko) => { const t = ids.sort((a, b) => rate(b) - rate(a)); const gr = Array.from({ length: g }, () => []); t.forEach((x, i) => { const r = Math.floor(i / g); gr[r % 2 ? g - 1 - i % g : i % g].push(x); }); const k = ko === 16 ? [EUK[1].map(W), EUK[2].map(W), EUK[3].map(W), [s + 7 * 41]] : [EUK[2].map(W), EUK[3].map(W), [s + 7 * 41]]; G.comps[id] = { id, ty: 'cont', n, sg: [K.mkRR(gr, r => W(EUW[r]), { dbl: true })], st: 0, next: 'tour', ko, legs: 2, kd: k }; };
  cont('AME', 'Coupe des Amériques', [...pos('BRA1').slice(0, 8), ...pos('ARG1').slice(0, 6), ...pos('MEX1').slice(0, 5), ...pos('USA1').slice(0, 5), ...exw(['SA', 'NA']).slice(0, 8)], 8, 16);
  cont('AFR', 'Coupe d\'Afrique des clubs', [...pos('MAR1').slice(0, 4), ...pos('ALG1').slice(0, 4), ...exw(['AF']).slice(0, 8)], 4, 8);
  cont('ASI', 'Coupe d\'Asie des clubs', [...pos('KSA1').slice(0, 5), ...pos('JPN1').slice(0, 4), ...exw(['AS', 'OC']).slice(0, 7)], 4, 8);
  // Supercoupes
  if (prev) for (const n of nats) { const a = prev.champ[TIERS[n]?.[0] || LEAGUES.find(l => l.code === n).id], cw = prev.cup[n]; const b = cw === a ? prev.rank[TIERS[n]?.[0] || LEAGUES.find(l => l.code === n).id][1] : cw; G.comps['SUP_' + n] = { id: 'SUP_' + n, ty: 'super', n: 'Supercoupe ' + ofNat(n), nat: n, sg: [K.mkKO([[a, b]], [[s - 7]])], st: 0 }; }
  if (G.nt) mkQual(); if (G.club != null) mkFriendlies(); G.sum = false; _load = null;
}
const sum3 = a => a[0] + a[1] + a[2];
function mkFriendlies() { const c = me(), s = S0(G.season); const pool = Object.values(G.clubs).filter(x => x.id !== c.id && x.lg && x.nat === c.nat && Math.abs(x.r - c.r) < 9); const ds = [s - 35, s - 28, s - 21, s - 14].filter(d => d > G.day); const ops = shuffle(pool.length > 5 ? pool : Object.values(G.clubs).filter(x => x.id !== c.id)).slice(0, ds.length); G.comps.AMI = { id: 'AMI', ty: 'friendly', n: 'Match amical', lbl: 'Amical', sg: [{ k: 'rr', gr: [{ t: [c.id, ...ops.map(o => o.id)], tb: {} }], rd: ds.map((d, i) => ({ d, r: i, m: [i % 2 ? [ops[i].id, c.id, null, null] : [c.id, ops[i].id, null, null]] })) }], st: 0 }; }
export function addFriendly(op, day, home = true) { const c = me(); G.comps.AMI ||= { id: 'AMI', ty: 'friendly', n: 'Match amical', lbl: 'Amical', sg: [{ k: 'rr', gr: [{ t: [c.id], tb: {} }], rd: [] }], st: 0 }; const A = G.comps.AMI; A.done = false; A.sg[0].rd.push({ d: day, r: A.sg[0].rd.length, m: [home ? [c.id, op, null, null] : [op, c.id, null, null]] }); A.sg[0].rd.sort((a, b) => a.d - b.d); }

/* ---------- Sélections ---------- */
/* « de France », « du Brésil », « des Pays-Bas » */
export const ofNat = c => { const n = NAT[c].name; return ['pt', 'br', 'mx', 'ma', 'jp'].includes(c) ? 'du ' + n : ['nl', 'us'].includes(c) ? 'des ' + n : /^[AEIOUÉ]/.test(n) ? "d'" + n : 'de ' + n; };
export const TOURS = {
  WC: { n: 'Coupe du Monde', g: 12, ko: 32, conf: { EU: 16, AF: 10, AS: 9, SA: 6, NA: 6, OC: 1 } },
  EURO: { n: 'Championnat d\'Europe', g: 6, ko: 16, conf: { EU: 24 } },
  AFR: { n: 'Coupe d\'Afrique', g: 6, ko: 16, conf: { AF: 24 } },
  SAM: { n: 'Coupe d\'Amérique', g: 4, ko: 8, conf: { SA: 10, NA: 6 } },
  ASI: { n: 'Coupe d\'Asie', g: 6, ko: 16, conf: { AS: 24 } },
  NAM: { n: 'Coupe d\'Amérique du Nord', g: 4, ko: 8, conf: { NA: 13, SA: 3 } },
  LDN: { n: 'Ligue des Nations', g: 4, ko: 8, conf: { EU: 16 } },
};
export const summerTours = y => ({ 3: ['LDN', 'AFR', 'ASI', 'NAM'], 0: ['EURO', 'SAM'], 1: ['CWC'], 2: ['WC'] })[y % 4];
export const tourFor = (y, conf) => summerTours(y).find(t => TOURS[t]?.conf[conf]);
export function mkTour(key, start, force = []) {
  const T = TOURS[key]; let ids = []; for (const [cf, n] of Object.entries(T.conf)) { const fc = force.filter(f => NAT[f].conf === cf); const o = NATIONS.filter(x => x.conf === cf && !fc.includes(x.code) && !(G.out || []).includes(x.code)).map(x => [x.code, x.r + gauss(0, 1.6)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); ids.push(...[...fc, ...o].slice(0, n)); }
  return tourComp('T_' + key, T.n, ids.map(c => 'N:' + c), T.g, T.ko, start);
}
function tourComp(id, n, ids, g, ko, start) {
  const o = ids.slice().sort((a, b) => rate(b) - rate(a)); const gr = Array.from({ length: g }, () => []); for (let p = 0; p * g < o.length; p++) { const pot = shuffle(o.slice(p * g, p * g + g)); if (p === 0) pot.sort((a, b) => rate(b) - rate(a)); pot.forEach((x, i) => { let k = i; const cf = q => NAT[club(q).nat]?.conf; if (p > 0 && club(x).isN && g > 6) { const free = gr.map((G2, j) => j).filter(j => gr[j].length === p); k = free.find(j => gr[j].filter(q => cf(q) === cf(x)).length < (cf(x) === 'EU' ? 2 : 1)) ?? free[0]; } gr[k].push(x); }); }
  const sp = Math.max(1, Math.ceil(g / 4)); const nK = Math.log2(ko) + 1, k0 = start + 3 * 4 + 2; return { id, ty: 'tour', n, nt: 1, sg: [K.mkRR(gr, (r, q) => start + r * 4 + Math.floor(q / 4) % sp)], st: 0, next: 'tour', ko, kd: Array.from({ length: nK }, (_, i) => [k0 + i * 3]) };
}
export function mkQual() {
  const code = G.nt.code, cf = NAT[code].conf, y = G.season + 1, key = tourFor(y, cf), s = S0(G.season); const pool = NATIONS.filter(n => n.code !== code && n.conf === cf).sort((a, b) => b.r - a.r); const top = pool.filter(n => n.r > NAT[code].r - 9), low = pool.filter(n => n.r <= NAT[code].r - 5); const t = [...new Set([pick(top.length ? top : pool), pick(low.length ? low : pool), pick(pool), ...shuffle(pool)])].slice(0, 3).map(n => 'N:' + n.code); const ds = BRK.slice(0, 3).flatMap(i => [s + 7 * i, s + 7 * i + 3]);
  G.comps.QUAL = { id: 'QUAL', ty: 'qual', n: key ? 'Qualifications · ' + TOURS[key].n : 'Matchs internationaux', sg: [K.mkRR([['N:' + code, ...t]], r => ds[r], { dbl: true })], st: 0, key };
  const fr = shuffle(NATIONS.filter(n => n.code !== code && n.r > 72)).slice(0, 2); G.comps.NAMI = { id: 'NAMI', ty: 'friendly', n: 'Amical international', lbl: 'Amical', sg: [{ k: 'rr', gr: [{ t: ['N:' + code, ...fr.map(f => 'N:' + f.code)], tb: {} }], rd: fr.map((f, i) => ({ d: s + 7 * 31 + i * 3, r: i, m: [['N:' + code, 'N:' + f.code, null, null]] })) }], st: 0 };
}
export const NEED = { G: 3, D: 8, M: 8, A: 7 };
export function natPool(code) { // vivier complet d'une sélection
  if (G.ns[code]) { const N = G.ns[code]; if (N.ids.some(i => !G.P[i])) { N.pool = N.pool.filter(i => G.P[i]); N.ids = N.ids.filter(i => G.P[i]); for (const g in NEED) while (N.ids.filter(i => GROUP[P(i).pos] === g).length < NEED[g]) { const c = N.pool.map(P).filter(p => GROUP[p.pos] === g && !N.ids.includes(p.id)).sort(by(p => p.ovr))[0]; if (!c) break; N.ids.push(c.id); N.num[c.id] = 27 + N.ids.length; } } return N; } const n = NAT[code]; const o = []; const seen = {}; for (const pos of [...SQUAD_SHAPE, 'BU', 'GB', 'DC', 'DG', 'DD', 'MDC', 'MC', 'MOC', 'AG', 'AD', 'BU', 'DC', 'MC']) { const k = seen[pos] = (seen[pos] || 0) + 1; const f = { DC: 2, MC: 2 }[pos] || 1; const back = k <= f ? 0 : k <= f + 1 ? 2.6 : k <= f + 2 ? 5 : 7.5; const p = makePlayer({ ovr: n.r - back + gauss(0, 1.8), pos, nat: code, age: clamp(Math.round(gauss(27, 3.4)), 18, 36) }); p.nt = code; o.push(p); }
  if (G.mode === 'career') { const real = Object.values(G.P).filter(p => p.nat === code && !p.nt && p.ovr > n.r - 8).sort(by(p => p.ovr)); for (const r of real) { const w = o.filter(p => p.nt && p.pos === r.pos).sort((a, b) => a.ovr - b.ovr)[0]; if (w && w.ovr < r.ovr) o[o.indexOf(w)] = r; } }
  for (const p of o) if (p.nt) G.P[p.id] = p; G.nid = getNid(); let ids = []; for (const g in NEED) ids.push(...o.filter(p => GROUP[p.pos] === g).sort(by(p => p.ovr)).slice(0, NEED[g]).map(p => p.id)); const N = G.ns[code] = { pool: o.map(p => p.id), ids }; const sq = ids.map(P); N.num = {}; const cl = sq.map(p => ({ pos: p.pos, ovr: p.ovr, num: 0, id: p.id })); numberSquad(cl); cl.forEach(p => N.num[p.id] = p.num); const t = newTac(bestForm(sq)); autoPick(t, sq); N.tac = t; return N;
}
export const natSquad = code => natPool(code);

/* ---------- Déroulement ---------- */
// Match de l'utilisateur prévu à une date
export function userMatchOn(d) { for (const c of Object.values(G.comps)) { for (const f of K.matchesOn(c, d)) { const i = K.refInfo(f); if (isMine(i.h) || isMine(i.a)) return Object.assign(f, { info: i }); } } return null; }
export function nextUser(from = G.day, max = 400) { let best = null; const chk = (f, d) => { if (d >= from && (!best || d < best.info.d)) { const i = K.refInfo(f); if (i.h != null && i.a != null && (isMine(i.h) || isMine(i.a)) && !i.s) best = Object.assign(f, { info: i }); } }; for (const c of Object.values(G.comps)) { if (c.done) continue; const s = c.sg[c.st]; if (!s) continue; if (s.k === 'rr') s.rd.forEach((R, r) => { if (R.d >= from) R.m.forEach((m, i) => { if (m[2] == null && (isMine(m[0]) || isMine(m[1]))) chk({ c, s, r, i, leg: 0 }, R.d); }); }); else s.ro.forEach((R, r) => R.m.forEach((m, i) => { if (m.h != null && m.a != null && m.w == null && (isMine(m.h) || isMine(m.a))) { const leg = m.s?.length || 0; if (leg < R.legs) chk({ c, s, r, i, leg }, R.d[leg]); } })); } return best; }
export function userFixtures() { // toutes les rencontres connues de l'utilisateur
  const o = []; for (const c of Object.values(G.comps)) c.sg.forEach(s => { if (s.k === 'rr') s.rd.forEach((R, r) => R.m.forEach((m, i) => { if (isMine(m[0]) || isMine(m[1])) o.push({ c, s, r, i, leg: 0 }); })); else s.ro.forEach((R, r) => R.m.forEach((m, i) => { if (m.h != null && m.a != null && (isMine(m.h) || isMine(m.a))) for (let l = 0; l < R.legs; l++) if (l === 0 || m.s?.length) o.push({ c, s, r, i, leg: l }); })); }); return o.map(f => Object.assign(f, { info: K.refInfo(f) })).sort((a, b) => a.info.d - b.info.d);
}
export function applyAI(f, res) { // statistiques des équipes gérées par l'ordinateur
  const i = f.info || K.refInfo(f);[[i.h, 0], [i.a, 1]].forEach(([id, k]) => { const c = club(id); if (c.isN) { const N = G.ns[c.nat]; if (N && !isMine(id)) goalsFor(N.ids.map(P).filter(Boolean), res.s[k], f, 1); return; } if (c.f && f.c.ty !== 'friendly') { const a = res.s[k], b = res.s[1 - k]; c.f.push(a > b ? 'V' : a < b ? 'D' : 'N'); if (c.f.length > 5) c.f.shift(); } if (c.sq && !isMine(id)) { const ps = lineup(c); for (const p of ps) { p.s.m++; const r = clamp(gauss(6.65 + (res.s[k] - res.s[1 - k]) * .18, .45), 4.5, 9.4); p.s.rt += r; if (p.pos === 'GB' && !res.s[1 - k]) p.s.cs++; if (chance(.11)) p.s.y++; } goalsFor(c.sq.map(P).filter(p => !p.inj), res.s[k], f); } });
}
function goalsFor(ps, n, f, nat) { for (let g = 0; g < n; g++) { const s = scorer(ps); if (!nat) s.s.g++; tally(f.c, s, 'g'); const a = assister(ps, s); if (a) { if (!nat) a.s.as++; tally(f.c, a, 'a'); } } }
export function tally(c, p, k, n = 1) { if (c.ty === 'friendly') return; c.sc ||= {}; const r = c.sc[p.id] ||= [0, 0]; r[k === 'g' ? 0 : 1] += n; }
export function simDay(d) { // joue tous les matchs restants du jour (sauf ceux de l'utilisateur)
  for (const c of Object.values(G.comps)) { const l = K.matchesOn(c, d); if (!l.length) continue; for (const f of l) { f.info = K.refInfo(f); if (isMine(f.info.h) || isMine(f.info.a)) continue; const r = K.simRef(f, rate); K.record(f, r); applyAI(f, r); } if (K.progress(c, d)) G.ended = [...(G.ended || []), c.id]; }
}
export function leagueOf(cid) { return G.clubs[cid]?.lg ? G.comps[G.clubs[cid].lg] : null; }
export function table(c, g = 0) { const s = c.sg[0]; return K.sortTb(s.gr[g].t, s.gr[g].tb); }
export function rankOf(cid) { const L = leagueOf(cid); return L ? table(L).findIndex(x => x[0] === cid) + 1 : 0; }
export function startSummer() { // compétitions de l'été
  const y = G.season + 1, st = D(y, 6, 3); G.sum = true; G.out = []; const force = []; if (G.nt && G.comps.QUAL) { const q = G.comps.QUAL, o = K.sortTb(q.sg[0].gr[0].t, q.sg[0].gr[0].tb).map(x => x[0]); const ok = o.indexOf(myNat()) < 2; if (ok) force.push(G.nt.code); else G.out.push(G.nt.code); G.nt.qual = ok; }
  for (const k of summerTours(y)) { if (k === 'CWC') { const E = ['EU1'].map(x => G.comps[x]); const eu = Object.keys(EURO_SLOTS).flatMap(l => table(G.comps[l]).slice(0, l.startsWith('ENG') || l.startsWith('ESP') ? 2 : 1).map(x => x[0])).slice(0, 12); const add = (l, n) => table(G.comps[l]).slice(0, n).map(x => x[0]); let t = [...new Set([E[0].win, ...eu])].filter(Boolean).slice(0, 12); t = [...t, ...add('BRA1', 4), ...add('ARG1', 2), ...add('MEX1', 2), ...add('USA1', 2), ...add('KSA1', 2), ...add('JPN1', 1), ...add('MAR1', 1), ...add('ALG1', 1), ...G.exW.slice().sort((a, b) => rate(b) - rate(a))]; t = [...new Set(t)].slice(0, 32); G.comps.T_CWC = tourComp('T_CWC', 'Coupe du Monde des clubs', t, 8, 16, st); } else G.comps['T_' + k] = mkTour(k, st, force.filter(f => TOURS[k].conf[NAT[f].conf])); }
}
/* ---------- Fin de saison ---------- */
export function endSeason() {
  const rank = {}, champ = {}, cup = {}; for (const l of LEAGUES) { rank[l.id] = table(G.comps[l.id]).map(x => x[0]); champ[l.id] = rank[l.id][0]; } for (const c of Object.values(G.comps)) if (c.ty === 'cup') cup[c.nat] = c.win; const H = { y: G.season, w: {} }; for (const c of Object.values(G.comps)) if (c.win != null && !['friendly', 'qual'].includes(c.ty)) H.w[c.id] = [c.n, c.win, c.run]; G.hist.unshift(H);
  const lt = Object.fromEntries(LEAGUES.map(l => [l.id, rank[l.id].slice()])); const moves = { up: [], down: [] };
  for (const n in TIERS) { const [a, b, c] = TIERS[n];[[a, b], [b, c]].forEach(([u, d]) => { const dn = rank[u].slice(-3), up = rank[d].slice(0, 3); lt[u] = [...lt[u].filter(x => !dn.includes(x)), ...up]; lt[d] = [...lt[d].filter(x => !up.includes(x)), ...dn]; up.forEach(i => { moves.up.push(i); G.clubs[i].r = Math.min(LG[u].rep - 8, G.clubs[i].r + 3.5); }); dn.forEach(i => { moves.down.push(i); G.clubs[i].r -= 2; }); }); }
  for (const lid in RESERVES) { const l = LG[lid]; const n = l.promo; const dn = rank[lid].slice(-n).filter(i => i !== G.club); for (const i of dn) { const c = G.clubs[i]; const used = new Set(Object.values(G.clubs).map(x => x.n)); const nm = RESERVES[lid].split(',').filter(x => !used.has(x)); moves.down.push(i); G.gone ||= {}; const back = (G.gone[lid] ||= []); let nid; if (nm.length && (chance(.5) || !back.length)) { nid = Math.max(...Object.keys(G.clubs).map(Number)) + 1; const h = hash(nm[0]), cs = ['#c8102e', '#1c4fa0', '#0a7a3c', '#111111', '#7a1530', '#f47b20']; G.clubs[nid] = mkClub(nid, nm[0], cs[h % 6], (h >>> 4) % 3 ? '#ffffff' : '#ffd400', 6000 + h % 9000, l.code, lid, l.rep - 12); } else if (back.length) { nid = back.shift(); G.clubs[nid].lg = lid; G.clubs[nid].r = Math.max(G.clubs[nid].r, l.rep - 11); } if (nid != null) { back.push(i); c.lg = null; lt[lid] = [...lt[lid].filter(x => x !== i), nid]; moves.up.push(nid); if (c.sq) { c.sq.forEach(p => delete G.P[p]); c.sq = null; } } } }
  for (const l in lt) for (const i of lt[l]) G.clubs[i].lg = l;
  // Évolution des clubs et des joueurs
  for (const c of Object.values(G.clubs)) { if (c.id === G.club) continue; const L = c.lg ? LG[c.lg] : null; c.r = +clamp(c.r + (c.r0 - c.r) * .22 + gauss(0, 1), 45, 92).toFixed(1); if (c.sq) refreshSquad(c); }
  for (const code in G.ns) { for (const id of G.ns[code].pool) if (P(id)?.nt) delete G.P[id]; } G.ns = {};
  G.lt = lt; G.season++; return { rank, champ, cup, moves };
}
function refreshSquad(c) { // vieillissement, retraites, départs et renforts des clubs IA
  let ps = c.sq.map(P).filter(Boolean); for (const p of ps) { arch(p); ageYear(p); } const out = ps.filter(p => p.age > 34 + rnd() * 3 || p.ovr < c.r - 16 && p.age > 22 || p.end <= G.season + 1 && chance(.3)); for (const p of out) delete G.P[p.id]; ps = ps.filter(p => !out.includes(p)); const cnt = {}; for (const x of SQUAD_SHAPE) cnt[x] = (cnt[x] || 0) + 1; for (const p of ps) cnt[p.pos] = (cnt[p.pos] || 0) - 1; for (const pos in cnt) while (cnt[pos]-- > 0 && ps.length < 27) { const top = Math.max(0, ...ps.filter(p => p.pos === pos).map(p => p.ovr)); const p = makePlayer({ ovr: top > c.r - 1 ? c.r - rf(3, 10) : c.r + rf(-2, 3), pos, nat: natFor(c.nat, c.r), age: top > c.r - 1 ? ri(17, 22) : undefined }); p.c = c.id; p.wage = wageFor(p); G.P[p.id] = p; ps.push(p); }
  const top = ps.slice().sort(by(p => p.ovr)).slice(0, 14); const d = c.r + 1.5 - avg(top, p => p.ovr); if (Math.abs(d) > 1.5) for (const p of ps) { p.a = p.a.map(v => +clamp(v + d * .5, 10, 98).toFixed(1)); refresh(p); } for (const p of ps) { if (p.end <= G.season + 1) p.end = G.season + 1 + ri(1, 4); p.wage = wageFor(p); } numberSquad(ps); c.sq = ps.map(p => p.id); G.nid = getNid();
}
export function arch(p) { if (p.s.m) p.hist.push([G.season, p.c != null ? club(p.c)?.n : '', p.s.m, p.s.g, p.s.as, +(p.s.rt / p.s.m).toFixed(2)]); if (p.hist.length > 12) p.hist.shift(); p.s = st0(); p.yc = 0; p.sus = 0; p.inj = 0; p.con = 100; }
export const aiTeam = id => { const c = club(id); if (c.isN) { const N = natSquad(c.nat); const ps = N.ids.map(P).filter(Boolean); const t = N.tac; if (!isMine(id)) autoPick(t, ps); ps.forEach(p => p.num2 = N.num[p.id]); return { id, n: c.n, code: c.code, players: ps, tac: t, coh: 80 }; } const ps = squad(c); c.tac ||= aiTac(ps, c); const t = JSON.parse(JSON.stringify(c.tac)); for (const p of ps) p.con = Math.max(p.con, 88); autoPick(t, ps); return { id, n: c.n, code: c.code, players: ps, tac: t, coh: 80 }; };
function aiTac(ps, c) { const t = newTac(bestForm(ps)); t.ment = wpick([1, 2, 3], i => [2, 5, 3][i - 1]); t.press = ri(0, 2); t.tempo = ri(0, 2); t.line = ri(0, 2); t.width = ri(0, 2); t.pass = ri(0, 2); t.focus = ri(0, 3); t.counter = chance(.4); t.trap = chance(.25); return t; }
export { K };
