/* Plant finish: weathered surfaces (procedural, no image files), reflections, turbine building and containment interior. */
(function (root) {
'use strict';
const T = THREE;
const NOISE = `
varying vec3 vGP; varying vec3 vGN;
uniform highp sampler3D uNz;
float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/64.,0.).r;}
float gf(vec3 p){return gn(p)*.55+gn(p*2.3+7.)*.3+gn(p*5.1+3.)*.15;}
float seam(float v,float w){float d=abs(fract(v)-.5);return smoothstep(.5-w,.5,d);}
`;
/* mode: metal 0, concrete 1, tread plate 2, cladding 3, welded steel lining 4 */
const BODY = {
  0: `float gA=gf(vGP*.55),gB=gf(vGP*4.);float gS=gn(vec3(vGP.x*2.6,vGP.y*.22,vGP.z*2.6));float gW=1.-abs(vGN.y);
      diffuseColor.rgb*=.80+.30*gA+.12*(gB-.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.52,.44),smoothstep(.62,.9,gS*gW+.22*gB)*.55);gR=.28*(gB-.4)+.22*(gA-.5);`,
  1: `float gA=gf(vGP*vec3(.13,.3,.13)),gB=gf(vGP*2.4),gC=gn(vGP*22.);float gJ=max(seam(vGP.x/6.,.006),seam(vGP.z/6.,.006))*step(.5,vGN.y)+seam(vGP.y/3.,.006)*step(vGN.y,.5);
      diffuseColor.rgb*=.66+.42*gA+.20*(gB-.5)+.10*(gC-.5);diffuseColor.rgb*=1.-.45*gJ;float gO=smoothstep(.66,.8,gf(vGP*.33+11.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.52,.50,.47),gO*.6);gR=-.34*smoothstep(.45,.75,gA)-.2*gO;`,
  2: `vec2 gq=vGP.xz*2.4;vec2 gi=floor(gq);vec2 gc=fract(gq)-.5;if(mod(gi.x+gi.y,2.)>.5)gc=gc.yx;float gD=1.-smoothstep(.05,.11,abs(gc.x)*1.0+max(0.,abs(gc.y)-.24));float gA=gf(vGP*.4),gB=gf(vGP*3.);float gJ=max(seam(vGP.x/2.75,.008),seam(vGP.z/3.,.008));float gK=smoothstep(60.,18.,length(vViewPosition));
      diffuseColor.rgb*=.70+.34*gA+.14*(gB-.5);diffuseColor.rgb*=1.+gK*(.34*gD-.05);diffuseColor.rgb*=1.-.5*gJ;gR=.2*(gB-.5)-.16*gD*gK;`,
  3: `float gh1=abs(vGN.z)>.5?vGP.x:vGP.z;float gr=sin(gh1*7.);float gA=gf(vGP*.3),gS=gn(vec3(vGP.x*1.6,vGP.y*.12,vGP.z*1.6));diffuseColor.rgb*=(.80+.16*gr)*(.74+.4*gA);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.54,.46),smoothstep(.6,.92,gS)*.5);diffuseColor.rgb*=1.-.4*seam(vGP.y/7.,.004);gR=.1*gA;`,
  4: `float ga=atan(vGP.x,vGP.z)*4.5;float gJ=max(seam(vGP.y/3.6,.010),seam(ga+floor(vGP.y/3.6+.5)*.5,.006));float gA=gf(vGP*.35),gB=gf(vGP*3.);diffuseColor.rgb*=.74+.34*gA+.10*(gB-.5);diffuseColor.rgb*=1.-.38*gJ;gR=.25*(gA-.5);`
};
/* value noise held in a small 3D texture: one lookup replaces eight hashes per sample */
const NZ = (() => { const d = new Uint8Array(64 * 64 * 64); let a = 20011; for (let i = 0; i < d.length; i++) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; d[i] = a >>> 24; } const t = new T.Data3DTexture(d, 64, 64, 64); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return { value: t }; })();
function finish(mat, mode) {
  mat.onBeforeCompile = s => {
    s.uniforms.uNz = NZ;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP; varying vec3 vGN;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 gpp=vec4(transformed,1.);vec3 gnn=objectNormal;\n#ifdef USE_INSTANCING\ngpp=instanceMatrix*gpp;gnn=mat3(instanceMatrix)*gnn;\n#endif\n${mode ? 'vGP=(modelMatrix*gpp).xyz;' : 'vGP=gpp.xyz+modelMatrix[3].xyz;'}vGN=normalize(mat3(modelMatrix)*gnn);`);
    if (mode === 4) s.vertexShader = s.vertexShader.replace('vGP=(modelMatrix*gpp).xyz;', 'vGP=gpp.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\nfloat gR=0.;\n' + BODY[mode]).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+gR,.12,1.);');
  };
  mat.customProgramCacheKey = () => 'grit' + mode; return mat;
}
function sign(txt, w, h, bg, fg, sub) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = fg; x.lineWidth = 10; x.strokeRect(14, 14, c.width - 28, c.height - 28); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = c.height * (sub ? 0.42 : 0.55); do { x.font = `700 ${z}px "Segoe UI",system-ui,sans-serif`; z *= 0.94; } while (x.measureText(txt).width > c.width - 90); x.fillText(txt, 512, c.height * (sub ? 0.4 : 0.52)); if (sub) { x.font = `600 ${c.height * 0.2}px "Segoe UI",system-ui,sans-serif`; x.fillText(sub, 512, c.height * 0.76); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.6 })); }

