// Vie du club : finances, stade, entraînement, staff, jeunes, sponsors, objectifs, messagerie
import { D, ymd, clamp, rnd, rf, ri, pick, chance, shuffle, by, gauss, money, nice, sum, avg, wpick, uid, fdate, elide } from './util.js';
import { TV, NAT, TIERS, LEAGUES } from './world.js';
import * as g from './game.js';
import { makePlayer, wageFor, refresh, bump, value, pname, fname, GROUP, POS, ATT, TRAITS, makeLook, makeName, attWeights, numberSquad, natFor } from './players.js';
import { newTac, autoPick, bestForm, xiScore, takers, TOPT } from './tactics.js';
import { refInfo } from './comp.js';
const { P, club, squad } = g;
export const my = () => g.G.my;
export const tac = () => { const m = g.G.my; return m.tacs[m.cur]; };

/* ---------- Stade et installations ---------- */
export const STANDS = { m: ['Tribune principale', 1], o: ['Tribune latérale', .95], n: ['Virage nord', .8], s: ['Virage sud', .8] };
export const STAND_CAP = [600, 2200, 5200, 9000, 13500, 19000, 25500]; // par niveau 0..6
export const FAC = {
  pitch: { n: 'Pelouse', i: 'sprout', max: 5, c: 4e5, d: 'Moins de blessures à domicile', e: l => '−' + l * 6 + ' % de blessures' },
  light: { n: 'Éclairage', i: 'lightbulb', max: 5, c: 5e5, d: 'Bonus de recettes en soirée', e: l => '+' + l * 3 + ' % de billetterie' },
  roof: { n: 'Toit', i: 'warehouse', max: 3, c: 3e6, d: 'Ambiance et affluence', e: l => '+' + l * 4 + ' % d\'affluence' },
  shop: { n: 'Boutique du club', i: 'shopping-bag', max: 6, c: 6e5, d: 'Vend maillots et écharpes', e: l => money(shopInc(l)) + ' / mois' },
  food: { n: 'Buvettes', i: 'ticket', max: 6, c: 4e5, d: 'Dépenses des spectateurs', e: l => '+' + (l * .9).toFixed(1).replace('.', ',') + ' € par spectateur' },
  park: { n: 'Accès et parking', i: 'car', max: 5, c: 5e5, d: 'Affluence', e: l => '+' + l * 2 + ' % d\'affluence' },
  train: { n: 'Centre d\'entraînement', i: 'dumbbell', max: 8, c: 1.4e6, d: 'Progression des joueurs', e: l => '+' + l * 9 + ' % de progression' },
  med: { n: 'Pôle médical', i: 'stethoscope', max: 8, c: 9e5, d: 'Récupération et blessures', e: l => '+' + l * 6 + ' % de récupération' },
  acad: { n: 'Centre de formation', i: 'graduation-cap', max: 8, c: 1.2e6, d: 'Qualité des jeunes', e: l => 'Potentiel moyen ' + (58 + l * 4) },
  scout: { n: 'Cellule de recrutement', i: 'search', max: 6, c: 7e5, d: 'Rapports plus précis et plus d\'enchères', e: l => (4 + l) + ' lots par jour' },
};
const shopInc = l => l * 45000 * (1 + (my()?.fans || 50) / 60);
export const facCost = k => { const l = my().fac[k] || 0; return nice(FAC[k].c * Math.pow(1.85, l) * scale()); };
export const standCost = k => { const l = my().st[k]; return nice((STAND_CAP[l + 1] - STAND_CAP[l]) * 620 * (1 + l * .18) * STANDS[k][1] * Math.max(.45, scale())); };
export const buildDays = l => [4, 9, 16, 26, 38, 52, 66, 80][l] || 80;
const scale = () => clamp(Math.pow((g.me()?.r || 65) / 74, 4), .3, 1.6);
export const capOf = m => Object.keys(STANDS).reduce((s, k) => s + Math.round(STAND_CAP[m.st[k]] * STANDS[k][1]), 0);
export function startBuild(k, stand) { const m = my(); if (m.build.length >= 2) return 'Deux chantiers maximum en même temps'; if (m.build.some(b => b.k === k)) return 'Chantier déjà en cours'; const l = stand ? m.st[k] : m.fac[k] || 0; const c = stand ? standCost(k) : facCost(k); if (m.bud < c) return 'Budget insuffisant'; pay(-c, 'Travaux'); m.build.push({ k, stand: !!stand, end: g.G.day + buildDays(l), t: buildDays(l) }); return null; }
export const rushCost = b => Math.max(1, Math.ceil((b.end - g.G.day) / 3));
export function finishBuild(b) { const m = my(); m.build = m.build.filter(x => x !== b); if (b.stand) { m.st[b.k]++; g.me().cap = capOf(m); } else m.fac[b.k] = (m.fac[b.k] || 0) + 1; mail('hammer', 'Travaux terminés', `${b.stand ? STANDS[b.k][0] : FAC[b.k].n} : niveau ${b.stand ? m.st[b.k] : m.fac[b.k]}.`, { go: 'stade' }); ach('build'); if (b.stand && g.me().cap >= 40000) ach('cap40'); }

