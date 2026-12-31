import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { analyser, extraire, FichierIllisible, lireDate, lireHeure, lireLignes, lireTexte } from '../public/js/lecture.js';
import { courbeComplete, energie, ranger } from '../public/js/calcul.js';
import { ajouter, debutJour, ecrire, heure, suite, versParis } from '../public/js/temps.js';

// Vérité de référence : une puissance différente à chaque demi-heure.
const puissance = (t) => 200 + ((t / 30) * 37) % 1900;
function verite(debut, fin) {
  const liste = [];
  for (let t = debutJour(debut); t < debutJour(fin); t += 30) liste.push({ t, w: Math.round(puissance(t)) });
  return liste;
}
const local = (t) => { const { jour, minute } = versParis(t); return `${ecrire(jour, 'chiffres')} ${heure(minute)}:00`; };
const virgule = (n) => String(n).replace('.', ',');

function lire(texte) {
  const lignes = lireTexte(texte)[0];
  const lecture = analyser(lignes);
  assert.ok(lecture, 'tableau reconnu');
  const jours = new Map();
  const extrait = extraire(lignes, lecture);
  ranger(jours, extrait);
  return { lecture, extrait, jours: new Map([...jours].sort()) };
}

function verifier(jours, debut, fin) {
  for (const jour of suite(debut, fin)) {
    const attendu = verite(jour, ajouter(jour, 1)).reduce((s, p) => s + p.w / 2, 0);
    const j = jours.get(jour);
    assert.ok(courbeComplete(j), `${jour} complet`);
    assert.ok(Math.abs(energie(j).wh - attendu) < 1, `${jour} : ${energie(j).wh} Wh au lieu de ${attendu}`);
  }
  assert.equal(jours.size, suite(debut, fin).length);
}

const semaines = [['2026-12-14', '2026-12-21'], ['2026-03-27', '2026-03-31'], ['2026-10-23', '2026-10-27']];

for (const [debut, fin] of semaines) {
  const points = verite(debut, fin);
  const cas = {
    'début ; fin ; kW': `debut;fin;kW\n${points.map((p) => `${local(p.t)};${local(p.t + 30)};"${virgule(p.w / 1000)}"`).join('\n')}`,
    'horodate de fin, en W': `Identifiant PRM;Type de donnees;Date de debut;Date de fin;Grandeur physique;Grandeur metier;Etape metier;Unite;Pas en minutes\n00000000000000;Courbe de charge;01/01/2026;02/01/2026;Energie active;Consommation;Comptage Brut;W;30\nHorodate;Valeur\n${points.map((p) => `${new Date((p.t + 30) * 60000).toISOString().slice(0, 19)}+00:00;${p.w}`).join('\n')}`,
    'date et heure séparées, début, kWh, plus récent en haut': `Consommation\n\nDate;Heure;Consommation (kWh)\n${[...points].reverse().map((p) => `${local(p.t).replace(' ', ';')};${virgule(p.w / 2000)}`).join('\n')}`,
    'fin d’intervalle, Wh, virgule comme séparateur': `date,energie Wh\n${points.map((p) => `${local(p.t + 30)},${p.w / 2}`).join('\n')}`,
    'page web enregistrée en .xls': `<html><table><tr><th>D&eacute;but</th><th>Fin</th><th>Puissance (W)</th></tr>${points.map((p) => `<tr><td>${local(p.t)}</td><td>${local(p.t + 30)}</td><td>${p.w}</td></tr>`).join('')}</table></html>`,
  };
  for (const [nom, texte] of Object.entries(cas)) {
    test(`courbe du ${debut} : ${nom}`, () => {
      const { jours, lecture } = lire(texte);
      assert.equal(lecture.nature, 'courbe');
      assert.equal(lecture.sur, true);
      verifier(jours, debut, fin);
    });
  }
}

test("l'heure doublée d'octobre ne perd aucune mesure, même fichier inversé", () => {
  const points = verite('2026-10-25', '2026-10-26');
  assert.equal(points.length, 50);
  const { extrait } = lire(`Début;Fin;Valeur (en kW)\n${[...points].reverse().map((p) => `${local(p.t)};${local(p.t + 30)};${virgule(p.w / 1000)}`).join('\n')}`);
  assert.equal(extrait.courbe.length, 50);
});

