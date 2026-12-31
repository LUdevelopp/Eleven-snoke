import * as calcul from './calcul.js';
import * as stock from './stock.js';
import { entier, euros, h, icone, kwh, nombreKWh, pourcent, s, watts } from './dom.js';
import { exemple } from './exemple.js';
import { graphe } from './graphe.js';
import { analyser, extraire, FichierIllisible, lireLignes, lireTexte, nombre } from './lecture.js';
import {
  ajouter, ajouterMois, aujourdhui, debutJour, debutMois, depuisParis, dureeJour, ecrire, heure, lundi, maintenant, suite, versParis,
} from './temps.js';

const ecran = document.getElementById('ecran');
const feuille = document.getElementById('feuille');
const ONGLETS = { jour: 'Jour', periodes: 'Périodes', habitudes: 'Habitudes', reglages: 'Réglages' };

/* ---------- État ---------- */

const etat = {
  jours: new Map(), releves: [], contrats: [calcul.contratReglemente()], contratVu: false, // ce qui est enregistré
  tous: new Map(), part: null, // ce qui en est déduit
  mien: null, memoire: true, onglet: 'jour', jour: null, periode: 'mois', debut: null, unite: 'kwh', contratEdite: 0,
};

function recalculer() {
  etat.tous = calcul.avecReleves(etat.jours, etat.releves);
  etat.part = calcul.partHabituelle(etat.tous, etat.contrats);
}

async function enregistrer(action) {
  if (etat.mien) return; // l'exemple ne s'enregistre jamais
  try {
    await action();
  } catch {
    etat.memoire = false;
  }
}
const garderReleves = () => enregistrer(() => stock.ecrireReglage('releves', etat.releves));
const garderContrats = () => enregistrer(async () => {
  await stock.ecrireReglage('contrats', etat.contrats);
  await stock.ecrireReglage('contratVu', etat.contratVu);
});

async function charger() {
  try {
    const jours = await stock.lireJours();
    etat.jours = new Map(jours.map((j) => [j.jour, j]));
    etat.releves = (await stock.lireReglage('releves')) ?? [];
    etat.contrats = (await stock.lireReglage('contrats')) ?? etat.contrats;
    etat.contratVu = (await stock.lireReglage('contratVu')) ?? false;
  } catch {
    etat.memoire = false;
  }
}

function voirExemple() {
  etat.mien = { jours: etat.jours, releves: etat.releves, contrats: etat.contrats, contratVu: etat.contratVu };
  Object.assign(etat, exemple(), { contrats: [calcul.contratReglemente('hphc', 6)], contratVu: true });
  repartir('jour');
}
function quitterExemple() {
  Object.assign(etat, etat.mien, { mien: null });
  repartir('jour');
}
function repartir(onglet) {
  recalculer();
  Object.assign(etat, { jour: null, debut: null, contratEdite: etat.contrats.length - 1, onglet });
  afficher();
}

let finMessage;
function dire(texte, duree = 3500) {
  const p = document.getElementById('message');
  p.textContent = texte;
  clearTimeout(finMessage);
  finMessage = setTimeout(() => { p.textContent = ''; }, duree);
}

/** Annonce une réussite, sans prétendre que c'est gardé quand la mémoire est refusée. */
const reussi = (texte) => (etat.memoire ? dire(texte) : dire(`${texte}, mais cet affichage ne garde rien : fais une copie dans Réglages.`, 8000));

/* ---------- Cadre ---------- */

function afficher() {
  const vide = !etat.tous.size && !etat.releves.length && etat.onglet !== 'reglages';
  document.getElementById('onglets').replaceChildren(...Object.entries(ONGLETS).map(([cle, nom]) =>
    h('button', { type: 'button', 'aria-current': etat.onglet === cle ? 'page' : null, onclick: () => aller(cle) }, icone(cle), nom)));
  ecran.replaceChildren(...[vide ? accueil() : { jour: ecranJour, periodes: ecranPeriodes, habitudes: ecranHabitudes, reglages: ecranReglages }[etat.onglet]()].flat());
}
function aller(onglet) {
  etat.onglet = onglet;
  afficher();
  scrollTo(0, 0);
}

const bouton = (texte, action, classe = '', nomIcone = null) =>
  h('button', { type: 'button', class: `bouton ${classe}`, onclick: action }, nomIcone && icone(nomIcone), texte);
const barre = (titre) => [
  h('div', { class: 'barre' }, h('h1', {}, titre),
    h('button', { type: 'button', class: 'icone plus', 'aria-label': 'Ajouter des données', onclick: ouvrirAjout }, icone('plus'))),
  etat.mien && h('div', { class: 'exemple' }, "Exemple, pas tes données", h('button', { type: 'button', class: 'lien', onclick: quitterExemple }, 'Quitter')),
];
const navigation = (titre, avant, apres) => h('div', { class: 'navigation' },
  h('button', { type: 'button', class: 'icone', 'aria-label': 'Précédent', disabled: !avant, onclick: avant }, icone('gauche')),
  h('strong', {}, titre),
  h('button', { type: 'button', class: 'icone', 'aria-label': 'Suivant', disabled: !apres, onclick: apres }, icone('droite')));
const segments = (options, actuel, choisir, nom) => h('div', { class: 'segments', role: 'group', 'aria-label': nom },
  Object.entries(options).map(([cle, texte]) => h('button', { type: 'button', 'aria-pressed': String(cle === actuel), onclick: () => choisir(cle) }, texte)));
const grand = (valeur, unite) => h('p', { class: 'grand' }, valeur, h('small', {}, unite));
const tableau = (titres, lignes) => h('details', {}, h('summary', {}, 'Tous les chiffres'),
  h('div', { class: 'scroll' }, h('table', {},
    h('thead', {}, h('tr', {}, titres.map((t) => h('th', { scope: 'col' }, t)))),
    h('tbody', {}, lignes.map((l) => h('tr', {}, l.map((c) => h('td', {}, c))))))));
