/* Sound, all made in the browser with Web Audio: no audio files. Quiet by design.
   Plant sounds follow the live model (shaft speed, load, steam flow, bypass, trip) and the camera position.
   Browsers keep a page silent until the visitor clicks, taps or presses a key, so it starts then. */
(function (root) {
'use strict';
const $ = s => document.querySelector(s), cl = (x, a, b) => Math.max(a, Math.min(b, x)), KEY = 'ap1000.sound';
let A = null, on = true, bus, bed, act, noise, L = {}, last = 0, alSeen = 0, trip = false, chimeT = 0, crowd = 0, ready = false;
try { on = localStorage.getItem(KEY) !== 'false'; } catch (_) {}
const live = () => !!A && A.state === 'running';

function noiseBuf() { const n = A.sampleRate * 5, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let p = 0, q = 0, r = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; p = 0.997 * p + w * 0.03; q = 0.96 * q + w * 0.06; r = 0.7 * r + w * 0.1; d[i] = p + q + r; } const f = A.sampleRate / 10 | 0; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[n - f + i] * (1 - k); } const o = A.createBuffer(1, n - f, A.sampleRate); o.copyToChannel(d.subarray(0, n - f), 0); return o; }
const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; };
const filt = (type, f, q, to) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
/* a steady layer of filtered noise */
function wind(type, f, q, to) { const g = gain(0, to), b = filt(type, f, q, g), s = A.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(b); s.start(0, Math.random() * 4); return { g: g.gain, f: b.frequency, s: s.playbackRate }; }
/* a steady layer of hum: [frequency, level] pairs that can be shifted together */
function hum(parts, to) { const g = gain(0, to), o = parts.map(([f, v, type]) => { const s = A.createOscillator(); s.type = type || 'sine'; s.frequency.value = f; s.connect(gain(v, g)); s.start(); return [s, f]; }); return { g: g.gain, rate(k) { for (const [s, f] of o) s.frequency.setTargetAtTime(Math.max(1, f * k), A.currentTime, 0.4); } }; }

function build() {
  const C = root.AudioContext || root.webkitAudioContext; if (A || !C) return; A = new C(); A.onstatechange = paint; noise = noiseBuf();
  const lim = A.createDynamicsCompressor(); lim.threshold.value = -20; lim.ratio.value = 8; lim.attack.value = 0.004; lim.release.value = 0.2; lim.connect(A.destination);
  bus = gain(0, lim); const room = filt('lowpass', 16000, 0.3, bus); bed = gain(1, room); act = gain(0.55, bus);
  L = { room: room.frequency,
    shaft: hum([[60, 0.5], [90, 0.22], [120, 0.32], [180, 0.14], [241, 0.06]], bed), blades: wind('bandpass', 820, 5, bed), rush: wind('bandpass', 420, 0.6, bed),
    trafo: hum([[120, 0.5], [240, 0.3], [360, 0.13], [480, 0.06]], bed), pumps: hum([[59, 0.3], [118, 0.35], [147, 0.16], [294, 0.05]], bed),
    steam: wind('highpass', 1500, 0.5, bed), dump: wind('bandpass', 2100, 0.5, bed), air: wind('lowpass', 420, 0.3, bed), sea: wind('bandpass', 520, 0.4, bed), storm: wind('bandpass', 380, 1.2, bed), quake: wind('lowpass', 85, 0.7, bed), siren: hum([[440, 0.5], [660, 0.12]], bed),
    truck: hum([[46, 0.5, 'triangle'], [69, 0.3, 'triangle'], [92, 0.25]], act), rotor: wind('lowpass', 260, 0.8, act), whine: wind('bandpass', 1500, 6, act) };
  /* the rotor is chopped eleven times a second */
  const chop = A.createOscillator(), cg = gain(0, L.rotor.g); chop.type = 'sawtooth'; chop.frequency.value = 11; chop.connect(cg); chop.start(); L.chop = cg.gain;
}
const to = (p, v, k) => p.setTargetAtTime(v, A.currentTime, k || 0.25);

