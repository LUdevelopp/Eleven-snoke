// Dispositifs et consignes
import { fitOvr, posFit, GROUP } from './players.js';
const S = (p, x, y) => ({ p, x, y });
const GK = S('GB', .03, .5);
export const FORMS = {
  '4-3-3': [GK, S('DG', .27, .13), S('DC', .2, .36), S('DC', .2, .64), S('DD', .27, .87), S('MDC', .4, .5), S('MC', .54, .3), S('MC', .54, .7), S('AG', .8, .14), S('BU', .92, .5), S('AD', .8, .86)],
  '4-4-2': [GK, S('DG', .25, .12), S('DC', .2, .36), S('DC', .2, .64), S('DD', .25, .88), S('MG', .58, .12), S('MC', .48, .38), S('MC', .48, .62), S('MD', .58, .88), S('BU', .9, .38), S('BU', .9, .62)],
  '4-2-3-1': [GK, S('DG', .27, .12), S('DC', .2, .36), S('DC', .2, .64), S('DD', .27, .88), S('MDC', .42, .37), S('MDC', .42, .63), S('AG', .74, .13), S('MOC', .7, .5), S('AD', .74, .87), S('BU', .93, .5)],
  '4-1-4-1': [GK, S('DG', .25, .12), S('DC', .2, .36), S('DC', .2, .64), S('DD', .25, .88), S('MDC', .37, .5), S('MG', .62, .12), S('MC', .57, .38), S('MC', .57, .62), S('MD', .62, .88), S('BU', .91, .5)],
  '4-3-1-2': [GK, S('DG', .29, .12), S('DC', .2, .36), S('DC', .2, .64), S('DD', .29, .88), S('MC', .48, .25), S('MDC', .4, .5), S('MC', .48, .75), S('MOC', .69, .5), S('BU', .9, .37), S('BU', .9, .63)],
  '4-5-1': [GK, S('DG', .24, .12), S('DC', .19, .36), S('DC', .19, .64), S('DD', .24, .88), S('MG', .55, .11), S('MC', .48, .32), S('MDC', .4, .5), S('MC', .48, .68), S('MD', .55, .89), S('BU', .88, .5)],
  '4-2-4': [GK, S('DG', .26, .12), S('DC', .2, .36), S('DC', .2, .64), S('DD', .26, .88), S('MC', .47, .36), S('MC', .47, .64), S('AG', .82, .12), S('BU', .92, .39), S('BU', .92, .61), S('AD', .82, .88)],
  '4-2-2-2': [GK, S('DG', .28, .12), S('DC', .2, .36), S('DC', .2, .64), S('DD', .28, .88), S('MDC', .41, .37), S('MDC', .41, .63), S('MOC', .68, .27), S('MOC', .68, .73), S('BU', .91, .4), S('BU', .91, .6)],
  '3-5-2': [GK, S('DC', .19, .25), S('DC', .17, .5), S('DC', .19, .75), S('MG', .52, .08), S('MC', .48, .33), S('MDC', .4, .5), S('MC', .48, .67), S('MD', .52, .92), S('BU', .9, .38), S('BU', .9, .62)],
  '3-4-3': [GK, S('DC', .2, .25), S('DC', .18, .5), S('DC', .2, .75), S('MG', .5, .1), S('MC', .46, .37), S('MC', .46, .63), S('MD', .5, .9), S('AG', .81, .18), S('BU', .92, .5), S('AD', .81, .82)],
  '3-4-2-1': [GK, S('DC', .2, .25), S('DC', .18, .5), S('DC', .2, .75), S('MG', .5, .09), S('MC', .45, .37), S('MC', .45, .63), S('MD', .5, .91), S('MOC', .73, .32), S('MOC', .73, .68), S('BU', .92, .5)],
  '5-3-2': [GK, S('DG', .3, .08), S('DC', .19, .29), S('DC', .17, .5), S('DC', .19, .71), S('DD', .3, .92), S('MC', .5, .28), S('MDC', .42, .5), S('MC', .5, .72), S('BU', .88, .38), S('BU', .88, .62)],
  '5-4-1': [GK, S('DG', .26, .08), S('DC', .18, .29), S('DC', .16, .5), S('DC', .18, .71), S('DD', .26, .92), S('MG', .55, .14), S('MC', .46, .38), S('MC', .46, .62), S('MD', .55, .86), S('BU', .87, .5)],
};
export const TOPT = {
  ment: { n: 'Mentalité', o: ['Bétonné', 'Prudent', 'Équilibré', 'Offensif', 'Tout pour l\'attaque'], d: 2 },
  press: { n: 'Pressing', o: ['Bloc bas', 'Médian', 'Étouffant'], d: 1 },
  tempo: { n: 'Rythme', o: ['Posé', 'Normal', 'Vertical'], d: 1 },
  line: { n: 'Ligne défensive', o: ['Basse', 'Normale', 'Haute'], d: 1 },
  width: { n: 'Largeur', o: ['Axiale', 'Normale', 'Écartée'], d: 1 },
  pass: { n: 'Passes', o: ['Courtes', 'Mixtes', 'Longues'], d: 1 },
  focus: { n: 'Zone d\'attaque', o: ['Gauche', 'Axe', 'Partout', 'Droite'], d: 2 },
  tackle: { n: 'Duels', o: ['Propres', 'Engagés', 'Rugueux'], d: 1 },
  mark: { n: 'Marquage', o: ['Zone', 'Individuel'], d: 0 },
};
export const TSW = { counter: 'Contre-attaque', trap: 'Piège du hors-jeu', waste: 'Gagner du temps', playout: 'Relance courte du gardien' };
export const newTac = (form = '4-3-3') => ({ form, slots: FORMS[form].map(s => ({ ...s })), xi: Array(11).fill(0), bench: [], ...Object.fromEntries(Object.entries(TOPT).map(([k, v]) => [k, v.d])), counter: false, trap: false, waste: false, playout: false, cap: 0, pk: 0, fk: 0, ck: 0 });

