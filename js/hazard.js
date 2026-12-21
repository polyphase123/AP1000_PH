/* Site hazards: earthquake, tsunami, typhoon, fire and an external blast drill. Extends the plant model; thresholds marked "model value" are training assumptions. */
(function (root) {
'use strict';
const A = typeof module !== 'undefined' && module.exports ? require('./model.js') : root.AP, { Plant, ALARMS, clamp } = A;
const GRADE = 5; // site grade above sea level in metres, model value
const HAZ = {
  eq: { name: 'Earthquake', site: true, unit: 'g', min: 0.05, max: 0.5, step: 0.01, def: 0.2, dp: 2, ask: 'Peak ground acceleration', len: 45 },
  ts: { name: 'Tsunami', site: true, unit: 'm', min: 2, max: 10, step: 0.5, def: 9, dp: 1, ask: 'Water height at the shore', len: 180 },
  ty: { name: 'Typhoon', site: true, unit: 'km/h', min: 60, max: 300, step: 5, def: 220, dp: 0, ask: 'Sustained wind', len: 270 },
  fl: { name: 'Lube oil fire', site: false, len: 600 },
  ft: { name: 'Transformer fire', site: false, len: 600 },
  bl: { name: 'External blast drill', site: false, len: 150 }
};
const P = Plant.prototype, reset0 = P.reset, step0 = P.step;
P.reset = function (k, l) { this.hz = null; reset0.call(this, k, l); };
P.hazard = function (k, lvl) {
  const H = HAZ[k]; if (!H) return 'Unknown hazard.'; if (this.hz) this.endHazard();
  this.hz = { k, lvl: H.max ? clamp(+lvl || H.def, H.min, H.max) : 1, t: 0, size: 0, water: false, done: {}, over: false };
  this.evt({ eq: `Earthquake: ground motion starting, ${this.hz.lvl.toFixed(2)} g`, ts: `Tsunami warning: ${this.hz.lvl.toFixed(1)} m expected at the shore in 30 seconds`, ty: `Typhoon warning: ${this.hz.lvl.toFixed(0)} km/h winds expected in 30 seconds`, fl: 'Fire detected at the turbine lube oil skid', ft: 'Fire detected at the main step-up transformers', bl: 'Security drill: explosion reported outside the protected area' }[k], 'fault'); return '';
};
P.endHazard = function () { const h = this.hz; if (!h) return ''; this.hz = null; if (h.done.loop && this.faults.loop) this.setFault('loop', false); this.act('Site declared clear: ' + HAZ[h.k].name.toLowerCase(), 'hzend'); return 'Site declared clear.'; };
P.deluge = function () { const h = this.hz; if (!h || (h.k !== 'fl' && h.k !== 'ft')) return 'There is no fire to fight.'; if (h.water) return 'Deluge is already running.'; h.water = true; this.act('Fire deluge started', 'deluge'); return ''; };
/* 0 to 1 strength of the hazard now, used by the model and the 3D view */
P.hzNow = function () { const h = this.hz; if (!h) return 0; const t = h.t; switch (h.k) { case 'eq': return t < 4 ? t / 4 : t < 22 ? 1 : clamp((42 - t) / 20, 0, 1); case 'ty': return h.over ? clamp(1 - (t - 240) / 25, 0, 1) : clamp(t / 30, 0, 1); case 'fl': case 'ft': return h.size; case 'bl': return Math.exp(-t / 25); } return 0; };
/* sea level relative to site grade, in metres */
P.sea = function () { const h = this.hz; let y = -GRADE; if (h && h.k === 'ts') { const t = h.t, H = h.lvl, d = -Math.min(3, H * 0.35), m = (a, b, u) => a + (b - a) * clamp(u, 0, 1); y += t < 4 ? 0 : t < 16 ? m(0, d, (t - 4) / 12) : t < 28 ? m(d, 0, (t - 16) / 12) : t < 38 ? m(0, H, (t - 28) / 10) : t < 115 ? H : m(H, 0, (t - 115) / 60); } else if (h && h.k === 'ty') y += this.hzNow() * h.lvl / 220 * (GRADE + 0.9); return y; };
P.step = function (dt, init) {
  const r = step0.call(this, dt, init), h = this.hz; if (!h || init || this.quiet) return r; h.t += dt; const s = this.s, t = h.t, L = h.lvl, once = (k, f) => { if (!h.done[k]) { h.done[k] = 1; f(); } }, loop = () => once('loop', () => this.setFault('loop', true));
  if (h.k === 'eq') {
    s.vib = Math.max(s.vib, 3 + 36 * L * this.hzNow()); if (t > 2 && L >= 0.1) once('obe', () => this.evt('Ground motion is above 0.10 g, the operating basis. Shut down and inspect', 'fault'));
    if (t > 5 && L >= 0.15) once('tt', () => this.turbineTrip('High vibration, earthquake')); if (t > 8 && L >= 0.2) loop(); if (t > 9 && L > 0.3) once('sse', () => this.evt('Ground motion is above 0.30 g, the AP1000 design earthquake. Damage is not modelled', 'fault')); if (t > 42) once('end', () => { h.over = true; this.evt('Shaking has stopped. Start walkdowns, expect aftershocks', 'info'); });
  } else if (h.k === 'ts') {
    if (t > 6) once('draw', () => this.evt('The sea is drawing back from the shore', 'fault')); if (t > 30 && L >= 4) once('cw', () => { this.evt('The wave reaches the sea water intake. Circulating water is lost', 'fault'); this.turbineTrip('Loss of circulating water'); });
    if (h.done.cw && !h.over) s.vac = Math.max(s.vac, Math.min(60, 5 + (t - 30) * 0.4));
    if (t > 36 && L > GRADE) { once('fl', () => this.evt(`Sea water is ${(L - GRADE).toFixed(1)} m deep on the site. Switchyard and turbine building basement are flooding`, 'fault')); loop(); } if (t > 176) once('end', () => { h.over = true; this.evt('The water has gone down. Stay alert for more waves', 'info'); });
  } else if (h.k === 'ty') {
    if (t > 45 && L >= 185) once('line', () => { this.evt('Wind brings down the 500 kV lines', 'fault'); if (L < 240) this.openTie(); }); if (t > 46 && L >= 240) loop(); if (this.sea() > 0.15) once('sg', () => this.evt('Storm surge comes over the sea wall. Sea water is spreading across the site', 'fault')); if (t > 240) once('end', () => { h.over = true; this.evt('The typhoon has passed', 'info'); });
  } else if (h.k === 'fl' || h.k === 'ft') {
    if (!h.over) h.size = clamp(h.size + dt * (h.water ? -1 / 45 : (1 - h.size) / 25), 0, 1); if (h.k === 'fl' && t > 14) once('tt', () => this.turbineTrip('Fire at lube oil skid')); if (h.k === 'ft' && t > 3) once('tt', () => { this.evt('Transformer differential relay 87-T operates', 'auto'); this.turbineTrip('Transformer protection'); if (s.gbk) this.openGen(); });
    if (t > 90 && !h.water) { h.water = true; this.evt('Automatic deluge starts', 'auto'); } if (h.water && h.size <= 0.01) once('end', () => { h.over = true; h.size = 0; this.evt('Fire is out. Fire watch posted', 'info'); });
  } else if (h.k === 'bl') { if (t > 1.5) loop(); if (t > 6) once('ok', () => this.evt('Containment and shield building report no damage in this drill', 'info')); if (t > 150) once('end', () => { h.over = true; this.evt('Security reports the area is under control', 'info'); }); }
  return r;
};
const add = (id, tag, msg, k, f) => ALARMS.push({ id, tag, msg, pr: 1, v: 'hazard', f: (s, o, p, c, m) => !!m.hz && k.includes(m.hz.k) && !m.hz.over && (!f || f(m.hz)) });
add('hzE', 'SJS-EQ', 'Seismic monitor: ground motion', ['eq']); add('hzT', 'SITE-TS', 'Tsunami warning in force', ['ts']); add('hzW', 'MES-WS', 'Typhoon wind warning', ['ty']); add('hzF', 'FPS-FD', 'Fire detected', ['fl', 'ft']); add('hzB', 'SEC-01', 'Security emergency, external blast drill', ['bl']);
A.HAZ = HAZ; A.GRADE = GRADE; if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof self !== 'undefined' ? self : this);