/* how loud something at (x, y, z) is from the camera */
function near(x, y, z, r) { const v = root.SIM && SIM.v3; if (!v) return 0.3; const c = v.cam.position; return 1 / (1 + Math.pow(Math.hypot(c.x - x, c.y - y, c.z - z) / r, 1.5)); }
function burst(type, f, q, v, len, f2, dly) { if (!live() || !on) return; const t = A.currentTime + (dly || 0), g = gain(0, act), b = filt(type, f, q, g), s = A.createBufferSource(); s.buffer = noise; s.connect(b); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(v * 0.002 + 1e-5, t + len); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); s.start(t, Math.random() * 4); s.stop(t + len + 0.02); s.onended = () => g.disconnect(); }
function tone(f, v, len, dly, type) { if (!live() || !on) return; const t = A.currentTime + (dly || 0), g = gain(0, bus), o = A.createOscillator(); o.type = type || 'sine'; o.frequency.value = f; o.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(1e-5, t + len); o.start(t); o.stop(t + len + 0.02); o.onended = () => g.disconnect(); }

/* opening scene: soft, muffled shots, never more than about fourteen a second */
function shot(p) { if (!live() || !on || A.currentTime < crowd) return; crowd = A.currentTime + 0.055 + Math.random() * 0.035; const k = near(p.x, p.y, p.z, 34), h = 0.8 + Math.random() * 0.5; burst('bandpass', 900 * h, 0.7, 0.34 * k, 0.09, 300); burst('lowpass', 210 * h, 0.8, 0.6 * k, 0.13, 70); }
function boom(p, r) { const k = near(p.x, p.y, p.z, 45) * cl(r / 3, 0.4, 1.2); burst('lowpass', 420, 0.6, 1.3 * k, 1.5, 45); burst('bandpass', 700, 0.5, 0.3 * k, 0.5, 160); }
function rocket(p) { const k = near(p.x, p.y, p.z, 40); burst('bandpass', 500, 0.8, 0.8 * k, 0.75, 1900); }

function tick() {
  const S = root.SIM; if (!A || !S || !S.plant || !S.v3) return; const P = S.plant, o = P.out, s = P.s, v = S.v3, run = S.running, c = v.cam.position, plant = !!v.r.domElement.offsetParent;
  to(bus.gain, on && !document.hidden ? 0.5 : 0, 0.15); if (!live()) return;
  /* away from the 3D page the plant stays as a faint background */
  const far = plant ? 1 : 0.3, k = run ? far : 0, n = s.spd / 1800, mw = cl(o.Pe / 1200, 0, 1.1), st = cl(o.Wt / 1887, 0, 1.2), cr = v.opt.focus === 'mcr', T = near(43, 6, 0, 34), R = near(-32, 14, 0, 30);
  to(L.room, cr ? 520 : 16000, 0.3); L.shaft.rate(Math.max(0.05, n)); to(L.blades.f, 120 + 700 * n, 0.4);
  to(L.shaft.g, 0.17 * k * T * cl(n * 1.4, 0, 1)); to(L.blades.g, 0.5 * k * T * n * n); to(L.rush.g, 0.3 * k * T * n); to(L.steam.g, 0.2 * k * st * Math.max(T, R)); to(L.trafo.g, 0.11 * k * near(104, 4, 12, 24) * (mw > 0.01 ? 0.45 + 0.55 * mw : 0));
  to(L.pumps.g, 0.1 * k * R * cl((Array.isArray(s.pumpOn) ? s.pumpOn.filter(Boolean).length / s.pumpOn.length : 1), 0, 1)); to(L.dump.g, 0.7 * k * cl(s.dump, 0, 1) * Math.max(T, 0.25));
  const now = A.currentTime, out = v.ins ? 0.3 : 1; to(L.air.g, 0.07 * k * out); to(L.sea.g, k * out * near(40, 0, 190, 90) * (0.09 + 0.07 * Math.sin(now * 0.75)), 0.5);
  const z = P.hz && !P.hz.over ? P.hz : null, h = z ? z.k : ''; to(L.storm.g, h === 'ty' ? 0.6 * k * (1 + 0.35 * Math.sin(now * 0.9) + 0.2 * Math.sin(now * 2.3)) : h === 'ts' ? 0.35 * k : 0, 0.5); to(L.quake.g, h === 'eq' && z.t < 25 ? 1.5 * k : h === 'bl' && z.t < 3 ? 1.2 * k : 0); to(L.siren.g, (h === 'ts' || h === 'bl') && z.t < 20 ? 0.035 * k : 0); L.siren.rate(1 + 0.3 * Math.sin(now * 1.1));
  /* a trip gets a short horn; new alarms get one soft chime */
  const tr = !!(P.pms.trip || P.pms.tt); if (tr && !trip) { for (let i = 0; i < 4; i++) { tone(622, 0.09, 0.3, i * 0.6, 'triangle'); tone(466, 0.09, 0.3, i * 0.6 + 0.3, 'triangle'); } chimeT = now + 4; burst('bandpass', 1800, 0.4, 0.4 * T, 2.5, 600); } trip = tr;
  const al = P.alarms.filter(a => a.on).length; if (al > alSeen && now > chimeT) { chimeT = now + 3; tone(880, 0.06, 0.5); tone(1175, 0.045, 0.6, 0.14); } alSeen = al;
  const G = S.guards && S.guards.raid, a = !!(G && G.on && run); if (a) { const H = G.hl, u = cl(G.t / 7.6, 0, 1), kH = G.crash ? 0 : near(H.x, H.y, H.z, 40), mv = 1 - u; to(L.rotor.g, 0.55 * kH, 0.12); to(L.chop, 0.5 * kH, 0.12); to(L.whine.g, 0.16 * kH, 0.12); const e = Math.max(...G.tk.map(q => near(q.position.x, 1, q.position.z, 26))); to(L.truck.g, 0.2 * e * (0.2 + 0.8 * cl(mv * 3, 0, 1)) * (G.t < 20 ? 1 : 0)); L.truck.rate(0.8 + mv * 0.9); to(bed.gain, 0.55); } else { to(L.rotor.g, 0, 0.2); to(L.chop, 0, 0.2); to(L.whine.g, 0, 0.2); to(L.truck.g, 0, 0.2); to(bed.gain, 1, 0.8); }
}

