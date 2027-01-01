// Moteur de match : un générateur qui produit les actions une par une.
// Le même moteur alimente la vue 3D (qui anime chaque action) et le mode instantané.
import { rnd, rf, chance, clamp, wpick, gauss, poisson, pick } from './util.js';
import { posFit, GROUP, avgRt } from './players.js';
import { autoPick, xiScore } from './tactics.js';

export const HX = 52.5, HY = 34, GW = 3.66, GH = 2.44;
const PAS = 0, DRI = 1, CEN = 2, FRA = 3, FIN = 4, TET = 5, TAC = 6, MAR = 7, PLA = 8, CRE = 9, SAN = 10, VIT = 11, END = 12, FOR = 13, AGR = 14;
export const ORDERS = {
  go: { n: 'Encourager', i: 'megaphone', d: 480 }, up: { n: 'Tous devant', i: 'arrow-up', d: 540 }, press: { n: 'Pressez !', i: 'flame', d: 480 },
  hold: { n: 'Temporiser', i: 'timer', d: 540 }, calm: { n: 'Du calme', i: 'hand', d: 600 },
};

export function shapePos(dir, slot, bx, by, inP, tac, lim) {
  const u = dir * bx, v = dir * by;
  if (slot.p === 'GB') { const g = clamp((u + 25) / 75, 0, 1); return [dir * (-50.6 + g * (inP ? 15 : 11)), dir * v * .1]; }
  const ment = (tac.ment ?? 2) - 2, ln = ((tac.line ?? 1) - 1) * 4 + ment * 1.7; const s = (slot.x - .17) / .76; let X, Y;
  if (inP) { const def = clamp(-37 + (u + 52.5) * .47 + ln, -42, 9); X = def + s * (37 + ment * 2); if (s > .7) X = Math.max(X, u - 6); X = Math.min(X, 46); if (lim != null) X = Math.min(X, Math.max(lim - .4, u - .5)); Y = (slot.y - .5) * 2 * (31 + ((tac.width ?? 1) - 1) * 3) + v * .14; }
  else { const pr = ((tac.press ?? 1) - 1) * 3; const def = clamp(u * .56 - 23 + ln + pr * .5, -45, 3); X = def + s * (29 + pr); if (s < .35) X = Math.min(X, u - 2); X = Math.max(X, -46); Y = (slot.y - .5) * 2 * 22 + v * .4; }
  return [dir * X, dir * clamp(Y, -32.5, 32.5)];
}

export class Match {
  constructor({ home, away, neutral = false, ko = false, agg = null, crowd = 20000, weather = 'clear', comp = '' }) {
    this.ko = ko; this.agg = agg; this.neutral = neutral; this.comp = comp; this.weather = weather; this.crowd = crowd;
    this.t = 0; this.half = 1; this.score = [0, 0]; this.pens = null; this.events = []; this.added = [0, 0]; this.done = false; this.mom = []; this.momAcc = [0, 0];
    this.T = [home, away].map((x, i) => this.mkTeam(x, i)); this.poss = 0; this.c = 0; this.x = 0; this.y = 0; this.last = null; this.ctr = 0; this.chain = 0; this.pt = [0, 0];
    this.T.forEach(t => this.eff(t));
  }
  mkTeam(d, i) {
    const m = new Map(d.players.map(p => [p.id, p])); const rp = (p, si) => ({ p, id: p.id, si, sp: si >= 0 ? d.tac.slots[si].p : p.pos, con: p.con ?? 100, rt: 6.3, g: 0, as: 0, y: p.yc0 || 0, r: 0, inj: 0, in: 0, out: null, e: null, sh: 0, st: 0, ps: 0, pk: 0, tk: 0, sv: 0, kp: 0 });
    const xi = d.tac.xi.map((id, si) => m.get(id) ? rp(m.get(id), si) : null); const bench = (d.tac.bench || []).map(id => m.get(id)).filter(p => p && !p.inj && !p.sus).map(p => rp(p, -1));
    return { i, id: d.id, n: d.n, code: d.code, tac: d.tac, xi, bench, used: xi.filter(Boolean), user: !!d.user, auto: d.auto !== false, subs: 0, maxSubs: 5, coh: d.coh ?? 80, boost: d.boost || 0, fx: [], cd: {}, st: { sh: 0, sot: 0, xg: 0, pa: 0, pk: 0, co: 0, fo: 0, y: 0, r: 0, of: 0, tk: 0, sv: 0 } };
  }
  eff(t) {
    const home = t.i === 0 && !this.neutral ? 1.6 * clamp(.5 + this.crowd / 50000, .5, 1.35) : 0; const f = this.fxm(t); const lead = t.xi.some(r => r && r.p.t === 'cap') ? .6 : 0; const big = /coupe|europe|monde|ligue des|cont/i.test(this.comp);
    for (const r of t.xi) if (r) {
      const fit = posFit(r.p, r.sp), c = .74 + .26 * Math.pow(clamp(r.con, 0, 100) / 100, .8), mo = 1 + ((r.p.mor ?? 70) - 70) * .0009, k = fit * c * mo * (.955 + .045 * t.coh / 80);
      r.e = r.p.a.map(v => v * k + home + t.boost + f.all + lead + (big && r.p.t === 'big' ? 3 : 0)); if (r.inj) r.e = r.e.map(v => v * .75);
    }
  }
  fxm(t) { const mt = t.tac.ment - 2, m = { all: 0, att: mt * .5, def: (t.tac.tackle - 1) * 1.6 - mt * 3.6 + (t.tac.press - 1) * -1.2 + (t.tac.line - 1) * -6.5, calm: 0, slow: 0, drain: 0 }; for (const f of t.fx) if (f.u > this.t) { if (f.k === 'go') m.all += 2; if (f.k === 'up') { m.att += 4.5; m.def -= 4; } if (f.k === 'press') { m.def += 4; m.drain += .5; } if (f.k === 'hold') { m.def += 2; m.att -= 3; m.slow = 1; } if (f.k === 'calm') m.calm = 1; } return m; }
  order(ti, k) { const t = this.T[ti]; if ((t.cd[k] || 0) > this.t) return false; t.fx.push({ k, u: this.t + ORDERS[k].d }); t.cd[k] = this.t + 900; this.eff(t); return true; }
  dir(ti) { return ti === 0 ? 1 : -1; }
  pos(ti, si, inP) { const t = this.T[ti]; return shapePos(this.dir(ti), t.tac.slots[si], this.x, this.y, inP ?? ti === this.poss, t.tac, this.lim); }
  lineOf(ti) { const t = this.T[ti], d = -this.dir(ti); let m = -99; this.lim = null; for (const r of t.xi) if (r && r.sp !== 'GB') { const X = this.pos(ti, r.si, false)[0] * d; if (X > m) m = X; } return m; }
  act(t) { return t.xi.filter(Boolean); }
  gk(ti) { const t = this.T[ti]; return t.xi.find(r => r && r.sp === 'GB') || t.xi.find(Boolean); }
  near(ti, x, y, n = 1, noGK = true) { const a = []; for (const r of this.T[ti].xi) if (r && !(noGK && r.sp === 'GB')) { const p = this.pos(ti, r.si); a.push([Math.hypot(p[0] - x, p[1] - y), r]); } a.sort((p, q) => p[0] - q[0]); return n === 1 ? a[0] : a.slice(0, n); }
  ev(k, ti, r, o = {}) { const e = { k, ti, m: Math.max(1, Math.ceil(this.t / 60)), h: this.half, id: r?.id, n: r ? r.p.l : '', ...o }; this.events.push(e); return e; }
  R(r, v) { if (r) r.rt = clamp(r.rt + v, 3, 10); }
  tick(dt, busy = 1) {
    this.t += dt; this.pt[this.poss] += dt; const mi = Math.floor(this.t / 60); while (this.mom.length < Math.min(mi, 125)) { this.mom.push(clamp(this.momAcc[0] - this.momAcc[1], -1, 1)); this.momAcc[0] *= .72; this.momAcc[1] *= .72; }
    for (const t of this.T) { const m = this.fxm(t); for (const r of t.xi) if (r) { const pr = 1 + (t.tac.press - 1) * .2 + (t.tac.tempo - 1) * .1 + m.drain; const st = clamp(1.55 - (r.p.a[END] || 60) / 100, .5, 1.2) * (r.p.t === 'inf' ? .65 : 1) * (r.sp === 'GB' ? .25 : 1); r.con = Math.max(10, r.con - dt / 60 * .37 * pr * st * (this.weather === 'rain' || this.weather === 'snow' ? 1.1 : 1)); } }
    if ((this._e = (this._e || 0) + dt) > 240) { this._e = 0; this.T.forEach(t => this.eff(t)); }
  }
  lose(to, r, x, y) { this.poss = to; this.c = r.si; this.x = x; this.y = y; this.chain = 0; this.last = null; const u = this.dir(to) * x, t = this.T[to]; this.ctr = u < 12 ? (t.tac.counter ? 4 : chance(.35) ? 2 : 0) : 1; }

