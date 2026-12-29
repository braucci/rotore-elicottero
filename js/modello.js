/* modello.js — corpi 3D con materiali fisici (three.js): testa del rotore ed elicottero.
   1 unità = 0,667 m: il raggio del rotore (5 m) vale 7,5 unità. Nelle viste ravvicinate la testa
   è ingrandita rispetto alla fusoliera e le pale sono accorciate, per leggerle bene in classe. */
(function () {
  'use strict';
  const T = THREE, PI = Math.PI, rad = PI / 180;
  const M = window.M = {};
  M.COL = { coll: 0x0b8a5f, cicl: 0x6d35d9, vel: 0xd98200, ink: 0x15181d, aria: 0x1c6f9c };
  const LUCE = new T.Color(0xffc400), VELO = new T.Color(0xe3e7ea);

  /* ---------- materiali: [colore, metallo, ruvidezza, altro] ---------- */
  const MAT = M.MAT = {
    acciaio: [0xc6cacf, 1, .28], scuro: [0x7b8188, 1, .4], brunito: [0x2f3338, .85, .48], allum: [0xdde0e3, 1, .34], fusione: [0x9ea4aa, .9, .58],
    cromo: [0xffffff, 1, .04], bronzo: [0xc48f35, 1, .27], gomma: [0x141516, 0, .92], plast: [0x23262a, 0, .55], anod: [0x2a3550, .9, .35],
    vernice: [0xffffff, 0, .34, { clearcoat: .7, clearcoatRoughness: .12, envMapIntensity: .55 }], giallo: [0xeea300, 0, .34, { clearcoat: .7, clearcoatRoughness: .12, envMapIntensity: .55 }],
    bianco: [0xececea, 0, .34, { clearcoat: .7, clearcoatRoughness: .12, envMapIntensity: .55 }], rosso: [0xcf2418, 0, .35, { clearcoat: .8 }], verde: [0x18a04a, 0, .35],
    fodera: [0x5b6067, 0, .9, { side: T.BackSide }], interno: [0x4c5158, 0, .88], moquette: [0x30343a, 0, 1],
    vetro: [0x7fb0c8, 0, .03, { transparent: true, opacity: .26, depthWrite: false, envMapIntensity: 2 }],
    pala: [0xffffff, .25, .42], tuta: [0xd9590f, 0, .88], tutaS: [0xa8420a, 0, .9], labbra: [0x9c5a4c, 0, .6], pelle: [0xd6a081, 0, .62], casco: [0xf1f1ee, 0, .16, { clearcoat: 1, clearcoatRoughness: .08 }],
    visiera: [0x0b0d11, .3, .04, { clearcoat: 1 }], guanto: [0x1c1d1f, 0, .7], stivale: [0x18191b, 0, .5], cinghia: [0x8b8f95, 0, .8], tessuto: [0x353a41, 0, .96],
    coll: [0x0b8a5f, .2, .38], cicl: [0x6d35d9, .2, .38], luceR: [0xff2a1a, 0, .3, { emissive: 0xff1a0a, emissiveIntensity: 1.6 }], luceV: [0x1dff6a, 0, .3, { emissive: 0x10e050, emissiveIntensity: 1.6 }],
    cemento: [0xa9adb0, 0, .95], lamiera: [0xb9c0c6, .7, .5], tetto: [0x8c3b2e, 0, .8], legno: [0x6b4a2f, 0, .9]
  };
  const crea = n => { const [c, me, ro, ex] = MAT[n]; return new (ex && ex.clearcoat ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)(Object.assign({ color: c, metalness: me, roughness: ro }, ex)); };
  M.crea = crea;

  /* ---------- corpo rigido: più pezzi fusi in una mesh per materiale ---------- */
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  class Corpo {
    constructor(nome) { this.nome = nome; this.g = new T.Group(); this.g.name = nome; this.per = {}; this.mats = []; this.mesh = []; this.h = 0; this.d = 0; this.hT = 0; this.dT = 0; }
    add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
      _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s));
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(_m);
      if (_m.determinant() < 0) for (const k of ['position', 'normal', 'color']) { const at = g.attributes[k]; if (!at) continue; const a = at.array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } }
      (this.per[mat] = this.per[mat] || []).push({ P: g.attributes.position.array, N: g.attributes.normal.array, C: g.attributes.color ? g.attributes.color.array : null });
      return this;
    }
    chiudi(opz = {}) {
      const unisci = (l, k) => { const n = l.reduce((s, o) => s + o.P.length, 0), a = new Float32Array(n).fill(1); let i = 0; for (const o of l) { if (o[k]) a.set(o[k], i); i += o.P.length; } return a; };
      for (const m in this.per) {
        const l = this.per[m], g = new T.BufferGeometry(), mat = crea(m);
        g.setAttribute('position', new T.BufferAttribute(unisci(l, 'P'), 3)); g.setAttribute('normal', new T.BufferAttribute(unisci(l, 'N'), 3));
        if (l.some(o => o.C)) { g.setAttribute('color', new T.BufferAttribute(unisci(l, 'C'), 3)); mat.vertexColors = true; }
        const me = new T.Mesh(g, mat); me.castShadow = !mat.transparent && opz.ombra !== false; me.receiveShadow = !mat.transparent; me.frustumCulled = false; if (mat.transparent) me.renderOrder = 3; this.g.add(me);
        this.mesh.push(me); this.mats.push({ mat, base: mat.color.clone(), met: mat.metalness, rou: mat.roughness, op: mat.opacity, tr: mat.transparent, em: mat.emissive.clone(), ei: mat.emissiveIntensity });
      }
      this.per = null; return this;
    }
    /* h: evidenziato (giallo); d: velato (quasi trasparente, per vedere dentro o dietro) */
    tinta(h, d) {
      if (h === this.h && d === this.d) return; this.h = h; this.d = d;
      this.mats.forEach((o, i) => {
        const m = o.mat; m.color.copy(o.base).lerp(LUCE, h * .82).lerp(VELO, d * .8);
        if (h > 0) { m.emissive.copy(LUCE).multiplyScalar(h * .38); m.emissiveIntensity = 1; } else { m.emissive.copy(o.em); m.emissiveIntensity = o.ei; }
        m.metalness = o.met * (1 - d) * (1 - h * .55); m.roughness = o.rou + (.85 - o.rou) * d;
        const op = o.op * (1 - d * .8), tr = o.tr || op < .995; m.opacity = op; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } /* lo shader opaco ignora l'opacità: va ricompilato */ m.depthWrite = !o.tr && op > .45; this.mesh[i].castShadow = !o.tr && d < .5;
      });
    }
    verso(k) { const h = this.h + (this.hT - this.h) * k, d = this.d + (this.dT - this.d) * k; this.tinta(Math.abs(h - this.hT) < .004 ? this.hT : h, Math.abs(d - this.dT) < .004 ? this.dT : d); }
  }
  M.Corpo = Corpo;

  /* ---------- geometrie di servizio ---------- */
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const cil = (r1, r2, h, n = 28, ap = false) => new T.CylinderGeometry(r1, r2, h, n, 1, ap);
  const sfe = (r, a = 24, b = 16) => new T.SphereGeometry(r, a, b);
  const tor = (r, t, a = 10, b = 44, arc = 2 * PI) => new T.TorusGeometry(r, t, a, b, arc);
  const dritta = (g, forza) => { // se il volume con segno è negativo la superficie è rovesciata
    const P = g.attributes.position, I = g.index.array; let v = 0; if (forza == null) for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; v += P.getX(a) * (P.getY(b) * P.getZ(c) - P.getZ(b) * P.getY(c)) - P.getY(a) * (P.getX(b) * P.getZ(c) - P.getZ(b) * P.getX(c)) + P.getZ(a) * (P.getX(b) * P.getY(c) - P.getY(b) * P.getX(c)); }
    g.capovolta = forza != null ? forza : v < 0; if (g.capovolta) { for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } const N = g.attributes.normal.array; for (let i = 0; i < N.length; i++) N[i] = -N[i]; } return g;
  };
  const lathe = (pts, n = 56) => dritta(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n));
  const tubo = (pts, r, n = 28, seg = 10, chiuso = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), chiuso, 'catmullrom', chiuso ? .05 : .5), n, r, seg, chiuso);
  const lastra = (pts, sp, fori = [], smusso = 0) => { // profilo nel piano xy, estruso lungo z e centrato
    const s = new T.Shape(pts.map(p => new T.Vector2(...p)));
    for (const [x, y, r] of fori) { const h = new T.Path(); h.absarc(x, y, r, 0, 2 * PI, true); s.holes.push(h); }
    const g = new T.ExtrudeGeometry(s, { depth: sp - 2 * smusso, bevelEnabled: smusso > 0, bevelSize: smusso, bevelThickness: smusso, bevelSegments: 2, curveSegments: 12 }); g.translate(0, 0, -sp / 2 + smusso); return g;
  };
  /* blocco con gli spigoli arrotondati (cuscini, scatole) */
  const arro = (w, h, d, r) => { r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3); const q = Math.min(r, d / 2 - .001) * .6, rr = Math.max(r - q, 1e-3), s = new T.Shape(), a = w / 2 - q - rr, b = h / 2 - q - rr; s.absarc(a, b, rr, 0, PI / 2); s.absarc(-a, b, rr, PI / 2, PI); s.absarc(-a, -b, rr, PI, 1.5 * PI); s.absarc(a, -b, rr, 1.5 * PI, 2 * PI); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * q, bevelEnabled: true, bevelSize: q, bevelThickness: q, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -d / 2 + q); return g; };
  /* arto o tronco: anelli ellittici [y, rx, rz, cx, cz] lungo y, chiusi alle estremità */
  const arto = (st, n = 18) => {
    const P = [], I = [], N0 = st.length; for (const [y, rx, rz, cx = 0, cz = 0] of st) for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI; P.push(cx + rx * Math.cos(a), y, cz + rz * Math.sin(a)); }
    for (let i = 0; i < N0 - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const Nn = g.attributes.normal; for (let i = 0; i < N0; i++) { const a = i * (n + 1), b = a + n, x = Nn.getX(a) + Nn.getX(b), y = Nn.getY(a) + Nn.getY(b), z = Nn.getZ(a) + Nn.getZ(b), l = Math.hypot(x, y, z) || 1; Nn.setXYZ(a, x / l, y / l, z / l); Nn.setXYZ(b, x / l, y / l, z / l); }
    return dritta(g);
  };
  M.geo = { box, cil, sfe, tor, lathe, tubo, lastra, arro, arto };

  /* orienta un corpo costruito lungo +y (da 0 a L) fra i punti A e B */
  const UP = new T.Vector3(0, 1, 0), _d = new T.Vector3();
  M.tra = (g, A, B, L) => { _d.copy(B).sub(A); const l = _d.length() || 1e-6; g.position.copy(A); g.quaternion.setFromUnitVectors(UP, _d.divideScalar(l)); g.scale.y = L ? l / L : 1; };
  /* ginocchio (o gomito) di un compasso a due bracci, verso la direzione 'fuori' */
  M.ginocchio = (A, B, l1, l2, fuori) => {
    const ab = B.clone().sub(A), d = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(ab.length(), (l1 + l2) * .999)), u = ab.clone().normalize();
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const v = fuori.clone().addScaledVector(u, -fuori.dot(u)).normalize();
    return A.clone().addScaledVector(u, a).addScaledVector(v, h);
  };

  /* ---------- frecce di annotazione: colore pieno, senza ombre ---------- */
  M.freccia = (col, r = .07) => {
    const mat = new T.MeshBasicMaterial({ color: col, toneMapped: false }), g = new T.Group(), st = new T.Mesh(cil(1, 1, 1, 16), mat), pu = new T.Mesh(new T.ConeGeometry(1, 1, 20), mat);
    g.add(st, pu); g.traverse(o => { o.frustumCulled = false; }); g.renderOrder = 6;
    g.metti = (A, dir, len, k = 1) => {
      g.visible = Math.abs(len) > .02; if (!g.visible) return g;
      const R = r * k, tl = Math.min(Math.abs(len) * .5, R * 4.6), rp = Math.min(R * 2.5, tl * .62), rs = Math.min(R, rp * .42), ls = Math.abs(len) - tl;
      g.position.copy(A); g.quaternion.setFromUnitVectors(UP, _d.copy(dir).normalize().multiplyScalar(len < 0 ? -1 : 1));
      st.position.set(0, ls / 2, 0); st.scale.set(rs, Math.max(ls, 1e-3), rs); pu.position.set(0, ls + tl / 2, 0); pu.scale.set(rp, tl, rp); return g;
    };
    return g;
  };
  /* freccia curva attorno all'asse y, antioraria vista dall'alto se verso = 1 */
  M.frecciaCurva = (col, R, arco, verso, sp = .1) => {
    const mat = new T.MeshBasicMaterial({ color: col, toneMapped: false }), g = new T.Group(), a = verso > 0 ? arco : 0;
    const t = new T.Mesh(tor(R, sp, 10, 60, arco), mat); t.rotation.x = -PI / 2; const con = new T.ConeGeometry(sp * 2.8, sp * 6, 18); con.translate(0, sp * 2.4, 0); con.rotateX(PI / 2 * (verso > 0 ? -1 : 1)); con.rotateY(a);
    const p = new T.Mesh(con, mat); p.position.set(R * Math.cos(a), 0, -R * Math.sin(a)); g.add(t, p); g.traverse(o => { o.frustumCulled = false; }); return g;
  };

  /* ---------- profilo NACA a 4 cifre ---------- */
  M.naca = (m, p, t, n = 18) => {
    const su = [], gi = [];
    for (let i = 0; i <= n; i++) {
      const x = (1 - Math.cos(PI * i / n)) / 2, yt = 5 * t * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4);
      const yc = p ? (x < p ? m / p / p * (2 * p * x - x * x) : m / (1 - p) ** 2 * (1 - 2 * p + 2 * p * x - x * x)) : 0, dy = p ? (x < p ? 2 * m / p / p * (p - x) : 2 * m / (1 - p) ** 2 * (p - x)) : 0, a = Math.atan(dy);
      su.push([x - yt * Math.sin(a), yc + yt * Math.cos(a)]); gi.push([x + yt * Math.sin(a), yc - yt * Math.cos(a)]);
    }
    return { su, gi };
  };
  const K = M.K = { e: .26, eL: .34, b: .85, yP: -1.62, dP: .15, Lc: 3.5, Rp: 7.5, x0: 1.36, rAt: .74, yAt: -3.02, tw: -8 * rad };
  /* superficie liscia con spigoli vivi dove le facce formano un angolo forte */
  const liscia = (g, soglia = .6) => {
    const h = g.index ? g.toNonIndexed() : g; h.computeVertexNormals(); const P = h.attributes.position.array, N = h.attributes.normal.array, map = new Map(), key = i => `${P[i].toFixed(4)},${P[i + 1].toFixed(4)},${P[i + 2].toFixed(4)}`;
    const N0 = N.slice(); for (let i = 0; i < P.length; i += 3) { const k = key(i); (map.get(k) || map.set(k, []).get(k)).push(i); }
    for (const l of map.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (N0[i] * N0[j] + N0[i + 1] * N0[j + 1] + N0[i + 2] * N0[j + 2] > soglia) { x += N0[j]; y += N0[j + 1]; z += N0[j + 2]; } const q = Math.hypot(x, y, z) || 1; N[i] = x / q; N[i + 1] = y / q; N[i + 2] = z / q; }
    return h;
  };
  M.liscia = liscia;
  /* pala: luce unitaria lungo x, corda unitaria, bordo d'attacco verso -z, asse al 25% della corda.
     Svergolata (passo maggiore alla radice), estremità a freccia, colori dipinti sui vertici. */
  const palaGeo = (sverg = K.tw, rf = K.x0 / K.Rp, coda = false) => {
    const { su, gi } = M.naca(0, 0, .12, 12), giro = [...su.slice().reverse(), ...gi.slice(1, -1)], n = giro.length, v = [], col = [], idx = [], st = [];
    for (let i = 0; i <= 20; i++) st.push(i / 20 * .93); st.push(.955, .975, .99, 1);
    const scuro = new T.Color(coda ? 0x2a2d31 : 0x33373c), bordo = new T.Color(0x9aa1a8), gia = new T.Color(0xf6b400), bia = new T.Color(0xf3f3f0);
    for (const x of st) {
      const q = x > .93 ? (x - .93) / .07 : 0, k = 1 - .55 * q * q, a = sverg * (rf + x * (1 - rf) - .75), ca = Math.cos(a), sa = Math.sin(a);
      for (const [cx, cy] of giro) { const y0 = cy * k * (x === 1 ? .35 : 1), z0 = (cx - .25) * k + .3 * q * q; v.push(x, y0 * ca - z0 * sa, z0 * ca + y0 * sa); const c = x > .955 ? gia : x > .92 ? bia : x > .885 ? gia : cx < .09 ? bordo : scuro; col.push(c.r, c.g, c.b); }
    }
    for (let s = 0; s < st.length - 1; s++) for (let i = 0; i < n; i++) { const a = s * n + i, b = s * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
    const cap = (o, f) => { for (let i = 1; i < n - 1; i++) f ? idx.push(o, o + i, o + i + 1) : idx.push(o, o + i + 1, o + i); }; cap(0, true); cap((st.length - 1) * n, false);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    return liscia(g);
  };
  M.palaGeo = palaGeo;

  /* =====================================================================
     TESTA DEL ROTORE (rotore articolato: passo, flappeggio, ritardo)
     ===================================================================== */
  M.testa = () => {
    const H = { g: new T.Group(), corpi: {} }, reg = (n, c) => (H.corpi[n] = c), xL = K.e + K.eL;

    /* --- parte che gira: albero e mozzo --- */
    const rot = H.rot = new T.Group(); H.g.add(rot);
    const alb = reg('albero', new Corpo('albero'));
    alb.add(cil(.15, .15, 2.45, 40), 'acciaio', 0, -1.42, 0);
    for (let i = 0; i < 24; i++) alb.add(box(.02, .56, .026), 'scuro', .152 * Math.cos(i * PI / 12), -.52, .152 * Math.sin(i * PI / 12), 0, -i * PI / 12, 0);
    alb.add(cil(.24, .24, .15, 40), 'brunito', 0, -.82, 0).add(tor(.24, .02, 8, 40), 'acciaio', 0, -.74, 0, PI / 2).chiudi(); rot.add(alb.g);
    const moz = reg('mozzo', new Corpo('mozzo'));
    moz.add(lathe([[0, .3], [.13, .3], [.2, .25], [.25, .13], [.25, -.13], [.2, -.25], [.15, -.33], [0, -.33]]), 'allum').add(cil(.115, .115, .1, 6), 'acciaio', 0, .34, 0).add(cil(.06, .06, .09, 18), 'cromo', 0, .42, 0).add(tor(.2, .016, 8, 40), 'brunito', 0, .25, 0, PI / 2);
    const forc = lastra([[.02, -.13], [.24, -.13], [.33, -.09], [.36, 0], [.33, .09], [.24, .13], [.02, .13]], .05, [], .008);
    for (let k = 0; k < 3; k++) {
      const a = k * 2 * PI / 3, ca = Math.cos(a), sa = Math.sin(a), at = (x, z) => [x * ca + z * sa, -x * sa + z * ca];
      for (const s of [-1, 1]) { const [x, z] = at(0, s * .14); moz.add(forc, 'allum', x, 0, z, 0, a, 0); }
      const [x, z] = at(K.e, 0); moz.add(cil(.05, .05, .42, 18), 'bronzo', x, 0, z, PI / 2, 0, a);
      for (const s of [-1, 1]) { const [u, w] = at(K.e, s * .2); moz.add(cil(.075, .075, .05, 6), 'acciaio', u, 0, w, PI / 2, 0, a); }
    }
    moz.chiudi(); rot.add(moz.g);

    /* --- tre pale: cerniera di flappeggio → cerniera di ritardo → cuscinetto del passo → pala --- */
    const gPala = palaGeo(); H.pale = [];
    const leva = lastra([[0, -.085], [.1, -.06], [.72, -.045], [.78, 0], [.72, .06], [.42, .1], [.1, .17], [0, .17]], .07, [[.2, .04, .05], [.38, .025, .042], [.54, .012, .032]], .008);
    for (let k = 0; k < 3; k++) {
      const br = new T.Group(); br.rotation.y = k * 2 * PI / 3; rot.add(br);
      const fl = new T.Group(); fl.position.x = K.e; br.add(fl);
      const lg = new T.Group(); lg.position.x = K.eL; fl.add(lg);
      const pg = new T.Group(); lg.add(pg);
      const cf = reg('cerniera' + k, new Corpo('cerniera'));             // maglia fra le due cerniere
      cf.add(cil(.092, .092, .2, 28), 'acciaio', 0, 0, 0, PI / 2).add(arro(.3, .12, .15, .03), 'allum', .17, 0, 0);
      for (const s of [-1, 1]) cf.add(cil(.105, .105, .04, 28), 'allum', K.eL, s * .085, 0).add(cil(.065, .065, .035, 6), 'acciaio', K.eL, s * .14, 0);
      cf.add(cil(.042, .042, .3, 18), 'bronzo', K.eL, 0, 0).add(box(.07, .07, .1), 'brunito', .02, .09, .13).chiudi(); fl.add(cf.g);
      const pn = reg('perno' + k, new Corpo('perno'));                   // dopo la cerniera di ritardo
      pn.add(cil(.085, .085, .12, 28), 'acciaio', 0, 0, 0).add(cil(.072, .072, .5, 28), 'bronzo', .3, 0, 0, 0, 0, PI / 2).add(cil(.105, .105, .05, 28), 'brunito', .125, 0, 0, 0, 0, PI / 2).add(box(.06, .08, .1), 'brunito', .13, .09, .15).chiudi(); lg.add(pn.g);
      const cp = reg('manicotto' + k, new Corpo('manicotto'));           // ruota attorno al perno: cambia il passo
      cp.add(cil(.14, .14, .36, 36), 'allum', .36, 0, 0, 0, 0, PI / 2).add(cil(.155, .155, .045, 36), 'brunito', .175, 0, 0, 0, 0, PI / 2).add(cil(.155, .155, .045, 36), 'brunito', .545, 0, 0, 0, 0, PI / 2)
        .add(arro(.36, .05, .27, .02), 'allum', .8, .068, 0).add(arro(.36, .05, .27, .02), 'allum', .8, -.068, 0).add(box(.12, .18, .2), 'allum', .62, 0, 0);
      for (const s of [-1, 1]) cp.add(cil(.042, .042, .24, 6), 'acciaio', .8, 0, s * .075).add(cil(.022, .022, .27, 12), 'cromo', .8, 0, s * .075);
      cp.chiudi(); pg.add(cp.g);
      const cl = reg('leva' + k, new Corpo('leva'));                     // leva di passo: fino a 90° avanti alla pala
      const A = new T.Vector3(.36, 0, -.11), B = new T.Vector3(-xL, 0, -K.b), dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), an = Math.atan2(-dz, dx), lgm = leva.clone(); lgm.scale(L / .78, 1, 1);
      cl.add(lgm, 'allum', A.x, 0, A.z, 0, an, 0).add(sfe(.06, 18, 12), 'bronzo', B.x, 0, B.z).add(cil(.05, .05, .15, 16), 'acciaio', B.x, 0, B.z, PI / 2, 0, an + PI / 2);
      for (const u of [.06, .17]) cl.add(cil(.03, .03, .14, 6), 'acciaio', A.x + dx * u, .07, A.z + dz * u, PI / 2, 0, an);
      cl.chiudi(); pg.add(cl.g);
      const pa = reg('pala' + k, new Corpo('pala')); pa.add(gPala, 'pala').chiudi(); pa.g.position.x = K.x0 - xL; pg.add(pa.g);
      /* smorzatore di ritardo: fra la maglia e il perno */
      const sc = reg('smorz' + k, new Corpo('smorz')), sr = reg('stelosm' + k, new Corpo('stelosm'));
      sc.add(cil(.042, .042, .26, 18), 'anod', 0, .13, 0).add(cil(.05, .05, .03, 18), 'brunito', 0, .26, 0).add(sfe(.04, 12, 8), 'acciaio', 0, 0, 0).chiudi(); sr.add(cil(.017, .017, .3, 12), 'cromo', 0, -.15, 0).add(sfe(.036, 12, 8), 'acciaio', 0, 0, 0).chiudi(); H.g.add(sc.g, sr.g);
      H.pale.push({ br, fl, lg, pg, pala: pa, attacco: B.clone(), sm: [sc.g, sr.g] });
    }

    /* --- piatto oscillante --- */
    const pMob = H.pMob = new T.Group(), pFis = H.pFis = new T.Group(); H.g.add(pMob, pFis);
    const cm = reg('piattoMobile', new Corpo('piattoMobile'));
    cm.add(lathe([[.36, -.05], [.66, -.05], [.68, -.03], [.68, .035], [.64, .06], [.38, .06], [.36, .04], [.36, -.05]], 72), 'allum');
    for (let i = 0; i < 18; i++) if (i % 6 !== 0) cm.add(cil(.024, .024, .03, 6), 'acciaio', .52 * Math.cos(i * PI / 9), .07, .52 * Math.sin(i * PI / 9));
    for (let k = 0; k < 3; k++) { const a = k * 2 * PI / 3 + PI / 2, x = Math.cos(a), z = -Math.sin(a); cm.add(arro(.24, .08, .16, .02), 'allum', x * .73, 0, z * .73, 0, a, 0).add(sfe(.06, 18, 12), 'bronzo', x * K.b, .055, z * K.b); }
    cm.add(box(.16, .012, .05), 'rosso', .56, .066, 0).add(box(.1, .1, .12), 'brunito', -.6, .08, 0).chiudi(); pMob.add(cm.g);
    const cu = reg('cuscinetto', new Corpo('cuscinetto')); cu.add(tor(.54, .03, 10, 72), 'acciaio', 0, 0, 0, PI / 2).add(tor(.66, .025, 10, 72), 'acciaio', 0, 0, 0, PI / 2);
    for (let i = 0; i < 30; i++) cu.add(sfe(.036, 14, 10), 'cromo', .6 * Math.cos(i * PI / 15), 0, .6 * Math.sin(i * PI / 15)); cu.chiudi(); H.cusc = cu.g; H.g.add(cu.g);
    const cx = reg('piattoFisso', new Corpo('piattoFisso'));
    cx.add(lathe([[.36, -.09], [.64, -.09], [.7, -.05], [.7, .045], [.36, .045], [.36, -.09]], 72), 'brunito');
    H.azAt = [90, 210, 330].map(v => v * rad);
    for (const a of H.azAt) { const x = -Math.cos(a), z = Math.sin(a), r = Math.atan2(-z, x); cx.add(arro(.22, .1, .18, .02), 'brunito', x * .7, -.02, z * .7, 0, r, 0).add(sfe(.055, 16, 12), 'bronzo', x * K.rAt, -.09, z * K.rAt); }
    cx.add(box(.14, .1, .14), 'brunito', .68, -.03, 0).chiudi(); pFis.add(cx.g);
    const sn = reg('snodo', new Corpo('snodo')); sn.add(new T.SphereGeometry(.355, 44, 22, 0, 2 * PI, PI * .22, PI * .56), 'bronzo').add(cil(.225, .225, .5, 36), 'bronzo', 0, .02, 0).chiudi(); H.snodo = sn.g; H.g.add(sn.g);
    const gu = reg('guida', new Corpo('guida')); gu.add(lathe([[.185, -2.5], [.208, -2.5], [.208, -1.2], [.185, -1.2]], 40), 'allum').add(lathe([[.208, -2.5], [.3, -2.5], [.3, -2.44], [.24, -2.38], [.208, -2.38]], 40), 'gomma').chiudi(); H.g.add(gu.g);

    /* --- aste di comando --- */
    H.aste = []; const La = 1.6;
    for (let k = 0; k < 3; k++) {
      const c = reg('asta' + k, new Corpo('asta'));
      c.add(cil(.034, .034, La - .1, 16), 'allum', 0, La / 2, 0).add(cil(.055, .055, La * .42, 6), 'scuro', 0, La / 2, 0).add(cil(.05, .05, .05, 6), 'acciaio', 0, La * .26, 0).add(cil(.05, .05, .05, 6), 'acciaio', 0, La * .74, 0)
        .add(tor(.062, .026, 10, 20), 'acciaio', 0, 0, 0).add(tor(.062, .026, 10, 20), 'acciaio', 0, La, 0).chiudi(); H.g.add(c.g); H.aste.push(c.g);
    }
    H.La = La;
    /* --- compassi: uno trascina il disco superiore, l'altro trattiene l'inferiore --- */
    const braccio = (n, L, mat) => { const c = reg(n, new Corpo(n)); c.add(arro(.05, L, .13, .02), mat, 0, L / 2, 0).add(cil(.045, .045, .17, 16), 'acciaio', 0, 0, 0, PI / 2).add(cil(.045, .045, .17, 16), 'acciaio', 0, L, 0, PI / 2).chiudi(); H.g.add(c.g); return c.g; };
    H.cs = [braccio('compassoA', .52, 'scuro'), braccio('compassoB', .52, 'scuro')]; H.ci = [braccio('fermoA', .85, 'brunito'), braccio('fermoB', .85, 'brunito')];

    /* --- martinetti idraulici --- */
    H.mart = [];
    for (let i = 0; i < 3; i++) {
      const c = reg('martinetto' + i, new Corpo('martinetto')), s = reg('stelo' + i, new Corpo('stelo'));
      c.add(cil(.1, .1, .74, 28), 'allum', 0, .47, 0).add(cil(.116, .116, .07, 28), 'brunito', 0, .84, 0).add(cil(.116, .116, .07, 28), 'brunito', 0, .12, 0).add(sfe(.065, 16, 12), 'bronzo').add(cil(.03, .03, .1, 10), 'bronzo', .12, .28, 0, 0, 0, PI / 2).add(cil(.03, .03, .1, 10), 'bronzo', .12, .7, 0, 0, 0, PI / 2)
        .add(tubo([[.17, .28, 0], [.24, .2, 0], [.22, -.02, .06], [.16, -.1, .1]], .022, 16, 8), 'gomma').add(tubo([[.17, .7, 0], [.27, .6, 0], [.27, .1, -.06], [.2, -.1, -.1]], .022, 16, 8), 'gomma').chiudi();
      s.add(cil(.045, .045, .62, 18), 'cromo', 0, -.33, 0).add(cil(.06, .06, .08, 6), 'acciaio', 0, -.09, 0).chiudi(); H.g.add(c.g, s.g); H.mart.push([c.g, s.g]);
    }
    /* --- riduttore principale --- */
    const rd = reg('riduttore', new Corpo('riduttore'));
    rd.add(lathe([[.2, .62], [.27, .62], [.29, .5], [.34, .42], [.5, .2], [.62, .06], [.86, .04], [.86, -.05], [.2, -.05]], 56), 'fusione', 0, -3.1, 0);
    for (let i = 0; i < 10; i++) { const a = i * PI / 5; rd.add(box(.4, .03, .035), 'fusione', .5 * Math.cos(a), -2.86, -.5 * Math.sin(a), 0, a, -.82); rd.add(cil(.03, .03, .04, 6), 'acciaio', .79 * Math.cos(a + .3), -3.04, .79 * Math.sin(a + .3)); }
    rd.add(arro(2.3, 2.3, .08, .03), 'allum', 0, -3.19, 0, PI / 2).add(cil(.07, .07, .1, 18), 'rosso', .55, -2.9, .45).chiudi(); H.g.add(rd.g); H.rid = rd.g;

    /* --- aggiornamento cinematico ---
       s: {psi, th[3], be[3], ze[3], h (corsa del piatto), Ax, Az, espl (vista esplosa 0..1), Lp, cp} */
    const n = new T.Vector3(), tilt = new T.Quaternion(), giro = new T.Quaternion(), A = new T.Vector3(), B = new T.Vector3(), mm = new T.Matrix4();
    H.nP = n; H.centroP = new T.Vector3();
    H.aggiorna = s => {
      rot.rotation.y = s.psi + PI;
      for (let k = 0; k < 3; k++) { const p = H.pale[k]; p.fl.rotation.z = s.be[k]; p.lg.rotation.y = s.ze[k]; p.pg.rotation.x = s.th[k]; p.pala.g.scale.set(s.Lp - K.x0, s.cp, s.cp); }
      n.set(Math.tan(s.Ax), 1, Math.tan(s.Az)).normalize(); tilt.setFromUnitVectors(UP, n); giro.setFromAxisAngle(UP, s.psi + PI);
      const C = H.centroP.set(0, K.yP + s.h, 0), ex = s.espl || 0;
      pMob.position.copy(C).addScaledVector(n, ex * .42); pMob.quaternion.copy(tilt).multiply(giro);
      H.cusc.position.copy(C).addScaledVector(n, -.07 + ex * .14); H.cusc.quaternion.copy(tilt);
      pFis.position.copy(C).addScaledVector(n, -K.dP - ex * .12); pFis.quaternion.copy(tilt); H.snodo.position.copy(C).addScaledVector(UP, -.05 - ex * .1);
      H.g.updateMatrixWorld(true); const inv = H.inv = mm.copy(H.g.matrixWorld).invert();
      pMob.matrix.compose(pMob.position, pMob.quaternion, pMob.scale); pFis.matrix.compose(pFis.position, pFis.quaternion, pFis.scale);
      for (let k = 0; k < 3; k++) {
        const a = k * 2 * PI / 3 + PI / 2, p = H.pale[k]; A.set(K.b * Math.cos(a), .055, -K.b * Math.sin(a)).applyMatrix4(pMob.matrix);
        B.copy(p.attacco).applyMatrix4(p.pg.matrixWorld).applyMatrix4(inv); M.tra(H.aste[k], A, B, La);
        if (!k) H.LaVera = A.distanceTo(B);
        A.set(.02, .09, .19).applyMatrix4(p.fl.matrixWorld).applyMatrix4(inv); B.set(.13, .09, .2).applyMatrix4(p.lg.matrixWorld).applyMatrix4(inv); M.tra(p.sm[0], A, B); M.tra(p.sm[1], A, B); p.sm[1].position.copy(B);
      }
      const a1 = s.psi + 2 * PI, u = new T.Vector3(Math.cos(a1), 0, -Math.sin(a1));
      A.copy(u).multiplyScalar(.24).setY(-.82); B.set(-.6, .13, 0).applyMatrix4(pMob.matrix); let Kn = M.ginocchio(A, B, .52, .52, u); M.tra(H.cs[0], A, Kn, .52); M.tra(H.cs[1], Kn, B, .52);
      for (const g of H.cs) g.visible = ex < .05;
      A.set(.5, -2.86, 0); B.set(.72, -.03, 0).applyMatrix4(pFis.matrix); u.set(1, 0, 0); Kn = M.ginocchio(A, B, .85, .85, u); M.tra(H.ci[0], A, Kn, .85); M.tra(H.ci[1], Kn, B, .85);
      for (let i = 0; i < 3; i++) { const x = -Math.cos(H.azAt[i]), z = Math.sin(H.azAt[i]); A.set(x * .74, K.yAt, z * .74); B.set(x * K.rAt, -.09, z * K.rAt).applyMatrix4(pFis.matrix); M.tra(H.mart[i][0], A, B); M.tra(H.mart[i][1], A, B); H.mart[i][1].position.copy(B); }
    };
    return H;
  };

  /* =====================================================================
     ELICOTTERO
     ===================================================================== */
  const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  /* fusoliera per sezioni: stazioni [x, yc, semilarghezza, h sopra, h sotto, esponente] */
  const loft = st => {
    const f = (u, v) => { // u 0..1 lungo x, v angolo misurato dall'alto (positivo verso destra)
      const N = st.length - 1, s = Math.min(Math.max(u, 0) * N, N - 1e-6), i = Math.floor(s), t = s - i, q = j => st[Math.max(0, Math.min(N, j))], c = k => cat(q(i - 1)[k], q(i)[k], q(i + 1)[k], q(i + 2)[k], t);
      const x = c(0), yc = c(1), w = Math.max(.004, c(2)), ht = Math.max(.004, c(3)), hb = Math.max(.004, c(4)), n = c(5), sv = Math.sin(v), cv = Math.cos(v), e = 2 / n;
      return [x, yc + Math.sign(cv) * Math.abs(cv) ** e * (cv > 0 ? ht : hb), Math.sign(sv) * Math.abs(sv) ** e * w];
    };
    const S = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const nor = (u, v, p) => { const h = 2e-3, a = S(f(Math.min(1, u + h), v), f(Math.max(0, u - h), v)), b = S(f(u, v + h), f(u, v - h)); let m = X(b, a), l = Math.hypot(...m); if (l < 1e-9) return [u < .5 ? 1 : -1, 0, 0]; const c = [p[0], (f(u, 0)[1] + f(u, PI)[1]) / 2, 0], s = (m[0] * (p[0] - c[0]) + m[1] * (p[1] - c[1]) + m[2] * (p[2] - c[2])) < 0 ? -1 : 1; return [s * m[0] / l, s * m[1] / l, s * m[2] / l]; };
    /* celle della griglia nu × nv scelte da tieni(i, j); colore(i, j) dà il colore della cella */
    const pelle = (nu, nv, tieni, colore, fuori = 0) => {
      const P = [], Nn = [], C = [], G = [];
      for (let i = 0; i <= nu; i++) { G.push([]); for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv * 2 * PI, p = f(u, v), n = nor(u, v, p); G[i].push([p[0] + n[0] * fuori, p[1] + n[1] * fuori, p[2] + n[2] * fuori, n]); } }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        if (tieni && !tieni(i, j)) continue; const a = G[i][j], b = G[i][j + 1], c = G[i + 1][j], d = G[i + 1][j + 1], col = colore ? colore(i, j) : null;
        const tri = (p, q, r) => { const e1 = S(q, p), e2 = S(r, p), fn = X(e1, e2), nm = [p[3][0] + q[3][0] + r[3][0], p[3][1] + q[3][1] + r[3][1], p[3][2] + q[3][2] + r[3][2]]; const o = fn[0] * nm[0] + fn[1] * nm[1] + fn[2] * nm[2] < 0 ? [p, r, q] : [p, q, r]; for (const w of o) { P.push(w[0], w[1], w[2]); Nn.push(...w[3]); if (col) C.push(col.r, col.g, col.b); } };
        tri(a, b, c); tri(b, d, c);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); if (colore) g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
    };
    const bordo = (nu, nv, i0, i1, j0, j1, r, fuori = .004) => { const pts = [], pu = (i, j) => { const u = i / nu, v = j / nv * 2 * PI, p = f(u, v), n = nor(u, v, p); pts.push([p[0] + n[0] * fuori, p[1] + n[1] * fuori, p[2] + n[2] * fuori]); }; for (let i = i0; i < i1; i++) pu(i, j0); for (let j = j0; j < j1; j++) pu(i1, j); for (let i = i1; i > i0; i--) pu(i, j1); for (let j = j1; j > j0; j--) pu(i0, j); return tubo(pts, r, pts.length * 2, 5, true); };
    return { f, nor, pelle, bordo };
  };
  M.loft = loft;

  M.elicottero = () => {
    const E = { g: new T.Group(), corpi: {} }, reg = (n, c) => (E.corpi[n] = c), NU = 120, NV = 48;
    const L = loft([[4.72, -4.5, .02, .02, .02, 2], [4.55, -4.5, .5, .42, .32, 2], [4.05, -4.42, .86, .86, .56, 2.1], [3.2, -4.3, 1.12, 1.42, .82, 2.3], [2.1, -4.2, 1.27, 1.74, .98, 2.5], [.7, -4.15, 1.3, 1.78, 1.04, 2.6], [-.7, -4.05, 1.27, 1.66, 1.02, 2.5], [-2, -3.8, 1.05, 1.36, .92, 2.3], [-3.1, -3.45, .66, .9, .7, 2.1], [-4.2, -3.2, .4, .5, .46, 2], [-6.4, -3.02, .31, .34, .34, 2], [-8.8, -2.86, .22, .24, .24, 2], [-9.3, -2.84, .12, .14, .14, 2], [-9.36, -2.84, .01, .01, .01, 2]]);
    /* finestrini: [i0, i1, j0, j1] sulla griglia (j = 0 in alto, 12 a destra, 24 sotto, 36 a sinistra) */
    const fin = [[12, 32, 1, 11], [12, 32, 37, 47], [34, 45, 5, 11], [34, 45, 37, 43], [47, 57, 5, 11], [47, 57, 37, 43], [8, 23, 17, 31]];
    const vetro = (i, j) => fin.some(([a, b, c, d]) => i >= a && i < b && j >= c && j < d);
    const gia = new T.Color(0xeea300), bia = new T.Color(0xececea), ner = new T.Color(0x1d1f22);
    const tinta = (i, j) => (i < 12 && j > 44 || i < 12 && j < 4) ? ner : ((j === 12 || j === 13 || j === 34 || j === 35) && i < 92) ? bia : (i >= 96 && i < 108) ? bia : gia;
    const fus = reg('fusoliera', new Corpo('fusoliera'));
    const sk = L.pelle(NU, NV, (i, j) => !vetro(i, j), tinta);
    fus.add(sk, 'vernice').add(sk, 'fodera').add(L.pelle(NU, NV, vetro), 'vetro');
    for (const [a, b, c, d] of fin) fus.add(L.bordo(NU, NV, a, b, c, d, .022), 'gomma');
    for (const [a, b] of [[33, 46], [46, 58]]) for (const [c, d] of [[4, 19], [29, 44]]) fus.add(L.bordo(NU, NV, a, b, c, d, .007, .002), 'gomma');   // sagome delle porte
    for (const s of [-1, 1]) fus.add(arro(.16, .045, .04, .012), 'cromo', 1.1, -4.12, s * 1.31).add(arro(.16, .045, .04, .012), 'cromo', -.3, -4.04, s * 1.3);
    /* paratie e tetto interni: nascondono riduttore e vano bagagli a chi guarda dai vetri */
    fus.add(box(2.7, .06, 2.3), 'interno', 0, -3.3, 0).add(box(.06, 1.75, 2.3), 'interno', -1.25, -4.15, 0).add(box(4.6, .06, 2.2), 'moquette', 1.1, -5.0, 0);
    fus.add(arro(.5, .22, 1.9, .08), 'tessuto', -.75, -4.62, 0).add(arro(.2, .85, 1.9, .08), 'tessuto', -1.08, -4.12, 0, 0, 0, -.12);                  // divano posteriore
    fus.chiudi(); E.g.add(fus.g);
    /* carenatura del motore e del riduttore */
    const Kc = loft([[2.1, -2.5, .1, .02, .02, 2], [1.8, -2.45, .5, .2, .2, 2.4], [.9, -2.4, .78, .42, .3, 2.6], [-.8, -2.4, .8, .46, .3, 2.6], [-2.2, -2.5, .62, .42, .4, 2.4], [-3.2, -2.75, .3, .22, .3, 2], [-3.5, -2.85, .04, .03, .03, 2]]);
    const cof = reg('cofano', new Corpo('cofano')), presa = (i, j) => i >= 22 && i < 30 && (j >= 5 && j < 9 || j >= 23 && j < 27);
    cof.add(Kc.pelle(60, 32, (i, j) => !presa(i, j), (i, j) => (i > 40 && (j < 3 || j > 28)) ? ner : bia), 'vernice').add(Kc.pelle(60, 32, presa, null, -.03), 'brunito');
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) cof.add(box(.62, .012, .03), 'scuro', -.02, -2.33 - k * .055, s * (.74 + k * .012));
    cof.add(lathe([[.17, -.3], [.2, -.3], [.24, .25], [.25, .34], [.2, .34]], 28), 'scuro', -2.78, -2.2, 0, 0, 0, 1.15).chiudi(); E.g.add(cof.g);
    /* trave di coda: deriva, pianetto, pattino */
    const cd = reg('coda', new Corpo('coda'));
    cd.add(lastra([[-8.35, -2.8], [-9.25, -.95], [-9.85, -.95], [-9.35, -2.8], [-9.65, -3.95], [-9.2, -3.95]], .12, [], .03), 'giallo').add(lastra([[-8.99, -1.48], [-9.25, -.95], [-9.85, -.95], [-9.7, -1.48]], .14, [], .03), 'bianco');
    const ala = M.naca(0, 0, .12, 10), prof = [...ala.su.slice().reverse(), ...ala.gi.slice(1, -1)].map(([x, y]) => [-x * .75, y * .75]); cd.add(lastra(prof, 2.7), 'giallo', -6.3, -2.98, 0);
    for (const s of [-1, 1]) cd.add(lastra([[-.45, -.3], [.4, -.3], [.3, .28], [-.25, .28]], .04, [], .012), 'bianco', -6.68, -2.98, s * 1.37);
    cd.add(tubo([[-9.3, -3.9, 0], [-9.5, -4.3, 0], [-9.9, -4.5, 0]], .035, 12, 8), 'scuro').add(sfe(.07, 14, 10), 'luceR', -9.55, -.9, 0).add(cil(.02, .008, .7, 8), 'plast', -5.2, -2.25, 0).chiudi(); E.g.add(cd.g);
    /* pattini, luci, antenne */
    const pt = reg('pattini', new Corpo('pattini'));
    for (const s of [-1, 1]) pt.add(tubo([[3.55, -5.72, s * 1.42], [3.2, -6.05, s * 1.42], [2.7, -6.16, s * 1.42], [1, -6.18, s * 1.42], [-1, -6.18, s * 1.42], [-2.5, -6.18, s * 1.42]], .075, 44, 12), 'allum').add(sfe(.075, 12, 8), 'allum', -2.5, -6.18, s * 1.42).add(sfe(.075, 12, 8), 'allum', 3.55, -5.72, s * 1.42).add(arro(1.2, .03, .2, .01), 'brunito', .9, -5.7, s * 1.5);
    for (const x of [1.75, -1.15]) pt.add(tubo([[x, -6.12, 1.42], [x, -5.5, 1.22], [x, -5.12, .7], [x, -5.05, 0], [x, -5.12, -.7], [x, -5.5, -1.22], [x, -6.12, -1.42]], .06, 44, 12), 'brunito');
    pt.add(sfe(.06, 12, 8), 'luceR', 1.6, -4.3, -1.33).add(sfe(.06, 12, 8), 'luceV', 1.6, -4.3, 1.33).add(cil(.012, .012, .5, 6), 'plast', 3.1, -5.35, 0).add(cil(.016, .016, .5, 8), 'cromo', 4.55, -4.72, .3, 0, 0, PI / 2).add(cil(.1, .1, .05, 20), 'cromo', 3.9, -5.0, 0, 0, 0, .5).chiudi(); E.g.add(pt.g);

    /* --- catena di trasmissione: motore a turbina, alberi, scatole --- */
    const mo = reg('motore', new Corpo('motore'));
    mo.add(lathe([[.0, 0], [.1, 0], [.26, .1], [.27, .3], [.24, .34], [.24, .8], [.3, .86], [.3, 1.25], [.25, 1.32], [.25, 1.75], [.2, 1.85], [0, 1.85]], 36), 'acciaio', -.78, -2.36, 0, 0, 0, PI / 2)
      .add(tor(.27, .02, 8, 36), 'brunito', -1.1, -2.36, 0, 0, PI / 2).add(tor(.3, .022, 8, 36), 'brunito', -1.66, -2.36, 0, 0, PI / 2).add(tor(.3, .022, 8, 36), 'brunito', -2.02, -2.36, 0, 0, PI / 2)
      .add(tubo([[-1.2, -2.1, .2], [-1.5, -2.02, .3], [-1.9, -2.06, .25]], .025, 14, 8), 'bronzo').add(tubo([[-1.2, -2.6, -.2], [-1.6, -2.66, -.26], [-2.1, -2.6, -.2]], .025, 14, 8), 'bronzo').add(box(.22, .16, .2), 'brunito', -1.0, -2.62, .2).chiudi(); E.g.add(mo.g);
    const sca = reg('scatole', new Corpo('scatole'));
    sca.add(sfe(.2, 20, 14), 'fusione', -.36, -2.62, 0, 0, 0, 0, [1.2, .9, 1]).add(cil(.11, .11, .1, 20), 'brunito', -.56, -2.5, 0, 0, 0, PI / 2 + .45)              // ingresso del riduttore con la ruota libera
      .add(sfe(.15, 18, 12), 'fusione', -8.78, -2.74, 0).add(arro(.3, .3, .26, .06), 'fusione', -9.1, -2.15, -.1).add(cil(.1, .1, .16, 20), 'brunito', -9.1, -2.15, -.28, PI / 2);
    for (const x of [-2.2, -3.9, -5.6, -7.3]) sca.add(arro(.14, .14, .08, .02), 'brunito', x, -2.92 - (x + .5) * (.18 / 8.2), 0, 0, PI / 2);
    sca.chiudi(); E.g.add(sca.g);
    const albero = (n, A, B, r, marche = 2) => { const c = reg(n, new Corpo(n)), L0 = A.distanceTo(B); c.add(cil(r, r, L0, 16), 'acciaio', 0, L0 / 2, 0); for (let i = 0; i < marche; i++) c.add(box(r * 2.5, .1, r * .7), 'giallo', 0, L0 * (i + .5) / marche, r * .8).add(cil(r * 1.7, r * 1.7, .05, 6), 'brunito', 0, L0 * (i + 1) / (marche + 1) - L0 * .1, 0); c.chiudi(); const g = new T.Group(), q = new T.Group(); q.add(c.g); g.add(q); M.tra(g, A, B); E.g.add(g); return q; };
    E.alberi = { mot: albero('alberoMotore', new T.Vector3(-.78, -2.36, 0), new T.Vector3(-.5, -2.53, 0), .045, 1), coda: albero('alberoCoda', new T.Vector3(-.5, -2.92, 0), new T.Vector3(-8.7, -2.74, 0), .04, 6), pinna: albero('alberoPinna', new T.Vector3(-8.82, -2.66, 0), new T.Vector3(-9.08, -2.2, 0), .035, 1) };

    /* scritta sulla trave di coda */
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 96; const x = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    E.scritta = t => { x.clearRect(0, 0, 1024, 96); x.fillStyle = '#15181d'; x.font = '700 80px "Barlow Condensed", "Arial Narrow", sans-serif'; x.textBaseline = 'middle'; x.fillText(t, 6, 52); tx.needsUpdate = true; };
    const mt = new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const s of [-1, 1]) { const n = 24, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const xx = -4.45 - 3.3 * i / n, w = .42 + (xx + 4.2) * (.09 / 2.2), yc = -3.2 + (-4.2 - xx) * .078; for (const k of [0, 1]) { P.push(xx, yc + (k ? .15 : -.15), s * (w - .008)); U.push(s > 0 ? 1 - i / n : i / n, k); } } for (let i = 0; i < n; i++) { const a = 2 * i; s > 0 ? I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const me = new T.Mesh(g, mt); fus.g.add(me); }
    E.scritta('MAJORANA'); if (document.fonts && document.fonts.load) document.fonts.load('700 80px "Barlow Condensed"').then(() => E.scritta('MAJORANA')).catch(() => { });

    /* rotore di coda, sul fianco sinistro e in alto sulla deriva: spinge la coda verso destra */
    E.coda = new T.Group(); E.coda.position.set(-9.1, -2.15, -.42); E.g.add(E.coda);
    const rc = reg('rotoreCoda', new Corpo('rotoreCoda')); rc.add(cil(.12, .12, .2, 20), 'acciaio', 0, 0, 0, PI / 2).add(cil(.05, .05, .2, 14), 'cromo', 0, 0, .1, PI / 2).add(sfe(.07, 14, 10), 'brunito', 0, 0, -.12).chiudi(); E.coda.add(rc.g);
    E.palette = []; const gp = palaGeo(0, .15, true);
    for (const a of [0, 1]) { const p = reg('palaCoda' + a, new Corpo('palaCoda')); p.add(gp, 'pala').add(cil(.05, .05, .2, 14), 'acciaio', -.5, 0, 0, 0, 0, PI / 2, [1, 1, 1]).chiudi(); const h = new T.Group(); h.rotation.z = a * PI; const q = new T.Group(); p.g.position.x = .16; p.g.scale.set(1.1, .24, .24); const w = new T.Group(); w.rotation.x = PI / 2; w.add(p.g); q.add(w); h.add(q); E.coda.add(h); E.palette.push(q); }
    return E;
  };
})();
