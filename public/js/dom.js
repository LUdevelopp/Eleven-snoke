// Petits outils d'affichage. Tout texte passe par textContent : un fichier importé ne peut rien injecter.

export function h(balise, attributs = {}, ...enfants) {
  return remplir(document.createElement(balise), attributs, enfants);
}
export function s(balise, attributs = {}, ...enfants) {
  return remplir(document.createElementNS('http://www.w3.org/2000/svg', balise), attributs, enfants);
}
function remplir(el, attributs, enfants) {
  for (const [nom, v] of Object.entries(attributs)) {
    if (v === null || v === undefined || v === false) continue;
    if (nom.startsWith('on')) el.addEventListener(nom.slice(2), v);
    else if (nom === 'value') el.value = v;
    else el.setAttribute(nom, v === true ? '' : v);
  }
  el.append(...enfants.flat(3).filter((e) => e !== null && e !== undefined && e !== false));
  return el;
}

const TRACES = {
  gauche: 'M15 5l-7 7 7 7', droite: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', fermer: 'M6 6l12 12M18 6L6 18',
  jour: 'M13 3L5 14h6l-1 7 8-11h-6z', periodes: 'M5 20v-7M12 20V5M19 20v-11', habitudes: 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  reglages: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5',
  fichier: 'M14 3H6v18h12V7zM14 3v4h4M12 17v-6M9.5 13.5L12 11l2.5 2.5', compteur: 'M5 3h14v18H5zM8 7h8v4H8zM9 16h.01M15 16h.01',
  coller: 'M9 4H6v17h12V4h-3M9 3h6v4H9z', poubelle: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
};
export const icone = (nom) => s('svg', { class: 'trait', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: TRACES[nom] }));

const nf = (min, max = min) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: min, maximumFractionDigits: max });
const [n0, n1, n2] = [nf(0), nf(1), nf(2)];
export const nombreKWh = (wh) => (Math.abs(wh) < 99995 ? n2 : Math.abs(wh) < 999950 ? n1 : n0).format(wh / 1000);
export const kwh = (wh) => `${nombreKWh(wh)} kWh`;
export const euros = (v) => `${n2.format(v)} €`;
export const watts = (w) => (w >= 1000 ? `${n2.format(w / 1000)} kW` : `${n0.format(w)} W`);
export const pourcent = (v, signe = false) => `${signe && v > 0 ? '+' : ''}${(Math.abs(v) < 0.0995 && v !== 0 ? n1 : n0).format(v * 100)} %`;
export const entier = (v) => n0.format(v);