/* ---------- Finances ---------- */
export function pay(v, cat) { const m = my(); m.bud += v; const t = ymd(g.G.day), k = t.y * 12 + t.m - 1; let r = m.fin.find(x => x.k === k); if (!r) { m.fin.push(r = { k, c: {} }); if (m.fin.length > 24) m.fin.shift(); } r.c[cat] = (r.c[cat] || 0) + v; r.b = m.bud; }
export const wages = () => sum(g.mySquad(), p => p.wage) + sum(my().yth.map(P).filter(Boolean), p => p.wage) + sum(Object.values(my().staff).filter(Boolean), s => s.w);
export const tvMonth = () => (TV[g.me().lg] || 2) * 1e6 / 10 * (1.35 - .7 * (g.rankOf(g.G.club) - 1) / 19) * (g.G.dif === 0 ? 1.25 : g.G.dif === 2 ? .85 : 1);
export function fairTicket() { const c = g.me(); return Math.round(7 + Math.pow(Math.max(0, c.r - 50), 1.15) * .58); }
export function attend(info) { const m = my(), c = g.me(), o = club(info.h === c.id ? info.a : info.h); const pr = m.ticket / fairTicket(); let f = .5 + m.fans / 220 + clamp((o.r - c.r) * .008, -.08, .16) + (m.fac.park || 0) * .02 + (m.fac.roof || 0) * .04 - (pr - 1) * .52; if (/Finale|Demi|Quarts/.test(info.label)) f += .18; if (info.comp === 'EU1') f += .15; if (info.comp === 'AMI') f *= .45; return Math.round(c.cap * clamp(f + gauss(0, .03), .08, 1)); }
export const gateInc = a => a * (my().ticket * (1 + (my().fac.light || 0) * .03) + (my().fac.food || 0) * .9 + 1.5);
export const BRANDS = ['Volcane Énergie', 'Nordik Air', 'Kapra Motors', 'Oriza Télécom', 'Banque Méridien', 'Hélios Solaire', 'Tundra Boissons', 'Atlas Assurances', 'Pixelo', 'Maison Corail', 'Farol Cafés', 'Zéphyr Mobile', 'Granit Outils', 'Ondine Eaux', 'Quartz Montres', 'Boréal Voyages', 'Ruche Livraison', 'Tempo Sport', 'Lumen Écrans', 'Safran Épices', 'Kobalt Pneus', 'Velours Hôtels'];
export const SPS = { shirt: ['Maillot', .55], sleeve: ['Manche', .16], led: ['Panneaux LED', .17], name: ['Nom du stade', .24] };
const spBase = () => Math.pow(1.142, g.me().r - 55) * 48000 * (1 + my().fans / 140);
export function spOffers(k) { const b = spBase() * SPS[k][1]; return shuffle(BRANDS).slice(0, 3).map((n, i) => { const q = [{ m: 1.12, w: .02, y: 1 }, { m: .86, w: .16, y: 2 }, { m: 1, w: .06, y: 3 }][i]; return { n, m: nice(b * q.m * rf(.92, 1.1)), w: nice(b * q.w * rf(.9, 1.2)), end: g.G.season + q.y }; }); }
export function loanTake(v) { const m = my(); if (m.loans.length >= 2) return false; m.loans.push({ v, r: nice(v * 1.12 / 12), n: 12 }); pay(v, 'Emprunts'); return true; }
export const loanMax = () => nice(clamp(g.me().r ** 4 / 9, 5e5, 9e6) * scale() * 2);

/* ---------- Messagerie, objectifs, succès ---------- */
export function mail(i, t, b, o = {}) { const G = g.G; const box = G.inbox ||= []; box.unshift({ id: uid('m'), d: G.day, i, t: elide(t), b: elide(b || ''), r: 0, ...o }); if (box.length > 70) box.length = 70; }
export const ACH = {
  win1: ['Première victoire', 'Gagnez un match officiel', 'medal', 3], win50: ['Cinquante victoires', 'Gagnez 50 matchs', 'medal', 10], win200: ['Bicentenaire', 'Gagnez 200 matchs', 'medal', 30], five: ['La manita', 'Marquez 5 buts ou plus dans un match', 'flame', 5], clean10: ['Verrou', '10 matchs sans encaisser', 'shield', 6], streak: ['Série noire pour les autres', '8 victoires d\'affilée', 'trending-up', 10],
  title: ['Champion', 'Remportez un championnat', 'trophy', 20], promo: ['Ascenseur', 'Obtenez une montée', 'arrow-up', 15], cup: ['Coupe en main', 'Remportez une coupe nationale', 'trophy', 15], euro: ['Nuit étoilée', 'Remportez une Coupe d\'Europe', 'star', 40], treble: ['Triplé', 'Championnat, coupe et Coupe d\'Europe la même saison', 'crown', 80], world: ['Sur le toit du monde', 'Remportez la Coupe du Monde', 'globe', 80],
  sell: ['Belle affaire', 'Vendez un joueur plus de 20 M', 'banknote', 5], buy: ['Coup de tonnerre', 'Recrutez un joueur plus de 30 M', 'zap', 5], auc: ['Adjugé', 'Remportez une enchère', 'gavel', 3], youth: ['Fait maison', 'Faites jouer 3 jeunes du centre', 'sprout', 8], build: ['Bâtisseur', 'Terminez un chantier', 'hammer', 3], cap40: ['Chaudron', 'Stade de 40 000 places', 'building-2', 25], star: ['Pépite', 'Un joueur noté 85 ou plus dans l\'effectif', 'gem', 10], so: ['Nerfs d\'acier', 'Gagnez une séance de tirs au but', 'crosshair', 5], come: ['Remontada', 'Gagnez après avoir été mené de 2 buts', 'rotate-ccw', 12], rich: ['Coffre-fort', '100 M en caisse', 'landmark', 12], s5: ['Fidèle au banc', 'Cinq saisons au même club', 'heart', 15],
};
export function ach(k) { const G = g.G; if (!G || G.ach?.[k]) return; (G.ach ||= {})[k] = G.day; G.fu = (G.fu || 0) + ACH[k][3]; (G.toast ||= []).push(['award', 'Succès : ' + ACH[k][0], '+' + ACH[k][3]]); }
const MIS = [
  ['w', 'Gagner 2 matchs', 2, 3], ['g', 'Marquer 5 buts', 5, 3], ['cs', 'Un match sans encaisser', 1, 2], ['t', 'Diriger 4 séances', 4, 2], ['b', 'Participer à une enchère', 1, 2], ['h', 'Marquer un but de la tête', 1, 3], ['s', 'Faire entrer 3 remplaçants', 3, 1], ['p', '60 % de possession', 1, 2], ['sh', 'Cadrer 12 tirs', 12, 2], ['o', 'Donner 4 consignes en match', 4, 1], ['y', 'Finir un match sans carton', 1, 2],
];
export function newMissions() { g.G.mis = { w: Math.floor(g.G.day / 7), l: shuffle(MIS).slice(0, 4).map(([k, t, n, r]) => ({ k, t, n, r, v: 0 })) }; }
export function mis(k, n = 1) { for (const m of g.G.mis?.l || []) if (m.k === k && m.v < m.n) m.v = Math.min(m.n, m.v + n); }
export const claim = m => { if (m.v >= m.n && !m.c) { m.c = 1; g.G.fu += m.r; xp(20); return true; } };
export function xp(n) { const M = g.G.mgr; M.xp += n; let up = false; while (M.xp >= M.lvl * 120) { M.xp -= M.lvl * 120; M.lvl++; M.pt = (M.pt || 0) + 1; up = true; } if (up) (g.G.toast ||= []).push(['star', 'Niveau d\'entraîneur ' + M.lvl, '+1 point']); }
export const SKILLS = { tact: ['Tacticien', 'Cohésion plus rapide', 'clipboard-list'], moti: ['Meneur', 'Moral de l\'équipe', 'megaphone'], nego: ['Négociateur', 'Prix d\'achat et salaires', 'handshake'], form: ['Formateur', 'Progression des moins de 21 ans', 'graduation-cap'], phys: ['Préparateur', 'Récupération', 'heart-pulse'], comm: ['Communicant', 'Supporters et sponsors', 'mic'] };
export const sk = k => g.G.mgr.sk?.[k] || 0;

