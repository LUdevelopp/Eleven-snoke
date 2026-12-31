// Joueurs : génération, notes, évolution, valeur
import { rnd, rf, ri, pick, chance, gauss, clamp, wpick, nice, hash } from './util.js';
import { NAMES, NAT, ABROAD } from './world.js';

export const POS = ['GB', 'DG', 'DC', 'DD', 'MDC', 'MG', 'MC', 'MD', 'MOC', 'AG', 'AD', 'BU'];
export const POS_NAME = { GB: 'Gardien', DG: 'Latéral gauche', DC: 'Défenseur central', DD: 'Latéral droit', MDC: 'Milieu défensif', MG: 'Milieu gauche', MC: 'Milieu central', MD: 'Milieu droit', MOC: 'Meneur de jeu', AG: 'Ailier gauche', AD: 'Ailier droit', BU: 'Buteur' };
export const GROUP = { GB: 'G', DG: 'D', DC: 'D', DD: 'D', MDC: 'M', MG: 'M', MC: 'M', MD: 'M', MOC: 'M', AG: 'A', AD: 'A', BU: 'A' };
export const GROUP_NAME = { G: 'Gardiens', D: 'Défenseurs', M: 'Milieux', A: 'Attaquants' };
export const ATT = ['Passe', 'Dribble', 'Centre', 'Frappe', 'Finition', 'Tête', 'Tacle', 'Marquage', 'Placement', 'Créativité', 'Sang-froid', 'Vitesse', 'Endurance', 'Force', 'Agressivité'];
export const ATT_GK = ['Relance', 'Réflexes', 'Sorties', 'Détente', 'Face-à-face', 'Jeu aérien', 'Prise de balle', 'Organisation', 'Placement', 'Anticipation', 'Sang-froid', 'Vitesse', 'Endurance', 'Force', 'Agressivité'];
export const ATT_G = { 'Attaque': [1, 2, 3, 4, 9], 'Défense': [5, 6, 7, 8, 0], 'Physique & mental': [10, 11, 12, 13, 14] };
// poids par poste, dans l'ordre d'ATT
const W = {
  GB: [2, 5, 3, 4, 4, 3, 4, 3, 5, 3, 3, 1, 1, 1, 0],
  DG: [3, 2, 4, 0, 0, 1, 4, 4, 3, 1, 1, 4, 4, 1, 1], DD: [3, 2, 4, 0, 0, 1, 4, 4, 3, 1, 1, 4, 4, 1, 1],
  DC: [2, 0, 0, 0, 0, 4, 5, 5, 5, 0, 2, 2, 1, 4, 2],
  MDC: [4, 1, 0, 1, 0, 2, 5, 3, 5, 2, 2, 1, 3, 3, 2],
  MC: [5, 3, 0, 2, 1, 1, 2, 1, 3, 5, 2, 1, 4, 1, 1],
  MG: [3, 4, 5, 1, 1, 0, 1, 1, 2, 3, 1, 4, 4, 0, 0], MD: [3, 4, 5, 1, 1, 0, 1, 1, 2, 3, 1, 4, 4, 0, 0],
  MOC: [5, 5, 1, 3, 2, 0, 0, 0, 2, 5, 3, 2, 2, 0, 0],
  AG: [2, 5, 4, 3, 3, 0, 0, 0, 2, 3, 2, 5, 2, 0, 0], AD: [2, 5, 4, 3, 3, 0, 0, 0, 2, 3, 2, 5, 2, 0, 0],
  BU: [1, 3, 0, 4, 5, 4, 0, 0, 4, 1, 4, 3, 1, 3, 1],
};
const WS = Object.fromEntries(Object.entries(W).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0)]));
export const attWeights = pos => W[pos];
export function calcOvr(a, pos) { const w = W[pos]; let s = 0; for (let i = 0; i < 15; i++) s += a[i] * w[i]; return s / WS[pos]; }
// Affinité d'un joueur pour un poste : 1 = naturel
const NEAR = { DG: { MG: .9, DC: .86, AG: .82, DD: .85 }, DD: { MD: .9, DC: .86, AD: .82, DG: .85 }, DC: { MDC: .9, DG: .84, DD: .84 }, MDC: { MC: .94, DC: .9 }, MC: { MDC: .94, MOC: .94, MG: .87, MD: .87 }, MG: { AG: .96, DG: .88, MC: .88, MD: .92 }, MD: { AD: .96, DD: .88, MC: .88, MG: .92 }, MOC: { MC: .94, AG: .9, AD: .9, BU: .87 }, AG: { MG: .96, AD: .95, BU: .89, MOC: .9 }, AD: { MD: .96, AG: .95, BU: .89, MOC: .9 }, BU: { AG: .88, AD: .88, MOC: .87 }, GB: {} };
export function posFit(p, slot) { if (p.pos === slot || p.alt?.includes(slot)) return 1; if (p.pos === 'GB' || slot === 'GB') return .35; let b = NEAR[p.pos]?.[slot] || .74; for (const a of p.alt || []) b = Math.max(b, (NEAR[a]?.[slot] || .74) * .99); return b; }
export const fitOvr = (p, slot) => p.ovr * posFit(p, slot);

