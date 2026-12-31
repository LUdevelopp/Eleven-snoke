// Consommation, coûts et statistiques.
// Un jour vaut { jour, wh?, c?: [[t, dur, w], ...], r?: { hp, hc }, estime? } :
//   wh = énergie donnée par la régie, c = courbe de puissance, r = répartition heures pleines / creuses en Wh,
//   estime = déduit de deux relevés du compteur : le total entre les relevés est exact, pas le détail par jour.

import { ajouter, debutJour, dureeJour, jourSemaine, minutes, suite, versParis } from './temps.js';

/* ---------- Énergie ---------- */

/** Énergie de la courbe : puissance moyenne x durée. Additionner les puissances donnerait le double. */
const integrale = (c) => c.reduce((s, [, dur, w]) => s + (w * dur) / 60, 0);
export const courbeComplete = (j) => !!j?.c && j.c.reduce((s, [, dur]) => s + dur, 0) === dureeJour(j.jour);

/** Énergie d'un jour en Wh : le total de la régie d'abord, sinon la courbe. */
export function energie(j) {
  if (!j) return null;
  if (j.wh != null) return { wh: j.wh, complet: !j.partiel };
  if (!j.c?.length) return null;
  return { wh: integrale(j.c), complet: courbeComplete(j) };
}

/** Courbe calée sur le total de la régie : [{ t, dur, w, wh }] */
export function tranches(j) {
  if (!j?.c) return [];
  const brut = integrale(j.c);
  const k = j.wh != null && brut > 0 && courbeComplete(j) ? j.wh / brut : 1;
  return j.c.map(([t, dur, w]) => ({ t, dur, w, wh: (w * dur * k) / 60 }));
}

/* ---------- Relevés du compteur ---------- */

/** Index total en kWh d'un relevé { t, base } ou { t, hp, hc }. */
export const indexTotal = (r) => (r.base != null ? r.base : r.hp + r.hc);
const comparables = (a, b) => (a.base != null) === (b.base != null) && ['base', 'hp', 'hc'].every((k) => a[k] == null || b[k] >= a[k]);

/** Énergie connue entre deux instants, et minutes sans aucune donnée. */
function connuEntre(jours, debut, fin) {
  let wh = 0;
  const vides = [];
  for (let jour = versParis(debut).jour; debutJour(jour) < fin; jour = ajouter(jour, 1)) {
    const a = Math.max(debut, debutJour(jour));
    const b = Math.min(fin, debutJour(jour) + dureeJour(jour));
    const j = jours.get(jour);
    if (j?.c?.length) {
      let couvert = 0;
      for (const s of tranches(j)) {
        const commun = Math.min(b, s.t + s.dur) - Math.max(a, s.t);
        if (commun > 0) { wh += (s.wh * commun) / s.dur; couvert += commun; }
      }
      if (couvert < b - a) vides.push([jour, b - a - couvert, false]);
    } else if (j?.wh != null && b - a === dureeJour(jour)) wh += j.wh;
    else vides.push([jour, b - a, j?.wh == null]);
  }
  return { wh, vides };
}

/**
 * Complète les jours inconnus avec les relevés du compteur.
 * Entre deux relevés, ce que les fichiers n'expliquent pas est réparti sur les jours sans données.
 */