const legende = (c) => h('ul', { class: 'legende' },
  [['hp', 'Heures pleines', c.pleines], ['hc', 'Heures creuses', c.creuses]].map(([classe, nom, wh]) =>
    h('li', {}, h('i', { class: classe }), nom, h('b', {}, kwh(wh)))));
const contratAConfirmer = () => !etat.contratVu && h('section', { class: 'carte large' },
  h('h2', {}, 'Indique ton contrat'), h('p', {}, 'Les euros utilisent le tarif réglementé Base 6 kVA. Avec les prix de ta facture, ils seront exacts.'),
  bouton('Ouvrir mon contrat', () => aller('reglages')));

function accueil() {
  return h('section', { class: 'vide' },
    s('svg', { class: 'compteur', viewBox: '0 0 230 190', 'aria-hidden': 'true' },
      s('rect', { x: 4, y: 4, width: 222, height: 182, rx: 22, fill: 'none', stroke: 'currentColor', 'stroke-width': 6 }),
      s('rect', { x: 32, y: 32, width: 166, height: 84, rx: 10, fill: 'currentColor' }),
      s('g', { fill: 'var(--ecran)' }, [22, 34, 28, 46, 58, 40, 26].map((v, i) => s('rect', { x: 50 + i * 19, y: 104 - v, width: 13, height: v, rx: 4 }))),
      s('g', { fill: 'currentColor' }, s('circle', { cx: 60, cy: 150, r: 11 }), s('circle', { cx: 170, cy: 150, r: 11 }), s('rect', { x: 92, y: 145, width: 46, height: 10, rx: 5 }))),
    h('h1', {}, 'Ta consommation, au plus près du compteur'),
    h('p', {}, 'Tout reste sur ton téléphone.'),
    bouton('Importer le fichier de la régie', choisirFichier, '', 'fichier'),
    bouton('Saisir un relevé du compteur', ouvrirReleve, 'leger', 'compteur'),
    bouton('Voir un exemple', voirExemple, 'leger', 'periodes'));
}

/* ---------- Jour ---------- */

function ecranJour() {
  const connus = [...etat.tous.keys()];
  if (!connus.length) return premierReleve();
  if (!etat.tous.has(etat.jour)) etat.jour = connus.at(-1);
  const j = etat.tous.get(etat.jour);
  const rang = connus.indexOf(etat.jour);
  const vers = (jour) => jour && (() => { etat.jour = jour; afficher(); });
  const c = calcul.coutJour(j, etat.contrats, etat.part);
  const norme = calcul.habitude(etat.tous, etat.jour);
  const ecart = norme && c.complet && !j.estime ? c.wh / norme - 1 : null;
  const nomJour = ecrire(etat.jour, 'long').split(' ')[0];

  return [
    h('header', { class: 'ecran' }, barre('Conso Linky'),
      navigation(ecrire(etat.jour, 'long'), vers(connus[rang - 1]), vers(connus[rang + 1])),
      grand(nombreKWh(c.wh), 'kWh'),
      h('p', { class: 'sous' }, h('b', {}, euros(c.total)), h('span', {}, `dont ${euros(c.abonnement)} d'abonnement`)),
      ecart !== null && h('p', { class: 'note' }, Math.abs(ecart) < 0.03 ? `Comme un ${nomJour} habituel` : `${pourcent(Math.abs(ecart))} de ${ecart > 0 ? 'plus' : 'moins'} qu'un ${nomJour} habituel`),
      j.estime ? h('p', { class: 'note' }, 'Estimé entre deux relevés du compteur') : !c.complet && h('p', { class: 'note' }, 'Journée incomplète')),
    h('div', { class: 'bande' }, courbeDuJour(j, c), contratAConfirmer()),
  ];
}

function premierReleve() {
  return [h('header', { class: 'ecran' }, barre('Conso Linky'),
    navigation(`Relevé du ${ecrire(versParis(etat.releves.at(-1).t).jour, 'long')}`, null, null),
    grand(entier(calcul.indexTotal(etat.releves.at(-1))), 'kWh'),
    h('p', { class: 'note' }, "C'est l'index du compteur. Ta consommation s'affichera au prochain relevé.")),
  h('div', { class: 'bande' }, h('section', { class: 'carte large' }, h('h2', {}, 'Ajoute la suite'),
    bouton('Importer le fichier de la régie', choisirFichier, '', 'fichier'), bouton('Saisir un autre relevé', ouvrirReleve, 'leger', 'compteur')))];
}