test('une ligne par jour, une colonne par demi-heure', () => {
  for (const decalageColonnes of [0, 30]) {
    const colonnes = Array.from({ length: 48 }, (_, i) => heure(i * 30 + decalageColonnes));
    const lignes = suite('2026-12-14', '2026-12-18').map((jour) => [ecrire(jour, 'chiffres'), ...verite(jour, ajouter(jour, 1)).map((p) => p.w)].join(';'));
    const { jours } = lire(`Puissance en W\nDate;${colonnes.join(';')}\n${lignes.join('\n')}`);
    verifier(jours, '2026-12-14', '2026-12-18');
  }
});

test('pas horaire', () => {
  const lignes = Array.from({ length: 48 }, (_, h) => `${local(debutJour('2026-12-14') + h * 60)};${virgule(0.5 + (h % 5) / 10)}`);
  const { jours } = lire(`Date;Consommation kWh\n${lignes.join('\n')}`);
  assert.ok(courbeComplete(jours.get('2026-12-15')));
  assert.equal(jours.get('2026-12-14').c[1][2], 600);
});

test('consommation par jour, avec heures pleines et creuses', () => {
  const { jours, lecture } = lire('Date;Heures pleines (kWh);Heures creuses (kWh);Total (kWh)\n01/12/2026;8,2;4,1;12,3\n02/12/2026;9,0;5,0;14,0\n03/12/2026;7;3;10');
  assert.equal(lecture.nature, 'jour');
  assert.equal(jours.get('2026-12-01').wh, 12300);
  assert.deepEqual(jours.get('2026-12-02').r, { hp: 9000, hc: 5000 });
});

test("les colonnes de prix, de température et de production ne sont pas prises pour de l'énergie", () => {
  const { jours } = lire('Date;Température;Coût (€);Consommation (kWh);Production (kWh)\n01/12/2026;4;2,50;12,3;1\n02/12/2026;5;2,60;13;2');
  assert.equal(jours.get('2026-12-01').wh, 12300);
});

test('index quotidiens : reconnus par leur titre ou parce qu’ils montent', () => {
  const lignes = suite('2026-12-01', '2026-12-11').map((j, i) => `${ecrire(j, 'chiffres')};${23450 + i * 14}`).join('\n');
  for (const titre of ['Index (kWh)', 'Valeur (kWh)']) {
    const { lecture, extrait } = lire(`Date;${titre}\n${lignes}`);
    assert.equal(lecture.nature, 'index');
    assert.deepEqual(extrait.releves[1], { t: debutJour('2026-12-02'), base: 23464 });
  }
});

test('unité absente : devinée, et signalée comme telle', () => {
  const points = verite('2026-12-14', '2026-12-16');
  const { lecture, jours } = lire(`Date;Valeur\n${points.map((p) => `${local(p.t)};${virgule(p.w / 1000)}`).join('\n')}`);
  assert.equal(lecture.sur, false);
  assert.equal(lecture.unite, 'kW');
  verifier(jours, '2026-12-14', '2026-12-16');
});

test('vrai fichier Excel (openpyxl), dates natives, première feuille sans rapport', async () => {
  const octets = await readFile(new URL('./exemple.xlsx', import.meta.url));
  const feuilles = await lireLignes(new File([octets], 'exemple.xlsx'));
  assert.equal(feuilles.length, 3);
  assert.equal(analyser(feuilles[0]), null);
  const jours = new Map();
  ranger(jours, extraire(feuilles[1], analyser(feuilles[1])));
  assert.equal(jours.size, 2);
  assert.ok([...jours.values()].every(courbeComplete));
  assert.equal(Math.round(energie(jours.get('2026-12-14')).wh), 24000);
  const parJour = extraire(feuilles[2], analyser(feuilles[2])).quotidien;
  assert.deepEqual(parJour[0], { jour: '2026-12-14', wh: 24010 });
});

test('refus clairs', async () => {
  await assert.rejects(lireLignes(new File(['%PDF-1.7'], 'a.csv')), FichierIllisible);
  assert.equal(analyser(lireTexte('bonjour\ntout le monde')[0]), null);
  assert.equal(lireDate('31/02/2026'), null);
  assert.equal(lireDate('14,5'), null);
  assert.equal(lireHeure('00:30 - 01:00'), 30);
});