export function avecReleves(jours, releves) {
  const complets = new Map(jours);
  const ajouts = new Map();
  for (let i = 1; i < releves.length; i++) {
    const [a, b] = [releves[i - 1], releves[i]];
    if (!comparables(a, b)) continue;
    const { wh, vides } = connuEntre(jours, a.t, b.t);
    const total = (indexTotal(b) - indexTotal(a)) * 1000;
    const reste = Math.max(0, total - wh);
    const minutesVides = vides.reduce((s, [, m]) => s + m, 0);
    const partHC = a.hc != null && total > 0 ? ((b.hc - a.hc) * 1000) / total : null;
    for (const [jour, m, remplir] of vides) {
      if (!remplir) continue;
      const x = ajouts.get(jour) ?? { wh: 0, hc: 0, min: 0, detail: true };
      const part = (reste * m) / minutesVides;
      x.wh += part;
      x.min += m;
      if (partHC === null) x.detail = false; else x.hc += part * partHC;
      ajouts.set(jour, x);
    }
  }
  for (const [jour, x] of ajouts) {
    const j = { jour, wh: x.wh, estime: true, partiel: x.min < dureeJour(jour) };
    if (x.detail) j.r = { hp: x.wh - x.hc, hc: x.hc };
    complets.set(jour, j);
  }
  return new Map([...complets].sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** Compare les fichiers au compteur sur les relevés entièrement couverts : [{ debut, fin, compteur, fichiers, ecart }] */
export function controles(jours, releves) {
  const liste = [];
  for (let i = 1; i < releves.length; i++) {
    const [a, b] = [releves[i - 1], releves[i]];
    if (!comparables(a, b)) continue;
    const { wh, vides } = connuEntre(jours, a.t, b.t);
    const compteur = indexTotal(b) - indexTotal(a);
    // L'écran affiche des kWh entiers : sous 20 kWh, l'arrondi pèse plus que l'erreur cherchée.
    if (vides.length || compteur < 20) continue;
    liste.push({ debut: a.t, fin: b.t, compteur, fichiers: wh / 1000, ecart: wh / 1000 / compteur - 1 });
  }
  return liste;
}

/* ---------- Contrat ---------- */

export const NOMS = { base: 'Base', hphc: 'Heures creuses' };

// Tarif réglementé TTC au 1er août 2026 (le même dans les régies que chez EDF), d'après des comparateurs
// concordants : à confirmer sur la facture. Au-delà de 12 kVA, l'abonnement est à saisir.
export function contratReglemente(option = 'base', kva = 6) {
  const abo = { 3: 12.13, 6: 15.86, 9: 19.88, 12: 23.76 }[kva] ?? null;
  const prix = option === 'base' ? { base: kva <= 6 ? 0.2001 : 0.1985 } : { hp: 0.2142, hc: 0.1589 };
  return { depuis: '', option, kva, abo, prix, hc: [['22:00', '06:00']] };
}

/** Le contrat en vigueur un jour donné (liste triée par date ; le premier couvre tout ce qui précède). */
export function contratDu(jour, contrats) {
  let actuel = contrats[0];
  for (const c of contrats) if (c.depuis && c.depuis <= jour) actuel = c;
  return actuel;
}

/** Part d'une tranche en heures creuses, à la minute près (22:38 - 06:38, plages coupées en deux, minuit). */
export function partCreuse(minute, dur, plages) {
  let dedans = 0;
  for (const [a, b] of plages) {
    const debut = minutes(a);
    let fin = minutes(b);
    if (debut === null || fin === null || debut === fin) continue;
    if (fin < debut) fin += 1440;
    for (const saut of [-1440, 0, 1440]) {
      dedans += Math.max(0, Math.min(minute + dur, fin + saut) - Math.max(minute, debut + saut));
    }
  }
  return Math.min(1, dedans / dur);
}

/**
 * Coût d'un jour. Heures creuses, du plus sûr au moins sûr : cadrans du compteur, courbe, part habituelle.
 * `approche` signale tout ce qui n'est pas mesuré directement.
 */
export function coutJour(j, contrats, partHabituelle = null) {
  const e = energie(j);
  if (!e) return null;
  const contrat = contratDu(j.jour, contrats);
  const double = contrat.option === 'hphc';
  let approche = !!j.estime;
  let creuses = 0;
  if (double) {
    const total = j.r ? j.r.hp + j.r.hc : 0;
    if (total > 0) creuses = (e.wh * j.r.hc) / total;
    else if (j.c?.length && (courbeComplete(j) || j.wh == null)) {
      for (const s of tranches(j)) creuses += s.wh * partCreuse(versParis(s.t).minute, s.dur, contrat.hc);
    } else {
      approche = true;
      creuses = e.wh * (partHabituelle ?? 1 / 3);
    }
  }
  const pleines = e.wh - creuses;
  const consommation = double
    ? (pleines * (contrat.prix.hp ?? 0) + creuses * (contrat.prix.hc ?? 0)) / 1000
    : (e.wh * (contrat.prix.base ?? 0)) / 1000;
  const annee = Number(j.jour.slice(0, 4));
  const abonnement = ((contrat.abo ?? 0) * 12) / (dureeAnnee(annee));
  return { jour: j.jour, wh: e.wh, complet: e.complet, double, creuses, pleines, consommation, abonnement, total: consommation + abonnement, approche };
}
const dureeAnnee = (a) => (a % 4 === 0 && (a % 100 !== 0 || a % 400 === 0) ? 366 : 365);

/** Prix du kWh et part d'heures creuses d'une tranche de la courbe. */
export function prixTranche(s, contrats) {
  const { jour, minute } = versParis(s.t);
  const contrat = contratDu(jour, contrats);
  if (contrat.option === 'base') return { prix: contrat.prix.base ?? 0, creuse: 0 };
  const creuse = partCreuse(minute, s.dur, contrat.hc);
  return { prix: creuse * (contrat.prix.hc ?? 0) + (1 - creuse) * (contrat.prix.hp ?? 0), creuse };
}

/* ---------- Périodes et habitudes ---------- */

export function cumul(jours, contrats, part, debut, finExclue) {
  const total = { wh: 0, creuses: 0, pleines: 0, consommation: 0, abonnement: 0, total: 0, connus: 0, double: false, approche: false, jours: suite(debut, finExclue) };
  for (const jour of total.jours) {
    const c = coutJour(jours.get(jour), contrats, part);
    if (!c) continue;
    total.connus++;
    for (const cle of ['wh', 'creuses', 'pleines', 'consommation', 'abonnement', 'total']) total[cle] += c[cle];
    total.double ||= c.double;
    total.approche ||= c.approche;
  }
  return total;
}

/** Part d'heures creuses mesurée sur les 60 derniers jours détaillés. */
export function partHabituelle(jours, contrats) {
  let wh = 0;
  let creuses = 0;
  for (const j of [...jours.values()].filter((x) => x.r || courbeComplete(x)).slice(-60)) {
    const c = coutJour(j, contrats);
    if (!c?.double) continue;
    wh += c.wh;
    creuses += c.creuses;
  }
  return wh ? creuses / wh : null;
}

const moyenne = (v) => v.reduce((a, b) => a + b, 0) / v.length;

/** Puissance qui tourne en permanence : médiane, sur 30 jours, des 3 heures les plus calmes de chaque jour. */
export function talon(jours) {
  const minimums = [];
  for (const j of [...jours.values()].filter(courbeComplete).slice(-30)) {
    const s = tranches(j);
    let mini = Infinity;
    for (let i = 0; i < s.length; i++) {
      let dur = 0;
      let wh = 0;
      for (let k = i; k < s.length && dur < 180; k++) { dur += s[k].dur; wh += s[k].wh; }
      if (dur >= 180) mini = Math.min(mini, (wh * 60) / dur);
    }
    if (mini < Infinity) minimums.push(mini);
  }
  return minimums.length >= 3 ? minimums.sort((a, b) => a - b)[Math.floor(minimums.length / 2)] : null;
}

/** La tranche la plus chargée des 30 derniers jours détaillés. */
export function pointe(jours) {
  let max = null;
  for (const j of [...jours.values()].filter((x) => x.c?.length).slice(-30)) {
    for (const s of tranches(j)) if (!max || s.w > max.w) max = s;
  }
  return max;
}

/** Moyenne des quatre derniers mêmes jours de la semaine. */
export function habitude(jours, jour) {
  const valeurs = [7, 14, 21, 28].map((n) => jours.get(ajouter(jour, -n))).filter((j) => j && !j.estime && energie(j)?.complet).map((j) => energie(j).wh);
  return valeurs.length >= 2 ? moyenne(valeurs) : null;
}

/** Puissance moyenne par jour de semaine et par heure, sur les 8 dernières semaines détaillées. */
export function semaineType(jours) {
  const cases = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => [0, 0]));
  const connus = [...jours.values()].filter((j) => j.c?.length).slice(-56);
  for (const j of connus) {
    for (const s of tranches(j)) {
      const { jour, minute } = versParis(s.t);
      const c = cases[jourSemaine(jour)][Math.floor(minute / 60)];
      c[0] += s.wh;
      c[1] += s.dur;
    }
  }
  return { nombre: connus.length, cases: cases.map((l) => l.map(([wh, dur]) => (dur ? (wh * 60) / dur : null))) };
}

