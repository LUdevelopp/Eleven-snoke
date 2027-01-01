// Marché : enchères, négociations, ventes, prêts
import { clamp, rnd, rf, ri, pick, chance, shuffle, by, gauss, money, nice, sum, ymd, uid } from './util.js';
import { LEAGUES } from './world.js';
import * as g from './game.js';
import * as C from './club.js';
import { makePlayer, wageFor, value, fname, GROUP, numberSquad, SQUAD_SHAPE, natFor, POS } from './players.js';
const { P, club } = g;
export const windowOpen = (d = g.G.day) => { const t = ymd(d); return t.m === 7 || t.m === 8 || t.m === 1; };
export const windowText = () => { const t = ymd(g.G.day); return windowOpen() ? (t.m === 1 ? 'Mercato ouvert jusqu\'au 31 janvier' : 'Mercato ouvert jusqu\'au 31 août') : t.m > 8 ? 'Mercato fermé, réouverture le 1er janvier' : 'Mercato fermé, réouverture le 1er juillet'; };

/* Enchères : ouvertes toute l'année, joueurs libres */
export function refreshAuctions() { const m = C.my(), c = g.me(); if (m.aucD === g.G.day) return; m.aucD = g.G.day; const n = 4 + (m.fac.scout || 0); for (const l of m.auc) if (!l.kept) delete g.G.P[l.id]; m.auc = []; for (let i = 0; i < n; i++) m.auc.push(mkLot(c, i === 0 ? rf(2, 6) : gauss(-1, 3.5))); }
export function mkLot(c, up) { const age = wagePick(); const p = makePlayer({ ovr: clamp(c.r + up, 38, 93), age, nat: pick([c.nat, natFor(c.nat, 75), natFor(c.nat, 75)]) }); p.c = null; g.G.P[p.id] = p; const nr = ri(2, 5); return { id: p.id, bid: nice(p.val * rf(.32, .5)), by: null, rv: Array.from({ length: nr }, () => ({ n: pick(Object.values(g.G.clubs).filter(x => x.lg && Math.abs(x.r - c.r) < 14)).id, mx: p.val * clamp(gauss(.86, .24), .4, 1.55) })), n: 0, done: 0 }; }
const wagePick = () => clamp(Math.round(gauss(25, 3.8)), 18, 34);
export const nextBid = l => nice(l.bid * (l.by == null ? 1 : 1.08) + 5000);
export function rivalBid(l) { const nx = nextBid(l); const r = l.rv.filter(x => x.mx >= nx && x.n !== l.by); if (!r.length) return null; if (!chance(.86)) return null; const w = pick(r); l.bid = nx; l.by = w.n; l.n++; return w; }
export function myBid(l) { const nx = nextBid(l), m = C.my(); if (m.bud < nx) return 'Budget insuffisant'; if (g.me().sq.length >= 32) return 'Effectif complet (32 joueurs)'; l.bid = nx; l.by = g.G.club; l.n++; C.mis('b'); return null; }
export function closeLot(l) { l.done = 1; if (l.by !== g.G.club) return false; l.kept = 1; C.pay(-l.bid, 'Transferts'); const p = P(l.id); join(p, ri(2, 4), wageFor(p)); C.ach('auc'); return true; }
export function join(p, years, wage) { const c = g.me(); p.c = c.id; p.end = g.G.season + years; p.wage = wage; p.num = 0; p.mor = clamp(p.mor + 8, 0, 100); p.con = Math.max(p.con, 80); p.new = g.G.day; c.sq.push(p.id); numberSquad(g.mySquad()); C.fixTac(); }
export function leave(p, to) { const c = g.me(); if (!p || p.c !== c.id || !c.sq.includes(p.id)) return; c.sq = c.sq.filter(i => i !== p.id); C.my().list = C.my().list.filter(x => x.id !== p.id); if (to != null && club(to)?.sq) { p.c = to; p.num = 0; club(to).sq.push(p.id); p.end = g.G.season + 3; numberSquad(g.squad(to)); } else delete g.G.P[p.id]; for (const t of C.my().tacs) C.fixTac(t); }