function courbeDuJour(j, c) {
  const tranches = calcul.tranches(j);
  if (!tranches.length) {
    return h('section', { class: 'carte large' }, h('h2', {}, 'Pas de détail pour ce jour'),
      h('p', {}, "Pour voir la courbe heure par heure, importe le fichier «\u00a0par demi-heure\u00a0» ou «\u00a0courbe de charge\u00a0» de la régie."),
      c.double && legende(c), bouton('Importer un fichier', choisirFichier, 'leger', 'fichier'));
  }
  const debut = debutJour(j.jour);
  const duree = dureeJour(j.jour);
  const details = tranches.map((x) => ({ ...x, ...calcul.prixTranche(x, etat.contrats) }));
  const max = details.reduce((a, b) => (b.w > a.w ? b : a));
  const min = details.reduce((a, b) => (b.w < a.w ? b : a));
  const heures = (x) => `${heure(versParis(x.t).minute)} - ${heure(versParis(x.t + x.dur).minute)}`;
  const lecture = h('p', { class: 'lecture', 'aria-live': 'polite' });
  const lire = (i) => {
    const x = i === null ? null : details[i];
    lecture.replaceChildren(h('b', {}, x ? watts(x.w) : 'Puissance moyenne'),
      h('span', {}, x ? `${heures(x)}, ${entier(x.wh)} Wh, ${euros((x.wh / 1000) * x.prix)}` : 'Touche une barre pour lire sa valeur'));
  };
  lire(null);
  return h('section', { class: 'carte large' }, lecture,
    graphe({
      titre: `Puissance du ${ecrire(j.jour, 'long')}, maximum ${watts(max.w)} à ${heure(versParis(max.t).minute)}`,
      colonnes: details.map((x) => ({ a: (x.t - debut) / duree, b: (x.t + x.dur - debut) / duree, parts: [{ v: x.w, classe: c.double ? (x.creuse >= 0.5 ? 'hc' : 'hp') : 'seul' }] })),
      reperes: [0, 6, 12, 18, 24].map((n) => ({ p: n === 24 ? 1 : (depuisParis(j.jour, n * 60)[0] - debut) / duree, texte: `${n} h` })),
      format: (v) => `${entier(v)} W`, choisir: lire,
    }),
    c.double && legende(c),
    h('dl', { class: 'chiffres' },
      h('div', {}, h('dt', {}, 'Maximum'), h('dd', {}, watts(max.w), h('small', {}, heures(max)))),
      h('div', {}, h('dt', {}, 'Minimum'), h('dd', {}, watts(min.w), h('small', {}, heures(min))))),
    tableau(['Heure', 'Puissance', 'Énergie', 'Coût'], details.map((x) => [heure(versParis(x.t).minute), watts(x.w), `${entier(x.wh)} Wh`, `${(x.wh / 1000 * x.prix).toFixed(3).replace('.', ',')} €`])));
}

/* ---------- Périodes ---------- */

const PERIODES = {
  semaine: { nom: 'Semaine', debut: lundi, saut: (d, n) => ajouter(d, 7 * n), titre: (d) => `${ecrire(d, 'court')} - ${ecrire(ajouter(d, 6), 'court')}` },
  mois: { nom: 'Mois', debut: debutMois, saut: ajouterMois, titre: (d) => ecrire(d, 'mois') },
  annee: { nom: 'Année', debut: (j) => `${j.slice(0, 4)}-01-01`, saut: (d, n) => ajouterMois(d, 12 * n), titre: (d) => d.slice(0, 4) },
};

function ecranPeriodes() {
  const connus = [...etat.tous.keys()];
  if (!connus.length) return premierReleve();
  const type = PERIODES[etat.periode];
  const debut = type.debut(etat.debut ?? connus.at(-1));
  const fin = type.saut(debut, 1);
  const somme = (a, b) => calcul.cumul(etat.tous, etat.contrats, etat.part, a, b);
  const total = somme(debut, fin);
  const vers = (d) => () => { etat.debut = d; afficher(); };
  const enEuros = etat.unite === 'eur';

  const groupes = etat.periode === 'annee'
    ? Array.from({ length: 12 }, (_, m) => ajouterMois(debut, m)).map((m) => ({ jour: m, nom: ecrire(m, 'mois'), court: ecrire(m, 'moisCourt').slice(0, 1).toUpperCase(), c: somme(m, ajouterMois(m, 1)) }))
    : total.jours.map((jour) => ({ jour, nom: ecrire(jour, 'long'), court: etat.periode === 'semaine' ? ecrire(jour, 'court').slice(0, 3) : String(Number(jour.slice(8))), c: somme(jour, ajouter(jour, 1)) }));
  const partEuros = (c, creuse) => { // seule l'énergie est tracée ; l'abonnement est donné à part
    if (!c.double) return creuse ? 0 : c.consommation;
    const contrat = calcul.contratDu(c.jours[0], etat.contrats);
    const hc = Math.min(c.consommation, (c.creuses / 1000) * (contrat.prix.hc ?? 0));
    return creuse ? hc : c.consommation - hc;
  };
  const parts = (c) => (total.double
    ? [{ v: enEuros ? partEuros(c, true) : c.creuses / 1000, classe: 'hc' }, { v: enEuros ? partEuros(c, false) : c.pleines / 1000, classe: 'hp' }]
    : [{ v: enEuros ? c.consommation : c.wh / 1000, classe: 'seul' }]);

  const lecture = h('p', { class: 'lecture', 'aria-live': 'polite' });
  const lire = (i) => {
    const g = i === null ? null : groupes[i];
    if (!g) return lecture.replaceChildren(h('b', {}, enEuros ? "Coût de l'énergie" : etat.periode === 'annee' ? 'Par mois' : 'Par jour'), h('span', {}, 'Touche une barre pour lire sa valeur'));
    const ouvrir = etat.periode === 'annee'
      ? () => { Object.assign(etat, { periode: 'mois', debut: g.jour }); afficher(); }
      : () => { etat.jour = g.jour; aller('jour'); };
    lecture.replaceChildren(...(g.c.connus
      ? [h('button', { type: 'button', class: 'lien', onclick: ouvrir }, 'Ouvrir'), h('b', {}, kwh(g.c.wh)), h('span', {}, `${g.nom}, ${euros(g.c.total)}`)]
      : [h('b', {}, 'Pas de données'), h('span', {}, g.nom)]));
    return undefined;
  };
  lire(null);

  // Comparaison à durée égale : seulement les jours connus des deux côtés.
  const avant = type.saut(debut, -1);
  const communs = total.jours.map((jour, i) => [jour, ajouter(avant, i)]).filter(([a, b]) => b < debut && etat.tous.has(a) && etat.tous.has(b));
  const wh = (jour) => calcul.energie(etat.tous.get(jour))?.wh ?? 0;
  const [ici, laBas] = communs.reduce(([a, b], [x, y]) => [a + wh(x), b + wh(y)], [0, 0]);
  const evolution = communs.length >= Math.min(5, total.connus) && laBas > 0 ? ici / laBas - 1 : null;
  const enCours = fin > connus.at(-1) && fin > aujourdhui();
  const prevu = enCours && total.connus < total.jours.length ? calcul.projection(etat.tous, etat.contrats, etat.part, debut, fin) : null;
  const pas = etat.periode === 'mois' ? [1, 8, 15, 22, 29] : null;
  const moyenne = total.connus ? total.wh / total.connus : 0;

  return [
    h('header', { class: 'ecran' }, barre('Périodes'),
      segments(Object.fromEntries(Object.entries(PERIODES).map(([k, p]) => [k, p.nom])), etat.periode, (p) => { Object.assign(etat, { periode: p }); afficher(); }, 'Durée'),
      navigation(type.titre(debut), debut > connus[0] && vers(avant), fin <= connus.at(-1) && vers(fin)),
      grand(nombreKWh(total.wh), 'kWh'),
      h('p', { class: 'sous' }, h('b', {}, euros(total.total)), h('span', {}, `dont ${euros(total.abonnement)} d'abonnement`)),
      total.connus < total.jours.length && h('p', { class: 'note' }, `${total.connus} jour${total.connus > 1 ? 's' : ''} sur ${total.jours.length}`)),
    h('div', { class: 'bande' },
      h('section', { class: 'carte large' },
        segments({ kwh: 'kWh', eur: 'Euros' }, etat.unite, (u) => { etat.unite = u; afficher(); }, 'Unité'),
        lecture,
        graphe({
          titre: `Consommation, ${type.titre(debut)} : ${kwh(total.wh)}`,
          colonnes: groupes.map((g, i) => ({ a: i / groupes.length, b: (i + 1) / groupes.length, parts: parts(g.c) })),
          reperes: groupes.map((g, i) => ({ p: (i + 0.5) / groupes.length, texte: g.court, i })).filter((r) => !pas || pas.includes(r.i + 1)),
          format: (v) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}${enEuros ? ' €' : ''}`, choisir: lire,
        }),
        total.double && legende(total),
        h('dl', { class: 'chiffres' },
          h('div', {}, h('dt', {}, 'Moyenne par jour'), h('dd', {}, kwh(moyenne))),
          evolution !== null && h('div', {}, h('dt', {}, `Par rapport ${{ semaine: 'à la semaine', mois: 'au mois', annee: "à l'année" }[etat.periode]} d'avant`),
            h('dd', {}, pourcent(evolution, true), h('small', {}, `sur ${communs.length} jours comparables`))),
          prevu && h('div', {}, h('dt', {}, 'À ce rythme, au total'), h('dd', {}, euros(prevu.total), h('small', {}, kwh(prevu.wh))))),
        tableau([etat.periode === 'annee' ? 'Mois' : 'Jour', 'kWh', 'Coût'], groupes.filter((g) => g.c.connus).map((g) => [g.nom, nombreKWh(g.c.wh), euros(g.c.total)])))),
  ];
}

