// Dates et heures de Paris, quel que soit le fuseau du téléphone.
// Les instants sont en « minutes epoch » (Date.now() / 60000) ; les jours en « AAAA-MM-JJ ».

const JOUR = 1440;
const bornes = new Map();

function dernierDimanche(annee, mois) {
  const fin = new Date(Date.UTC(annee, mois + 1, 0));
  return Date.UTC(annee, mois, fin.getUTCDate() - fin.getUTCDay(), 1) / 60000;
}

/** Décalage de Paris avec UTC, en minutes : 120 l'été, 60 l'hiver. */
export function decalage(t) {
  const annee = new Date(t * 60000).getUTCFullYear();
  if (!bornes.has(annee)) bornes.set(annee, [dernierDimanche(annee, 2), dernierDimanche(annee, 9)]);
  const [ete, hiver] = bornes.get(annee);
  return t >= ete && t < hiver ? 120 : 60;
}

/** Instant -> jour et minute de la journée, à l'heure de Paris. */
export function versParis(t) {
  const local = t + decalage(t);
  const minute = ((local % JOUR) + JOUR) % JOUR;
  return { jour: new Date((local - minute) * 60000).toISOString().slice(0, 10), minute };
}

/**
 * Heure affichée à Paris -> instants possibles, du plus tôt au plus tard.
 * Deux réponses pendant l'heure doublée d'octobre, une seule le reste du temps.
 */
export function depuisParis(jour, minute) {
  const local = Date.parse(`${jour}T00:00:00Z`) / 60000 + minute;
  const possibles = [];
  if (decalage(local - 120) === 120) possibles.push(local - 120);
  if (decalage(local - 60) === 60) possibles.push(local - 60);
  return possibles.length ? possibles : [local - 60]; // heure sautée en mars
}

export const debutJour = (jour) => depuisParis(jour, 0)[0];
export const dureeJour = (jour) => debutJour(ajouter(jour, 1)) - debutJour(jour); // 1380, 1440 ou 1500

export function ajouter(jour, n) {
  return new Date(Date.parse(`${jour}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}
export const ecartJours = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
export const maintenant = () => Math.floor(Date.now() / 60000);
export const aujourdhui = () => versParis(maintenant()).jour;

/** 0 = lundi ... 6 = dimanche */
export const jourSemaine = (jour) => (new Date(`${jour}T00:00:00Z`).getUTCDay() + 6) % 7;
export const lundi = (jour) => ajouter(jour, -jourSemaine(jour));
export const debutMois = (jour) => `${jour.slice(0, 7)}-01`;
export function ajouterMois(jour, n) {
  const [a, m] = jour.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 10);
}

export function suite(debut, finExclue) {
  const jours = [];
  for (let j = debut; j < finExclue; j = ajouter(j, 1)) jours.push(j);
  return jours;
}

const f = (options) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...options });
const formats = {
  long: f({ weekday: 'long', day: 'numeric', month: 'long' }),
  court: f({ weekday: 'short', day: 'numeric', month: 'short' }),
  chiffres: f({ day: '2-digit', month: '2-digit', year: 'numeric' }),
  mois: f({ month: 'long', year: 'numeric' }),
  moisCourt: f({ month: 'short' }),
};
export const ecrire = (jour, format) => formats[format].format(new Date(`${jour}T00:00:00Z`));
export const heure = (minute) => {
  const m = ((minute % JOUR) + JOUR) % JOUR;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export const minutes = (texte) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(texte ?? '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
