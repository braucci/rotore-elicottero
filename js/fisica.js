/* fisica.js — modello del rotore (nessuna grafica: si può provare anche in Node)
   Simboli e convenzioni come nella monografia «Gli elicotteri»:
   - rotore antiorario visto dall'alto; posizioni di Figura 16: 1 muso, 2 sinistra, 3 coda, 4 destra
   - azimut psi: 0 = coda, 90° = destra (pala avanzante), 180° = muso, 270° = sinistra (pala retrocedente)
   - assi del modello: x verso il muso, y verso l'alto, z verso destra
   - barra: cx > 0 a destra, cy > 0 in avanti
   Ipotesi: pala rigida, cerniera di flappeggio sull'asse, velocità indotta uniforme, portanza lineare
   con l'incidenza, svergolamento lineare; il passo è misurato al 75% del raggio. */
(function (root) {
  'use strict';
  const rad = Math.PI / 180;
  const F = { rad };

  /* Elicottero guida: leggero, a tre pale, con R = 5 m come nell'esempio del § 5.9 */
  const D = F.dati = {
    R: 5,          // raggio del rotore, m
    c: 0.35,       // corda della pala, m
    Nb: 3,         // numero di pale
    n: 420,        // giri al minuto (7 giri al secondo; il limite del § 5.9 è 444)
    m: 2000,       // massa dell'elicottero, kg
    mb: 32,        // massa di una pala, kg
    a: 5.73,       // pendenza della retta di portanza, 1/rad
    tw: -8 * rad,  // svergolamento lineare fra asse ed estremità, rad
    rho: 1.225,    // densità al livello del mare, kg/m³
    g: 9.81,
    vs: 341,       // velocità del suono, m/s (valore del § 5.9)
    kMach: 0.78,   // Mach massimo ammesso all'estremità della pala avanzante (§ 5.9)
    b: 0.20,       // braccio della leva di passo, m
    lc: 6.0,       // braccio del rotore di coda, m
    hc: 1.45,      // quota del rotore di coda sotto il mozzo, m
    kInd: 1.15,    // fattore di potenza indotta (scia non uniforme, perdite d'estremità)
    Cd0: 0.008,    // coefficiente di resistenza medio di profilo delle pale
    f: 0.8,        // area piana equivalente della fusoliera, m²
    Pdisp: 380e3,  // potenza disponibile al rotore principale al livello del mare, W
    nMot: 6000,    // giri al minuto dell'albero di uscita del motore
    nCoda: 2100,   // giri al minuto del rotore di coda
    aStallo: 13 * rad
  };
  F.Om = 2 * Math.PI * D.n / 60;
  F.Vt = F.Om * D.R;
  F.A = Math.PI * D.R * D.R;
  F.W = D.m * D.g;
  F.sigma = D.Nb * D.c / (Math.PI * D.R);
  F.Ib = D.mb * D.R * D.R / 3;                                 // inerzia della pala rispetto alla cerniera
  F.Ir = D.Nb * F.Ib;                                          // inerzia del rotore rispetto all'asse (eq. 25)
  F.gamma = D.rho * D.a * D.c * Math.pow(D.R, 4) / F.Ib;      // numero di Lock
  F.Fc = D.mb * F.Om * F.Om * D.R / 2;                         // forza centrifuga alla radice
  F.q = D.rho * F.A * F.Vt * F.Vt;                             // T_R = C_T · q
  F.densita = h => 1.225 * Math.pow(Math.max(0.05, 1 - 2.2558e-5 * h), 4.2559);   // atmosfera standard

  /* Trazione con passo th0 (rad, al 75% del raggio) e velocità di salita Vc (m/s):
     elemento di pala + quantità di moto, eq. (45) */
  F.spinta = function (th0, Vc) {
    Vc = Vc || 0;
    let lo = 0, hi = 60;
    const ct = v => F.sigma * D.a / 2 * (th0 / 3 - (Vc + v) / F.Vt / 2);
    const res = v => ct(v) * F.q - 2 * D.rho * F.A * v * (Vc + v);
    if (res(0) <= 0) return { T: Math.max(0, ct(0) * F.q), vi: 0, lam: Vc / F.Vt };
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (res(m) > 0) lo = m; else hi = m; }
    const vi = (lo + hi) / 2;
    return { T: ct(vi) * F.q, vi, lam: (Vc + vi) / F.Vt };
  };
  F.passoEq = (function () {                                   // passo che dà T_R = W a punto fisso
    let lo = 0, hi = 0.4;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (F.spinta(m).T < F.W) lo = m; else hi = m; }
    return (lo + hi) / 2;
  })();
  F.vhDi = (rho, A) => Math.sqrt(F.W / (2 * (rho || D.rho) * (A || F.A)));    // eq. (35)
  F.vh = F.vhDi();
  F.salita = Vc => -Vc / 2 + Math.sqrt(Vc * Vc / 4 + F.vh * F.vh);            // eq. (46)

  /* Velocità indotta in avanzamento (eq. 53 con disco quasi orizzontale) */
  F.viAv = function (V, rho) {
    const vh = F.vhDi(rho); let v = vh;
    for (let i = 0; i < 60; i++) v = 0.5 * v + 0.5 * vh * vh / Math.sqrt(V * V + v * v);
    return v;
  };
  /* Assetto in volo avanzato: passo (al 75%) per T_R = W */
  F.avanzato = function (V) {
    const mu = V / F.Vt, CT = F.W / F.q, lam = F.viAv(V) / F.Vt;
    const th0 = (2 * CT / (F.sigma * D.a) + lam / 2 + D.tw * mu * mu / 8) / (1 / 3 + mu * mu / 2);
    return { mu, lam, th0 };
  };
  /* Potenze del rotore principale, eq. (58): indotta, di profilo, parassita */
  F.potenze = function (V, rho) {
    rho = rho || D.rho; const mu = V / F.Vt, vi = F.viAv(V, rho);
    const Pi = D.kInd * F.W * vi, P0 = F.sigma * D.Cd0 / 8 * rho * F.A * Math.pow(F.Vt, 3) * (1 + 4.65 * mu * mu), Pp = 0.5 * rho * D.f * V * V * V;
    return { Pi, P0, Pp, tot: Pi + P0 + Pp, vi, mu };
  };
  F.disp = rho => D.Pdisp * (rho || D.rho) / D.rho;
  F.FM = F.W * F.vh / F.potenze(0).tot;                        // indice di merito a punto fisso, eq. (44)
  /* Effetto suolo: rapporto fra potenza indotta vicino al suolo e lontano (formula empirica di Hayden);
     zR = altezza del rotore dal suolo divisa per il raggio */
  F.suolo = zR => Math.min(1, 1 / (0.9926 + 0.0379 * 4 / (zR * zR)));

  /* Passo della pala all'azimut psi. Ax, Az: inclinazione del piatto (rad) verso il muso e verso destra.
     Nella notazione dell'eq. (21): theta_1s = -Ax, theta_1c = -Az. L'asta di comando sta 90° avanti alla pala. */
  F.passo = (psi, th0, Ax, Az) => th0 - Ax * Math.sin(psi) - Az * Math.cos(psi);
  F.betaReg = (psi, b0, Ax, Az) => b0 + Ax * Math.cos(psi) - Az * Math.sin(psi);   // flappeggio a regime, punto fisso
  F.beta0 = (th0, lam) => F.gamma * (th0 / 8 + D.tw / 160 - lam / 6);              // conicità

  /* Equazione del flappeggio (derivate rispetto a psi) */
  F.acc = function (psi, b, db, th, lam, mu) {
    const s = Math.sin(psi), c = Math.cos(psi);
    const M = th * (1 / 4 + 2 * mu * s / 3 + mu * mu * s * s / 2) + D.tw * (1 / 80 - mu * mu * s * s / 24)
      - lam * (1 / 3 + mu * s / 2)
      - db * (1 / 4 + mu * s / 3)
      - b * mu * c * (1 / 3 + mu * s / 2);
    return F.gamma / 2 * M - b;
  };
  /* Un passo RK4 della pala p = {b, db} da psi a psi + h */
  F.avanza = function (p, psi, h, th0, Ax, Az, lam, mu) {
    const f = (x, b, d) => F.acc(x, b, d, F.passo(x, th0, Ax, Az), lam, mu);
    const k1 = f(psi, p.b, p.db);
    const k2 = f(psi + h / 2, p.b + h / 2 * p.db, p.db + h / 2 * k1);
    const k3 = f(psi + h / 2, p.b + h / 2 * p.db + h * h / 4 * k1, p.db + h / 2 * k2);
    const k4 = f(psi + h, p.b + h * p.db + h * h / 2 * k2, p.db + h * k3);
    p.b += h * p.db + h * h / 6 * (k1 + k2 + k3);
    p.db += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4);
  };
  /* Portanza adimensionale di una pala e suo momento alla cerniera (integrali lungo il raggio) */
  F.portPala = function (psi, b, db, th, lam, mu) {
    const s = Math.sin(psi), c = Math.cos(psi);
    return th * (1 / 3 + mu * s + mu * mu * s * s) - D.tw * (mu * s / 12 + mu * mu * s * s / 4) - lam * (1 / 2 + mu * s)
      - db * (1 / 3 + mu * s / 2) - b * mu * c * (1 / 2 + mu * s);
  };
  F.momPala = (psi, b, db, th, lam, mu) => F.acc(psi, b, db, th, lam, mu) + b;
  /* Incidenza della sezione al raggio r (frazione di R) e azimut psi */
  F.alfa = (r, psi, b, db, th, lam, mu) => th + D.tw * (r - 0.75) - Math.atan2(lam + r * db + mu * b * Math.cos(psi), r + mu * Math.sin(psi));

  root.F = F;
  if (typeof module !== 'undefined') module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);
