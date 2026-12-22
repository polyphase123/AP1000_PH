/* Security guards on patrol outside the buildings. They only fire in the raid scene, see raid.js. */
(function (root) {
'use strict';
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), SC = 0.76, WALK = 1.7, RUN = 6;
/* walk: corners of the patrol, all on open ground */
const GUARDS = [
  { name: 'Arnold', gun: 'ak', arm: 'AK-47', post: 'Front apron', walk: [[-30, 50.5], [88, 50.5]], lines: ['Front apron is clear.', 'Nobody parks on the fire lane. Nobody.', 'I count the hydrants every round.'] },
  { name: 'Sylvester', gun: 'lmg', arm: 'Light machine gun', post: 'South road', walk: [[-60, 64], [150, 64]], lines: ['South road, all quiet.', 'This thing is heavy. Can we get a guard house?', 'A goat got past the gate again.'] },
  { name: 'Chuck', gun: 'm16', arm: 'Armalite M16', post: 'North road', at: 0.06, walk: [[-55, -53.5], [160, -53.5]], lines: ['North road clear. The hills look nice today.', 'I walked twelve kilometres this shift.', 'Fence checked twice.'] },
  { name: 'Van Damme', gun: 'shot', arm: 'Shotgun', post: 'Containment side', walk: [[-64, -44], [-64, 46]], lines: ['Containment side secure.', 'Stretching is part of the job.', 'Badge first, then we talk.'] },
  { name: 'Robin', gun: 'ak', arm: 'AK-47', post: 'Substation fence', walk: [[181, -46], [181, 50], [100, 50], [181, 50]], lines: ['Substation fence is intact.', 'Keep away from the 500 kV side, please.', 'My radio picks up the Jollibee drive-through.'] },
  { name: 'Cardo Dalisay', gun: 'm4', arm: 'Armalite M4', post: 'Sea wall and intake', walk: [[2, 72], [2, 152], [62, 152], [62, 72]], lines: ['Sea wall and intake, all secure.', 'Sir, may I see your ID?', 'I will take the night shift too. No problem.'] }];

/* join all the small parts of a limb into one mesh, so six guards cost very little to draw */
function join(parts) { const P = [], N = [], C = [], m = new T.Matrix4(), c = new T.Color(); for (const [g0, col, x, y, z, rx, ry, rz, sx, sy, sz] of parts) { const g = (g0.index ? g0.toNonIndexed() : g0.clone()); m.compose(V(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), V(sx || 1, sy || 1, sz || 1)); g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal; c.setHex(col); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); } } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return o; }
const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n) => new T.CylinderGeometry(a, b, h, n || 8), cap = (r, l) => new T.CapsuleGeometry(r, l, 3, 10), ball = (r, a, b, t) => new T.SphereGeometry(r, a || 12, b || 10, 0, 6.3, 0, t || 3.1416);
const K = 0x1b1e20, W = 0x7a4a26, G = 0x3a3f42;
/* the barrel points along +z; the grip is at the origin */
const GUN = {
  ak: [[box(0.05, 0.085, 0.34), G, 0, 0.03, 0.05], [box(0.045, 0.11, 0.3), W, 0, -0.01, -0.27, 0.12], [box(0.055, 0.06, 0.24), W, 0, 0.03, 0.33], [cyl(0.013, 0.013, 0.36), K, 0, 0.035, 0.6, 1.571], [cyl(0.011, 0.011, 0.24), K, 0, 0.075, 0.36, 1.571], [box(0.035, 0.13, 0.06), K, 0, -0.08, 0.13, -0.25], [box(0.035, 0.11, 0.055), K, 0, -0.18, 0.18, -0.6], [box(0.035, 0.1, 0.045), W, 0, -0.06, -0.06, 0.3], [box(0.012, 0.06, 0.014), K, 0, 0.075, 0.72]],
  m16: [[box(0.05, 0.09, 0.34), K, 0, 0.03, 0.05], [box(0.045, 0.13, 0.28), K, 0, 0, -0.26], [cyl(0.036, 0.03, 0.32, 10), K, 0, 0.035, 0.38, 1.571], [cyl(0.012, 0.012, 0.34), G, 0, 0.035, 0.7, 1.571], [box(0.028, 0.03, 0.2), K, 0, 0.12, 0.05], [box(0.028, 0.06, 0.03), K, 0, 0.09, 0.13], [box(0.028, 0.06, 0.03), K, 0, 0.09, -0.03], [box(0.036, 0.17, 0.065), G, 0, -0.09, 0.13, -0.08], [box(0.035, 0.1, 0.045), K, 0, -0.06, -0.06, 0.3], [box(0.014, 0.07, 0.03), K, 0, 0.08, 0.56]],
  m4: [[box(0.05, 0.085, 0.3), K, 0, 0.03, 0.05], [box(0.04, 0.1, 0.13), K, 0, 0.005, -0.27], [cyl(0.016, 0.016, 0.16), G, 0, 0.03, -0.14, 1.571], [box(0.058, 0.06, 0.24), K, 0, 0.035, 0.32], [cyl(0.012, 0.012, 0.2), G, 0, 0.035, 0.53, 1.571], [cyl(0.024, 0.024, 0.12, 10), K, 0, 0.105, 0.06, 1.571], [box(0.036, 0.17, 0.065), G, 0, -0.09, 0.13, -0.08], [box(0.035, 0.1, 0.045), K, 0, -0.06, -0.06, 0.3]],
  lmg: [[box(0.075, 0.11, 0.42), G, 0, 0.03, 0.06], [box(0.055, 0.13, 0.26), K, 0, 0, -0.28], [box(0.06, 0.05, 0.22), K, 0, 0, 0.36], [cyl(0.019, 0.019, 0.56), K, 0, 0.045, 0.62, 1.571], [box(0.13, 0.15, 0.12), 0x4b5330, 0.04, -0.09, 0.12], [box(0.03, 0.04, 0.2), K, 0, 0.12, 0.2], [cyl(0.008, 0.008, 0.26), K, 0.03, 0.0, 0.72, 1.35], [cyl(0.008, 0.008, 0.26), K, -0.03, 0.0, 0.72, 1.35], [box(0.035, 0.1, 0.045), K, 0, -0.06, -0.06, 0.3]],
  shot: [[box(0.045, 0.085, 0.26), G, 0, 0.03, 0.04], [box(0.045, 0.12, 0.3), W, 0, -0.02, -0.26, 0.14], [cyl(0.016, 0.016, 0.62), K, 0, 0.05, 0.46, 1.571], [cyl(0.014, 0.014, 0.5), K, 0, 0.015, 0.42, 1.571], [cyl(0.028, 0.028, 0.18, 10), W, 0, 0.015, 0.38, 1.571]]
};
class Guard {
  constructor(v, crew, who, i, mat) {
    Object.assign(this, { v, who, i, x: who.walk[0][0] + (who.walk[1][0] - who.walk[0][0]) * (who.at || 0.45), z: who.walk[0][1] + (who.walk[1][1] - who.walk[0][1]) * (who.at || 0.45), k: 1, a: 0, vel: 0, ph: i, t: 0, state: 'walk', talkT: 0, li: i, area: 'deck', mode: 'round', inWC: false });
    this.crew = { list: { length: i }, get bubs() { return crew.bubs; }, get clds() { return crew.clds; }, active: null }; this.hk = { changed() {} };
    const g = this.g = new T.Group(), skin = 0xb98560, sh = 0x2c3a47, pt = 0x232b33, vest = 0x14181b, mk = (parts, par, x, y, z) => { const m = new T.Mesh(join(parts), mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; par.add(m); return m; };
    const tor = this.tor = new T.Group(); tor.position.y = 1.08; g.add(tor);
    mk([[cap(0.25, 0.42), sh, 0, 0.42, 0, 0, 0, 0, 1, 1, 0.72], [box(0.5, 0.46, 0.4), vest, 0, 0.4, 0], [box(0.46, 0.2, 0.32), pt, 0, 0.04, 0], [box(0.5, 0.07, 0.36), 0x0e1012, 0, 0.1, 0], [box(0.1, 0.15, 0.08), 0x20262a, -0.14, 0.3, 0.22], [box(0.1, 0.15, 0.08), 0x20262a, 0, 0.3, 0.22], [box(0.1, 0.15, 0.08), 0x20262a, 0.14, 0.3, 0.22], [box(0.07, 0.1, 0.02), 0xd8b23c, 0.13, 0.52, 0.205], [box(0.07, 0.16, 0.05), 0x0e1012, 0.28, 0.12, 0], [cyl(0.007, 0.007, 0.14, 6), 0x0e1012, 0.3, 0.26, 0]], tor);
    const s = Realism.sign('SECURITY', 0.42, 0.13, '#14181b', '#ffffff'); s.position.set(0, 0.5, -0.205); s.rotation.y = Math.PI; tor.add(s);
    this.head = new T.Group(); this.head.position.y = 0.98; tor.add(this.head); mk([[ball(0.165, 14, 12), skin], [ball(0.178, 14, 10, 1.75), 0x15110e, 0, 0.01, -0.02, -0.3], [ball(0.192, 14, 8, 1.6), vest, 0, 0.045, 0], [box(0.24, 0.02, 0.16), vest, 0, 0.07, 0.21], [box(0.25, 0.055, 0.05), 0x0b0d0e, 0, 0.015, 0.145], [box(0.05, 0.04, 0.01), 0xd8b23c, 0, 0.13, 0.17]], this.head);
    const limb = (x, y, par, l, r, c, end) => { const h = new T.Group(); h.position.set(x, y, 0); par.add(h); mk([[cap(r, l * 0.36), c, 0, -l * 0.25, 0]], h); const k = new T.Group(); k.position.y = -l * 0.5; h.add(k); mk([[cap(r * 0.88, l * 0.34), c, 0, -l * 0.24, 0], end], k); return { h, k }; };
    this.aL = limb(0.33, 0.68, tor, 0.72, 0.078, sh, [ball(0.075, 8, 8), 0x0e1012, 0, -0.36, 0]); this.aR = limb(-0.33, 0.68, tor, 0.72, 0.078, sh, [ball(0.075, 8, 8), 0x0e1012, 0, -0.36, 0]); this.lL = limb(0.13, 1.08, g, 0.98, 0.105, pt, [box(0.17, 0.13, 0.32), 0x0e1012, 0, -0.49, 0.06]); this.lR = limb(-0.13, 1.08, g, 0.98, 0.105, pt, [box(0.17, 0.13, 0.32), 0x0e1012, 0, -0.49, 0.06]);
    /* carried across the chest, muzzle down and to the side */
    const r = this.gun = mk(GUN[who.gun], tor, -0.19, 0.2, 0.4); r.rotation.order = 'YXZ'; r.rotation.set(0.5, 1.32, 0); mk([[box(0.05, 0.62, 0.02), 0x0e1012, 0.02, 0.47, 0.215, 0, 0, 0.62]], tor);
    const h = this.hitM = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 2.5, 8), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); h.position.y = 1.2; h.layers.set(1); h.userData.eq = 'GRD:' + i; h.userData.tip = who.name + ', security guard. ' + who.arm; g.add(h); v.pick.push(h);
    g.scale.setScalar(SC); g.userData.keep = true; v.tur.add(g); this.bubble(); this.nm.textContent = who.name; for (const e of [this.bub, this.cld]) e.onclick = () => v.onPick('GRD:' + i); this.bub.classList.add('grd');
  }
  talk() { this.chat(this.who.lines[this.li++ % this.who.lines.length]); if (this.state === 'walk') { this.state = 'pause'; this.t = 4.5; } }
  update(ms, run, hz, gy) {
    const dt = run ? Math.min(ms / 1000, 0.1) : 0; if (this.talkT > 0 && (this.talkT -= dt) <= 0) this.ctxt = '';
    const wet = hz && !hz.over && (hz.k === 'ts' || hz.k === 'ty'), low = hz && !hz.over && ((hz.k === 'eq' && hz.t < 25) || (hz.k === 'bl' && hz.t < 30));
    if (wet && this.state !== 'safe' && this.state !== 'flee') { this.state = 'flee'; if (this.i % 2 === 0) this.chat(hz.k === 'ts' ? 'Tsunami! Everybody up, now!' : 'Typhoon! Get inside!'); }
    if (!wet && (this.state === 'safe' || this.state === 'flee')) { this.state = 'walk'; if (this.i === 5) this.chat('All clear. Back to our posts.'); }
    if (low && this.state !== 'duck' && !wet) { this.state = 'duck'; if (this.i === 1) this.chat('Down! Drop and cover!'); } if (!low && this.state === 'duck') { this.state = 'pause'; this.t = 2; }
    let tx = null, tz, sp = WALK; if (this.state === 'flee') { tx = -5; tz = this.z < -20 ? -26 : 27; sp = RUN; if (Math.hypot(tx - this.x, tz - this.z) < 3 || hz.t > 29) this.state = 'safe'; } else if (this.state === 'walk') { [tx, tz] = this.who.walk[this.k]; if (Math.hypot(tx - this.x, tz - this.z) < 1) { this.k = (this.k + 1) % this.who.walk.length; this.state = 'pause'; this.t = rnd(3, 7); tx = null; } } else if (this.state === 'pause' && (this.t -= dt) <= 0) this.state = 'walk';
    const pth = this.state === 'post' ? this.raid.path : this.state === 'return' ? this.back : null; if (pth) { if (pth.length) { [tx, tz] = pth[0]; sp = this.state === 'post' ? this.raid.sp : 3.4; if (Math.hypot(tx - this.x, tz - this.z) < (pth.length > 1 ? 1.2 : 0.25)) { pth.shift(); tx = null; } } else this.state = this.state === 'post' ? 'fight' : 'walk'; }
    if (this.state === 'fight') { const q = this.raid.tgt, w = q ? Math.atan2(q.x - this.x, q.z - this.z) : 0, e = Math.atan2(Math.sin(w - this.a), Math.cos(w - this.a)); this.a += e * Math.min(1, dt * 7); }
    let go = 0; if (tx !== null) { const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz) || 1, w = Math.atan2(dx, dz); let e = w - this.a; e = Math.atan2(Math.sin(e), Math.cos(e)); this.a += e * Math.min(1, dt * 5); if (Math.abs(e) < 0.9) { go = sp; this.x += dx / d * sp * dt; this.z += dz / d * sp * dt; } }
    this.vel += (go - this.vel) * Math.min(1, dt * 8); this.ph += this.vel * dt * (this.vel > 3 ? 1.9 : 3.4); this.pose2(dt);
    this.wx = this.x; this.wz = this.z; this.wy = gy(this.x, this.z); this.g.position.set(this.x, this.wy, this.z); this.g.rotation.y = this.a; this.g.visible = this.v.opt.ops && this.state !== 'safe'; const st = this.state; if (st === 'safe' || this.hidden()) this.state = 'away'; this.placeBubble(); this.state = st;
  }
  /* the name tag stays off when the turbine hall wall is in the way */
  hidden() { const c = this.v.cam.position; if (this.v.ins) return true; if (!this.v.opt.hall || (c.z + 23.5) * (this.z + 23.5) > 0) return false; const u = (-23.5 - c.z) / (this.z - c.z), x = c.x + (this.x - c.x) * u, y = c.y + (1.5 - c.y) * u; return x > -9 && x < 94 && y < 32; }
  pose2(dt) {
    const w = Math.min(1, this.vel / WALK), f = this.vel > 3 ? 1.35 : 1, s = Math.sin(this.ph), c = Math.cos(this.ph), t = performance.now() / 1000, k = Math.min(1, dt * 12), L = (o, p, q) => { o[p] += (q - o[p]) * k; }, dk = this.state === 'duck', ft = this.state === 'fight', am = this.am = (this.am || 0) + ((ft && this.aim ? 1 : 0) - (this.am || 0)) * Math.min(1, dt * 8), kn = ft && this.i % 2 === 0; this.kick = Math.max(0, (this.kick || 0) - dt * 9);
    const set = (o, a, b, z) => { L(o.h.rotation, 'x', a); L(o.k.rotation, 'x', b); if (z !== undefined) L(o.h.rotation, 'z', z); };
    if (ft && this.aim) { set(this.aR, -0.2, -2.1, 0.42); set(this.aL, -1.42, -0.12, -0.6); } else { set(this.aR, -0.42 + s * 0.05 * w, -1.35, 0.12); set(this.aL, -0.75 - s * 0.05 * w, -0.95, -0.5); } { const g = this.gun, m = (a, b) => a + (b - a) * am; g.position.set(m(-0.19, -0.12), m(0.2, 0.6), m(0.4, 0.3) - this.kick * 0.05 * am); g.rotation.set(m(0.5, 0), m(1.32, 0), 0, 'YXZ'); } if (kn) { set(this.lL, -1.5, 1.5); set(this.lR, 0.02, 1.52); } else if (ft && w < 0.2) { set(this.lL, -0.28, 0.22); set(this.lR, 0.2, 0.16); } else if (dk) { set(this.lL, -1.45, 2.3); set(this.lR, -0.5, 2); } else { set(this.lL, s * 0.6 * w * f, Math.max(0, -c) * 0.95 * w * f); set(this.lR, -s * 0.6 * w * f, Math.max(0, c) * 0.95 * w * f); }
    L(this.tor.rotation, 'x', dk ? 0.7 : this.vel > 3 ? 0.18 : 0.03); L(this.head.rotation, 'x', dk ? 0.3 : 0); L(this.head.rotation, 'y', this.state === 'pause' ? Math.sin(t * 0.9 + this.i) * 0.8 : 0); this.sq = (this.sq || 0) + ((dk ? 0.5 : kn ? 0.47 : 0) - (this.sq || 0)) * Math.min(1, dt * 7); this.tor.position.y = 1.08 - this.sq + Math.abs(s) * 0.03 * w; this.lL.h.position.y = this.lR.h.position.y = 1.08 - this.sq;
  }
  get status() { return { safe: 'Sheltering inside', flee: 'Running for the stairs', duck: 'Taking cover', pause: 'Looking around', walk: 'On patrol', post: 'Running to his post', fight: 'Defending the plant', return: 'Back to patrol' }[this.state]; }
}
for (const k of ['bubble', 'placeBubble', 'chat']) Guard.prototype[k] = Operator.prototype[k];
class Guards {
  constructor(v, crew) { this.v = v; this.crew = crew; this.watch = -1; this.tk = 14; const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 }); this.list = GUARDS.map((w, i) => new Guard(v, crew, w, i, m)); this.raid = root.Raid ? new Raid(v, this) : null; this.gy = (x, z) => (x > -63 && x < 187 && Math.abs(z) < 48) || Math.abs(Math.abs(z + 1) - 59) < 4.5 ? 0.065 : 0; }
  see(i) { const g = this.list[i], v = this.v; if (!g) return ''; if (g.state === 'safe') return g.who.name + ' is sheltering inside until the storm water is gone.'; v.follow = false; v.goal = { t: V(g.x, 1.1, g.z), r: 11, th: g.a + 0.6, ph: 1.32, dur: 1.4 }; this.watch = i; this.hold = 1.6; this.lt = [g.x, g.z]; g.talk(); return ''; }
  update(ms, run) {
    const p = this.v.units[0]; for (const g of this.list) g.update(ms, run, p.hz, this.gy);
    if (this.watch >= 0) { const v = this.v, g = this.list[this.watch]; this.hold -= ms / 1000; if (v.follow || v.opt.focus !== 'all' || g.state === 'safe' || (this.hold <= 0 && v.goal)) this.watch = -1; else if (this.hold <= 0) { v.tgt.x += g.x - this.lt[0]; v.tgt.z += g.z - this.lt[1]; } else if (v.goal) { v.goal.t.set(g.x, 1.1, g.z); } this.lt = [g.x, g.z]; }
    if (run && (this.tk -= ms / 1000) <= 0) { this.tk = rnd(11, 19); if ((p.hz && !p.hz.over) || (this.raid && this.raid.on)) return; const L = this.list.filter(g => g.shown && !(g.talkT > 0)); if (L.length) L[Math.random() * L.length | 0].talk(); }
  }
}
root.GuardKit = { join, box, cyl, cap, ball, GUN, SC }; root.Guards = Guards; root.GUARDS = GUARDS;
})(self);