/* ---------- Habitudes ---------- */

function ecranHabitudes() {
  const permanent = calcul.talon(etat.tous);
  const max = calcul.pointe(etat.tous);
  const type = calcul.semaineType(etat.tous);
  const kva = calcul.contratDu(aujourdhui(), etat.contrats).kva;
  const recents = [...etat.tous.values()].slice(-60).map((j) => calcul.coutJour(j, etat.contrats, etat.part)).filter(Boolean);
  const wh = recents.reduce((t, c) => t + c.wh, 0);
  const prix = wh ? recents.reduce((t, c) => t + c.consommation, 0) / wh : 0;
  const en30 = (permanent ?? 0) * 24 * 30;

  return [
    h('header', { class: 'ecran' }, barre('Habitudes'),
      permanent === null
        ? h('p', { class: 'note' }, "Il faut au moins trois jours de courbe par demi-heure pour cet écran.")
        : [navigationFixe('Ce qui tourne en permanence'), grand(entier(permanent), 'W'),
          h('p', { class: 'sous' }, h('b', {}, `${euros(en30 * prix)} en 30 jours`), h('span', {}, `${kwh(en30)}, hors abonnement`)),
          h('p', { class: 'note' }, 'Box, frigo, veilles, chauffage : ta consommation aux heures les plus calmes')]),
    h('div', { class: 'bande' },
      type.nombre >= 3 && semaine(type),
      max && h('section', { class: 'carte' }, h('h2', {}, 'Ton plus gros appel'),
        h('dl', { class: 'chiffres' }, h('div', {}, h('dt', {}, 'Sur une tranche, en 30 jours'), h('dd', {}, watts(max.w), h('small', {}, `${ecrire(versParis(max.t).jour, 'long')} à ${heure(versParis(max.t).minute)}`))),
          h('div', {}, h('dt', {}, `De tes ${kva} kVA`), h('dd', {}, pourcent(max.w / (kva * 1000)))))),
      controle()),
  ];
}
const navigationFixe = (texte) => h('p', { class: 'note' }, texte);