const okay = p => !p.inj && !p.sus;
// Meilleure composition pour un dispositif
export function autoPick(tac, players, { rest = false, comp } = {}) {
  const av = players.filter(p => !p.inj && !(p.sus > 0)); const sc = (p, s) => fitOvr(p, s.p) * (rest ? Math.pow(p.con / 100, .75) : Math.pow(Math.max(p.con, 45) / 100, .28)) + (p.mor - 70) * .02;
  const used = new Set(), xi = Array(11).fill(0); const order = tac.slots.map((s, i) => i).sort((a, b) => (tac.slots[a].p === 'GB' ? -1 : 0) - (tac.slots[b].p === 'GB' ? -1 : 0));
  const pairs = []; for (const i of order) for (const p of av) pairs.push([sc(p, tac.slots[i]) - (GROUP[p.pos] === GROUP[tac.slots[i].p] ? 0 : 6), i, p.id]); pairs.sort((a, b) => b[0] - a[0]);
  for (const [, i, id] of pairs) { if (xi[i] || used.has(id)) continue; xi[i] = id; used.add(id); }
  // échanges améliorants
  const m = new Map(av.map(p => [p.id, p])); for (let k = 0; k < 3; k++) for (let i = 0; i < 11; i++) for (let j = i + 1; j < 11; j++) { const a = m.get(xi[i]), b = m.get(xi[j]); if (!a || !b) continue; if (sc(a, tac.slots[j]) + sc(b, tac.slots[i]) > sc(a, tac.slots[i]) + sc(b, tac.slots[j]) + .01) { xi[i] = b.id; xi[j] = a.id; } }
  tac.xi = xi; const rst = av.filter(p => !used.has(p.id)).sort((a, b) => b.ovr - a.ovr); const bench = []; const need = [['G', 1], ['D', 3], ['M', 3], ['A', 2]];
  for (const [g, n] of need) bench.push(...rst.filter(p => GROUP[p.pos] === g).slice(0, n)); for (const p of rst) if (bench.length < 9 && !bench.includes(p) && GROUP[p.pos] !== 'G') bench.push(p);
  tac.bench = bench.slice(0, 9).map(p => p.id); takers(tac, m, true); return tac;
}
export function takers(tac, map, force) {
  const xi = tac.xi.map(i => map.get(i)).filter(Boolean); if (!xi.length) return; const best = f => xi.reduce((a, b) => f(b) > f(a) ? b : a).id; const has = id => tac.xi.includes(id);
  const nf = p => p.pos !== 'GB' ? 1 : 0;
  if (force || !has(tac.cap)) tac.cap = best(p => p.a[10] + p.age * 1.4 + (p.t === 'cap' ? 40 : 0)); if (force || !has(tac.pk)) tac.pk = best(p => nf(p) * (p.a[4] + p.a[10] + (p.t === 'pen' ? 60 : 0)));
  if (force || !has(tac.fk)) tac.fk = best(p => nf(p) * (p.a[3] + p.a[9] * .5 + (p.t === 'cf' ? 60 : 0))); if (force || !has(tac.ck)) tac.ck = best(p => nf(p) * (p.a[2] + p.a[0] * .4));
}
export function bestForm(players) { let b = null, bs = -1; for (const f of ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '4-3-1-2', '5-3-2', '3-4-3', '4-1-4-1']) { const t = newTac(f); autoPick(t, players); const s = xiScore(t, players) + Math.random() * .7; if (s > bs) { bs = s; b = f; } } return b; }
export function xiScore(t, players) { const m = new Map(players.map(p => [p.id, p])); let s = 0, n = 0; t.xi.forEach((id, i) => { const p = m.get(id); if (p) { s += fitOvr(p, t.slots[i].p); n++; } }); return n ? s / 11 : 0; }
export function setForm(tac, form, players) { tac.form = form; tac.slots = FORMS[form].map(s => ({ ...s })); const xi = players.filter(p => tac.xi.includes(p.id)); const keep = tac.bench; if (xi.length === 11) { const t = { ...tac, xi: [], bench: [] }; autoPick(t, xi.map(p => ({ ...p, inj: 0, sus: 0 }))); tac.xi = t.xi; tac.bench = keep; } else autoPick(tac, players); }
// Déduit le poste depuis une position libre sur le terrain
export function slotAt(x, y) { const side = y < .24 ? 'G' : y > .76 ? 'D' : ''; if (x < .34) return side ? 'D' + side : 'DC'; if (x < .45) return side ? 'D' + side : 'MDC'; if (x < .64) return side ? 'M' + side : 'MC'; if (x < .8) return side ? 'A' + side : 'MOC'; return side ? 'A' + side : 'BU'; }
export { posFit };
