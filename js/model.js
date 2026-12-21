/* AP1000 plant simulator - physics engine.
   No DOM access: runs in the browser and in Node (see tests/). SI units inside: MPa abs, degC, kg/s, MW, tonnes.
   Reduced-order training model. Not a licensing, design or safety-analysis code. */
(function (root) {
'use strict';
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- water properties ---------- */
const N = [0, 1167.0521452767, -724213.16703206, -17.073846940092, 12020.824702470, -3232555.0322333, 14.915108613530, -4823.2657361591, 405113.40542057, -0.23855557567849, 650.17534844798];
// Once-through condenser on sea water. At full steam flow the sea warms by RISE and the steam condenses TTD above the outlet.
const SEA = { min: 15, max: 35, def: 30, rise: 11, ttd: 4, air: 0.206 };
const seaKpa = (t, x) => psat(t + (SEA.rise + SEA.ttd) * x) * 1000 + SEA.air, vacGain = v => 1 - clamp((v - 9.8) * 0.006, -0.03, 0.3);
function siteFull(t) { const kpa = seaKpa(t, 1), mw = K.gross0 * vacGain(kpa), q = K.Qcore + K.Qrcp; return { kpa, mw, gross: mw / q * 100, net: (mw - K.house) / q * 100 }; } // steady state, reactor at 100%
function psat(Tc) { // IAPWS-IF97 region 4
  const T = clamp(Tc, 1, 373.5) + 273.15, v = T + N[9] / (T - N[10]);
  const A = v * v + N[1] * v + N[2], B = N[3] * v * v + N[4] * v + N[5], C = N[6] * v * v + N[7] * v + N[8];
  return Math.pow(2 * C / (-B + Math.sqrt(B * B - 4 * A * C)), 4);
}
function tsat(P) {
  const b = Math.pow(clamp(P, 0.0007, 21.9), 0.25), E = b * b + N[3] * b + N[6], F = N[1] * b * b + N[4] * b + N[7], G = N[2] * b * b + N[5] * b + N[8];
  const D = 2 * G / (-F - Math.sqrt(F * F - 4 * E * G));
  return (N[10] + D - Math.sqrt((N[10] + D) ** 2 - 4 * (N[9] + N[10] * D))) / 2 - 273.15;
}
const TT = [0, 50, 100, 150, 200, 225, 250, 275, 300, 325, 350, 374];
const HF = [0, 209.3, 419.1, 632.2, 852.3, 966.9, 1085.7, 1210.9, 1345, 1494, 1671, 2084];
const HG = [2501, 2591, 2676, 2746, 2792, 2803, 2801, 2785, 2749.6, 2685.5, 2564, 2084];
const RF = [1000, 988, 958.4, 917, 864.7, 834, 799, 759.5, 712.4, 654.6, 574.7, 322];
const RG = [0.005, 0.083, 0.598, 2.55, 7.86, 12.75, 19.97, 30.5, 46.2, 70.5, 113.6, 322];
function tab(Y, T) { T = clamp(T, 0, 373.9); let i = 1; while (TT[i] < T) i++; return lerp(Y[i - 1], Y[i], (T - TT[i - 1]) / (TT[i] - TT[i - 1])); }
const hf = T => tab(HF, T), hg = T => tab(HG, T), hfg = T => hg(T) - hf(T);
const rhoL = (T, P) => tab(RF, T) + Math.max(0, P - psat(T)) * 1.3;
const rhoG = T => tab(RG, T);

/* ---------- design constants (source noted in data.js > BASIS) ---------- */
const K = {
  Qcore: 3400, Qrcp: 15, Wcore: 15170, cp: 5.55,
  Tav0: 300.9, TavZ: 291.67, P0: 15.513, VL: 243.5, Vpz: 59.5, lvlFull: 48, lvlZero: 33,
  Ts0: 273.0, UAsg: 61.2, Msg0: 80, Wst0: 1887.2, Kline: 2400, Cv: 382,
  gross0: 1200, house: 83, MVA: 1375, kV: 26, Xd: 1.75, f: 60, rpm: 1800,
  Mfuel: 28.8, UAf: 5.67, steps: 264,
  wM: 2200, wAO: 700, wSD: 5500,
  Pdump: 7.58, dumpCap: 755,
  Vcmt: 70.8, Vacc: 56.6, VaccW: 48.1, Pacc: 4.93, Mirw: 2070, UAprhr: 0.2375, Vct: 58333, Mpcs: 2860
};
const LIFE = {
  BOC: { b: 1500, beta: 0.0065, aM: -10, name: 'beginning of cycle' },
  MOC: { b: 900, beta: 0.0055, aM: -32, name: 'middle of cycle' },
  EOC: { b: 200, beta: 0.0044, aM: -58, name: 'end of cycle' }
};
const aB = -9; // pcm/ppm
const LAM = [0.0125, 0.0308, 0.114, 0.307, 1.19, 3.19], BF = [0.033, 0.219, 0.196, 0.395, 0.115, 0.042], LGEN = 2e-5;
const DF = [0.018, 0.014, 0.012, 0.0085, 0.0065, 0.006], DL = [0.15, 0.015, 0.0018, 2.5e-4, 2e-5, 1e-6], DSUM = 0.065;
const Sx = x => x - Math.sin(2 * Math.PI * x) / (2 * Math.PI);
const lI = 2.87e-5, lX = 2.09e-5, sX = 5.5e-5; // xenon burnout at full power
const XEQ = 1 / (lX + sX), xePcm = -2700;

const DIV = ['A', 'B', 'C', 'D'];
/* protection functions: value getter, trip direction, setpoint, processing delay */
const PF = {
  NIH: { tag: 'NI-001', name: 'Power range high flux', unit: '%', dir: 1, sp: 118, dly: 0.9, act: 'RT', dp: 1 },
  NIL: { tag: 'NI-002', name: 'Power range high flux, low setting', unit: '%', dir: 1, sp: 35, dly: 0.9, act: 'RT', dp: 1 },
  OTDT: { tag: 'TT-131', name: 'Overtemperature delta-T margin', unit: '%', dir: -1, sp: 0, dly: 2, act: 'RT', dp: 1 },
  PPH: { tag: 'PT-191', name: 'High pressurizer pressure', unit: 'MPa', dir: 1, sp: 16.961, dly: 2, act: 'RT', dp: 2 },
  PPL: { tag: 'PT-192', name: 'Low pressurizer pressure', unit: 'MPa', dir: -1, sp: 12.411, dly: 2, act: 'RT', dp: 2 },
  PPS: { tag: 'PT-193', name: 'Low-3 pressurizer pressure', unit: 'MPa', dir: -1, sp: 11.721, dly: 2, act: 'S', dp: 2 },
  FLO: { tag: 'FT-101', name: 'Low reactor coolant flow', unit: '%', dir: -1, sp: 87, dly: 1.45, act: 'RT', dp: 1 },
  RCS: { tag: 'ST-111', name: 'Reactor coolant pump underspeed', unit: '%', dir: -1, sp: 90, dly: 0.77, act: 'RT', dp: 1 },
  LVH: { tag: 'LT-195', name: 'High-3 pressurizer level', unit: '%', dir: 1, sp: 76, dly: 2, act: 'RT', dp: 1 },
  LVL: { tag: 'LT-196', name: 'Low-2 pressurizer level', unit: '%', dir: -1, sp: 1, dly: 2, act: 'CMT', dp: 1 },
  SGL: { tag: 'LT-501', name: 'Low steam generator inventory', unit: 't', dir: -1, sp: 43.1, dly: 2, act: 'RT', dp: 1 },
  SGW: { tag: 'LT-502', name: 'Low steam generator wide range', unit: 't', dir: -1, sp: 24.9, dly: 2, act: 'PRHR', dp: 1 },
  SGH: { tag: 'LT-503', name: 'High-2 steam generator level', unit: '%', dir: 1, sp: 95, dly: 2, act: 'RTT', dp: 1 },
  SLP: { tag: 'PT-515', name: 'Low steam line pressure', unit: 'MPa', dir: -1, sp: 3.689, dly: 2, act: 'S', dp: 2 },
  TCL: { tag: 'TT-121', name: 'Low cold leg temperature', unit: '°C', dir: -1, sp: 260, dly: 2, act: 'S', dp: 1 },
  CTP: { tag: 'PT-005', name: 'High-2 containment pressure', unit: 'kPag', dir: 1, sp: 55.2, dly: 2, act: 'S', dp: 1 }
};
const ICS = {
  full: { name: '100% power, equilibrium xenon', p: 1 },
  p75: { name: '75% load', p: 0.75 },
  p50: { name: '50% load', p: 0.5 },
  roll: { name: '20% power, ready to roll turbine', p: 0.2, off: 1 },
  hzp: { name: 'Hot standby, rods in, ready for start-up', p: 0, off: 1 }
};
const FAULTS = {
  loadrej: { name: 'Open grid tie', grp: 'Electrical', once: 1 },
  loop: { name: 'Loss of offsite and onsite AC', grp: 'Electrical' },
  ttrip: { name: 'Turbine trip', grp: 'Turbine', once: 1 },
  gov: { name: 'Governor valve stuck', grp: 'Turbine' },
  lube: { name: 'Lube oil filter clogging', grp: 'Turbine', field: 'lube' },
  vac: { name: 'Condenser air in-leakage', grp: 'Turbine', field: 'vac' },
  stator: { name: 'Stator water strainer blocked', grp: 'Turbine', field: 'stator' },
  fwp: { name: 'Feedwater pump B lockout', grp: 'Turbine', field: 'fwp' },
  lofw: { name: 'Loss of all main feedwater', grp: 'Heat sink' },
  mslb: { name: 'Steam line break, SG 1', grp: 'Heat sink' },
  sgtr: { name: 'Steam generator tube rupture, SG 1', grp: 'Coolant' },
  rcp: { name: 'Trip one coolant pump', grp: 'Coolant', once: 1 },
  sbloca: { name: '2-inch cold leg break', grp: 'Coolant' },
  mbloca: { name: '10-inch cold leg break', grp: 'Coolant' },
  lbloca: { name: 'Double-ended cold leg break', grp: 'Coolant' },
  prhr: { name: 'Inadvertent PRHR actuation', grp: 'Coolant', once: 1 },
  ads: { name: 'Inadvertent ADS stage 1', grp: 'Coolant', once: 1 },
  rodw: { name: 'Uncontrolled rod withdrawal', grp: 'Reactor' },
  atws: { name: 'Reactor trip breakers fail', grp: 'Reactor' },
  ptfail: { name: 'PT-192 channel B fails low', grp: 'Instrument' }
};

class Plant {
  constructor(ic) { this.reset(ic || 'full'); }

  reset(icKey, life) {
    if (!ICS[icKey]) icKey = 'full';
    const ic = ICS[icKey], p = ic.p; this.icKey = icKey;
    this.life = LIFE[life] ? life : (LIFE[this.life] ? this.life : 'MOC');
    const L = LIFE[this.life], load = ic.off ? 0 : p;
    const Tav = K.TavZ + (K.Tav0 - K.TavZ) * p, dT = (p * K.Qcore) / (K.Wcore * K.cp) * 1;
    const Ts = p ? Tav - (p * K.Qcore + K.Qrcp) / (2 * K.UAsg) : Tav - 0.2;
    const s = this.s = {
      t: 0, n: Math.max(p, 1e-9), C: [], D: DF.map((f, i) => i < 4 ? f * p : f * (p || 0.45)), I: 0, X: 0,
      Tf: Tav + p * K.Qcore / K.UAf, Tco: Tav + dT / 2, Th: [Tav + dT / 2, Tav + dT / 2], Tsg: [Tav - dT / 2, Tav - dT / 2], Tc: [Tav - dT / 2, Tav - dT / 2],
      P: K.P0, Mr: 0, B: L.b, w: [1, 1, 1, 1], pumpOn: [1, 1, 1, 1], rcs: 100, voidF: 0, wPrev: 1,
      rodM: p === 1 ? 0.92 : 0.8, rodAO: 0.85, rodSD: 1, tripRod: 1, rpr: 0, rodDem: 0, aoX: 0,
      Ts: [Ts, Ts], Ms: [80 + 35 * (1 - p), 80 + 35 * (1 - p)], pf: p, Wfw: [p * 943.6, p * 943.6], Tfw: 100 + 126.7 * Math.pow(p, 0.6), fwI: [0, 0], Ph: 0,
      gv: 0, gvI: 0, spd: ic.off ? 3 : K.rpm, Pm: load * K.gross0, load: load * K.gross0, loadR: load * K.gross0, dump: 0, dumpI: 0,
      gbk: !ic.off, tie: true, ang: 0, Q: load ? 150 : 0, Vt: 1, acAvail: true,
      cmtL: [100, 100], cmtT: [49, 49], accW: [K.VaccW, K.VaccW], irwM: K.Mirw, irwT: 49, cSt: 0, cSl: 42, cT: 42, cP: 0.1013, pcsM: K.Mpcs,
      heat: 0, spray: 0, pzV: 0, core: 1, pct: 0, pctMax: 0, integ: { leak: 0 },
      lubeDP: 60, brg: 78, vib: 2.2, vac: 9.8, vs: 9.8, stT: 58, h2: 517, oilP: 172, dem: 0, prod: 0
    };
    if (!p) { s.n = 1e-9; s.rodM = 0; s.rodSD = 0; }
    s.Mr = this.massFor(Tav, p, s);
    s.I = p; s.X = p ? this.xeEq(p) : 0;
    s.pzV = this.pzLiquid();
    // controls
    this.c = {
      rodMode: p >= 0.15 && !ic.off ? 'auto' : 'manual', rodMove: 0, rodSpd: p ? 48 : 16, aoTarget: 0.85, sdDem: p ? 1 : 0, sdMoving: 0,
      loadSet: load * K.gross0, ramp: 5, turbMode: ic.off ? 'off' : 'load', spdSet: 1800, autoSync: false, gov: 'auto', gvMan: 90,
      pzMode: 'auto', heatMan: 0, sprayMan: 0, pSet: K.P0, dumpMode: ic.off ? 'pressure' : 'tavg', dumpSet: K.Pdump, dumpBlock: false,
      fwMode: 'auto', fwMan: [100, 100], lvlSet: 50, boron: 'off', cvs: 'auto', exc: 'avr', vref: 1.0, qSet: 150, pfSet: 0.99, field: true,
      sea: SEA.def, vacPump: 2, lubeFilter: 'A', stStrainer: 'A', msiv: [true, true], sgPorv: [false, false], nilBlock: p > 0.12, sBlock: false, spdTrim: 0, houseSet: K.house
    };
    // protection
    this.pms = { trip: false, tripT: 0, first: '', S: false, sT: 0, tt: false, ttFirst: '', cmt: false, prhr: false, ads: [0, 0, 0, 0], adsT: -1, irw: false, pcs: false, fwi: false, msi: false, rtb: true, tim: {}, act: {}, det: {} };
    this.chan = {}; for (const k in PF) this.chan[k] = [0, 0, 0, 0].map(() => ({ fail: null, byp: false }));
    this.faults = {}; this.fwpOn = [true, true, true]; this.fwpLock = false;
    this.alarms = []; this.alSeq = 0; this.log = []; this.hist = []; this.histT = -99; this.actions = [];
    this.out = {}; this.leakW = 0;
    // boron for criticality
    if (p) { s.B = this.critBoron(); } else { s.rodM = 0.4; s.rodSD = 1; s.X = 0; s.B = this.critBoron(); s.rodM = 0; s.rodSD = 0; }
    const be = L.beta; s.C = BF.map((f, i) => f * be / LGEN * s.n / LAM[i]);
    this.header(1); s.gvI = s.gv = ic.off ? 0 : clamp(this.steamFor(load) / (K.Cv * Math.max(s.Ph, 0.1)), 0, 1);
    this.tq = 0; this.quiet = true; const n = p ? 6000 : 600, lm = this.c.rodMode;
    // hold reactor power while the secondary side finds balance
    for (let i = 0; i < n; i++) this.step(0.1, true);
    if (p) { s.X = this.xeEq(s.n); s.I = s.n; s.B = this.critBoron(); }
    this.quiet = false; s.t = 0; this.alarms = []; this.log = []; this.hist = []; this.histT = -99; s.prod = 0; s.integ.leak = 0; this.pms.tim = {}; s.pctMax = s.pct;
    this.c.rodMode = lm; this.step(0.1); s.t = 0; this.evt('Loaded: ' + ic.name + ', ' + L.name);
  }
  xeEq(p) { return p * (lX + sX) / (lX + sX * p) ; }
  massFor(Tav, p, s) { return K.VL * rhoL(Tav, K.P0) / 1000 + this.lvlProg(p) / 100 * K.Vpz * rhoL(344, 15.4) / 1000; }
  lvlProg(p) { return lerp(K.lvlZero, K.lvlFull, clamp(p, 0, 1)); }
  get Tavg() { const s = this.s; return (s.Th[0] + s.Th[1] + s.Tc[0] + s.Tc[1]) / 4; }
  pzLiquid() { const s = this.s; return (s.Mr - K.VL * rhoL(s.t !== undefined ? this.Tavg : K.Tav0, s.P) / 1000) / (rhoL(tsat(s.P), s.P) / 1000); }
  steamFor(frac) { return K.Wst0 * (frac <= 0 ? 0 : 0.03 + 0.97 * frac); }

  /* reactivity components, pcm */
  rho() {
    const s = this.s, L = LIFE[this.life], c = this.rc || (this.rc = {});
    const Tref = K.Tav0 + K.Qcore / K.UAf;
    c.doppler = -100 * (Math.sqrt(s.Tf + 273) - Math.sqrt(Tref + 273)) * 1.35;
    c.moderator = L.aM * (this.Tavg - K.Tav0) - s.voidF * 9000;
    c.boron = aB * (s.B - L.b);
    c.xenon = xePcm * (s.X - 1);
    c.rods = K.wM * (Sx(s.rodM) - 1) + K.wAO * (s.rodAO - 1) + K.wSD * (s.rodSD - 1) - s.rpr;
    c.excess = K.wM * (1 - Sx(0.92)) + K.wAO * 0.15; // built-in margin so the reference state is critical
    c.total = c.doppler + c.moderator + c.boron + c.xenon + c.rods + c.excess;
    return c.total;
  }
  critBoron() { const s = this.s, r = this.rho(); return Math.max(0, s.B - r / aB); }

  evt(msg, k) { if (this.quiet) return; this.log.push({ t: this.s.t, m: msg, k: k || 'info' }); if (this.log.length > 600) this.log.shift(); }
  get seaT() { const t = this.c.sea; return typeof t === 'number' && isFinite(t) ? clamp(t, SEA.min, SEA.max) : SEA.def; }
  setSea(t) { t = t === null || t === "" ? NaN : +t; if (!isFinite(t)) return this.seaT; return this.c.sea = clamp(t, SEA.min, SEA.max); }
  fullLoad() { return K.gross0 * vacGain(isFinite(this.s.vs) ? this.s.vs : 9.8); }
  get heat() { return this.out.pth * K.Qcore + K.Qrcp * this.s.w.reduce((a, x) => a + x, 0) / 4; }
  act(msg, id) { this.actions.push({ t: this.s.t, id: id || msg }); if (this.actions.length > 2000) this.actions.shift(); this.evt(msg, 'op'); }

  /* ---------- operator commands ---------- */
  reactorTrip(why) { if (this.pms.trip) return; this.pms.trip = true; this.pms.tripT = this.s.t; this.pms.first = why; this.evt('Reactor trip: ' + why, 'trip'); if (!this.faults.atws) { this.pms.rtb = false; this.turbineTrip('Reactor trip'); } }
  turbineTrip(why) { if (this.pms.tt) return; this.pms.tt = true; this.pms.ttFirst = why; this.c.turbMode = 'off'; this.evt('Turbine trip: ' + why, 'trip'); if (this.s.Pm > 0.5 * K.gross0 && this.pms.rtb && !this.pms.trip) this.rapidReduce(); }
  rapidReduce() { if (this.rprOn || this.quiet) return; this.rprOn = true; this.evt('Rapid power reduction: selected gray rods released', 'auto'); }
  safeguards(why) { const p = this.pms; if (p.S) return; p.S = true; p.sT = this.s.t; this.evt('Safeguards actuation (S): ' + why, 'trip'); this.reactorTrip('Safeguards actuation: ' + why); p.cmt = true; p.fwi = true; p.prhr = true; if (why !== 'Manual' && why.indexOf('pressurizer') < 0) p.msi = true; if (why.indexOf('containment') >= 0) p.pcs = true; }
  resetTrip() {
    const p = this.pms, bad = this.activeTrips();
    if (!p.trip && !p.S && !p.tt) return 'Nothing to reset.';
    if (bad.length) return 'Trip condition still present: ' + bad[0];
    if (p.ads.some(Boolean)) return 'ADS valves are open. Reload an initial condition.';
    const wasRx = p.trip || p.S;
    if (p.trip) { this.s.rpr = 0; this.rprOn = false; this.c.rprRec = false; this.s.rodM = 0; this.s.rodSD = 0; this.s.tripRod = 1; this.c.sdDem = 0; this.c.rodMode = 'manual'; this.c.rodMove = 0; }
    Object.assign(p, { trip: false, S: false, tt: false, cmt: false, prhr: false, fwi: false, msi: false, rtb: true, tim: {}, act: {} });
    if (wasRx) { this.c.nilBlock = false; this.c.dumpMode = 'pressure'; this.c.msiv = [true, true]; } // a turbine-only reset leaves a running reactor alone
    this.act('Protection reset', 'resetTrip'); return '';
  }
  activeTrips() { return Object.keys(PF).filter(k => (PF[k].act !== 'PRHR') && this.pms.act[k]).map(k => PF[k].name); }
  latchTurbine() {
    const p = this.pms;
    if (!p.tt && this.c.turbMode !== 'off') return 'Turbine is already latched.';
    if (p.trip) return 'Reactor trip is not reset.';
    if (this.out.vacBad) return 'Condenser vacuum is not established.';
    if (p.S || this.s.oilP < 70) return 'Trip condition still present.';
    if (this.s.Ph < 4) return 'Steam header pressure is below 4 MPa.';
    p.tt = false; this.c.turbMode = 'speed'; this.c.loadSet = 0; this.s.load = 0; this.s.gvI = 0; this.act('Turbine latched, speed control to 1800 rpm', 'latch'); return '';
  }
  syncCheck() {
    const s = this.s, o = this.out; const e = [];
    if (s.gbk && s.tie) return ['Already in parallel'];
    if (Math.abs(o.slip) > 0.1) e.push('slip'); if (Math.abs(o.angle) > 10) e.push('angle'); if (Math.abs(o.dV) > 5) e.push('voltage');
    if (!this.c.field) e.push('field off'); if (this.faults.loop) e.push('dead grid'); return e;
  }
  closeGen() {
    const s = this.s; if (s.gbk) return 'Generator breaker is already closed.';
    if (this.pms.tt) return 'Turbine is tripped.';
    if (s.spd < 1700) return 'Turbine is below synchronous speed.';
    if (s.tie) { const e = this.syncCheck(); if (e.length) return 'Sync check blocks closing: ' + e.join(', ') + '.'; }
    s.gbk = true; if (s.tie) { this.c.turbMode = 'load'; s.load = 0.05 * K.gross0; this.c.loadSet = Math.max(this.c.loadSet, 0.05 * K.gross0); s.gvI = s.gv; }
    this.c.autoSync = false; this.act('Generator breaker closed', 'closeGen'); return '';
  }
  openGen() { const s = this.s; if (!s.gbk) return 'Generator breaker is already open.'; const big = s.Pm > 0.5 * K.gross0; s.gbk = false; if (this.c.turbMode === 'load') this.c.turbMode = 'speed'; s.gvI = 0.02; if (big && !this.pms.trip) this.rapidReduce(); this.act('Generator breaker opened', 'openGen'); return ''; }
  openTie() { const s = this.s; if (!s.tie) return 'Grid tie is already open.'; const big = s.Pm > 0.5 * K.gross0; s.tie = false; if (s.gbk) { if (this.c.turbMode === 'load') this.c.turbMode = 'speed'; s.gvI = 0.08; if (big && !this.pms.trip) this.rapidReduce(); } this.act('Grid tie opened', 'openTie'); return ''; }
  closeTie() {
    const s = this.s; if (s.tie) return 'Grid tie is already closed.'; if (this.faults.loop) return 'Offsite grid is not available.';
    if (s.gbk && !this.pms.tt) { const e = this.syncCheck(); if (e.length) return 'Sync check blocks closing: ' + e.join(', ') + '.'; this.c.turbMode = 'load'; s.load = this.c.loadSet = Math.max(s.Pm, 60); s.gvI = s.gv; }
    s.tie = true; this.c.autoSync = false; this.act('Grid tie closed', 'closeTie'); return '';
  }
  setFault(k, on) {
    const F = FAULTS[k]; if (!F) return; const s = this.s;
    if (F.once) { if (on === false) return; this.evt('Instructor: ' + F.name, 'fault');
      if (k === 'loadrej') this.openTie(); if (k === 'ttrip') this.turbineTrip('Instructor');
      if (k === 'rcp') { const i = s.pumpOn.indexOf(1); if (i >= 0) s.pumpOn[i] = 0; }
      if (k === 'prhr') this.pms.prhr = true; if (k === 'ads') { this.pms.ads[0] = 1; this.pms.adsT = s.t; } return; }
    if (on) { if (this.faults[k]) return; this.faults[k] = { t: s.t }; this.evt('Instructor: ' + F.name, 'fault');
      if (k === 'loop') { s.gbk = false; s.tie = false; this.turbineTrip('Loss of AC'); this.reactorTrip('Loss of AC power'); }
      if (k === 'fwp') { this.fwpOn[1] = false; this.fwpLock = true; }
      if (k === 'ptfail') this.chan.PPL[1].fail = 10; }
    else { if (!this.faults[k]) return; delete this.faults[k]; this.evt('Fault cleared: ' + F.name, 'info'); if (k === 'loop') s.tie = true; if (k === 'fwp') { this.fwpLock = false; this.fwpOn[1] = true; } if (k === 'ptfail') this.chan.PPL[1].fail = null; if (k === 'atws' && this.pms.trip) { this.pms.rtb = false; this.turbineTrip('Reactor trip'); } }
  }
  clearFaults() { Object.keys(this.faults).forEach(k => this.setFault(k, false)); }
  field(id) { // local operations by the field operator. Returns a report line.
    const s = this.s, c = this.c;
    switch (id) {
      case 'lube': c.lubeFilter = c.lubeFilter === 'A' ? 'B' : 'A'; if (this.faults.lube) this.setFault('lube', false); this.act('Field: lube oil filter ' + c.lubeFilter + ' in service', 'f:lube'); return 'Filter ' + c.lubeFilter + ' in service. Differential pressure ' + s.lubeDP.toFixed(0) + ' kPa and falling to normal.';
      case 'vac': c.vacPump = c.vacPump === 2 ? 3 : 2; if (c.vacPump === 3 && this.faults.vac) this.faults.vac.fixed = true; this.act('Field: ' + c.vacPump + ' vacuum pumps running', 'f:vac'); return c.vacPump + ' vacuum pumps running. Condenser at ' + s.vac.toFixed(1) + ' kPa abs.';
      case 'stator': c.stStrainer = c.stStrainer === 'A' ? 'B' : 'A'; if (this.faults.stator) this.setFault('stator', false); this.act('Field: stator water strainer ' + c.stStrainer + ' in service', 'f:stator'); return 'Strainer ' + c.stStrainer + ' in service. Stator water ' + s.stT.toFixed(0) + ' °C.';
      case 'fwp': if (this.fwpLock) { this.setFault('fwp', false); this.act('Field: feedwater pump B lockout reset', 'f:fwp'); return 'Lockout relay reset. Pump B is running.'; } return 'All three pumps normal, no lockout targets.';
      case 'trip': this.act('Field: local turbine trip lever pulled', 'f:trip'); this.turbineTrip('Local trip lever'); return 'Trip lever pulled. Stop valves are closed.';
      case 'brg': this.act('Field: bearing round', 'f:brg'); return 'Hottest bearing ' + s.brg.toFixed(0) + ' °C, vibration ' + s.vib.toFixed(1) + ' mm/s.';
      case 'gsu': this.act('Field: transformer round', 'f:gsu'); return 'Main transformer carries ' + this.out.mva.toFixed(0) + ' MVA. Oil level and fans normal.';
      case 'swg': this.act('Field: switchgear check', 'f:swg'); return 'Generator breaker is ' + (s.gbk ? 'closed' : 'open') + ', grid tie is ' + (s.tie ? 'closed' : 'open') + '.';
      case 'msr': this.act('Field: moisture separator check', 'f:msr'); return 'Reheat steam ' + this.out.Trh.toFixed(0) + ' °C, drain levels normal.';
    } return '';
  }

  /* ---------- steam header ---------- */
  header(v) {
    const s = this.s, P = [psat(s.Ts[0]), psat(s.Ts[1])], c = this.c, p = this.pms;
    const open = i => c.msiv[i] && !p.msi ? 1 : 0;
    const cvT = K.Cv * s.gv, cvD = s.dump * K.dumpCap / 7.0; let w = [open(0), open(1)], Ph = 0;
    const solve = () => { const G = K.Kline * (w[0] + w[1]); return G ? (K.Kline * (w[0] * P[0] + w[1] * P[1])) / (G + cvT + cvD) : 0; };
    Ph = solve(); // lines have non-return behaviour: drop the weaker generator if the header exceeds its pressure
    if (w[0] && w[1] && Math.min(P[0], P[1]) < Ph) { w[P[0] < P[1] ? 0 : 1] = 0; Ph = solve(); }
    s.Ph = Ph; s.Psg = P; return { Ph, W: [0, 1].map(i => w[i] * K.Kline * Math.max(0, P[i] - Ph)), Wt: cvT * Ph, Wd: cvD * Ph };
  }

  /* ---------- one time step ---------- */
  step(dt, init) {
    const s = this.s, c = this.c, p = this.pms, F = this.faults, L = LIFE[this.life], o = this.out;
    s.t += dt;
    /* electrical supply */
    const genUp = s.gbk && s.spd > 1620 && !p.tt;
    const ac = F.loop ? false : (s.tie || genUp); s.acAvail = ac;
    /* coolant pumps */
    const sPump = p.S && s.t - p.sT > 15; let wsum = 0;
    for (let i = 0; i < 4; i++) { const run = s.pumpOn[i] && ac && !sPump && !(p.cmt && !p.S && s.t - (p.cmtT || 0) > 15); s.w[i] += run ? (1 - s.w[i]) * dt / 8 : -s.w[i] * s.w[i] * dt / 9 - (s.w[i] < 0.08 ? s.w[i] * dt / 20 : 0); s.w[i] = clamp(s.w[i], 0, 1); wsum += s.w[i]; }
    const dTl = Math.max(0, s.Tco - (s.Tc[0] + s.Tc[1]) / 2), nc = 0.045 * Math.sqrt(dTl / 20) * (1 - clamp(s.voidF * 2.5, 0, 0.9));
    const loop = [0, 1].map(i => Math.max((s.w[2 * i] + s.w[2 * i + 1]) / 2 * 1, nc)); // loop flow fraction
    // reverse flow through an idle pump trims the net core flow
    const idle = s.w.filter(x => x < 0.2).length, wc = Math.max((loop[0] + loop[1]) / 2 * (wsum > 0.9 && idle ? 1 - 0.03 * idle : 1), nc);
    const mix = s.voidF > 0.02 ? 0.12 : 0, Wc = K.Wcore * Math.max(wc, mix); s.rcs = 100 * wc;

    /* rods */
    this.rods(dt, init);
    /* neutronics: prompt-jump, six delayed groups, implicit */
    const be = L.beta, r = Math.min(this.rho() * 1e-5, 0.8 * be); let a = 0, b = 0;
    for (let i = 0; i < 6; i++) { const g = 1 / (1 + LAM[i] * dt); a += LAM[i] * s.C[i] * g; b += LAM[i] * dt * BF[i] * be * g; }
    if (init) { const q = ICS[this.icKey]; if (q.p && !q.off) s.n = clamp(s.n + (lerp(K.TavZ, K.Tav0, q.p) - this.Tavg) * 0.004 * dt - (this.Tavg - (this.tq || this.Tavg)) * 0.06, 0.02, 1.05); this.tq = this.Tavg; for (let i = 0; i < 6; i++) s.C[i] = BF[i] * be / LGEN * s.n / LAM[i]; }
    else {
      const n0 = s.n; s.n = clamp(LGEN * (a + 2e-6) / Math.max(be - r - b, 1e-5), 1e-11, 8);
      for (let i = 0; i < 6; i++) s.C[i] = (s.C[i] + dt * BF[i] * be / LGEN * s.n) / (1 + LAM[i] * dt);
      o.sur = lerp(o.sur || 0, clamp(Math.log10(s.n / n0) / dt * 60, -9, 9), Math.min(1, dt / 1.5));
    }
    let dec = 0; for (let i = 0; i < 6; i++) { if (init && s.n > 1e-4) s.D[i] = DF[i] * s.n; else s.D[i] += (DF[i] * s.n - s.D[i]) * (1 - Math.exp(-DL[i] * dt)); dec += s.D[i]; }
    const Pf = s.n * (1 - DSUM) + dec; o.decay = dec; o.pth = Pf;
    if (!init) { const ip = clamp(s.n, 0, 1.3); s.I += lI * (ip - s.I) * dt; s.X += (lX + sX) * 0.95 * s.I * dt + (lX + sX) * 0.05 * ip * dt - (lX + sX * ip) * s.X * dt; }
    /* fuel and core coolant */
    const cp = K.cp * (s.Tco < 250 ? 0.85 : 1), cov = clamp(s.core, 0.02, 1);
    const Qf = K.UAf * (s.Tf - (s.Tco + (s.Tc[0] + s.Tc[1]) / 2) / 2) * clamp(cov * 1.05, 0.02, 1) * clamp(0.35 + wc * 0.65, 0.35, 1);
    s.Tf += (Pf * K.Qcore - Qf) / K.Mfuel * dt;
    const inv = clamp(s.Mr / 192, 0.12, 1.2), lw = loop[0] + loop[1], TcM = lw > 1e-4 ? (s.Tc[0] * loop[0] + s.Tc[1] * loop[1]) / lw : (s.Tc[0] + s.Tc[1]) / 2;
    const Mv = 28000 * inv, ml = 17000 * inv, msg = 24000 * inv, mc = 26000 * inv;
    const relax = (x, y, k) => x + (y - x) * (1 - Math.exp(-k * dt));
    s.Tco += (Qf * 1000 / cp + Wc * (TcM - s.Tco)) / Mv * dt / (1 + 0 * dt);
    /* steam generators, primary side */
    const hd = this.header(), rcpQ = K.Qrcp * wsum / 4; o.Qsg = [0, 0]; const Wl = [0, 1].map(i => K.Wcore / 2 * Math.max(loop[i], mix));
    /* PRHR */
    const prOn = p.prhr ? 1 : 0; s.prV = relax(s.prV || 0, prOn, 0.15);
    let Qpr = s.prV * K.UAprhr * Math.max(0, s.Th[0] - s.irwT) * (1 + 1.5 * clamp(s.w[0] + s.w[1], 0, 2) / 2); o.Qprhr = Qpr;
    for (let i = 0; i < 2; i++) {
      s.Th[i] = relax(s.Th[i], s.Tco, Wl[i] / ml);
      const Tm = (s.Th[i] + s.Tsg[i]) / 2, wet = clamp(s.Ms[i] / 30, 0, 1), rev = Tm < s.Ts[i] ? 0.15 : 1, vd = 1 - 0.6 * clamp(s.voidF * 2, 0, 1);
      const Q = K.UAsg * wet * rev * vd * clamp(0.25 + 0.75 * Math.pow(loop[i], 0.6), 0.25, 1) * (Tm - s.Ts[i]); o.Qsg[i] = Q;
      s.Tsg[i] += (Wl[i] * (s.Th[i] - s.Tsg[i]) - (Q + (i === 0 ? Qpr : 0)) * 1000 / cp) / msg * dt;
      s.Tc[i] = relax(s.Tc[i], s.Tsg[i] + rcpQ / 2 * 1000 / cp / Math.max(Wl[i], 300), Wl[i] / mc);
    }
    /* secondary side */
    let brk = F.mslb && s.t - F.mslb.t > 0 ? 1 : 0; const psvW = []; o.Wbrk = 0;
    const psteam = hd.W[0] + hd.W[1]; s.pf += (clamp(psteam / K.Wst0, 0, 1.2) - s.pf) * dt / 25;
    s.Tfw += ((ac && s.gv > 0.02 ? 100 + 126.7 * Math.pow(clamp(hd.Wt / K.Wst0, 0, 1.1), 0.6) : 90) - s.Tfw) * dt / 60;
    const cap = this.fwpOn.reduce((m, x) => m + (x ? 0.42 : 0), 0) * 943.6 * (p.trip ? 0.12 : 1), okFw = ac && !F.lofw && !p.fwi;
    for (let i = 0; i < 2; i++) {
      const P = s.Psg[i], Mref = 80 + 35 * (1 - clamp(s.pf, 0, 1)), swell = clamp((hd.W[i] / 943.6 - s.pf) * 8, -8, 8);
      const nr = clamp(50 + (s.Ms[i] - Mref) * 0.95 + swell, 0, 100); (o.nr || (o.nr = [50, 50]))[i] = nr;
      const e = c.lvlSet - nr; s.fwI[i] = clamp(s.fwI[i] + e * 0.05 * dt, -120, 120);
      let dem = c.fwMode === 'auto' ? hd.W[i] + 9 * e + s.fwI[i] : c.fwMan[i] / 100 * 943.6; dem = clamp(dem, 0, cap);
      if (!okFw) dem = 0;
      s.Wfw[i] += (dem - s.Wfw[i]) * dt / (okFw ? 3 : 2);
      const rel = (P > 8.27 ? clamp((P - 8.27) / 0.25, 0, 1) * 1050 : 0) + (P > 7.93 ? clamp((P - 7.93) / 0.2, 0, 1) * 60 : 0) + (c.sgPorv[i] ? 60 * P / 7.6 : 0); psvW[i] = rel;
      const wb = i === 0 && brk ? 0.13 * 1450 * P : 0; if (i === 0) o.Wbrk = wb;
      const Wout = hd.W[i] + rel + wb, avail = clamp(s.Ms[i] / 3, 0, 1), W = Wout * avail; let tr = i === 0 ? this.sgtrW || 0 : 0;
      const cpS = 5.1 * s.Ms[i] + 60;
      s.Ts[i] += (o.Qsg[i] - W * hfg(s.Ts[i]) / 1000 - s.Wfw[i] * (hf(s.Ts[i]) - hf(s.Tfw)) / 1000 + tr * (hf(s.Th[0]) - hf(s.Ts[i])) / 1000) / cpS * dt;
      s.Ts[i] = clamp(s.Ts[i], 20, 330); s.Ms[i] = clamp(s.Ms[i] + (s.Wfw[i] - W + tr) / 1000 * dt, 0, 220);
      if (i === 0) o.wbCt = wb * avail;
    }
    o.Wst = hd.W; o.Wt = hd.Wt; o.Wd = hd.Wd; o.rel = psvW;
    this.turbine(dt, hd, ac, init);
    this.primaryInventory(dt, ac, wsum, init);
    this.containment(dt);
    this.balance(dt, ac);
    if (!init) { this.protect(dt); this.checkAlarms(); if (s.t - this.histT >= 2) { this.histT = s.t; this.record(); } }
    s.prod += o.net > 0 ? o.net * dt / 3600 : 0;
  }

  rods(dt, init) {
    const s = this.s, c = this.c, p = this.pms, o = this.out;
    if (!p.rtb) { const v = dt / 2.4; s.rodM = Math.max(0, s.rodM - v); s.rodAO = Math.max(0, s.rodAO - v); s.rodSD = Math.max(0, s.rodSD - v); s.rodDem = 0; o.tref = K.TavZ; return; }
    const pl = clamp(s.Pm / this.fullLoad(), 0, 1); s.plf = init ? pl : (s.plf || 0) + (pl - (s.plf || 0)) * dt / 15;
    o.tref = lerp(K.TavZ, K.Tav0, s.plf); let v = 0;
    if (init) { return; }
    if (this.faults.rodw) v = 72; else if (c.rodMode === 'auto' && s.n < 0.15) v = 0; else if (c.rodMode === 'auto') {
      const e = o.tref - this.Tavg, ae = Math.abs(e);
      s.rodAct = ae > 0.8 ? 1 : ae < 0.5 ? 0 : s.rodAct;
      if (s.rodAct) v = Math.sign(e) * clamp(8 + (ae - 0.8) * 24, 8, 72);
      if (s.n > 1.03 && v > 0) v = 0;
    } else v = c.rodMove * c.rodSpd;
    s.rodDem = v; s.rodM = clamp(s.rodM + v / 60 / K.steps * dt, 0, 1);
    s.rodAO += clamp(c.aoTarget - s.rodAO, -72 / 60 / K.steps * dt, 72 / 60 / K.steps * dt);
    const d = c.sdDem - s.rodSD; s.rodSD += clamp(d, -72 / 60 / K.steps * dt, 72 / 60 / K.steps * dt);
    if (this.rprOn) { s.rpr = Math.min(700, s.rpr + 350 * dt); if (s.rpr >= 700) this.rprOn = false; }
    else if (s.rpr > 0 && c.rprRec) s.rpr = Math.max(0, s.rpr - 1.2 * dt);
    s.aoX += ((s.rodAO - 0.85) * -14 - s.aoX) * dt / 20000;
    o.ao = 40 * (s.rodAO - 0.85) - 9 * (clamp(s.n, 0, 1.2) - 1) * 0.7 - 6 * (0.92 - s.rodM) + s.aoX - 1;
  }

  turbine(dt, hd, ac, init) {
    const s = this.s, c = this.c, p = this.pms, o = this.out, F = this.faults;
    const parallel = s.gbk && s.tie, isl = s.gbk && !s.tie, vb = o.vacBad;
    let v = 0;
    if (p.tt) { v = 0; c.turbMode = 'off'; if (s.gbk && (s.Pm < 25)) { s.gbk = false; this.evt('Generator breaker opened on reverse power', 'auto'); } }
    else if (c.turbMode === 'load' && parallel) {
      const r = c.ramp / 100 * K.gross0 / 60 * dt; const cap = this.fullLoad(), tgt = c.loadSet >= K.gross0 - 0.5 ? cap : Math.min(c.loadSet, cap); s.load += clamp(tgt - s.load, -r, r); // full load means 100% reactor heat, so MW follows the sea
      const lim = clamp((s.Ph - 4.2) / 0.5, 0, 1); // initial pressure limiter
      s.gvI = clamp(s.gvI + (s.load - s.Pm) / K.gross0 * 0.25 * dt, 0, 1); v = Math.min(clamp(s.gvI + (s.load - s.Pm) / K.gross0 * 0.3, 0, 1), lim); if (lim < s.gvI) s.gvI = lim;
    } else if (c.turbMode === 'speed') {
      const tgt = c.spdSet + c.spdTrim; s.spR = s.spR === undefined ? s.spd : s.spR; if (Math.abs(s.spd - tgt) > 60 && s.spd < tgt) s.spR = Math.min(tgt, Math.max(s.spR, s.spd) + 4 * dt); else s.spR = tgt;
      const e = (s.spR - s.spd) / 1800; s.gvI = clamp(s.gvI + e * 0.25 * dt, 0, 1); v = clamp(s.gvI + e * 6, 0, 1);
    } else s.spR = undefined;
    if (c.gov === 'manual' && !p.tt && c.turbMode === 'load') { v = c.gvMan / 100; s.gvI = v; s.load = s.Pm; }
    if (F.gov && !p.tt) v = s.gv;
    s.gv += clamp(v - s.gv, -dt / (p.tt ? 0.3 : 0.4), dt / 4); s.gv = clamp(s.gv, 0, 1);
    const vacF = vacGain(s.vac);
    s.Pm += (K.gross0 * Math.max(0, hd.Wt / K.Wst0 - 0.03 * Math.min(1, s.spd / 1800)) / 0.97 * vacF - s.Pm) * dt / 0.8;
    let Pe = 0;
    if (parallel) { Pe = s.Pm; s.spd = K.rpm; o.fgrid = 60; }
    else {
      if (isl) Pe = c.houseSet;
      const turning = 3, nl = hd.Wt / K.Wst0 * K.gross0 / 0.97, drag = 0.03 * K.gross0 / 0.97 * Math.pow(s.spd / 1800, 2) ;
      const acc = (nl * vacF - drag - Pe) / (K.gross0 * 9) * 1800; s.spd = Math.max(turning, s.spd + acc * dt - (p.tt && s.spd < 500 ? 0.3 * dt : 0));
    }
    o.Pe = Pe; o.fgen = s.spd / 30; o.house = ac ? c.houseSet : 0; o.net = parallel ? Pe - c.houseSet : -(s.tie && ac ? c.houseSet : 0);
    if (s.spd > 1980) this.turbineTrip('Overspeed 110%');
    if (s.oilP < 69) this.turbineTrip('Low bearing oil pressure');
    if (s.vac > 25 && c.turbMode !== 'off') this.turbineTrip('Low condenser vacuum');
    if (s.stT > 85 && s.gbk) this.turbineTrip('High stator water temperature');
    if (isl && s.spd < 1650) { s.gbk = false; this.evt('Generator breaker opened on underfrequency', 'trip'); }
    /* excitation */
    const exc = c.field && s.spd > 1600; let Vg = exc ? (parallel ? 1 : c.vref) : 0, Qt = 0;
    if (parallel) {
      const Pp = Pe; if (!c.field) Qt = -0.35 * K.MVA; else if (c.exc === 'avr') Qt = (c.vref - 0.989) * 10 * K.MVA; else if (c.exc === 'var') Qt = c.qSet; else Qt = Math.sign(c.pfSet) * Pp * Math.tan(Math.acos(clamp(Math.abs(c.pfSet), 0.8, 1)));
      const m = this.capab(Pp); o.qlim = Qt > m.max || Qt < m.min; Qt = clamp(Qt, m.min, m.max); Vg = 0.989 + s.Q / K.MVA / 10;
      if (!c.field && s.Pm > 100) { this.fieldT = (this.fieldT || 0) + dt; if (this.fieldT > 4) this.turbineTrip('Loss of excitation'); } else this.fieldT = 0;
    } else if (isl) Qt = c.houseSet * 0.45;
    s.Q += (Qt - s.Q) * Math.min(1, dt / 2); s.Vt += (Vg - s.Vt) * Math.min(1, dt / 1.5);
    const pu = Pe / K.MVA, q = s.Q / K.MVA, V = Math.max(s.Vt, 0.05), E = Math.hypot(V + q * K.Xd / V, pu * K.Xd / V);
    o.mva = Math.hypot(Pe, s.Q); o.pf = o.mva > 1 ? Pe / o.mva : 1; o.E = exc ? E : 0; o.delta = Math.atan2(pu * K.Xd / V, V + q * K.Xd / V) * 57.3; o.If = exc ? E / 2.45 * 100 : 0; o.amp = o.mva * 1000 / (Math.sqrt(3) * K.kV * V);
    if (!s.gbk) { o.amp = 0; }
    /* synchronising */
    const fg = 60; o.slip = o.fgen - fg; if (!parallel) { s.ang = (s.ang + o.slip * 360 * dt) % 360; if (s.ang > 180) s.ang -= 360; if (s.ang < -180) s.ang += 360; } else s.ang = 0;
    o.angle = s.ang; o.dV = (s.Vt - 1) * 100;
    if (c.autoSync && !parallel && !p.tt && c.turbMode === 'speed') {
      if (!c.field) c.autoSync = false; c.vref += clamp(1 - c.vref, -0.002 * dt * 10, 0.002 * dt * 10);
      if (Math.abs(s.spd - 1800) < 40) c.spdTrim = Math.abs(s.ang) < 8 ? 0.6 : 1.8;
      if (!this.syncCheck().length && Math.abs(s.ang) < 6) { const e = s.gbk ? this.closeTie() : this.closeGen(); if (!e) c.spdTrim = 0; }
    }
    /* steam dump */
    const cond = !vb && ac && !c.dumpBlock; let d = 0;
    if (c.dumpMode === 'pressure') { const e = s.Ph - c.dumpSet; s.dumpI = clamp(s.dumpI + e * 0.12 * dt, 0, 1); d = clamp(s.dumpI + e * 1.2, 0, 1); }
    else { const e = this.Tavg - (p.trip ? K.TavZ : (o.tref || K.Tav0)) - (p.trip ? 0 : 1.6); d = clamp(e / 6, 0, 1); if (!p.trip && s.Pm > 0 && !(s.rpr > 0) && e < 1.2) d = 0; s.dumpI = d; }
    s.dump += clamp((cond ? d : 0) - s.dump, -dt / 3, dt / 3);
    const h = hg(s.Ts[0]); o.Trh = 251 * clamp(s.gv * 1.2, 0.3, 1);
  }
  capab(P) { // reactive limits at active power P (MW)
    const pu = Math.min(P / K.MVA, 1), arm = Math.sqrt(Math.max(0, 1 - pu * pu));
    const Ef = Math.hypot(1 + 0.436 * K.Xd, 0.9 * K.Xd), fld = (Math.sqrt(Math.max(0, Ef * Ef - (pu * K.Xd) ** 2)) - 1) / K.Xd;
    return { max: Math.min(arm, fld) * K.MVA, min: -Math.min(arm, 0.40 - 0.12 * pu) * K.MVA };
  }

  primaryInventory(dt, ac, wsum, init) {
    const s = this.s, c = this.c, p = this.pms, o = this.out, F = this.faults, Tav = this.Tavg;
    const Pc = s.cP; let mdot = 0, cold = 0, heat = 0; // kg/s net; cold injection enthalpy handled as mixing
    const level = o.lvl = clamp(s.pzV / K.Vpz * 100, 0, 100), prog = this.lvlProg((Tav - K.TavZ) / (K.Tav0 - K.TavZ)); o.lvlP = prog;
    const Tsa = tsat(s.P);
    /* CVS */
    let mk = 0; if (ac && c.cvs === 'auto' && !(p.S && level > 28) && !(level > 63 && prog < 63)) { mk = clamp((prog - level) * 1.6, -9, 9); if (Math.abs(prog - level) < 0.4) mk = 0; }
    if (init) mk *= 6; mdot += mk; o.cvs = mk;
    o.bor = 0; if (ac && !p.S && c.boron !== 'off') { const Bi = c.boron === 'borate' ? 4375 : 0; s.B += 6.3 * (Bi - s.B) / (s.Mr * 1000) * dt; o.bor = c.boron === 'borate' ? 1 : -1; }
    /* breaks */
    let A = 0; if (F.sbloca) A += 0.00203; if (F.mbloca) A += 0.0507; if (F.lbloca) A += 0.49 * clamp((s.t - F.lbloca.t) / 0.5, 0, 1);
    const rl = rhoL(s.Tc[0], s.P), Psc = psat(s.Tc[0]), vf = s.voidF, choke = Math.max(Pc, Math.min(0.85 * Psc, s.P - 0.02));
    const liq = s.P > Pc ? 0.61 * Math.sqrt(2 * rl * Math.max(0, s.P - choke) * 1e6) : 0, stm = s.P > Pc * 1.02 ? 1450 * s.P * clamp((s.P - Pc) / (0.5 * s.P), 0.05, 1) : 0;
    const x = clamp((vf - 0.25) / 0.3, 0, 1), avail = clamp((s.Mr - 12) / 15, 0, 1);
    const wL = A * liq * (1 - x) * avail, wS = A * stm * x * avail;
    /* tube rupture */
    this.sgtrW = F.sgtr && s.P > s.Psg[0] ? 18 * Math.sqrt(s.P - s.Psg[0]) * avail : 0;
    /* safety valves and ADS 1-3 (steam from pressurizer) */
    const sv = s.P > 17.24 ? clamp((s.P - 17.24) / 0.3, 0, 1) * 190 : 0;
    const a13 = (p.ads[0] ? 0.0059 : 0) + (p.ads[1] ? 0.0271 : 0) + (p.ads[2] ? 0.0271 : 0), a4 = p.ads[3] ? 0.173 : 0;
    const w13 = a13 * stm * avail, w4 = a4 * stm * avail; o.Wads = w13; o.Wads4 = w4; o.Wsv = sv;
    /* passive injection */
    o.Wcmt = [0, 0]; o.Wacc = [0, 0]; o.Wirw = 0;
    const cooldown = (W, Ti) => { cold += W * (Ti - Tav); };
    for (let i = 0; i < 2; i++) {
      if (p.cmt) {
        if (vf > 0.06 && s.cmtL[i] > 0) { const w = 62 * Math.sqrt(clamp(s.cmtL[i] / 100, 0, 1) * 0.6 + 0.4) * clamp((vf - 0.06) / 0.06, 0, 1); o.Wcmt[i] = w; s.cmtL[i] = Math.max(0, s.cmtL[i] - w / 1000 / 0.98 / K.Vcmt * 100 * dt); mdot += w; cooldown(w, s.cmtT[i]); s.B += w * (3400 - s.B) / (s.Mr * 1000) * dt; }
        else if (s.cmtL[i] > 0) { const w = 38 * clamp((Tav - s.cmtT[i]) / 240, 0, 1); o.Wcmt[i] = w; cooldown(w, s.cmtT[i]); s.cmtT[i] += w * (Tav - s.cmtT[i]) / (K.Vcmt * 960) * dt; s.B += w * (3400 - s.B) * clamp((Tav - s.cmtT[i]) / 240, 0, 1) / (s.Mr * 1000) * dt; }
      }
      const Vg = K.Vacc - s.accW[i], Pg = K.Pacc * Math.pow((K.Vacc - K.VaccW) / Vg, 1.1); (o.Pacc || (o.Pacc = []))[i] = Pg;
      if (s.accW[i] > 0.5 && Pg > s.P + 0.02) { const w = 380 * Math.sqrt(Pg - s.P); o.Wacc[i] = w; s.accW[i] -= w / 990 * dt; mdot += w; cooldown(w, 49); s.B += w * (2700 - s.B) / (s.Mr * 1000) * dt; }
    }
    if (p.irw && s.P - Pc < 0.09 && s.irwM > 550) { const w = clamp(150 * Math.sqrt(Math.max(0, 0.09 - (s.P - Pc)) / 0.09), 0, 150) * clamp((1.02 - this.fill()) * 12, 0, 1); o.Wirw = w; s.irwM -= w / 1000 * dt; mdot += w; cooldown(w, s.irwT); s.B += w * (2700 - s.B) / (s.Mr * 1000) * dt; }
    mdot -= wL + wS + this.sgtrW + sv + w13 + w4; o.Wleak = wL + wS + this.sgtrW; s.integ.leak += o.Wleak / 1000 * dt;
    const dM = clamp(mdot * dt / 1000, -s.Mr * 0.2, 5); s.Mr = Math.max(6, s.Mr + dM);
    const V0 = s.pzV; const rl2 = rhoL(Tav, s.P) / 1000;
    s.pzV = (s.Mr - K.VL * rl2) / (rhoL(Tsa, s.P) / 1000);
    const dV = s.pzV - V0, Vs = clamp(K.Vpz - Math.max(s.pzV, 0), 0.8, K.Vpz);
    /* void and saturated behaviour */
    const vOld = s.voidF; s.voidF = clamp(-s.pzV / K.VL * 0.594 / 0.72 * 1, 0, 0.97);
    const vVoid = clamp(1 - s.Mr / (K.VL * rl2), 0, 0.97); s.voidF = s.pzV < 0 ? vVoid : 0;
    const hfgT = hfg(clamp(s.Tco, 40, 360)); let Qev = 0;
    if (s.voidF > 0) { const grow = Math.max(0, s.voidF - vOld) * K.VL * rhoG(s.Tco) / dt; Qev = (wS + w13 + w4 + sv + Math.min(grow, 6000)) * hfgT / 1000; }
    const dTmix = clamp((cold * K.cp / 1000 - Qev) / (Math.max(s.Mr, 15) * K.cp / 1000 * 1000 + 35) * dt, -6, 2);
    const mixT = T => Math.max(T + dTmix, Math.min(T, 49)); // injection cannot cool below its own temperature
    s.Tco = mixT(s.Tco); for (let i = 0; i < 2; i++) { s.Th[i] = mixT(s.Th[i]); s.Tsg[i] = mixT(s.Tsg[i]); s.Tc[i] = mixT(s.Tc[i]); }
    /* pressure */
    let ht = 0, sp = 0; const e = c.pSet - s.P;
    if (c.pzMode === 'auto') { ht = clamp(e / 0.1, 0, 1) ; if (Math.abs(e) < 0.1) ht = clamp(0.12 + e * 2, 0, 1); sp = clamp((s.P - c.pSet - 0.17) / 0.35, 0, 1); } else { ht = c.heatMan / 100; sp = c.sprayMan / 100; }
    if (!ac || level < 12 || p.S) ht = 0; if (wsum < 0.8 || level > 97) sp = 0; s.heat = ht; s.spray = sp;
    const psatH = psat(clamp(Math.max(s.Tco, s.Th[0]), 30, 372));
    if (s.pzV > 0) {
      const Q = 1.6 * ht - 0.19 - sp * 32 * 0.39 - (sv + w13) * 1.0;
      s.P += (init ? 0 : 0.5 * s.P * dV / Vs) + Q / 700 * dt;
      if (init) s.P = K.P0;
      if (s.P < psatH) s.P += (psatH - s.P) * Math.min(1, dt / 1.5);
    } else { const tgt = Math.max(psatH, Pc); s.P += (tgt - s.P) * Math.min(1, dt / (A > 0.2 ? 1.2 : 4)); }
    if (a4 || A > 0.2) s.P = Math.max(Pc, s.P); s.P = clamp(s.P, Math.max(0.05, Math.min(Pc, 0.6)), 22);
    if (s.P < 0.2) { const Ts1 = tsat(s.P) + 1; s.Tco = Math.min(s.Tco, Ts1 + 2); }
    o.subcool = tsat(s.P) - Math.max(s.Tco, s.Th[0], s.Th[1]);
    /* core cover and clad */
    const f = this.fill(); s.core = clamp((f - 0.10) / 0.20, 0, 1);
    const wetT = Math.max(s.Tco, tsat(s.P)) + 12 + 14 * s.n;
    if (!s.pct || init) s.pct = wetT;
    if (s.core > 0.92) s.pct += (wetT - s.pct) * Math.min(1, dt / 12); else s.pct += (o.pth * K.Qcore / 40 * (1 - s.core) + (s.Tf - s.pct) * 0.06 * (1 - s.core)) * dt - (s.pct - wetT) * s.core * 0.12 * dt;
    s.pct = clamp(s.pct, 30, 2200); s.pctMax = Math.max(s.pctMax, s.pct); o.fill = f;
    o.spillL = wL; o.spillS = wS + w4; o.spillT = s.Tc[0];
  }
  fill() { const s = this.s; return s.Mr / (K.VL * rhoL(this.Tavg, s.P) / 1000); }

  containment(dt) {
    const s = this.s, o = this.out, p = this.pms, Tsc = tsat(Math.max(0.05, s.cP));
    const hq = clamp((hf(o.spillT || 50) - hf(Tsc)) / hfg(Tsc), 0, 1);
    let ms = (o.spillL || 0) * hq + (o.spillS || 0) + (o.wbCt || 0);
    /* IRWST */
    const Qi = (o.Qprhr || 0) + ((o.Wads || 0) + (o.Wsv || 0)) * 2.4; s.irwT += Qi / (Math.max(s.irwM, 60) * 4.2 / 1000 * 1000) * dt;
    if (s.irwT > Tsc) { const ex = (s.irwT - Tsc) * s.irwM * 4.2; s.irwT = Tsc; const mb = ex / 2.25; ms += mb / dt; s.irwM -= mb / 1000; }
    const hs = s.cSt; const Tst = hs > 0.05 ? tsat(Math.max(0.0012, hs * 1000 * 461.5 * (s.cT + 273) / K.Vct / 1e6)) : 20; s.cT += (Math.max(Tst, 42) - s.cT) * Math.min(1, dt / 4);
    const wet = p.pcs && s.pcsM > 1; if (wet) s.pcsM -= 0.0276 * clamp(s.pcsM / 400, 0.35, 1) * dt * 0.4;
    const Qw = Math.max(0, s.cT - s.cSl) * 2.6 * clamp(hs / 8, 0, 1), Qp = Math.max(0, s.cT - 38) * (wet ? 0.36 : 0.07) * clamp(hs / 8, 0, 1); o.Qpcs = Qp;
    s.cSl += (Qw - (s.cSl - 42) * 0.02) / 1300 * dt;
    const cond = Math.min(hs * 1000 / dt * 0.2, (Qw + Qp) * 1000 / 2200); s.cSt = Math.max(0, hs + (ms - cond) / 1000 * dt);
    s.irwM = Math.min(K.Mirw, s.irwM + (p.S ? cond * 0.7 / 1000 * dt : 0));
    s.cP = 0.1013 * (s.cT + 273) / 315 + s.cSt * 1000 * 461.5 * (s.cT + 273) / K.Vct / 1e6; o.cg = (s.cP - 0.1013) * 1000;
  }

  balance(dt, ac) { // turbine auxiliaries
    const s = this.s, c = this.c, F = this.faults, o = this.out, ld = s.Pm / K.gross0, on = s.spd > 200;
    s.lubeDP += ((F.lube ? 330 : 60) - s.lubeDP) * dt / (F.lube ? 240 : 25); s.oilP += ((ac || s.spd > 1500 ? 172 : 110) - Math.max(0, s.lubeDP - 100) * 0.55 - s.oilP) * dt / 6;
    s.brg += ((on ? 62 + 16 * s.spd / 1800 + Math.max(0, 160 - s.oilP) * 0.45 : 45) - s.brg) * dt / 90; s.vib += ((s.spd > 900 && s.spd < 1350 ? 5.6 : 0.3 + 1.9 * s.spd / 1800) + Math.max(0, s.brg - 95) * 0.1 - s.vib) * dt / 5;
    const leak = F.vac ? (F.vac.fixed ? 2.5 : 22) : 0; const vt = ac ? Math.max(1.5, seaKpa(this.seaT, clamp((o.Wt + o.Wd) / K.Wst0, 0, 1.2)) + leak - (c.vacPump - 2) * 1.2) : 101; s.vs = (isFinite(s.vs) ? s.vs : 9.8); s.vs += (seaKpa(this.seaT, 1) - s.vs) * dt / 200; s.vac += (vt - s.vac) * dt / (ac ? 200 : 60); o.vacBad = s.vac > 27 || !ac;
    s.stT += ((ac ? 40 : 40) + 18 * ld * ld * (F.stator ? 2.9 : 1) + (F.stator ? 6 : 0) - s.stT) * dt / 100;
  }

  /* ---------- protection ---------- */
  values() {
    const s = this.s, o = this.out, dT = ((s.Th[0] - s.Tc[0]) + (s.Th[1] - s.Tc[1])) / 2 / 40.4 * 100 ;
    const spO = 122 - 2.1 * (this.Tavg - K.Tav0) + 9 * clamp(s.P - K.P0, -3, 1.2); o.dTp = dT; o.dTsp = spO;
    const lowP = !s.w.some(w => w > 0.5);
    return { NIH: s.n * 100, NIL: s.n * 100, OTDT: spO - dT, PPH: s.P, PPL: s.P, PPS: s.P, FLO: s.rcs, RCS: Math.min(...s.w) < 0.9 && s.pumpOn.filter(Boolean).length > 2 && s.acAvail ? 100 : Math.max(...s.w) * 100, LVH: o.lvl, LVL: s.pzV <= 0 ? 0 : o.lvl, SGL: Math.min(s.Ms[0], s.Ms[1]), SGW: Math.min(s.Ms[0], s.Ms[1]), SGH: Math.max(o.nr[0], o.nr[1]), SLP: Math.min(s.Psg[0], s.Psg[1]), TCL: Math.min(s.Tc[0], s.Tc[1]), CTP: o.cg };
  }
  permitted(k) {
    const s = this.s, P10 = s.n > 0.1; if (k === 'NIL') return !this.c.nilBlock; if (k === 'FLO' || k === 'RCS') return P10; if (k === 'PPL' || k === 'OTDT' || k === 'LVH') return P10; return true;
  }
  protect(dt) {
    const v = this.values(), p = this.pms, s = this.s; this.val = v;
    if (this.c.nilBlock && s.n < 0.08 && !p.trip) this.c.nilBlock = false;
    for (const k in PF) {
      const f = PF[k]; let n = 0, m = 4; const tr = [];
      for (let i = 0; i < 4; i++) { const ch = this.chan[k][i]; if (ch.byp) { m--; tr.push(0); continue; } const x = ch.fail !== null ? ch.fail : v[k]; const t = f.dir > 0 ? x > f.sp : x < f.sp; tr.push(t ? 1 : 0); if (t) n++; }
      p.det[k] = tr; const need = m >= 2 ? 2 : 1, on = n >= need && this.permitted(k);
      p.tim[k] = on ? (p.tim[k] || 0) + dt : 0; const fire = p.tim[k] >= f.dly; p.act[k] = fire;
      if (!fire) continue;
      if (f.act === 'RT') this.reactorTrip(f.name);
      else if (f.act === 'RTT') { this.turbineTrip(f.name); this.reactorTrip(f.name); if (!p.fwi) { p.fwi = true; this.evt('Main feedwater isolated on high level', 'auto'); } }
      else if (f.act === 'S') this.safeguards(f.name.toLowerCase());
      else if (f.act === 'CMT') { if (!p.cmt) { p.cmt = true; p.cmtT = s.t; this.evt('Core makeup tanks actuated on low-2 pressurizer level', 'auto'); this.reactorTrip('Low-2 pressurizer level'); } }
      else if (f.act === 'PRHR') { if (!p.prhr) { p.prhr = true; this.evt('PRHR heat exchanger actuated on low wide range level', 'auto'); this.reactorTrip('PRHR actuation'); } }
    }
    if (p.prhr && !p.trip && (s.prV || 0) > 0.1) { this.reactorTrip('PRHR discharge valve not closed'); }
    if (F_atwsDas(this)) { this.evt('Diverse actuation system: rods released', 'auto'); p.rtb = false; this.turbineTrip('Diverse actuation'); }
    if ((p.act.CTP || p.act.SLP || p.act.TCL) && !p.msi) { p.msi = true; this.evt('Main steam lines isolated', 'auto'); }
    if (p.act.CTP && !p.pcs) { p.pcs = true; this.evt('Passive containment cooling water started', 'auto'); }
    /* ADS sequence */
    const low = Math.min(s.cmtL[0], s.cmtL[1]);
    if (p.cmt && low < 67.5 && !p.ads[0]) { p.ads[0] = 1; p.adsT = s.t; this.evt('ADS stage 1 open: core makeup tank below 67.5%', 'auto'); }
    if (p.ads[0] && !p.ads[1] && s.t - p.adsT > 70) { p.ads[1] = 1; this.evt('ADS stage 2 open', 'auto'); }
    if (p.ads[1] && !p.ads[2] && s.t - p.adsT > 190) { p.ads[2] = 1; this.evt('ADS stage 3 open', 'auto'); }
    if (p.cmt && low < 20 && p.ads[2] && !p.ads[3]) { p.ads[3] = 1; p.irw = true; this.evt('ADS stage 4 open, IRWST injection aligned', 'auto'); }
  }

  /* ---------- alarms ---------- */
  checkAlarms() {
    const s = this.s, o = this.out, p = this.pms, c = this.c, A = this.alarms;
    const list = this.alarmDefs || (this.alarmDefs = ALARMS);
    for (const d of list) {
      const on = !!d.f(s, o, p, c, this); let a = A.find(x => x.id === d.id);
      if (on && (!a || !a.on)) { if (!a) { a = { id: d.id }; A.push(a); } Object.assign(a, { tag: d.tag, msg: d.msg, pr: d.pr, on: true, ack: false, t: s.t, view: d.v }); this.evt(d.tag + ' ' + d.msg, 'alarm'); }
      else if (!on && a && a.on) { a.on = false; if (a.ack) A.splice(A.indexOf(a), 1); }
    }
  }
  ackAll() { this.alarms.forEach(a => a.ack = true); this.alarms = this.alarms.filter(a => a.on); this.act('Alarms acknowledged', 'ack'); }
  record() {
    const s = this.s, o = this.out;
    this.hist.push({ t: s.t, n: s.n * 100, pth: o.pth * 100, mw: s.gbk ? o.Pe : 0, P: s.P, Tav: this.Tavg, Th: s.Th[0], Tc: s.Tc[0], tref: o.tref, lvl: o.lvl, sg1: o.nr[0], sg2: o.nr[1], ph: s.Ph, Psg1: s.Psg[0], spd: s.spd, q: s.Q, B: s.B, rod: s.rodM * K.steps, xe: this.rc.xenon + xePcm, rho: this.rc.total, flow: s.rcs, cmt: s.cmtL[0], acc: (s.accW[0] / K.VaccW * 100), ct: o.cg, pct: s.pct, irw: s.irwT, leak: o.Wleak, inj: o.Wcmt[0] + o.Wcmt[1] + o.Wacc[0] + o.Wacc[1] + o.Wirw, prhr: o.Qprhr, vac: s.vac, brg: s.brg });
    if (this.hist.length > 5400) this.hist = this.hist.filter((x, i) => i % 2 === 0 || i > 3600);
  }
}
function F_atwsDas(pl) { return pl.faults.atws && pl.pms.trip && pl.pms.rtb && (Math.min(pl.s.Ms[0], pl.s.Ms[1]) < 24.9 || pl.out.lvl < 2 || pl.s.Th[0] > 338); }

const ALARMS = [
  { id: 'rt', tag: 'PMS-RT', msg: 'Reactor trip', pr: 1, v: 'trip', f: (s, o, p) => p.trip },
  { id: 'S', tag: 'PMS-S', msg: 'Safeguards actuation', pr: 1, v: 'trip', f: (s, o, p) => p.S },
  { id: 'tt', tag: 'TOS-TT', msg: 'Turbine trip', pr: 1, v: 'turbine', f: (s, o, p) => p.tt },
  { id: 'atws', tag: 'PMS-RTB', msg: 'Reactor trip demanded, breakers closed', pr: 1, v: 'trip', f: (s, o, p) => p.trip && p.rtb },
  { id: 'ac', tag: 'ECS-AC', msg: 'Loss of all AC power', pr: 1, v: 'grid', f: s => !s.acAvail },
  { id: 'core', tag: 'LT-160', msg: 'Reactor vessel level below top of core', pr: 1, v: 'passive', f: s => s.core < 0.92 },
  { id: 'cmt', tag: 'PXS-CMT', msg: 'Core makeup tanks in service', pr: 1, v: 'passive', f: (s, o, p) => p.cmt },
  { id: 'ads', tag: 'PXS-ADS', msg: 'Automatic depressurization in progress', pr: 1, v: 'passive', f: (s, o, p) => p.ads[0] },
  { id: 'prhr', tag: 'PXS-PRHR', msg: 'PRHR heat exchanger in service', pr: 2, v: 'passive', f: (s, o, p) => p.prhr },
  { id: 'rpr', tag: 'DRCS-RPR', msg: 'Rapid power reduction rods inserted', pr: 2, v: 'reactor', f: s => s.rpr > 5 },
  { id: 'n1', tag: 'NI-001', msg: 'Reactor power above 103%', pr: 2, v: 'reactor', f: s => s.n > 1.03 },
  { id: 'sur', tag: 'NI-003', msg: 'Start-up rate above 1 decade per minute', pr: 2, v: 'reactor', f: (s, o) => o.sur > 1 && s.n < 0.05 },
  { id: 'tav', tag: 'TT-130', msg: 'Tavg deviates from Tref by more than 3 °C', pr: 3, v: 'reactor', f: (s, o, p, c, m) => !p.trip && s.n > 0.15 && s.gbk && Math.abs(m.Tavg - o.tref) > 3 },
  { id: 'dt', tag: 'TT-131', msg: 'Overtemperature delta-T margin below 10%', pr: 2, v: 'reactor', f: (s, o) => s.n > 0.1 && o.dTsp - o.dTp < 10 },
  { id: 'c5', tag: 'PLS-C5', msg: 'Automatic rods blocked below 15% power, use manual', pr: 3, v: 'reactor', f: (s, o, p, c) => c.rodMode === 'auto' && s.n < 0.15 && !p.trip },
  { id: 'ao', tag: 'NI-004', msg: 'Axial offset outside target band', pr: 3, v: 'reactor', f: (s, o) => s.n > 0.5 && Math.abs(o.ao + 1) > 6 },
  { id: 'ph', tag: 'PT-191', msg: 'Pressurizer pressure high', pr: 2, v: 'pid', f: s => s.P > 16.2 },
  { id: 'pl', tag: 'PT-192', msg: 'Pressurizer pressure low', pr: 2, v: 'pid', f: s => s.P < 14.6 },
  { id: 'll', tag: 'LT-196', msg: 'Pressurizer level low', pr: 2, v: 'pid', f: (s, o) => o.lvl < 18 },
  { id: 'lh', tag: 'LT-195', msg: 'Pressurizer level high', pr: 2, v: 'pid', f: (s, o) => o.lvl > 63 },
  { id: 'sc', tag: 'TI-150', msg: 'Subcooling margin below 10 °C', pr: 2, v: 'passive', f: (s, o) => o.subcool < 10 },
  { id: 'fl', tag: 'FT-101', msg: 'Reactor coolant flow low', pr: 2, v: 'pid', f: s => s.rcs < 95 },
  { id: 'sg1l', tag: 'LT-511', msg: 'Steam generator 1 level low', pr: 2, v: 'pid', f: (s, o) => o.nr[0] < 25 },
  { id: 'sg2l', tag: 'LT-521', msg: 'Steam generator 2 level low', pr: 2, v: 'pid', f: (s, o) => o.nr[1] < 25 },
  { id: 'sg1h', tag: 'LT-512', msg: 'Steam generator 1 level high', pr: 2, v: 'pid', f: (s, o) => o.nr[0] > 75 },
  { id: 'rad', tag: 'RE-010', msg: 'Condenser off-gas radiation high', pr: 1, v: 'passive', f: (s, o, p, c, m) => m.sgtrW > 0.5 },
  { id: 'cp', tag: 'PT-005', msg: 'Containment pressure high', pr: 1, v: 'passive', f: (s, o) => o.cg > 14 },
  { id: 'sump', tag: 'LT-030', msg: 'Containment sump level rising', pr: 2, v: 'passive', f: (s, o) => o.spillL + o.spillS > 1 },
  { id: 'fwp', tag: 'FWS-P1B', msg: 'Feedwater pump lockout, reset locally', pr: 2, v: '3d', f: (s, o, p, c, m) => m.fwpLock },
  { id: 'lube', tag: 'PDT-310', msg: 'Lube oil filter differential pressure high', pr: 2, v: '3d', f: s => s.lubeDP > 110 },
  { id: 'brg', tag: 'TE-320', msg: 'Turbine bearing temperature high', pr: 2, v: '3d', f: s => s.brg > 92 },
  { id: 'vac', tag: 'PT-340', msg: 'Condenser pressure high', pr: 2, v: '3d', f: (s, o) => s.vac > 14 },
  { id: 'sta', tag: 'TE-360', msg: 'Stator water temperature high', pr: 2, v: '3d', f: s => s.stT > 68 },
  { id: 'isl', tag: '52-U', msg: 'Grid tie open, unit in island operation', pr: 2, v: 'grid', f: s => s.gbk && !s.tie },
  { id: 'q', tag: 'AVR-OEL', msg: 'Reactive demand limited by capability', pr: 3, v: 'capability', f: (s, o) => o.qlim && s.gbk },
  { id: 'chn', tag: 'PMS-CH', msg: 'Protection channel deviation', pr: 3, v: 'trip', f: (s, o, p, c, m) => Object.values(m.chan).some(a => a.some(x => x.fail !== null && !x.byp)) },
  { id: 'dmp', tag: 'MSS-V40', msg: 'Steam dump valves open', pr: 3, v: 'balance', f: (s, o, p) => s.dump > 0.05 && s.n > 0.25 },
  { id: 'pct', tag: 'CLAD', msg: 'Clad temperature beyond model validity', pr: 1, v: 'passive', f: s => s.pctMax > 1204 }
];

const api = { Plant, K, SEA, siteFull, seaKpa, PF, ICS, FAULTS, LIFE, DIV, ALARMS, psat, tsat, hf, hg, hfg, rhoL, clamp, lerp, Sx, aB, xePcm };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AP = api;
})(typeof self !== 'undefined' ? self : this);
