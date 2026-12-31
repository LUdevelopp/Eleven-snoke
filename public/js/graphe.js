import { h, s } from './dom.js';

/** Graduations rondes : 0, 500, 1000... jamais plus de cinq. */
export function graduations(max) {
  if (!(max > 0)) return [0, 1];
  const brut = max / 4;
  const ordre = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 2.5, 5, 10].map((m) => m * ordre).find((p) => p >= brut);
  return Array.from({ length: Math.ceil(max / pas - 1e-9) + 1 }, (_, i) => i * pas);
}

/** Colonne à sommet arrondi, posée droit sur sa base. */
const colonne = (x, y, l, ht, rond) => {
  const r = rond ? Math.min(4, l / 2, ht) : 0;
  return `M${x} ${y + ht}V${y + r}q0 ${-r} ${r} ${-r}h${l - 2 * r}q${r} 0 ${r} ${r}V${y + ht}z`;
};

/**
 * Graphique en colonnes empilées, que l'on parcourt au doigt, à la souris ou aux flèches.
 * colonnes : [{ a, b, parts: [{ v, classe }] }] ; a et b placent la colonne entre 0 et 1.
 * reperes  : [{ p, texte }] sous l'axe ; choisir(i) est appelé avec null quand rien n'est choisi.
 */
export function graphe({ colonnes, reperes, format, titre, choisir, hauteur = 210 }) {
  const hote = h('div', { class: 'graphe' });
  const total = (c) => c.parts.reduce((t, p) => t + p.v, 0);
  const traits = graduations(Math.max(0, ...colonnes.map(total)));
  const haut = traits.at(-1);
  let choix = null;
  let zone = [];

  function dessiner() {
    const largeur = hote.clientWidth;
    if (!largeur) return;
    const gauche = Math.max(...traits.map((v) => format(v).length)) * 7.4 + 8;
    const bas = 24;
    const utile = largeur - gauche;
    const y = (v) => 8 + (hauteur - bas - 8) * (1 - v / haut);
    const x = (p) => gauche + p * utile;
    zone = colonnes.map((c) => [x(c.a), x(c.b)]);
    const groupes = colonnes.map((c, i) => {
      const [x0, x1] = zone[i];
      const vide = x1 - x0 > 7 ? 2 : 1;
      const l = Math.max(1, Math.min(24, x1 - x0 - vide));
      const centre = (x0 + x1) / 2;
      let base = 0;
      const visibles = c.parts.filter((p) => p.v > 0);
      return s('g', { class: 'colonne', 'data-i': i }, visibles.map((p, n) => {
        const dessous = y(base) - (n ? 2 : 0);
        base += p.v;
        const ht = Math.max(dessous - y(base), 1);
        return s('path', { class: p.classe, d: colonne(centre - l / 2, dessous - ht, l, ht, n === visibles.length - 1) });
      }));
    });
    hote.replaceChildren(s('svg', { viewBox: `0 0 ${largeur} ${hauteur}`, height: hauteur, role: 'img', tabindex: 0, 'aria-label': titre },
      traits.map((v) => s('g', {},
        s('line', { class: v ? 'grille' : 'socle', x1: gauche, x2: largeur, y1: y(v), y2: y(v) }),
        s('text', { x: gauche - 8, y: y(v) + 4.5, 'text-anchor': 'end' }, format(v)))),
      groupes,
      reperes.map((r) => s('text', { x: x(r.p), y: hauteur - 4, 'text-anchor': r.p < 0.03 ? 'start' : r.p > 0.97 ? 'end' : 'middle' }, r.texte))));
    marquer();
  }

  function marquer() {
    hote.classList.toggle('choix', choix !== null);
    for (const g of hote.querySelectorAll('.colonne')) g.classList.toggle('la', Number(g.dataset.i) === choix);
  }
  function prendre(i) {
    if (i === choix) return;
    choix = i;
    marquer();
    choisir(i);
  }
  function viser(e) {
    if (!zone.length) return;
    const px = e.clientX - hote.getBoundingClientRect().left;
    let proche = 0;
    zone.forEach(([a, b], i) => {
      const d = Math.abs((a + b) / 2 - px);
      if (d < Math.abs((zone[proche][0] + zone[proche][1]) / 2 - px)) proche = i;
    });
    prendre(proche);
  }
  hote.addEventListener('pointerdown', viser);
  hote.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) viser(e); });
  hote.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') prendre(null); });
  hote.addEventListener('keydown', (e) => {
    const sens = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'Escape') prendre(null);
    if (!sens) return;
    e.preventDefault();
    prendre(choix === null ? (sens > 0 ? 0 : colonnes.length - 1) : Math.min(colonnes.length - 1, Math.max(0, choix + sens)));
  });
  let vue = 0;
  new ResizeObserver(() => { if (hote.clientWidth !== vue) { vue = hote.clientWidth; dessiner(); } }).observe(hote);
  return hote;
}