const LUNDI = '2024-01-01';
function semaine({ cases, nombre: jours }) {
  const valeurs = cases.flat().filter((v) => v !== null);
  const [bas, haut] = [Math.min(...valeurs), Math.max(...valeurs)];
  const niveau = (v) => Math.min(6, Math.floor(((v - bas) / (haut - bas || 1)) * 7));
  const lecture = h('p', { class: 'lecture', 'aria-live': 'polite' }, h('b', {}, 'Ta semaine type'), h('span', {}, `Moyenne de ${jours} jours, heure par heure`));
  const lire = (e, d, n, v) => {
    for (const b of e.currentTarget.parentElement.querySelectorAll('[aria-pressed=true]')) b.setAttribute('aria-pressed', 'false');
    e.currentTarget.setAttribute('aria-pressed', 'true');
    lecture.replaceChildren(h('b', {}, watts(v)), h('span', {}, `${ecrire(ajouter(LUNDI, d), 'long').split(' ')[0]}, de ${n} h à ${n + 1} h`));
  };
  return h('section', { class: 'carte large' }, lecture,
    h('div', { class: 'chaleur' },
      cases.map((ligne, d) => [h('span', {}, ecrire(ajouter(LUNDI, d), 'court').slice(0, 3)),
        ligne.map((v, n) => (v === null ? h('span') : h('button', { type: 'button', class: `n${niveau(v)}`, 'aria-pressed': 'false', 'aria-label': `${n} h, ${watts(v)}`, tabindex: n ? -1 : 0, onclick: (e) => lire(e, d, n, v), onkeydown: voisin })))]),
      h('span'), [0, 6, 12, 18].map((n) => h('span', { class: 'h' }, `${n} h`))),
    h('p', { class: 'echelle' }, h('span', {}, watts(bas)), [0, 1, 2, 3, 4, 5, 6].map((n) => h('i', { class: `n${n}` })), h('span', {}, watts(haut))));
}
function voisin(e) {
  const pas = { ArrowLeft: 'previousElementSibling', ArrowRight: 'nextElementSibling' }[e.key];
  const autre = pas && e.currentTarget[pas];
  if (autre?.tagName !== 'BUTTON') return;
  e.preventDefault();
  autre.focus();
  autre.click();
}

function controle() {
  const liste = calcul.controles(etat.jours, etat.releves);
  const dernier = liste.at(-1);
  return h('section', { class: 'carte' }, h('h2', {}, 'Contrôle avec le compteur'),
    dernier
      ? [h('dl', { class: 'chiffres' },
        h('div', {}, h('dt', {}, 'Écart mesuré'), h('dd', {}, Math.abs(dernier.ecart) < 0.001 ? 'Aucun' : pourcent(dernier.ecart, true))),
        h('div', {}, h('dt', {}, 'Compteur'), h('dd', {}, `${entier(dernier.compteur)} kWh`, h('small', {}, `fichiers : ${kwh(dernier.fichiers * 1000)}`)))),
      h('p', {}, `Du ${ecrire(versParis(dernier.debut).jour, 'chiffres')} au ${ecrire(versParis(dernier.fin).jour, 'chiffres')}.`),
      Math.abs(dernier.ecart) > 0.03 && h('p', { class: 'alerte' }, "Écart anormal : un fichier a peut-être été importé avec la mauvaise unité.")]
      : h('p', {}, "Fais deux relevés à quelques jours d'écart (20 kWh ou plus), puis importe le fichier de la régie : tu sauras si tout tombe juste."),
    bouton('Saisir un relevé', ouvrirReleve, 'leger', 'compteur'));
}

/* ---------- Réglages ---------- */

function ecranReglages() {
  return [
    h('header', { class: 'ecran' }, barre('Réglages')),
    h('div', { class: 'bande' }, carteContrat(), carteDonnees()),
  ];
}

function carteContrat() {
  const contrats = etat.contrats;
  const n = Math.min(etat.contratEdite, contrats.length - 1);
  const c = structuredClone(contrats[n]);
  const champs = h('div', { class: 'champs' });
  const decimal = (valeur) => (valeur == null ? '' : String(valeur).replace('.', ','));
  const prix = (nom, lire, ecrireValeur, id) => h('label', {}, nom, h('input', { id, inputmode: 'decimal', autocomplete: 'off', value: decimal(lire()), oninput: (e) => ecrireValeur(nombre(e.target.value)) }));

  function dessiner() {
    champs.replaceChildren(...[
      n > 0 && h('label', {}, 'À partir du', h('input', { id: 'contrat-depuis', type: 'date', value: c.depuis, onchange: (e) => { c.depuis = e.target.value; } })),
      segments(calcul.NOMS, c.option, (o) => { Object.assign(c, calcul.contratReglemente(o, c.kva), { depuis: c.depuis, hc: c.hc }); dessiner(); }, 'Option tarifaire'),
      h('div', { class: 'deux' },
        h('label', {}, 'Puissance', h('select', { id: 'contrat-kva', onchange: (e) => { const k = Number(e.target.value); Object.assign(c, calcul.contratReglemente(c.option, k), { depuis: c.depuis, hc: c.hc }); dessiner(); } },
          [3, 6, 9, 12, 15, 18, 24, 30, 36].map((k) => h('option', { value: k, selected: k === c.kva }, `${k} kVA`)))),
        prix('Abonnement (€/mois)', () => c.abo, (v) => { c.abo = v; }, 'contrat-abo')),
      c.option === 'base'
        ? prix('Prix du kWh (€)', () => c.prix.base, (v) => { c.prix.base = v; }, 'prix-base')
        : [h('div', { class: 'deux' }, prix('Heures pleines (€/kWh)', () => c.prix.hp, (v) => { c.prix.hp = v; }, 'prix-hp'), prix('Heures creuses (€/kWh)', () => c.prix.hc, (v) => { c.prix.hc = v; }, 'prix-hc')),
          h('p', {}, 'Tes horaires creux, écrits sur ta facture'),
          c.hc.map((plage, i) => h('div', { class: 'plage' },
            [0, 1].map((b) => h('input', { id: `hc-${i}-${b}`, type: 'time', 'aria-label': b ? 'Fin' : 'Début', value: plage[b], onchange: (e) => { plage[b] = e.target.value; } })),
            h('button', { type: 'button', class: 'icone', 'aria-label': 'Retirer cette plage', disabled: c.hc.length < 2, onclick: () => { c.hc.splice(i, 1); dessiner(); } }, icone('poubelle')))),
          h('button', { type: 'button', class: 'lien', onclick: () => { c.hc.push(['12:00', '14:00']); dessiner(); } }, 'Ajouter une plage')],
    ].flat(3).filter(Boolean));
  }
  dessiner();

  async function valider(e) {
    e.preventDefault();
    const manque = [c.abo, ...(c.option === 'base' ? [c.prix.base] : [c.prix.hp, c.prix.hc])].some((v) => v === null || v === undefined || v < 0);
    if (manque) return dire('Il manque un prix ou il est mal écrit.');
    if (Object.values(c.prix).some((v) => v > 2)) return dire('Le prix du kWh est en euros : 0,20 et non 20.');
    if (n > 0 && !c.depuis) return dire('Indique la date du changement.');
    contrats[n] = c;
    const [premier, ...suivants] = contrats;
    etat.contrats = [premier, ...suivants.sort((a, b) => (a.depuis < b.depuis ? -1 : 1))];
    etat.contratVu = true;
    await garderContrats();
    recalculer();
    etat.contratEdite = etat.contrats.indexOf(c);
    afficher();
    return reussi('Contrat pris en compte');
  }

  return h('section', { class: 'carte' }, h('h2', {}, 'Mon contrat'),
    h('p', {}, 'Prix proposés : tarif réglementé TTC du 1er août 2026. Vérifie-les sur ta facture.'),
    contrats.length > 1 && h('label', {}, 'Période', h('select', { id: 'contrat-periode', onchange: (e) => { etat.contratEdite = Number(e.target.value); afficher(); } },
      contrats.map((x, i) => h('option', { value: i, selected: i === n }, x.depuis ? `Depuis le ${ecrire(x.depuis, 'chiffres')}` : 'Au départ')))),
    h('form', { onsubmit: valider }, champs, bouton('Enregistrer', valider)),
    h('button', { type: 'button', class: 'lien', onclick: () => {
      etat.contrats = [...contrats, { ...structuredClone(contrats.at(-1)), depuis: aujourdhui() }];
      etat.contratEdite = etat.contrats.length - 1;
      recalculer();
      garderContrats();
      afficher();
    } }, 'Mes prix ont changé'),
    n > 0 && bouton('Supprimer cette période', () => { etat.contrats.splice(n, 1); etat.contratEdite = 0; recalculer(); garderContrats(); afficher(); }, 'danger'));
}