/* ---------- Staff ---------- */
export const STAFF = { adj: ['Adjoint', 'Cohésion tactique', 'clipboard-list'], prep: ['Préparateur physique', 'Récupération quotidienne', 'dumbbell'], kine: ['Kinésithérapeute', 'Durée des blessures', 'stethoscope'], gk: ['Entraîneur des gardiens', 'Progression des gardiens', 'hand'], rec: ['Recruteur en chef', 'Précision des rapports', 'search'], acad: ['Directeur du centre', 'Qualité des jeunes', 'graduation-cap'] };
export const stf = k => my().staff[k]?.q || 0;
export function staffOffers(k) { const r = clamp(Math.round((g.me().r - 48) / 9), 1, 5); return [-1, 0, 1].map(d => { const q = clamp(r + d, 1, 5), nat = pick(['fr', 'es', 'it', 'pt', 'de', 'nl', 'gb-eng', 'ar', 'br', 'dk']); const [f, l] = makeName(nat); return { f, l, nat, q, w: nice(3200 * Math.pow(1.95, q)), look: makeLook(nat), age: ri(34, 62) }; }); }

/* ---------- Entraînement ---------- */
export const DRILLS = {
  toro: ['Toro', [0, 9, 10], 5, 'circle-dot', 'Technique'], circ: ['Circulation rapide', [0, 9, 12], 8, 'refresh-cw', 'Technique'], slal: ['Slalom', [1, 11], 7, 'footprints', 'Technique'], duel1: ['Un contre un', [1, 6, 14], 9, 'swords', 'Technique'],
  cent: ['Centres et reprises', [2, 5, 4], 8, 'arrow-up', 'Attaque'], fini: ['Finition', [4, 10], 7, 'crosshair', 'Attaque'], frap: ['Frappes de loin', [3, 13], 6, 'rocket', 'Attaque'], cont: ['Attaque rapide', [11, 0, 4], 10, 'fast-forward', 'Attaque'],
  bloc: ['Bloc défensif', [8, 7], 7, 'shield', 'Défense'], tacl: ['Tacles', [6, 14], 8, 'swords', 'Défense'], aeri: ['Jeu aérien', [5, 13], 7, 'arrow-up-down', 'Défense'], pres: ['Pressing', [7, 12, 14], 11, 'flame', 'Défense'],
  sprin: ['Sprints', [11], 11, 'zap', 'Physique'], endu: ['Endurance', [12], 12, 'activity', 'Physique'], musc: ['Musculation', [13], 10, 'dumbbell', 'Physique'], gard: ['Atelier gardiens', 'G', 6, 'hand', 'Défense'], video: ['Séance vidéo', [8, 9, 10], 1, 'video', 'Tactique'], repos: ['Récupération', [], -12, 'heart-pulse', 'Physique'],
};
export const PLANS = { equil: ['Équilibré', ['circ', 'bloc', 'fini', 'endu']], att: ['Attaque', ['fini', 'cent', 'slal', 'cont']], def: ['Défense', ['bloc', 'tacl', 'aeri', 'video']], tech: ['Technique', ['toro', 'circ', 'slal', 'video']], phys: ['Physique', ['sprin', 'endu', 'musc', 'repos']], rep: ['Récupération', ['repos', 'video', 'repos']] };
export const planOf = d => { const w = ymd(d).w; return my().plan[(w + 6) % 7]; };
export function session(list, ints = 1, auto = false) { // renvoie le compte rendu
  const m = my(), out = []; const ps = g.mySquad().filter(p => !p.inj && !p.loan); const f = 1 + (m.fac.train || 0) * .09; const im = [.6, 1, 1.45][ints]; let cost = 0; for (const k of list) cost += DRILLS[k][2] * [.65, 1, 1.5][ints];
  for (const p of ps) {
    const tired = p.con < 45 ? .5 : 1; const age = p.age <= 19 ? 1.75 : p.age <= 21 ? 1.5 : p.age <= 24 ? 1.15 : p.age <= 27 ? .8 : p.age <= 30 ? .45 : .22; const gap = p.pot - p.ovr; const gp = gap > 0 ? clamp(.4 + gap / 9, .4, 1.7) : .06; let tot = 0; const o0 = p.ovr;
    const br = p.ovr > 80 ? .7 : p.ovr > 72 ? .9 : 1.15; const s = f * im * tired * age * gp * br * (p.age <= 21 ? 1 + sk('form') * .08 : 1) * (p.pos === 'GB' ? 1 + stf('gk') * .08 : 1) * (auto ? .85 : 1) * (p.mor > 75 ? 1.08 : p.mor < 45 ? .85 : 1);
    for (const k of list) { let a = DRILLS[k][1]; if (a === 'G') { if (p.pos !== 'GB') continue; a = [1, 2, 3, 6]; } for (const i of a) { const hf = p.a[i] > 90 ? .35 : p.a[i] > 80 ? .7 : 1; const d = .026 * s * hf * rf(.6, 1.4) / Math.sqrt(a.length); p.a[i] = Math.min(99, +(p.a[i] + d).toFixed(3)); tot += d; } }
    if (p.ind) { const d = .022 * s; if (p.ind.t === 'a') p.a[p.ind.i] = Math.min(99, +(p.a[p.ind.i] + d * 1.6).toFixed(3)); else { p.ind.v = (p.ind.v || 0) + im * (p.age < 24 ? 3.2 : 2.2); if (p.ind.v >= 100) { if (p.ind.t === 'p') { p.alt = [...new Set([...p.alt, p.ind.i])].slice(-3); mail('graduation-cap', 'Nouveau poste', `${fname(p)} sait désormais jouer ${p.ind.i}.`, { pid: p.id }); } else { p.t = p.ind.i; mail('sparkles', 'Nouvelle spécialité', `${fname(p)} : ${TRAITS[p.ind.i].n}.`, { pid: p.id }); } p.ind = null; } } }
    p.con = clamp(p.con - cost * .42 * (p.t === 'inf' ? .7 : 1), 5, 100); refresh(p); out.push([p.id, tot, p.ovr - o0]); if (cost > 38 && chance(.004 * im)) hurt(p, 'à l\'entraînement');
  }
  m.lastT = g.G.day; const c = coh(); if (list.includes('video') || list.includes('bloc') || list.includes('circ')) cohUp(1.4 * im + stf('adj') * .15 + sk('tact') * .2); else cohUp(.3); mis('t'); xp(3); return out.sort((a, b) => b[1] - a[1]);
}
export const coh = f => my().coh[f || tac().form] ?? 40;
export function cohUp(v) { const c = my().coh, f = tac().form; for (const k in c) if (k !== f) c[k] = Math.max(25, c[k] - .12); c[f] = clamp((c[f] ?? 40) + v, 0, 100); }
export const INJ = [['Contracture', 5], ['Entorse de la cheville', 16], ['Élongation', 12], ['Déchirure musculaire', 28], ['Coup au genou', 9], ['Fracture du pied', 55], ['Ligaments du genou', 150], ['Commotion', 7], ['Béquille', 4]];
export function hurt(p, where = 'en match') { const [n, d] = wpick(INJ, x => 60 / (x[1] + 6)); p.inj = Math.max(2, Math.round(d * rf(.7, 1.3) * (1 - (my()?.fac.med || 0) * .04 - (my()?.staff ? stf('kine') : 0) * .05))); p.injN = n; if (p.c === g.G.club) mail('heart-pulse', 'Blessure', `${fname(p)} s'est blessé ${where} : ${n.toLowerCase()}, ${p.inj} jours d'arrêt.`, { pid: p.id }); }

