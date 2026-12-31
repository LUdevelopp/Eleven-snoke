// Déroulement jour par jour et liaison avec les matchs
import { D, ymd, clamp, rnd, rf, ri, pick, chance, shuffle, by, gauss, avg, money, nice } from './util.js';
import { NATIONS, NAT, LEAGUES } from './world.js';
import * as g from './game.js'; import * as C from './club.js'; import * as M from './market.js'; import * as K from './comp.js';
import { newTac, autoPick, bestForm, takers } from './tactics.js'; import { fname, GROUP, numberSquad } from './players.js';

export function newCareer({ mgr, club, custom, nat, dif = 1, short = false }) {
  g.newWorld(2026, short); const G = g.G; G.dif = dif; G.fu = 25; G.mgr = { xp: 0, lvl: 1, pt: 1, sk: {}, rep: 30, ...mgr }; G.inbox = []; G.set = {};
  let cid = club; if (custom) { cid = +club; const c = G.clubs[cid]; Object.assign(c, { n: custom.n, code: custom.code, c1: custom.c1, c2: custom.c2, cr: custom.cr, kits: custom.kits, sta: custom.sta, own: 1 }); }
  if (nat) G.nt = { code: nat }; g.startSeason(); C.initClub(cid); G.mgr.rep = clamp(Math.round((G.clubs[cid].r - 50) * 1.6), 5, 70); const c = g.me();
  C.mail('handshake', 'Bienvenue à ' + c.n, `La direction vous confie l'équipe. Objectif : ${G.obj.n.toLowerCase()}. Budget : ${money(C.my().bud)}.`, { go: 'equipe' }); M.refreshAuctions(); return G;
}
export function newTournament({ mgr, key, nat, dif = 1 }) {
  g.newWorld(2026); const G = g.G; G.mode = 'tour'; G.dif = dif; G.fu = 0; G.mgr = { xp: 0, lvl: 1, sk: {}, rep: 60, ...mgr }; G.inbox = []; G.nt = { code: nat }; G.tkey = key; G.day = D(2026, 6, 1); G.start = G.day; const st = D(2026, 6, 11); G.comps = {};
  const fr = shuffle(NATIONS.filter(n => n.code !== nat && Math.abs(n.r - NAT[nat].r) < 12)).slice(0, 2); G.comps.NAMI = { id: 'NAMI', ty: 'friendly', n: 'Match de préparation', lbl: 'Préparation', sg: [{ k: 'rr', gr: [{ t: ['N:' + nat, ...fr.map(f => 'N:' + f.code)], tb: {} }], rd: fr.map((f, i) => ({ d: st - 8 + i * 4, r: i, m: [['N:' + nat, 'N:' + f.code, null, null]] })) }], st: 0 }; G.comps['T_' + key] = g.mkTour(key, st, [nat]); g.natPool(nat); return G;
}
export const tourComp = () => g.G.comps['T_' + g.G.tkey];
const WEA = { 12: [3, 2, 2, 1], 1: [3, 2, 2, 1], 2: [4, 3, 1, 1], 3: [5, 3, 0, 1], 11: [4, 3, 0, 2], 10: [5, 3, 0, 1], 9: [7, 2, 0, 0], 4: [6, 3, 0, 0], 5: [8, 2, 0, 0], 6: [9, 1, 0, 0], 7: [9, 1, 0, 0], 8: [9, 1, 0, 0] };
export function weatherOn(d) { const w = WEA[ymd(d).m], r = ((d * 7919) % 97) / 97 * (w[0] + w[1] + w[2] + w[3]); return r < w[0] ? 'clear' : r < w[0] + w[1] ? 'rain' : r < w[0] + w[1] + w[2] ? 'snow' : 'fog'; }
export const isNight = f => { const w = ymd(f.info.d).w; return w >= 1 && w <= 5 || (f.info.d % 3 === 0); };
// Composition de l'utilisateur pour une rencontre donnée
export const sideTac = f => g.isMine(f.info.h) || g.isMine(f.info.a) ? (isNat(f) ? g.natPool(g.G.nt.code).tac : C.tac()) : null;
export const isNat = f => typeof f.info.h === 'string';
export const userSide = f => g.isMine(f.info.h) ? 0 : 1;
export function setup(f) {
  const i = f.info, us = userSide(f), nat = isNat(f); const mine = id => { const c = g.club(id); if (nat) { const N = g.natPool(c.nat), ps = N.ids.map(g.P); fixNat(N); return { id, n: c.n, code: c.code, players: ps, tac: JSON.parse(JSON.stringify(N.tac)), coh: 80, user: true, auto: true }; } C.fixTac(); return { id, n: c.n, code: c.code, players: g.mySquad(), tac: JSON.parse(JSON.stringify(C.tac())), coh: C.coh() + 0, user: true, auto: true }; };
  const T = [i.h, i.a].map((id, k) => k === us ? mine(id) : g.aiTeam(id)); const opp = T[1 - us]; opp.boost = [-2.5, 0, 1.8][g.G.dif ?? 1]; const crowd = !nat && us === 0 && !i.neutral ? C.attend({ ...i, comp: f.c.id }) : Math.round((g.club(i.h).cap || 30000) * (i.neutral ? .97 : rf(.72, .98)) * (f.c.ty === 'friendly' ? .5 : 1)); return { home: T[0], away: T[1], neutral: i.neutral, ko: i.ko, agg: i.agg, crowd, weather: weatherOn(i.d), comp: f.c.n };
}
export function fixNat(N) { const ps = N.ids.map(g.P).filter(Boolean), t = N.tac, m = new Map(ps.map(p => [p.id, p])); const ok = id => { const p = m.get(id); return p && !p.inj && !(p.sus > 0); }; if (!t.xi.every(ok)) autoPick(t, ps); t.bench = ps.filter(p => ok(p.id) && !t.xi.includes(p.id)).sort(by(p => p.ovr)).map(p => p.id); takers(t, m); }
export function finishMatch(f, m) {
  const G = g.G, res = m.result(), i = f.info; K.record(f, res); const us = userSide(f), nat = isNat(f); let rep = { inc: [], fu: 0 };
  if (!nat) rep = C.afterClub(f, m, us); else { const N = g.natPool(G.nt.code), w = m.winner(); const R = G.nt.rec ||= { w: 0, d: 0, l: 0 }; if (f.c.ty !== 'friendly') { R[w === us ? 'w' : w < 0 ? 'd' : 'l']++; G.nt.f = [...(G.nt.f || []), w === us ? 'V' : w < 0 ? 'N' : 'D'].slice(-5); } for (const r of m.T[us].used) { const p = g.P(r.id); if (!p) continue; if (p.nt) { p.con = r.con; p.s.m++; p.s.rt += r.rt; } else p.con = Math.min(p.con, r.con + 12); if (r.g) { p.s.g += p.nt ? r.g : 0; g.tally(f.c, p, 'g', r.g); } if (r.as) g.tally(f.c, p, 'a', r.as); if (r.inj && chance(.7)) { C.hurt(p, 'en sélection'); if (p.nt) p.inj = Math.min(p.inj, 20); } } for (const id of N.ids) { const p = g.P(id), r = m.T[us].used.find(x => x.id === id); if (p?.sus > 0 && !r) p.sus--; if (r?.r) p.sus = 1; if (p) p.mor = clamp(p.mor + (w === us ? 4 : w < 0 ? 0 : -3), 10, 100); } if (w === us && f.c.ty !== 'friendly') { rep.fu = 2; G.fu += 2; C.xp(20); if (m.penScore) C.ach('so'); } }
  const o = m.T[1 - us], O = g.club(us ? i.h : i.a); if (f.c.ty !== 'friendly') { if (O.f) { const w = m.winner(); O.f.push(w === 1 - us ? 'V' : w < 0 ? 'N' : 'D'); if (O.f.length > 5) O.f.shift(); } for (const r of o.used) { const p = g.P(r.id); if (!p) continue; if (!nat) { p.s.m++; p.s.g += r.g; p.s.as += r.as; p.s.rt += r.rt; p.s.y += r.y; } if (r.g) g.tally(f.c, p, 'g', r.g); if (r.as) g.tally(f.c, p, 'a', r.as); } }
  if (K.progress(f.c, G.day) && g.isMine(f.c.win) && !['friendly', 'qual'].includes(f.c.ty)) { rep.cup = f.c.n; if (G.mode === 'tour' && f.c.id === 'T_WC') C.ach('world'); if (f.c.id === 'T_WC') C.ach('world'); G.fu += 15; if (!nat) { const v = { cup: 2.5e6, euro: [2.4e7, 1e7, 5e6][f.c.tier || 0], cont: 6e6, super: 1.2e6, tour: 3e7 }[f.c.ty]; if (v) { C.pay(v, 'Primes'); rep.inc.push(['Prime de vainqueur', v]); } } } return rep;
}
// Un jour. Renvoie un évènement ou null.
export function step() {
  const G = g.G; if (G.dd !== G.day) {
    G.dd = G.day; const t = ymd(G.day); G.ended = [];
    if (G.mode === 'career') {
      if (t.m === 6 && t.d === 3 && !G.sum) { g.startSummer(); if (G.nt) C.mail('globe', G.nt.qual ? 'Qualifiés' : 'Pas de tournoi cet été', G.nt.qual && g.tourFor(G.season + 1, NAT[G.nt.code].conf) ? `${NAT[G.nt.code].name} participe : ${g.TOURS[g.tourFor(G.season + 1, NAT[G.nt.code].conf)].n}.` : 'Votre sélection regardera la compétition à la télévision.', { go: 'mondial' }); }
      C.daily(); M.dailyMarket(); if (t.w === 1) { const s = g.mySquad().map(p => p.ovr).sort((a, b) => b - a).slice(0, 11); g.me().r = +(avg(s) - 1.3).toFixed(1); }
      if ((t.m === 1 && t.d === 6) || (t.m === 5 && t.d === 2)) { const e = g.mySquad().filter(p => p.end <= G.season + 1); if (e.length) C.mail('pencil', 'Contrats à prolonger', `${e.length} joueur${e.length > 1 ? 's' : ''} en fin de contrat cet été.`, { go: 'contrats' }); }
      if (C.my().conf <= 3 && G.dif > 0 && !G.sack && C.my().rec.w + C.my().rec.d + C.my().rec.l > 9) { G.sack = 1; return { k: 'sacked' }; }
      if (!G.nt && !G.ntO && t.d === 20 && [8, 9].includes(t.m) && G.mgr.rep > 45) { const c = NATIONS.filter(n => Math.abs(n.r - (56 + G.mgr.rep * .32)) < 4); if (c.length) { G.ntO = 1; const n = pick(c); C.mail('flag', 'Une sélection vous appelle', `${n.name} cherche son sélectionneur. Le poste se cumule avec votre club.`, { nt: n.code }); } }
    } else for (const id of g.natPool(G.nt.code).ids) { const p = g.P(id); p.con = Math.min(100, p.con + 9); if (p.inj) p.inj--; }
  }
  const f = g.userMatchOn(G.day); if (f) return { k: 'match', f, setup: () => setup(f) };
  g.simDay(G.day); G.day++;
  if (G.mode === 'tour') { const c = tourComp(); if (c.done) return { k: 'tourend', c }; return null; }
  if (G.day >= D(G.season + 1, 7, 1)) return { k: 'season', res: rollover() }; return null;
}
export function rollover() { const G = g.G; const r = g.endSeason(); const out = C.seasonEnd(r); G.ntO = 0; G.nid = G.nid; g.startSeason(r); const c = g.me(); g.loadLeague(c.lg); C.setObj(); C.my().ticket ||= C.fairTicket(); if (G.nt) G.nt.qual = null; out.champs = Object.entries(G.hist[0].w).filter(([k]) => /1$|^T_|^EU/.test(k)).map(([k, v]) => [v[0], v[1]]); out.jobs = jobs(false); return out; }
export function advanceTo(max = 500) { for (let i = 0; i < max; i++) { const r = step(); if (r) return r; } return { k: 'none' }; }
// Changement de club
export function jobs(fired) { const G = g.G, c = g.me(), rep = G.mgr.rep; const t = 50 + rep * .42; return shuffle(Object.values(G.clubs).filter(x => x.lg && x.id !== c.id && x.r < (fired ? Math.min(t, c.r + 1) : t + 3) && x.r > (fired ? c.r - 12 : Math.max(c.r + 2, t - 9)))).slice(0, fired ? 5 : 3).map(x => x.id); }
export function takeJob(id) { const G = g.G, o = g.me(), m = C.my(); for (const i of m.yth) delete G.P[i]; for (const l of m.auc) if (!l.kept) delete G.P[l.id]; G.tro = m.tro; o.cap ||= 10000; for (const x of g.mySquad()) { x.loan = 0; x.ind = null; } G.lo = []; delete o.tac; G.sack = 0; C.initClub(id); const s = g.S0(G.season); delete G.comps.AMI; M.refreshAuctions(); C.mail('briefcase', 'Nouveau départ', `Vous voilà à ${g.me().n}. Objectif : ${G.obj.n.toLowerCase()}.`, { go: 'equipe' }); }