function carteDonnees() {
  const connus = [...etat.jours.keys()].sort();
  const detailles = [...etat.jours.values()].filter(calcul.courbeComplete).length;
  let sur = false;
  const effacer = bouton('Tout effacer', async () => {
    if (!sur) { sur = true; effacer.textContent = 'Confirmer : tout effacer de ce téléphone'; return; }
    Object.assign(etat, { jours: new Map(), releves: [], contrats: [calcul.contratReglemente()], contratVu: false });
    await enregistrer(stock.toutEffacer);
    repartir('jour');
  }, 'danger');
  return h('section', { class: 'carte' }, h('h2', {}, 'Mes données'),
    h('p', {}, connus.length ? `${connus.length} jours, du ${ecrire(connus[0], 'chiffres')} au ${ecrire(connus.at(-1), 'chiffres')}, dont ${detailles} avec la courbe complète.` : 'Aucun fichier importé.'),
    bouton('Ajouter des données', ouvrirAjout, 'leger', 'plus'),
    etat.releves.length > 0 && h('details', {}, h('summary', {}, `Mes relevés (${etat.releves.length})`),
      h('ul', { class: 'liste' }, [...etat.releves].reverse().map((r) => h('li', {},
        h('span', {}, r.base != null ? `${entier(r.base)} kWh` : `HP ${entier(r.hp)} / HC ${entier(r.hc)} kWh`, h('small', {}, `${ecrire(versParis(r.t).jour, 'chiffres')} à ${heure(versParis(r.t).minute)}`)),
        h('button', { type: 'button', class: 'icone', 'aria-label': 'Supprimer ce relevé', onclick: () => { etat.releves = etat.releves.filter((x) => x !== r); recalculer(); garderReleves(); afficher(); } }, icone('poubelle')))))),
    !etat.mien && connus.length + etat.releves.length > 0 && bouton('Garder une copie', sauvegarder, 'leger'),
    !etat.mien && h('div', {}, h('input', { type: 'file', id: 'copie', accept: '.json,application/json', onchange: async (e) => restaurer(await e.target.files[0]?.text()) }), h('label', { for: 'copie', class: 'bouton leger' }, 'Remettre une copie')),
    !etat.mien && effacer);
}

