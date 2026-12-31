import { cur } from '../core/util.js'; import { smokeOpt } from './smoke.js';
const DEF = { q: 'auto', fps: 60, cam: 'tv', text: 1, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, theme: 'dark', daltonien: false, vol: 80, crowd: 70, fx: 80, uiv: 60, music: 35, dur: 1, comm: 1, names: 1, replay: 1, pens: 1, autosub: 1, pausegoal: 0, haptic: 1, confirm: 1, money: 'eur', smoke: 1, stopOffers: 1, zoom: 50, radar: 1, orders: 1 };
let s = {}; try { s = JSON.parse(localStorage.getItem('snoke-set') || '{}'); } catch { } export const S = { ...DEF, ...s };
export const saveSet = () => { try { localStorage.setItem('snoke-set', JSON.stringify(S)); } catch { } applySet(); };
export function applySet() { [cur.s, cur.r] = { eur: ['€', 1], gbp: ['£', .85], usd: ['$', 1.1], chf: ['CHF', .95] }[S.money] || ['€', 1]; smokeOpt.on = !!S.smoke; smokeOpt.still = !!S.calm; const r = document.documentElement.style; if (S.daltonien) { r.setProperty('--ok', '#4aa3ff'); r.setProperty('--bad', '#ff9f1c'); } else { r.removeProperty('--ok'); r.removeProperty('--bad'); } } applySet();
export const resetSet = () => { Object.assign(S, DEF); saveSet(); };
