// Outils partagés
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = () => Math.random();
export const rf = (a, b) => a + Math.random() * (b - a);
export const ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const chance = p => Math.random() < p;
export function gauss(m = 0, s = 1) { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
export function wpick(items, w) { let t = 0; const ws = items.map((x, i) => { const k = Math.max(0, w(x, i)); t += k; return k; }); if (t <= 0) return items[0]; let r = Math.random() * t; for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; } return items[items.length - 1]; }
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function hash(s) { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function seeded(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function poisson(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
export const sum = (a, f = x => x) => a.reduce((s, x) => s + f(x), 0);
export const avg = (a, f = x => x) => a.length ? sum(a, f) / a.length : 0;
export const by = (f, d = -1) => (a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * d; };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = (() => { let n = 0; return p => p + (Date.now() % 1e7).toString(36) + (n++).toString(36); })();

// Dates : nombre de jours depuis 1970 (UTC)
export const D = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 864e5);
export const ymd = n => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
const MO = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const WD = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
export const fdate = (n, wd) => { const t = ymd(n); return (wd ? WD[t.w] + ' ' : '') + t.d + ' ' + MO[t.m - 1]; };
export const fdateY = n => fdate(n) + ' ' + ymd(n).y;

export const cur = { s: '€', r: 1 };
export function money(v, sign) {
  const neg = v < 0; let a = Math.abs(v) * cur.r, t;
  if (a >= 1e9) t = (a / 1e9).toFixed(2).replace('.', ',') + ' Md';
  else if (a >= 1e6) t = (a / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace('.', ',').replace(',0', '') + ' M';
  else if (a >= 1e3) t = Math.round(a / 1e3) + ' k';
  else t = String(Math.round(a));
  return (neg ? '−' : sign && v > 0 ? '+' : '') + t + (a >= 1e3 ? '' : ' ') + cur.s;
}
export const num = v => Math.round(v).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
export const nice = v => { if (v <= 0) return 0; const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / p) * p; };

// Couleurs
export const hex2 = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
export const rgb2 = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const lum = h => { const [r, g, b] = hex2(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const mix = (a, b, t) => { const x = hex2(a), y = hex2(b); return rgb2(x.map((v, i) => lerp(v, y[i], t))); };
export const inkOn = h => lum(h) > .32 ? '#101216' : '#ffffff';
export const cdist = (a, b) => { const x = hex2(a), y = hex2(b); return Math.hypot((x[0] - y[0]) * .6, (x[1] - y[1]), (x[2] - y[2]) * .5); };
// Teinte lisible sur fond sombre
export const vivid = h => { let c = h, i = 0; while (lum(c) < .13 && i++ < 12) c = mix(c, '#ffffff', .12); return c; };

/* Élision devant un nom propre : « de Angers » devient « d'Angers ». */
export const elide = t => t.replace(/(^|[^\p{L}])([Dd])e (?=[AEIOUYÉÈÊÎÂÔ]\p{Ll})/gu, "$1$2'").replace(/(^|[^\p{L}])de Le (?=\p{Lu})/gu, '$1du ').replace(/(^|[^\p{L}])à Le (?=\p{Lu})/gu, '$1au ');
