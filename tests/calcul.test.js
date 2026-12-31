import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../public/js/calcul.js';
import { ajouter, debutJour, dureeJour, suite } from '../public/js/temps.js';

const plat = (jour, w, pas = 30) => ({ jour, c: Array.from({ length: dureeJour(jour) / pas }, (_, i) => [debutJour(jour) + i * pas, pas, w]) });
const proche = (a, b, marge = 1e-6) => assert.ok(Math.abs(a - b) <= marge, `${a} au lieu de ${b}`);
const base = [{ depuis: '', option: 'base', kva: 6, abo: 15, prix: { base: 0.2 }, hc: [] }];
const double = (hc) => [{ depuis: '', option: 'hphc', kva: 6, abo: 15, prix: { hp: 0.2, hc: 0.1 }, hc }];

test('1 000 W pendant 24 h font 24 kWh, pas 48', () => {
  assert.equal(c.energie(plat('2026-12-14', 1000)).wh, 24000);
  assert.equal(c.energie(plat('2026-10-25', 1000)).wh, 25000);
  assert.equal(c.energie(plat('2026-03-29', 1000, 60)).wh, 23000);
});

test('la courbe est calée sur le total de la régie', () => {
  const j = { ...plat('2026-12-14', 1000), wh: 24120 };
  proche(c.tranches(j).reduce((s, x) => s + x.wh, 0), 24120, 1e-6);
});

test('heures creuses à la minute', () => {
  proche(c.partCreuse(22 * 60 + 30, 30, [['22:38', '06:38']]), 22 / 30);
  proche(c.partCreuse(6 * 60 + 30, 30, [['22:38', '06:38']]), 8 / 30);
  proche(c.partCreuse(0, 60, [['22:00', '06:00']]), 1);
  proche(c.partCreuse(12 * 60, 60, [['12:30', '14:00'], ['01:00', '07:30']]), 0.5);
  const cout = c.coutJour(plat('2026-12-14', 1000), double([['22:38', '06:38']]));
  proche(cout.creuses, 8000);
  proche(cout.consommation, 16 * 0.2 + 8 * 0.1);
  proche(cout.abonnement, (15 * 12) / 365);
  assert.equal(cout.approche, false);
});

test('les cadrans du compteur passent avant la courbe, la part habituelle en dernier', () => {
  const contrat = double([['22:00', '06:00']]);
  proche(c.coutJour({ ...plat('2026-12-14', 1000), r: { hp: 12000, hc: 12000 } }, contrat).creuses, 12000);
  const estime = c.coutJour({ jour: '2026-12-14', wh: 10000 }, contrat, 0.4);
  proche(estime.creuses, 4000);
  assert.equal(estime.approche, true);
});

test('un changement de prix ne touche pas les jours précédents', () => {
  const contrats = [...base, { ...base[0], depuis: '2026-08-01', prix: { base: 0.3 } }];
  proche(c.coutJour({ jour: '2026-07-31', wh: 10000 }, contrats).consommation, 2);
  proche(c.coutJour({ jour: '2026-08-01', wh: 10000 }, contrats).consommation, 3);
});

test('deux relevés : total exact, réparti sur les seuls jours inconnus', () => {
  const jours = new Map([['2026-12-15', { jour: '2026-12-15', wh: 20000 }]]);
  const releves = [{ t: debutJour('2026-12-14') + 600, base: 1000 }, { t: debutJour('2026-12-17') + 600, base: 1050 }];
  const tous = c.avecReleves(jours, releves);
  proche([...tous.values()].reduce((s, j) => s + j.wh, 0), 50000, 1e-6);
  assert.equal(tous.get('2026-12-15').wh, 20000);
  assert.equal(tous.get('2026-12-14').partiel, true);
  assert.equal(tous.get('2026-12-16').partiel, false);
  assert.equal(tous.get('2026-12-16').estime, true);
  assert.equal(jours.size, 1);
});

test('relevé heures pleines / creuses, et compteur changé', () => {
  const t = debutJour('2026-12-14');
  const tous = c.avecReleves(new Map(), [{ t, hp: 100, hc: 50 }, { t: t + 2880, hp: 120, hc: 60 }, { t: t + 5760, hp: 1, hc: 0 }]);
  assert.equal(tous.size, 2);
  proche(tous.get('2026-12-14').r.hc, 5000);
});

test('un jour déjà connu mais coupé par un relevé ne reçoit pas de consommation en double', () => {
  const jours = new Map([['2026-12-14', { jour: '2026-12-14', wh: 20000 }]]);
  const tous = c.avecReleves(jours, [{ t: debutJour('2026-12-14') + 600, base: 10 }, { t: debutJour('2026-12-14') + 1200, base: 18 }]);
  assert.equal(tous.get('2026-12-14').wh, 20000);
});

test('contrôle des fichiers avec le compteur', () => {
  const jours = new Map(suite('2026-12-01', '2026-12-08').map((j) => [j, plat(j, 1000)]));
  const releves = [{ t: debutJour('2026-12-01') + 45, base: 500 }, { t: debutJour('2026-12-07') + 45, base: 645 }];
  const [r] = c.controles(jours, releves);
  proche(r.fichiers, 144);
  proche(r.ecart, 144 / 145 - 1);
});

test('importer deux fois ne compte pas deux fois ; deux moitiés se complètent', () => {
  const jours = new Map();
  const mesures = plat('2026-12-14', 1000).c.map(([t, dur, w]) => ({ t, dur, w }));
  c.ranger(jours, { courbe: mesures.slice(0, 30) });
  assert.equal(c.courbeComplete(jours.get('2026-12-14')), false);
  c.ranger(jours, { courbe: mesures.slice(20) });
  c.ranger(jours, { courbe: mesures });
  assert.equal(c.energie(jours.get('2026-12-14')).wh, 24000);
  c.ranger(jours, { courbe: plat('2026-12-14', 500, 60).c.map(([t, dur, w]) => ({ t, dur, w })) });
  assert.equal(jours.get('2026-12-14').c.length, 48);
});

test('talon, habitude, projection', () => {
  const jours = new Map(suite('2026-12-01', '2026-12-29').map((jour) => {
    const j = plat(jour, 800);
    for (let i = 4; i < 10; i++) j.c[i][2] = 150;
    return [jour, j];
  }));
  proche(c.talon(jours), 150);
  proche(c.habitude(jours, '2026-12-28'), c.energie(jours.get('2026-12-28')).wh);
  const p = c.projection(jours, base, null, '2026-12-01', '2027-01-01');
  proche(p.wh, c.energie(jours.get('2026-12-01')).wh * 31, 0.01);
  assert.equal(ajouter('2026-12-28', 1), '2026-12-29');
});