  *play() {
    const kick = Math.random() < .5 ? 0 : 1; this.firstKick = kick; yield { k: 'start' };
    yield* this.period(kick, 0, 2700); yield { k: 'ht', dur: 2 }; for (const t of this.T) for (const r of t.xi) if (r) r.con = Math.min(100, r.con + 4); this.half = 2; this.t = 2700; this.T.forEach(t => { t.fx = []; t.cd = {}; this.eff(t); });
    yield* this.period(1 - kick, 2700, 5400);
    const tie = () => this.agg ? this.score[0] + this.agg[0] === this.score[1] + this.agg[1] : this.score[0] === this.score[1];
    if (this.ko && tie()) {
      yield { k: 'et', dur: 2 }; this.half = 3; this.T.forEach(t => t.maxSubs = 6); this.t = 5400; yield* this.period(kick, 5400, 6300); this.half = 4; this.t = 6300; yield { k: 'ht', dur: 1, et: 1 }; yield* this.period(1 - kick, 6300, 7200);
      if (tie()) yield* this.shootout();
    }
    this.done = true; for (const t of this.T) { const ga = this.score[1 - t.i]; for (const r of t.used) { if (GROUP[r.sp] === 'D' || r.sp === 'GB') this.R(r, ga === 0 ? .6 : ga > 2 ? -.35 : 0); this.R(r, this.score[t.i] > ga ? .25 : this.score[t.i] < ga ? -.2 : 0); r.rt = +r.rt.toFixed(1); } }
    yield { k: 'ft', dur: 2 };
  }
  *period(kick, from, to) {
    this.t = from; yield* this.kickoff(kick); const add = this.half <= 2 ? rf(60, this.half === 1 ? 180 : 330) : rf(30, 90); this.added[this.half - 1] = Math.round(add / 60); let g = 0;
    while (this.t < to + add && g++ < 700) { yield* this.manage(); yield* this.turn(); }
  }
  *kickoff(ti) { this.poss = ti; this.x = 0; this.y = 0; this.ctr = 0; this.last = null; const t = this.T[ti]; const s = this.act(t).filter(r => r.sp !== 'GB').sort((a, b) => t.tac.slots[b.si].x - t.tac.slots[a.si].x)[0] || this.act(t)[0]; this.c = s.si; yield { k: 'setup', ph: 'kick', t: ti, a: s.si, x: 0, y: 0, dur: 1.6 }; const m = this.act(t).filter(r => GROUP[r.sp] === 'M' && r !== s); const r = m.length ? pick(m) : this.act(t).find(q => q !== s); yield* this.doPass(this.T[ti].xi[this.c], r, 'short', true); }
  *manage() {
    for (const t of this.T) {
      if (!t.auto) continue; const m = this.t / 60, d = this.score[t.i] - this.score[1 - t.i];
      if (!t.user && this.t - (t.lt || 0) > 420) { t.lt = this.t; let me = t.m0 ??= t.tac.ment; if (m > 60) me = d < 0 ? Math.min(4, me + (m > 78 ? 2 : 1)) : d === 1 && m > 80 ? Math.max(0, me - 1) : d > 1 ? Math.max(1, me - 1) : me; t.tac.ment = me; if (m > 75 && d > 0) t.tac.waste = true; if (chance(.13)) this.order(t.i, d < 0 ? 'up' : d > 0 && m > 70 ? 'hold' : 'go'); }
      if (t.subs >= t.maxSubs || !t.bench.length) continue; const inj = t.xi.find(r => r && r.inj); const win = m > 56 && this.t - (t.ls || 0) > 500;
      if (!inj && !win) continue; let out = inj; if (!out) { const c = this.act(t).filter(r => r.sp !== 'GB').map(r => [r.con + (r.rt - 6.5) * 9 + (r.y ? -6 : 0), r]).sort((a, b) => a[0] - b[0])[0]; if (!c || (c[0] > 78 && m < 72)) continue; out = c[1]; }
      const b = t.bench.filter(r => (r.p.pos === 'GB') === (out.sp === 'GB')).map(r => [r.p.ovr * posFit(r.p, out.sp) + rf(0, 2), r]).sort((a, b) => b[0] - a[0])[0]; if (!b) continue; if (!inj && b[0] < out.p.ovr * posFit(out.p, out.sp) * (.68 + .32 * out.con / 100) - 6) continue;
      t.ls = this.t; yield this.sub(t.i, out.si, b[1].id);
    }
  }
  sub(ti, si, id) { const t = this.T[ti], out = t.xi[si], b = t.bench.findIndex(r => r.id === id); if (b < 0 || !out || t.subs >= t.maxSubs) return null; const r = t.bench.splice(b, 1)[0]; r.si = si; r.sp = t.tac.slots[si].p; r.in = this.t; out.out = this.t; t.xi[si] = r; t.used.push(r); t.subs++; this.eff(t); this.ev('sub', ti, r, { o: out.p.l, oid: out.id }); return { k: 'sub', t: ti, a: si, r, out, dur: 1.4 }; }
  swap(ti, a, b) { const t = this.T[ti];[t.xi[a], t.xi[b]] = [t.xi[b], t.xi[a]]; for (const i of [a, b]) if (t.xi[i]) { t.xi[i].si = i; t.xi[i].sp = t.tac.slots[i].p; } this.eff(t); }
  reform(ti) { const t = this.T[ti]; t.xi.forEach((r, i) => { if (r) { r.si = i; r.sp = t.tac.slots[i].p; } }); if (!t.xi[this.c] && ti === this.poss) this.c = this.act(t)[0].si; this.eff(t); }

