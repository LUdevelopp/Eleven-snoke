// Lecture des exports de consommation (CSV, Excel, tableau copié), quel que soit le portail d'origine.
// 1. lireLignes : fichier -> tableaux de cellules
// 2. analyser   : tableau -> proposition de lecture (colonnes, unité, nature), que l'utilisateur peut corriger
// 3. extraire   : tableau + lecture -> { courbe, quotidien, releves }
// Une mesure de courbe vaut { t, dur, w } : début (minutes epoch), durée (minutes), puissance moyenne (W).

import { ajouter, debutJour, depuisParis } from './temps.js';

export class FichierIllisible extends Error {}

/* ---------- Cellules ---------- */

export const nombre = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const texte = String(v ?? '').replace(/[\s\u00a0\u202f'"]/g, '').replace(/(k?wh?|k?va)$/i, '').replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(texte) ? Number(texte) : null;
};

const valide = (jour) => {
  const ms = Date.parse(`${jour}T00:00:00Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(jour); // refuse le 31 février
};
const deuxChiffres = (n) => String(n).padStart(2, '0');

/** Date écrite -> { jour, minute, t } ; t n'est connu que si le texte porte son décalage horaire. */
export function lireDate(v) {
  if (typeof v === 'number') {
    if (v < 36500 || v > 80000) return null; // date Excel : jours depuis le 30/12/1899
    const total = Math.round(v * 1440);
    const jour = new Date(Date.UTC(1899, 11, 30) + Math.floor(total / 1440) * 86400000).toISOString().slice(0, 10);
    return { jour, minute: total % 1440, t: null };
  }
  const texte = String(v ?? '').trim();
  let m = /^(\d{4})[-/](\d{2})[-/](\d{2})(?:[T ]+(\d{1,2})[:h](\d{2})(?::\d{2}(?:\.\d+)?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/.exec(texte);
  if (m) {
    const jour = `${m[1]}-${m[2]}-${m[3]}`;
    if (!valide(jour)) return null;
    const minute = Number(m[4] ?? 0) * 60 + Number(m[5] ?? 0);
    let t = null;
    if (m[6] && m[4]) {
      const signe = m[6][0] === '-' ? -1 : 1;
      const [h, mi] = m[6] === 'Z' ? [0, 0] : [Number(m[6].slice(1, 3)), Number(m[6].slice(-2))];
      t = Date.parse(`${jour}T00:00:00Z`) / 60000 + minute - signe * (h * 60 + mi);
    }
    return { jour, minute, t };
  }
  m = /^(?:[a-zéû]+\.?\s+)?(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?:\s*(?:à|-)?\s*(\d{1,2})[:h](\d{2})?(?::\d{2})?)?$/i.exec(texte);
  if (!m) return null;
  const jour = `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${deuxChiffres(m[2])}-${deuxChiffres(m[1])}`;
  return valide(jour) ? { jour, minute: Number(m[4] ?? 0) * 60 + Number(m[5] ?? 0), t: null } : null;
}

/** « 00:30 », « 0h30 », « 00:30 - 01:00 » ou fraction de jour Excel -> minute de la journée. */
export function lireHeure(v) {
  if (typeof v === 'number') return v >= 0 && v <= 1 ? Math.round(v * 1440) : null;
  const m = /^(\d{1,2})\s*[:hH]\s*(\d{2})?(?::\d{2})?(?:\s*(?:-|à|\/)\s*\d{1,2}\s*[:hH]\s*(?:\d{2})?(?::\d{2})?)?$/.exec(String(v ?? '').trim());
  if (!m || Number(m[1]) > 24 || Number(m[2] ?? 0) > 59) return null;
  return Number(m[1]) * 60 + Number(m[2] ?? 0);
}

/* ---------- Fichiers ---------- */

export function lireCSV(texte) {
  const propre = texte.replace(/^\ufeff/, '');
  const extrait = propre.slice(0, 4000);
  const compte = (s) => extrait.split(s).length;
  // La virgule sépare les colonnes seulement s'il n'y a ni point-virgule ni tabulation (sinon c'est la décimale).
  const sep = compte(';') > 2 ? ';' : compte('\t') > 2 ? '\t' : compte(';') > 1 ? ';' : compte('\t') > 1 ? '\t' : ',';
  const lignes = [];
  let ligne = [];
  let champ = '';
  let guillemets = false;
  const finir = () => { ligne.push(champ.trim()); champ = ''; };
  for (let i = 0; i < propre.length; i++) {
    const c = propre[i];
    if (guillemets) {
      if (c !== '"') champ += c;
      else if (propre[i + 1] === '"') { champ += '"'; i++; } else guillemets = false;
    } else if (c === '"') guillemets = true;
    else if (c === sep) finir();
    else if (c === '\n') { finir(); lignes.push(ligne); ligne = []; } else if (c !== '\r') champ += c;
  }
  if (champ || ligne.length) { finir(); lignes.push(ligne); }
  return lignes;
}

async function degonfler(octets) {
  const flux = new Blob([octets]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(flux).arrayBuffer());
}

/** Fichiers d'une archive zip, par leur nom, décompressés à la demande. */
function ouvrirZip(tampon) {
  const v = new DataView(tampon);
  let fin = tampon.byteLength - 22;
  while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new FichierIllisible('Ce fichier Excel est abîmé. Télécharge-le à nouveau.');
  const fichiers = new Map();
  let p = v.getUint32(fin + 16, true);
  for (let i = v.getUint16(fin + 10, true); i > 0; i--) {
    const methode = v.getUint16(p + 10, true);
    const taille = v.getUint32(p + 20, true);
    const lNom = v.getUint16(p + 28, true);
    const nom = new TextDecoder().decode(new Uint8Array(tampon, p + 46, lNom));
    const local = v.getUint32(p + 42, true);
    fichiers.set(nom, async () => {
      const debut = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const brut = new Uint8Array(tampon, debut, taille);
      return new TextDecoder().decode(methode === 0 ? brut : await degonfler(brut));
    });
    p += 46 + lNom + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return fichiers;
}

const entites = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', agrave: 'à', ucirc: 'û' };
const decoderXML = (s) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (tout, e) =>
  e[0] !== '#' ? entites[e] ?? tout : String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))));
const textes = (xml) => [...xml.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((m) => decoderXML(m[1])).join('');

/** Classeur .xlsx -> une liste de lignes par feuille. */
export async function lireXLSX(tampon) {
  const fichiers = ouvrirZip(tampon);
  const partages = fichiers.has('xl/sharedStrings.xml')
    ? [...(await fichiers.get('xl/sharedStrings.xml')()).matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => textes(m[1]))
    : [];
  const feuilles = [];
  for (const nom of [...fichiers.keys()].filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort()) {
    const xml = await fichiers.get(nom)();
    const lignes = [];
    for (const [, contenu] of xml.matchAll(/<(?:\w+:)?row\b[^>]*[^/]>([\s\S]*?)<\/(?:\w+:)?row>/g)) {
      const ligne = [];
      for (const [, attributs, corps = ''] of contenu.matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
        const lettres = /\br="([A-Z]+)/.exec(attributs)?.[1];
        const colonne = lettres ? [...lettres].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : ligne.length;
        const type = /\bt="(\w+)"/.exec(attributs)?.[1];
        const valeur = /<(?:\w+:)?v>([\s\S]*?)<\/(?:\w+:)?v>/.exec(corps)?.[1];
        ligne[colonne] = type === 'inlineStr' ? textes(corps)
          : valeur === undefined ? ''
          : type === 's' ? partages[Number(valeur)] ?? ''
          : type === 'str' || type === 'd' ? decoderXML(valeur)
          : Number(valeur);
      }
      lignes.push(Array.from(ligne, (c) => (typeof c === 'string' ? c.trim() : c ?? '')));
    }
    feuilles.push(lignes);
  }
  return feuilles;
}

/** Beaucoup de portails donnent un « .xls » qui est en fait une page web avec un tableau. */
function lireHTML(texte) {
  return [...texte.matchAll(/<table[\s\S]*?<\/table>/gi)].map(([table]) =>
    [...table.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map(([tr]) =>
      [...tr.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(([, c]) => decoderXML(c.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim())));
}

export function lireTexte(texte) {
  return /<table/i.test(texte.slice(0, 20000)) ? lireHTML(texte) : [lireCSV(texte)];
}

/** Fichier choisi par l'utilisateur -> liste de tableaux. */
export async function lireLignes(fichier) {
  const tampon = await fichier.arrayBuffer();
  const signature = [...new Uint8Array(tampon, 0, Math.min(4, tampon.byteLength))].map((o) => deuxChiffres(o.toString(16))).join('');
  if (signature === '25504446') throw new FichierIllisible("C'est un PDF. Choisis un fichier CSV ou Excel sur le site de la régie.");
  if (signature === 'd0cf11e0') throw new FichierIllisible('Cet ancien format Excel (.xls) ne se lit pas. Choisis CSV, ou enregistre-le en .xlsx.');
  if (signature.startsWith('504b')) return lireXLSX(tampon);
  let texte;
  try {
    texte = new TextDecoder('utf-8', { fatal: true }).decode(tampon);
  } catch {
    texte = new TextDecoder('windows-1252').decode(tampon);
  }
  return lireTexte(texte);
}

/* ---------- Analyse ---------- */

const simple = (v) => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const uniteDe = (t) => /\bkwh\b/.test(t) ? 'kWh' : /\bwh\b/.test(t) ? 'Wh' : /\bkw\b|\bkva\b/.test(t) ? 'kW' : /\bw\b|\bva\b/.test(t) ? 'W' : null;
const estHP = (t) => /pleine|\bhp\b|\bhph\b|\bhpe\b/.test(t) && !/creuse/.test(t);
const estHC = (t) => /creuse|\bhc\b|\bhch\b|\bhce\b/.test(t) && !/pleine/.test(t);

/**
 * Propose une lecture du tableau, ou null s'il ne contient pas de dates.
 * Lecture = { ligne, date, heure, fin, valeur, hp, hc, matrice, nature, unite, repere, sur }
 *   nature : 'courbe' (plusieurs valeurs par jour), 'jour' (une par jour) ou 'index' (compteur qui monte)
 *   repere : les dates marquent le 'debut' ou la 'fin' de l'intervalle
 *   sur    : false si l'unité ou la colonne a dû être devinée
 */
export function analyser(lignes) {
  // Le bloc de données : la plus longue suite de lignes qui commencent par une date.
  let meilleur = null;
  for (let c = 0; c < 6; c++) {
    let debut = -1;
    let n = 0;
    let vides = 0;
    for (let i = 0; i <= lignes.length; i++) {
      const ligne = lignes[i];
      if (ligne && lireDate(ligne[c])) { if (debut < 0) debut = i; n++; vides = 0; } else if (ligne && debut >= 0 && ligne.every((x) => x === '') && vides++ < 2) continue;
      else {
        if (debut >= 0 && n > (meilleur?.n ?? 0)) meilleur = { ligne: debut, date: c, n };
        debut = -1; n = 0; vides = 0;
      }
    }
  }
  if (!meilleur) return null;
  const { ligne, date } = meilleur;
  const donnees = lignes.slice(ligne, ligne + meilleur.n);
  const largeur = Math.max(...donnees.slice(0, 50).map((l) => l.length));
  const brutTitres = lignes[ligne - 1] ?? [];
  const titres = Array.from({ length: largeur }, (_, c) => simple(brutTitres[c] ?? ''));
  const autour = lignes.slice(Math.max(0, ligne - 12), ligne).flat().map(simple).join(' | ');
  const colonnes = titres.map((_, c) => String(brutTitres[c] || `Colonne ${c + 1}`));
  const base = { ligne, nombre: meilleur.n, colonnes, titres, date, heure: null, fin: null, valeur: null, hp: null, hc: null, matrice: null, repere: 'fin' };

  // Une ligne par jour, une colonne par heure ?
  const heures = titres.map((t, c) => (c === date ? null : lireHeure(brutTitres[c]) ?? lireHeure(t.replace(/^h/, '')))).map((m, c) => [c, m]).filter(([, m]) => m !== null);
  if (heures.length >= 20) {
    const unite = uniteDe(autour);
    return { ...base, matrice: heures, nature: 'courbe', unite: unite ?? devinerUnite(donnees.flatMap((l) => heures.map(([c]) => nombre(l[c]))), heures[1][1] - heures[0][1]), repere: heures[0][1] === 0 ? 'debut' : 'fin', sur: !!unite };
  }

  const remplie = (c, lire) => donnees.slice(0, 200).filter((l) => lire(l[c]) !== null).length > Math.min(donnees.length, 200) * 0.5;
  const libres = titres.map((_, c) => c).filter((c) => c !== date);
  base.fin = libres.find((c) => remplie(c, lireDate) && !/debut/.test(titres[c])) ?? null;
  const sansHeure = donnees.slice(0, 200).every((l) => { const d = lireDate(l[date]); return !d || d.minute === 0; });
  if (sansHeure) base.heure = libres.find((c) => c !== base.fin && /heure|horaire|\bh\b|debut/.test(titres[c]) && remplie(c, lireHeure)) ?? null;

  const chiffrees = libres.filter((c) => c !== base.fin && c !== base.heure && remplie(c, nombre) && !/prm|pdl|point|pas\b|minute|statut|temperature|cout|euro|€|prix|montant/.test(titres[c]));
  if (!chiffrees.length) return null;
  base.hp = chiffrees.find((c) => estHP(titres[c])) ?? null;
  base.hc = chiffrees.find((c) => estHC(titres[c])) ?? null;
  if (base.hp === null || base.hc === null) base.hp = base.hc = null;
  const note = (c) => (uniteDe(titres[c]) ? 4 : 0) + (/conso|valeur|energie|puissance|total/.test(titres[c]) ? 2 : 0) + (/max|prod|inject/.test(titres[c]) ? -5 : 0);
  const totale = chiffrees.filter((c) => c !== base.hp && c !== base.hc).sort((a, b) => note(b) - note(a))[0];
  base.valeur = totale ?? null;

  const releves = donnees.map((l) => ({ date: dateDe(l, base), v: nombre(l[base.valeur ?? base.hp]) })).filter((r) => r.date && r.v !== null);
  const jours = new Set(releves.map((r) => r.date.jour));
  const quotidien = jours.size === releves.length;
  const titre = titres[base.valeur ?? base.hp];
  const monte = releves.length >= 6 && [1, -1].some((s) => releves.every((r, i) => !i || s * (r.v - releves[i - 1].v) >= 0)) && Math.min(releves[0].v, releves.at(-1).v) > Math.abs(releves.at(-1).v - releves[0].v) / releves.length * 3;
  const nature = /index/.test(titre) || (quotidien && monte) ? 'index' : quotidien ? 'jour' : 'courbe';

  const pas = pasDe(releves);
  let unite = uniteDe(titre) ?? uniteDe(autour);
  if (nature !== 'courbe' && unite && !/h$/.test(unite)) unite = null; // une énergie, jamais une puissance
  const sur = !!unite;
  unite ??= nature === 'courbe' ? devinerUnite(releves.map((r) => r.v), pas) : devinerEnergie(releves.map((r) => r.v), nature);

  // Sans colonne de fin, l'heure du premier et du dernier point dit si l'on marque le début ou la fin.
  const triees = [...releves].sort((a, b) => cle(a.date) - cle(b.date));
  const premier = triees[0]?.date.minute;
  const dernier = triees.at(-1)?.date.minute;
  const repere = base.fin !== null || nature !== 'courbe' || (premier === 0 && dernier === 1440 - pas) || /debut/.test(titres[base.heure ?? base.date]) ? 'debut' : 'fin';
  return { ...base, nature, unite, repere, sur };
}

const cle = (d) => Date.parse(`${d.jour}T00:00:00Z`) / 60000 + d.minute;

function dateDe(l, lecture) {
  const d = lireDate(l[lecture.date]);
  if (!d || lecture.heure === null) return d;
  const minute = lireHeure(l[lecture.heure]);
  return minute === null ? null : { jour: d.jour, minute, t: null };
}

function pasDe(releves) {
  const compte = new Map();
  for (let i = 1; i < releves.length; i++) {
    const e = Math.abs(cle(releves[i].date) - cle(releves[i - 1].date));
    if (e >= 5 && e <= 60) compte.set(e, (compte.get(e) ?? 0) + 1);
  }
  return [...compte].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 30;
}

/** Sans unité écrite, une puissance moyenne de logement (50 W à 6 kW) lève presque toujours le doute. */
function devinerUnite(valeurs, pas) {
  const v = valeurs.filter((x) => x !== null);
  const max = v.reduce((a, b) => Math.max(a, b), 0);
  if (max > 40) return max > (6000 * pas) / 60 ? 'W' : 'Wh';
  return 'kW';
}
function devinerEnergie(valeurs, nature) {
  const v = valeurs.filter((x) => x !== null).sort((a, b) => a - b);
  const milieu = v[Math.floor(v.length / 2)] ?? 0;
  return milieu > (nature === 'index' ? 1000000 : 400) ? 'Wh' : 'kWh';
}

/* ---------- Extraction ---------- */

/** Heure de Paris -> instant. Pendant l'heure doublée d'octobre : le premier possible après le précédent. */
function instant(date, apres) {
  if (date.t !== null) return date.t;
  const possibles = depuisParis(date.minute === 1440 ? ajouter(date.jour, 1) : date.jour, date.minute % 1440);
  return possibles.find((t) => t > apres) ?? possibles[0];
}

/** Applique une lecture. Rend { courbe, quotidien, releves }, seul l'un des trois étant rempli. */
export function extraire(lignes, lecture) {
  const donnees = lignes.slice(lecture.ligne, lecture.ligne + lecture.nombre + 4);
  const brut = [];
  for (const l of donnees) {
    if (lecture.matrice) {
      const d = lireDate(l[lecture.date]);
      if (!d) continue;
      for (const [c, minute] of lecture.matrice) {
        const v = nombre(l[c]);
        // « 00:00 » en dernière colonne, quand on marque la fin, est le minuit qui termine la journée.
        const m = lecture.repere === 'fin' && minute === 0 ? 1440 : minute;
        if (v !== null && v >= 0) brut.push({ date: { jour: d.jour, minute: m, t: null }, v });
      }
      continue;
    }
    const date = dateDe(l, lecture);
    if (!date) continue;
    const hp = lecture.hp === null ? null : nombre(l[lecture.hp]);
    const hc = lecture.hc === null ? null : nombre(l[lecture.hc]);
    const deux = hp !== null && hc !== null && hp >= 0 && hc >= 0;
    const v = deux ? hp + hc : lecture.valeur === null ? null : nombre(l[lecture.valeur]);
    if (v === null || v < 0) continue;
    brut.push({ date, fin: lecture.fin === null ? null : lireDate(l[lecture.fin]), v, hp: deux ? hp : null, hc: deux ? hc : null });
  }
  if (brut.length > 1 && cle(brut[0].date) > cle(brut.at(-1).date)) brut.reverse();
  const resultat = { courbe: [], quotidien: [], releves: [] };
  const energie = lecture.unite === 'kWh' ? 1000 : 1;

  if (lecture.nature === 'jour') {
    for (const r of brut) {
      const q = { jour: r.date.jour, wh: Math.round(r.v * energie) };
      if (r.hp !== null) q.r = { hp: Math.round(r.hp * energie), hc: Math.round(r.hc * energie) };
      resultat.quotidien.push(q);
    }
    return resultat;
  }
  if (lecture.nature === 'index') {
    for (const r of brut) {
      const seul = r.date.minute === 0 && r.date.t === null;
      const t = seul ? debutJour(lecture.repere === 'fin' ? ajouter(r.date.jour, 1) : r.date.jour) : instant(r.date, -Infinity);
      const k = energie / 1000;
      resultat.releves.push(r.hp !== null ? { t, hp: r.hp * k, hc: r.hc * k } : { t, base: r.v * k });
    }
    return resultat;
  }

  let avant = -Infinity;
  const instants = brut.map((r) => (avant = instant(r.date, avant)));
  const pas = pasDe(brut);
  const vus = new Set();
  brut.forEach((r, i) => {
    const dur = r.fin && !lecture.matrice ? instant(r.fin, instants[i]) - instants[i] : pas;
    if (!(dur > 0 && dur <= 60)) return;
    const t = lecture.repere === 'fin' ? instants[i] - dur : instants[i];
    if (vus.has(t)) return;
    vus.add(t);
    const w = lecture.unite === 'kW' ? r.v * 1000 : lecture.unite === 'W' ? r.v : (r.v * energie * 60) / dur;
    resultat.courbe.push({ t, dur, w: Math.round(w * 100) / 100 });
  });
  return resultat;
}