/** Fin de période probable : ce qui est connu, plus la moyenne des 14 derniers jours connus pour le reste. */
export function projection(jours, contrats, part, debut, finExclue) {
  const connu = cumul(jours, contrats, part, debut, finExclue);
  const recents = [...jours.values()].slice(-14).map((j) => coutJour(j, contrats, part)).filter((c) => c?.complet);
  if (!connu.connus || recents.length < 5) return null;
  const manquants = connu.jours.length - connu.connus;
  return {
    wh: connu.wh + moyenne(recents.map((c) => c.wh)) * manquants,
    total: connu.total + moyenne(recents.map((c) => c.total)) * manquants,
  };
}

/** Ajoute une importation aux jours connus. Rend la liste des jours touchés. */
export function ranger(jours, { courbe = [], quotidien = [] }) {
  const touches = new Set();
  const prendre = (jour) => {
    if (!jours.has(jour)) jours.set(jour, { jour });
    touches.add(jour);
    return jours.get(jour);
  };
  const parJour = new Map();
  for (const m of courbe) {
    const { jour } = versParis(m.t);
    if (!parJour.has(jour)) parJour.set(jour, []);
    parJour.get(jour).push([m.t, m.dur, m.w]);
  }
  const couvre = (c) => c.reduce((s, p) => s + p[1], 0);
  for (const [jour, points] of parJour) {
    const j = prendre(jour);
    const ancien = j.c ?? [];
    if (ancien.length && ancien[0][1] !== points[0][1]) {
      // Deux pas différents ne se mélangent pas : le plus complet l'emporte, puis le plus fin.
      const gagne = couvre(points) - couvre(ancien) || ancien[0][1] - points[0][1];
      if (gagne > 0) j.c = points.sort((a, b) => a[0] - b[0]);
      continue;
    }
    const fusion = new Map([...ancien, ...points].map((p) => [p[0], p]));
    j.c = [...fusion.values()].sort((a, b) => a[0] - b[0]);
  }
  for (const q of quotidien) {
    const j = prendre(q.jour);
    j.wh = q.wh;
    if (q.r) j.r = q.r;
  }
  return [...touches];
}
