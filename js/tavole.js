/* tavole.js — disegni 2D su canvas: profilo con la corrente, grafico del giro, peso sulla molla */
(function () {
  'use strict';
  const V = window.TAV = {}, rad = Math.PI / 180, INK = '#15181d';
  const it = (v, d = 1) => (Math.abs(v) < .5 * 10 ** -d ? 0 : v).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
  V.it = it;
  /* scala del passo: blu = poco, rosso = molto */
  const A = [47, 125, 225], B = [186, 193, 200], C = [224, 49, 31];
  V.rgb = t => { t = Math.max(0, Math.min(1, t)); const [p, q, k] = t < .5 ? [A, B, t * 2] : [B, C, t * 2 - 1]; return p.map((v, i) => v + (q[i] - v) * k); };
  V.css = t => `rgb(${V.rgb(t).map(Math.round).join(',')})`;

  V.adatta = cv => { const d = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return [x, w, h]; };
  const fr = (x, x0, y0, x1, y1, sp, col, punta = 4) => { const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); if (l < 2) return; const t = Math.min(sp * punta, l * .6), b = t * .5, xb = x1 - t * Math.cos(a), yb = y1 - t * Math.sin(a); x.strokeStyle = x.fillStyle = col; x.lineWidth = sp; x.lineCap = 'butt'; x.beginPath(); x.moveTo(x0, y0); x.lineTo(xb, yb); x.stroke(); x.beginPath(); x.moveTo(x1, y1); x.lineTo(xb - b * Math.sin(a), yb + b * Math.cos(a)); x.lineTo(xb + b * Math.sin(a), yb - b * Math.cos(a)); x.closePath(); x.fill(); };
  V.freccia = fr;

  /* ------------------------------------------------------------------
     Profilo di Joukowski in corrente potenziale (condizione di Kutta).
     Il profilo è a sinistra il bordo d'attacco; la pala corre verso sinistra,
     quindi l'aria arriva da sinistra. */
  const cx = -.085, cy = 0, a2 = (1 - cx) ** 2 + cy * cy, a = Math.sqrt(a2), bk = Math.asin(cy / a);
  const vel = (X, Y, al) => { // velocità (in unità di V) nel riferimento del profilo; null se il punto è interno
    const qr = (X * X - Y * Y) / 4 - 1, qi = X * Y / 2, m = Math.hypot(qr, qi); let sr = Math.sqrt((m + qr) / 2), si = Math.sqrt((m - qr) / 2) * (qi < 0 ? -1 : 1);
    let zr = X / 2 + sr, zi = Y / 2 + si; const wr = X / 2 - sr, wi = Y / 2 - si; if (Math.hypot(wr - cx, wi - cy) > Math.hypot(zr - cx, zi - cy)) { zr = wr; zi = wi; }
    const pr = zr - cx, pi = zi - cy, r2 = pr * pr + pi * pi; if (r2 < a2 * 1.003) return null;
    const p2r = (pr * pr - pi * pi) / (r2 * r2), p2i = -2 * pr * pi / (r2 * r2), ca = Math.cos(al), sa = Math.sin(al), G = 2 * a * Math.sin(al + bk);
    let ur = ca - a2 * (ca * p2r - sa * p2i) + G * pi / r2, ui = -sa - a2 * (ca * p2i + sa * p2r) + G * pr / r2;
    const z2 = zr * zr - zi * zi, z3 = 2 * zr * zi, zm = z2 * z2 + z3 * z3, dr = 1 - z2 / zm, di = z3 / zm, dm = dr * dr + di * di; // 1 - 1/z²
    return [(ur * dr + ui * di) / dm, -(ui * dr - ur * di) / dm];
  };
  V.vel = vel;
  const sag = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * 2 * Math.PI, zr = cx + a * Math.cos(t), zi = cy + a * Math.sin(t), m = zr * zr + zi * zi; sag.push([zr + zr / m, zi - zi / m]); }
  const NP = 420, pt = []; const semina = (p, tutto) => { p.x = tutto ? -4.6 + Math.random() * 9.2 : -4.6; p.y = -2.7 + Math.random() * 5.4; p.s = []; };
  for (let i = 0; i < NP; i++) { const p = {}; semina(p, true); pt.push(p); }

  /* o: {theta, phi, corda, piano, alfa, fi, L, dt, forza} angoli in radianti */
  V.profilo = (cv, o) => {
    const [x, w, h] = V.adatta(cv); x.clearRect(0, 0, w, h);
    const S = Math.min(w / 8.2, h / 5.6), ox = w * .5, oy = h * .56, f = Math.max(15, Math.min(30, S * .24)), ct = Math.cos(o.theta), st = Math.sin(o.theta), al = o.theta - o.phi;
    const P = (X, Y) => [ox + X * S, oy - Y * S];
    /* corrente */
    const hh = Math.min(o.dt, .04) * 1.9; x.lineCap = 'round';
    for (const p of pt) {
      const v1 = (X, Y) => { const u = vel(X * ct - Y * st, X * st + Y * ct, al); return u && [u[0] * ct + u[1] * st, -u[0] * st + u[1] * ct]; };
      if (hh > 0) { const u = v1(p.x, p.y); if (!u) { semina(p); continue; } const m = v1(p.x + u[0] * hh / 2, p.y + u[1] * hh / 2) || u; p.x += m[0] * hh; p.y += m[1] * hh; p.v = Math.hypot(m[0], m[1]); p.s.push(p.x, p.y); if (p.s.length > 26) p.s.splice(0, 2); if (p.x > 4.7 || Math.abs(p.y) > 3.2) { semina(p); continue; } }
      if (p.s.length < 4) continue;
      const k = Math.max(0, Math.min(1, ((p.v || 1) - .75) / .75)); x.strokeStyle = `rgba(${Math.round(120 - 95 * k)},${Math.round(175 - 80 * k)},${Math.round(205 - 15 * k)},${.35 + .5 * k})`; x.lineWidth = Math.max(1.4, S * .018) * (1 + k * .6);
      x.beginPath(); for (let i = 0; i < p.s.length; i += 2) { const q = P(p.s[i], p.s[i + 1]); i ? x.lineTo(...q) : x.moveTo(...q); } x.stroke();
    }
    const R = (X, Y) => P(X * ct + Y * st, -X * st + Y * ct); // dal riferimento del profilo allo schermo
    x.font = `600 ${f}px Barlow, sans-serif`; x.textBaseline = 'middle';
    const scritta = (t, X, Y, al2 = 'left', col = INK) => { x.textAlign = al2; x.lineWidth = f * .32; x.lineJoin = 'round'; x.strokeStyle = 'rgba(251,251,248,.94)'; x.strokeText(t, X, Y); x.fillStyle = col; x.fillText(t, X, Y); };
    /* piano di rotazione */
    if (o.piano) { x.strokeStyle = INK; x.lineWidth = 2; x.setLineDash([14, 7, 3, 7]); x.beginPath(); x.moveTo(...P(-3.8, 0)); x.lineTo(...P(3.9, 0)); x.stroke(); x.setLineDash([]); { const q = P(3.9, 0); scritta('piano di rotazione', q[0], q[1] - f * .85, 'right'); } }
    /* profilo */
    x.beginPath(); sag.forEach((p, i) => { const q = R(...p); i ? x.lineTo(...q) : x.moveTo(...q); }); x.closePath(); x.fillStyle = '#d3dbe4'; x.fill(); x.lineWidth = Math.max(3, S * .035); x.lineJoin = 'round'; x.strokeStyle = INK; x.stroke();
    if (o.corda) { x.strokeStyle = '#e0311f'; x.lineWidth = Math.max(2.5, S * .028); x.beginPath(); x.moveTo(...R(-3.55, 0)); x.lineTo(...R(2, 0)); x.stroke(); { const q = R(-3.55, 0); scritta('corda', q[0], q[1] - f * .85, 'center', '#c2230f'); } }
    /* angoli, con vertice dove la corda taglia il piano di rotazione */
    const vr = [0, 0], arco = (r, a0, a1, col, t, dy = 0) => { const q = P(...vr); x.strokeStyle = col; x.lineWidth = Math.max(3, S * .032); x.beginPath(); x.arc(q[0], q[1], r * S, Math.PI + a0, Math.PI + a1, a1 < a0); x.stroke(); const m = (a0 + a1) / 2; scritta(t, q[0] - Math.cos(m) * (r * S + f * .75), q[1] - Math.sin(m) * (r * S + f * .75) + dy, 'center', col); };
    x.font = `700 ${f * 1.35}px Barlow, sans-serif`;
    if (o.piano && o.corda) { arco(o.alfa ? 3.45 : 2.6, 0, o.theta, '#c2230f', 'θ'); }
    if (o.alfa) { // direzione dell'aria relativa e incidenza
      const q = P(...vr), l = 3.7; x.strokeStyle = '#1c5f86'; x.lineWidth = 3; x.beginPath(); x.moveTo(...q); x.lineTo(q[0] - l * S * Math.cos(o.phi), q[1] - l * S * Math.sin(o.phi)); x.stroke();
      arco(2.5, o.phi, o.theta, '#0b8a5f', 'α'); arco(2.95, 0, o.phi, '#1c5f86', 'φ', f * .95);
    }
    x.font = `600 ${f}px Barlow, sans-serif`;
    if (o.L) { const l = Math.max(0, Math.sin(al + bk) / Math.sin(12 * rad + bk)) * 2.05, b = R(-1.05, .1), e = [b[0] + l * S * Math.sin(o.phi), b[1] - l * S * Math.cos(o.phi)]; fr(x, ...b, ...e, Math.max(9, S * .11), INK, 3); x.font = `700 ${f * 1.25}px Barlow, sans-serif`; scritta('portanza', e[0] + f * .9, Math.max(f, e[1] + f * .7)); x.font = `600 ${f}px Barlow, sans-serif`; }
    { const y = -2.25, b = P(-3.9, y), e = P(-2.7, y - 1.2 * Math.tan(o.phi)); fr(x, ...b, ...e, Math.max(5, S * .055), '#1c5f86', 4); scritta('aria', e[0] + f * .5, e[1], 'left', '#1c5f86'); const c = P(3.9, 2.35), d = P(2.7, 2.35); fr(x, ...c, ...d, Math.max(5, S * .055), INK, 4); scritta('la pala va di qua', d[0] - f * .5, d[1], 'right'); }
  };

  /* ------------------------------------------------------------------
     Un giro della pala: passo (colorato) e quota (tratteggio) in funzione dell'azimut.
     o: {th0, Ax, Az, b0, psi, beta, quarto, tutte, Aref} */
  V.giro = (cv, o) => {
    const [x, w, h] = V.adatta(cv); x.clearRect(0, 0, w, h); const f = Math.max(13, Math.min(19, h * .1)), l = f * 3, r = f * 1.2, t = f * 1.9, b = f * 1.75, W = w - l - r, H = h - t - b;
    const X = p => l + W * p / 360, th = p => (o.th0 - o.Ax * Math.sin(p * rad) - o.Az * Math.cos(p * rad)) / rad, Y = v => t + H * (1 - v / 20), be = p => (o.b0 + o.Ax * Math.cos(p * rad) - o.Az * Math.sin(p * rad)) / rad, Yb = v => t + H * (1 - (v + 7) / 21);
    x.font = `500 ${f}px Barlow, sans-serif`; x.textBaseline = 'middle'; x.lineCap = 'butt';
    x.strokeStyle = '#d5dad7'; x.lineWidth = 1; for (const v of [0, 5, 10, 15, 20]) { x.beginPath(); x.moveTo(l, Y(v)); x.lineTo(l + W, Y(v)); x.stroke(); if (v % 10 === 0) { x.fillStyle = INK; x.textAlign = 'right'; x.fillText(v + '°', l - 7, Y(v)); } }
    ['coda · 3', 'destra · 4', 'muso · 1', 'sinistra · 2', 'coda · 3'].forEach((n, i) => { x.strokeStyle = '#aab2ae'; x.beginPath(); x.moveTo(X(i * 90), t); x.lineTo(X(i * 90), t + H + 5); x.stroke(); x.fillStyle = INK; x.textAlign = i === 0 ? 'left' : i === 4 ? 'right' : 'center'; x.fillText(n, i === 0 ? l - 4 : X(i * 90), t + H + f * .98); });
    const A = Math.hypot(o.Ax, o.Az), pm = ((Math.atan2(-o.Ax, -o.Az) / rad) + 360) % 360, ph = (pm + 90) % 360;
    if (o.quarto && A > .5 * rad) { const p1 = pm, p2 = pm + 90; x.fillStyle = 'rgba(255,210,31,.42)'; if (p2 <= 360.5) x.fillRect(X(p1), t, X(p2) - X(p1), H); else { x.fillRect(X(p1), t, X(360) - X(p1), H); x.fillRect(X(0), t, X(p2 - 360) - X(0), H); } x.fillStyle = INK; x.textAlign = 'center'; x.font = `700 ${f}px Barlow, sans-serif`; const c = (p2 <= 360 ? (p1 + p2) / 2 : (360 - p1 > p2 - 360 ? (p1 + 360) / 2 : (p2 - 360) / 2)); x.fillText('90°', X(c), t + H - f * .8); x.font = `500 ${f}px Barlow, sans-serif`; }
    if (o.beta) { x.strokeStyle = INK; x.lineWidth = 2.5; x.setLineDash([8, 6]); x.beginPath(); for (let p = 0; p <= 360; p += 4) p ? x.lineTo(X(p), Yb(be(p))) : x.moveTo(X(p), Yb(be(p))); x.stroke(); x.setLineDash([]); }
    x.lineWidth = Math.max(4, h * .026); x.lineCap = 'round'; for (let p = 0; p < 360; p += 4) { x.strokeStyle = V.css(.5 + (th(p + 2) * rad - o.th0) / (2 * o.Aref)); x.beginPath(); x.moveTo(X(p), Y(th(p))); x.lineTo(X(p + 4), Y(th(p + 4))); x.stroke(); }
    const punto = (p, k, y, pieno) => { x.beginPath(); x.arc(X(p), y, k, 0, 7); x.fillStyle = pieno || '#fff'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); };
    for (let k = o.tutte ? 2 : 0; k >= 0; k--) { const p = ((o.psi / rad + 120 * k) % 360 + 360) % 360; if (!k) { x.strokeStyle = INK; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X(p), t); x.lineTo(X(p), t + H); x.stroke(); if (o.beta) punto(p, f * .34, Yb(be(p))); } punto(p, f * (k ? .4 : .52), Y(th(p)), k ? '#fff' : V.css(.5 + (th(p) * rad - o.th0) / (2 * o.Aref))); }
    /* legenda in alto */
    let u = l; x.textAlign = 'left'; const yl = f * .85; const g = x.createLinearGradient(u, 0, u + 34, 0); g.addColorStop(0, V.css(0)); g.addColorStop(.5, V.css(.5)); g.addColorStop(1, V.css(1)); x.strokeStyle = g; x.lineWidth = 5; x.lineCap = 'butt'; x.beginPath(); x.moveTo(u, yl); x.lineTo(u + 34, yl); x.stroke(); x.fillStyle = INK; const s1 = 'passo della pala'; x.fillText(s1, u + 41, yl); u += 41 + x.measureText(s1).width + 22;
    if (o.beta) { x.strokeStyle = INK; x.lineWidth = 2.5; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(u, yl); x.lineTo(u + 34, yl); x.stroke(); x.setLineDash([]); x.fillText('altezza della pala', u + 41, yl); }
  };

  /* ------------------------------------------------------------------
     Peso appeso a una molla: altezza y in [-1, 1] e velocità u in [-1, 1] */
  V.molla = (cv, y, u) => {
    const [x, w, h] = V.adatta(cv); x.clearRect(0, 0, w, h); const f = Math.max(13, Math.min(18, w * .068)), cx = w * .3, top = h * .07, mid = h * .55, A = h * .2, yy = mid - y * A, R = Math.min(w, h) * .1;
    x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - w * .16, top); x.lineTo(cx + w * .16, top); x.stroke(); x.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const q = cx - w * .15 + i * w * .055; x.beginPath(); x.moveTo(q, top); x.lineTo(q + 7, top - 8); x.stroke(); }
    x.setLineDash([5, 5]); x.strokeStyle = '#8b948f'; for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(cx - w * .24, mid - k * A); x.lineTo(cx + w * .19, mid - k * A); x.stroke(); } x.setLineDash([]);
    const n = 9, y0 = top, y1 = yy - R; x.strokeStyle = INK; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx, y0); for (let i = 0; i < n * 2; i++) x.lineTo(cx + (i % 2 ? 1 : -1) * w * .05, y0 + (y1 - y0) * (i + 1) / (n * 2 + 1)); x.lineTo(cx, y1); x.stroke();
    x.beginPath(); x.arc(cx, yy, R, 0, 7); x.fillStyle = V.css(.5 + u / 2); x.fill(); x.lineWidth = 3; x.stroke();
    if (Math.abs(u) > .08) fr(x, cx, yy, cx, yy - u * h * .17, 5, INK, 3.4);
    x.font = `600 ${f}px Barlow, sans-serif`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = INK; if (u > .93) { x.fillText('sale più', cx + w * .23, mid - f * .6); x.fillText('in fretta', cx + w * .23, mid + f * .6); } if (y > .93) { x.fillText('in cima', cx + w * .23, mid - A); }
  };

  /* ==================================================================
     NUOVE TAVOLE, allineate alle figure della monografia
     ================================================================== */
  const F = window.F, FONT = 'Barlow, sans-serif', COLL = '#0b8a5f', CICL = '#6d35d9', ROSSO = '#c2230f', BLU = '#1c5f86', ARA = '#c26a00';
  const testo = (x, t, X, Y, o = {}) => { x.font = `${o.w || 600} ${o.s || 16}px ${o.f || FONT}`; x.textAlign = o.a || 'left'; x.textBaseline = o.b || 'middle'; if (o.alone !== false) { x.lineWidth = (o.s || 16) * .3; x.lineJoin = 'round'; x.strokeStyle = 'rgba(251,251,248,.94)'; x.strokeText(t, X, Y); } x.fillStyle = o.c || INK; x.fillText(t, X, Y); };
  const arcoFr = (x, cx, cy, r, a0, a1, sp, col) => { x.strokeStyle = x.fillStyle = col; x.lineWidth = sp; x.lineCap = 'butt'; const s = a1 > a0 ? 1 : -1, t = sp * 3.2 / r; x.beginPath(); x.arc(cx, cy, r, a0, a1 - s * t, s < 0); x.stroke(); const ex = cx + r * Math.cos(a1), ey = cy + r * Math.sin(a1), bx = cx + r * Math.cos(a1 - s * t), by = cy + r * Math.sin(a1 - s * t), nx = Math.cos(a1 - s * t), ny = Math.sin(a1 - s * t), b = sp * 1.7; x.beginPath(); x.moveTo(ex, ey); x.lineTo(bx + nx * b, by + ny * b); x.lineTo(bx - nx * b, by - ny * b); x.closePath(); x.fill(); };
  V.testo = testo;

  /* ------------------------------------------------------------------
     Configurazioni (§ 2, Figura 2): sei architetture viste dall'alto, muso a sinistra.
     o: {t, sel: indici in evidenza oppure null} */
  const CONF = ['Rotore di coda', 'Tandem', 'Coassiale', 'Affiancati', 'Intersecanti', 'NOTAR'];
  V.config = (cv, o) => {
    const [x, w, h] = V.adatta(cv); x.clearRect(0, 0, w, h); const col = w > h * 1.15 ? 3 : 2, rig = 6 / col, cw = w / col, ch = h / rig, f = Math.max(14, Math.min(26, cw * .052)), ang = o.t * 2.2;
    const rotore = (cx, cy, R, verso, fase = 0, np = 3, tinta = INK) => { x.strokeStyle = '#8b948f'; x.lineWidth = 1.5; x.setLineDash([6, 6]); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.setLineDash([]); x.strokeStyle = tinta; x.lineWidth = Math.max(3, R * .075); x.lineCap = 'round'; for (let k = 0; k < np; k++) { const a = -verso * ang + fase + k * 2 * Math.PI / np; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + R * .97 * Math.cos(a), cy + R * .97 * Math.sin(a)); x.stroke(); } x.fillStyle = tinta; x.beginPath(); x.arc(cx, cy, R * .09, 0, 7); x.fill(); arcoFr(x, cx, cy, R * .62, verso > 0 ? -.4 : -2.2, verso > 0 ? -2.2 : -.4, Math.max(3, R * .055), ARA); };
    const corpo = (cx, cy, L, W2, coda = 1) => { x.fillStyle = '#f6b400'; x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); x.ellipse(cx, cy, L, W2, 0, 0, 7); x.fill(); x.stroke(); if (coda) { x.beginPath(); x.moveTo(cx + L * .7, cy - W2 * .45); x.lineTo(cx + L * coda, cy - W2 * .12); x.lineTo(cx + L * coda, cy + W2 * .12); x.lineTo(cx + L * .7, cy + W2 * .45); x.closePath(); x.fill(); x.stroke(); } x.fillStyle = '#a9d6ee'; x.beginPath(); x.ellipse(cx - L * .55, cy, L * .28, W2 * .7, 0, 0, 7); x.fill(); x.stroke(); };
    for (let i = 0; i < 6; i++) {
      const cx = (i % col + .5) * cw, cy = (Math.floor(i / col) + .52) * ch, R = Math.min(cw * .27, ch * .33), on = !o.sel || o.sel.includes(i); x.save(); x.globalAlpha = on ? 1 : .2;
      if (i === 0 || i === 5) { corpo(cx - R * .1, cy, R * .5, R * .3, 3.1); rotore(cx - R * .1, cy, R, 1); const tx0 = cx - R * .1 + R * 1.55; if (i === 0) { x.fillStyle = INK; x.fillRect(tx0 - R * .22, cy - R * .2, R * .44, 5); fr(x, tx0, cy + R * .1, tx0, cy + R * .62, Math.max(5, R * .07), INK, 3); arcoFr(x, cx - R * .1, cy, R * 1.22, .55, 1.5, Math.max(4, R * .06), ROSSO); testo(x, 'reazione', cx + R * .75, cy + R * 1.18, { s: f * .8, c: ROSSO }); testo(x, 'spinta', tx0 + f * .5, cy + R * .45, { s: f * .8 }); }
        else { for (const k of [0, 1, 2]) fr(x, tx0 - R * .5 + k * R * .22, cy + R * .1, tx0 - R * .5 + k * R * .22, cy + R * (.42 + k * .1), Math.max(3, R * .045), BLU, 3.4); testo(x, 'getto d’aria', tx0 - R * .3, cy + R * .86, { s: f * .8, c: BLU, a: 'center' }); } }
      if (i === 1) { corpo(cx, cy, R * 1.15, R * .26, 0); rotore(cx - R * .62, cy, R * .72, 1); rotore(cx + R * .62, cy, R * .72, -1, .5); }
      if (i === 2) { corpo(cx, cy, R * .5, R * .3, 2.2); rotore(cx, cy, R, 1); rotore(cx, cy, R * .93, -1, .6, 3, '#6b737c'); }
      if (i === 3) { corpo(cx, cy, R * .62, R * .24, 2); x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, cy - R * .62); x.lineTo(cx, cy + R * .62); x.stroke(); rotore(cx, cy - R * .62, R * .56, 1); rotore(cx, cy + R * .62, R * .56, -1, .5); }
      if (i === 4) { corpo(cx, cy, R * .55, R * .3, 2.4); rotore(cx, cy - R * .2, R * .86, 1, 0, 2); rotore(cx, cy + R * .2, R * .86, -1, Math.PI / 2, 2, '#6b737c'); }
      testo(x, CONF[i], cx, (Math.floor(i / col)) * ch + f * 1.1, { s: f, w: 700, a: 'center' }); x.restore();
    }
  };

  /* ------------------------------------------------------------------
     Pala a strisce (§ 5.4–5.7, Figure 8 e 9): distribuzione della portanza lungo il raggio.
     o: {sverg, rastr, mom}. Andamento qualitativo: esponente 2 senza correzioni, 1 con entrambe. */
  V.strisce = (cv, o) => {
    const [x, w, h] = V.adatta(cv); x.clearRect(0, 0, w, h); const f = Math.max(14, Math.min(24, w * .019)), x0 = w * .1, x1 = w * .92, Lw = x1 - x0, yb = h * .66, c0 = h * .085, p = 2 - (o.sverg ? .5 : 0) - (o.rastr ? .5 : 0), N = 14;
    const wq = (r, e) => (e + 1) * Math.pow(r, e) * (r > .95 ? Math.sqrt(Math.max(0, 1 - ((r - .95) / .05) ** 2)) * .65 + .35 : 1), Hm = h * .46 / 3, Yw = (r, e) => yb - c0 - 10 - wq(r, e) * Hm;
    const corda = r => c0 * (o.rastr ? 1.25 - .55 * r : 1);
    /* mozzo e pala in pianta */
    x.fillStyle = '#c6cacf'; x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); x.arc(x0 - w * .03, yb, c0 * 1.1, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(x0, yb - corda(0)); for (let i = 1; i <= 20; i++) x.lineTo(x0 + Lw * i / 20, yb - corda(i / 20)); for (let i = 20; i >= 0; i--) x.lineTo(x0 + Lw * i / 20, yb + corda(i / 20) * .55); x.closePath(); x.fillStyle = '#3a3f45'; x.fill(); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; for (let i = 1; i < N; i++) { const X = x0 + Lw * i / N; x.beginPath(); x.moveTo(X, yb - corda(i / N)); x.lineTo(X, yb + corda(i / N) * .55); x.stroke(); }
    /* riferimento senza correzioni */
    if (p < 2) { x.strokeStyle = '#8b948f'; x.lineWidth = 2.5; x.setLineDash([9, 7]); x.beginPath(); for (let i = 0; i <= 60; i++) { const r = i / 60; i ? x.lineTo(x0 + Lw * r, Yw(r, 2)) : x.moveTo(x0 + Lw * r, Yw(r, 2)); } x.stroke(); x.setLineDash([]); testo(x, 'senza correzioni', x0 + Lw * .97, Yw(.93, 2) + f * 2.2, { s: f * .85, c: '#525b63', a: 'right' }); }
    for (let i = 0; i < N; i++) { const r = (i + .5) / N, X = x0 + Lw * r; fr(x, X, yb - corda(r) - 6, X, Yw(r, p), Math.max(4, w * .0045), INK, 3); }
    x.strokeStyle = ROSSO; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 80; i++) { const r = i / 80; i ? x.lineTo(x0 + Lw * r, Yw(r, p)) : x.moveTo(x0 + Lw * r, Yw(r, p)); } x.stroke();
    testo(x, p === 2 ? 'portanza ∝ r²' : p === 1 ? 'portanza quasi lineare' : 'portanza più regolare', x0 + Lw * .3, Yw(.3, p) - f * 1.5, { s: f * 1.1, w: 700, c: ROSSO, a: 'center' });
    testo(x, 'radice', x0, yb + c0 + f, { s: f, a: 'center' }); testo(x, 'estremità', x1, yb + c0 + f, { s: f, a: 'center' }); testo(x, 'r', x0 + Lw * .5, yb + c0 + f, { s: f * 1.1, f: 'Barlow, sans-serif', a: 'center' });
    if (o.mom) { const xb = (p + 1) / (p + 2), X = x0 + Lw * xb, top = h * .1; fr(x, X, yb - corda(xb) - 6, X, top, Math.max(9, w * .009), COLL, 2.6); testo(x, 'risultante a ' + it(xb, 2) + ' R', X + f * .8, top + f * .6, { s: f * 1.05, w: 700, c: COLL });
      x.strokeStyle = COLL; x.lineWidth = 2; x.setLineDash([5, 5]); x.beginPath(); x.moveTo(x0, yb + c0 * 1.9 + f * 1.4); x.lineTo(X, yb + c0 * 1.9 + f * 1.4); x.stroke(); x.setLineDash([]); testo(x, 'braccio', (x0 + X) / 2, yb + c0 * 1.9 + f * 2.3, { s: f * .9, c: COLL, a: 'center' });
      arcoFr(x, x0 - w * .03, yb, c0 * 2.1, -.3, -1.9, Math.max(5, w * .005), COLL); testo(x, 'momento alla radice ' + it(xb / .75 * 100, 0) + '%', x0 - w * .06, yb - c0 * 2.1 - f * 1.5, { s: f, w: 700, c: COLL }); }
    /* tre sezioni: l'incidenza cambia lungo la pala solo se c'è lo svergolamento */
    const ys = h * .93, sag2 = M2 => { x.beginPath(); M2.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = '#d3dbe4'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); };
    [.12, .5, .92].forEach(r => { const X = x0 + Lw * r, cs = corda(r) * 2.3, a = (o.sverg ? 8 * (.75 - r) + 4 : 4) * rad, pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * 2 * Math.PI, u = (Math.cos(t) + 1) / 2, yt = .6 * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1036 * u ** 4) * (t > Math.PI ? -1 : 1), px = (u - .3) * cs, py = -yt * cs; pts.push([X + px * Math.cos(a) + py * Math.sin(a), ys + px * Math.sin(a) - py * Math.cos(a)]); }
      x.strokeStyle = '#8b948f'; x.lineWidth = 1.5; x.setLineDash([6, 4]); x.beginPath(); x.moveTo(X - cs * .55, ys); x.lineTo(X + cs * .85, ys); x.stroke(); x.setLineDash([]); sag2(pts); testo(x, it(a / rad, 0) + '°', X + cs * .95, ys - f * .2, { s: f * .95, w: 700 }); });
  };

  /* ------------------------------------------------------------------
     Potenza richiesta (§ 12, Figura 21). o: {V, h, mostra: 'i' | 'ip' | 'tutte', margine, punti} */
  V.potenza = (cv, o) => {
    const [x, w, h] = V.adatta(cv); x.clearRect(0, 0, w, h); const f = Math.max(14, Math.min(23, w * .018)), l = f * 4.2, r = f * 1.5, t = f * 2.2, b = f * 3.4, W = w - l - r, H = h - t - b, VM = 70, PM = 450, rho = F.densita(o.h || 0);
    const X = v => l + W * v / VM, Y = p => t + H * (1 - p / PM), P = v => F.potenze(v, rho), pd = F.disp(rho) / 1e3;
    x.lineWidth = 1; for (let p = 0; p <= PM; p += 50) { x.strokeStyle = p % 100 ? '#e6e9e6' : '#cfd5d1'; x.beginPath(); x.moveTo(l, Y(p)); x.lineTo(l + W, Y(p)); x.stroke(); if (p % 100 === 0) testo(x, p, l - 8, Y(p), { s: f * .9, a: 'right', w: 500, alone: false }); }
    for (let k = 0; k <= 250; k += 50) { const v = k / 3.6; x.strokeStyle = '#cfd5d1'; x.beginPath(); x.moveTo(X(v), t); x.lineTo(X(v), t + H + 5); x.stroke(); testo(x, k, X(v), t + H + f * .9, { s: f * .9, a: 'center', w: 500, alone: false }); }
    testo(x, 'velocità di volo, km/h', l + W, t + H + f * 2.3, { s: f * .95, a: 'right', alone: false }); testo(x, 'potenza, kW', l + 8, t + f * .7, { s: f * .95 });
    const curva = (fn, col, sp, dash, a = 1) => { x.save(); x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = sp; x.setLineDash(dash || []); x.lineCap = 'butt'; x.beginPath(); for (let i = 0; i <= 140; i++) { const v = VM * i / 140, y = Y(fn(v) / 1e3); i ? x.lineTo(X(v), y) : x.moveTo(X(v), y); } x.stroke(); x.restore(); };
    const m = o.mostra || 'tutte', tu = m === 'tutte', st = w < 640;
    if (o.margine) { x.fillStyle = 'rgba(255,210,31,.4)'; x.beginPath(); let ap = false; for (let i = 0; i <= 140; i++) { const v = VM * i / 140, q = P(v).tot / 1e3; if (q < pd) { ap ? x.lineTo(X(v), Y(q)) : (x.moveTo(X(v), Y(pd)), x.lineTo(X(v), Y(q))); ap = v; } } if (ap !== false) { x.lineTo(X(ap), Y(pd)); x.closePath(); x.fill(); } }
    curva(v => P(v).Pi, COLL, 3.5, [10, 6]); st && m !== 'i' ? testo(x, 'indotta', X(69), Y(P(69).Pi / 1e3) - f * .85, { s: f, c: COLL, w: 700, a: 'right' }) : testo(x, 'indotta', X(3) + 6, Y(P(3).Pi / 1e3) - f * .9, { s: f, c: COLL, w: 700 });
    if (m !== 'i') { curva(v => P(v).Pp, ARA, 3.5, [3, 5]); testo(x, st ? 'parassita' : 'parassita (fusoliera)', X(66), Y(P(66).Pp / 1e3) + f * 1.1, { s: f, c: ARA, w: 700, a: 'right' }); curva(v => P(v).P0, BLU, 3, [14, 5, 3, 5]); testo(x, st ? 'di profilo' : 'di profilo (pale)', X(3), Y(P(3).P0 / 1e3) - f * .85, { s: f, c: BLU, w: 700 }); }
    if (tu) { curva(v => P(v).tot, INK, 5.5); testo(x, 'totale', X(58), Y(P(58).tot / 1e3) - f * 1.4, { s: f * 1.1, w: 700, a: 'right' });
      x.strokeStyle = ROSSO; x.lineWidth = 3; x.setLineDash([16, 6, 3, 6]); x.beginPath(); x.moveTo(l, Y(pd)); x.lineTo(l + W, Y(pd)); x.stroke(); x.setLineDash([]); testo(x, 'disponibile', l + W - 6, Y(pd) - f * .8, { s: f, c: ROSSO, w: 700, a: 'right' }); }
    if (o.punti && tu) { let vm = 0, pm = 1e12, vd = 0, kd = 1e12; for (let v = 1; v < VM; v += .25) { const q = P(v).tot; if (q < pm) { pm = q; vm = v; } if (q / v < kd) { kd = q / v; vd = v; } }
      x.strokeStyle = '#8b948f'; x.lineWidth = 2; x.setLineDash([6, 5]); x.beginPath(); x.moveTo(X(0), Y(0)); x.lineTo(X(vd * 1.25), Y(kd * vd * 1.25 / 1e3)); x.stroke(); x.setLineDash([]);
      for (const [v, q, s, dy, ce] of [[vm, pm, st ? 'minima potenza' : 'minima potenza: resta in aria più a lungo', st ? -1.5 : 1.6, 1], [vd, kd * vd, st ? 'più lontano' : 'va più lontano', -1.6]]) { x.beginPath(); x.arc(X(v), Y(q / 1e3), f * .38, 0, 7); x.fillStyle = '#ffd21f'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); testo(x, s, X(v) + (ce ? 0 : f * .7), Y(q / 1e3) + f * dy, { s: f * .95, w: 700, a: ce ? 'center' : 'left' }); } }
    const v = Math.min(o.V || 0, VM), q = P(v), yq = Y((m === 'i' ? q.Pi : q.tot) / 1e3); x.strokeStyle = INK; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X(v), t); x.lineTo(X(v), t + H); x.stroke(); x.beginPath(); x.arc(X(v), yq, f * .45, 0, 7); x.fillStyle = INK; x.fill();
  };

  /* ------------------------------------------------------------------
     Diagramma quota–velocità (§ 13.6, Figura 23). o: {V in km/h, h in m}. Valori indicativi. */
  const zona1 = h => h < 3 || h > 125 ? 0 : 58 * Math.sqrt(Math.max(0, 1 - ((h - 48) / (h < 48 ? 45 : 77)) ** 2)), zona2 = v => v < 62 ? 0 : 6.5 * (1 - Math.exp(-(v - 62) / 14));
  V.pericolo = (v, h) => v < zona1(h) ? 1 : h < zona2(v) ? 2 : 0;
  V.quotaVel = (cv, o) => {
    const [x, w, h] = V.adatta(cv); x.clearRect(0, 0, w, h); const f = Math.max(14, Math.min(23, w * .018)), l = f * 4, r = f * 1.5, t = f * 1.6, b = f * 3.2, W = w - l - r, H = h - t - b, VM = 130, HM = 150, X = v => l + W * v / VM, Y = q => t + H * (1 - q / HM);
    x.lineWidth = 1; for (let q = 0; q <= HM; q += 25) { x.strokeStyle = '#d5dad7'; x.beginPath(); x.moveTo(l, Y(q)); x.lineTo(l + W, Y(q)); x.stroke(); if (q % 50 === 0) testo(x, q, l - 8, Y(q), { s: f * .9, a: 'right', w: 500, alone: false }); }
    for (let v = 0; v <= VM; v += 20) { x.strokeStyle = '#d5dad7'; x.beginPath(); x.moveTo(X(v), t); x.lineTo(X(v), t + H + 5); x.stroke(); testo(x, v, X(v), t + H + f * .9, { s: f * .9, a: 'center', w: 500, alone: false }); }
    testo(x, 'velocità, km/h', l + W, t + H + f * 2.2, { s: f * .95, a: 'right', alone: false }); testo(x, 'quota, m', l + 8, t + f * .7, { s: f * .95 });
    x.fillStyle = 'rgba(224,49,31,.22)'; x.strokeStyle = ROSSO; x.lineWidth = 3.5; x.beginPath(); x.moveTo(X(0), Y(3)); for (let q = 3; q <= 125; q += 1) x.lineTo(X(zona1(q)), Y(q)); x.lineTo(X(0), Y(125)); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(X(62), Y(0)); for (let v = 62; v <= VM; v += 1) x.lineTo(X(v), Y(zona2(v))); x.lineTo(X(VM), Y(0)); x.closePath(); x.fill(); x.stroke();
    testo(x, '1ª zona', X(22), Y(55), { s: f * 1.25, w: 700, c: ROSSO, a: 'center' }); testo(x, 'manca la quota per avviare l’autorotazione', X(4), Y(134), { s: f * .9, c: ROSSO }); testo(x, '2ª zona: manca lo spazio per la richiamata', X(VM) - 6, Y(14), { s: f * .9, c: ROSSO, a: 'right' });
    const pe = V.pericolo(o.V, o.h); x.beginPath(); x.arc(X(o.V), Y(o.h), f * .6, 0, 7); x.fillStyle = pe ? '#e0311f' : '#0b8a5f'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
    testo(x, pe ? 'da evitare' : 'autorotazione possibile', X(o.V) + f, Y(o.h) - f * 1.1, { s: f * 1.1, w: 700, c: pe ? ROSSO : COLL, a: o.V > 80 ? 'right' : 'left' });
  };

  /* ------------------------------------------------------------------
     Zone del disco in autorotazione verticale (§ 13.3, Figura 22). o: {t, evid: 0..2 oppure null} */
  V.zone = (cv, o) => {
    const [x, w, h] = V.adatta(cv); x.clearRect(0, 0, w, h); const largo = w > h * 1.25, f = Math.max(14, Math.min(23, (largo ? w : h) * .019)), R = largo ? Math.min(w * .21, h * .4) : Math.min(w * .3, h * .155), cx = largo ? w * .26 : w * .5, cy = largo ? h * .5 : h * .2;
    const Z = [['Zona di stallo', '#aeb5bb', 0, .25], [largo ? 'Zona autorotativa: fa girare il rotore' : 'Zona autorotativa: spinge', '#19a271', .25, .75], ['Zona antirotativa: frena', '#e08a1e', .75, 1]];
    for (let i = 2; i >= 0; i--) { x.globalAlpha = o.evid == null || o.evid === i ? 1 : .25; x.beginPath(); x.arc(cx, cy, R * Z[i][3], 0, 7); x.fillStyle = Z[i][1]; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); } x.globalAlpha = 1;
    x.strokeStyle = INK; x.lineWidth = Math.max(4, R * .05); x.lineCap = 'round'; for (let k = 0; k < 3; k++) { const a = -o.t * 1.6 + k * 2.094; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); x.stroke(); } x.beginPath(); x.arc(cx, cy, R * .07, 0, 7); x.fillStyle = INK; x.fill(); arcoFr(x, cx, cy, R * 1.12, -.5, -1.5, Math.max(4, R * .035), ARA);
    testo(x, '25%', cx + R * .25, cy + f * .9, { s: f * .85, a: 'center' }); testo(x, '75%', cx + R * .75, cy + f * .9, { s: f * .85, a: 'center' }); testo(x, 'l’aria sale attraverso il disco', cx, cy + R * 1.12 + f * 1.4, { s: f, c: BLU, a: 'center', w: 700 });
    const dati = [[30, 0, 0], [11, 7, 1], [3.5, -4, 1]];
    for (let i = 0; i < 3; i++) { const bx = largo ? w * .5 : w * .04, bw = largo ? w * .47 : w * .92, bh = largo ? h * .3 : h * .17, by = largo ? h * .05 + i * h * .315 : h * .46 + i * h * .18, mx = bx + bw * (largo ? .56 : .72), my = by + bh * (largo ? .6 : .66), cs = largo ? Math.min(bw * .34, bh * 1.5) : Math.min(bw * .26, bh * 1.1), [fi, tilt, forza] = dati[i]; x.save(); x.globalAlpha = o.evid == null || o.evid === i ? 1 : .22;
      x.fillStyle = Z[i][1]; x.fillRect(bx, by + 4, 10, bh - 8); testo(x, Z[i][0], bx + 22, by + f * .9, { s: f, w: 700 });
      x.strokeStyle = INK; x.lineWidth = 1.5; x.setLineDash([12, 6, 3, 6]); x.beginPath(); x.moveTo(mx - cs * .9, my); x.lineTo(mx + cs * .8, my); x.stroke(); x.setLineDash([]);
      const a = 5 * rad, pts = []; for (let k = 0; k <= 40; k++) { const tt = k / 40 * 2 * Math.PI, u = (Math.cos(tt) + 1) / 2, yt = .6 * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1036 * u ** 4) * (tt > Math.PI ? -1 : 1), px = (u - .3) * cs, py = -yt * cs; pts.push([mx + px * Math.cos(a) - py * Math.sin(a), my + px * Math.sin(a) + py * Math.cos(a)]); }
      x.beginPath(); pts.forEach(([p1, p2], k) => k ? x.lineTo(p1, p2) : x.moveTo(p1, p2)); x.closePath(); x.fillStyle = '#d3dbe4'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke();
      const lw = cs * .62, wx = mx - cs * .42, f0 = fi * rad; fr(x, wx - lw * Math.cos(f0), my + lw * Math.sin(f0) + cs * .02, wx, my + cs * .02, Math.max(4, cs * .028), BLU, 3.6); if (largo) testo(x, 'vento relativo', wx - lw * Math.cos(f0) + 4, my + lw * Math.sin(f0) + f * .95, { s: f * .82, c: BLU });
      x.strokeStyle = '#8b948f'; x.lineWidth = 1.5; x.setLineDash([5, 5]); x.beginPath(); x.moveTo(mx - cs * .08, my); x.lineTo(mx - cs * .08, my - bh * .5); x.stroke(); x.setLineDash([]);
      if (forza) { const L = bh * .46, tt = tilt * rad; fr(x, mx - cs * .08, my - 3, mx - cs * .08 - L * Math.sin(tt), my - 3 - L * Math.cos(tt), Math.max(6, cs * .04), INK, 3); testo(x, tilt > 0 ? 'F inclinata in avanti' : 'F inclinata indietro', largo ? mx + cs * .02 : bx + 22, largo ? my - bh * .44 : by + f * 2.1, { s: f * .88, w: largo ? 700 : 500 }); } else testo(x, largo ? 'incidenza troppo alta: stallo' : 'incidenza troppo alta', largo ? mx + cs * .02 : bx + 22, largo ? my - bh * .36 : by + f * 2.1, { s: f * .88, w: largo ? 700 : 500 });
      x.restore(); }
  };

  /* ------------------------------------------------------------------
     Strumenti del cruscotto, disegnati sulla tela che riveste il pannello 3D.
     d: {nr, coppia (frazioni), V km/h, h m, vz m/s, bec, rol (rad)} */
  V.strumenti = (x, w, h, d) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#15171a'; x.fillRect(0, 0, w, h); const riga = w / h > 3 ? 1 : 2, col = 6 / riga, R = Math.min(w / col, h / riga) * .43;
    const quad = (i, nome, unita, a0, a1, v0, v1, val, tac, archi, cifre) => { const cx = (i % col + .5) * w / col, cy = (Math.floor(i / col) + .5) * h / riga, A = v => (a0 + (a1 - a0) * (Math.max(v0, Math.min(v1, v)) - v0) / (v1 - v0)) * rad;
      x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = '#050607'; x.fill(); x.lineWidth = R * .06; x.strokeStyle = '#3b4046'; x.stroke();
      for (const [q0, q1, c] of archi || []) { x.beginPath(); x.arc(cx, cy, R * .86, A(q0), A(q1)); x.lineWidth = R * .09; x.strokeStyle = c; x.stroke(); }
      x.strokeStyle = '#f1f1ee'; x.fillStyle = '#f1f1ee'; x.font = `600 ${R * .2}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let v = v0; v <= v1 + 1e-6; v += tac / 2) { const a = A(v), lungo = Math.abs(v / tac - Math.round(v / tac)) < 1e-6; x.lineWidth = R * (lungo ? .035 : .02); x.beginPath(); x.moveTo(cx + R * .93 * Math.cos(a), cy + R * .93 * Math.sin(a)); x.lineTo(cx + R * (lungo ? .76 : .84) * Math.cos(a), cy + R * (lungo ? .76 : .84) * Math.sin(a)); x.stroke(); if (lungo) x.fillText(String(Math.round(v * (cifre || 1))), cx + R * .58 * Math.cos(a), cy + R * .58 * Math.sin(a)); }
      x.font = `600 ${R * .16}px ${FONT}`; x.fillText(nome, cx, cy + R * .34); x.font = `500 ${R * .13}px ${FONT}`; x.fillStyle = '#aab1b8'; x.fillText(unita, cx, cy + R * .52);
      const a = A(val); x.strokeStyle = '#ffffff'; x.lineWidth = R * .05; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - R * .15 * Math.cos(a), cy - R * .15 * Math.sin(a)); x.lineTo(cx + R * .8 * Math.cos(a), cy + R * .8 * Math.sin(a)); x.stroke(); x.beginPath(); x.arc(cx, cy, R * .08, 0, 7); x.fillStyle = '#9aa1a8'; x.fill(); return [cx, cy]; };
    quad(0, 'GIRI ROTORE', '%', 135, 405, 0, 120, d.nr * 100, 20, [[97, 104, '#19c05a'], [88, 97, '#f0c020'], [104, 110, '#f0c020'], [110, 120, '#e0311f'], [0, 88, '#e0311f']]);
    quad(1, 'COPPIA', '%', 135, 405, 0, 120, d.coppia * 100, 20, [[0, 100, '#19c05a'], [100, 110, '#f0c020'], [110, 120, '#e0311f']]);
    quad(2, 'VELOCITÀ', 'km/h', 120, 420, 0, 250, d.V, 50, [[0, 166, '#19c05a'], [166, 250, '#e0311f']]);
    { const i = riga === 1 ? 3 : 3, cx = (i % col + .5) * w / col, cy = (Math.floor(i / col) + .5) * h / riga; x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip(); x.translate(cx, cy); x.rotate(-d.rol); const dy = d.bec * R * 2.2; x.fillStyle = '#3f8fd6'; x.fillRect(-R * 2, -R * 2 + dy, R * 4, R * 2); x.fillStyle = '#7a5a34'; x.fillRect(-R * 2, dy, R * 4, R * 2); x.strokeStyle = '#fff'; x.lineWidth = R * .03; x.beginPath(); x.moveTo(-R * 2, dy); x.lineTo(R * 2, dy); for (const k of [-2, -1, 1, 2]) { x.moveTo(-R * (k % 2 ? .18 : .32), dy - k * R * .19); x.lineTo(R * (k % 2 ? .18 : .32), dy - k * R * .19); } x.stroke(); x.restore(); x.strokeStyle = '#ffd21f'; x.lineWidth = R * .06; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - R * .6, cy); x.lineTo(cx - R * .2, cy); x.moveTo(cx + R * .2, cy); x.lineTo(cx + R * .6, cy); x.stroke(); x.beginPath(); x.arc(cx, cy, R * .05, 0, 7); x.fillStyle = '#ffd21f'; x.fill(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.lineWidth = R * .06; x.strokeStyle = '#3b4046'; x.stroke(); }
    { const [cx, cy] = quad(4, 'QUOTA', 'm × 100', -90, 270, 0, 10, (d.h / 100) % 10, 1); x.fillStyle = '#050607'; x.fillRect(cx - R * .34, cy - R * .36, R * .68, R * .24); x.fillStyle = '#f1f1ee'; x.font = `700 ${R * .2}px ${FONT}`; x.textAlign = 'center'; x.fillText(String(Math.round(d.h)), cx, cy - R * .24); }
    quad(5, 'VARIOMETRO', 'm/s', 10, 350, -10, 10, d.vz, 5);
  };
})();