export const TRAITS = {
  cf: { n: 'Maître des coups francs', d: 'Coups francs directs bien plus dangereux', g: 'MA', i: 'crosshair' },
  pen: { n: 'Spécialiste des penaltys', d: 'Presque infaillible sur penalty', g: 'MA', i: 'target' },
  air: { n: 'Roi des airs', d: 'Domine les duels de la tête', g: 'DA', i: 'arrow-up' },
  dri: { n: 'Dribbleur', d: 'Élimine son vis-à-vis plus souvent', g: 'MA', i: 'zap' },
  las: { n: 'Passe laser', d: 'Passes en profondeur plus précises', g: 'MD', i: 'share-2' },
  mur: { n: 'Mur', d: 'Tacles et contres renforcés', g: 'D', i: 'shield' },
  can: { n: 'Canonnier', d: 'Frappes lointaines redoutables', g: 'MA', i: 'rocket' },
  ren: { n: 'Renard', d: 'Décisif dans les six mètres', g: 'A', i: 'flame' },
  cap: { n: 'Meneur d\'hommes', d: 'Relève le moral de l\'équipe', g: 'GDMA', i: 'megaphone' },
  inf: { n: 'Infatigable', d: 'Perd moins de condition', g: 'GDMA', i: 'battery-charging' },
  arr: { n: 'Arrête-penalty', d: 'Bien plus fort sur penalty', g: 'G', i: 'hand' },
  big: { n: 'Grands rendez-vous', d: 'Se transcende en coupe', g: 'GDMA', i: 'star' },
};

