/* The raid: two red pickups bring twenty armed intruders, and the six guards stop them in a ten-second shootout.
   It is an action scene for show. It never touches the plant model, and it is drawn without blood or injuries. */
(function (root) {
'use strict';
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), cl = (a, b, c) => Math.min(c, Math.max(b, a)), rnd = (a, b) => a + Math.random() * (b - a), ss = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
const { join, box, cyl, cap, ball, GUN, SC } = root.GuardKit, N = 20, FIRE = 10, END = 20, GONE = 23.2; // seconds: shooting starts, last one falls, scene cleared
const POST = [[-8, 'Van Damme'], [6, 'Arnold'], [20, 'Sylvester'], [34, 'Cardo Dalisay'], [52, 'Chuck'], [66, 'Robin']], PZ = 43.3;
const TRUCK = [{ x0: -176, x1: 12, z: 56.6 }, { x0: 236, x1: 48, z: 59.4 }];
const LINES = ['Hold the line!', 'Reloading!', 'Cover the left side!', 'They are pinned down!', 'Stay behind the barrier!', 'Nobody gets past this apron!', 'Keep them off the turbine hall!', 'Almost done. Stay sharp!'];
const matV = o => new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.8, metalness: 0.05 }, o));

function pickup(mat) {
  const R = 0xb3191c, K = 0x15181a, GL = 0x27343c, CR = 0xb9c0c3, p = [
    [box(5.5, 0.34, 1.9), R, 0, 0.72, 0], [box(1.55, 0.42, 1.84), R, 1.95, 1.05, 0], [box(1.75, 0.5, 1.86), R, 0.35, 1.1, 0], [box(1.45, 0.62, 1.66), GL, 0.3, 1.62, 0], [box(1.4, 0.07, 1.72), R, 0.28, 1.95, 0],
    [box(2.2, 0.06, 1.7), K, -1.62, 0.92, 0], [box(2.25, 0.52, 0.08), R, -1.62, 1.12, 0.91], [box(2.25, 0.52, 0.08), R, -1.62, 1.12, -0.91], [box(0.08, 0.52, 1.86), R, -2.72, 1.12, 0], [box(0.09, 0.2, 1.94), CR, 2.78, 0.62, 0], [box(0.09, 0.2, 1.94), CR, -2.8, 0.6, 0], [box(0.05, 0.24, 1.1), K, 2.75, 1.02, 0]];
  for (const z of [-0.72, 0.72]) p.push([box(0.06, 0.2, 0.3), 0xfff3cf, 2.75, 1.06, z], [box(0.06, 0.24, 0.16), 0x6d0c0c, -2.77, 1.1, z * 1.15]);
  for (const z of [-0.85, 0.85]) for (const x of [-0.42, 0.28, 0.98]) p.push([box(0.07, 0.62, 0.05), R, x, 1.62, z * 0.985]);
  for (const x of [-1.75, 1.75]) for (const z of [-0.88, 0.88]) p.push([cyl(0.4, 0.4, 0.28, 16), K, x, 0.4, z, 1.571], [cyl(0.2, 0.2, 0.3, 10), CR, x, 0.4, z, 1.571]);
  const m = new T.Mesh(join(p), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
/* the gang's flag is invented for this app: a broken light bulb on purple and orange */
function flagTex(flip) { const c = document.createElement('canvas'); c.width = 384; c.height = 240; const x = c.getContext('2d'); if (flip) { x.translate(384, 0); x.scale(-1, 1); } x.fillStyle = '#5a2a86'; x.fillRect(0, 0, 384, 240); x.fillStyle = '#f08a1d'; x.fillRect(0, 168, 384, 72);
  x.fillStyle = '#ffd94a'; x.beginPath(); x.arc(192, 72, 50, 0, 7); x.fill(); x.fillStyle = '#d5d8da'; x.fillRect(170, 116, 44, 36); x.strokeStyle = '#5a2a86'; x.lineWidth = 9; x.beginPath(); x.moveTo(204, 20); x.lineTo(178, 58); x.lineTo(206, 76); x.lineTo(180, 118); x.stroke();
  x.fillStyle = '#2d1245'; x.font = 'bold 42px "Arial Narrow", Arial, sans-serif'; x.textAlign = 'center'; x.fillText('BLACKOUT GANG', 192, 220, 360); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
/* one invisible figure is posed for each man, then copied into the shared meshes */
function rig() { const o = () => new T.Object3D(), r = o(), tor = o(), head = o(), gun = o(); r.add(tor); tor.add(head, gun); head.position.y = 0.98; const limb = (x, y, par, l) => { const h = o(), k = o(); h.position.set(x, y, 0); par.add(h); h.add(k); k.position.y = -l * 0.5; return { h, k }; }; r.scale.setScalar(SC); return { r, tor, head, gun, aL: limb(0.33, 0.68, tor, 0.72), aR: limb(-0.33, 0.68, tor, 0.72), lL: limb(0.13, 1.08, r, 0.98), lR: limb(-0.13, 1.08, r, 0.98) }; }

class Raid {
  constructor(v, guards) {
    this.v = v; this.gd = guards; this.on = false; this.G = new T.Group(); this.G.visible = false; this.G.userData.keep = true; v.tur.add(this.G); this.flT = []; this.tr = []; this.R = rig();
    /* concrete barriers stay on the apron, raid or not */
    const c = 0x9a9c95, B = new T.Mesh(join(POST.flatMap(([x]) => [[box(3, 0.3, 0.75), c, x, 0.15 + 0.05, PZ + 1.1], [box(3, 0.62, 0.34), c, x, 0.6, PZ + 1.1], [box(0.5, 0.12, 0.36), 0xd9a417, x - 0.8, 0.72, PZ + 1.1], [box(0.5, 0.12, 0.36), 0xd9a417, x + 0.8, 0.72, PZ + 1.1]])), matV({ roughness: 0.95 })); B.castShadow = B.receiveShadow = true; B.userData.keep = true; v.tur.add(B);
  }
  build() {
    const mt = this.mat = matV({ transparent: false }), G = this.G; this.tk = TRUCK.map((t, i) => { const m = pickup(mt); m.rotation.y = i ? Math.PI : 0; G.add(m); return m; });
    const fg = this.fg = new T.PlaneGeometry(2.3, 1.44, 14, 1); fg.translate(-1.15, 0, 0); this.fm = [0, 1].map(k => new T.MeshStandardMaterial({ map: flagTex(k), side: k ? T.BackSide : T.FrontSide, roughness: 0.9 })); for (const m of this.tk) { const pole = new T.Mesh(join([[cyl(0.035, 0.035, 3.7, 8), 0xb9c0c3, -0.66, 2.75, -0.72], [ball(0.07, 8, 8), 0xd9a417, -0.66, 4.62, -0.72]]), mt); pole.castShadow = true; m.add(pole); for (const q of this.fm) { const f = new T.Mesh(fg, q); f.position.set(-0.66, 3.82, -0.72); f.frustumCulled = false; f.castShadow = q === this.fm[0]; m.add(f); } }
    const w = 0xffffff, d = 0x4a4a46, sk = 0xa87350, P = { tor: [[cap(0.25, 0.42), w, 0, 0.42, 0, 0, 0, 0, 1, 1, 0.72], [box(0.46, 0.2, 0.32), d, 0, 0.04, 0], [box(0.44, 0.13, 0.37), 0x3b3a30, 0, 0.28, 0.02], [box(0.09, 0.14, 0.07), 0x2f2e26, -0.13, 0.28, 0.22], [box(0.09, 0.14, 0.07), 0x2f2e26, 0.02, 0.28, 0.22], [box(0.09, 0.14, 0.07), 0x2f2e26, 0.17, 0.28, 0.22]],
      head: [[ball(0.165, 12, 10), sk], [ball(0.178, 12, 8, 1.75), 0x15110e, 0, 0.01, -0.02, -0.3], [cyl(0.182, 0.182, 0.075, 14), 0xc4281f, 0, 0.075, 0], [ball(0.172, 12, 8), 0x2a2b2c, 0, -0.045, 0.012, 0, 0, 0, 1, 0.72, 1]],
      ua: [[cap(0.078, 0.26), w, 0, -0.18, 0]], fa: [[cap(0.069, 0.245), w, 0, -0.17, 0], [ball(0.075, 8, 8), sk, 0, -0.36, 0]], th: [[cap(0.105, 0.35), d, 0, -0.245, 0]], sh: [[cap(0.092, 0.33), d, 0, -0.235, 0], [box(0.17, 0.13, 0.32), 0x17191a, 0, -0.49, 0.06]], gun: GUN.ak };
    this.im = {}; const n = { tor: N, head: N, ua: 2 * N, fa: 2 * N, th: 2 * N, sh: 2 * N, gun: N }, col = new T.Color(), tint = [0x5b6147, 0x6e5a42, 0x3f4a52, 0x7a6b52, 0x4a4f3a, 0x584a4a];
    for (const k in P) { const m = this.im[k] = new T.InstancedMesh(join(P[k]), mt, n[k]); m.frustumCulled = false; m.castShadow = true; for (let i = 0; i < n[k]; i++) m.setColorAt(i, col.setHex(k === 'tor' || k === 'ua' || k === 'fa' ? tint[(n[k] > N ? i >> 1 : i) % tint.length] : 0xffffff)); G.add(m); }
    const add = (g, c, q, o) => { const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false }), q); m.frustumCulled = false; G.add(m); return m; };
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 30); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,214,120,.9)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 11 : 31, a = i / 16 * 6.2832; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); this.fl = add(new T.PlaneGeometry(1, 1), 0xffffff, 40, 1); this.fl.material.map = new T.CanvasTexture(c); }
    this.tm = add(box(0.035, 0.035, 1), 0xffd27a, 64, 0.9); this.built = true;
  }
  start() { // returns a reason when it cannot run
    if (!this.built) this.build(); if (this.on) this.stop(true); this.on = true; this.t = 0; this.shot = -1; this.left = N; this.li = 0; this.lt = FIRE + 1; this.said = this.out = false; this.G.visible = true; this.free = false; for (const q of [this.mat, ...this.fm]) { q.transparent = false; q.opacity = 1; q.needsUpdate = true; } this.flT = []; this.tr = [];
    /* falling order is shuffled; the times are spread over the minute, the last at END */
    const o = [...Array(N).keys()].sort(() => Math.random() - 0.5); this.men = o.map((ord, i) => { const k = i < N / 2 ? 0 : 1, j = i % 10, X = TRUCK[k].x1, s = k ? -1 : 1, cover = j < 6, cx = cover ? X - 2.6 + j * 1.05 : X + (j < 8 ? -1 : 1) * (5 + (j % 2) * 2.4), cz = cover ? TRUCK[k].z + 1.75 : TRUCK[k].z + 1 + (j % 3) * 1.4;
      const fall = ord === N - 1 ? END : FIRE + 1 + ord * (END - FIRE - 1.6) / (N - 1) + rnd(-0.2, 0.2); return { k, j, s, cx, cz, fall, x: 0, z: 0, y: 0, a: 0, ph: i, vel: 0, out: 7.8 + (j < 2 ? 0.2 : (j - 2) * 0.17), rush: i % 4 === 1 && ord > 6 ? rnd(4, 9) : 0, next: FIRE + rnd(0, 0.7), n: 0, dn: 0, up: !cover || j % 2 === 0, fx: rnd(-0.5, 0.5) }; });
    const L = this.gd.list; for (const g of L) { const i = POST.findIndex(p => p[1] === g.who.name), px = POST[i][0]; g.raid = { path: way(g.x, g.z, px, PZ), post: [px, PZ], next: FIRE + rnd(0, 0.8), n: 0, tgt: null, back: null }; let d = 0, q = [g.x, g.z]; for (const p of g.raid.path) { d += Math.hypot(p[0] - q[0], p[1] - q[1]); q = p; } /* far guards join the run 85 m out, so all six are in place when it starts */ let cut = d - 85; while (cut > 0) { const [X, Z] = g.raid.path[0], l = Math.hypot(X - g.x, Z - g.z); if (l <= cut && g.raid.path.length > 1) { g.x = X; g.z = Z; g.raid.path.shift(); cut -= l; } else { const k = cut / l; g.x += (X - g.x) * k; g.z += (Z - g.z) * k; cut = 0; } } g.raid.sp = Math.max(5, Math.min(d, 85) / 9.5); g.state = 'post'; }
    this.by('Arnold').chat('Two red pickups on the south road! Take cover!', 5); this.v.units[0].evt('Security alert: two pickups with armed intruders on the south road', 'field'); return '';
  }
  by(n) { return this.gd.list.find(g => g.who.name === n); }
  get done() { return this.on && this.left === 0; }
  stop(quiet) { if (!this.on) return; this.on = false; this.G.visible = false; for (const g of this.gd.list) this.home(g); if (!quiet && this.onEnd) this.onEnd(); }
  home(g) { if (!g.raid) return; g.raid = null; g.aim = 0; if (g.state === 'post' || g.state === 'fight') { const p = g.who.walk[g.k]; g.back = way(g.x, g.z, p[0], p[1]); g.state = 'return'; } }
  muzzle(g, out) { return out.set(0, 0, g.who.gun === 'm4' ? 0.66 : 0.8).applyMatrix4(g.gun.matrixWorld); }
  fire(a, b, hit) { if (this.tr.length < 60) { const d = b.clone().sub(a), L = d.length(); this.tr.push({ a: a.clone(), d: d.divideScalar(L), L: hit ? L : L + 14, s: 0 }); } this.flT.push({ p: a.clone(), t: 0.055, r: Math.random() * 6 }); }
  update(ms, run) {
    if (!this.on) return; const v = this.v, dt = run ? Math.min(ms / 1000, 0.25) : 0, t = this.t += dt, p = V(0, 0, 0), q = V(0, 0, 0), M = new T.Matrix4(), S = V(0, 0, 0); if (t > GONE) { this.stop(); return; }
    if (!this.said && t > 5) { this.said = true; const o = this.gd.crew.list[0]; if (o && o.state !== 'away') o.chat('Lock the doors! Let security handle this.', 5); }
    /* trucks */
    this.tk.forEach((m, i) => { const T0 = TRUCK[i], u = cl(t / 7.6, 0, 1), e = 1 - Math.pow(1 - u, 1.9); m.position.set(T0.x0 + (T0.x1 - T0.x0) * e, 0.065 + (u < 1 ? Math.sin(t * 17 + i) * 0.02 : 0), T0.z); m.rotation.z = u < 1 && u > 0.6 ? -0.022 * (u - 0.6) * 2.5 : 0; });
    { const P = this.fg.attributes.position, wd = 0.5 + 0.5 * (1 - cl(t / 7.6, 0, 1)); for (let i = 0; i < P.count; i++) { const d = -P.getX(i); P.setZ(i, Math.sin(d * 3.1 - t * (5 + wd * 5)) * 0.13 * d); } P.needsUpdate = true; this.fg.computeVertexNormals(); }
    /* guards: who to aim at */
    const alive = this.men.filter(m => !m.dn && t > m.out + 0.6), GL = this.gd.list.filter(g => g.state === 'fight');
    for (const g of GL) { const r = g.raid; if (!r.tgt || r.tgt.dn || (r.hold -= dt) < 0) { r.tgt = alive.length ? alive[Math.random() * alive.length | 0] : null; r.hold = rnd(2, 4); } if (t < FIRE - 1.5 || !r.tgt) { g.aim = t < END ? 1 : 0; continue; } g.aim = 1; if (t > r.next && dt) { this.muzzle(g, p); q.set(r.tgt.x + rnd(-1.3, 1.3), rnd(0.5, 1.7), r.tgt.z + rnd(-0.6, 0.6)); this.fire(p, q, false); r.n++; r.next = t + (r.n % 4 ? 0.13 : rnd(0.6, 1.3)); g.kick = 1; } }
    /* intruders */
    const fade = cl((GONE - 0.2 - t) / 1.2, 0, 1); for (const q of [this.mat, ...this.fm]) { if (fade < 1 && !q.transparent) { q.transparent = true; q.needsUpdate = true; } q.opacity = fade; } const R = this.R, I = this.im;
    this.men.forEach((m, i) => {
      const tk = this.tk[m.k].position; let pose = 'aim', wv = 0;
      if (t < m.out) { if (m.j < 2) { m.x = tk.x + m.s * 0.25; m.z = tk.z + (m.j ? 0.42 : -0.42); m.y = 0.32; pose = 'cab'; } else { const c = (m.j - 2) % 4, r = (m.j - 2) / 4 | 0; m.x = tk.x - m.s * (0.85 + c * 0.52); m.z = tk.z + (r ? 0.42 : -0.42); m.y = 0.95 + Math.sin(t * 15 + i) * 0.015; pose = 'ride'; } m.a = m.s * Math.PI / 2; m.x1 = m.x; m.z1 = m.z; m.y1 = m.y; }
      else if (!m.dn) { const u = t - m.out, jump = cl(u / 0.45, 0, 1); let tx = m.cx, tz = m.cz; if (m.rush && t > m.fall - 1.8) { tz = 57 - m.rush; tx = m.cx + m.fx * 6; pose = 'run'; } const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz), sp = 4.6; if (jump < 1) { m.y = m.y1 * (1 - jump) + Math.sin(jump * 3.14) * 0.35 + 0.06; pose = 'run'; } else m.y = 0.06; if (d > 0.12) { wv = 1; m.x += dx / d * Math.min(d, sp * dt); m.z += dz / d * Math.min(d, sp * dt); m.a = turn(m.a, Math.atan2(dx, dz), dt * 9); pose = 'run'; m.ph += dt * 9.5; } else { const g = GL[i % (GL.length || 1)] || { x: 20, z: 43 }; m.a = turn(m.a, Math.atan2(g.x - m.x, g.z - m.z), dt * 6); pose = m.up ? 'aim' : 'kneel'; m.g = g; }
        if (t > m.next && t > FIRE && dt && jump === 1) { const g = GL[Math.random() * GL.length | 0]; if (g) { p.set(m.x + Math.sin(m.a) * 0.9, m.y + (pose === 'kneel' ? 0.88 : 1.28), m.z + Math.cos(m.a) * 0.9); q.set(g.x + rnd(-2.4, 2.4), rnd(0.35, 2.4), PZ + 0.9); this.fire(p, q, q.y < 0.9); } m.n++; m.next = t + (m.n % 3 ? 0.14 : rnd(0.7, 1.7)); }
        if (t >= m.fall) { m.dn = 1e-4; m.fa = m.a; this.left--; if (GL.length) { const g = GL.slice().sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0]; this.muzzle(g, p); this.fire(p, q.set(m.x, m.y + 1, m.z), true); g.kick = 1; } if (this.left === 10) this.by('Sylvester').chat('Ten down! Keep going!', 4); if (!this.left) this.win(); } }
      if (m.dn) { m.dn = Math.min(1, m.dn + dt / 0.65); pose = 'down'; }
      /* pose */
      const f = m.dn ? m.dn * m.dn : 0, s = Math.sin(m.ph), c = Math.cos(m.ph), kn = pose === 'kneel', sit = pose === 'cab', sq = kn ? 0.47 : sit ? 0.55 : pose === 'ride' ? 0.12 : 0; R.r.position.set(m.x, m.y + f * 0.13, m.z); R.r.rotation.set(-f * 1.5, m.a, 0, 'YXZ'); R.tor.position.y = 1.08 - sq; R.tor.rotation.x = pose === 'run' ? 0.2 : pose === 'ride' ? 0.1 : 0.05; R.head.rotation.x = 0; R.lL.h.position.y = R.lR.h.position.y = 1.08 - sq;
      const L = (o, a, b, z) => { o.h.rotation.set(a, 0, z || 0); o.k.rotation.x = b; }; if (f) { L(R.aL, -0.3 * f, -0.2, 0.9 * f); L(R.aR, -0.2 * f, -0.3, -1 * f); L(R.lL, -0.15, 0.25, 0.12); L(R.lR, -0.05, 0.5 * f, -0.14); R.gun.position.set(-0.75, 0.25, -0.08); R.gun.rotation.set(0, 1.9, 1.5); } else { aimArms(R, L); if (pose === 'run' || pose === 'ride') { R.gun.position.set(-0.17, 0.24, 0.38); R.gun.rotation.set(0.45, 1.3, 0, 'YXZ'); L(R.aR, -0.42, -1.35, 0.12); L(R.aL, -0.75, -0.95, -0.5); } if (kn) { L(R.lL, -1.5, 1.5); L(R.lR, 0.02, 1.52); } else if (sit) { L(R.lL, -1.5, 1.3); L(R.lR, -1.5, 1.3); } else if (wv) { L(R.lL, s * 0.85, Math.max(0, -c) * 1.3); L(R.lR, -s * 0.85, Math.max(0, c) * 1.3); } else { L(R.lL, -0.28, 0.22, 0.06); L(R.lR, 0.2, 0.16, -0.06); } }
      R.r.updateMatrixWorld(true); const put = (k, n, o) => I[k].setMatrixAt(n, o.matrixWorld); put('tor', i, R.tor); put('head', i, R.head); put('gun', i, R.gun); put('ua', i * 2, R.aL.h); put('ua', i * 2 + 1, R.aR.h); put('fa', i * 2, R.aL.k); put('fa', i * 2 + 1, R.aR.k); put('th', i * 2, R.lL.h); put('th', i * 2 + 1, R.lR.h); put('sh', i * 2, R.lL.k); put('sh', i * 2 + 1, R.lR.k); }); for (const k in I) I[k].instanceMatrix.needsUpdate = true;
    /* muzzle flashes and tracers */
    this.flT = this.flT.filter(f => (f.t -= dt) > -0.001 || !dt); let n = 0; const Q = v.cam.quaternion.clone(), Z = new T.Quaternion(), ax = V(0, 0, 1); for (const f of this.flT) { if (n >= 40) break; M.compose(f.p, Z.setFromAxisAngle(ax, f.r).premultiply(Q), S.setScalar(0.62)); this.fl.setMatrixAt(n++, M); } this.fl.count = n; this.fl.instanceMatrix.needsUpdate = true;
    n = 0; this.tr = this.tr.filter(b => (b.s += dt * 95) < b.L); for (const b of this.tr) { const l = Math.min(1.8, b.L - b.s, b.s); M.compose(p.copy(b.a).addScaledVector(b.d, b.s), Z.setFromUnitVectors(ax, b.d), S.set(1, 1, Math.max(0.05, l))); this.tm.setMatrixAt(n++, M); } this.tm.count = n; this.tm.instanceMatrix.needsUpdate = true;
    if (dt && t > this.lt && t < END - 3) { this.lt = t + rnd(2.4, 3.4); const g = GL[Math.random() * GL.length | 0]; if (g && !(g.talkT > 0)) g.chat(LINES[this.li++ % LINES.length], 2.2); }
    this.shots(t);
  }
  win() { this.by('Cardo Dalisay').chat('All clear. The plant is secure!', 5); this.v.units[0].evt('Security: all 20 intruders stopped, no guard hurt, plant secure', 'field'); }
  /* camera: a few fixed shots, until the visitor takes over */
  shots(t) { if (this.free || this.out) return; const v = this.v; if (t > END + 0.9) { this.out = true; v.view('site'); return; } const C = v.cam.aspect < 1 ? /* upright phones look along the road */ [[0, [-6, 1, 56], 50, 1.1, 1.25, 1.6], [5.2, [24, 1, 52], 62, 1.15, 1.15, 2.6], [FIRE + 2.5, [12, 1, 54], 30, 1.2, 1.2, 1.4], [FIRE + 6.2, [27, 1, 51], 58, 1.15, 1.12, 1.8]] : [[0, [-6, 1, 56], 46, 0.75, 1.32, 1.6], [5.2, [29, 1, 53], 44, 0.5, 1.2, 2.2], [FIRE + 2.5, [13, 1, 55], 19, Math.PI + 0.75, 1.3, 1.4], [FIRE + 6.2, [30, 1, 51], 44, 0.35, 1.18, 1.8]]; let i = 0; while (i < C.length - 1 && t >= C[i + 1][0]) i++; if (i === this.shot) return; this.shot = i; const [, g, r, th, ph, dur] = C[i]; v.follow = false; const two = Math.PI * 2, now = v.sph.th; const nz = -Math.cos(th) * Math.sin(ph), R = nz > 0.2 ? Math.min(r, (g[2] - 28) / nz) : r; /* stay in front of the turbine hall */ v.goal = { t: V(...g), r: R, th: now + ((((th - now) % two) + two * 1.5) % two) - Math.PI, ph, dur }; }
}
const turn = (a, b, k) => { const e = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + e * Math.min(1, k); };
function aimArms(R, L) { R.gun.position.set(-0.12, 0.6, 0.3); R.gun.rotation.set(0, 0, 0); L(R.aR, -0.2, -2.1, 0.42); L(R.aL, -1.42, -0.12, -0.6); }
/* the way round the buildings between two points on the ground */
function way(x, z, X, Z) { const P = [], north = q => q < -30, L = [[-61, -50], [-61, 47]], E = [[181, -51], [181, 50]]; if (north(z) !== north(Z)) { const w = Math.abs(x + 61) + Math.abs(X + 61) <= Math.abs(x - 181) + Math.abs(X - 181) ? L : E; P.push(...(north(z) ? w : [w[1], w[0]])); } else { const side = q => q < -45 ? L : q > 177 ? E : null, a = side(x), b = side(X); if (a && Math.abs(z) < 46) P.push(a[z < 0 && Z < 0 ? 0 : 1]); if (z > 62 && Z < 50) P.push([-38, 66]); if (Z > 62 && z < 50) P.push([-38, 66]); if (b && Math.abs(Z) < 46 && b !== a) P.push(b[1]); } P.push([X, Z]); return P; }
root.Raid = Raid;
})(self);