  *turn() {
    const ti = this.poss, oi = 1 - ti, T = this.T[ti], O = this.T[oi], d = this.dir(ti), tac = T.tac; let r = T.xi[this.c]; if (!r) { r = this.near(ti, this.x, this.y)[1]; this.c = r.si; }
    const fa = this.fxm(T), fd = this.fxm(O), u = d * this.x, v = d * this.y, dg = Math.hypot(HX - u, v); this.lim = null; const oline = this.lineOf(oi); this.lim = oline;
    const [pd, def] = this.near(oi, this.x, this.y); const ctr = this.ctr > 0; const prs = clamp((9 - pd) / 9 + (O.tac.press - 1) * .16 - (ctr ? .25 : 0), 0, 1);
    this.momAcc[ti] += clamp((u + 10) / 260, 0, .22); this.chain++; const ment = tac.ment - 2 + (fa.att - (tac.ment - 2) * .5) * .15; const g = GROUP[r.sp];
    const opt = [];
    if (r.sp !== 'GB') {
      if (dg < 31) { const ang = Math.atan2(2 * GW * (HX - u + .1), (HX - u) ** 2 + v * v - GW * GW); const a = ang < 0 ? Math.PI : ang; opt.push(['shot', (dg < 12 ? 8 : dg < 18 ? 4.6 : 1.25 * (r.p.t === 'can' ? 2 : 1)) * clamp(a / .38, .15, 1.6) * (g === 'A' ? 1 : g === 'M' ? 1.18 : .6) * (1 + ment * .1)]); }
      if (u > 22 && Math.abs(v) > 15) opt.push(['cross', (u > 34 ? 3 : 1.4) * (tac.width === 2 ? 1.35 : tac.width === 0 ? .7 : 1) * (r.e[CEN] / 75)]);
      opt.push(['drib', (g === 'A' ? .95 : g === 'M' ? .55 : .3) * (r.e[DRI] / 72) * (r.p.t === 'dri' ? 1.5 : 1) * (ctr ? 1.5 : 1) * (tac.tempo === 0 ? .7 : 1)]);
    }
    if (u > -18 && u < 40) opt.push(['thru', .62 * (r.e[CRE] / 72) * (r.p.t === 'las' ? 1.4 : 1) * (1 + ment * .12) * (ctr ? 1.9 : 1) * (tac.tempo === 2 ? 1.35 : 1) * (O.tac.line === 2 ? 1.35 : O.tac.line === 0 ? .7 : 1)]);
    opt.push(['long', (u < 5 ? .5 : .12) * [.35, 1, 2.6][tac.pass] * (r.sp === 'GB' ? tac.playout ? .4 : 1.9 : 1) * (tac.counter && ctr ? 1.4 : 1)]);
    opt.push(['short', 2.9 * [1.35, 1, .8][tac.pass] * (tac.tempo === 0 ? 1.25 : 1)]);
    if (u < -30 && prs > .55 && r.sp !== 'GB') opt.push(['clear', .7]);
    const ch = wpick(opt, o => o[1])[0]; if (this.ctr) this.ctr--;
    const dt = rf(19, 33) * (tac.tempo === 0 ? 1.15 : tac.tempo === 2 ? .88 : 1) * (tac.waste ? 1.12 : 1) * (fa.slow ? 1.15 : 1) * (ctr ? .55 : 1);
    this.tick(dt);
    // Faute avant l'action
    const pf = .052 + (O.tac.tackle - 1) * .025 + (def.e[AGR] - 65) * .0006 + (ch === 'drib' ? .05 : 0); if (pd < 13 && r.sp !== 'GB' && u > -40 && chance(pf * (fd.calm ? .55 : 1))) { yield* this.foul(def, r); return; }
    if (ch === 'shot') { yield* this.shoot(r, def, prs, {}); return; }
    if (ch === 'drib') {
      const p = clamp(.6 + (r.e[DRI] * .6 + r.e[VIT] * .4 - def.e[TAC] * .6 - def.e[PLA] * .4) * .007 + (r.p.t === 'dri' ? .07 : 0) - (O.tac.tackle - 1) * .03 - fd.def * .006 + fa.att * .004 - (def.p.t === 'mur' ? .06 : 0) + (ctr ? .08 : 0), .12, .92); const ok = chance(p); const l = rf(6, 12);
      const nu = clamp(u + l * rf(.55, 1), -50, 49), nv = clamp(v + (Math.abs(v) > 20 && u > 25 ? -Math.sign(v) * rf(1, 7) : rf(-6, 6)), -32, 32); const x1 = d * (ok ? nu : u + (nu - u) * .55), y1 = d * (ok ? nv : v + (nv - v) * .55);
      yield { k: 'drib', t: ti, a: r.si, x0: this.x, y0: this.y, x1, y1, ok, by: def.si, dur: rf(1.2, 1.7) }; this.x = x1; this.y = y1;
      if (ok) { this.R(r, .07); this.R(def, -.03); this.ctr = Math.max(this.ctr, 1); } else { this.R(r, -.05); this.R(def, .12); def.tk++; O.st.tk++; this.lose(oi, def, x1, y1); } return;
    }
    if (ch === 'clear') { const x1 = d * rf(-5, 20), y1 = d * rf(-28, 28); const w = chance(.33) ? ti : oi; this.x = x1; this.y = y1; const q = this.near(w, x1, y1)[1]; yield { k: 'pass', t: ti, a: r.si, b: q.si, bt: w, x1, y1, hi: 1, ok: w === ti, by: q.si, sub: 'clear', dur: 1.9 }; if (w !== ti) this.lose(w, q, x1, y1); else { this.c = q.si; } return; }
    // Passes
    let tgt; const mates = this.act(T).filter(m => m !== r); const info = mates.map(m => { const p = this.pos(ti, m.si, true); const dd = Math.hypot(p[0] - this.x, p[1] - this.y); return { m, p, dd, fw: d * p[0] - u, op: this.near(oi, p[0], p[1])[0] }; });
    const fz = q => { const s = d * q.p[1]; return tac.focus === 0 ? (s < -9 ? 1.7 : 1) : tac.focus === 3 ? (s > 9 ? 1.7 : 1) : tac.focus === 1 ? (Math.abs(s) < 14 ? 1.45 : .9) : 1; };
    if (ch === 'short') { tgt = wpick(info, q => (q.m.sp === 'GB' ? (u < -25 ? .35 : .01) : 1) * Math.exp(-(((q.dd - 14) / 13) ** 2)) * Math.max(.12, 1 + clamp(q.fw, -14, 18) * (.055 + ment * .008 + (ctr ? .035 : 0))) * (.35 + clamp(q.op, 0, 9) / 9) * fz(q)); yield* this.doPass(r, tgt.m, 'short', false, prs, def); return; }
    if (ch === 'thru') { const c = info.filter(q => GROUP[q.m.sp] === 'A' || q.m.sp === 'MOC' || q.m.sp === 'MG' || q.m.sp === 'MD'); if (c.length) { tgt = wpick(c, q => (GROUP[q.m.sp] === 'A' ? 1.6 : 1.1) * fz(q) * (.3 + clamp(q.fw + 10, 0, 30) / 30)); yield* this.doPass(r, tgt.m, 'thru', false, prs, def); return; } tgt = wpick(info, q => Math.max(.1, q.fw)); yield* this.doPass(r, tgt.m, 'short', false, prs, def); return; }
    if (ch === 'long') { tgt = wpick(info, q => q.dd > 20 && q.fw > 5 ? (1 + q.fw / 30) * fz(q) : .02); yield* this.doPass(r, tgt.m, 'long', false, prs, def); return; }
    if (ch === 'cross') { yield* this.cross(r, prs); return; }
  }
  *doPass(r, m, sub, free, prs = 0, def = null) {
    const ti = this.poss, oi = 1 - ti, T = this.T[ti], O = this.T[oi], d = this.dir(ti), u = d * this.x; let [x1, y1] = this.pos(ti, m.si, true); const fa = this.fxm(T), fd = this.fxm(O);
    if (free) { yield { k: 'pass', t: ti, a: r.si, b: m.si, bt: ti, x1, y1, hi: 0, ok: true, sub: 'short', dur: 1.1 }; this.x = x1; this.y = y1; this.c = m.si; return; }
    if (sub === 'thru') { x1 = d * clamp(Math.max(d * x1, u + 8) + rf(7, 15), -40, 44); y1 *= .82; } else { x1 += rf(-2, 3) * d; y1 += rf(-2, 2); }
    y1 = clamp(y1, -32.5, 32.5); const dd = Math.hypot(x1 - this.x, y1 - this.y); this.lim = null; const [nd, nr] = this.near(oi, x1, y1);
    const q = (r.e[PAS] * .7 + r.e[CRE] * .3), dq = (nr.e[PLA] * .6 + nr.e[MAR] * .4) + fd.def; const wet = this.weather === 'rain' || this.weather === 'snow' ? .015 : 0;
    let p = sub === 'short' ? .955 - dd * .003 - prs * .1 : sub === 'long' ? .64 - dd * .002 - prs * .08 : .56 - prs * .08 + (O.tac.line === 2 ? .13 : O.tac.line === 0 ? -.07 : 0) - (O.tac.trap ? .045 : 0); p += (q - dq) * (sub === 'short' ? .0037 : .0057) - clamp(5 - nd, 0, 5) * .014 + (r.p.t === 'las' ? .04 : 0) - (O.tac.press - 1) * .012 - wet + (this.ctr > 0 ? (T.tac.counter ? .075 : .045) + (O.tac.ment - 2) * .012 : T.tac.counter ? -.006 : 0) + (O.tac.mark ? -.012 : 0);
    if (u > 20 && sub === 'short') p -= .02; p = clamp(p, .12, .97); const ok = chance(p); T.st.pa++; r.ps++;
    // Hors-jeu
    if (sub === 'thru' && ok && chance(O.tac.trap ? .24 : .12)) { T.st.of++; yield { k: 'pass', t: ti, a: r.si, b: m.si, bt: ti, x1, y1, hi: .15, ok: true, sub, dur: 1.4, off: 1 }; this.ev('off', ti, m); this.x = x1; this.y = y1; yield* this.restart(oi, 'fk', x1, y1); return; }
    const hi = sub === 'long' ? .8 : sub === 'thru' ? .12 : dd > 24 ? .5 : 0; const dur = clamp(.65 + dd * .04, .85, 2.1);
    if (ok) { T.st.pk++; r.pk++; this.R(r, sub === 'short' ? .012 : .06); yield { k: 'pass', t: ti, a: r.si, b: m.si, bt: ti, x1, y1, hi, ok, sub, dur }; this.last = r; this.x = x1; this.y = y1; this.c = m.si; if (sub === 'thru') { this.ctr = Math.max(this.ctr, 2); if (d * x1 > 30) { r.kp++; this.tick(4); this.lim = null; const df = this.near(oi, x1, y1)[1]; yield* this.shoot(m, df, .15, { one: 1 }); } } return; }
    this.R(r, -.035); if (chance(.16) && Math.abs(y1) > 20) { const sy = Math.sign(y1) * HY; yield { k: 'pass', t: ti, a: r.si, b: m.si, bt: ti, x1, y1: sy * 1.04, hi, ok: false, out: 1, sub, dur }; this.x = x1; this.y = sy; yield* this.restart(oi, 'throw', x1, sy); return; }
    const kx = this.x + (x1 - this.x) * rf(.6, .95), ky = this.y + (y1 - this.y) * rf(.6, .95); this.R(nr, .07); yield { k: 'pass', t: ti, a: r.si, b: nr.si, bt: oi, x1: kx, y1: ky, hi, ok, by: nr.si, sub, dur: dur * .9 }; this.lose(oi, nr, kx, ky);
  }
  *cross(r, prs, corner) {
    const ti = this.poss, oi = 1 - ti, T = this.T[ti], O = this.T[oi], d = this.dir(ti); const box = this.act(T).filter(m => m !== r && m.sp !== 'GB').map(m => [m, (GROUP[m.sp] === 'A' ? 1.9 : GROUP[m.sp] === 'M' ? 1.1 : corner ? (m.sp === 'DC' ? 2.2 : .5) : .08) * (m.e[TET] / 70) ** 2 * (m.p.t === 'air' ? 1.6 : 1)]); const m = wpick(box, x => x[1])[0]; const ds = this.act(O).filter(x => x.sp !== 'GB'); const df = wpick(ds, x => (x.sp === 'DC' ? 3 : GROUP[x.sp] === 'D' ? 1.3 : .5) * (x.e[TET] / 70) ** 2);
    const u1 = rf(41, 47.5), v1 = rf(-7, 7), x1 = d * u1, y1 = d * v1; const gk = this.gk(oi); T.st.pa++; r.ps++;
    const p = clamp((corner ? .36 : .37) + (r.e[CEN] - 68) * .004 + ((m.e[TET] + m.e[FOR] * .4) - (df.e[TET] + df.e[FOR] * .4)) * .004 - prs * .05 - (gk.e[5] - 68) * .002, .1, .68);
    if (chance(p)) { T.st.pk++; r.kp++; r.pk++; this.R(r, .1); const head = chance(.7); yield { k: 'pass', t: ti, a: r.si, b: m.si, bt: ti, x1, y1, hi: .75, ok: true, sub: 'cross', head, dur: 1.5 }; this.last = r; this.x = x1; this.y = y1; this.c = m.si; yield* this.shoot(m, df, .5, { head }); return; }
    const w = rnd(); if (w < .25) { yield { k: 'pass', t: ti, a: r.si, b: gk.si, bt: oi, x1: d * 48.5, y1: d * rf(-3, 3), hi: .75, ok: false, by: gk.si, sub: 'cross', grab: 1, dur: 1.5 }; this.R(gk, .08); this.lose(oi, gk, d * 48.5, 0); return; }
    if (w < .5 && !corner) { yield { k: 'pass', t: ti, a: r.si, b: df.si, bt: oi, x1, y1, hi: .7, ok: false, by: df.si, sub: 'cross', head: 1, dur: 1.4 }; yield* this.corner(ti); return; }
    const x2 = d * rf(22, 34), y2 = rf(-18, 18); yield { k: 'pass', t: ti, a: r.si, b: df.si, bt: oi, x1, y1, hi: .7, ok: false, by: df.si, sub: 'cross', head: 1, dur: 1.4 }; this.R(df, .08); const s = chance(corner ? .42 : .3) ? ti : oi; this.x = x2; this.y = y2; this.lim = null; const q = this.near(s, x2, y2)[1]; yield { k: 'pass', t: oi, a: df.si, b: q.si, bt: s, x1: x2, y1: y2, hi: .55, ok: s === oi, by: q.si, sub: 'clear', head: 1, dur: 1.3 }; if (s === ti) { this.poss = ti; this.c = q.si; } else this.lose(oi, q, x2, y2);
  }
  xg(dg, v, u, o) { const ang = Math.atan2(2 * GW * (HX - u + .1), (HX - u) ** 2 + v * v - GW * GW), a = ang < 0 ? Math.PI : ang; let x = .98 / (1 + Math.exp(-(-1.62 - .098 * dg + 1.38 * a + .55))); if (o.head) x *= .52; if (o.one) x *= 1.55; if (o.fk) x = .062; if (o.pen) x = .77; return clamp(x, .012, .86); }
  *shoot(r, def, prs, o) {
    const ti = this.poss, oi = 1 - ti, T = this.T[ti], O = this.T[oi], d = this.dir(ti), u = d * this.x, v = d * this.y, dg = Math.hypot(HX - u, v), gk = this.gk(oi), fa = this.fxm(T), fd = this.fxm(O); let xg = this.xg(dg, v, u, o); if (!o.fk) xg *= 1 - prs * .22;
    const far = dg > 18, sk = o.fk ? r.e[FRA] + (r.p.t === 'cf' ? 16 : 0) : o.head ? r.e[TET] * .7 + r.e[SAN] * .3 + (r.p.t === 'air' ? 5 : 0) : far ? r.e[FRA] * .75 + r.e[SAN] * .25 + (r.p.t === 'can' ? 9 : 0) : r.e[FIN] * .7 + r.e[SAN] * .3 + (r.p.t === 'ren' ? 6 : 0); const gs = (gk.e[1] * .35 + gk.e[3] * .25 + gk.e[8] * .2 + gk.e[o.one ? 4 : 6] * .2) * (gk.sp === 'GB' && gk.p.pos === 'GB' ? 1 : .4);
    const ds = def ? (def.e[MAR] + def.e[TAC]) / 2 : 65; const pg = clamp(xg * 1.2 * Math.exp((sk - gs) / 40) * Math.exp((68 - ds) / 130) * (1 + fa.att * .012 - fd.def * .02), .005, .92); T.st.sh++; T.st.xg += xg; r.sh++; this.momAcc[ti] += .35 + xg * .5; if (this.last) this.last.kp++;
    let res; const q = rnd(); if (q < pg) res = 'goal'; else { const s = rnd(), on = clamp(.36 + (sk - 70) * .004, .2, .5), bl = o.pen || o.one ? .05 : def?.p.t === 'mur' ? .3 : .22; res = s < on ? (chance(.42) ? 'corner' : 'save') : s < on + bl ? 'block' : s < on + bl + .025 ? 'post' : 'wide'; }
    const sy = rnd() < .5 ? -1 : 1; let ty, tz; if (res === 'goal') { ty = sy * rf(1.2, 3.3); tz = o.head ? rf(.3, 2) : chance(.55) ? rf(.15, .7) : rf(.8, 2.2); } else if (res === 'post') { if (chance(.4)) { ty = sy * rf(0, 3); tz = GH + .05; } else { ty = sy * GW; tz = rf(.3, 1.9); } } else if (res === 'wide') { ty = sy * (chance(.6) ? rf(4.3, 8) : rf(0, 4)); tz = Math.abs(ty) < 4.2 ? rf(2.9, 5.5) : rf(.4, 3.5); } else { ty = sy * rf(.4, 3.2); tz = rf(.2, 2); }
    const A = { k: 'shot', t: ti, a: r.si, r, gk: gk.si, by: def?.si, x0: this.x, y0: this.y, ty, tz, res, xg, head: o.head, fk: o.fk, one: o.one, far, dur: clamp(.45 + dg * .024, .6, 1.25) + (o.head ? .1 : .25) }; if (res === 'goal' || res === 'save' || res === 'corner') { T.st.sot++; r.st++; }
    yield A;
    if (res === 'goal') { yield* this.goal(ti, r, { fk: o.fk, head: o.head, far, one: o.one, xg }); return; }
    if (xg > .1 || res === 'post') this.ev('miss', ti, r, { res, xg: +xg.toFixed(2) }); this.R(r, res === 'save' || res === 'corner' ? .1 : res === 'post' ? .1 : -.08 - xg * .5); if (res === 'save' || res === 'corner') { this.R(gk, .16 + xg * .9); gk.sv++; O.st.sv++; }
    if (res === 'corner') { yield* this.corner(ti); return; }
    if (res === 'block' || res === 'post') { if (res === 'block' && chance(.3)) { yield* this.corner(ti); return; } const s = chance(.3) ? ti : oi, x2 = d * rf(res === 'post' ? 40 : 24, res === 'post' ? 47 : 40), y2 = rf(-15, 15); this.x = x2; this.y = y2; this.lim = null; const qn = this.near(s, x2, y2)[1]; yield { k: 'loose', t: s, a: qn.si, x1: x2, y1: y2, dur: .8 }; if (s === ti) { this.c = qn.si; this.last = null; if (res === 'post' && chance(.35)) yield* this.shoot(qn, def, .4, {}); } else this.lose(oi, qn, x2, y2); return; }
    if (res === 'save') { this.lose(oi, gk, d * 48.5, d * ty * .5); yield { k: 'hold', t: oi, a: gk.si, x1: this.x, y1: this.y, dur: 1 }; return; }
    yield* this.restart(oi, 'gk', d * 47, 0);
  }
  *goal(ti, r, o) {
    const oi = 1 - ti; this.score[ti]++; r.g++; this.R(r, 1.05); const as = this.last && this.last !== r && !o.fk && !o.pen ? this.last : null; if (as) { as.as++; this.R(as, .65); } for (const x of this.T[oi].xi) if (x && (GROUP[x.sp] === 'D' || x.sp === 'GB')) this.R(x, -.22); for (const x of this.T[ti].xi) if (x && x !== r) this.R(x, .05);
    const e = this.ev('goal', ti, r, { as: as?.p.l, asid: as?.id, s: [...this.score], pen: o.pen, fk: o.fk, head: o.head }); this.momAcc[ti] += .4; yield { k: 'goal', t: ti, a: r.si, r, as, e, o, dur: 5 }; this.tick(rf(35, 60)); yield* this.kickoff(oi);
  }
  *corner(ti) { const t = this.T[ti], d = this.dir(ti); this.poss = ti; t.st.co++; const s = pick([-1, 1]); this.x = d * HX; this.y = s * HY; const r = t.xi.find(q => q && q.id === t.tac.ck) || this.near(ti, this.x, this.y)[1]; this.c = r.si; this.last = null; this.tick(rf(18, 30)); this.momAcc[ti] += .12; yield { k: 'setup', ph: 'corner', t: ti, a: r.si, x: this.x * .997, y: this.y * .994, dur: 2.2 }; yield* this.cross(r, .1, true); }
  *restart(ti, ph, x, y) { this.poss = ti; this.x = x; this.y = clamp(y, -HY, HY); this.last = null; this.ctr = 0; this.lim = null; const r = ph === 'gk' ? this.gk(ti) : this.near(ti, x, y)[1]; this.c = r.si; if (ph === 'gk') { this.x = -this.dir(ti) * 47; this.y = pick([-1, 1]) * 5; } this.tick(rf(8, 18) * (this.T[ti].tac.waste ? 1.6 : 1)); yield { k: 'setup', ph, t: ti, a: r.si, x: this.x, y: this.y, dur: ph === 'gk' ? 1.7 : 1.3 }; if (ph === 'throw') { const m = this.near(ti, x - this.dir(ti) * rf(-6, 8), y * .75, 3).map(q => q[1]).find(q => q !== r); if (m) yield* this.doPass(r, m, 'short', chance(.85), .3); } }
  *foul(df, r) {
    const ti = this.poss, oi = 1 - ti, T = this.T[ti], O = this.T[oi], d = this.dir(ti), u = d * this.x, v = d * this.y, dg = Math.hypot(HX - u, v); O.st.fo++; this.R(df, -.12); const box = u > 36 && Math.abs(v) < 20.2; if (box && chance(.62)) return yield* this.noFoul(df, r);
    yield { k: 'foul', t: oi, a: df.si, v: r.si, x: this.x, y: this.y, pen: box, dur: 1.5 }; const calm = this.fxm(O).calm; const last = u > 25 && this.ctr > 0; const pc = (.2 + (O.tac.tackle - 1) * .08 + (df.e[AGR] - 65) * .003 + (last ? .15 : 0) + (box ? .15 : 0)) * (calm ? .55 : 1);
    if (chance(pc)) { const red = chance(last ? .07 : .018); if (red || df.y) { df.r = 1; O.st.r++; if (!red) O.st.y++; this.R(df, -1.6); this.ev('red', oi, df, { two: !red }); yield { k: 'card', t: oi, a: df.si, r: df, red: 1, two: !red, dur: 2 }; O.xi[df.si] = null; df.out = this.t; if (df.sp === 'GB') { const sg = O.bench.find(q => q.p.pos === 'GB'); if (sg && O.subs < O.maxSubs) { const o = this.act(O).sort((a, b) => a.con - b.con)[0]; O.bench.splice(O.bench.indexOf(sg), 1); o.out = this.t; O.xi[o.si] = null; sg.si = df.si; sg.sp = 'GB'; sg.in = this.t; O.xi[df.si] = sg; O.used.push(sg); O.subs++; } else { const o = this.act(O)[0]; O.xi[o.si] = null; o.si = df.si; o.sp = 'GB'; O.xi[df.si] = o; } } this.eff(O); } else { df.y = 1; O.st.y++; this.R(df, -.25); this.ev('yel', oi, df); yield { k: 'card', t: oi, a: df.si, r: df, red: 0, dur: 1.4 }; } }
    if (chance(.022 + (O.tac.tackle - 1) * .008) && !r.inj) { r.inj = 1; this.ev('inj', ti, r); this.eff(T); yield { k: 'inj', t: ti, a: r.si, r, dur: 1.8 }; }
    if (box) { yield* this.penalty(ti); return; }
    if (dg < 29 && u > 22 && chance(.72)) { const k = T.xi.find(q => q && q.id === T.tac.fk) || r; this.c = k.si; this.last = null; this.tick(rf(30, 50)); yield { k: 'setup', ph: 'fk', t: ti, a: k.si, x: this.x, y: this.y, wall: 1, dur: 2.2 }; if (Math.abs(v) > 17) { yield* this.cross(k, .05, true); return; } yield* this.shoot(k, df.r ? null : df, .1, { fk: 1 }); return; }
    yield* this.restart(ti, 'fk', this.x, this.y);
  }
  *noFoul(df, r) { this.R(df, .1); df.tk++; this.T[df && 1 - this.poss].st.tk++; yield { k: 'drib', t: this.poss, a: r.si, x0: this.x, y0: this.y, x1: this.x, y1: this.y * .9, ok: false, by: df.si, dur: 1 }; this.lose(1 - this.poss, df, this.x, this.y); }
  penCalc(r, gk, ans, side) {
    const auto = () => ({ d: wpick([-1, 0, 1], x => x ? 1 : .35), h: chance(.3) ? 1 : 0 }); const s = side === 'shoot' && ans ? ans : auto(), k = side === 'keep' && ans ? ans : { d: wpick([-1, 0, 1], x => x ? 1 : .18) }; const sk = (r.e || r.p.a)[FIN] * .5 + (r.e || r.p.a)[SAN] * .5 + (r.p.t === 'pen' ? 14 : 0), gs = (gk.e || gk.p.a)[1] * .6 + (gk.e || gk.p.a)[3] * .4 + (gk.p.t === 'arr' ? 14 : 0);
    const miss = (s.h ? .13 : .035) + (s.d ? .02 : -.02) - (sk - 70) * .002; let res; if (chance(clamp(miss, .01, .3))) res = chance(.25) ? 'post' : 'wide'; else if (s.d === k.d) res = chance(clamp((s.h ? .42 : .64) - (sk - gs) * .008, .15, .9)) ? 'save' : 'goal'; else res = 'goal';
    let ty = s.d * rf(2.2, 3.2) + (s.d ? 0 : rf(-.5, .5)), tz = s.h ? rf(1.5, 2.2) : rf(.2, .8); if (res === 'wide') { if (s.h || !s.d) tz = rf(2.9, 4); else ty = s.d * rf(4.1, 5); } if (res === 'post') { if (s.d) ty = s.d * GW; else tz = GH; } return { res, ty, tz, dive: k.d };
  }
  *penalty(ti) {
    const oi = 1 - ti, T = this.T[ti], d = this.dir(ti), r = T.xi.find(q => q && q.id === T.tac.pk) || this.act(T).sort((a, b) => b.e[FIN] - a.e[FIN])[0], gk = this.gk(oi); this.c = r.si; this.x = d * (HX - 11); this.y = 0; this.last = null; this.tick(rf(50, 80)); yield { k: 'setup', ph: 'pen', t: ti, a: r.si, x: this.x, y: 0, dur: 2.6 }; const side = T.user ? 'shoot' : this.T[oi].user ? 'keep' : null; const ans = side ? yield { k: 'ask', side, t: ti, r, gk, dur: 0 } : null; const c = this.penCalc(r, gk, ans, side); T.st.sh++; T.st.xg += .77; r.sh++; if (c.res === 'goal' || c.res === 'save') { T.st.sot++; r.st++; }
    yield { k: 'shot', t: ti, a: r.si, r, gk: gk.si, x0: this.x, y0: 0, ty: d * c.ty, tz: c.tz, res: c.res, dive: d * c.dive, xg: .77, pen: 1, dur: .85 }; if (c.res === 'goal') { yield* this.goal(ti, r, { pen: 1, xg: .77 }); return; } this.ev('pmiss', ti, r, { res: c.res }); this.R(r, -.7); if (c.res === 'save') { this.R(gk, 1); gk.sv++; } this.tick(8); if (c.res === 'save' && chance(.5)) yield* this.corner(ti); else yield* this.restart(oi, 'gk', d * 47, 0);
  }
  *shootout() {
    this.half = 5; this.pens = [[], []]; yield { k: 'so', dur: 2 }; const ord = this.T.map(t => this.act(t).filter(r => r.sp !== 'GB' || this.act(t).length < 3).sort((a, b) => (b.e[FIN] + b.e[SAN] + (b.p.t === 'pen' ? 40 : 0)) - (a.e[FIN] + a.e[SAN] + (a.p.t === 'pen' ? 40 : 0)))); const f = rnd() < .5 ? 0 : 1; const sc = i => this.pens[i].filter(Boolean).length;
    for (let n = 0; n < 40; n++) {
      const ti = (f + n) % 2, oi = 1 - ti, round = Math.floor(n / 2); const r = ord[ti][round % ord[ti].length], gk = this.gk(oi); this.poss = ti; this.c = r.si; this.x = HX - 11; this.y = 0; yield { k: 'setup', ph: 'so', t: ti, a: r.si, x: HX - 11, y: 0, dur: 2 }; const side = this.T[ti].user ? 'shoot' : this.T[oi].user ? 'keep' : null; const ans = side ? yield { k: 'ask', side, t: ti, r, gk, dur: 0 } : null; const c = this.penCalc(r, gk, ans, side);
      yield { k: 'shot', t: ti, a: r.si, r, gk: gk.si, x0: this.x, y0: 0, ty: c.ty, tz: c.tz, res: c.res, dive: c.dive, xg: .77, pen: 1, so: 1, dur: .85 }; this.pens[ti].push(c.res === 'goal'); this.ev('so', ti, r, { ok: c.res === 'goal' }); yield { k: 'sores', t: ti, r, ok: c.res === 'goal', dur: 1.3 };
      const a = sc(0), b = sc(1), la = Math.max(0, 5 - this.pens[0].length), lb = Math.max(0, 5 - this.pens[1].length); if (this.pens[0].length <= 5 && this.pens[1].length <= 5 && (la || lb)) { if (a > b + lb || b > a + la) break; } else if (this.pens[0].length === this.pens[1].length && a !== b) break; else if (la === 0 && lb === 0 && this.pens[0].length === 5 && this.pens[1].length === 5 && a !== b) break;
    }
    this.penScore = [sc(0), sc(1)];
  }
  run(it = this.play()) { let r = it.next(); while (!r.done) r = it.next(); return this.result(); }
  winner() { const s = this.score, g = this.agg || [0, 0]; const a = s[0] + (this.ko ? g[0] : 0), b = s[1] + (this.ko ? g[1] : 0); return a > b ? 0 : b > a ? 1 : this.penScore ? (this.penScore[0] > this.penScore[1] ? 0 : 1) : -1; }
  possPct() { const s = this.pt[0] + this.pt[1] || 1; return Math.round(this.pt[0] / s * 100); }
  mvp() { return this.T.flatMap(t => t.used.map(r => ({ r, t: t.i }))).sort((a, b) => b.r.rt - a.r.rt)[0]; }
  result() { return { s: [...this.score], pens: this.penScore, et: this.half > 2, w: this.winner() }; }
}

