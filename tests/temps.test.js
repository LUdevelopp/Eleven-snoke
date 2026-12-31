import test from 'node:test';
import assert from 'node:assert/strict';
import { ajouter, debutJour, decalage, depuisParis, dureeJour, jourSemaine, versParis } from '../public/js/temps.js';

test("l'heure de Paris est la même que celle du système, de 2023 à 2030", () => {
  const f = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
  for (let t = Date.UTC(2023, 0, 1) / 60000; t < Date.UTC(2030, 0, 1) / 60000; t += 30 * 7) {
    const { jour, minute } = versParis(t);
    const attendu = f.format(t * 60000);
    assert.equal(`${jour} ${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`, attendu);
    assert.ok(depuisParis(jour, minute).includes(t));
  }
});

test("les jours de changement d'heure durent 23 h et 25 h", () => {
  assert.equal(dureeJour('2026-03-29'), 1380);
  assert.equal(dureeJour('2026-10-25'), 1500);
  assert.equal(dureeJour('2026-12-30'), 1440);
  assert.equal(depuisParis('2026-10-25', 150).length, 2);
  assert.equal(decalage(debutJour('2026-07-01')), 120);
});

test('calendrier', () => {
  assert.equal(ajouter('2026-12-31', 1), '2027-01-01');
  assert.equal(jourSemaine('2026-12-31'), 3);
});
