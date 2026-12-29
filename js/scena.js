/* scena.js — pilota e posto di pilotaggio (in metri), paesaggio, giroscopio, sezione di pala, luce d'ambiente */
(function () {
  'use strict';
  const T = THREE, M = window.M, PI = Math.PI, rad = PI / 180, { Corpo } = M, { box, cil, sfe, tor, lathe, tubo, lastra, arro, arto } = M.geo;
  const v3 = (x, y, z) => new T.Vector3(x, y, z);

  /* =====================================================================
     POSTO DI PILOTAGGIO con pilota articolato. Origine: pavimento, sotto le anche del pilota.
     x in avanti, z a destra. opz.doppio: aggiunge il sedile di sinistra e la consolle centrale.
     ===================================================================== */
  M.cabina = (opz = {}) => {
    const C = { g: new T.Group(), corpi: {} }, reg = (n, c) => (C.corpi[n] = c), pre = opz.pre || '';
    const sedile = z => { const s = new Corpo('sedile'); s.add(arro(.46, .09, .46, .035), 'tessuto', .06, .3, z).add(arro(.1, .62, .46, .04), 'tessuto', -.215, .65, z, 0, 0, .17).add(arro(.08, .2, .26, .035), 'tessuto', -.3, 1.06, z, 0, 0, .17).add(arro(.05, .56, .4, .02), 'plast', -.27, .64, z, 0, 0, .17)
      .add(box(.44, .04, .44), 'plast', .05, .24, z).add(box(.04, .22, .4), 'brunito', -.12, .12, z).add(box(.04, .22, .4), 'brunito', .22, .12, z).add(box(.7, .025, .05), 'allum', .05, .012, z - .19).add(box(.7, .025, .05), 'allum', .05, .012, z + .19).chiudi(); C.g.add(s.g); return s; };
    reg(pre + 'sedile', sedile(0));
    if (opz.doppio) { reg(pre + 'sedile2', sedile(-.72)); const co = reg(pre + 'consolle', new Corpo('consolle')); co.add(arro(.62, .3, .2, .03), 'plast', .55, .2, -.36).add(arro(.3, .5, .2, .03), 'plast', .78, .32, -.36, 0, 0, -.25).chiudi(); C.g.add(co.g); }
    else { const pv = reg('pedana', new Corpo('pedana')); pv.add(arro(1.9, .05, 1.5, .02), 'allum', .3, -.026, -.2).add(box(1.78, .004, 1.38), 'moquette', .3, .001, -.2).chiudi(); C.g.add(pv.g); }

    /* --- cruscotto con gli strumenti disegnati dal vivo --- */
    const Wp = opz.doppio ? 1.32 : .86, zc = opz.doppio ? -.36 : -.5, cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * .3 / (Wp - .08));
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; C.strum = { cv, ctx: cv.getContext('2d'), tx };
    const cr = reg(pre + 'cruscotto', new Corpo('cruscotto')), gp = new T.Group(); gp.position.set(.88, .78, zc); gp.rotation.z = -.2; C.g.add(gp);
    cr.add(arro(.2, .36, Wp, .04), 'plast', 0, 0, 0).add(arro(.32, .03, Wp + .05, .012), 'plast', -.07, .195, 0).chiudi(); gp.add(cr.g);
    const fac = new T.Mesh(new T.PlaneGeometry(Wp - .08, .3), new T.MeshStandardMaterial({ map: tx, roughness: .45, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .35 })); fac.rotation.y = -PI / 2; fac.position.x = -.102; gp.add(fac); C.faccia = fac;
    const su = reg(pre + 'supporto', new Corpo('supporto')); su.add(arro(.16, .6, opz.doppio ? .26 : .3, .03), 'plast', .93, .3, zc, 0, 0, -.12).chiudi(); C.g.add(su.g);

    /* --- pilota: tronco e testa (inclinati con lo schienale) --- */
    const tr = new T.Group(); tr.position.set(0, .4, 0); tr.rotation.z = .17; C.g.add(tr);
    const co = reg(pre + 'pilota', new Corpo('pilota'));
    co.add(arto([[-.085, .085, .15, -.005], [-.03, .108, .172, -.002], [.03, .116, .18], [.1, .108, .158, .006], [.19, .112, .164, .012], [.29, .126, .182, .018], [.37, .122, .195, .013], [.43, .102, .2, .002], [.475, .074, .135, -.008], [.515, .056, .072, -.012]], 28), 'tuta')
      .add(arto([[.49, .055, .056, -.012], [.56, .049, .05, -.006], [.61, .05, .052, 0]], 18), 'pelle').add(tor(.058, .017, 8, 24), 'tutaS', -.01, .522, 0, PI / 2 - .1);
    for (const s of [-1, 1]) co.add(sfe(.066, 20, 14), 'tuta', -.004, .432, s * .206, 0, 0, 0, [.92, .9, 1]).add(arro(.012, .46, .046, .004), 'cinghia', .122, .27, s * .078, 0, 0, .045).add(arro(.05, .012, .05, .004), 'cinghia', .09, .505, s * .085, 0, 0, -.5)
      .add(cil(.052, .052, .034, 20), 'casco', .008, .688, s * .128, PI / 2).add(arro(.006, .085, .095, .003), 'tutaS', .127, .33, s * .09, 0, 0, .05).add(arro(.007, .012, .08, .003), 'plast', .129, .375, s * .09, 0, 0, .05);
    co.add(box(.004, .43, .011), 'plast', .1255, .27, 0, 0, 0, .045).add(arro(.012, .05, .31, .004), 'cinghia', .118, .045, 0).add(cil(.036, .036, .02, 20), 'cromo', .13, .07, 0, 0, 0, PI / 2).add(cil(.012, .012, .024, 10), 'brunito', .132, .07, 0, 0, 0, PI / 2)
      .add(arro(.004, .02, .075, .002), 'bianco', .1305, .4, -.09, 0, 0, .05).add(box(.004, .026, .014), 'verde', .131, .41, .073).add(box(.004, .026, .014), 'bianco', .131, .41, .087).add(box(.004, .026, .014), 'rosso', .131, .41, .101);
    /* testa: casco con visiera, auricolari e microfono; sotto la visiera si vedono naso, bocca e mento */
    co.add(sfe(.126, 36, 24), 'casco', .008, .706, 0, 0, 0, 0, [1.06, 1.08, .98]).add(new T.SphereGeometry(.13, 32, 16, PI - 1.02, 2.04, PI * .36, PI * .2), 'visiera', .012, .706, 0, 0, 0, 0, [1.07, 1.06, .99])
      .add(tor(.118, .012, 8, 28, 2.3), 'plast', .012, .752, 0, PI / 2 + .12, 0, -1.15 - PI / 2 + PI).add(arto([[-.075, .05, .052, .028], [-.04, .068, .064, .03], [0, .078, .07, .026], [.03, .08, .072, .02]], 20), 'pelle', .03, .66, 0)
      .add(sfe(.02, 12, 10), 'pelle', .128, .664, 0, 0, 0, 0, [.95, 1.25, .85]).add(arro(.006, .008, .04, .002), 'labbra', .123, .628, 0).add(sfe(.028, 12, 10), 'pelle', .1, .596, 0, 0, 0, 0, [1, .8, 1.1])
      .add(tubo([[.012, .665, -.132], [.075, .62, -.118], [.128, .618, -.04]], .0055, 14, 6), 'plast').add(sfe(.013, 10, 8), 'plast', .132, .62, -.03, 0, 0, 0, [1, 1, 1.5]).add(tor(.07, .006, 6, 20, 2.4), 'plast', .03, .6, 0, 0, PI / 2, -2.77).chiudi(); tr.add(co.g);
    /* --- arti --- */
    const pezzo = (n, st, mat, giunto) => { const c = reg(pre + n, new Corpo(n)); c.add(arto(st, 16), mat); if (giunto) c.add(sfe(giunto, 14, 10), mat); c.chiudi(); C.g.add(c.g); return c.g; };
    const LB = .3, LA = .26, LC = .44, LG = .42;
    const omero = s => pezzo('omero' + s, [[-.02, .04, .042], [.02, .06, .062], [.07, .062, .063], [.15, .052, .053], [.24, .046, .047], [LB, .043, .044]], 'tuta'), avamb = s => pezzo('avamb' + s, [[0, .043, .044], [.05, .048, .046], [.12, .044, .041], [.2, .035, .033], [LA, .031, .03]], 'tuta', .045);
    const coscia = s => pezzo('coscia' + s, [[-.03, .07, .08], [.03, .094, .1], [.13, .092, .097], [.28, .076, .08], [.39, .065, .067], [LC, .061, .063]], 'tuta', .086), gamba = s => pezzo('gamba' + s, [[0, .06, .062], [.06, .066, .066, .006], [.14, .064, .062, .008], [.26, .05, .05, .003], [.36, .043, .044], [LG, .04, .041]], 'tuta', .065);
    const AR = { S: [omero('S'), avamb('S')], D: [omero('D'), avamb('D')] }, GA = { S: [coscia('S'), gamba('S')], D: [coscia('D'), gamba('D')] };
    /* mano guantata che stringe un'impugnatura lungo y; il palmo sta dal lato -x */
    const mano = n => { const c = reg(pre + n, new Corpo('mano')); c.add(arro(.03, .09, .082, .012), 'guanto', -.04, 0, 0); for (let i = 0; i < 4; i++) { const g = tor(.034, .0105, 8, 16, 4.3); g.rotateX(PI / 2); c.add(g, 'guanto', 0, -.031 + i * .0207, 0, 0, 2.2, 0); }
      c.add(new T.CapsuleGeometry(.0115, .045, 4, 10), 'guanto', -.005, .05, .03, .5, 0, -.9).add(cil(.034, .038, .07, 16), 'guanto', -.085, -.004, 0, 0, 0, PI / 2).add(cil(.04, .04, .018, 16), 'tuta', -.122, -.004, 0, 0, 0, PI / 2).chiudi(); return c.g; };
    const stivale = n => { const c = reg(pre + n, new Corpo('stivale')); c.add(arro(.27, .028, .1, .012), 'gomma', .055, .014, 0).add(arto([[.02, .052, .047, -.045], [.1, .046, .043, -.05], [.17, .046, .045, -.05]], 14), 'stivale').add(sfe(.06, 16, 12), 'stivale', .1, .05, 0, 0, 0, 0, [1.55, .6, .82]).add(sfe(.05, 14, 10), 'stivale', -.04, .05, 0, 0, 0, 0, [1.1, .85, .92]).chiudi(); return c.g; };

    /* --- leva del collettivo: a sinistra del sedile, con la manopola del motore --- */
    const lc = reg(pre + 'levaColl', new Corpo('levaColl')); C.lc = lc.g; lc.g.position.set(-.14, .3, -.3); C.g.add(lc.g);
    lc.add(cil(.017, .017, .4, 16), 'coll', .2, 0, 0, 0, 0, PI / 2).add(cil(.025, .025, .12, 20), 'gomma', .33, 0, 0, 0, 0, PI / 2).add(arro(.075, .05, .055, .012), 'plast', .435, .004, 0).add(cil(.008, .008, .02, 8), 'rosso', .44, .035, .012).add(cil(.035, .035, .07, 18), 'brunito', 0, 0, 0, PI / 2);
    for (let i = 0; i < 5; i++) lc.add(tor(.026, .003, 6, 16), 'plast', .285 + i * .022, 0, 0, 0, PI / 2);
    lc.chiudi(); const sup = reg(pre + 'supColl', new Corpo('supColl')); sup.add(box(.06, .3, .03), 'brunito', -.14, .15, -.345).add(box(.06, .3, .03), 'brunito', -.14, .15, -.255).chiudi(); C.g.add(sup.g);
    const mS = mano('manoS'); mS.position.set(.33, 0, 0); mS.rotation.z = -PI / 2; lc.g.add(mS);
    /* --- barra del ciclico: fra le ginocchia --- */
    const ci = reg(pre + 'barra', new Corpo('barra')); C.ci = ci.g; ci.g.position.set(.36, .06, 0); C.g.add(ci.g);
    ci.add(tubo([[0, 0, 0], [0, .22, 0], [-.045, .4, 0], [-.06, .5, 0]], .014, 24, 10), 'cicl').add(new T.CapsuleGeometry(.021, .1, 6, 16), 'gomma', -.06, .56, 0).add(arro(.05, .045, .05, .014), 'plast', -.055, .64, 0).add(cil(.008, .008, .014, 8), 'rosso', -.07, .668, 0).add(cil(.006, .006, .016, 8), 'bianco', -.045, .668, .012);
    ci.chiudi(); const cu = reg(pre + 'cuffia', new Corpo('cuffia')); cu.add(lathe([[.02, .14], [.035, .12], [.05, .06], [.075, .01], [.09, 0], [0, 0]], 20), 'gomma', .36, .001, 0).chiudi(); C.g.add(cu.g);
    const mD = mano('manoD'); mD.position.set(-.06, .56, 0); mD.rotation.y = .55; ci.g.add(mD);
    /* --- pedaliera --- */
    C.ped = {}; for (const [s, z] of [['S', -.12], ['D', .12]]) { const p = reg(pre + 'pedale' + s, new Corpo('pedale')), g = p.g; p.add(arro(.022, .15, .1, .008), 'allum', .77, .27, 0, 0, 0, -.5).add(cil(.011, .011, .26, 10), 'brunito', .81, .15, -.04, 0, 0, .28).add(cil(.011, .011, .26, 10), 'brunito', .81, .15, .04, 0, 0, .28).add(cil(.02, .02, .12, 12), 'brunito', .85, .03, 0, PI / 2).chiudi(); g.position.z = z; C.g.add(g);
      const b = stivale('stivale' + s); b.position.set(.595, .035, 0); b.rotation.z = .62; g.add(b); C.ped[s] = { g, b }; }

    /* --- cinematica: col 0..1, cx, cy, ped in -1..1 --- */
    const A = v3(), B = v3(), u = v3(), inv = new T.Matrix4(), loc = (o, x, y, z, out) => out.set(x, y, z).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
    C.aggiorna = (col, cx, cy, ped) => {
      C.lc.rotation.z = .14 + col * .4; C.ci.rotation.set(cx * .17, 0, -cy * .19); C.ped.D.g.position.x = .045 * ped; C.ped.S.g.position.x = -.045 * ped;
      C.g.updateMatrixWorld(true); inv.copy(C.g.matrixWorld).invert();
      for (const [s, m, z] of [['S', mS, -1], ['D', mD, 1]]) {
        loc(tr, 0, .445, z * .2, A); loc(m, -.13, -.004, 0, B); u.set(-.35, -1, z * .75); const k = M.ginocchio(A, B, LB, LA, u); M.tra(AR[s][0], A, k); M.tra(AR[s][1], k, B);
        A.set(0, .4, z * .09); loc(C.ped[s].b, -.05, .17, 0, B); u.set(.15, 1, z * .22); const g = M.ginocchio(A, B, LC, LG, u); M.tra(GA[s][0], A, g); M.tra(GA[s][1], g, B);
      }
    };
    C.aggiorna(.4, 0, 0, 0);
    return C;
  };

  /* =====================================================================
     PAESAGGIO: cielo, campagna, campo di volo, colline
     ===================================================================== */
  M.mondo = () => {
    const W = { g: new T.Group() }; let seme = 11; const rnd = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
    const cielo = new T.Mesh(new T.SphereGeometry(3400, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { sole: { value: v3(-9, 26, 12).normalize() } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 sole; varying vec3 d; void main(){ vec3 n=normalize(d); float h=max(n.y,0.); vec3 c=mix(vec3(.80,.89,.96),vec3(.20,.44,.82),pow(h,.55)); c=mix(c,vec3(.86,.90,.92),smoothstep(.06,-.02,n.y)); float s=max(dot(n,sole),0.); c+=vec3(1.,.93,.8)*(pow(s,600.)*4.+pow(s,24.)*.18); gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    cielo.renderOrder = -2; cielo.frustumCulled = false; W.g.add(cielo);
    /* campagna: campi a suddivisione irregolare, filari, strade */
    const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    const tinte = ['#5f7f38', '#6b8a3e', '#7a9144', '#8f964a', '#537532', '#a39a55', '#857f40', '#5d7d3c', '#ad9f62', '#6f7f39'];
    const campo = (a, b, w, h, n) => { if (n > 0 && (w > 300 || h > 300 || (rnd() > .25 && Math.min(w, h) > 150))) { if (w > h) { const k = w * (.35 + rnd() * .3); campo(a, b, k, h, n - 1); campo(a + k, b, w - k, h, n - 1); } else { const k = h * (.35 + rnd() * .3); campo(a, b, w, k, n - 1); campo(a, b + k, w, h - k, n - 1); } return; }
      x.fillStyle = tinte[Math.floor(rnd() * tinte.length)]; x.fillRect(a, b, w, h); x.save(); x.beginPath(); x.rect(a + 3, b + 3, w - 6, h - 6); x.clip();
      if (rnd() > .35) { x.strokeStyle = `rgba(${rnd() > .5 ? '40,60,20' : '120,105,60'},${.14 + rnd() * .14})`; x.lineWidth = 1.5 + rnd() * 1.5; const o = rnd() > .5, p = 5 + rnd() * 6; for (let k = 0; k < Math.max(w, h); k += p) { x.beginPath(); o ? (x.moveTo(a, b + k), x.lineTo(a + w, b + k)) : (x.moveTo(a + k, b), x.lineTo(a + k, b + h)); x.stroke(); } }
      for (let k = 0; k < w * h / 260; k++) { x.fillStyle = `rgba(${rnd() > .5 ? '30,50,15' : '210,200,140'},${rnd() * .09})`; x.beginPath(); x.arc(a + rnd() * w, b + rnd() * h, 1 + rnd() * 4, 0, 7); x.fill(); } x.restore();
      x.strokeStyle = 'rgba(52,74,34,.75)'; x.lineWidth = 5; x.strokeRect(a, b, w, h); };
    x.fillStyle = '#6f7f39'; x.fillRect(0, 0, S, S); campo(0, 0, S, S, 5);
    x.strokeStyle = '#b8b4a4'; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 610); x.bezierCurveTo(600, 560, 1300, 700, S, 610); x.moveTo(1420, 0); x.bezierCurveTo(1340, 700, 1500, 1400, 1420, S); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.5; x.setLineDash([14, 16]); x.stroke(); x.setLineDash([]);
    const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 16; const LT = 900, NR = 8; tx.repeat.set(NR, NR);
    const suolo = new T.Mesh(new T.PlaneGeometry(LT * NR, LT * NR), new T.MeshStandardMaterial({ map: tx, roughness: 1, metalness: 0 })); suolo.rotation.x = -PI / 2; suolo.receiveShadow = true; W.g.add(suolo);
    /* campo di volo attorno all'origine */
    const cm = W.campo = new T.Group(); W.g.add(cm);
    const c2 = document.createElement('canvas'); c2.width = c2.height = 1024; const y = c2.getContext('2d'); y.fillStyle = '#9b9fa2'; y.fillRect(0, 0, 1024, 1024);
    for (let k = 0; k < 5000; k++) { y.fillStyle = `rgba(${rnd() > .5 ? '60,62,66' : '220,222,224'},${rnd() * .09})`; y.fillRect(rnd() * 1024, rnd() * 1024, 2 + rnd() * 7, 2 + rnd() * 7); } y.strokeStyle = 'rgba(70,72,76,.5)'; y.lineWidth = 2; for (let k = 128; k < 1024; k += 128) { y.beginPath(); y.moveTo(k, 0); y.lineTo(k, 1024); y.moveTo(0, k); y.lineTo(1024, k); y.stroke(); }
    y.strokeStyle = '#f2f2ee'; y.lineWidth = 16; y.beginPath(); y.arc(512, 512, 190, 0, 7); y.stroke(); y.fillStyle = '#f2f2ee'; y.fillRect(430, 410, 34, 204); y.fillRect(560, 410, 34, 204); y.fillRect(430, 495, 164, 34); y.strokeStyle = '#e6b800'; y.lineWidth = 8; y.strokeRect(190, 190, 644, 644); y.beginPath(); y.moveTo(512, 190); y.lineTo(512, 0); y.stroke();
    const tp = new T.CanvasTexture(c2); tp.colorSpace = T.SRGBColorSpace; tp.anisotropy = 16; const pz = new T.Mesh(new T.PlaneGeometry(56, 56), new T.MeshStandardMaterial({ map: tp, roughness: .93, polygonOffset: true, polygonOffsetFactor: -1 })); pz.rotation.x = -PI / 2; pz.rotation.z = -PI / 2; pz.position.y = .04; pz.receiveShadow = true; cm.add(pz);
    const ed = new Corpo('campo');                                           // aviorimessa, palazzina, manica a vento
    ed.add(box(40, 11, 26), 'lamiera', -110, 5.5, -172).add(cil(13.5, 13.5, 40, 40, false), 'lamiera', -110, 10.3, -172, 0, 0, PI / 2, [.42, 1, 1]).add(box(26, 8.5, .3), 'brunito', -110, 4.25, -158.9).add(box(16, 6, 11), 'cemento', -146, 3, -166).add(box(16.6, .5, 11.6), 'tetto', -146, 6.2, -166).add(box(9, 2.2, .2), 'brunito', -146, 3.6, -160.4)
      .add(cil(.1, .14, 8, 10), 'bianco', 74, 4, -82).add(new T.ConeGeometry(.6, 3, 16, 1, true), 'rosso', 75.5, 7.7, -82, 0, 0, -PI / 2);
    ed.chiudi(); cm.add(ed.g);
    /* alberi ripetuti attorno all'elicottero */
    const chioma = (() => { const g = new T.IcosahedronGeometry(1, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + .22 * Math.sin(P.getX(i) * 5.1 + P.getY(i) * 3.3) * Math.cos(P.getZ(i) * 4.7); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * .95, P.getZ(i) * k); } { const N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const l = Math.hypot(P.getX(i), P.getY(i), P.getZ(i)); N.setXYZ(i, P.getX(i) / l, P.getY(i) / l, P.getZ(i) / l); } } return g; })();
    const NA = 150, PA = 760, chi = new T.InstancedMesh(chioma, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), NA * 2), tro = new T.InstancedMesh(cil(.12, .2, 1, 8), new T.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 }), NA), al = [], cc = new T.Color();
    for (let i = 0; i < NA; i++) { al.push([rnd() * PA, rnd() * PA, 2.6 + rnd() * 2.4, rnd()]); for (const k of [0, 1]) chi.setColorAt(i * 2 + k, cc.setHSL(.24 + rnd() * .08, .38 + rnd() * .2, .2 + rnd() * .1)); } chi.frustumCulled = tro.frustumCulled = false; chi.castShadow = true; W.g.add(chi, tro);
    /* nubi e colline lontane */
    const NN = 90, nu = new T.InstancedMesh(new T.IcosahedronGeometry(1, 3), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xaab4c0, emissiveIntensity: .55, fog: false }), NN), nv = []; for (let i = 0; i < 15; i++) { const a = rnd() * 3000, b = rnd() * 3000, h = 330 + rnd() * 240; for (let k = 0; k < 6; k++) nv.push([a + (k - 2.5) * 42 + rnd() * 20, b + rnd() * 50, h + rnd() * 16, 34 + (2.5 - Math.abs(k - 2.5)) * 15]); } nu.frustumCulled = false; W.g.add(nu);
    { const n = 120, P = [], Cc = [], I = [], c0 = new T.Color(0x6f8c8f), c1 = new T.Color(0x9fb4c0); for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, r = 2500, h = 150 + 130 * (Math.sin(a * 5) * .5 + .5) + 110 * (Math.sin(a * 13 + 1) * .5 + .5) + 60 * Math.sin(a * 31); P.push(r * Math.cos(a), -20, r * Math.sin(a), (r + 260) * Math.cos(a), Math.max(40, h), (r + 260) * Math.sin(a)); Cc.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b); } for (let i = 0; i < n; i++) { const a = 2 * i; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: true })); m.frustumCulled = false; W.colline = m; W.g.add(m); }
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = v3(), po = v3(), wr = (v, L) => ((v % L) + L) % L - L / 2;
    /* px, pz0: posizione dell'elicottero; h: quota dei pattini sul suolo (tutto in unità) */
    W.aggiorna = (px, h, pz0) => {
      const yS = W.yS = -6.26 - h; suolo.position.y = yS; tx.offset.set((px / LT) % 1, (-pz0 / LT) % 1); cm.position.set(-px, yS, -pz0); cm.visible = Math.hypot(px, pz0) < 1500; W.colline.position.y = yS;
      for (let i = 0; i < NA; i++) { const a = al[i], X = wr(a[0] - px, PA), Z = wr(a[1] - pz0, PA), wx = X + px, wz = Z + pz0, dh = Math.hypot(X, Z), kk = Math.min(1, Math.max(0, (dh - 62) / 34)), s = Math.hypot(wx, wz) < 60 || (Math.abs(wx + 120) < 50 && Math.abs(wz + 168) < 40) ? .0001 : Math.max(.0001, a[2] * kk * kk * (3 - 2 * kk));
        q.setFromEuler(e.set(0, a[3] * 6, 0)); m.compose(po.set(X, yS + s * 2.1, Z), q, sc.set(s * .95, s * 1.15, s * .95)); chi.setMatrixAt(i * 2, m); m.compose(po.set(X + s * .4, yS + s * 1.45, Z + s * .3), q, sc.set(s * .7, s * .7, s * .7)); chi.setMatrixAt(i * 2 + 1, m); m.compose(po.set(X, yS + s * .75, Z), q, sc.set(s, s * 1.5, s)); tro.setMatrixAt(i, m); }
      for (let i = 0; i < nv.length; i++) { const a = nv[i]; m.makeScale(a[3], a[3] * .55, a[3]); m.setPosition(wr(a[0] - px * .6, 3000), yS + a[2], wr(a[1] - pz0 * .6, 3000)); nu.setMatrixAt(i, m); }
      chi.instanceMatrix.needsUpdate = tro.instanceMatrix.needsUpdate = nu.instanceMatrix.needsUpdate = true;
    };
    return W;
  };

  /* =====================================================================
     GIROSCOPIO da banco (Figura 14 degli appunti): disco su uno snodo, fermo o in rotazione
     ===================================================================== */
  M.giroscopio = () => {
    const G = { g: new T.Group(), corpi: {} }, ba = G.corpi.base = new Corpo('base');
    ba.add(lathe([[0, -2.3], [1.05, -2.3], [1.05, -2.2], [.3, -2.0], [.13, -1.7], [.1, -.14], [0, -.14]], 40), 'brunito').add(sfe(.17, 24, 16), 'cromo').chiudi(); G.g.add(ba.g);
    const inc = G.inc = new T.Group(), gira = G.gira = new T.Group(); inc.add(gira); G.g.add(inc);
    const d = G.corpi.disco = new Corpo('disco'); d.add(lathe([[.22, -.07], [2.38, -.07], [2.5, -.035], [2.5, .035], [2.38, .07], [.22, .07], [.22, -.07]], 80), 'allum').add(cil(.34, .34, .26, 32), 'acciaio').add(tor(2.3, .03, 8, 80), 'brunito', 0, .07, 0, PI / 2);
    for (let i = 0; i < 8; i++) d.add(box(1.85, .012, i % 2 ? .1 : .22), 'brunito', 1.3 * Math.cos(i * PI / 4), .074, -1.3 * Math.sin(i * PI / 4), 0, i * PI / 4, 0); d.add(box(.3, .014, .3), 'rosso', 2.2, .076, 0).chiudi(); gira.add(d.g);
    const q = new T.Quaternion(), n = v3(), UP = v3(0, 1, 0);
    G.aggiorna = (nx, nz, spin) => { n.set(nx, 1, nz).normalize(); q.setFromUnitVectors(UP, n); inc.quaternion.copy(q); gira.rotation.y = spin; };
    return G;
  };

  /* =====================================================================
     SEZIONE DI PALA con la struttura interna (Figura 24 degli appunti)
     ===================================================================== */
  M.sezionePala = () => {
    const S = { g: new T.Group(), corpi: {} }, c = 3.4, Ls = 4.2, { su, gi } = M.naca(0, 0, .12, 24), giro = [...su, ...gi.slice(1, -1).reverse()].map(([x, y]) => [(x - .25) * c, y * c]);
    const co = S.corpi.pezzo = new Corpo('pezzo'); M.MAT.composito = [0x24282d, .1, .5];
    co.add(M.liscia(lastra(giro, Ls), .75), 'composito');
    const le = [...su.filter(p => p[0] < .1), ...gi.filter(p => p[0] < .1).slice(1).reverse()].map(([x, y]) => [(x - .25) * c - .012, y * c * 1.03]); co.add(M.liscia(lastra(le, Ls - .01), .75), 'acciaio').chiudi(); S.g.add(co.g);
    /* faccia del taglio disegnata su tela */
    const Wc = 2048, Hc = 300, cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc; const x = cv.getContext('2d'), X = u => u * Wc, Y = v => Hc / 2 - v * Wc, tr = (pts, k = 1) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(X(a), Y(b * k)) : x.moveTo(X(a), Y(b * k))); x.closePath(); }, tutto = [...su, ...gi.slice(1, -1).reverse()];
    x.fillStyle = '#1c1f23'; x.fillRect(0, 0, Wc, Hc); x.save(); tr(tutto); x.clip();
    x.fillStyle = '#c9c241'; x.fillRect(0, 0, Wc, Hc); x.strokeStyle = '#6d6a1c'; x.lineWidth = 2.5; const r = 13; for (let j = -1; j < Hc / (r * 1.5) + 1; j++) for (let i = -1; i < Wc / (r * 1.732) + 1; i++) { const cx = i * r * 1.732 + (j % 2 ? r * .866 : 0), cy = j * r * 1.5; x.beginPath(); for (let k = 0; k < 6; k++) { const a = PI / 6 + k * PI / 3; k ? x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)) : x.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); x.stroke(); }
    const sp0 = .045, sp1 = .33, den = p => p[0] >= sp0 && p[0] <= sp1, D = [...su.filter(den), ...gi.filter(den).reverse()];
    x.fillStyle = '#b9c0c7'; tr(D); x.fill(); x.fillStyle = '#2a2e33'; { const inn = [...su.filter(den).map(([a, b]) => [.06 + (a - sp0) * .86, b * .7]), ...gi.filter(den).reverse().map(([a, b]) => [.06 + (a - sp0) * .86, b * .7])]; tr(inn); x.fill(); }
    x.fillStyle = '#e9edf0'; x.fillRect(0, 0, X(sp0), Hc); x.fillStyle = '#8d949b'; x.fillRect(X(sp1), 0, 9, Hc); x.fillStyle = '#30343a'; x.fillRect(X(.93), 0, Wc, Hc); x.restore();
    x.lineWidth = 16; x.strokeStyle = '#30343a'; tr(tutto); x.stroke(); x.lineWidth = 5; x.strokeStyle = '#d9d2a8'; tr(tutto, .86); x.save(); x.beginPath(); x.rect(X(sp1), 0, Wc, Hc); x.clip(); tr(tutto, .9); x.stroke(); x.restore();
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 16; const sh = new T.Shape(giro.map(p => new T.Vector2(...p))), fg = new T.ShapeGeometry(sh, 4), U = fg.attributes.uv, P = fg.attributes.position;
    for (let i = 0; i < U.count; i++) U.setXY(i, P.getX(i) / c + .25, .5 + P.getY(i) / c * Wc / Hc); const fm = new T.Mesh(fg, new T.MeshStandardMaterial({ map: tx, roughness: .55, metalness: .1 })); fm.position.z = Ls / 2 + .003; S.g.add(fm);
    S.punto = (u, v) => v3((u - .25) * c, v * c, Ls / 2).applyMatrix4(S.g.matrixWorld); S.c = c;
    return S;
  };

  /* =====================================================================
     LUCE D'AMBIENTE: cielo e riflettori disegnati in una scena e filtrati (PMREM)
     ===================================================================== */
  M.ambiente = R => {
    const s = new T.Scene(), sh = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=n.y>0.? mix(vec3(.82,.86,.9),vec3(.26,.44,.82),pow(n.y,.6)) : mix(vec3(.5,.5,.48),vec3(.17,.165,.15),pow(-n.y,.5)); gl_FragColor=vec4(c,1.); }' });
    s.add(new T.Mesh(new T.SphereGeometry(60, 32, 16), sh));
    const luce = (x, y, z, w, h, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k * .97, k * .92), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    luce(-18, 40, 24, 16, 16, 13); luce(30, 22, -10, 26, 14, 2.6); luce(-30, 12, -26, 20, 16, 1.8); luce(4, 30, 34, 30, 10, 2.1);
    const pm = new T.PMREMGenerator(R), t = pm.fromScene(s, .035).texture; pm.dispose(); return t;
  };
})();