let NID = 1; export const setNid = v => { NID = v; }; export const getNid = () => NID;
export function makeName(nat) {
  const cul = NAT[nat]?.cul || { cy: 'gr', az: 'tr', kz: 'sl', md: 'ro', lv: 'sl', lt: 'sl', ee: 'no', by: 'sl' }[nat] || 'sl';
  const [f, l] = NAMES[cul] || NAMES.en; let first = pick(f), last = pick(l);
  if (cul === 'fr' && chance(.14)) { last = pick(NAMES[chance(.5) ? 'af' : 'ar'][1]); }
  if ((nat === 'de' || nat === 'nl' || nat === 'be' || nat === 'gb-eng') && chance(.12)) last = pick(NAMES[pick(['af', 'ar', 'tr', 'ng'])][1]);
  return [first, last];
}
// Teint : probabilités par culture (index 0 clair → 5 foncé)
const SK = { af: [0, 0, 0, 1, 5, 6], ng: [0, 0, 0, 1, 5, 6], ar: [0, 2, 5, 4, 1, 0], in: [0, 0, 3, 5, 3, 0], fr: [4, 3, 2, 1, 2, 1], en: [5, 3, 1, 1, 1, 1], pt: [2, 4, 3, 1, 1, 1], br: [2, 3, 3, 3, 3, 2], es: [2, 5, 3, 1, 0, 0], it: [3, 5, 2, 0, 0, 0], jp: [3, 5, 1, 0, 0, 0], kr: [3, 5, 1, 0, 0, 0], cn: [3, 5, 1, 0, 0, 0], no: [7, 3, 0, 0, 0, 0], sl: [6, 4, 1, 0, 0, 0], nl: [5, 3, 1, 1, 1, 1], be: [5, 3, 1, 1, 1, 1], de: [5, 3, 1, 1, 1, 0] };
export function makeLook(nat, seed) {
  const cul = NAT[nat]?.cul || 'sl', r = [0, 1, 2, 3, 4, 5]; const s = wpick(r, i => (SK[cul] || [5, 4, 2, 1, 0, 0])[i]);
  return [s, ri(0, 13), ri(0, s < 3 ? 5 : 2), chance(.45) ? ri(1, 5) : 0, ri(0, 4), ri(0, 3)]; // peau, coiffure, couleur, barbe, visage, sourcils
}
export function makePlayer({ ovr, pos, age, nat, pot }) {
  pos ||= pick(POS); age ??= clamp(Math.round(gauss(25.5, 4.2)), 17, 37); nat ||= 'fr';
  ovr = clamp(ovr, 28, 96); const w = W[pos], a = [];
  for (let i = 0; i < 15; i++) { const b = w[i] >= 4 ? 3 : w[i] >= 2 ? 0 : w[i] === 1 ? -7 : -15; a.push(clamp(ovr + b + gauss(0, 5), 15, 98)); }
  if (age > 31) { a[11] -= (age - 31) * 1.2; a[12] -= (age - 31); a[10] += 3; a[9] += 2; } if (age < 21) { a[10] -= 3; a[13] -= 4; a[11] += 2; }
  let d = ovr - calcOvr(a, pos); for (let k = 0; k < 4 && Math.abs(d) > .1; k++) { for (let i = 0; i < 15; i++) a[i] = clamp(a[i] + d, 12, 99); d = ovr - calcOvr(a, pos); }
  for (let i = 0; i < 15; i++) a[i] = +a[i].toFixed(1);
  if (pot == null) pot = age >= 29 ? ovr : ovr + Math.max(0, gauss((29 - age) * 1.05, 3.4));
  const [f, l] = makeName(nat), g = GROUP[pos]; const alt = [];
  if (pos !== 'GB' && chance(.42)) { const n = Object.keys(NEAR[pos]); if (n.length) alt.push(pick(n)); }
  const p = { id: NID++, f, l, nat, age, bd: ri(1, 365), pos, alt, a, ovr: 0, pot: +clamp(pot, ovr, 97).toFixed(1), con: 100, mor: ri(60, 85), foot: chance(.76) ? (['DG', 'MG'].includes(pos) ? 'G' : 'D') : (['DG', 'MG'].includes(pos) ? 'D' : 'G'), h: Math.round(gauss({ GB: 190, DC: 188, BU: 184, MDC: 183 }[pos] || 178, 4.5)), k: makeLook(nat), end: 0, wage: 0, inj: 0, sus: 0, yc: 0, num: 0, s: st0(), hist: [], t: null };
  if (chance(ovr > 78 ? .5 : .2)) { const ts = Object.keys(TRAITS).filter(t => TRAITS[t].g.includes(g) && !(g === 'G' && !['arr', 'cap', 'inf', 'big'].includes(t))); if (ts.length) p.t = pick(ts); }
  refresh(p); return p;
}
export const st0 = () => ({ m: 0, g: 0, as: 0, y: 0, r: 0, rt: 0, cs: 0, mv: 0 });
export function refresh(p) { p.ovr = +calcOvr(p.a, p.pos).toFixed(1); if (p.pot < p.ovr) p.pot = p.ovr; p.val = value(p); }
export function value(p) {
  const o = p.ovr, base = Math.pow(1.158, o - 50) * 125e3; let ag = p.age <= 20 ? 1.5 : p.age <= 23 ? 1.4 : p.age <= 26 ? 1.22 : p.age <= 28 ? 1.05 : p.age <= 30 ? .8 : p.age <= 32 ? .5 : p.age <= 34 ? .27 : .12;
  const pt = 1 + clamp(p.pot - o, 0, 22) * (p.age < 24 ? .06 : .025); const ps = p.pos === 'BU' || p.pos === 'AG' || p.pos === 'AD' || p.pos === 'MOC' ? 1.15 : p.pos === 'GB' ? .75 : 1;
  return Math.max(10e3, nice(base * ag * pt * ps));
}
export const wageFor = p => Math.max(1200, nice(Math.pow(1.147, p.ovr - 50) * 4900 * (p.age > 30 ? 1.1 : 1))); // par mois
export const pname = p => (p.f ? p.f[0] + '. ' : '') + p.l;
export const fname = p => p.f + ' ' + p.l;
export const avgRt = p => p.s.m ? p.s.rt / p.s.m : 0;