/* reflections: a small synthetic hall with strip lights, prefiltered once */
function reflections(v) {
  const s = new T.Scene(), room = new T.Mesh(new T.BoxGeometry(40, 20, 40), new T.MeshBasicMaterial({ color: 0x2c3438, side: T.BackSide })); s.add(room);
  const add = (w, h, d, c, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); s.add(m); }; add(40, 0.4, 40, 0x3a3d3b, 0, -9.6, 0);
  for (let i = -2; i <= 2; i++) { const m = new T.Mesh(new T.BoxGeometry(2.4, 0.3, 30), new T.MeshBasicMaterial({ color: new T.Color(4.6, 4.3, 3.7) })); m.position.set(i * 7, 9.4, 0); s.add(m); } add(0.4, 7, 40, 0x76838a, -19, 3, 0); add(0.4, 7, 40, 0x4a565c, 19, 3, 0);
  const g = new T.PMREMGenerator(v.r); v.sc.environment = g.fromScene(s, 0.03).texture; g.dispose();
}
function building(v, DK) {
  const H = v.hall = new T.Group(); v.sc.add(H); const F = v.hallNear = new T.Group(); H.add(F); const X0 = -9, X1 = 94, Z = 24, TOP = 33, L = X1 - X0, CX = (X0 + X1) / 2;
  const M = (c, mode, o) => finish(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, metalness: 0.1 }, o)), mode), conc = M(0x7d7f7a, 1, { roughness: 0.86, metalness: 0 }), clad = M(0x8d9ca1, 3, { roughness: 0.62, metalness: 0.2 }), steel = M(0x4d6675, 0, { metalness: 0.45 }), yel = M(0xc98d12, 0, { roughness: 0.5 }), grey = M(0x98a2a6, 0, { metalness: 0.5, roughness: 0.5 }), red = M(0xb3281e, 0), dark = M(0x39464e, 0, { metalness: 0.4 });
  const box = (w, h, d, m, x, y, z, p, sh) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.castShadow = !!sh; k.receiveShadow = true; (p || H).add(k); return k; };
  const pipe = (r, x0, x1, y, z, m, p) => { const k = new T.Mesh(new T.CylinderGeometry(r, r, x1 - x0, 14), m); k.rotation.z = Math.PI / 2; k.position.set((x0 + x1) / 2, y, z); k.receiveShadow = true; (p || H).add(k); };
  /* floor slab with walkway paint */
  box(L, 0.12, 2 * Z, conc, CX, 0.06, 0); const pt = M(0x4f7a68, 1, { roughness: 0.55, metalness: 0 }); box(L, 0.02, 3, pt, CX, 0.14, 19); box(L, 0.02, 2.4, pt, CX, 0.14, -18.5); for (const z of [17.4, 20.6]) box(L, 0.022, 0.12, yel, CX, 0.145, z);
  /* walls: concrete base, clad above. The near wall and roof appear only from inside */
  const wall = (z, p) => { box(L, 7, 0.6, conc, CX, 3.5, z, p); box(L, TOP - 7, 0.3, clad, CX, 7 + (TOP - 7) / 2, z, p); const win = new T.MeshStandardMaterial({ color: 0xcfe0e6, emissive: 0xbfd3da, emissiveIntensity: 0.3, roughness: 0.3 }); for (let x = X0 + 6; x < X1 - 4; x += 11) box(8, 2.6, 0.1, win, x + 1.5, 28.4, z + (z < 0 ? 0.22 : -0.22), p); }; wall(-Z, H); wall(Z, F);
  box(0.6, 7, 2 * Z, conc, X0, 3.5, 0, F); box(0.3, TOP - 7, 2 * Z, clad, X0, 20, 0, F); box(0.3, TOP - 15, 2 * Z, clad, X1, 15 + (TOP - 15) / 2, 0, F); box(0.3, 15, 12, clad, X1, 7.5, -18, F); box(0.3, 15, 17, clad, X1, 7.5, 15.5, F);
  /* portal frames, bracing, crane runway */
  const col = (x, z, p) => { box(0.18, TOP, 1, steel, x - 0.42, TOP / 2, z, p, 1); box(0.18, TOP, 1, steel, x + 0.42, TOP / 2, z, p); box(0.8, TOP, 0.16, steel, x, TOP / 2, z, p); box(1.3, 0.5, 1.6, conc, x, 0.35, z, p); box(0.7, 1, 1.4, steel, x, 24.2, z + (z < 0 ? 0.9 : -0.9), p); };
  for (let x = X0 + 1.5; x <= X1; x += 11) { col(x, -Z + 0.9, H); col(x, Z - 0.9, F); } box(L, 1.2, 0.5, yel, CX, 25.2, -Z + 2.2); box(L, 1.2, 0.5, yel, CX, 25.2, Z - 2.2, F); box(L, 0.16, 0.2, grey, CX, 25.9, -Z + 2.2); box(L, 0.16, 0.2, grey, CX, 25.9, Z - 2.2, F);
  for (let i = 0; i < 9; i += 2) { const x = X0 + 1.5 + i * 11; for (const s of [-1, 1]) { const k = box(0.16, 17.6, 0.16, steel, x + 5.5, 15.5, -Z + 0.9); k.rotation.z = s * 0.676; } }
  /* roof steel and high-bay lights */
  const rf = v.roof = new T.Group(); F.add(rf); box(L, 0.3, 2 * Z, M(0x7b878b, 3), CX, TOP + 3, 0, rf); const lamp = new T.MeshBasicMaterial({ color: 0xfff4dc }), lg = new T.CylinderGeometry(0.55, 0.9, 0.7, 14), lh = [];
  for (let x = X0 + 1.5; x <= X1; x += 11) { box(0.35, 0.35, 2 * Z, steel, x, TOP - 0.2, 0, rf); box(0.35, 0.35, 2 * Z, steel, x, TOP + 2.5, 0, rf); for (let z = -Z + 2; z < Z - 1; z += 4) { const k = box(0.16, 3.7, 0.16, steel, x, TOP + 1.15, z + 2, rf); k.rotation.x = (Math.round((z + Z) / 4) % 2 ? 1 : -1) * 0.95; } for (const z of [-15, -5, 5, 15]) lh.push([x + 5.5, TOP - 1.4, z]); } for (const z of [-15, -5, 5, 15]) box(L, 0.22, 0.22, steel, CX, TOP - 0.6, z, rf);
  const li = new T.InstancedMesh(lg, dark, lh.length), ld = new T.InstancedMesh(new T.CircleGeometry(0.82, 16), lamp, lh.length), m4 = new T.Matrix4(), down = new T.Matrix4().makeRotationX(Math.PI / 2); lh.forEach((p, i) => { m4.makeTranslation(...p); li.setMatrixAt(i, m4); m4.makeTranslation(p[0], p[1] - 0.37, p[2]).multiply(down); ld.setMatrixAt(i, m4); }); rf.add(li, ld);
  /* bridge crane, parked over the generator end */
  const cr = v.crane = new T.Group(); cr.position.set(84, 0, 0); H.add(cr); for (const x of [-1.8, 1.8]) box(0.9, 2, 2 * Z - 5, yel, x, 27, 0, cr, 1); for (const z of [-1, 1]) box(6, 1.2, 1.4, yel, 0, 26.4, z * (Z - 2.4), cr); box(3.6, 1.4, 4, dark, 0, 28.6, -7, cr); for (const x of [-0.5, 0.5]) { const k = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 6, 6), dark); k.position.set(x, 25, -7); cr.add(k); } box(1.3, 1.3, 0.7, yel, 0, 21.6, -7, cr); const hk = new T.Mesh(new T.TorusGeometry(0.5, 0.14, 8, 18, 4.4), dark); hk.position.set(0, 20.4, -7); cr.add(hk); box(2, 2.2, 2, grey, -3, 24.6, Z - 7, cr); const sg = sign('SWL 250 t', 5, 1.3, '#dca11f', '#1d1d1b'); sg.position.set(-2.27, 27, 8); sg.rotation.y = -Math.PI / 2; cr.add(sg);
  /* services on the back wall */
  const tr = (y, z) => { box(L - 6, 0.06, 1, grey, CX, y, z); for (const s of [-0.5, 0.5]) box(L - 6, 0.22, 0.05, grey, CX, y + 0.1, z + s); for (let i = 0; i < 4; i++) pipe(0.07, X0 + 4, X1 - 4, y + 0.12, z - 0.33 + i * 0.22, dark); }; tr(17.4, -Z + 1.9); tr(18.7, -Z + 1.9); pipe(0.42, X0 + 2, X1 - 2, 15.4, -Z + 1.7, M(0xc9cfcf, 0, { metalness: 0.5, roughness: 0.4 })); pipe(0.26, X0 + 2, X1 - 2, 14.2, -Z + 1.6, M(0x2e6da4, 0)); pipe(0.2, X0 + 2, X1 - 2, 13.4, -Z + 1.6, red); pipe(0.16, X0 + 2, X1 - 2, 12.7, -Z + 1.6, M(0x3d8a57, 0));
  for (let x = X0 + 7; x < X1 - 6; x += 22) { const d = new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 9, 20), grey); d.position.set(x + 4, 22.5, -Z + 1.7); H.add(d); }
  for (let i = 0; i < 9; i++) { box(1.9, 2.5, 0.9, M(0xc3cac8, 0), 4 + i * 2, 1.4, -Z + 1.3); box(0.5, 0.3, 0.03, new T.MeshBasicMaterial({ color: i % 4 === 2 ? 0xe2a62b : 0x3ecf7e }), 4 + i * 2, 2.2, -Z + 1.77); } for (const x of [28, 61]) { box(1.1, 1.5, 0.4, red, x, 1.6, -Z + 0.6); box(1.1, 1.5, 0.4, red, x, 1.6, Z - 0.6, F); }
  for (const x of [34, 38, 42]) { const k = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 4.6, 22), M(0xbcc6c8, 0, { metalness: 0.4 })); k.position.set(x, 2.5, -19.6); k.castShadow = true; H.add(k); }
  let s1; v.uSign = []; for (const u of [0, 1]) { const t = `UNIT ${u + 1} TURBINE HALL`, a = sign(t, 20, 2.6, '#1d4e79', '#f3f6f8', DATA.SITE.plateFor(u)); a.position.set(38, 21.6, -Z + 0.35); H.add(a); const b = sign(t, 20, 2.6, '#1d4e79', '#f3f6f8', DATA.SITE.plateFor(u)); b.position.set(42, 21.6, Z - 0.35); b.rotation.y = Math.PI; F.add(b); a.visible = b.visible = !u; v.uSign.push([u, a], [u, b]); } s1 = sign('HEARING PROTECTION REQUIRED', 5, 1.1, '#f2c230', '#1d1d1b'); s1.position.set(8, 9.4, -Z + 0.35); H.add(s1); s1 = sign('CRANE BAY, KEEP CLEAR', 5, 1.1, '#f2c230', '#1d1d1b'); s1.position.set(76, 9.4, -Z + 0.35); H.add(s1); s1 = sign('REACTOR SIDE', 7, 1.5, '#1d4e79', '#f3f6f8'); s1.position.set(X0 + 0.4, 18.5, 15); s1.rotation.y = Math.PI / 2; F.add(s1);
  /* ground floor under the deck: pumps and drains so it is not empty */
  for (let i = 0; i < 6; i++) { const x = 6 + i * 4; const a = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 1.6, 16), i % 2 ? M(0x2f6a80, 0) : dark); a.rotation.z = Math.PI / 2; a.position.set(x, 1, -8); a.castShadow = true; H.add(a); box(2.6, 0.4, 1.6, conc, x, 0.3, -8); }
  v.hl = []; for (const x of [12, 42, 72]) { const p = new T.PointLight(0xffdfb4, 420, 80, 1.7); p.position.set(x, 28, 6); H.add(p); v.hl.push(p); }
}
function inner(v) { // containment fittings, in the nuclear group
  const G = v.nuc, M = (c, m, o) => finish(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0.3 }, o)), m), yel = M(0xdca11f, 0), st = M(0x7f909a, 0), cut = [Math.PI * 0.76, Math.PI * 1.04], conc = M(0x7f817b, 1, { roughness: 0.9, metalness: 0, side: T.DoubleSide }); const S = v.liner = new T.Group(); G.add(S);
  const lat = (p, m) => { const k = new T.Mesh(new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), 48, cut[0], cut[1]), m); k.receiveShadow = true; S.add(k); return k; }; const sd = M(0x7f909a, 0, { side: T.DoubleSide }); for (const y of [8.4, 15.6, 22.8]) lat([[16.1, y], [15.7, y], [15.7, y + 0.4], [16.1, y + 0.4]], sd); lat([[16.1, 28.4], [14.9, 28.4], [14.9, 29.2], [16.1, 29.2]], M(0xdca11f, 0, { side: T.DoubleSide })); lat([[14.6, 1.2], [14.6, 7.6], [15.3, 7.6], [15.3, 1.2]], conc);
  /* polar crane */
  const cr = new T.Group(); cr.position.y = 30; cr.rotation.y = -0.75; S.add(cr); for (const z of [-1.7, 1.7]) { const k = new T.Mesh(new T.BoxGeometry(29, 1.6, 0.7), yel); k.position.z = z; k.castShadow = true; cr.add(k); } const tl = new T.Mesh(new T.BoxGeometry(3, 1.2, 4), st); tl.position.set(-7, 1.2, 0); cr.add(tl); const rp = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 4, 6), st); rp.position.set(-7, -2, 0); cr.add(rp); const hb = new T.Mesh(new T.BoxGeometry(1, 0.9, 0.7), yel); hb.position.set(-7, -4.2, 0); cr.add(hb);
  /* lights along the crane rail, stairs, ducts */
  const lm = new T.MeshBasicMaterial({ color: 0xfff1d4 }); for (let i = 0; i < 9; i++) { const a = cut[0] + 0.25 + i * 0.34, k = new T.Mesh(new T.BoxGeometry(1.5, 0.22, 0.4), lm); k.position.set(Math.sin(a) * 15.2, 27.6, Math.cos(a) * 15.2); k.rotation.y = a; S.add(k); } for (const a of [2.9, 4.6]) { const k = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 24, 18), M(0xb8c2c5, 0, { metalness: 0.5 })); k.position.set(Math.sin(a) * 14.6, 14, Math.cos(a) * 14.6); k.castShadow = true; S.add(k); }
  const p = new T.PointLight(0xffe2b8, 260, 50, 1.7); p.position.set(6, 25, 6); S.add(p);
}
root.Realism = { sign, finish, reflections, building, inner };
})(self);