// Simulation éclair entre clubs gérés par l'ordinateur
export function quick(ra, rb, { neutral = false, ko = false, agg = null } = {}) {
  const d = (ra - rb + (neutral ? 0 : 2.6)); const la = clamp(1.32 * Math.exp(d * .052), .15, 5.4), lb = clamp(1.32 * Math.exp(-d * .052), .12, 5.4); let s = [poisson(la), poisson(lb)], pens = null, et = false; if (rnd() < .06 && s[0] !== s[1]) { const m = Math.min(...s); s = [m, m]; }
  if (ko) { const g = agg || [0, 0]; if (s[0] + g[0] === s[1] + g[1]) { et = true; s[0] += poisson(la * .3); s[1] += poisson(lb * .3); if (s[0] + g[0] === s[1] + g[1]) { let a = 0, b = 0, n = 0; do { if (n < 5 || a === b) { a += rnd() < .75 ? 1 : 0; b += rnd() < .75 ? 1 : 0; } n++; } while (n < 5 || a === b); pens = [a, b]; } } const a = s[0] + g[0], b = s[1] + g[1]; return { s, pens, et, w: a > b ? 0 : b > a ? 1 : pens[0] > pens[1] ? 0 : 1 }; }
  return { s, pens, et, w: s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1 };
}