export const SQUAD_SHAPE = ['GB', 'GB', 'GB', 'DG', 'DG', 'DC', 'DC', 'DC', 'DC', 'DD', 'DD', 'MDC', 'MDC', 'MC', 'MC', 'MC', 'MOC', 'MOC', 'AG', 'AG', 'AD', 'AD', 'BU', 'BU', 'BU'];
export function natFor(home, rep) { const own = { 'gb-eng': .42, it: .42, pt: .5, be: .45, tr: .5, us: .5, sa: .6, de: .52, 'gb-sct': .5 }[home] ?? .62; if (chance(own)) return home; return rep > 60 ? wpick(ABROAD, (c, i) => (NAT[c]?.r > 70 ? 60 - i * .45 : 8)) : pick(ABROAD); }
export function makeSquad(rating, nat) {
  // rating ≈ moyenne du onze ; les remplaçants sont en retrait
  const seen = {}; return SQUAD_SHAPE.map(pos => { const n = seen[pos] = (seen[pos] || 0) + 1; const first = { DC: 2, MC: 2, GB: 1, BU: 1 }[pos] || 1; const back = n <= first ? 0 : n <= first + 1 ? 4.5 : 9; const age = back > 5 && chance(.6) ? ri(17, 21) : undefined; return makePlayer({ ovr: rating + 1 - back + gauss(0, 2.4), pos, age, nat: natFor(nat, rating) }); });
}
export function numberSquad(pl) {
  const pref = { GB: [1, 16, 30, 40], DG: [3, 12, 33], DC: [4, 5, 15, 23, 25], DD: [2, 22, 13], MDC: [6, 18, 24], MC: [8, 14, 26, 28], MG: [11, 21], MD: [7, 20], MOC: [10, 20, 27], AG: [11, 17, 21], AD: [7, 19, 29], BU: [9, 18, 99, 24] }; const used = new Set(pl.map(p => p.num).filter(Boolean));
  for (const p of [...pl].sort((a, b) => b.ovr - a.ovr)) { if (p.num) continue; let n = (pref[p.pos] || []).find(x => !used.has(x)); if (!n) { n = 2; while (used.has(n)) n++; } p.num = n; used.add(n); }
}
// Progression annuelle des joueurs gérés par l'IA (et vieillissement de tous)
export function ageYear(p, own) {
  p.age++; const gap = p.pot - p.ovr; let d;
  if (p.age <= 23) d = gap * rf(.16, .42); else if (p.age <= 27) d = gap * rf(.08, .3); else if (p.age <= 30) d = rf(-.6, .7); else d = -rf(.4, 1.1) * (p.age - 29) * .75;
  if (own && d > 0) d *= .3; if (p.pos === 'GB' && p.age > 30) d *= .55;
  bump(p, d, p.age > 30);
}
export function bump(p, d, phys) { const w = W[p.pos]; for (let i = 0; i < 15; i++) { let k = w[i] >= 2 ? 1 : .6; if (phys) k = i === 11 || i === 12 ? 1.9 : i === 10 || i === 9 ? .1 : .9; p.a[i] = +clamp(p.a[i] + d * k + (d ? gauss(0, .25) : 0), 10, 99).toFixed(1); } refresh(p); }