/* ---------- Jeunes ---------- */
export function youthIntake(n = 3) { const m = my(), c = g.me(); const l = (m.fac.acad || 0) + stf('acad') * .6; for (let i = 0; i < n; i++) { const pot = clamp(gauss(57 + l * 3.4 + (c.r - 60) * .35, 6.5), 45, 94); const p = makePlayer({ ovr: clamp(pot - rf(16, 30), 30, 66), pot, age: ri(15, 17), nat: natFor(c.nat, 40) }); p.c = c.id; p.yth = 1; p.wage = 900; p.end = g.G.season + 3; g.G.P[p.id] = p; m.yth.push(p.id); } while (m.yth.length > 14) { const w = m.yth.map(P).sort((a, b) => a.pot - b.pot)[0]; m.yth = m.yth.filter(i => i !== w.id); delete g.G.P[w.id]; } }
export function promote(id) { const m = my(), c = g.me(), p = P(id); if (c.sq.length >= 32) return 'Effectif complet (32 joueurs)'; m.yth = m.yth.filter(i => i !== id); p.yth = 0; p.home = 1; p.wage = wageFor(p); p.end = g.G.season + 3; p.num = 0; c.sq.push(id); numberSquad(g.mySquad()); return null; }

/* ---------- Création de la partie ---------- */
export function initClub(cid, { form } = {}) {
  const G = g.G; G.club = cid; const c = g.me(); if (!c.sq) g.loadSquad(c); if (c.lg) g.loadLeague(c.lg); const ps = squad(c); const t = newTac(form || bestForm(ps)); autoPick(t, ps); const lv = clamp(Math.round((c.r - 54) / 5.5), 0, 6);
  const st = { m: 0, o: 0, n: 0, s: 0 }; const ks = ['m', 'o', 'n', 's']; for (let k = 0; k < 40; k++) { const cur = Object.keys(STANDS).reduce((s, x) => s + STAND_CAP[st[x]] * STANDS[x][1], 0); if (cur >= c.cap * .92) break; const q = ks[k % 4]; if (st[q] < 6) st[q]++; } G.my = { bud: 0, conf: 65, fans: clamp(Math.round((c.r - 45) * 1.7), 12, 88), st, fac: { pitch: clamp(lv - 1, 0, 5), light: clamp(lv - 1, 0, 5), roof: clamp(lv - 3, 0, 3), shop: clamp(lv - 1, 0, 6), food: clamp(lv - 1, 0, 6), park: clamp(lv - 2, 0, 5), train: lv, med: clamp(lv - 1, 0, 7), acad: lv, scout: clamp(lv - 1, 0, 6) }, build: [], ticket: 0, sp: {}, loans: [], fin: [], staff: {}, coh: { [t.form]: 72 }, tacs: [t, JSON.parse(JSON.stringify(newTac('4-4-2'))), JSON.parse(JSON.stringify(newTac('3-5-2')))], tn: ['Principale', 'Plan B', 'Plan C'], cur: 0, yth: [], it: { cryo: 3, kine: 1, caus: 2 }, tro: G.tro || [], list: [], short: [], auc: [], plan: ['equil', 'tech', 'rep', 'att', 'def', 'equil', 'rep'], pint: 1, autoT: true, rec: { w: 0, d: 0, l: 0, gf: 0, ga: 0, st: 0, bst: 0, cs: 0 }, since: G.season };
  autoPick(G.my.tacs[1], ps); autoPick(G.my.tacs[2], ps); c.cap = capOf(G.my); G.my.ticket = fairTicket(); const w = sum(ps, p => p.wage); G.my.bud = nice(w * 5 + sum(ps, p => p.val) * .07 + 4e5); if (G.dif === 0) G.my.bud *= 1.6; if (G.dif === 2) G.my.bud *= .7;
  for (const k of ['adj', 'prep', 'kine']) { const o = staffOffers(k)[0]; G.my.staff[k] = o; } for (const k of ['shirt', 'led']) G.my.sp[k] = { ...spOffers(k)[2], end: G.season + 1 }; youthIntake(5); setObj(); if (!G.mis) newMissions(); g.G.my.fin = []; }