function wake() { if (!on) return; build(); if (A && A.state !== 'running') { const p = A.resume(); if (p && p.then) p.then(paint, () => {}); } tick(); paint(); }
function set(v) { on = v; try { localStorage.setItem(KEY, String(v)); } catch (_) {} if (v) wake(); else if (A) tick(); paint(); }
/* what the buttons say is what you hear: "on" only once the browser lets sound out */
function press() { set(!(on && live())); }
function paint() { const b = $('#bSnd'), y = on && live(); if (b) { b.classList.toggle('on', y); b.setAttribute('aria-pressed', y); b.setAttribute('aria-label', y ? 'Sound on' : 'Sound off'); b.lastElementChild.textContent = y ? 'Sound on' : 'Sound off'; b.firstElementChild.innerHTML = ICON(y); } const r = $('#rdV'); if (r) r.hidden = y; }
const ICON = y => '<path d="M2 6h3l4-3.5v11L5 10H2z" fill="currentColor"/>' + (y ? '<path d="M11 5.2a4 4 0 0 1 0 5.6M12.9 3.2a7 7 0 0 1 0 9.6" fill="none" stroke="currentColor" stroke-width="1.4"/>' : '<path d="M11.2 6l3.6 4M14.8 6l-3.6 4" fill="none" stroke="currentColor" stroke-width="1.4"/>');
function init() {
  if (ready) return; const at = $('#bIC'); if (!at || !(root.AudioContext || root.webkitAudioContext)) return; ready = true;
  const b = document.createElement('button'); b.id = 'bSnd'; b.type = 'button'; b.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"></svg><span></span>'; b.onclick = press; at.parentNode.insertBefore(b, at); paint();
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#rdV')) set(true); });
  const first = e => { if (e.target.closest && e.target.closest('#bSnd,#rdV')) return; if (on && !live()) wake(); }; for (const k of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(k, first, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!A) return; if (document.hidden) A.suspend(); else if (on) A.resume().catch(() => {}); });
  /* visitors who often play sound here may be allowed it straight away */
  if (on && navigator.getAutoplayPolicy ? navigator.getAutoplayPolicy('audiocontext') === 'allowed' : on && navigator.userActivation && navigator.userActivation.hasBeenActive) wake();
  setInterval(tick, 100);
}
root.Snd = { shot, boom, rocket, press, set, get on() { return on; }, get live() { return live(); }, get node() { return bus; }, get ctx() { return A; } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(self);