/** Feuille de partage de l'iPhone, sinon téléchargement ; dans un cadre, qui bloque les deux, presse-papiers. */
async function sauvegarder() {
  const contenu = JSON.stringify({ format: 'conso-linky', version: 1, jours: [...etat.jours.values()], releves: etat.releves, contrats: etat.contrats });
  if (window.top !== window) {
    try { await navigator.clipboard.writeText(contenu); dire('Copie dans le presse-papiers : colle-la dans une note', 6000); } catch { dire("La copie n'a pas marché ici."); }
    return;
  }
  const fichier = new File([contenu], `conso-linky-${aujourdhui()}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(fichier);
  h('a', { href: url, download: fichier.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function restaurer(texte) {
  try {
    const copie = JSON.parse(texte);
    if (copie.format !== 'conso-linky' || !Array.isArray(copie.jours)) throw new Error('format');
    etat.jours = new Map(copie.jours.map((j) => [j.jour, j]));
    etat.releves = copie.releves ?? [];
    if (copie.contrats?.length) Object.assign(etat, { contrats: copie.contrats, contratVu: true });
    await enregistrer(async () => { await stock.toutEffacer(); await stock.ecrireJours(copie.jours); });
    await garderReleves();
    await garderContrats();
    if (feuille.open) feuille.close();
    repartir('jour');
    reussi('Copie remise en place');
  } catch {
    dire("Ce fichier n'est pas une copie de Conso Linky.");
  }
}

/* ---------- Ajouter ---------- */

function ouvrirFeuille(titre, ...contenu) {
  feuille.setAttribute('aria-label', titre);
  feuille.replaceChildren(h('div', {}, h('div', { class: 'tete' }, h('h2', {}, titre),
    h('button', { type: 'button', class: 'icone', 'aria-label': 'Fermer', onclick: () => feuille.close() }, icone('fermer'))), ...contenu.flat().filter(Boolean)));
  if (!feuille.open) feuille.showModal();
}
feuille.addEventListener('click', (e) => { if (e.target === feuille) feuille.close(); });

function sortirExemple() {
  if (etat.mien) { Object.assign(etat, etat.mien, { mien: null }); recalculer(); etat.jour = etat.debut = null; }
}

function ouvrirAjout() {
  ouvrirFeuille('Ajouter', h('div', { class: 'choix-ajout' },
    bouton('Fichier de la régie (CSV ou Excel)', choisirFichier, '', 'fichier'),
    bouton('Relevé du compteur', ouvrirReleve, 'leger', 'compteur'),
    bouton('Coller un tableau copié', ouvrirCollage, 'leger', 'coller')));
}

function choisirFichier() {
  const champ = h('input', { type: 'file', multiple: true, onchange: async () => {
    const tableaux = [];
    const refus = [];
    for (const fichier of champ.files) {
      try {
        tableaux.push(...await lireLignes(fichier));
      } catch (e) {
        refus.push(e instanceof FichierIllisible ? e.message : `« ${fichier.name} » ne s'ouvre pas.`);
      }
    }
    apercu(tableaux, refus);
    champ.remove();
  } });
  champ.addEventListener('cancel', () => champ.remove());
  document.body.append(champ); // Safari ignore le choix d'un champ absent de la page
  champ.click();
}

function ouvrirCollage() {
  const zone = h('textarea', { id: 'collage', 'aria-label': 'Tableau copié', placeholder: 'Date et consommation' });
  ouvrirFeuille('Coller un tableau', h('p', {}, "Copie le tableau de consommation sur le site de la régie, avec ses titres, puis colle-le ici."), zone,
    bouton('Lire', () => (zone.value.trimStart().startsWith('{') ? restaurer(zone.value) : apercu(lireTexte(zone.value), []))));
}

/** Rien n'est ajouté sans que l'utilisateur ait vu un total qu'il peut comparer au site de la régie. */
function apercu(tableaux, refus) {
  const lus = tableaux.map((lignes) => ({ lignes, lecture: analyser(lignes) })).filter((x) => x.lecture);
  if (!lus.length) {
    ouvrirFeuille('Fichier non reconnu', refus.map((r) => h('p', { class: 'alerte' }, r)),
      !refus.length && h('p', {}, "Je n'y trouve pas une colonne de dates et une colonne de consommation."),
      bouton('Choisir un autre fichier', choisirFichier), bouton('Coller un tableau', ouvrirCollage, 'leger'));
    return;
  }
  const kva = calcul.contratDu(aujourdhui(), (etat.mien ?? etat).contrats).kva;
  const blocs = lus.map((x) => blocApercu(x, kva));
  ouvrirFeuille("C'est bien ça ?", refus.map((r) => h('p', { class: 'alerte' }, r)), blocs,
    bouton('Ajouter', async () => {
      sortirExemple();
      const touches = new Set();
      for (const { lignes, lecture } of lus) {
        const extrait = extraire(lignes, lecture);
        for (const jour of calcul.ranger(etat.jours, extrait)) touches.add(jour);
        for (const r of extrait.releves) etat.releves = [...etat.releves.filter((a) => a.t !== r.t), r];
      }
      etat.jours = new Map([...etat.jours].sort(([a], [b]) => (a < b ? -1 : 1)));
      etat.releves.sort((a, b) => a.t - b.t);
      await enregistrer(() => stock.ecrireJours([...touches].map((j) => etat.jours.get(j))));
      await garderReleves();
      navigator.storage?.persist?.().catch(() => {});
      feuille.close();
      repartir('jour');
      reussi(touches.size ? `${touches.size} jour${touches.size > 1 ? 's' : ''} ajouté${touches.size > 1 ? 's' : ''}` : 'Index ajoutés');
    }));
}