export function setObj() { const G = g.G, c = g.me(), L = g.leagueOf(c.id); const t = L.sg[0].gr[0].t.slice().sort((a, b) => g.rate(b) - g.rate(a)); const x = t.indexOf(c.id) + 1, n = t.length; const tgt = clamp(x + (x > n - 5 ? -1 : 2), 1, n - 3); G.obj = { lg: tgt, cup: c.r > 78 ? 3 : c.r > 68 ? 2 : 1, n: x <= 2 ? 'Jouer le titre' : tgt <= 6 ? 'Finir dans les ' + tgt + ' premiers' : tgt < n - 4 ? 'Finir ' + tgt + 'e ou mieux' : 'Se maintenir' }; }

/* ---------- Tâche quotidienne ---------- */
export function daily() {
  const G = g.G, m = my(), c = g.me(), d = ymd(G.day); const ps = g.mySquad(); const rec = 7.2 + (m.fac.med || 0) * .45 + stf('prep') * .5 + sk('phys') * .4;
  for (const p of [...ps, ...m.yth.map(P).filter(Boolean)]) { p.con = clamp(p.con + rec * clamp(1.35 - p.age / 70, .75, 1.1), 0, 100); if (p.inj) { p.inj--; if (!p.inj) { p.con = Math.min(p.con, 70); mail('heart-pulse', 'Retour de blessure', `${fname(p)} est de nouveau disponible.`, { pid: p.id }); } } p.mor = clamp(p.mor + (68 - p.mor) * .02, 5, 100); }
  if (G.nt) for (const id of g.natPool(G.nt.code).ids) { const p = P(id); if (p?.nt) p.con = 100; }
  for (const b of [...m.build]) if (b.end <= G.day) finishBuild(b);
  if (m.autoT && G.day % 1 === 0 && !g.userMatchOn(G.day)) { const nx = g.nextUser(G.day); if (!nx || nx.info.d !== G.day) { const pl = planOf(G.day); if (m.lastT !== G.day) session(PLANS[pl][1], m.pint, true); } }
  for (const id of m.yth) { const p = P(id); if (!p) continue; const s = (1 + (m.fac.acad || 0) * .08 + stf('acad') * .06) * clamp((p.pot - p.ovr) / 12, .1, 1.6); const w = attWeights(p.pos); for (let i = 0; i < 15; i++) if (chance(.5)) p.a[i] = Math.min(95, +(p.a[i] + .034 * s * (w[i] ? 1 : .4)).toFixed(3)); refresh(p); }
  if (Math.floor(G.day / 7) !== G.mis?.w) newMissions();
  if (d.d === 1) monthly(); if (d.d === 15 && [9, 11, 1, 3, 5].includes(d.m)) { youthIntake(2); mail('sprout', 'Centre de formation', 'Deux nouveaux jeunes ont rejoint le centre.', { go: 'jeunes' }); }
  if (m.bud < 0 && d.w === 1) { m.conf = clamp(m.conf - (m.bud < -4e5 * scale() ? 1 : 0), 0, 100); if (m.bud < -3e5 * scale() && !G.dw) { G.dw = 1; mail('triangle-alert', 'Alerte de la direction', 'Le club est à découvert. Vendez ou empruntez rapidement.', { go: 'finances' }); } } else if (m.bud > 0) G.dw = 0;
  if (m.bud >= 1e8) ach('rich'); if (ps.some(p => p.ovr >= 85)) ach('star');
}
function monthly() {
  const G = g.G, m = my(), mo = ymd(G.day).m; pay(-sum(g.mySquad(), p => p.wage) - sum(m.yth.map(P).filter(Boolean), p => p.wage), 'Salaires'); const sw = sum(Object.values(m.staff).filter(Boolean), s => s.w); if (sw) pay(-sw, 'Staff'); pay(-nice(g.me().cap * 2.2 + Object.values(m.fac).reduce((s, l) => s + l * 4200, 0)), 'Entretien');
  for (const k in m.sp) if (m.sp[k]) pay(m.sp[k].m, 'Sponsors'); if (mo !== 6 && mo !== 7) pay(nice(tvMonth()), 'Droits TV'); if (m.fac.shop) pay(nice(shopInc(m.fac.shop) * (1 + sk('comm') * .05)), 'Boutique'); for (const l of [...m.loans]) { pay(-l.r, 'Emprunts'); if (--l.n <= 0) m.loans = m.loans.filter(x => x !== l); }
  mail('banknote', 'Bilan mensuel', `Solde du club : ${money(m.bud)}.`, { go: 'finances' });
}