/* Négociation */
export function askPrice(p) { const c = club(p.c); if (!c) return 0; const key = g.squad(c).slice().sort(by(x => x.ovr)).findIndex(x => x.id === p.id); const k = key < 3 ? 1.65 : key < 8 ? 1.35 : key < 14 ? 1.12 : .92; const yr = p.end - g.G.season; return nice(p.val * k * (yr <= 1 ? .72 : yr >= 4 ? 1.12 : 1) * (1 - C.sk('nego') * .025)); }
export function offerClub(p, v) { const a = askPrice(p) * (p._h ||= rf(.93, 1.07)); if (v >= a) return { ok: 1 }; const r = v / a; return { ok: 0, mood: r > .9 ? 2 : r > .75 ? 1 : 0, hint: r > .72 ? nice(a * rf(.99, 1.04)) : null }; }
export function wantsJoin(p) { const me = g.me(), o = p.c != null ? club(p.c) : null; const d = p.ovr - me.r; let s = 1 - clamp((d - 5) * .11, 0, 1); if (o && o.r > me.r + 9) s -= .45; if (!o) s += .15; return clamp(s + C.my().fans / 600, 0, 1); }
export function wageAsk(p) { const w = wageFor(p); const s = wantsJoin(p); return nice(Math.max(w, p.wage * .95) * (1.22 - s * .22) * (1 - C.sk('nego') * .02)); }
export function offerPlayer(p, w, y) { if (wantsJoin(p) < .32) return { ok: 0, no: 1 }; const a = wageAsk(p) * (y >= 4 && p.age > 30 ? .95 : y <= 1 ? 1.1 : 1); return w >= a * .985 ? { ok: 1 } : { ok: 0, ask: a, mood: w / a > .88 ? 1 : 0 }; }
export function signFrom(p, fee, w, y) { const o = club(p.c); C.pay(-fee, 'Transferts'); if (o?.sq) { o.sq = o.sq.filter(i => i !== p.id); refillAI(o, p.pos, p.ovr); } join(p, y, w); if (fee >= 3e7) C.ach('buy'); (g.G.mv ||= []).unshift({ d: g.G.day, n: fname(p), a: o?.n || 'Libre', b: g.me().n, v: fee, m: 1 }); }
export function refillAI(c, pos, o) { const p = makePlayer({ ovr: clamp(o + rf(-5, 1), 35, 95), pos, nat: natFor(c.nat, c.r) }); p.c = c.id; p.wage = wageFor(p); p.end = g.G.season + ri(1, 4); g.G.P[p.id] = p; c.sq.push(p.id); numberSquad(g.squad(c)); }
export function renew(p, w, y) { const a = nice(wageFor(p) * (p.mor < 45 ? 1.18 : p.mor > 80 ? .97 : 1.04) * (1 - C.sk('nego') * .02)); if (w >= a * .985) { p.wage = w; p.end = g.G.season + y; p.mor = clamp(p.mor + 6, 0, 100); return { ok: 1 }; } return { ok: 0, ask: a }; }
export const renewAsk = p => nice(wageFor(p) * (p.mor < 45 ? 1.18 : p.mor > 80 ? .97 : 1.04) * (1 - C.sk('nego') * .02));
export function release(p) { const c = nice(p.wage * 5); C.pay(-c, 'Ruptures'); leave(p); }
/* Ventes */
export function listP(p, v) { const m = C.my(); m.list = m.list.filter(x => x.id !== p.id); m.list.push({ id: p.id, v, d: g.G.day, of: [] }); }
export function dailyMarket() {
  const G = g.G, m = C.my(), op = windowOpen(); refreshAuctions(); for (const l of m.list) { const p = P(l.id); if (!p) continue; l.of = l.of.filter(o => o.x > G.day); if (!op) continue; const r = l.v / p.val; const pr = clamp(.3 * Math.pow(1.35 / r, 2.6), .01, .5); if (l.of.length < 4 && chance(pr)) { const b = buyer(p); if (b) { const v = nice(Math.min(l.v, p.val * rf(.82, 1.2))); l.of.push({ c: b.id, v, x: G.day + 5 }); C.mail('tag', 'Offre reçue', `${b.n} propose ${money(v)} pour ${fname(p)}.`, { of: { p: p.id, c: b.id, v }, pid: p.id }); } } }
  if (op && chance(.045)) { const c = g.mySquad().filter(p => !m.list.some(l => l.id === p.id) && p.ovr > g.me().r - 3 && !p.loan && p.new == null); if (c.length) { const p = pick(c), b = buyer(p, 3); if (b) { const v = nice(p.val * rf(1.05, 1.6)); C.mail('tag', 'Offre pour un titulaire', `${b.n} veut ${fname(p)} et propose ${money(v)}.`, { of: { p: p.id, c: b.id, v }, pid: p.id }); } } }
  if (op && chance(.5)) aiMove();
}
function buyer(p, up = 0) { const l = Object.values(g.G.clubs).filter(c => c.lg && c.id !== g.G.club && c.r > p.ovr - 9 + up && c.r < p.ovr + 8); return l.length ? pick(l) : null; }
export function sell(o) { const p = P(o.p); if (!p || p.c !== g.G.club) return false; if (g.me().sq.length <= 16) return null; C.pay(o.v, 'Transferts'); if (o.v >= 2e7) C.ach('sell'); (g.G.mv ||= []).unshift({ d: g.G.day, n: fname(p), a: g.me().n, b: club(o.c).n, v: o.v, m: 1 }); leave(p, o.c); return true; }
function aiMove() { const L = Object.values(g.G.clubs).filter(c => c.sq && c.id !== g.G.club && c.lg); if (L.length < 4) return; const a = pick(L), ps = g.squad(a); const p = pick(ps.slice().sort(by(x => x.ovr)).slice(3, 18)); const T = L.filter(c => c !== a && c.r > p.ovr - 6 && c.r < p.ovr + 7 && c.sq.length < 29); if (!T.length || a.sq.length < 21) return; const b = pick(T); a.sq = a.sq.filter(i => i !== p.id); refillAI(a, p.pos, p.ovr); b.sq.push(p.id); p.c = b.id; p.num = 0; p.end = g.G.season + ri(2, 4); numberSquad(g.squad(b)); const v = nice(p.val * rf(.85, 1.3)); (g.G.mv ||= []).unshift({ d: g.G.day, n: fname(p), a: a.n, b: b.n, v }); if (g.G.mv.length > 40) g.G.mv.length = 40; if (v > 2.5e7) C.mail('arrow-left-right', 'Transfert', `${fname(p)} quitte ${a.n} pour ${b.n} (${money(v)}).`); }
/* Prêts */
export function loanOut(p) { const l = Object.values(g.G.clubs).filter(c => c.lg && c.r < p.ovr + 4 && c.r > p.ovr - 6 && c.id !== g.G.club); const b = l.length ? pick(l) : null; if (!b) return null; p.loan = b.id; (g.G.lo ||= []).push({ id: p.id, to: b.id }); C.my().list = C.my().list.filter(x => x.id !== p.id); p.wage0 = p.wage; for (const t of C.my().tacs) C.fixTac(t); return b; }
export function loanIn(p) { const o = club(p.c); o.sq = o.sq.filter(i => i !== p.id); (g.G.lo ||= []).push({ id: p.id, in: 1, from: o.id }); const e = p.end; join(p, 1, nice(p.wage * .7)); p.end = Math.max(e, g.G.season + 1); p.lin = o.id; }
export const canLoan = p => { const o = club(p.c); return o && g.squad(o).slice().sort(by(x => x.ovr)).findIndex(x => x.id === p.id) > 12 && wantsJoin(p) > .5; };
/* Recherche */
export function search(f) { let ids; if (f.lg === 'free') ids = null; else { const L = f.lg === 'all' ? LEAGUES.map(l => l.id).filter(id => g.G.comps[id].sg[0].gr[0].t.some(t => g.G.clubs[t].sq)) : [f.lg]; if (f.lg !== 'all') g.loadLeague(f.lg); ids = L.flatMap(id => g.G.comps[id].sg[0].gr[0].t).filter(t => t !== g.G.club && g.G.clubs[t].sq).flatMap(t => g.G.clubs[t].sq); } let ps = ids.map(P).filter(Boolean); const q = (f.q || '').toLowerCase(); ps = ps.filter(p => (!f.pos || p.pos === f.pos || p.alt.includes(f.pos)) && p.age >= (f.a0 || 15) && p.age <= (f.a1 || 40) && p.ovr >= (f.o0 || 0) && p.val <= (f.v1 || 1e12) && (!f.nat || p.nat === f.nat) && (!q || fname(p).toLowerCase().includes(q))); const S = { ovr: p => p.ovr, val: p => p.val, pot: p => seen(p), age: p => -p.age, cheap: p => p.ovr * 2 - Math.log(p.val) * 6 }[f.s || 'ovr']; return ps.sort(by(S)); }
// Potentiel estimé par la cellule de recrutement
export function seen(p) { const m = C.my(); if (!m) return p.pot; const er = Math.max(0, 9 - (m.fac.scout || 0) - C.stf('rec') * .9); return p.c === g.G.club ? p.pot : clamp(p.pot + ((p.id * 7919 % 100) / 50 - 1) * er, p.ovr, 97); }