function blocApercu({ lignes, lecture }, kva) {
  const resume = h('div', { class: 'apercu', 'aria-live': 'polite' });
  const liste = (nom, cle, options) => h('label', {}, nom, h('select', { onchange: (e) => { lecture[cle] = cle === 'valeur' ? Number(e.target.value) : e.target.value; if (cle === 'valeur') lecture.hp = lecture.hc = null; montrer(); } },
    options.map(([v, texte]) => h('option', { value: v, selected: lecture[cle] === v }, texte))));

  function montrer() {
    const extrait = extraire(lignes, lecture);
    const essai = new Map();
    calcul.ranger(essai, extrait);
    const jours = [...essai.keys()].sort();
    if (extrait.releves.length) {
      const [a, b] = [extrait.releves[0], extrait.releves.at(-1)];
      resume.replaceChildren(h('span', {}, `${extrait.releves.length} index du compteur, le dernier le ${ecrire(versParis(b.t).jour, 'long')}`), h('b', {}, `${entier(calcul.indexTotal(b))} kWh`),
        h('span', {}, `${entier(calcul.indexTotal(b) - calcul.indexTotal(a))} kWh consommés entre le premier et le dernier`));
      return;
    }
    if (!jours.length) { resume.replaceChildren(h('span', { class: 'alerte' }, 'Aucune valeur lisible avec ces choix.')); return; }
    const temoin = [...jours].reverse().find((j) => calcul.energie(essai.get(j)).complet) ?? jours.at(-1);
    const total = jours.reduce((t, j) => t + calcul.energie(essai.get(j)).wh, 0);
    const fort = Math.max(0, ...extrait.courbe.map((m) => m.w));
    const parJour = total / jours.length / 1000;
    resume.replaceChildren(h('span', {}, `Le ${ecrire(temoin, 'long')}`), h('b', {}, kwh(calcul.energie(essai.get(temoin)).wh)),
      h('span', {}, 'Compare avec le site de la régie.'),
      h('span', {}, `${extrait.courbe.length ? `${entier(extrait.courbe.length)} mesures` : `${jours.length} jours`}, du ${ecrire(jours[0], 'chiffres')} au ${ecrire(jours.at(-1), 'chiffres')}`),
      ...(fort > kva * 1300 || parJour > kva * 24 ? [h('span', { class: 'alerte' }, `C'est trop pour un abonnement de ${kva} kVA : change l'unité.`)] : []),
      ...(parJour < 0.05 ? [h('span', { class: 'alerte' }, "C'est très peu : vérifie l'unité.")] : []));
  }
  montrer();
  return h('div', { class: 'champs' }, resume,
    h('details', { open: !lecture.sur }, h('summary', {}, lecture.sur ? 'Corriger la lecture' : "L'unité n'est pas écrite dans le fichier : vérifie"),
      h('div', { class: 'champs' },
        h('div', { class: 'deux' },
          liste('Unité', 'unite', ['kWh', 'Wh', 'kW', 'W'].map((u) => [u, u])),
          lecture.matrice ? null : liste('Colonne', 'valeur', lecture.colonnes.map((nom, i) => [i, nom]).filter(([i]) => i !== lecture.date))),
        h('div', { class: 'deux' },
          liste('Une ligne, c’est', 'nature', [['courbe', 'Une demi-heure ou une heure'], ['jour', 'Une journée'], ['index', "L'index du compteur"]]),
          liste('La date marque', 'repere', [['debut', 'Le début'], ['fin', 'La fin']])))));
}

/* ---------- Relevé du compteur ---------- */

function ouvrirReleve() {
  const base = etat.mien ?? etat;
  const double = calcul.contratDu(aujourdhui(), base.contrats).option === 'hphc';
  const cles = double ? [['hp', 'Heures pleines (kWh)'], ['hc', 'Heures creuses (kWh)']] : [['base', 'Index (kWh)']];
  const saisie = {};
  let quand = null; // null : l'heure est prise au moment d'enregistrer
  const { jour, minute } = versParis(maintenant());
  const resultat = h('p', { 'aria-live': 'polite' });

  function lire() {
    const r = { t: quand ?? maintenant() };
    for (const [cle] of cles) {
      if (saisie[cle] == null || saisie[cle] < 0) return null;
      r[cle] = saisie[cle];
    }
    return r;
  }
  function verifier() {
    const r = lire();
    if (!r) return null;
    const memes = base.releves.filter((a) => (a.base != null) === (r.base != null));
    const avant = memes.findLast((a) => a.t < r.t);
    const apres = memes.find((a) => a.t > r.t);
    if (r.t > maintenant() + 1) return { erreur: 'Cette date est dans le futur.' };
    if (avant && cles.some(([c]) => r[c] < avant[c])) return { erreur: `L'index est plus petit que celui du ${ecrire(versParis(avant.t).jour, 'chiffres')}. Vérifie les chiffres.` };
    if (apres && cles.some(([c]) => r[c] > apres[c])) return { erreur: `L'index est plus grand que celui du ${ecrire(versParis(apres.t).jour, 'chiffres')}. Vérifie les chiffres.` };
    return { r, avant };
  }
  function montrer() {
    const v = verifier();
    resultat.className = v?.erreur ? 'alerte' : '';
    if (!v) resultat.textContent = '';
    else if (v.erreur) resultat.textContent = v.erreur;
    else if (!v.avant) resultat.textContent = 'Premier relevé : la consommation se calcule à partir du suivant.';
    else {
      const wh = (calcul.indexTotal(v.r) - calcul.indexTotal(v.avant)) * 1000;
      const min = v.r.t - v.avant.t;
      resultat.textContent = `${entier(wh / 1000)} kWh depuis le ${ecrire(versParis(v.avant.t).jour, 'chiffres')}, soit ${watts((wh * 60) / min)} en moyenne.`;
    }
  }

  async function valider(e) {
    e.preventDefault();
    const v = verifier();
    if (!v?.r) return dire(v?.erreur ?? "Écris l'index affiché par le compteur.");
    sortirExemple();
    etat.releves = [...etat.releves.filter((a) => a.t !== v.r.t), v.r].sort((a, b) => a.t - b.t);
    await garderReleves();
    navigator.storage?.persist?.().catch(() => {});
    feuille.close();
    repartir('jour');
    return reussi('Relevé ajouté');
  }

  ouvrirFeuille('Relevé du compteur',
    h('p', {}, `Sur le Linky, appuie sur la touche + jusqu'à voir l'index en kWh${double ? ', un pour les heures pleines et un pour les creuses' : ''}.`),
    h('form', { onsubmit: valider },
    h('div', { class: double ? 'deux' : '' }, cles.map(([cle, nom]) => h('label', {}, nom, h('input', { id: `releve-${cle}`, inputmode: 'decimal', autocomplete: 'off', oninput: (e) => { saisie[cle] = nombre(e.target.value); montrer(); } })))),
    h('label', {}, 'Date et heure', h('input', { id: 'releve-quand', type: 'datetime-local', value: `${jour}T${heure(minute)}`, onchange: (e) => {
      const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(e.target.value);
      quand = m ? depuisParis(m[1], Number(m[2]) * 60 + Number(m[3]))[0] : null;
      montrer();
    } })),
    resultat, bouton('Enregistrer', valider)));
}

/* ---------- Départ ---------- */

await charger();
repartir('jour');
if (window.top === window && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
