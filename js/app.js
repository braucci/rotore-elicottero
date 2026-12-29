/* app.js — scena, simulazione, comandi e avanzamento delle lezioni */
(function () {
  'use strict';
  const T = THREE, F = window.F, D = F.dati, M = window.M, V = window.TAV, LEZ = window.LEZIONI, rad = F.rad, K = M.K, it = V.it, PI = Math.PI;
  const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), liscio = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mod = (v, m) => ((v % m) + m) % m;
  const UM = D.R / K.Rp, AMAX = 8 * rad, v3 = (x, y, z) => new T.Vector3(x, y, z), eq = F.passoEq / rad;   // UM: metri per unità; AMAX: escursione del ciclico
  const HR = 6.26 * UM;                                                                                     // altezza del mozzo sui pattini, m

  /* ------------------------------------------------ stato */
  const CTL0 = { col: eq, cx: 0, cy: 0, passo: 7.5, V: 0, ped: 0, coda: 1, raggio: D.R, hq: 1.5, vd: 3, quota: 0, giro: 1, giriG: D.n, sverg: 0, rastr: 0, pian: 1, hv: 60, vkm: 20 };
  const S = window.S = {
    il: 0, ta: 0, play: true, slow: 1 / 40, t: 0, psi: 200 * rad, ctl: Object.assign({}, CTL0), auto: true,
    th0: F.passoEq, Ax: 0, Az: 0, lam: 0, mu: 0, b0: 0, pale: [0, 1, 2].map(() => ({ b: 0, db: 0 })), hT: new Float32Array(361), hB: new Float32Array(361), hD: new Float32Array(361),
    vel: [0, 0, 0], pos: [0, 0, 0], T: F.W, imb: 0, rate: 0, espl: 0, Lp: K.Rp, cp: .5, fermo: 0, salto: 0, nr: 1, nm: 1, bec: 0, rol: 0, extra: { th: 0, be: 0, ze: 0 }, ze: [0, 0, 0],
    gy: { nx: 0, nz: 0, spin: 0, F: false }, au: { f: 0, t: 0 }, fase: '', gMot: 0, tog: { traccia: 1, graf: 1, disco: 0, T: 1, card: 1 }, vista: 'testaAlta'
  };
  const tappa = () => LEZ[S.il].tappe[S.ta], ov = () => { const t = tappa(); return LEZ[S.il].lab ? Object.assign({}, t.o, S.tog, { beta: S.tog.graf, tutte: 1 }) : (t.o || {}); };
  const piana = t => t.s === 'profilo' || t.s === 'tavola', studio = t => t.s === 'testa' || t.s === 'cabina' || t.s === 'giro' || t.s === 'sezione';

  /* ------------------------------------------------ scena 3D */
  const box = $('#tre'); let R;
  try { R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { $('#avviso').hidden = false; $('#avviso').textContent = 'Questo browser non riesce ad attivare la grafica 3D (WebGL). Provi con una versione recente di Chrome, Edge, Firefox o Safari.'; return; }
  R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .96; box.appendChild(R.domElement);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1.4, .5, 6000), nebbia = new T.Fog(0xcfdde6, 260, 3000);
  sc.environment = M.ambiente(R);
  sc.add(new T.HemisphereLight(0xdfeaf5, 0x8a8478, .18)); const sole = new T.DirectionalLight(0xfff4e2, 2.1); sole.position.set(-9, 26, 12); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); Object.assign(sole.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 140 }); sole.shadow.bias = -.0005; sole.shadow.normalBias = .03; sc.add(sole, sole.target);
  const pavimento = new T.Mesh(new T.PlaneGeometry(400, 400), new T.ShadowMaterial({ opacity: .26 })); pavimento.rotation.x = -PI / 2; pavimento.receiveShadow = true; sc.add(pavimento);
  const vel = new T.Group(); sc.add(vel);
  const testa = M.testa(), eli = M.elicottero(), cab = M.cabina(), cabE = M.cabina({ doppio: true, pre: 'i_' }), mondo = M.mondo(), giro = M.giroscopio(), sez = M.sezionePala();
  vel.add(testa.g, eli.g); cabE.g.scale.setScalar(1.5); cabE.g.position.set(2.05, -4.97, .54); eli.g.add(cabE.g); cab.g.scale.setScalar(2.6); cab.g.position.set(-.6, -2.9, 0); sc.add(cab.g, mondo.g, giro.g, sez.g);
  const corpi = Object.assign({}, testa.corpi, eli.corpi, cab.corpi, cabE.corpi, giro.corpi, sez.corpi);
  /* assi del giroscopio, come nella Figura 14 */
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-3.6, 0, 0, 3.6, 0, 0, 0, 0, -3.6, 0, 0, 3.6, 0, -1.2, 0, 0, 3, 0], 3)); const l = new T.LineSegments(g, new T.LineDashedMaterial({ color: 0x15181d, dashSize: .22, gapSize: .14 })); l.computeLineDistances(); giro.g.add(l); }

  /* ------------------------------------------------ sovrapposizioni */
  const INK = 0x15181d, fre = (c, r, padre) => { const f = M.freccia(c, r); (padre || sc).add(f); f.visible = false; return f; };
  const O = {
    vel: Array.from({ length: 8 }, () => fre(M.COL.vel, .07, testa.pale[0].br)), port: Array.from({ length: 9 }, () => fre(INK, .07, testa.pale[0].fl)),
    pp: testa.pale.map(p => fre(INK, .075, p.fl)), cf: testa.pale.map(p => fre(M.COL.vel, .075, p.fl)),
    T: fre(INK, .16), W: fre(0x67717c, .16), Tv: fre(M.COL.coll, .13), To: fre(M.COL.cicl, .13), barra: fre(M.COL.cicl, .07), vento: fre(0x1c5f86, .2),
    lat: Array.from({ length: 10 }, () => fre(INK, .085)), bar: Array.from({ length: 12 }, () => fre(INK, .1)), tc: fre(INK, .13, vel), Tl: fre(M.COL.cicl, .13), b1: fre(M.COL.coll, .05, vel), b2: fre(M.COL.coll, .05, vel),
    Dr: fre(0xc2230f, .14, vel), Tx: fre(M.COL.cicl, .14, vel), Pn: fre(M.COL.coll, .14, vel), Fg: fre(0xc2230f, .12, giro.g)
  };
  const matT = (c, o, vc) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, vertexColors: !!vc, toneMapped: false });
  /* superficie a corona: f(u, frazione) → punto */
  const corona = (nr, na, mat) => { const g = new T.BufferGeometry(), n = (nr + 1) * (na + 1); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); if (mat.vertexColors) g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3)); const I = []; for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const a = i * (nr + 1) + j, b = a + 1, c = a + nr + 1, d = c + 1; I.push(a, b, c, b, d, c); } g.setIndex(I); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; vel.add(m); m.agg = (f, col) => { const P = g.attributes.position, C = g.attributes.color; for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const k = i * (nr + 1) + j, p = f(i / na, j / nr); P.setXYZ(k, p[0], p[1], p[2]); if (col) { const c = col(i / na, j / nr); C.setXYZ(k, c[0], c[1], c[2]); } } P.needsUpdate = true; if (C) C.needsUpdate = true; }; return m; };
  const disco = corona(1, 72, matT(0x6d35d9, .22)), pianoP = corona(1, 72, matT(0x6d35d9, .22)), mappa = corona(14, 96, matT(0xffffff, .82, 1)), settore = corona(1, 28, matT(0xffc400, .66));
  const lin = (n, c, tr) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: c, transparent: tr < 1, opacity: tr, toneMapped: false })); l.frustumCulled = false; l.visible = false; vel.add(l); return l; };
  const NT = 90, piano = lin(NT * 2, INK, .8), discoB = lin(144, 0x4c1fa8, 1), pianoB = lin(144, 0x4c1fa8, 1), inverso = lin(144, 0x15181d, 1);
  /* traccia della punta: tubetto colorato secondo il passo */
  const NA = 144, NS = 7, trG = new T.BufferGeometry(); trG.setAttribute('position', new T.BufferAttribute(new Float32Array((NA + 1) * NS * 3), 3)); trG.setAttribute('color', new T.BufferAttribute(new Float32Array((NA + 1) * NS * 3), 3)); { const I = []; for (let i = 0; i < NA; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS; I.push(a, b, a + NS, b, b + NS, a + NS); } trG.setIndex(I); }
  const traccia = new T.Mesh(trG, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false })); traccia.frustumCulled = false; vel.add(traccia);
  /* aria mossa dal rotore */
  const NP = 700, aria = lin(NP * 2, 0x135e88, .8), gocce = Array.from({ length: NP }, () => ({ y: -13 + Math.random() * 21, f: Math.sqrt(.03 + Math.random() * .97), a: Math.random() * 2 * PI, q: Math.random() * 2 * PI, s: .35 + Math.random() * .65 }));
  /* coppia: rotore antiorario, reazione oraria */
  const giroR = M.frecciaCurva(0xd98200, 3.1, 1.75 * PI * .8, 1, .11), giroF = M.frecciaCurva(0xe0311f, 3.9, PI * .62, -1, .13); vel.add(giroR, giroF); giroR.position.y = 1.1; giroF.position.y = -3.2; giroF.rotation.y = PI * .06;

  /* ------------------------------------------------ inquadrature: az 0 = da dietro, 90 = da destra */
  const VISTE = {
    fuori: { az: 52, el: 13, r: 33, t: [-1.2, -2.7, 0] }, fuoriAlto: { az: 38, el: 42, r: 33, t: [-.6, -1.2, 0] }, fuoriMedio: { az: 30, el: 20, r: 31, t: [-.6, -.9, 0] }, fuoriLargo: { az: 60, el: 11, r: 44, t: [-1, -3.4, 0] },
    fuoriLato: { az: 90, el: 4, r: 35, t: [-1.1, -1.6, 0] }, fuoriLatoLargo: { az: 78, el: 5, r: 62, t: [-1, -4, 0] }, insegue: { az: 22, el: 24, r: 36, t: [-1, -2.6, 0] }, sopra: { az: 0, el: 89, r: 43, t: [-.6, 0, 0] }, dietro: { az: 0, el: 11, r: 31, t: [0, -1.4, 0] }, daDietro: { az: 3, el: 5, r: 30, t: [0, -2.2, 0] },
    fuoriSopra: { az: 8, el: 46, r: 38, t: [-1.6, -1.5, 0] }, suolo: { az: 70, el: 6, r: 40, t: [-1, -4.6, 0] }, raggi: { az: 68, el: 13, r: 30, t: [-2.6, -2.8, 0] }, raggiVicino: { az: 62, el: 18, r: 11.5, t: [-.9, -2.4, 0] }, raggiCoda: { az: 118, el: 16, r: 19, t: [-6.4, -2.6, 0] },
    testa: { az: 34, el: 22, r: 12.6, t: [0, -1.3, 0] }, testaVicina: { az: 40, el: 20, r: 10, t: [0, -.95, 0] }, testaAlta: { az: 28, el: 36, r: 12.4, t: [0, -.42, 0] }, testaLato: { az: 90, el: 7, r: 13.4, t: [0, -.35, 0] },
    piatto: { az: 36, el: 22, r: 7.4, t: [0, -1.95, 0] }, piattoBasso: { az: 38, el: 15, r: 6.6, t: [0, -1.7, 0] }, leva: { az: 60, el: 20, r: 6.8, t: [0, -.8, 0] }, mozzo: { az: 50, el: 30, r: 6.2, t: [.2, -.05, 0] }, mozzoAlto: { az: 30, el: 58, r: 6.4, t: [.35, 0, .1] },
    cabinaS: { az: 262, el: 13, r: 10.5, t: [.1, -1.3, 0] }, cabinaD: { az: 122, el: 20, r: 10.5, t: [.2, -1.25, 0] }, cabinaP: { az: 104, el: 8, r: 8.2, t: [.9, -2.15, 0] }, pannello: { az: 348, el: 16, r: 6.6, t: [1.5, -.95, -1.2] },
    giro: { az: 30, el: 27, r: 14.5, t: [0, -.5, 0] }, sezione: { az: 52, el: 14, r: 10.5, t: [.75, .05, 1.3] }, sezioneLato: { az: 72, el: 8, r: 11, t: [.75, 0, 1] }
  };
  const C = { az: 52, el: 13, r: 60, t: [-1.2, -2.7, 0] }, U = { az: 0, el: 0, z: 1 }; let vCor = null;
  const inquadra = n => { if (!n || n === vCor) return; vCor = n; U.az = U.el = 0; U.z = 1; };
  const camera = dt => { const v = VISTE[vCor], k = 1 - Math.exp(-dt * 4.2), as = cam.aspect, largo = Math.max(1, 1.42 / as); let d = mod(v.az - C.az + 180, 360) - 180; C.az += d * k; C.el += (v.el - C.el) * k; C.r += (v.r * largo - C.r) * k; for (let i = 0; i < 3; i++) C.t[i] += (v.t[i] - C.t[i]) * k;
    const az = (C.az + U.az) * rad, e = clamp(C.el + U.el, -8, 89.5) * rad, r = C.r * U.z; cam.position.set(C.t[0] - r * Math.cos(e) * Math.cos(az), C.t[1] + r * Math.sin(e), C.t[2] + r * Math.cos(e) * Math.sin(az)); if (tappa().s === 'fuori') cam.position.y = Math.max(cam.position.y, -6.26 - S.pos[1] / UM + .8);
    const mo = $('#molla'); if (!mo.hidden) cam.setViewOffset(box.clientWidth, box.clientHeight, mo.offsetWidth * .5, 0, box.clientWidth, box.clientHeight); else if (cam.view && cam.view.enabled) cam.clearViewOffset();
    cam.up.set(0, 1, 0); if (e > 80 * rad) cam.up.set(Math.cos(az), .02, -Math.sin(az)); cam.lookAt(C.t[0], C.t[1], C.t[2]); };
  { // trascinare per girare attorno, pizzicare o rotella per avvicinarsi
    const P = new Map(); let d0 = 0; const e = R.domElement;
    e.addEventListener('pointerdown', v => { P.set(v.pointerId, [v.clientX, v.clientY]); try { e.setPointerCapture(v.pointerId); } catch (_) { } d0 = 0; });
    e.addEventListener('pointermove', v => { const p = P.get(v.pointerId); if (!p) return; if (P.size === 1) { U.az -= (v.clientX - p[0]) * .35; U.el += (v.clientY - p[1]) * .28; U.el = clamp(U.el, -8 - C.el, 89 - C.el); } P.set(v.pointerId, [v.clientX, v.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0) U.z = clamp(U.z * d0 / d, .3, 2.2); d0 = d; } });
    const via = v => { P.delete(v.pointerId); d0 = 0; }; e.addEventListener('pointerup', via); e.addEventListener('pointercancel', via);
    e.addEventListener('wheel', v => { v.preventDefault(); U.z = clamp(U.z * Math.exp(v.deltaY * .0012), .3, 2.2); }, { passive: false });
    e.addEventListener('dblclick', () => { U.az = U.el = 0; U.z = 1; });
  }

  /* ------------------------------------------------ dimostrazioni automatiche: muovono i comandi, non la scena */
  const sen = (t, p) => Math.sin(2 * PI * t / p);
  const DEMO = {
    leva: (t, c) => { c.col = eq + 3.6 * sen(t, 7); }, levaAmpia: (t, c) => { c.col = eq + .6 + 4.6 * sen(t, 6.5); },
    saliScendi: (t, c) => { c.col = eq + 1.5 * (liscio(mod(t, 12), .6, 1.4) - liscio(mod(t, 12), 3, 3.8) - liscio(mod(t, 12), 6.6, 7.4) + liscio(mod(t, 12), 9, 9.8)); },
    passoLento: (t, c) => { c.passo = 7 + 5 * sen(t, 7); }, raggio: (t, c) => { c.raggio = 5 + 1.9 * sen(t, 12); },
    barraAvanti: (t, c) => { const u = mod(t, 6); c.cx = 0; c.cy = liscio(u, .5, 1.8) - liscio(u, 4.2, 5.4); }, avantiFisso: (t, c) => { c.cx = 0; c.cy = Math.max(c.cy, liscio(t, 0, .8) * .9); },
    barraGiro: (t, c) => { const k = liscio(t, 0, 1) * .9; c.cx = k * Math.sin(2 * PI * t / 14); c.cy = k * Math.cos(2 * PI * t / 14); }, barraGiroLento: (t, c) => { const k = liscio(t, 0, .8) * .9, a = 2 * PI * Math.max(0, t - 5) / 26; c.cx = k * Math.sin(a); c.cy = k * Math.cos(a); },
    barraQuattro: (t, c) => { const u = mod(t, 16), j = Math.floor(u / 4), k = .85 * (liscio(u % 4, .2, .9) - liscio(u % 4, 3.1, 3.8)), d = [[0, 1], [1, 0], [0, -1], [-1, 0]][j]; c.cx = k * d[0]; c.cy = k * d[1]; },
    mescola: (t, c) => { const u = mod(t, 14); c.col = eq + (u < 6 ? 3.4 * Math.sin(2 * PI * u / 6) : 0); const k = u < 6 ? 0 : liscio(u, 6, 7) - liscio(u, 13, 14); c.cx = .9 * k * Math.sin(2 * PI * (u - 6) / 7); c.cy = .9 * k * Math.cos(2 * PI * (u - 6) / 7); },
    accelera: (t, c) => { const m = LEZ[S.il].id === 'potenza' ? 62 : 45; c.V = m * liscio(mod(t, 14), 1.5, 5.5) - m * liscio(mod(t, 14), 11.5, 13.5); }, pedali: (t, c) => { const u = mod(t, 10); c.ped = liscio(u, .5, 1) - liscio(u, 3.2, 3.8) - liscio(u, 5.5, 6) + liscio(u, 8.2, 8.8); }, coppia: () => { },
    treMoti: (t) => { const u = mod(t, 10.5), e = S.extra; e.th = u < 3.5 ? 9 * rad * Math.sin(2 * PI * u / 3.5) : 0; e.be = u >= 3.5 && u < 7 ? 7 * rad * (1 - Math.cos(2 * PI * (u - 3.5) / 3.5)) : 0; e.ze = u >= 7 ? 9 * rad * Math.sin(2 * PI * (u - 7) / 3.5) : 0; S.motoN = u < 3.5 ? 0 : u < 7 ? 1 : 2; },
    brandeggio: (t) => { S.extra.ze = 9 * rad * sen(t, 3.6); }, spingi: () => { }, suGiu: (t, c) => { c.hq = 5 - 5 * Math.cos(2 * PI * t / 12); }, esci: (t, c) => { const u = mod(t, 12); c.V = 16 * liscio(u, 3, 8) - 16 * liscio(u, 11, 12); }, sali: (t, c) => { c.quota = 7400 * (liscio(mod(t, 18), 1, 12) - liscio(mod(t, 18), 16, 18)); }
  };
  /* ------------------------------------------------ sequenze guidate (valori indicativi, § 13) */
  const SCR = {
    ruotaLibera: () => { const u = mod(S.t, 10); S.nm = u < 3 ? 1 : u < 4 ? 4 - u : u < 7.5 ? 0 : Math.min(1, u - 7.5); S.nr = 1 - .07 * liscio(u, 3.5, 7.5) + .07 * liscio(u, 7.6, 9.4); S.fase = S.nm < .05 ? 'Motore fermo: il rotore gira ancora' : ''; },
    deriva: () => { const u = mod(S.t, 9); if (u < .05) S.pos[2] = 0; S.vel[2] = 3.2 * liscio(u, .8, 4); },
    piantata: (dt, c) => { const u = mod(S.t, 11); if (u < dt * 1.5) { S.pos[1] = 120; } S.vel[0] = 30; S.nm = u < 2 ? 1 : 0; c.col = 5.2 - 3.2 * liscio(u, 3, 4.2); S.nr = 1 - .13 * liscio(u, 2, 3.4) + .14 * liscio(u, 3.8, 7); S.vel[1] = -9 * liscio(u, 3.2, 6.2); S.bec = 0;
      S.fase = u < 2 ? 'Volo livellato' : u < 3 ? 'Piantata: i giri calano' : u < 6.5 ? 'Collettivo giù' : 'Autorotazione: giri di nuovo in arco verde'; },
    autoro: (dt, c) => { const a = S.au, v = S.vel, h = S.pos[1], k = (x, y, r) => x + (y - x) * (1 - Math.exp(-dt * r)); a.t += dt;
      if (a.f === 0) { v[0] = 30; v[1] = 0; S.nr = 1; S.nm = 1; c.col = 5.2; S.bec = k(S.bec, 0, 3); S.fase = 'Volo livellato'; if (a.t > 1.6) { a.f = 1; a.t = 0; } }
      else if (a.f === 1) { S.nm = 0; c.col = k(c.col, 2, 2.2); S.nr = 1 - .1 * liscio(a.t, 0, .9) + .11 * liscio(a.t, 1, 2.6); v[1] = k(v[1], -8.5, 1.3); S.fase = 'Piantata motore: collettivo giù'; if (a.t > 2.8) { a.f = 2; a.t = 0; } }
      else if (a.f === 2) { v[1] = k(v[1], -8.5, 2); S.fase = 'Discesa in autorotazione'; if (h <= 40) { a.f = 3; a.t = 0; } }
      else if (a.f === 3) { v[0] = Math.max(9, v[0] - 3.4 * dt); v[1] = k(v[1], -3.4, .9); S.bec = k(S.bec, 13 * rad, 2); S.nr = k(S.nr, 1.07, 1.2); S.fase = 'Richiamata: muso su'; if (h <= 2.6) { a.f = 4; a.t = 0; } }
      else if (a.f === 4) { c.col = k(c.col, 13, 4); S.nr = k(S.nr, .72, .9); v[1] = k(v[1], -.7, 4); v[0] = k(v[0], 2.5, 1.5); S.bec = k(S.bec, 2 * rad, 3); S.fase = 'Collettivo tutto su'; if (h <= .02) { a.f = 5; a.t = 0; } }
      else { v[0] = k(v[0], 0, 3); v[1] = 0; S.nr = k(S.nr, .45, .4); S.bec = k(S.bec, 0, 4); c.col = k(c.col, 2, 1); S.fase = 'A terra'; if (a.t > 3.2) { a.f = 0; a.t = 0; S.pos[1] = 96; } } }
  };

  /* ------------------------------------------------ simulazione */
  const psiB = k => S.psi + k * 2 * PI / 3;
  const registra = (psi, b, db) => { const n = Math.round(mod(psi / rad, 360)) % 360; S.hT[n] = F.passo(psi, S.th0, S.Ax, S.Az); S.hB[n] = b; S.hD[n] = db; if (!n) { S.hT[360] = S.hT[0]; S.hB[360] = S.hB[0]; S.hD[360] = S.hD[0]; } };
  const passoMoto = dpsi => { // avanza tutte le pale di dpsi
    const n = Math.max(1, Math.ceil(Math.abs(dpsi) / rad)), h = dpsi / n, rig = tappa().rigido;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { const p = S.pale[k], x = psiB(k); if (rig) { p.b += (S.b0 - p.b) * .02; p.db = 0; } else if (h > 0) F.avanza(p, x, h, S.th0, S.Ax, S.Az, S.lam, S.mu); else { p.b = F.betaReg(x + h, S.b0, S.Ax, S.Az); p.db = -S.Ax * Math.sin(x + h) - S.Az * Math.cos(x + h); } registra(x + h, p.b, p.db); } S.psi += h; }
  };
  const aRegime = () => { for (let k = 0; k < 3; k++) { const p = S.pale[k]; p.b = S.b0; p.db = 0; if (!tappa().rigido) for (let i = 360 * 7; i > 0; i--) F.avanza(p, psiB(k) - i * rad, rad, S.th0, S.Ax, S.Az, S.lam, S.mu); } const p = { b: S.pale[0].b, db: S.pale[0].db }; for (let i = 0; i < 360; i++) { registra(S.psi + i * rad, p.b, p.db); if (!tappa().rigido) F.avanza(p, S.psi + i * rad, rad, S.th0, S.Ax, S.Az, S.lam, S.mu); } };
  const inVolo = () => { const id = LEZ[S.il].id; return id === 'volo-avanti' || id === 'assetto'; };
  const condizioni = k => { // dai comandi (con il piccolo ritardo dei martinetti) alle grandezze del rotore
    const t = tappa(), c = S.ctl;
    if (inVolo()) { const q = F.avanzato(c.V); S.th0 = q.th0; S.lam = q.lam; S.mu = q.mu; S.Ax = S.Az = 0; S.T = F.W; }
    else { S.th0 += (((t.s === 'sezione' || t.s === 'profilo' ? c.passo : c.col) * rad) - S.th0) * k; S.Ax += (c.cy * AMAX - S.Ax) * k; S.Az += (c.cx * AMAX - S.Az) * k; const s = F.spinta(S.th0, t.vola ? S.vel[1] : 0); S.T = t.script || t.discesa || t.hsuolo || c.raggio !== D.R ? F.W : s.T; S.lam = Math.max(0, F.spinta(S.th0).lam); S.mu = 0; }
    S.b0 = Math.max(0, F.beta0(S.th0, S.lam));
  };
  const vola = dt => { // moto dell'elicottero: verticale esatto, orizzontale accelerato di 4 volte
    const t = tappa(), G = 9.81, v = S.vel, p = S.pos, c = S.ctl;
    if (t.script) { /* decide la sequenza */ }
    else if (t.vola) { const ti = Math.cos(Math.hypot(S.Ax, S.Az)); let n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; for (let i = 0; i < n; i++) v[1] += h * (F.spinta(S.th0, v[1]).T * ti / D.m - G);
      for (const [i, A] of [[0, S.Ax], [2, S.Az]]) v[i] += dt * 4 * (G * Math.tan(A) - .022 * v[i]); v[0] = clamp(v[0], -25, 60); v[2] = clamp(v[2], -25, 25); }
    else { const k = Math.exp(-dt * 3), bx = (inVolo() || t.d === 'esci') ? c.V * .22 : 0; v[0] = bx + (v[0] - bx) * k; v[2] *= k; v[1] = t.discesa ? -c.vd : v[1] * k; if (t.hsuolo) { p[1] = c.hq; v[1] = 0; } }
    p[0] += v[0] * dt; p[2] += v[2] * dt; if (!t.discesa && !t.hsuolo) p[1] += v[1] * dt; if (p[1] < 0) { p[1] = 0; v[1] = Math.max(0, v[1]); if (t.vola) v[0] *= .9, v[2] *= .9; } if (p[1] > 160) { p[1] = 160; v[1] = Math.min(0, v[1]); }
  };
  const vicino = (a, b) => Math.abs(mod(a - b + 180, 360) - 180);
  const azMax = () => mod(Math.atan2(-S.Ax, -S.Az) / rad, 360); // azimut di passo massimo

  const passo = dt => {
    const t = tappa(), c = S.ctl, o = ov(); let vivo = S.play ? dt : 0; S.t += vivo; S.extra.th = S.extra.be = S.extra.ze = 0; S.motoN = -1;
    if (S.auto && t.d && S.play) DEMO[t.d](S.t, c);
    if (t.script && vivo) SCR[t.script](vivo, c); else if (!t.script) { S.nm = 1; S.nr = 1; S.fase = ''; }
    condizioni(1 - Math.exp(-dt * 9));
    let dp = 0; const w = F.Om * S.slow * S.nr;
    if (S.salto) { const q = Math.sign(S.salto) * Math.min(Math.abs(S.salto), dt * 2.6); dp = q; S.salto -= q; if (Math.abs(S.salto) < 1e-4) S.salto = 0; }
    else if (t.fermo != null) { let d = mod(t.fermo * rad - S.psi + PI, 2 * PI) - PI; S.psi += d * (1 - Math.exp(-dt * 5)); for (const p of S.pale) { p.b *= Math.exp(-dt * 4); p.db = 0; } }
    else if (S.fermo > 0) { S.fermo -= vivo; }
    else if (S.play) dp = w * dt;
    S.flag = null;
    if (dp > 0 && t.stop && !S.salto && Math.hypot(S.Ax, S.Az) > 3 * rad) { const p0 = mod(S.psi / rad, 360), m = azMax(); for (const [n, a] of [['max', m], ['alto', m + 90]]) if (t.stop.includes(n)) { const d = mod(a - p0, 360); if (d > 1e-3 && d <= dp / rad + 1e-6 && d < 90) { dp = d * rad + 1e-5; S.fermo = 2.1; } } }
    if (dp) passoMoto(dp); S.gMot += (S.play ? dt : 0) * F.Om * S.slow * (D.nMot / D.n);
    if (S.fermo > 0 || (!S.play && t.stop)) { const p0 = S.psi / rad, m = azMax(); if (vicino(p0, m) < 3) S.flag = 'max'; else if (vicino(p0, m + 90) < 3 && t.stop && t.stop.includes('alto')) S.flag = 'alto'; }
    vola(S.play ? dt : 0);
    /* imbardata: senza rotore di coda la reazione fa girare la fusoliera in senso orario */
    if (LEZ[S.il].id === 'rotore-di-coda' && S.ta < 3) { const spenta = t.codaOff || !c.coda, bers = spenta ? 38 : (t.c && t.c[0] === 'ped' ? c.ped * 34 : -clamp((mod(S.imb + 180, 360) - 180) * 1.4, -40, 40)); S.rate += (bers - S.rate) * (1 - Math.exp(-vivo * (spenta ? 1 : 3))); S.imb += S.rate * vivo; } else { S.imb = (mod(S.imb + 180, 360) - 180) * Math.exp(-dt * 6); S.rate = 0; }
    /* assetto: indicativo */
    if (LEZ[S.il].id === 'assetto') { const q = (c.V / 40) ** 2, b = c.pian ? -(.6 + .9 * q) : -(1.5 + 5.5 * q); S.bec += (b * rad - S.bec) * (1 - Math.exp(-dt * 2.5)); } else if (!t.script) S.bec *= Math.exp(-dt * 5);
    S.rol += ((t.rollio ? -2.6 * rad : 0) - S.rol) * (1 - Math.exp(-dt * 2));
    /* giroscopio da banco */
    if (t.s === 'giro') { const g = S.gy, u = mod(S.t, 8), k = c.giriG / D.n; g.F = u > .8 && u < 3.6 && S.play; const dv = S.play ? dt : 0;
      if (c.giro) { g.spin += dv * 2.6 * k; if (g.F) g.nz = Math.max(-.3, g.nz - dv * .085 / k); else if (u > 6.6) g.nz *= Math.exp(-dv * 4); g.nx *= Math.exp(-dv * 6); } else { if (g.F) g.nx += (.26 - g.nx) * (1 - Math.exp(-dv * 2.4)); else g.nx *= Math.exp(-dv * 2.6); g.nz *= Math.exp(-dv * 6); } }
    /* brandeggio: piccolo, legato al flappeggio (la pala che sale tende ad avanzare) */
    for (let k = 0; k < 3; k++) S.ze[k] = -1.2 * rad * S.T / F.W + .22 * (S.pale[k].b - S.b0);
    S.espl += ((t.espl ? 1 : 0) - S.espl) * (1 - Math.exp(-dt * 3));
    const corta = t.s === 'testa', kl = 1 - Math.exp(-dt * 5); S.Lp += ((corta ? K.Lc : c.raggio / UM) - S.Lp) * kl; S.cp += ((corta ? .62 : .5) - S.cp) * kl;
    disegna(dt);
  };

  /* ------------------------------------------------ disegno */
  const tmp = v3(), tmp2 = v3(), UPv = v3(0, 1, 0), nD = v3(), hs = [0, 0, 0], bs = [0, 0, 0], zs = [0, 0, 0], quota = (r, b) => [K.e + (r - K.e) * Math.cos(b), (r - K.e) * Math.sin(b)];
  const puntoRot = (psi, r, b) => { const [q, y] = quota(r, b); return [-q * Math.cos(psi), y, q * Math.sin(psi)]; };
  const hb = p => { const n = mod(p / rad, 360), i = Math.floor(n), f = n - i; return S.hB[i] * (1 - f) + S.hB[i + 1] * f; };
  const vis = (l, v) => { if (!v) for (const a of l) a.visible = false; };
  const col3 = new T.Color(), lineare = t => { const [r, g, b] = V.rgb(t); return col3.setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace); };
  const Aref = () => 6 * rad, tPasso = th => .5 + (th - S.th0) / (2 * Aref()), bianco = new T.Color(1, 1, 1);
  const cerchio = (l, n, f) => { const P = l.geometry.attributes.position; for (let i = 0; i < n; i++) { const a = f(i / n), b = f((i + (l === piano ? .55 : 1)) / n); P.setXYZ(2 * i, ...a); P.setXYZ(2 * i + 1, ...b); } P.needsUpdate = true; };
  let tStr = 0;
  const strumenti = () => { const now = performance.now(); if (now - tStr < 110) return; tStr = now; const t = tappa(), sp = Math.hypot(S.vel[0], S.vel[2]), vv = inVolo() ? S.ctl.V : sp, s = F.spinta(S.th0, S.vel[1]);
    const P = S.nm < .5 ? 0 : vv > 6 ? F.potenze(vv).tot : D.kInd * s.T * s.vi + F.potenze(0).P0 + Math.max(0, s.T * S.vel[1]), d = { nr: S.nr, coppia: P / D.Pdisp, V: vv * 3.6, h: S.pos[1], vz: S.vel[1], bec: S.bec + S.Ax * .4, rol: S.rol + S.Az * .4 }; S.potNow = P;
    for (const c of t.s === 'cabina' ? [cab] : t.s === 'fuori' ? [cabE] : []) { V.strumenti(c.strum.ctx, c.strum.cv.width, c.strum.cv.height, d); c.strum.tx.needsUpdate = true; } };

  const disegna = dt => {
    const t = tappa(), o = ov(), s = t.s, fu = s === 'fuori', te = s === 'testa', ca = s === 'cabina', c = S.ctl;
    vel.visible = fu || te; eli.g.visible = mondo.g.visible = fu; cab.g.visible = ca; giro.g.visible = s === 'giro'; sez.g.visible = s === 'sezione'; sc.fog = fu ? nebbia : null;
    pavimento.visible = studio(t); pavimento.position.y = te ? -3.24 : ca ? -3.04 : s === 'giro' ? -2.31 : -2.6;
    const ex = S.extra; for (let k = 0; k < 3; k++) { hs[k] = F.passo(psiB(k), S.th0, S.Ax, S.Az) + ex.th; bs[k] = S.pale[k].b + ex.be; zs[k] = S.ze[k] + ex.ze; }
    testa.aggiorna({ psi: S.psi, th: hs, be: bs, ze: zs, h: K.b * Math.sin(S.th0) - .06, Ax: S.Ax, Az: S.Az, espl: S.espl, Lp: S.Lp, cp: S.cp });
    const as = fu && t.vola ? .5 : 0, ka = 1 - Math.exp(-dt * 2); S.asx = (S.asx || 0) + (as * S.Ax - (S.asx || 0)) * ka; S.asz = (S.asz || 0) + (as * S.Az - (S.asz || 0)) * ka;
    vel.rotation.set(S.asz + S.rol, -S.imb * rad, -S.asx + S.bec, 'YXZ'); vel.updateMatrixWorld(true);
    const c01 = clamp((c.col - 2) / 12, 0, 1); if (ca) cab.aggiorna(c01, c.cx, c.cy, c.ped);
    if (fu) { cabE.aggiorna(c01, c.cx, c.cy, c.ped); mondo.aggiorna(S.pos[0] / UM, S.pos[1] / UM, S.pos[2] / UM); const spenta = LEZ[S.il].id === 'rotore-di-coda' && S.ta < 3 && (t.codaOff || !c.coda), run = S.play && !S.fermo ? dt : 0;
      S.pc = (S.pc || 0) + (spenta ? 0 : (D.nCoda / D.n) * S.slow * F.Om * S.nr * run); eli.coda.rotation.z = -S.pc; const pq = (8 - c.ped * 7) * rad; for (const p of eli.palette) p.rotation.x = pq;
      S.gM2 = (S.gM2 || 0) + run * F.Om * S.slow * (D.nMot / D.n) * S.nm; S.gC2 = (S.gC2 || 0) + run * F.Om * S.slow * (D.nMot / D.n) * S.nr; eli.alberi.mot.rotation.y = S.gM2; eli.alberi.coda.rotation.y = eli.alberi.pinna.rotation.y = S.gC2; }
    if (s === 'giro') giro.aggiorna(S.gy.nx, S.gy.nz, S.gy.spin);
    if (s === 'sezione') { sez.g.rotation.z = -c.passo * rad * (t.d ? 1 : .45); sez.g.updateMatrixWorld(true); }
    strumenti();
    /* evidenze e veli */
    const kv = 1 - Math.exp(-dt * 7);
    for (const n in corpi) { const b = corpi[n], on = t.e && t.e.includes(n), k1 = /[12]$/.test(n) && /^(pala|leva|asta|manicotto|cerniera|perno|smorz|stelosm)/.test(n);
      b.hT = on && !(n === 'pala0' && o.traccia) ? 1 : 0; b.dT = t.x && t.x.includes(n) ? 1 : !on && n[1] !== '_' && ((t.sm && !/^(pedana|sedile|base)/.test(n)) || (t.sola && k1)) ? 1 : 0; b.verso(kv); }
    /* la pala seguita prende il colore del suo passo */
    { const b = corpi.pala0, q = o.traccia ? lineare(tPasso(hs[0])) : bianco; if (!b.mats[0].base.equals(q)) { b.mats[0].base.copy(q); const h = b.h; b.h = -1; b.tinta(h, b.d); } }

    const rT = S.Lp + (te ? .1 : .14), sp = te ? .045 : .075;
    traccia.visible = !!o.traccia; if (o.traccia) { const P = trG.attributes.position, Q = trG.attributes.color; for (let i = 0; i <= NA; i++) { const p = i / NA * 2 * PI, b = hb(p), n = Math.round(i / NA * 360) % 360, q = lineare(tPasso(S.hT[n])), cr = Math.cos(p), sr = Math.sin(p); for (let j = 0; j < NS; j++) { const g = j / NS * 2 * PI, dr = Math.cos(g) * sp, dy = Math.sin(g) * sp, [x0, y0] = quota(rT, b); P.setXYZ(i * NS + j, -(x0 + dr) * cr, y0 + dy, (x0 + dr) * sr); Q.setXYZ(i * NS + j, q.r, q.g, q.b); } } P.needsUpdate = Q.needsUpdate = true; }
    piano.visible = !!(o.piano || o.traccia); if (piano.visible) { const b = o.piano ? 0 : S.b0; cerchio(piano, NT, u => puntoRot(u * 2 * PI, rT, b)); }
    disco.visible = discoB.visible = !!o.disco; if (o.disco) { disco.agg((u, f) => puntoRot(u * 2 * PI, .35 + (rT - .35) * f, hb(u * 2 * PI))); cerchio(discoB, 72, u => puntoRot(u * 2 * PI, rT, hb(u * 2 * PI))); }
    pianoP.visible = pianoB.visible = !!o.pianoPiatto; if (o.pianoPiatto) { const f = (u, r) => { const a = u * 2 * PI, x = -r * Math.cos(a), z = r * Math.sin(a); return [x, testa.centroP.y - x * Math.tan(S.Ax) - z * Math.tan(S.Az), z]; }; pianoP.agg((u, k) => f(u, .72 + 1.3 * k)); cerchio(pianoB, 72, u => f(u, 2.02)); }
    settore.visible = !!((o.quarto && Math.hypot(S.Ax, S.Az) > 2 * rad) || o.anticipo); if (settore.visible) { if (o.anticipo) settore.agg((u, f) => { const p = S.psi + u * PI / 2, r = .32 + .53 * f; return [-r * Math.cos(p), .2, r * Math.sin(p)]; }); else { const a = azMax() * rad; settore.agg((u, f) => puntoRot(a + u * PI / 2, rT * (.52 + .4 * f), hb(a + u * PI / 2))); } }
    /* frecce lungo la pala */
    vis(O.vel, o.vel); if (o.vel) O.vel.forEach((f, i) => { const r = 1.6 + i * (7.4 - 1.6) / 7, y = quota(r, bs[0])[1]; f.metti(tmp.set(r, y + .02, -.14), tmp2.set(0, 0, -1), 3.4 * r / 7.5); });
    vis(O.port, o.port); if (o.port) O.port.forEach((f, i) => { const r = 1.5 + i * (7.4 - 1.5) / 8; f.metti(tmp.set(r - K.e, .06, 0), UPv, 3 * (r / 7.5) ** 2); });
    const pr = .72 / .02202; vis(O.pp, o.portPala); if (o.portPala) O.pp.forEach((f, k) => { const l = F.portPala(psiB(k), S.pale[k].b, S.pale[k].db, hs[k], S.lam, 0); f.metti(tmp.set(S.Lp * .72 - K.e, .07, 0), UPv, 2.3 * l * pr); }); vis(O.cf, o.centr); if (o.centr) O.cf.forEach(f => f.metti(tmp.set(S.Lp - K.e + .06, 0, 0), tmp2.set(1, 0, 0), 1.25));
    /* trazione, peso, componenti */
    nD.set(Math.tan(S.Ax), 1, Math.tan(S.Az)).normalize().applyQuaternion(vel.quaternion); const kT = fu ? 4.4 : 1.9, lT = kT * S.T / F.W, orig = tmp.set(0, fu ? .5 : .46, 0).applyMatrix4(vel.matrixWorld).clone();
    if (o.T) O.T.metti(orig, nD, lT, te ? .5 : 1); else O.T.visible = false; if (o.W) O.W.metti(tmp.set(-.3, -5.3, 0), tmp2.set(0, -1, 0), 4.4 * .92); else O.W.visible = false;
    if (o.comp) { const y = lT * nD.y; O.Tv.metti(orig, UPv, y); O.To.metti(tmp.copy(orig).addScaledVector(UPv, y), tmp2.set(nD.x, 0, nD.z), lT * Math.hypot(nD.x, nD.z)); } else O.Tv.visible = O.To.visible = false;
    if (o.latT) O.Tl.metti(orig, tmp2.set(0, 0, Math.sign(nD.z) || -1), Math.min(2.2, 6 * lT * Math.abs(nD.z))); else O.Tl.visible = false;
    if (o.braccio) { O.b1.metti(tmp.set(-9.1, -1.08, 2.6), UPv, 1.08, 1); O.b2.metti(tmp.set(-9.1, -1.08, 2.6), tmp2.set(0, -1, 0), 1.07, 1); } else O.b1.visible = O.b2.visible = false;
    { const A = Math.hypot(c.cx, c.cy); if (o.frBarra && A > .06) { const q = tmp2.set(c.cy, 0, c.cx).normalize().clone(), r = t.v === 'piatto' ? 1.0 : 1.12, y = testa.centroP.y - r * Math.tan(Math.hypot(S.Ax, S.Az)); O.barra.metti(tmp.set(q.x * r, y, q.z * r), q, .3 + .95 * A); } else O.barra.visible = false; }
    /* assetto: trazione in avanti al mozzo, resistenza più in basso, deportanza del pianetto */
    if (o.trim) { const k = .5 + 2.2 * (c.V / 40) ** 2; O.Tx.metti(tmp.set(.2, .1, 0), tmp2.set(1, 0, 0), k); O.Dr.metti(tmp.set(.4, -4.1, 1.45), tmp2.set(-1, 0, 0), k); if (c.pian) O.Pn.metti(tmp.set(-6.6, -3.1, 1.5), tmp2.set(0, -1, 0), .4 + 1.5 * (c.V / 40) ** 2); else O.Pn.visible = false; } else O.Tx.visible = O.Dr.visible = O.Pn.visible = false;
    /* aria: colonna normale, allargamento al suolo, anello vorticoso in discesa */
    aria.visible = !!o.aria; if (o.aria) { const P = aria.geometry.attributes.position, Rr = S.Lp, vh = F.vhDi(0, PI * c.raggio * c.raggio), kg = t.hsuolo ? F.suolo((c.hq + HR) / D.R) : 1, vd = t.discesa ? c.vd : 0, rv = vd / F.vh, tras = t.d === 'esci' ? c.V : 0, an = clamp(1 - Math.abs(rv - 1.05) / .5, 0, 1) * clamp(1 - tras / 9, 0, 1), vi = 3.1 * (vh / F.vh) * Math.sqrt(Math.max(.1, S.T / F.W)) * kg, yg = fu ? mondo.yS + .1 : -1e9, run = S.play ? dt : 0;
      S.anello = an; gocce.forEach((g, i) => { let x, y, z, x2, y2, z2;
        if (i / NP < an * .85) { g.q += run * (1.6 + g.s); const rho = Rr * .38 * g.s, ca = Math.cos(g.a), sa = Math.sin(g.a), f = q => { const r = Rr * .96 + rho * Math.cos(q), yy = -.3 - rho * Math.sin(q) * .8 - rho * .2; return [r * ca, yy, r * sa]; }; [x, y, z] = f(g.q); [x2, y2, z2] = f(g.q - .38); }
        else { const e = yy => { const u = -yy / Rr; return 1 + u / Math.sqrt(1 + u * u); }, k = Math.max(.16, e(g.y)), v = vi * k - vd * 3.1 / F.vh * .55; g.y -= v * run; if (g.y < Math.max(-15, yg) || g.y > 9.5) { g.y = v > 0 ? 7 + Math.random() * 2 : Math.max(-14, yg + .5) + Math.random(); g.f = Math.sqrt(.03 + Math.random() * .97); g.a = Math.random() * 2 * PI; }
          const al = (yy) => { const d = yy - yg; return d < 4.5 ? 1 + ((4.5 - d) / 4.5) ** 2 * 2.4 : 1; }, rr = yy => Math.min(1.7, 1 / Math.sqrt(Math.max(.16, e(yy)))) * Rr * .97 * g.f * al(yy), l = (.22 * Math.abs(v) + .1) * Math.sign(v || 1), ca = Math.cos(g.a), sa = Math.sin(g.a), sk = yy => yy < 0 ? tras * .11 * yy : 0;
          x = rr(g.y) * ca + sk(g.y); y = g.y; z = rr(g.y) * sa; x2 = rr(g.y + l) * ca + sk(g.y + l); y2 = g.y + l; z2 = rr(g.y + l) * sa; }
        P.setXYZ(2 * i, x, y, z); P.setXYZ(2 * i + 1, x2, y2, z2); }); P.needsUpdate = true; }
    /* volo traslato */
    mappa.visible = !!o.mappa; if (o.mappa) mappa.agg((u, f) => puntoRot(u * 2 * PI, .3 + 7.2 * f, .03), (u, f) => { const r = (.3 + 7.2 * f) / 7.5, q = r + S.mu * Math.sin(u * 2 * PI); if (q < 0) return [.1, .11, .13]; const k = lineare(q / 1.25); return [k.r, k.g, k.b]; });
    inverso.visible = !!o.inverso && S.mu > .02; if (inverso.visible) cerchio(inverso, 72, u => { const a = u * 2 * PI, r = S.mu * 7.5 / 2; return [-r * Math.cos(a), .12, -r + r * Math.sin(a)]; });
    vis(O.lat, o.lat); if (o.lat) O.lat.forEach((f, i) => { const r = [.24, .43, .62, .81, 1][i % 5], d = i < 5 ? 1 : -1, u = r + d * S.mu; f.metti(tmp.set(0, .5, d * r * 7.5), tmp2.set(d, 0, 0), 4.2 * u); });
    if (o.vento && S.mu > .01) O.vento.metti(tmp.set(8.6, .5, -11.4), tmp2.set(-1, 0, 0), 1 + 16 * S.mu); else O.vento.visible = false;
    vis(O.bar, o.barre); if (o.barre) O.bar.forEach((f, i) => { const r = [.25, .4, .55, .7, .85, 1][i % 6], d = i < 6 ? 1 : -1, n = d > 0 ? 90 : 270, b = S.hB[n], db = S.hD[n], ut = r + d * S.mu, a = F.alfa(r, n * rad, b, db, S.th0, S.lam, S.mu), l = ut > 0 ? ut * ut * a : 0, [x, y] = quota(r * 7.5, b); f.metti(tmp.set(0, y + .12, d * x), UPv, clamp(l * 48, 0, 6)); });
    /* rotore di coda e giroscopio */
    if (o.Tcoda && c.coda) O.tc.metti(tmp.set(-9.1, -2.15, .2), tmp2.set(0, 0, 1), 1.9 * (1 - .4 * c.ped)); else O.tc.visible = false; giroR.visible = giroF.visible = !!o.coppia;
    if (s === 'giro' && S.gy.F) O.Fg.metti(tmp.set(2.5, 2.1 - 2.5 * S.gy.nx, 0), tmp2.set(0, -1, 0), 1.9); else O.Fg.visible = false;

    camera(dt); sole.target.position.set(0, fu ? -4 : -2, 0);
    if (!piana(t)) { if (!S.muto) R.render(sc, cam); }
    else { const cv = $('#profilo'), run = S.play ? dt : 0;
      if (s === 'profilo') { const a = c.passo * rad, q = t.p || {}, f = q.alfa ? Math.atan(F.vh * Math.sqrt(clamp(a / F.passoEq, .2, 2)) / (.75 * F.Vt)) : 0; S.phi = f; V.profilo(cv, Object.assign({ theta: a, phi: f, dt: run }, q)); }
      else V[t.tav](cv, Object.assign({ t: S.t, V: t.tav === 'quotaVel' ? c.vkm : c.V, h: t.tav === 'quotaVel' ? c.hv : c.quota, sverg: c.sverg, rastr: c.rastr }, t.p)); }
    if (o.graf) V.giro($('#giro'), { th0: S.th0, Ax: S.Ax, Az: S.Az, b0: S.b0, psi: S.psi, beta: o.beta, quarto: o.quarto, tutte: o.tutte, Aref: Aref() });
    if (o.molla) { const A = Math.max(.02, Math.hypot(S.Ax, S.Az)); V.molla($('#molla'), clamp((S.pale[0].b - S.b0) / A, -1, 1), clamp(S.pale[0].db / A, -1, 1)); }
    etichette(o, rT); numeri();
  };

  /* ------------------------------------------------ etichette ancorate ai pezzi */
  const loc = (g, x, y, z) => v => v.set(x, y, z).applyMatrix4(g.matrixWorld), P0 = testa.pale[0];
  const ET = {
    pala: ['Pala', 'd', v => loc(P0.pg, S.Lp * .6 - K.e, .05, 0)(v)], mozzo: ['Mozzo', 'd', loc(testa.g, 0, .2, 0)], albero: ['Albero del rotore', 's', loc(testa.g, 0, -1.05, 0)], piatto: ['Piatto oscillante', 'd', v => v.copy(testa.centroP).add(tmp2.set(-.25, .02, .62)).applyMatrix4(testa.g.matrixWorld)],
    piattoMobile: ['Disco superiore: gira', 's', v => v.copy(testa.pMob.position).add(tmp2.set(-.5, .03, -.42)).applyMatrix4(testa.g.matrixWorld)], piattoFisso: ['Disco inferiore: non gira', 'd', v => v.copy(testa.pFis.position).add(tmp2.set(-.3, 0, .63)).applyMatrix4(testa.g.matrixWorld)], cuscinetto: ['Cuscinetto', 's', v => v.copy(testa.cusc.position).add(tmp2.set(-.5, 0, -.3)).applyMatrix4(testa.g.matrixWorld)],
    martinetto: ['Martinetto idraulico', 'd', v => loc(testa.mart[0][0], 0, .5, .1)(v)], compasso: ['Compasso: trascina il disco', 'd', v => loc(testa.cs[1], 0, .05, 0)(v)], asta: ['Asta di comando', 's', v => loc(testa.aste[0], 0, .8, 0)(v)], levaPasso: ['Leva di passo', 'd', v => loc(P0.pg, -.1, .05, -.5)(v)],
    cuscPasso: ['Cuscinetto del passo', 'd', v => loc(P0.pg, .36, .14, 0)(v)], cernFlap: ['Cerniera di flappeggio', 's', v => loc(P0.fl, 0, .1, -.12)(v)], cernRit: ['Cerniera di ritardo', 'd', v => loc(P0.lg, 0, .16, 0)(v)], smorzatore: ['Smorzatore di ritardo', 's', v => loc(P0.sm[0], 0, .14, 0)(v)],
    levaColl: ['Collettivo', 's', v => loc(cab.lc, .22, .02, 0)(v)], barra: ['Ciclico', 'd', v => loc(cab.ci, -.055, .65, 0)(v)], pedali: ['Pedaliera', 'd', v => loc(cab.ped.D.g, .77, .3, 0)(v)], contagiri: ['Giri del rotore', 's', v => loc(cab.faccia, -.26, .075, 0)(v)], coppiaS: ['Coppia (potenza)', 'd', v => loc(cab.faccia, 0, .075, 0)(v)],
    motore: ['Motore a turbina', 'd', loc(eli.g, -1.6, -2.2, .25)], riduttoreE: ['Riduttore principale', 'd', loc(eli.g, .3, -2.85, .6)], alberoCoda: ['Albero di trasmissione di coda', 's', loc(eli.g, -5.6, -2.82, 0)], scatolaCoda: ['Scatola di coda', 's', loc(eli.g, -9.1, -2.15, -.1)], ruotaLibera: ['Ruota libera', 's', loc(eli.g, -.56, -2.5, 0)],
    gA: ['A: qui spinge la forza', 'd', v => loc(giro.inc, 2.5, 0, 0)(v)], gB: ['B: un quarto di giro dopo', 's', v => loc(giro.inc, 0, 0, -2.5)(v)],
    longherone: ['Longherone', 's', v => v.copy(sez.punto(.19, 0))], nido: ['Nido d’ape', 'd', v => v.copy(sez.punto(.62, .005))], rivestimento: ['Rivestimento in composito', 'd', v => v.copy(sez.punto(.5, .056))], bordoAtt: ['Bordo d’attacco in metallo', 's', v => v.copy(sez.punto(.012, 0))],
    discoRot: ['Disco del rotore', 'd', v => { const p = puntoRot(35 * rad, (S.Lp + .1) * .97, hb(35 * rad)); return v.set(...p).applyMatrix4(vel.matrixWorld); }], pianoPiatto: ['Piano del piatto: parallelo', 'd', v => { const a = 40 * rad, x = -1.9 * Math.cos(a), z = 1.9 * Math.sin(a); return v.set(x, testa.centroP.y - x * Math.tan(S.Ax) - z * Math.tan(S.Az), z).applyMatrix4(vel.matrixWorld); }]
  };
  const cardEl = {}, etEl = {}, fzEl = {}, strato = $('#etichette'), fili = $('#fili'), TRh = 'T<sub>R</sub>', MOTI = ['cuscPasso', 'cernFlap', 'cernRit'];
  const crea = (m, k, cl, tx) => { if (!m[k]) { m[k] = el('div', 'et ' + cl, tx); strato.appendChild(m[k]); m[k]._w = 0; } const e = m[k]; e._uso = giroDis; if (e._tx !== tx) { e.innerHTML = tx; e._tx = tx; e._w = 0; } if (e._v !== 1) { e.hidden = false; e._v = 1; e._w = 0; } if (!e._w) { e._w = e.offsetWidth; e._h = e.offsetHeight; } return e; };
  let giroDis = 0; const pos = (e, x, y) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  const etichette = (o, rT) => {
    giroDis++; const w = box.clientWidth, h = box.clientHeight, t = tappa(), pj = v => { v.project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }, linee = [], c = S.ctl;
    if (!piana(t)) {
      if (o.card) for (const [k, a] of [['CODA · 3', 0], ['DESTRA · 4', 90], ['MUSO · 1', 180], ['SINISTRA · 2', 270]]) { const e = crea(cardEl, k, 'card', k), p = pj(v3(...puntoRot(a * rad, rT + (t.s === 'fuori' ? 1.25 : .55), .02)).applyMatrix4(vel.matrixWorld)); pos(e, clamp(p[0] - e._w / 2, 4, w - e._w - 4), clamp(p[1] - e._h / 2, 4, h - e._h - 4)); }
      const fz = (k, tx, v, dx = 14, dy = 0, col, pic) => { const e = crea(fzEl, k, 'forza' + (pic ? ' pic' : ''), tx), p = pj(v); if (col) e.style.color = col; pos(e, clamp(p[0] + (dx === 'sx' ? -e._w - 14 : dx), 4, w - e._w - 4), clamp(p[1] - e._h / 2 + dy, 2, h - e._h - 2)); return p; };
      const kT = t.s === 'fuori' ? 4.4 : 1.9, og = v3(0, .5, 0).applyMatrix4(vel.matrixWorld), lT = kT * S.T / F.W, W2 = (x, y, z) => v3(x, y, z).applyMatrix4(vel.matrixWorld);
      if (o.T) fz('T', TRh, og.clone().addScaledVector(nD, lT * .97), 18); if (o.W) fz('W', 'W', v3(-.3, -5.3 - 3.7, 0), 18);
      if (o.comp) { fz('Tv', 'regge il peso', og.clone().addScaledVector(UPv, lT * .45), 'sx', 0, '#0b8a5f', 1); fz('To', 'tira avanti', og.clone().add(v3(lT * nD.x * 1.4 + .3, lT * nD.y, 0)), 40, -6, '#6d35d9', 1); }
      if (o.latT) fz('Tl', 'componente laterale', og.clone().add(v3(0, 0, -2.3)), 'sx', -4, '#6d35d9', 1);
      if (o.braccio) fz('br', 'braccio', W2(-9.1, -1.1, 2.6), 16, 0, '#0b8a5f', 1);
      if (o.trim) { fz('Tx', 'trazione', W2(.2 + .5 + 2.2 * (c.V / 40) ** 2, .1, 0), 12, -16, '#6d35d9', 1); fz('Dr', 'resistenza', W2(.4 - .5 - 2.2 * (c.V / 40) ** 2, -4.1, 1.45), 'sx', 0, '#c2230f', 1); if (c.pian) fz('Pn', 'deportanza del pianetto', W2(-6.6, -3.5 - 1.5 * (c.V / 40) ** 2, 1.5), 'sx', 16, '#0b8a5f', 1); }
      if (o.vento && S.mu > .03) fz('aria', 'aria', v3(8.2 - 8 * S.mu, .5, -11.4)); if (O.tc.visible) fz('Tc', 'T<sub>c</sub>', W2(-9.1, -2.15, 2.3), 12, 14);
      if (o.coppia) { fz('gR', 'rotore', W2(-2.7, 1.2, 1.6), 'sx', 8, '#9a5b00'); fz('gF', 'reazione', W2(3.2, -3.2, -2.2), 14, -14, '#c2230f'); }
      if (o.portPala) fz('L', 'portanza', v3(S.Lp * .72 - K.e, 1.72, 0).applyMatrix4(P0.fl.matrixWorld), 10, 0, null, 1); if (o.centr) fz('Fc', 'centrifuga (non in scala)', v3(S.Lp + .6, -.05, 0).applyMatrix4(P0.fl.matrixWorld), 0, 26, '#9a5b00', 1);
      if (o.inverso && S.mu > .05) fz('inv', 'flusso inverso', W2(0, .2, -S.mu * 7.5 / 2), 'sx', 0, null, 1);
      if (t.s === 'giro') { fz('gx', '<i>x</i>', loc(giro.g, 3.75, 0, 0)(v3()), 4, 0, null, 1); fz('gy', '<i>y</i>', loc(giro.g, 0, 0, 3.75)(v3()), 4, 0, null, 1); fz('gz', '<i>z</i>', loc(giro.g, 0, 3.15, 0)(v3()), 6, 0, null, 1); if (S.gy.F) fz('gF2', 'forza', loc(giro.g, 2.5, 2.2, 0)(v3()), 14, 0, '#c2230f', 1); }
      if (S.fase && t.s === 'fuori') { const e = crea(fzEl, 'fase', 'bandiera', S.fase), p = pj(W2(0, 1.6, 0)); pos(e, clamp(p[0] - e._w / 2, 4, w - e._w - 4), clamp(p[1] - e._h - h * .12, 4, h - e._h)); }
      if (S.anello > .3 && t.s === 'fuori') { const e = crea(fzEl, 'vrs', 'bandiera', 'Anello vorticoso: la trazione crolla'), p = pj(W2(0, 1.6, 0)); pos(e, clamp(p[0] - e._w / 2, 4, w - e._w - 4), clamp(p[1] - e._h - h * .12, 4, h - e._h)); }
      if (o.quarto || o.anticipo) { const m = o.anticipo ? S.psi / rad + 45 : azMax() + 45, p = o.anticipo ? v3(-.6 * Math.cos(m * rad), .24, .6 * Math.sin(m * rad)) : v3(...puntoRot(m * rad, rT * .72, hb(m * rad))); if (settore.visible) { const e = crea(fzEl, 'q90', 'forza', '90°'), q = pj(p.applyMatrix4(vel.matrixWorld)); pos(e, q[0] - e._w / 2, q[1] - e._h / 2); } }
      if (S.flag) { const m = azMax() + (S.flag === 'alto' ? 90 : 0), e = crea(fzEl, 'f' + S.flag, 'bandiera', S.flag === 'alto' ? 'Punto più alto' : 'Passo massimo'), p = pj(v3(...puntoRot(m * rad, rT * .92, hb(m * rad))).applyMatrix4(vel.matrixWorld)); const y = clamp(p[1] - e._h - h * .11, 4, h), x = clamp(p[0] - e._w / 2, 4, w - e._w - 4); pos(e, x, y); linee.push([clamp(p[0], x + 10, x + e._w - 10), y + e._h, p[0], p[1]]); }
      if (t.et) { const ext = Math.min(w * .48, h * .7), lati = { s: [], d: [] }; for (const k of t.et) { const [tx, lato, f] = ET[k], e = crea(etEl, k, '', tx), p = pj(f(tmp)); e.classList.toggle('accesa', S.motoN >= 0 && MOTI[S.motoN] === k); lati[lato].push({ e, p, k }); }
        for (const l of ['s', 'd']) { const L = lati[l].sort((a, b) => a.p[1] - b.p[1]); let y0 = 8; L.forEach((q, i) => { let y = clamp(q.p[1] - q.e._h / 2 - h * .06, y0, h - 8 - (L.length - i) * (q.e._h + 8)); q.e._y = q.e._y == null || q.e._yv !== S.chiave ? y : q.e._y + (y - q.e._y) * .12; q.e._yv = S.chiave; y0 = y + q.e._h + 8; const x = l === 's' ? Math.max(6, w / 2 - ext) : Math.min(w - q.e._w - 6, w / 2 + ext - q.e._w); pos(q.e, x, q.e._y); linee.push([l === 's' ? x + q.e._w : x, q.e._y + q.e._h / 2, q.p[0], q.p[1]]); }); } }
    }
    for (const m of [cardEl, etEl, fzEl]) for (const k in m) if (m[k]._uso !== giroDis && m[k]._v) { m[k].hidden = true; m[k]._v = 0; }
    while (fili.childNodes.length < linee.length * 2) { fili.appendChild(document.createElementNS('http://www.w3.org/2000/svg', fili.childNodes.length % 2 ? 'circle' : 'line')); }
    for (let i = 0; i < fili.childNodes.length / 2; i++) { const a = fili.childNodes[2 * i], b = fili.childNodes[2 * i + 1], q = linee[i]; a.style.display = b.style.display = q ? '' : 'none'; if (q) { a.setAttribute('x1', q[0]); a.setAttribute('y1', q[1]); a.setAttribute('x2', q[2]); a.setAttribute('y2', q[3]); b.setAttribute('cx', q[2]); b.setAttribute('cy', q[3]); b.setAttribute('r', 5); } }
  };

  /* ------------------------------------------------ strumenti numerici */
  const Lda = n => F.portPala(n * rad, S.hB[n], S.hD[n], S.th0, S.lam, S.mu), Ar = () => PI * S.ctl.raggio ** 2, pot = () => F.potenze(S.ctl.V, F.densita(S.ctl.quota)), segno = v => (v > .05 ? '+' : '') + it(v);
  const NUM = {
    vMeta: ['a metà pala', () => it(F.Vt / 2, 0) + ' m/s'], vPunta: ['in punta', () => it(F.Vt, 0) + ' m/s'], esterna: ['della portanza dalla metà esterna', () => '87,5%'],
    alfa: ['incidenza α', () => it(S.ctl.passo - S.phi / rad) + '°'], fi: ['angolo di inflow φ', () => it(S.phi / rad) + '°'], TW: ['trazione / peso', () => it(S.T / F.W, 2)], vario: ['velocità verticale', () => segno(S.vel[1]) + ' m/s'], quota: ['quota', () => it(S.pos[1], 0) + ' m'], velocita: ['velocità', () => it((inVolo() || tappa().d === 'esci' ? S.ctl.V : Math.hypot(S.vel[0], S.vel[2])) * 3.6, 0) + ' km/h'],
    passo1: ['passo della pala', () => it(F.passo(S.psi, S.th0, S.Ax, S.Az) / rad) + '°'], passoMedio: ['passo di tutte le pale', () => it(S.th0 / rad) + '°'], LPala: ['portanza di una pala', () => it(S.T / 3e3) + ' kN'], Fc: ['forza centrifuga', () => it(F.Fc / 1e3, 0) + ' kN'], cono: ['conicità', () => it(S.b0 / rad) + '°'], tilt: ['inclinazione del disco', () => it(Math.hypot(S.Ax, S.Az) / rad) + '°'], Tor: ['forza in avanti', () => it(F.W * Math.tan(Math.hypot(S.Ax, S.Az)) / 1e3, 2) + ' kN'],
    pD: ['carico sul disco', () => it(F.W / Ar(), 0) + ' N/m²'], viN: ['velocità indotta', () => it(F.vhDi(0, Ar())) + ' m/s'], PiN: ['potenza indotta', () => it(F.W * F.vhDi(0, Ar()) / 1e3, 0) + ' kW'],
    nMot: ['motore', () => it(D.nMot, 0) + ' giri/min'], nRot: ['rotore', () => it(D.n * S.nr, 0) + ' giri/min'], nCoda: ['rotore di coda', () => it(D.nCoda, 0) + ' giri/min'], nMotVivo: ['motore', () => it(D.nMot * S.nm, 0) + ' giri/min'], nrN: ['giri del rotore', () => it(S.nr * 100, 0) + '%'],
    TC: ['spinta di coda', () => it(S.ctl.coda ? 1.12 * (1 - .4 * S.ctl.ped) : 0, 2) + ' kN'], thetaLat: ['inclinazione laterale', () => it(Math.abs(S.Az) / rad) + '°'],
    zR: ['rotore dal suolo', () => it(S.ctl.hq + HR) + ' m'], kG: ['potenza indotta', () => it(F.suolo((S.ctl.hq + HR) / D.R) * 100, 0) + '%'], vdvh: ['discesa / velocità indotta', () => it(S.ctl.vd / F.vh, 2)],
    vAv: ['punta in posizione 4', () => it(F.Vt + S.ctl.V, 0) + ' m/s'], vRet: ['punta in posizione 2', () => it(F.Vt - S.ctl.V, 0) + ' m/s'], LD: ['portanza a destra', () => '100%'], LS: ['portanza a sinistra', () => it(100 * Lda(270) / Lda(90), 0) + '%'], mu: ['rapporto di avanzamento μ', () => it(S.mu, 2)],
    machAv: ['Mach in posizione 4 (limite 0,78)', () => it((F.Vt + S.ctl.V) / D.vs, 2) + ((F.Vt + S.ctl.V) / D.vs > D.kMach ? ' oltre' : '')], alfaRet: ['incidenza in posizione 2 (stallo ≈ 13°)', () => it(F.alfa(.9, 270 * rad, S.hB[270], S.hD[270], S.th0, S.lam, S.mu) / rad) + '°'],
    assettoN: ['assetto della fusoliera', () => it(S.bec / rad) + '°'], precess: ['precessione con 1 kN·m', () => it(1000 / (F.Ir * F.Om * S.ctl.giriG / D.n) / rad) + ' °/s'], potCol: ['potenza al rotore', () => it((S.potNow || 0) / 1e3, 0) + ' kW'],
    PiV: ['potenza indotta', () => it(pot().Pi / 1e3, 0) + ' kW'], PtotV: ['potenza richiesta', () => it(pot().tot / 1e3, 0) + ' kW'], margV: ['margine di potenza', () => it((F.disp(F.densita(S.ctl.quota)) - pot().tot) / 1e3, 0) + ' kW'], VcV: ['salita possibile', () => it(Math.max(0, (F.disp(F.densita(S.ctl.quota)) - pot().tot) / F.W)) + ' m/s']
  };
  let numEl = [], tNum = 0; const numeri = () => { if (performance.now() - tNum < 90) return; tNum = performance.now(); for (const [k, e] of numEl) { const x = NUM[k][1](); if (e._x !== x) { e.textContent = x; e._x = x; } } };

  /* ------------------------------------------------ comandi */
  const agg = []; const prendi = () => { if (S.auto && tappa().d) { S.auto = false; aggAuto(); } };
  const aggAuto = () => { const b = $('#bAuto'); if (b) b.setAttribute('aria-pressed', S.auto); };
  const trascina = (svg, f) => { const m = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); prendi(); f(p.x, p.y); }; let giu = false; svg.addEventListener('pointerdown', e => { giu = true; try { svg.setPointerCapture(e.pointerId); } catch (_) { } m(e); e.preventDefault(); svg.focus({ preventScroll: true }); }); svg.addEventListener('pointermove', e => giu && m(e)); for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { giu = false; }); };
  const cursore = (nome, k, a, b, st, f, l0, l1) => { const d = el('div', 'cmd largo', `<h2>${nome} <output></output></h2><input type="range" min="${a}" max="${b}" step="${st}" aria-label="${nome}"><div class="estremi"><span>${l0}</span><span>${l1}</span></div>`), i = d.querySelector('input'), o = d.querySelector('output'); i.oninput = () => { prendi(); S.ctl[k] = +i.value; }; i.onkeydown = e => e.stopPropagation(); if (k === 'ped') for (const n of ['pointerup', 'pointercancel']) i.addEventListener(n, () => { S.ctl.ped = 0; }); agg.push(() => { i.value = S.ctl[k]; o.textContent = f(); }); return d; };
  const scelta = (nome, k, voci) => { const d = el('div', 'cmd largo', `<h2>${nome}</h2><div class="scelta">${voci.map(v => `<button>${v[1]}</button>`).join('')}</div>`), b = [...d.querySelectorAll('button')]; b.forEach((x, i) => { x.onclick = () => { S.ctl[k] = voci[i][0]; if (k === 'giro') { S.t = 0; S.gy.nx = S.gy.nz = 0; } }; }); agg.push(() => b.forEach((x, i) => x.setAttribute('aria-pressed', S.ctl[k] === voci[i][0]))); return d; };
  const CMD = {
    col: () => { const d = el('div', 'cmd col', `<h2>Collettivo <output></output></h2>`), a0 = 4, a1 = 50, px = 30, py = 140, L = 142, P = (a, r) => [px + r * Math.cos(a * rad), py - r * Math.sin(a * rad)], ang = c => a0 + (c - 2) / 12 * (a1 - a0);
      let tac = ''; for (let c = 2; c <= 14; c += 2) { const p = P(ang(c), L + 12), q = P(ang(c), L + (c % 4 === 2 ? 22 : 18)); tac += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#15181d" stroke-width="2"/>`; } const e0 = P(ang(eq), L + 9), e1 = P(ang(eq), L + 25);
      d.innerHTML += `<svg class="presa" viewBox="0 0 220 160" role="slider" tabindex="0" aria-label="Leva del collettivo" aria-valuemin="2" aria-valuemax="14">${tac}<line x1="${e0[0]}" y1="${e0[1]}" x2="${e1[0]}" y2="${e1[1]}" stroke="#0b8a5f" stroke-width="6"/><path d="M8 152H212" stroke="#15181d" stroke-width="3"/><g><path d="M${px} ${py}H${px + L - 40}" stroke="#0b8a5f" stroke-width="10" stroke-linecap="round"/><rect x="${px + L - 52}" y="${py - 12}" width="60" height="24" fill="#15181d"/><rect x="${px + L + 2}" y="${py - 17}" width="16" height="30" fill="#0b8a5f" stroke="#15181d" stroke-width="3"/></g><circle cx="${px}" cy="${py}" r="13" fill="#fff" stroke="#15181d" stroke-width="4"/><text x="10" y="22">su</text></svg><div class="riga"><button>Punto fisso</button></div>`;
      const s = d.querySelector('svg'), g = d.querySelector('g'), o = d.querySelector('output'); trascina(s, (x, y) => { S.ctl.col = clamp(2 + (Math.atan2(py - y, Math.max(8, x - px)) / rad - a0) / (a1 - a0) * 12, 2, 14); }); s.addEventListener('keydown', e => { const k = { ArrowUp: .5, ArrowRight: .5, ArrowDown: -.5, ArrowLeft: -.5 }[e.key]; if (k) { prendi(); S.ctl.col = clamp(S.ctl.col + k, 2, 14); e.preventDefault(); e.stopPropagation(); } }); d.querySelector('button').onclick = () => { prendi(); S.ctl.col = eq; };
      agg.push(() => { g.setAttribute('transform', `rotate(${-ang(S.ctl.col)} ${px} ${py})`); o.textContent = it(S.ctl.col) + '°'; s.setAttribute('aria-valuenow', S.ctl.col.toFixed(1)); }); return d; },
    cic: () => { const d = el('div', 'cmd cic', `<h2>Ciclico <output></output></h2>`), R0 = 44, X = 110, Y = 81; d.innerHTML += `<svg class="presa" viewBox="0 0 220 160" role="slider" tabindex="0" aria-label="Barra del ciclico: frecce per inclinarla" aria-valuenow="0"><circle cx="${X}" cy="${Y}" r="${R0 + 6}" fill="#fff" stroke="#15181d" stroke-width="3"/><path d="M${X - R0} ${Y}H${X + R0}M${X} ${Y - R0}V${Y + R0}" stroke="#c3c9cd" stroke-width="2"/><text x="${X}" y="14" text-anchor="middle">muso</text><text x="${X}" y="156" text-anchor="middle">coda</text><text x="${X - R0 - 12}" y="${Y + 5}" text-anchor="end">sin.</text><text x="${X + R0 + 12}" y="${Y + 5}">des.</text><line x1="${X}" y1="${Y}" x2="${X}" y2="${Y}" stroke="#6d35d9" stroke-width="9" stroke-linecap="round"/><circle class="k" cx="${X}" cy="${Y}" r="16" fill="#6d35d9" stroke="#15181d" stroke-width="4"/></svg><div class="riga"><button>Centra</button></div>`;
      const s = d.querySelector('svg'), k = d.querySelector('.k'), l = d.querySelector('line'), o = d.querySelector('output'), metti = (x, y) => { const m = Math.max(1, Math.hypot(x, y)); S.ctl.cx = x / m; S.ctl.cy = y / m; }; trascina(s, (x, y) => metti((x - X) / R0, (Y - y) / R0)); s.addEventListener('keydown', e => { const q = { ArrowUp: [0, .15], ArrowDown: [0, -.15], ArrowRight: [.15, 0], ArrowLeft: [-.15, 0] }[e.key]; if (q) { prendi(); metti(S.ctl.cx + q[0], S.ctl.cy + q[1]); e.preventDefault(); e.stopPropagation(); } }); d.querySelector('button').onclick = () => { prendi(); S.ctl.cx = S.ctl.cy = 0; };
      agg.push(() => { const x = X + S.ctl.cx * R0, y = Y - S.ctl.cy * R0; k.setAttribute('cx', x); k.setAttribute('cy', y); l.setAttribute('x2', x); l.setAttribute('y2', y); o.textContent = it(Math.hypot(S.ctl.cx, S.ctl.cy) * 8) + '°'; }); return d; },
    passo: () => cursore('Passo θ', 'passo', 0, 14, .1, () => it(S.ctl.passo) + '°', '0°', '14°'), vel: () => cursore('Velocità di volo', 'V', 0, 70, 1, () => it(S.ctl.V * 3.6, 0) + ' km/h', 'fermo', '252 km/h'),
    ped: () => cursore('Pedaliera', 'ped', -1, 1, .01, () => Math.abs(S.ctl.ped) < .05 ? 'centrata' : S.ctl.ped < 0 ? 'sinistro' : 'destro', 'sinistro', 'destro'),
    raggio: () => cursore('Raggio del rotore', 'raggio', 3, 7, .1, () => it(S.ctl.raggio) + ' m', '3 m', '7 m'), hq: () => cursore('Pattini dal suolo', 'hq', 0, 12, .1, () => it(S.ctl.hq) + ' m', 'a terra', '12 m'),
    vd: () => cursore('Velocità di discesa', 'vd', 0, 22, .5, () => it(S.ctl.vd) + ' m/s', '0', '22 m/s'), quota: () => cursore('Quota', 'quota', 0, 8000, 100, () => it(S.ctl.quota, 0) + ' m', 'livello del mare', '8000 m'),
    hv: () => cursore('Quota sul terreno', 'hv', 0, 150, 1, () => it(S.ctl.hv, 0) + ' m', '0', '150 m'), vkm: () => cursore('Velocità', 'vkm', 0, 130, 1, () => it(S.ctl.vkm, 0) + ' km/h', '0', '130 km/h'), giriG: () => cursore('Giri del rotore', 'giriG', 210, 630, 10, () => it(S.ctl.giriG, 0) + ' giri/min', '210', '630'),
    coda: () => scelta('Rotore di coda', 'coda', [[1, 'Acceso'], [0, 'Spento']]), giro: () => scelta('Disco', 'giro', [[0, 'Fermo'], [1, 'In rotazione']]), sverg: () => scelta('Svergolamento', 'sverg', [[0, 'Senza'], [1, 'Con']]), rastr: () => scelta('Rastremazione', 'rastr', [[0, 'Senza'], [1, 'Con']]), pian: () => scelta('Pianetto di coda', 'pian', [[0, 'Senza'], [1, 'Con']])
  };

  /* ------------------------------------------------ avanzamento */
  const salva = () => { try { localStorage.setItem('rotore2', JSON.stringify([LEZ[S.il].id, S.ta])); } catch (e) { } };
  const mostra = (il, ta, daHash) => {
    il = clamp(il, 0, LEZ.length - 1); const L = LEZ[il]; ta = ta < 0 ? L.tappe.length - 1 : clamp(ta, 0, L.tappe.length - 1); const nuova = il !== S.il || !S.chiave, primaS = S.chiave ? tappa().s : '', primaScr = S.chiave ? tappa().script : null; S.il = il; S.ta = ta; S.chiave = il + '.' + ta; const t = tappa();
    S.t = 0; S.auto = true; S.fermo = 0; S.salto = 0; S.flag = null; S.fase = ''; S.anello = 0; S.nr = S.nm = 1; S.au.f = 0; S.au.t = 0; S.gy.nx = S.gy.nz = 0; S.slow = t.vel || (t.s === 'fuori' ? 1 / 20 : t.stop ? 1 / 30 : 1 / 40); $('#vVel').textContent = '1/' + Math.round(1 / S.slow); if (nuova) S.play = !fermoAlVia; statoPlay();
    if (nuova || primaS !== t.s || t.script || primaScr || t.hsuolo || t.discesa) { S.pos = [0, t.script === 'autoro' ? 96 : t.script === 'piantata' ? 120 : t.discesa ? 150 : 16, 0]; S.vel = [0, 0, 0]; S.bec = 0; }
    const c = S.ctl, tieni = !nuova && t.o && (t.o.traccia || t.o.disco || t.o.frBarra), cx = c.cx, cy = c.cy; Object.assign(c, CTL0); if (tieni) { c.cx = cx; c.cy = cy; } if (t.d === 'avantiFisso') { c.cy = .9; c.cx = 0; } c.V = t.V || 0; if (L.lab) { c.cy = .5; c.cx = 0; S.pos[1] = 40; } Object.assign(c, t.ini);
    condizioni(1); aRegime(); if (t.stop) { S.psi = Math.round(S.psi / (2 * PI)) * 2 * PI + 205 * rad; aRegime(); }
    inquadra(L.lab ? S.vista : t.v);
    $('#capitolo').textContent = CAPITOLI[L.cap] + ' · ' + (L.par[0] === '§' ? 'Appunti ' : '') + L.par; $('#titolo').textContent = L.titolo; $('#frase').innerHTML = t.t; $('#formula').hidden = !t.f; $('#formula').innerHTML = t.f || ''; const nn = $('#numeri'); nn.textContent = ''; numEl = (t.n || []).map(k => { const e = el('div', 'num', `<b></b><span>${NUM[k][0]}</span>`); nn.appendChild(e); return [k, e.firstChild]; }); tNum = 0;
    const cc = $('#comandi'); cc.textContent = ''; agg.length = 0; for (const k of t.c || []) cc.appendChild(CMD[k]()); if (t.d && t.c && t.c.length) { const una = t.c.length === 1 && cc.querySelector('.riga'), r = una || el('div', 'cmd largo', '<div class="riga"></div>'), bt = el('button', 'auto', 'Muovi da solo'); bt.id = 'bAuto'; (una || r.firstChild).appendChild(bt); bt.onclick = () => { S.auto = !S.auto; if (S.auto) S.t = 0; aggAuto(); }; if (!una) cc.appendChild(r); aggAuto(); }
    laboratorio(L.lab); if (nuova) { $('#teoria').hidden = true; $('#testoTeoria').innerHTML = `<h3>${L.titolo}</h3><p class="rif">Appunti «Gli elicotteri», ${L.par}</p>` + L.teoria; $('#pannello').scrollTop = 0; }
    applicaScena(); document.body.classList.toggle('lab', !!L.lab); $('#punti').innerHTML = L.tappe.map((_, i) => `<i${i === ta ? ' class="ora"' : ''}></i>`).join('');
    document.querySelectorAll('.cap').forEach((d, i) => d.classList.toggle('aperta', i === L.cap)); document.querySelectorAll('.cap .lez').forEach((b, i) => { b.classList.toggle('fatta', i < il); if (i === il) { b.setAttribute('aria-current', 'step'); const n = $('#rotta'), x = b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2; if (n.scrollTo) n.scrollTo({ left: x, behavior: 'smooth' }); } else b.removeAttribute('aria-current'); });
    $('#bIndietro').disabled = !il && !ta; $('#bAvanti').textContent = ta < L.tappe.length - 1 ? 'Avanti' : il < LEZ.length - 1 ? 'Lezione dopo' : 'Dall’inizio'; if (!daHash) try { history.replaceState(null, '', '#' + L.id); } catch (e) { } salva();
  };
  const applicaScena = () => { const t = tappa(), o = ov(), sn = $('#scena'); sn.classList.toggle('fuori', t.s === 'fuori'); sn.classList.toggle('studio', studio(t)); $('#profilo').hidden = !piana(t); $('#tre').style.visibility = piana(t) ? 'hidden' : ''; $('#grafico').hidden = !o.graf; sn.classList.toggle('alta', !!o.graf); $('#molla').hidden = !o.molla; box.style.bottom = o.graf ? $('#grafico').offsetHeight + 'px' : '0'; misura(); };
  const avanti = () => { const n = LEZ[S.il].tappe.length; if (S.ta < n - 1) mostra(S.il, S.ta + 1); else mostra(S.il < LEZ.length - 1 ? S.il + 1 : 0, 0); }, indietro = () => { if (S.ta) mostra(S.il, S.ta - 1); else if (S.il) mostra(S.il - 1, -1); };
  const laboratorio = si => { const b = $('#opzioni'); b.hidden = !si; if (!si || b.childNodes.length) return; const V0 = [['insegue', 'Elicottero', 'fuori'], ['testaAlta', 'Testa', 'testa'], ['piatto', 'Piatto', 'testa'], ['sopra', 'Dall’alto', 'fuori']], sc0 = el('div', 'scelta'); V0.forEach(([v, n, s]) => { const x = el('button', '', n); x.setAttribute('aria-pressed', v === S.vista); x.onclick = () => { S.vista = v; const t = LEZ[LEZ.length - 1].tappe[0]; t.s = s; t.v = v; inquadra(v); sc0.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === x)); applicaScena(); }; sc0.appendChild(x); }); b.appendChild(sc0);
    const sp = el('div', 'spunte'); for (const [k, n] of [['traccia', 'Colore del passo'], ['graf', 'Grafico del giro'], ['disco', 'Disco del rotore'], ['T', 'Trazione']]) { const l = el('label', '', `<input type="checkbox" id="op-${k}"${S.tog[k] ? ' checked' : ''}> ${n}`); l.firstChild.onchange = e => { S.tog[k] = e.target.checked ? 1 : 0; applicaScena(); }; sp.appendChild(l); } b.appendChild(sp); };

  /* rotta: i capitoli; del capitolo aperto si vedono le lezioni */
  const fermoAlVia = matchMedia('(prefers-reduced-motion: reduce)').matches; { const r = $('#rotta'); CAPITOLI.forEach((n, c) => { const d = el('div', 'cap'), h = el('button', 'tit', n), w = el('div'), i0 = LEZ.findIndex(l => l.cap === c); h.onclick = () => mostra(i0, 0); d.append(h, w); LEZ.forEach((l, i) => { if (l.cap !== c) return; const b = el('button', 'lez', l.breve); b.onclick = () => mostra(i, 0); w.appendChild(b); }); r.appendChild(d); }); }
  const statoPlay = () => document.body.classList.toggle('in-pausa', !S.play), viaStop = () => { S.play = !S.play; if (S.play) S.salto = 0; statoPlay(); };
  const quarto = s => { S.play = false; S.fermo = 0; S.salto = s * PI / 2; statoPlay(); const q = Math.round((S.psi + S.salto) / (PI / 2)) * PI / 2; S.salto = q - S.psi; if (Math.abs(S.salto) < .1) S.salto += s * PI / 2; };
  $('#bVia').onclick = viaStop; $('#bPiu').onclick = () => quarto(1); $('#bMeno').onclick = () => quarto(-1); $('#bRicomincia').onclick = () => { const v = vCor; vCor = null; mostra(S.il, S.ta); S.play = true; statoPlay(); inquadra(v); }; $('#bAvanti').onclick = avanti; $('#bIndietro').onclick = indietro;
  $('#bVel').onclick = () => { const l = [100, 40, 20, 8], i = l.findIndex(v => Math.abs(v - 1 / S.slow) < 1), n = l[(i + 1) % l.length]; S.slow = 1 / n; $('#vVel').textContent = '1/' + n; };
  $('#bTeoria').onclick = () => { $('#teoria').hidden = false; $('#teoria').scrollTop = 0; $('#chiudiTeoria').focus(); }; $('#chiudiTeoria').onclick = () => { $('#teoria').hidden = true; $('#bTeoria').focus(); };
  $('#bTesto').onclick = e => { const v = document.body.classList.toggle('solo-scena'); e.target.setAttribute('aria-pressed', v); e.target.textContent = v ? 'Mostra testo' : 'Nascondi testo'; };
  { const b = $('#bSchermo'), d = document, ok = d.documentElement.requestFullscreen; if (!ok) b.hidden = true; else { b.onclick = () => { const p = d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen(); p && p.catch && p.catch(() => { b.hidden = true; }); }; d.addEventListener('fullscreenchange', () => { b.textContent = d.fullscreenElement ? 'Riduci' : 'Schermo intero'; }); } }
  addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const k = e.key, b = /^(BUTTON|INPUT)$/.test(e.target.tagName); if (k === 'ArrowRight' || k === 'PageDown') avanti(); else if (k === 'ArrowLeft' || k === 'PageUp') indietro(); else if (k === ' ' && !b) viaStop(); else if (k === '.') quarto(1); else if (k === ',') quarto(-1); else if (k === 'Escape' && !$('#teoria').hidden) $('#chiudiTeoria').click(); else return; e.preventDefault(); });
  document.addEventListener('click', e => { if (e.detail && document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement.id !== 'chiudiTeoria') document.activeElement.blur(); }); // dopo un tocco la barra spaziatrice torna ad avviare e fermare
  addEventListener('hashchange', () => { const i = LEZ.findIndex(l => l.id === location.hash.slice(1)); if (i >= 0 && i !== S.il) mostra(i, 0, true); });

  /* ------------------------------------------------ dimensioni e ciclo */
  let qual = 2; const misura = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, qual); if (R.getPixelRatio() !== d) R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); for (const m of [cardEl, etEl, fzEl]) for (const k in m) m[k]._w = 0; };
  const ro = new ResizeObserver(() => { box.style.bottom = $('#grafico').hidden ? '0' : $('#grafico').offsetHeight + 'px'; misura(); }); ro.observe($('#scena'));
  let prima = 0, lenti = 0, conta = 0; const ciclo = ms => { requestAnimationFrame(ciclo); const dt = Math.min(.05, (ms - prima) / 1000 || .016); if (ms - prima > 40 && prima) lenti++; if (++conta === 90) { if (lenti > 45 && qual > 1) { qual = qual > 1.5 ? 1.25 : 1; if (qual === 1) { sole.shadow.mapSize.set(1024, 1024); if (sole.shadow.map) { sole.shadow.map.dispose(); sole.shadow.map = null; } } misura(); } conta = lenti = 0; } prima = ms; if (!S.manuale) passo(dt); for (const f of agg) f(); };
  S.passo = passo; S.mostra = mostra; S.C = C; S.VISTE = VISTE; S.testa = testa; S.info = R.info; S.corpi = corpi; // per le prove automatiche
  let i0 = LEZ.findIndex(l => l.id === location.hash.slice(1)), t0 = 0; if (i0 < 0) { i0 = 0; try { const q = JSON.parse(localStorage.getItem('rotore2')), j = q ? LEZ.findIndex(l => l.id === q[0]) : -1; if (j >= 0) { i0 = j; t0 = q[1] | 0; } } catch (e) { } }
  mostra(i0, t0); misura(); Object.assign(C, { az: VISTE[vCor].az, el: VISTE[vCor].el, r: VISTE[vCor].r * 1.25, t: VISTE[vCor].t.slice() }); requestAnimationFrame(ciclo);
})();