/* ---------- Après match ---------- */
export function afterClub(f, M, k) { // M : Match terminé ; k : 0 domicile, 1 extérieur
  const G = g.G, m = my(), c = g.me(), i = f.info, a = M.score[k], b = M.score[1 - k], w = M.winner(); const off = f.c.ty !== 'friendly'; const win = w === k, lost = w === 1 - k; const T = M.T[k]; const rep = { inc: [], fu: 0 };
  for (const r of T.used) { const p = P(r.id); if (!p) continue; p.con = Math.round(r.con); if (off) { p.s.m++; p.s.g += r.g; p.s.as += r.as; p.s.rt += r.rt; p.s.y += r.y; p.s.r += r.r; if (r.sp === 'GB' && !b) p.s.cs++; const mt = M.mvp(); if (mt.r.id === p.id) p.s.mv++; if (r.g) g.tally(f.c, p, 'g', r.g); if (r.as) g.tally(f.c, p, 'a', r.as); if (r.y) { p.yc++; if (p.yc >= 5) { p.sus = 1; p.yc = 0; mail('square', 'Suspension', `${fname(p)} est suspendu un match (cumul de cartons).`, { pid: p.id }); } } if (r.r) { p.sus = ri(1, 3); mail('square', 'Exclusion', `${fname(p)} est suspendu ${p.sus} match${p.sus > 1 ? 's' : ''}.`, { pid: p.id }); } }
    if (r.inj) { if (chance(1 - (k === 0 ? (m.fac.pitch || 0) * .06 : 0))) hurt(p); } p.mor = clamp(p.mor + (win ? 3 : lost ? -2.5 : 0) + (r.rt - 6.6) * 1.6 + r.g * 1.5, 5, 100); const gr = (p.age < 24 ? .05 : .018) * (p.pot > p.ovr ? 1 : .1) * (r.rt - 5); if (gr > 0) bump(p, gr, false); }
  for (const p of g.mySquad()) if (!T.used.some(r => r.id === p.id)) { if (p.sus > 0 && off) p.sus--; if (!p.yth && p.ovr > c.r - 2) p.mor = clamp(p.mor - .7, 5, 100); } cohUp(2.6 + sk('tact') * .4);
  if (k === 0 && !i.neutral) { const v = nice(gateInc(M.crowd)); pay(v, 'Billetterie'); rep.inc.push(['Billetterie', v]); }
  if (!off) return rep; const R = m.rec; win ? R.w++ : lost ? R.l++ : R.d++; R.gf += a; R.ga += b; R.st = win ? R.st + 1 : 0; R.bst = Math.max(R.bst, R.st); if (!b) R.cs++; c.f.push(win ? 'V' : lost ? 'D' : 'N'); if (c.f.length > 5) c.f.shift();
  if (win) { let b2 = 0; for (const s of Object.values(m.sp)) if (s) b2 += s.w; if (b2) { pay(b2, 'Primes sponsors'); rep.inc.push(['Primes sponsors', b2]); } const pr = { EU1: 2.1e6, EU2: 6e5, EU3: 3e5, AME: 9e5, AFR: 2.5e5, ASI: 5e5 }[f.c.id] || (f.c.ty === 'cup' ? nice(3e4 * Math.pow(2, f.r)) : 0); if (pr) { pay(pr, 'Primes'); rep.inc.push(['Prime de victoire', pr]); } }
  const o = club(k ? i.h : i.a), ed = o.r - c.r; m.conf = clamp(m.conf + (win ? 2.2 + clamp(ed * .12, -1, 2) : lost ? -2.6 + clamp(ed * .12, -1.6, 1.4) : clamp(ed * .1, -1, 1)) * (G.dif === 2 ? 1.2 : 1), 0, 100); m.fans = clamp(m.fans + (win ? .7 + sk('comm') * .08 : lost ? -.7 : 0) + (a - b) * .06, 3, 100);
  rep.fu = win ? 2 : lost ? 0 : 1; G.fu += rep.fu; xp(win ? 22 : lost ? 6 : 12); win && mis('w'); mis('g', a); !b && mis('cs'); mis('sh', T.st.sot); T.used.some(r => r.y || r.r) || mis('y'); mis('s', T.subs); (k ? 100 - M.possPct() : M.possPct()) >= 60 && mis('p'); M.events.some(e => e.k === 'goal' && e.ti === k && e.head) && mis('h');
  if (win) { ach('win1'); if (R.w >= 50) ach('win50'); if (R.w >= 200) ach('win200'); if (R.st >= 8) ach('streak'); if (M.penScore) ach('so'); let x = 0, dn = 0; for (const e of M.events) if (e.k === 'goal') { x += e.ti === k ? 1 : -1; dn = Math.min(dn, x); } if (dn <= -2) ach('come'); } if (a >= 5) ach('five'); if (R.cs >= 10) ach('clean10'); if (T.used.filter(r => P(r.id)?.home).length >= 3) ach('youth');
  if (chance(.22)) press(win, lost, o, a, b); return rep;
}
const PR = [
  { q: (w, l, o) => w ? `Belle victoire contre ${o}. Visez-vous plus haut ?` : l ? `Défaite face à ${o}. Vos joueurs sont-ils au niveau ?` : `Un point contre ${o}. Satisfait ?`, a: [['Je suis fier de ce groupe.', { mor: 4, conf: 0, fans: 1 }], ['On doit faire mieux, dès demain.', { mor: -2, conf: 3, fans: 1 }], ['Prochaine question.', { mor: 0, conf: -1, fans: -1 }]] },
  { q: () => 'Les supporters réclament du spectacle. Que leur dites-vous ?', a: [['Ils en auront au prochain match.', { mor: 1, conf: -1, fans: 4 }], ['Seul le résultat compte.', { mor: 1, conf: 2, fans: -2 }], ['Qu\'ils viennent chanter avec nous.', { mor: 2, conf: 0, fans: 2 }]] },
  { q: () => 'On parle d\'un vestiaire sous tension. Votre réaction ?', a: [['Des rumeurs. Le groupe vit très bien.', { mor: 3, conf: 0, fans: 0 }], ['Ceux qui ne sont pas contents peuvent partir.', { mor: -4, conf: 3, fans: 1 }], ['Je règle ça en interne.', { mor: 1, conf: 1, fans: 0 }]] },
  { q: (w, l, o) => `L'arbitrage du match contre ${o} vous a-t-il gêné ?`, a: [['Je ne parle jamais des arbitres.', { mor: 0, conf: 2, fans: -1 }], ['Tout le monde a vu ce qui s\'est passé.', { mor: 2, conf: -2, fans: 3 }], ['On a perdu notre calme, c\'est notre faute.', { mor: -1, conf: 2, fans: 0 }]] },
];
function press(w, l, o) { const x = pick(PR); mail('mic', 'Conférence de presse', x.q(w, l, o.n), { ch: x.a.map(a => [a[0], a[1]]) }); }
export function answer(msg, i) { const e = msg.ch[i][1], m = my(); for (const p of g.mySquad()) p.mor = clamp(p.mor + e.mor + (e.mor > 0 ? sk('moti') * .5 : 0), 5, 100); m.conf = clamp(m.conf + e.conf, 0, 100); m.fans = clamp(m.fans + e.fans, 0, 100); msg.an = i; }
/* ---------- Boutique ---------- */
export const ITEMS = { cryo: ['Cryothérapie', '+25 de condition pour un joueur', 'snowflake', 2], kine: ['Soin intensif', 'Réduit une blessure de 10 jours', 'heart-pulse', 3], caus: ['Causerie', '+12 de moral pour tout le groupe', 'megaphone', 3] };
export const PACKS = [['p3', 'Lot de 5 cryos', { cryo: 5 }, 8, 'snowflake'], ['p1', 'Trousse complète', { cryo: 4, kine: 2, caus: 2 }, 14, 'briefcase'], ['p2', 'Rallonge budgétaire', { bud: 1 }, 20, 'banknote'], ['p4', 'Rapport d\'élite', { scout: 1 }, 15, 'search'], ['p5', 'Promotion exceptionnelle', { yth: 1 }, 18, 'sprout']];
export function useItem(k, p) { const m = my(); if (!m.it[k]) return false; if (k === 'cryo') { if (p.con >= 99) return false; p.con = Math.min(100, p.con + 25); } if (k === 'kine') { if (!p.inj) return false; p.inj = Math.max(1, p.inj - 10); } if (k === 'caus') for (const q of g.mySquad()) q.mor = Math.min(100, q.mor + 12); m.it[k]--; return true; }
export const DAILY = [2, 3, 3, 4, 5, 6, 12];
/* ---------- Trophées et bilan ---------- */
export function seasonEnd(res) { // après endSeason() ; bilan pour l'écran de fin
  const G = g.G, m = my(), c = g.me(), H = G.hist[0]; const out = { y: H.y, w: [], pos: 0, n: 0, prize: 0 }; const old = Object.keys(res.rank).find(l => res.rank[l].includes(c.id)); out.lg = old; out.pos = res.rank[old].indexOf(c.id) + 1; out.n = res.rank[old].length; out.up = res.moves.up.includes(c.id); out.down = res.moves.down.includes(c.id);
  for (const k in H.w) { const [n, w] = H.w[k]; if (g.isMine(w)) { m.tro.unshift({ y: H.y, k, n, c: club(w).n }); out.w.push([k, n]); if (k === old) ach('title'); if (k.startsWith('CUP_')) ach('cup'); if (k.startsWith('EU')) ach('euro'); if (k === 'T_WC') ach('world'); } } if (out.w.some(x => x[0] === old) && out.w.some(x => x[0].startsWith('CUP_')) && out.w.some(x => x[0].startsWith('EU'))) ach('treble'); if (out.up) ach('promo');
  out.prize = nice((TV[old] || 2) * 1e6 * .3 * (1.2 - out.pos / out.n)); pay(out.prize, 'Primes'); out.goal = G.obj.lg; out.ok = out.pos <= G.obj.lg; m.conf = clamp(m.conf + (out.ok ? 14 + (G.obj.lg - out.pos) : -(out.pos - G.obj.lg) * 3), 0, 100); G.fu += out.ok ? 10 : 3; xp(out.ok ? 80 : 30); G.mgr.rep = clamp(G.mgr.rep + (out.ok ? 3 : -2) + out.w.length * 4, 1, 100);
  const ps = g.mySquad(); out.best = ps.slice().sort((a, b) => b.s.rt / (b.s.m || 99) - a.s.rt / (a.s.m || 99)).filter(p => p.s.m > 8)[0]?.id; out.top = ps.slice().sort((a, b) => b.s.g - a.s.g)[0]?.id; out.bg = out.top ? P(out.top).s.g : 0; out.br = out.best ? +(P(out.best).s.rt / P(out.best).s.m).toFixed(2) : 0; const snap = id => { const p = P(id); return p && { f: p.f, l: p.l, k: p.k, pos: p.pos, nat: p.nat, c: p.c }; }; out.best = snap(out.best); out.top = snap(out.top);
  // joueurs : âge, fins de contrat, retraites
  const gone = []; for (const p of [...ps, ...m.yth.map(P)]) { if (!p) continue; g.arch(p); const f = p.ovr; if (p.age >= 30) { p.age++; bump(p, -rf(.3, 1) * (p.age - 29) * (p.pos === 'GB' ? .35 : .62), true); } else p.age++; if (p.yth && p.age > 19) { m.yth = m.yth.filter(i => i !== p.id); delete G.P[p.id]; continue; } if (!p.yth && (p.age > 36 + rnd() * 3 || p.end <= G.season)) { gone.push([p.id, fname(p), p.age > 36 ? 'retraite' : 'fin de contrat']); c.sq = c.sq.filter(i => i !== p.id); delete G.P[p.id]; } }
  for (const l of G.lo || []) { const p = P(l.id); if (p) { p.loan = 0; if (l.in) { c.sq = c.sq.filter(i => i !== p.id); const h = club(l.from); h.sq?.push(p.id); p.c = l.from; } } } G.lo = []; out.gone = gone; for (const k in m.sp) if (m.sp[k] && m.sp[k].end <= G.season) { mail('handshake', 'Contrat terminé', `${m.sp[k].n} (${SPS[k][0]}) arrive à échéance.`, { go: 'sponsors' }); m.sp[k] = null; }
  if (G.season - m.since >= 5) ach('s5'); fill(); for (const t of m.tacs) fixTac(t); return out;
}
export function fill() { const c = g.me(); while (c.sq.length < 16 || !g.mySquad().some(p => p.pos === 'GB')) { const p = makePlayer({ ovr: c.r - rf(8, 14), pos: g.mySquad().some(q => q.pos === 'GB') ? undefined : 'GB', age: ri(17, 19), nat: c.nat }); p.c = c.id; p.wage = wageFor(p); p.end = g.G.season + 2; g.G.P[p.id] = p; c.sq.push(p.id); } numberSquad(g.mySquad()); }
export function fixTac(t = tac()) { // retire les absents et complète
  const ps = g.mySquad(), m = new Map(ps.map(p => [p.id, p])); const ok = id => { const p = m.get(id); return p && !p.inj && !(p.sus > 0) && !p.loan; }; t.bench = t.bench.filter(ok); const used = new Set(t.xi.filter(ok)); let ch = false; t.xi = t.xi.map((id, i) => { if (ok(id)) return id; ch = true; const c = ps.filter(p => ok(p.id) && !used.has(p.id)).sort((a, b) => fit(b, t.slots[i].p) - fit(a, t.slots[i].p))[0]; if (c) { used.add(c.id); t.bench = t.bench.filter(b => b !== c.id); return c.id; } return 0; }); t.bench = t.bench.filter(b => !used.has(b)); const rst = ps.filter(p => ok(p.id) && !used.has(p.id) && !t.bench.includes(p.id)).sort(by(p => p.ovr)); if (!t.bench.some(b => m.get(b)?.pos === 'GB')) { const k = rst.find(p => p.pos === 'GB'); if (k) t.bench.unshift(k.id); } for (const p of rst) if (t.bench.length < 9 && p.pos !== 'GB') t.bench.push(p.id); t.bench = t.bench.slice(0, 9); takers(t, m); return ch;
}
import { fitOvr as fit } from './players.js';
