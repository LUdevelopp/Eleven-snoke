// Données inventées, pour découvrir l'application avant d'importer les siennes. Jamais enregistrées.

import { ajouter, aujourdhui, debutJour, dureeJour, jourSemaine, suite, versParis } from './temps.js';

export function exemple() {
  let graine = 42;
  const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const jours = new Map();
  const fin = aujourdhui();
  for (const jour of suite(ajouter(fin, -400), fin)) {
    const saison = (1 + Math.cos(((Date.parse(jour) / 86400000 - 15) / 365.25) * 2 * Math.PI)) / 2;
    const repos = jourSemaine(jour) >= 5;
    const froid = saison * (0.8 + hasard() * 0.4);
    const c = [];
    for (let m = 0; m < dureeJour(jour); m += 30) {
      const t = debutJour(jour) + m;
      const heure = versParis(t).minute / 60;
      let w = 110 + hasard() * 60 + froid * 190;
      if (heure >= 6.5 && heure < 8.5) w += 500 + hasard() * 700;
      if (heure >= 12 && heure < 13.5) w += (repos ? 900 : 250) + hasard() * 500;
      if (heure >= 18.5 && heure < 22) w += 650 + hasard() * 1100;
      if (heure >= 23 || heure < 1.5) w += 1150 + hasard() * 250; // ballon d'eau chaude
      c.push([t, 30, Math.round(w)]);
    }
    const wh = c.reduce((somme, [, dur, w]) => somme + (w * dur) / 60, 0);
    jours.set(jour, { jour, c, wh: Math.round(wh * (0.998 + hasard() * 0.004)) });
  }
  const total = (a, b) => suite(a, b).reduce((somme, j) => somme + jours.get(j).wh, 0) / 1000;
  const [a, b] = [ajouter(fin, -40), ajouter(fin, -10)];
  return { jours, releves: [{ t: debutJour(a), base: 23140 }, { t: debutJour(b), base: Math.floor(23140.4 + total(a, b)) }] };
}
