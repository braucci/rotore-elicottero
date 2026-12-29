/* lezioni.js — il percorso didattico, nell'ordine della monografia «Gli elicotteri».
   Ogni lezione ha poche tappe; ogni tappa ha UNA frase e UNA animazione. «par» è il paragrafo degli appunti.
   Per cambiare un testo basta modificare qui la voce t (frase) o teoria (approfondimento).

   Campi di una tappa:
   t frase · s scena (fuori, testa, cabina, profilo, tavola, giro, sezione) · v inquadratura · d dimostrazione automatica
   c comandi mostrati · o sovrapposizioni · e corpi evidenziati · x corpi velati · et etichette · n strumenti · f formula
   tav tavola 2D e p suoi parametri · script sequenza guidata · ini valori iniziali dei comandi */
(function () {
  'use strict';
  const F = window.F, D = F.dati, r = F.rad, it = window.TAV.it;
  const i = s => `<i>${s}</i>`, q = (s, k) => `<i>${s}</i><sub>${k}</sub>`, fr = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`, rq = s => `<span class="rq">√<span>${s}</span></span>`;
  const Om = 'Ω', th = i('θ'), al = i('α'), ph = i('φ'), be = i('β'), ps = i('ψ'), rho = i('ρ'), TR = q('T', 'R'), Pg = 'Π', CL = q('C', 'L');
  const eq = (...l) => l.map(x => `<p class="eq">${x}</p>`).join('');
  const vi = F.vh, teq = F.passoEq, lam = F.spinta(teq).lam, b0 = F.beta0(teq, lam), Vr = .75 * F.Vt, fi = Math.atan(vi / Vr), P0 = F.potenze(0), Pi = F.W * vi, Ph = P0.tot, CR = Ph / F.Om, Tc = CR / D.lc;
  const sp1 = F.spinta(teq + r).T / F.W, VL = D.kMach * D.vs - F.Vt, Vd = 45, a5 = 5 * r, e = .04, rit = Math.atan((F.gamma / 8) / (3 * e / (2 * (1 - e)))) / r, H = F.Ir * F.Om;
  const blocco = (tit, corpo) => `<section><h4>${tit}</h4>${corpo}</section>`;
  const teoria = o => (o.formula ? blocco('Formule degli appunti', o.formula) : '') + (o.perche ? blocco('Da dove viene', o.perche) : '') + blocco('Ipotesi e limiti', o.ipotesi) + blocco('Esempio con l’elicottero guida', o.esempio);
  const TRs = 'T<sub>R</sub>';

  window.CAPITOLI = ['La macchina', 'Il rotore', 'I comandi', 'Il volo'];
  window.LEZIONI = [
    /* ------------------------------------------------ LA MACCHINA (cap. 1–4) */
    { id: 'ala-che-gira', cap: 0, par: '§ 1.1 e 5.4', breve: 'Ala che gira', titolo: 'Un’ala che gira', tappe: [
      { t: 'L’aereo corre per far passare l’aria sull’ala. L’elicottero può stare fermo: fa correre solo le ali.', s: 'fuori', v: 'fuori', vel: 1 / 10 },
      { t: 'Ogni pala è un’ala lunga e stretta. Qui sono tre.', s: 'fuori', v: 'fuoriAlto', e: ['pala0', 'pala1', 'pala2'], et: ['mozzo'] },
      { t: 'Più lontano dal mozzo, più veloce.', s: 'fuori', v: 'fuoriAlto', o: { vel: 1 }, f: `${q('U', 'T')} = ${Om}·${i('r')}`, n: ['vMeta', 'vPunta'] },
      { t: 'La portanza cresce con il quadrato della velocità: lavora soprattutto la metà esterna.', s: 'fuori', v: 'fuoriMedio', o: { port: 1 }, f: `portanza ∝ ${q('U', 'T')}²`, n: ['esterna'] }],
      teoria: teoria({
        formula: eq(`${q('U', 'T')}(${i('r')}) = ${Om}${i('r')} &nbsp;(11)`, `d${i('L')} = ½ ${rho} ${i('c')} ${CL} (${Om}${i('r')})² d${i('r')} &nbsp;(12)`, `${q('L', 'pala')} = ½ ${rho} ${i('c')} ${CL} ${Om}² ${fr(`${i('R')}³`, '3')} &nbsp;(13)`),
        perche: `<p>Sull’ala fissa ogni sezione vede la stessa velocità; sulla pala no. Si somma allora la portanza di tante strisce: l’integrale di ${i('r')}² dà ${i('R')}³/3. La metà interna porta (½)³ = 1/8 del totale, quella esterna 7/8.</p>`,
        ipotesi: `<p>Punto fisso, corda e ${CL} costanti lungo la pala, nessuna perdita alla radice e all’estremità. Le pale vere sono svergolate proprio per caricare di più la parte interna (lezione «La pala»).</p>`,
        esempio: `<p>${D.n} giri/min sono 7 giri al secondo: ${Om} = 2π·7 = ${it(F.Om)} rad/s. Con ${i('R')} = ${it(D.R, 0)} m l’estremità corre a ${it(F.Vt, 0)} m/s (${it(F.Vt * 3.6, 0)} km/h, Mach ${it(F.Vt / D.vs, 2)}), con l’elicottero fermo.</p>` }) },

    { id: 'spinta', cap: 0, par: '§ 1.2 e 8.2', breve: 'Trazione', titolo: 'Aria giù, elicottero su', tappe: [
      { t: 'Il rotore prende l’aria da sopra e la spinge verso il basso.', s: 'fuori', v: 'fuoriLargo', o: { aria: 1 } },
      { t: `Per reazione l’aria spinge il rotore verso l’alto: è la trazione ${TRs}.`, s: 'fuori', v: 'fuoriLargo', o: { aria: 1, T: 1 } },
      { t: `${TRs} = W: fermo in aria, è l’hovering. ${TRs} &gt; W: comincia a salire. ${TRs} &lt; W: comincia a scendere.`, s: 'fuori', v: 'fuoriLargo', o: { aria: 1, T: 1, W: 1 }, d: 'saliScendi', vola: 1, n: ['TW', 'vario'] },
      { t: 'Un rotore grande muove tanta aria, piano: serve meno potenza. Prova a cambiare il raggio.', s: 'fuori', v: 'fuoriLargo', o: { aria: 1, T: 1 }, c: ['raggio'], d: 'raggio', n: ['pD', 'viN', 'PiN'] }],
      teoria: teoria({
        formula: eq(`${q('p', 'D')} = ${fr(TR, i('A'))} &nbsp;(2)`, `${TR} = 2 ${rho} ${i('A')} ${q('v', 'i')}² &nbsp;(34)`, `${q('v', 'i')} = ${rq(fr(TR, `2 ${rho} ${i('A')}`))} &nbsp;(35)`, `${q(Pg, 'i')} = ${TR} ${q('v', 'i')} &nbsp;(36)`),
        perche: `<p>Nel disco passa la portata ${rho}${i('A')}${q('v', 'i')}; molto più sotto l’aria corre a 2${q('v', 'i')}. La trazione è portata × variazione di velocità. A parità di peso, un disco più grande ha un carico sul disco ${q('p', 'D')} minore: aria più lenta, meno potenza.</p>`,
        ipotesi: `<p>Disco attuatore: aria incomprimibile, velocità indotta uniforme, lontano dal suolo. Nell’animazione il peso resta lo stesso mentre il raggio cambia.</p>`,
        esempio: `<p>${i('W')} = ${it(D.m, 0)} kg × 9,81 = ${it(F.W / 1e3)} kN; ${i('A')} = π${i('R')}² = ${it(F.A)} m²; ${q('p', 'D')} = ${it(F.W / F.A, 0)} N/m². Ne viene ${q('v', 'i')} = ${it(vi)} m/s e una potenza indotta ideale di ${it(Pi / 1e3, 0)} kW. Con ${i('R')} = 3 m servirebbero ${it(F.W * F.vhDi(0, Math.PI * 9) / 1e3, 0)} kW.</p>` }) },

    { id: 'configurazioni', cap: 0, par: '§ 2', breve: 'Configurazioni', titolo: 'Come si ferma la fusoliera', tappe: [
      { t: 'Un solo rotore: la fusoliera girerebbe al contrario. La soluzione più diffusa è un piccolo rotore in coda.', s: 'tavola', tav: 'config', p: { sel: [0] } },
      { t: 'Oppure due rotori che girano in versi opposti: le due coppie si annullano da sole.', s: 'tavola', tav: 'config', p: { sel: [1, 2, 3, 4] } },
      { t: 'NOTAR: al posto del rotore di coda, un getto d’aria che esce dalla trave.', s: 'tavola', tav: 'config', p: { sel: [5] } },
      { t: 'Sei risposte diverse allo stesso problema: la coppia di reazione.', s: 'tavola', tav: 'config', p: {} }],
      teoria: blocco('Confronto (tabella del § 16.4)', `<table><tr><th>Configurazione</th><th>Vantaggio</th><th>Criticità</th></tr><tr><td>Rotore di coda</td><td>semplice e diffusa</td><td>rotore esposto, rumore, potenza assorbita</td></tr><tr><td>Tandem</td><td>grande capacità di carico</td><td>trasmissione complessa, rotori sincronizzati</td></tr><tr><td>Coassiale</td><td>ingombro ridotto</td><td>mozzo complesso, dischi che interferiscono</td></tr><tr><td>Affiancati, intersecanti</td><td>coppie compensate</td><td>ingombri e sincronizzazione</td></tr><tr><td>NOTAR</td><td>più sicuro a terra, meno rumore</td><td>efficienza del soffiaggio</td></tr></table>`) + blocco('Nota', `<p>Disegni schematici visti dall’alto, con il muso a sinistra. In tutta la webapp l’elicottero guida ha la configurazione tradizionale.</p>`) },

    { id: 'trasmissione', cap: 0, par: '§ 3', breve: 'Trasmissione', titolo: 'Dal motore al rotore', tappe: [
      { t: 'Sotto le carenature: un motore a turbina, un riduttore e gli alberi di trasmissione.', s: 'fuori', v: 'raggi', x: ['fusoliera', 'cofano', 'coda'], et: ['motore', 'riduttoreE', 'alberoCoda', 'scatolaCoda'], vel: 1 / 40 },
      { t: 'Il motore gira velocissimo, il rotore piano. Il riduttore abbassa i giri e moltiplica la coppia.', s: 'fuori', v: 'raggiVicino', x: ['fusoliera', 'cofano', 'coda'], e: ['alberoMotore', 'riduttore'], n: ['nMot', 'nRot'], vel: 1 / 40 },
      { t: 'Un albero lungo tutta la trave porta il moto fino al rotore di coda.', s: 'fuori', v: 'raggiCoda', x: ['fusoliera', 'cofano', 'coda'], e: ['alberoCoda', 'alberoPinna'], n: ['nCoda'], vel: 1 / 40 },
      { t: 'Se il motore si ferma, la ruota libera lo stacca: il rotore continua a girare.', s: 'fuori', v: 'raggiVicino', x: ['fusoliera', 'cofano', 'coda'], e: ['alberoMotore'], script: 'ruotaLibera', n: ['nMotVivo', 'nRot'], et: ['ruotaLibera'], vel: 1 / 40 }],
      teoria: teoria({
        formula: eq(`${q('V', 'tip')} = ${Om}${i('R')} &nbsp;(3)`, `${q('C', 'R')} = ${fr(q(Pg, 'R'), Om)} &nbsp;(4)`),
        perche: `<p>La potenza è coppia × velocità angolare. Il riduttore non crea potenza: se i giri scendono di ${it(D.nMot / D.n, 1)} volte, la coppia sale di ${it(D.nMot / D.n, 1)} volte. I giri del rotore devono restare bassi perché l’estremità delle pale non si avvicini troppo alla velocità del suono.</p>`,
        ipotesi: `<p>Schema con un solo motore; perdite della trasmissione trascurate. Il rotore di coda è collegato al riduttore, non al motore: continua a girare anche in autorotazione.</p>`,
        esempio: `<p>A punto fisso il rotore assorbe ${it(Ph / 1e3, 0)} kW. All’uscita del motore (${it(D.nMot, 0)} giri/min) la coppia è ${it(Ph / (2 * Math.PI * D.nMot / 60), 0)} N·m; all’albero del rotore (${D.n} giri/min) diventa ${it(CR / 1e3, 2)} kN·m.</p>` }) },

    { id: 'rotore-di-coda', cap: 0, par: '§ 4', breve: 'Coppia di reazione', titolo: 'La coppia di reazione', tappe: [
      { t: 'Il motore fa girare il rotore in un verso: per reazione la fusoliera gira nell’altro.', s: 'fuori', v: 'fuoriSopra', o: { coppia: 1 }, codaOff: 1, d: 'coppia', vel: 1 / 40 },
      { t: 'Il rotore di coda spinge di lato, lontano dall’asse: il suo momento tiene fermo il muso.', s: 'fuori', v: 'fuoriSopra', o: { coppia: 1, Tcoda: 1 }, c: ['coda'], n: ['TC'], f: `${q('T', 'c')} ${q('l', 'c')} = ${q('C', 'R')}` },
      { t: 'La pedaliera cambia il passo delle sue pale: il muso gira a sinistra o a destra.', s: 'fuori', v: 'fuoriSopra', o: { Tcoda: 1 }, c: ['ped'], d: 'pedali', n: ['TC'] },
      { t: 'Ma una forza non equilibra una coppia: la spinta di coda farebbe scivolare l’elicottero di lato.', s: 'fuori', v: 'daDietro', o: { Tcoda: 1 }, script: 'deriva' },
      { t: 'Il pilota inclina appena il disco dalla parte opposta: le due forze laterali formano una vera coppia.', s: 'fuori', v: 'daDietro', o: { Tcoda: 1, T: 1, latT: 1 }, ini: { cx: -.42 }, n: ['thetaLat'] },
      { t: 'Le due forze sono a quote diverse: l’elicottero resta un po’ inclinato. Per questo il rotore di coda si monta in alto.', s: 'fuori', v: 'daDietro', o: { Tcoda: 1, T: 1, latT: 1, braccio: 1 }, ini: { cx: -.42 }, rollio: 1 }],
      teoria: teoria({
        formula: eq(`${q('C', 'R')} = ${fr(q(Pg, 'R'), Om)} &nbsp;(4)`, `${q('T', 'c')} ${q('l', 'c')} = ${q('C', 'R')} &nbsp;(6)`, `${q('T', 'c')} = ${fr(q(Pg, 'R'), `${Om} ${q('l', 'c')}`)} &nbsp;(7)`),
        perche: `<p>Più potenza al rotore, più spinta di coda; una trave più lunga ne richiede meno. La spinta ${q('T', 'c')} però è una forza sola: per avere una coppia ne serve una seconda uguale e contraria, che si ottiene inclinando la trazione di un angolo ${i('ϑ')} con tan ${i('ϑ')} = ${q('T', 'c')}/${i('W')}. Le due forze laterali, a quote diverse, lasciano una piccola coppia di rollio: l’elicottero a rotore singolo sta in hovering leggermente inclinato.</p>`,
        ipotesi: `<p>Rotore antiorario visto dall’alto: la fusoliera tende a ruotare in senso orario e il rotore di coda spinge la coda verso destra. Alzare il rotore di coda riduce il rollio residuo ma carica a flessione la deriva e a torsione la trave.</p>`,
        esempio: `<p>${q(Pg, 'R')} = ${it(Ph / 1e3, 0)} kW e ${Om} = ${it(F.Om)} rad/s: ${q('C', 'R')} = ${it(CR / 1e3, 2)} kN·m. Con ${q('l', 'c')} = ${it(D.lc)} m, ${q('T', 'c')} = ${it(Tc / 1e3, 2)} kN e ${i('ϑ')} = ${it(Math.atan(Tc / F.W) / r)}°. Con il rotore di coda ${it(D.hc, 2)} m sotto il mozzo la coppia di rollio residua è ${it(Tc * D.hc / 1e3, 2)} kN·m.</p>` }) },

    /* ------------------------------------------------ IL ROTORE (cap. 5–6) */
    { id: 'pala', cap: 1, par: '§ 5.4–5.7 e 15.1', breve: 'La pala', titolo: 'La pala, striscia per striscia', tappe: [
      { t: 'Dividiamo la pala in strisce. Più una striscia è lontana dal mozzo, più corre: la sua portanza cresce con r².', s: 'tavola', tav: 'strisce', p: {} },
      { t: 'Così quasi tutto il carico sta in punta: braccio lungo, grande momento flettente alla radice.', s: 'tavola', tav: 'strisce', p: { mom: 1 } },
      { t: 'Svergolamento: passo alto alla radice, basso in punta. Il carico si sposta verso l’interno.', s: 'tavola', tav: 'strisce', p: { mom: 1 }, ini: { sverg: 1 }, c: ['sverg'] },
      { t: 'Con la rastremazione, cioè la corda che si riduce verso l’estremità, la distribuzione diventa quasi lineare.', s: 'tavola', tav: 'strisce', p: { mom: 1 }, ini: { sverg: 1, rastr: 1 }, c: ['sverg', 'rastr'] },
      { t: 'Dentro la pala: un longherone che porta i carichi, un riempimento a nido d’ape, il rivestimento.', s: 'sezione', v: 'sezione', et: ['longherone', 'nido', 'rivestimento', 'bordoAtt'] }],
      teoria: teoria({
        formula: eq(`d${i('L')} = ½ ${rho} ${i('c')} ${CL} (${Om}${i('r')})² d${i('r')} &nbsp;(12)`, `${TR} ≃ ${q('N', 'b')} ${fr(`${rho} ${i('c')} ${CL} ${Om}² ${i('R')}³`, '6')} &nbsp;(14)`),
        perche: `<p>Lo svergolamento agisce su ${CL} (meno incidenza dove la velocità è alta), la rastremazione sulla corda ${i('c')}. La risultante si sposta verso l’interno: meno momento alla radice, pala più leggera. Inoltre una perturbazione in punta toglie solo una piccola parte del carico.</p>`,
        ipotesi: `<p>Andamenti qualitativi, come nelle Figure 8 e 9: r² senza correzioni, quasi lineare con entrambe. All’estremità la portanza cade per i vortici d’estremità. La sezione 3D segue lo schema della Figura 24; materiali e spessori cambiano da pala a pala.</p>`,
        esempio: `<p>Con il carico ∝ r² la risultante sta a 0,75 ${i('R')}; con una distribuzione lineare a 0,67 ${i('R')}: a pari portanza il momento alla radice scende dell’11%. Le pale dell’elicottero guida sono svergolate di ${it(-D.tw / r, 0)}° fra asse ed estremità.</p>` }) },

    { id: 'passo', cap: 1, par: '§ 6.2', breve: 'Passo', titolo: 'Il passo della pala', tappe: [
      { t: 'La sezione di una pala è un profilo alare. Tutta la pala può ruotare attorno al proprio asse.', s: 'sezione', v: 'sezioneLato', d: 'passoLento' },
      { t: 'Il passo θ è l’angolo fra la corda e il piano di rotazione.', s: 'profilo', p: { corda: 1, piano: 1 }, d: 'passoLento', c: ['passo'] },
      { t: 'Più passo, più portanza.', s: 'profilo', p: { corda: 1, piano: 1, L: 1 }, d: 'passoLento', c: ['passo'] },
      { t: 'L’aria sta già scendendo nel rotore: l’incidenza α è un po’ minore del passo.', s: 'profilo', p: { corda: 1, piano: 1, L: 1, alfa: 1 }, c: ['passo'], f: `${al} ≃ ${th} − ${ph}`, n: ['alfa', 'fi'] }],
      teoria: teoria({
        formula: eq(`${al} ≃ ${th} − ${ph} &nbsp;(20)`, `${ph} ≈ ${fr(q('v', 'i'), `${Om}${i('r')}`)}`),
        ipotesi: `<p>${ph} è l’angolo di inflow, dovuto alla velocità indotta ${q('v', 'i')}. Vale finché il profilo non stalla. I profili delle pale sono simmetrici o quasi (§ 5.8), per non torcere la pala. La corrente disegnata è potenziale: non mostra lo strato limite né lo stallo.</p>`,
        esempio: `<p>Al 75% del raggio: ${Om}${i('r')} = ${it(Vr, 0)} m/s, ${q('v', 'i')} = ${it(vi)} m/s, quindi ${ph} = ${it(fi / r)}°. Con passo ${th} = ${it(teq / r)}° resta ${al} = ${it((teq - fi) / r)}°.</p>` }) },

    { id: 'flappeggio', cap: 1, par: '§ 5.10 e 6', breve: 'Tre movimenti', titolo: 'I tre movimenti della pala', tappe: [
      { t: 'La pala non è bloccata al mozzo. Può cambiare passo, flappeggiare, brandeggiare.', s: 'testa', v: 'mozzo', d: 'treMoti', fermo: 25, et: ['cuscPasso', 'cernFlap', 'cernRit'] },
      { t: 'Flappeggio: la pala sale e scende attorno a una cerniera.', s: 'testa', v: 'mozzo', d: 'levaAmpia', e: ['cerniera0', 'cerniera1', 'cerniera2'], sm: 1, et: ['cernFlap'] },
      { t: 'La portanza la solleva, la forza centrifuga la tiene tesa: resta appena inclinata verso l’alto. È la conicità.', s: 'testa', v: 'testaLato', o: { portPala: 1, centr: 1, piano: 1 }, n: ['LPala', 'Fc', 'cono'] },
      { t: 'Più portanza, pale più alte. Meno portanza, pale più basse.', s: 'testa', v: 'testaLato', d: 'levaAmpia', c: ['col'], o: { portPala: 1, piano: 1 }, n: ['LPala', 'cono'] },
      { t: 'Ritardo, o brandeggio: la pala avanza e arretra nel piano di rotazione. Uno smorzatore frena il movimento.', s: 'testa', v: 'mozzoAlto', d: 'brandeggio', fermo: 25, e: ['smorz0', 'stelosm0'], et: ['smorzatore', 'cernRit'] }],
      teoria: teoria({
        formula: eq(`${q('I', 'β')} ${be}̈ + ${q('K', 'β')} ${be} = ${q('M', 'β')} &nbsp;(22)`, `${q('β', '0')} = ${i('γ')} ( ${fr(q('θ', '0'), '8')} − ${fr(q('λ', 'i'), '6')} )`),
        perche: `<p>Una pala bloccata scaricherebbe sul mozzo momenti enormi. Alla cerniera di flappeggio il momento della portanza fa equilibrio a quello della forza centrifuga: ne nasce la conicità ${q('β', '0')}. ${i('γ')} = ${rho}${i('a')}${i('c')}${i('R')}⁴/${q('I', 'β')} è il numero di Lock. Quando la pala sale, il suo baricentro si avvicina all’asse e, per conservare il momento angolare, tende ad avanzare: ecco il brandeggio.</p>`,
        ipotesi: `<p>Rotore articolato, pala rigida, cerniera di flappeggio sull’asse. La formula di ${q('β', '0')} vale per pala non svergolata; lo svergolamento la riduce di circa 0,3°. Nel rotore semirigido bipala le due pale oscillano come un bilanciere; nei rotori hingeless e bearingless flettono elementi elastici. L’ampiezza del brandeggio è disegnata più grande del vero.</p>`,
        esempio: `<p>Pala da ${D.mb} kg: ${q('I', 'β')} = ${it(F.Ib, 0)} kg·m², ${i('γ')} = ${it(F.gamma)}. La forza centrifuga alla radice è ${it(F.Fc / 1e3, 0)} kN (quasi 16 tonnellate-peso), contro ${it(F.W / 3e3)} kN di portanza: per questo la conicità è solo ${it(b0 / r)}°.</p>` }) },

    /* ------------------------------------------------ I COMANDI (cap. 7) */
    { id: 'comandi', cap: 2, par: '§ 7.1 e 7.2', breve: 'In cabina', titolo: 'Due mani, due piedi', tappe: [
      { t: 'Mano sinistra: la leva del passo collettivo. Si alza e si abbassa.', s: 'cabina', v: 'cabinaS', d: 'leva', c: ['col'], e: ['levaColl'], et: ['levaColl'] },
      { t: 'Leva su, l’elicottero sale. Leva giù, scende.', s: 'fuori', v: 'fuori', d: 'saliScendi', vola: 1, c: ['col'], n: ['vario', 'quota'] },
      { t: 'Mano destra: la barra del passo ciclico. Si inclina in ogni direzione.', s: 'cabina', v: 'cabinaD', d: 'barraGiro', c: ['cic'], e: ['barra'], et: ['barra'] },
      { t: 'L’elicottero va dove punta la barra.', s: 'fuori', v: 'insegue', d: 'barraQuattro', vola: 1, c: ['cic'], n: ['velocita'] },
      { t: 'I piedi: la pedaliera gira il muso a sinistra o a destra.', s: 'cabina', v: 'cabinaP', d: 'pedali', c: ['ped'], e: ['pedaleS', 'pedaleD'], et: ['pedali'] },
      { t: 'Sul cruscotto, lo strumento da non perdere mai di vista: i giri del rotore devono restare nell’arco verde.', s: 'cabina', v: 'pannello', d: 'leva', et: ['contagiri'] },
      { t: 'Ma le pale fanno sette giri al secondo: come si comanda un’ala che corre in tondo?', s: 'testa', v: 'testa', vel: 1 / 4 }],
      teoria: teoria({
        formula: `<table><tr><th>Comando</th><th>Azione meccanica</th><th>Effetto</th></tr><tr><td>Collettivo</td><td>il piatto oscillante trasla</td><td>stesso passo a tutte le pale: trazione e quota</td></tr><tr><td>Ciclico</td><td>il piatto oscillante si inclina</td><td>passo variabile lungo il giro: il disco si inclina</td></tr><tr><td>Pedaliera</td><td>passo del rotore di coda</td><td>imbardata, compensa la coppia</td></tr></table>`,
        ipotesi: `<p>I giri del rotore <b>non</b> sono un comando: restano costanti, fra il limite di compressibilità in alto e quello di stallo in basso. Per questo il contagiri è il riscontro diretto che l’ala rotante sta lavorando bene. Sulla leva del collettivo c’è la manopola del motore.</p>`,
        esempio: `<p>${D.n} giri/min sono 7 giri al secondo: un giro dura ${it(60 / D.n, 2)} s. Il limite del § 5.9 per un rotore con ${i('R')} = 5 m è 444 giri/min: l’elicottero guida gira a ${D.n}.</p>` }) },

    { id: 'piatto', cap: 2, par: '§ 7.3', breve: 'Piatto oscillante', titolo: 'Il piatto oscillante', tappe: [
      { t: 'Attorno all’albero ci sono due dischi, uno sopra l’altro: è il piatto oscillante.', s: 'testa', v: 'testa', e: ['piattoMobile', 'piattoFisso'], sm: 1, et: ['albero', 'piatto'] },
      { t: 'Il disco inferiore non gira. Tre martinetti, mossi dal pilota, lo alzano o lo inclinano.', s: 'testa', v: 'piatto', d: 'mescola', e: ['piattoFisso', 'martinetto0', 'martinetto1', 'martinetto2', 'stelo0', 'stelo1', 'stelo2'], sm: 1, et: ['piattoFisso', 'martinetto'], c: ['col', 'cic'] },
      { t: 'Il disco superiore gira con le pale e copia la posizione di quello inferiore.', s: 'testa', v: 'piatto', d: 'mescola', e: ['piattoMobile'], sm: 1, et: ['piattoMobile', 'compasso'], c: ['col', 'cic'] },
      { t: 'In mezzo c’è un cuscinetto: il movimento passa, la rotazione no.', s: 'testa', v: 'piattoBasso', e: ['cuscinetto'], sm: 1, espl: 1, d: 'mescola', et: ['piattoMobile', 'cuscinetto', 'piattoFisso'] },
      { t: 'Un’asta per ogni pala: se il suo attacco sul piatto sale, la pala aumenta il passo.', s: 'testa', v: 'leva', d: 'leva', e: ['asta0', 'leva0', 'manicotto0'], sm: 1, et: ['asta', 'levaPasso'], c: ['col'], n: ['passo1'] }],
      teoria: teoria({
        formula: eq(`Δ${i('h')} = ${i('b')} · sin Δ${th}`),
        perche: `<p>L’asta collega il disco superiore alla <b>leva di passo</b>, lunga ${i('b')}. Tre martinetti bastano perché tre punti individuano un piano: insieme lo alzano, in modo diverso lo inclinano.</p>`,
        ipotesi: `<p>Aste rigide e angoli piccoli. Nel modello la testa è ingrandita e nelle viste ravvicinate le pale sono accorciate; gli angoli di passo, di piatto e di pala sono in scala reale.</p>`,
        esempio: `<p>Con ${i('b')} = ${it(D.b * 1e3, 0)} mm bastano ${it(D.b * Math.sin(r) * 1e3)} mm di corsa del piatto per cambiare il passo di 1°.</p>` }) },

    { id: 'collettivo', cap: 2, par: '§ 7.4 e 7.5', breve: 'Collettivo', titolo: 'Il collettivo: tutte insieme', tappe: [
      { t: 'Leva su: tutto il piatto sale, senza inclinarsi.', s: 'testa', v: 'piatto', d: 'leva', c: ['col'], e: ['piattoMobile', 'piattoFisso'], et: ['piatto'] },
      { t: 'Le aste salgono tutte uguali: ogni pala prende lo stesso passo, in ogni punto del giro.', s: 'testa', v: 'testa', d: 'leva', c: ['col'], o: { graf: 1, tutte: 1 }, e: ['asta0', 'asta1', 'asta2'], n: ['passoMedio'] },
      { t: 'Più passo a tutte le pale, più trazione: si sale.', s: 'fuori', v: 'fuoriLargo', d: 'saliScendi', vola: 1, c: ['col'], o: { T: 1, W: 1 }, n: ['passoMedio', 'TW', 'vario'] },
      { t: 'Più passo vuol dire anche più resistenza. Il regolatore dà più potenza al motore: la coppia sale, i giri restano costanti.', s: 'cabina', v: 'pannello', d: 'leva', c: ['col'], et: ['contagiri', 'coppiaS'], n: ['potCol'] }],
      teoria: teoria({
        formula: eq(`${th}(${ps}) = ${q('θ', '0')}`, `${TR} ≃ ${q('N', 'b')} ${fr(`${rho} ${i('c')} ${CL} ${Om}² ${i('R')}³`, '6')} &nbsp;(14)`, `${i('n')} ≤ ${fr(`${i('k')} ${i('a')} − ${i('V')}`, `2π${i('R')}`)} &nbsp;(19)`),
        perche: `<p>La portanza di ogni striscia dipende da ${CL}, cioè dal passo, e da ${Om}${i('r')}, cioè dai giri. I giri sono già al massimo permesso dalla compressibilità (eq. 19): resta solo il passo. Per questo l’elicottero è una macchina a giri costanti e passo variabile. Collettivo e pedaliera sono accoppiati: più potenza, più coppia di reazione.</p>`,
        ipotesi: `<p>Punto fisso, afflusso uniforme. Il passo indicato è quello al 75% del raggio.</p>`,
        esempio: `<p>Esempio del § 5.9: ${i('R')} = 5 m, ${i('k')} = 0,78, ${i('a')} = 341 m/s, ${i('V')} = 120 km/h → ${i('n')} ≤ 7,4 giri/s, cioè 444 giri/min. L’elicottero guida gira a ${D.n} giri/min; per reggere ${it(F.W / 1e3)} kN serve ${q('θ', '0')} = ${it(teq / r)}°, e un grado in più dà subito ${TR} = ${it(sp1, 2)} ${i('W')}.</p>` }) },

    { id: 'ciclico', cap: 2, par: '§ 7.8', breve: 'Ciclico', titolo: 'Il ciclico: una alla volta', tappe: [
      { t: 'Barra in avanti: il piatto si inclina in avanti.', s: 'testa', v: 'piatto', d: 'barraAvanti', c: ['cic'], o: { frBarra: 1 }, e: ['piattoMobile', 'piattoFisso'], et: ['piatto'] },
      { t: 'Segui una pala sola: a ogni giro la sua asta sale e scende.', s: 'testa', v: 'testaVicina', d: 'avantiFisso', c: ['cic'], sola: 1, e: ['asta0', 'leva0'], et: ['asta'], o: { frBarra: 1 }, n: ['passo1'] },
      { t: 'Così il passo cambia di continuo: minimo a destra, in posizione 4, massimo a sinistra, in posizione 2.', s: 'testa', v: 'testaAlta', d: 'avantiFisso', c: ['cic'], sola: 1, o: { traccia: 1, graf: 1, card: 1 }, f: `${th} = ${q('θ', '0')} + ${q('θ', '1s')} sin ${ps}`, n: ['passo1'] },
      { t: 'Sposta la barra: la zona di passo massimo si sposta con lei.', s: 'testa', v: 'testaAlta', d: 'barraGiro', c: ['cic'], o: { traccia: 1, graf: 1, card: 1, frBarra: 1, tutte: 1 } }],
      teoria: teoria({
        formula: eq(`${th}(${ps}) = ${q('θ', '0')} + ${q('θ', '1c')} cos ${ps} + ${q('θ', '1s')} sin ${ps} &nbsp;(21)`),
        perche: `<p>Un punto che gira su un piano inclinato sale e scende con legge sinusoidale: una oscillazione per giro. L’azimut ${ps} si misura dalla coda, nel verso di rotazione. Barra in avanti significa ${q('θ', '1s')} negativo: passo minimo a destra (${ps} = 90°), massimo a sinistra (${ps} = 270°).</p>`,
        ipotesi: `<p>Posizioni come nella Figura 16: 1 muso, 2 sinistra (pala retrocedente), 3 coda, 4 destra (pala avanzante). Rotore antiorario visto dall’alto; nei rotori orari destra e sinistra si scambiano. Attacco dell’asta 90° avanti alla pala.</p>`,
        esempio: `<p>Con ${q('θ', '0')} = ${it(teq / r)}° e ${q('θ', '1s')} = −4°, il passo va da ${it(teq / r - 4)}° in posizione 4 a ${it(teq / r + 4)}° in posizione 2, sette volte al secondo.</p>` }) },

    { id: 'giroscopio', cap: 2, par: '§ 7.6 e 7.7', breve: 'Giroscopio', titolo: 'Il rotore è un giroscopio', tappe: [
      { t: 'Disco fermo. Una forza verso il basso nel punto A: il disco si inclina e si abbassa proprio A.', s: 'giro', v: 'giro', ini: { giro: 0 }, d: 'spingi', c: ['giro'], et: ['gA', 'gB'] },
      { t: 'Stesso disco in rapida rotazione, stessa forza in A: si abbassa B, un quarto di giro più avanti.', s: 'giro', v: 'giro', ini: { giro: 1 }, d: 'spingi', c: ['giro'], et: ['gA', 'gB'] },
      { t: 'Tolta la forza, il disco che gira resta dov’è: è la rigidità. Più gira in fretta, più lentamente risponde.', s: 'giro', v: 'giro', ini: { giro: 1 }, d: 'spingi', c: ['giriG'], et: ['gA', 'gB'], f: `${q('ω', 'p')} = ${fr(q('C', 'e'), `${q('I', 'r')} ${Om}`)}`, n: ['precess'] }],
      teoria: teoria({
        formula: eq(`${i('H')} = ${q('I', 'r')} ${Om} &nbsp;(23)`, `${q('I', 'r')} ≃ ${q('N', 'b')} ${fr(`${q('m', 'p')} ${i('R')}²`, '3')} &nbsp;(25)`, `${q('C', 'e')} = ${fr(`d${i('H')}`, `d${i('t')}`)} &nbsp;(26)`, `${q('ω', 'p')} = ${fr(q('C', 'e'), `${q('I', 'r')} ${Om}`)} &nbsp;(29)`),
        perche: `<p>La coppia della forza in A è perpendicolare al momento angolare ${i('H')}: non ne cambia il modulo, ne ruota la direzione, come la forza centripeta fa con la velocità nel moto circolare. L’asse si inclina attorno al terzo asse: l’effetto compare un quarto di giro dopo il punto di applicazione, nel verso della rotazione. Senza coppie esterne ${i('H')} resta costante: rigidità e precessione sono la stessa legge.</p>`,
        ipotesi: `<p>Disco rigido su uno snodo senza attrito, come nella Figura 14: asse ${i('z')} verticale, A sull’asse ${i('x')}. Si trascura la nutazione. Per questo non si può orientare il disco del rotore inclinando l’albero: si usa il passo ciclico.</p>`,
        esempio: `<p>Rotore dell’elicottero guida: ${q('I', 'r')} = 3 × ${D.mb} × 5²/3 = ${it(F.Ir, 0)} kg·m², ${i('H')} = ${it(H, 0)} kg·m²/s. Una coppia di 1 kN·m lo fa precedere a ${it(1000 / H / r)}°/s soltanto.</p>` }) },

    { id: 'ritardo', cap: 2, par: '§ 7.7', breve: 'Quarto di giro', titolo: 'Un quarto di giro dopo', tappe: [
      { t: 'Barra avanti: a sinistra, in posizione 2, il passo è massimo. Qui la pala riceve la spinta più forte verso l’alto.', s: 'testa', v: 'testaAlta', d: 'avantiFisso', sola: 1, o: { traccia: 1, card: 1, graf: 1 }, stop: ['max'], c: ['cic'] },
      { t: 'Ma arriva nel punto più alto solo 90° dopo, sopra la coda: è la precessione.', s: 'testa', v: 'testaAlta', d: 'avantiFisso', sola: 1, o: { traccia: 1, card: 1, graf: 1, beta: 1, quarto: 1 }, stop: ['max', 'alto'], c: ['cic'] },
      { t: 'Seconda lettura: la pala è come un peso su una molla, spinto al ritmo giusto. Risponde un quarto di ciclo dopo.', s: 'testa', v: 'testaAlta', d: 'avantiFisso', sola: 1, o: { traccia: 1, card: 1, graf: 1, beta: 1, molla: 1 }, stop: ['max', 'alto'] },
      { t: 'I leveraggi tengono già conto dell’anticipo: l’asta sta 90° avanti alla pala. Il disco si inclina proprio dove punta la barra.', s: 'testa', v: 'testaAlta', d: 'barraGiroLento', o: { anticipo: 1, disco: 1, pianoPiatto: 1, frBarra: 1, card: 1 }, e: ['asta0', 'leva0', 'pala0'], c: ['cic'], et: ['discoRot', 'pianoPiatto'] }],
      teoria: teoria({
        formula: eq(`${be}″ + ${fr(i('γ'), '8')} ${be}′ + ${be} = ${i('γ')} ( ${fr(th, '8')} − ${fr(q('λ', 'i'), '6')} )`),
        perche: `<p>È l’eq. (22) scritta con le derivate rispetto all’azimut ${ps}. Il termine ${be} è il richiamo della forza centrifuga: la frequenza propria della pala è <b>un’oscillazione per giro</b>, la stessa del comando ciclico. È una risonanza, e in risonanza la risposta ritarda di un quarto di periodo. Precessione del disco e risonanza del flappeggio sono due descrizioni dello stesso sfasamento di 90° (riquadro «Due letture» del § 7.7). A regime il disco si inclina dello stesso angolo del piatto.</p>`,
        ipotesi: `<p>Punto fisso e cerniera sull’asse. Con la cerniera a distanza ${i('e')} dall’asse il ritardo scende un poco sotto i 90°. Nel simulatore l’equazione è integrata passo per passo: il ritardo non è imposto, è un risultato.</p>`,
        esempio: `<p>Cerniera al 4% del raggio e ${i('γ')} = ${it(F.gamma)}: ritardo = arctan[(${i('γ')}/8)/(${i('ν')}² − 1)] = ${it(rit, 0)}°, con ${i('ν')}² − 1 = ${fr(`3${i('e')}`, `2(1 − ${i('e')})`)} = ${it(3 * e / (2 * (1 - e)), 4)}.</p>` }) },

    { id: 'disco', cap: 2, par: '§ 7.8.3 e 7.10', breve: 'Disco inclinato', titolo: 'Il disco si inclina, l’elicottero va', tappe: [
      { t: 'Pale alte sulla coda e basse sul muso: il disco del rotore è inclinato in avanti.', s: 'fuori', v: 'fuoriLato', d: 'avantiFisso', o: { disco: 1, piano: 1 }, et: ['discoRot'], c: ['cic'], n: ['tilt'] },
      { t: `La trazione ${TRs} è sempre perpendicolare al disco: si inclina con lui.`, s: 'fuori', v: 'fuoriLato', d: 'avantiFisso', o: { disco: 1, piano: 1, T: 1 }, c: ['cic'], n: ['tilt'] },
      { t: 'Una parte regge il peso, l’altra tira in avanti.', s: 'fuori', v: 'fuoriLato', d: 'avantiFisso', o: { disco: 1, T: 1, comp: 1, W: 1 }, c: ['cic'], n: ['tilt', 'Tor'] },
      { t: 'Prova tu: il disco segue la barra, l’elicottero segue il disco. In ogni direzione.', s: 'fuori', v: 'insegue', vola: 1, o: { disco: 1, T: 1 }, c: ['cic'], n: ['velocita', 'tilt'], d: 'barraQuattro' }],
      teoria: teoria({
        formula: eq(`${TR} cos ${i('τ')} = ${i('W')}`, `${TR} sin ${i('τ')} = ${i('m')} ${i('a')} &nbsp;⟹&nbsp; ${i('a')} = ${i('g')} tan ${i('τ')}`),
        ipotesi: `<p>${i('τ')} è l’inclinazione del disco. Quota costante, resistenza trascurata (vale alla partenza). Inclinando il disco la parte verticale diminuisce: serve un po’ più di collettivo, quindi più coppia, quindi pedaliera. Nessun comando agisce da solo (§ 7.10).</p>`,
        esempio: `<p>${i('τ')} = 5°: la trazione deve crescere solo dello ${it((1 / Math.cos(a5) - 1) * 100, 2)}%, ma nasce una forza in avanti di ${it(F.W * Math.tan(a5) / 1e3, 2)} kN e l’elicottero accelera a ${it(D.g * Math.tan(a5), 2)} m/s².</p>` }) },

    /* ------------------------------------------------ IL VOLO (cap. 8–13) */
    { id: 'volo-verticale', cap: 3, par: '§ 8.6 e 9', breve: 'Suolo e discesa', titolo: 'Vicino al suolo, in discesa', tappe: [
      { t: 'Vicino al suolo l’aria non può proseguire: si allarga e rallenta. Per restare fermi serve meno potenza. È l’effetto suolo.', s: 'fuori', v: 'suolo', o: { aria: 1 }, c: ['hq'], d: 'suGiu', hsuolo: 1, n: ['zR', 'kG'] },
      { t: 'In discesa lenta l’aria attraversa ancora il rotore dall’alto verso il basso: tutto regolare.', s: 'fuori', v: 'fuoriLargo', o: { aria: 1 }, ini: { vd: 3 }, c: ['vd'], discesa: 1, n: ['vdvh'] },
      { t: 'Se la discesa, quasi verticale e con il motore, si avvicina alla velocità dell’aria spinta dal rotore, le pale ripescano la propria scia: è l’anello vorticoso.', s: 'fuori', v: 'fuoriLargo', o: { aria: 1 }, ini: { vd: 10 }, c: ['vd'], discesa: 1, n: ['vdvh'] },
      { t: 'Alzare il collettivo peggiora le cose. Se ne esce traslando in avanti, verso aria nuova.', s: 'fuori', v: 'fuoriLato', o: { aria: 1 }, ini: { vd: 10 }, discesa: 1, d: 'esci', n: ['velocita'] }],
      teoria: teoria({
        formula: eq(`${TR} = 2 ${rho} ${i('A')} ${q('v', 'i')} (${q('V', 'c')} + ${q('v', 'i')}) &nbsp;(45)`, `${q('v', 'i')} = −${fr(q('V', 'c'), '2')} + ${rq(`(${q('V', 'c')}/2)² + ${q('v', 'h')}²`)} &nbsp;(46)`),
        perche: `<p>Fuori effetto suolo (OGE) il rotore lavora come se il terreno non ci fosse; in effetto suolo (IGE) la velocità indotta necessaria è minore. Un elicottero può riuscire a staccarsi da terra e non a restare in hovering più in alto. Nell’anello vorticoso si incontrano due flussi opposti: l’aria spinta giù dal rotore e quella che risale per la discesa.</p>`,
        ipotesi: `<p>La riduzione di potenza indotta vicino al suolo è stimata con la formula empirica di Hayden, che <b>non</b> è negli appunti: ${q('k', 'G')} = 1/[0,9926 + 0,0379 (2${i('R')}/${i('z')})²], con ${i('z')} altezza del rotore. Le scie sono qualitative; l’anello vorticoso è disegnato quando la discesa vale fra 0,6 e 1,5 volte ${q('v', 'h')}.</p>`,
        esempio: `<p>Rotore a mezzo diametro dal suolo (${i('z')} = ${i('R')}): potenza indotta all’${it(F.suolo(1) * 100, 0)}%. Per l’elicottero guida ${q('v', 'h')} = ${it(vi)} m/s: una discesa verticale a circa 10 m/s con motore è proprio la più pericolosa. In salita a 5 m/s la (46) dà ${q('v', 'i')} = ${it(F.salita(5))} m/s.</p>` }) },

    { id: 'volo-avanti', cap: 3, par: '§ 7.8.1 e 10', breve: 'Volo traslato', titolo: 'La pala che avanza e quella che arretra', tappe: [
      { t: 'In volo la pala in posizione 4 va incontro all’aria, quella in posizione 2 la fugge.', s: 'fuori', v: 'sopra', d: 'accelera', o: { mappa: 1, lat: 1, vento: 1, card: 1 }, c: ['vel'], f: `${q('V', '4')} = ${Om}${i('r')} + ${q('V', '0')} &nbsp; ${q('V', '2')} = ${Om}${i('r')} − ${q('V', '0')}`, n: ['vAv', 'vRet'] },
      { t: 'Con pale rigide, a destra ci sarebbe molta più portanza: l’elicottero si rovescerebbe a sinistra.', s: 'fuori', v: 'dietro', V: Vd, rigido: 1, o: { barre: 1, card: 1 }, c: ['vel'], n: ['LD', 'LS'] },
      { t: 'Il flappeggio rimedia: la pala che avanza sale e perde incidenza, quella che arretra scende e ne guadagna.', s: 'fuori', v: 'dietro', V: Vd, o: { barre: 1, disco: 1, card: 1 }, c: ['vel'], n: ['LD', 'LS'] },
      { t: 'Vicino al mozzo della pala che arretra l’aria arriva addirittura da dietro: è la regione di flusso inverso.', s: 'fuori', v: 'sopra', V: Vd, o: { mappa: 1, inverso: 1, card: 1 }, c: ['vel'], n: ['mu'] },
      { t: 'Due limiti di velocità: a destra la pala sfiora la velocità del suono, a sinistra le manca aria e rischia lo stallo.', s: 'fuori', v: 'sopra', V: Vd, o: { mappa: 1, lat: 1, card: 1 }, c: ['vel'], n: ['machAv', 'alfaRet'] }],
      teoria: teoria({
        formula: eq(`${q('V', '4')} = ${Om}${i('r')} + ${q('V', '0')} &nbsp;(30) &nbsp;&nbsp; ${q('V', '2')} = ${Om}${i('r')} − ${q('V', '0')} &nbsp;(31)`, `${i('μ')} = ${fr(i('V'), `${Om}${i('R')}`)} &nbsp;(49)`, `flusso inverso: ${fr(i('r'), i('R'))} &lt; ${i('μ')} &nbsp;(52)`, `${q('M', 'tip,adv')} = ${fr(`${Om}${i('R')} + ${i('V')}`, i('a'))} &nbsp;(17)`),
        perche: `<p>La dissimmetria si compensa per due vie che agiscono insieme: il flappeggio, risposta automatica della pala, e il passo ciclico, comando del pilota (riquadro del § 7.8.2). Con le pale libere e la barra al centro il disco si inclina all’indietro; il pilota lo riporta avanti con la barra.</p>`,
        ipotesi: `<p>Afflusso uniforme, portanza lineare; la regione di flusso inverso è disegnata ma non tolta dai calcoli. Per l’elicottero guida, leggero, arriva prima il limite di compressibilità; con più peso, in quota o in manovra arriverebbe prima lo stallo della pala retrocedente (assunto qui a ${it(D.aStallo / r, 0)}° d’incidenza).</p>`,
        esempio: `<p>Limite ${i('k')} = ${it(D.kMach, 2)} e ${i('a')} = ${D.vs} m/s: ${q('V', 'max')} = ${it(D.kMach * D.vs, 0)} − ${it(F.Vt, 0)} = ${it(VL, 0)} m/s, cioè ${it(VL * 3.6, 0)} km/h. A ${Vd} m/s: ${i('μ')} = ${it(Vd / F.Vt, 2)}, ${it(F.Vt + Vd, 0)} m/s in posizione 4 e ${it(F.Vt - Vd, 0)} m/s in posizione 2; a pari incidenza le pressioni dinamiche starebbero come ${it(((F.Vt + Vd) / (F.Vt - Vd)) ** 2)} a 1.</p>` }) },

    { id: 'assetto', cap: 3, par: '§ 11.3 e 11.4', breve: 'Assetto', titolo: 'Muso basso e pianetto di coda', tappe: [
      { t: 'In volo la trazione tira in avanti all’altezza del mozzo, la resistenza frena più in basso: è una coppia che abbassa il muso.', s: 'fuori', v: 'fuoriLato', V: 40, o: { trim: 1 }, ini: { pian: 0 }, n: ['assettoN'] },
      { t: 'Il pianetto di coda, investito dall’aria, spinge la coda verso il basso: la fusoliera torna quasi orizzontale.', s: 'fuori', v: 'fuoriLato', V: 40, o: { trim: 1 }, ini: { pian: 1 }, c: ['pian', 'vel'], n: ['assettoN'] }],
      teoria: teoria({
        formula: eq(`Σ${q('F', 'x')} = 0 &nbsp; Σ${q('F', 'z')} = 0 &nbsp; Σ${q('M', 'y')} = 0 &nbsp;(54)`),
        perche: `<p>La coppia picchiante trazione–resistenza inclina la fusoliera finché il peso, che non sta più sulla retta della trazione, la ferma: equilibrio a muso basso, scomodo e poco aerodinamico. Il pianetto fisso a portanza negativa dà un momento cabrante che cresce con la velocità, proprio dove serve.</p>`,
        ipotesi: `<p>Schema qualitativo, come nella Figura 20: gli angoli d’assetto mostrati sono indicativi e non escono da un calcolo di trim completo. In hovering il pianetto, nella scia del rotore, conta poco.</p>`,
        esempio: `<p>A 40 m/s la resistenza della fusoliera vale ½${rho}${i('f')}${i('V')}² = ${it(.5 * D.rho * D.f * 1600 / 1e3, 2)} kN: per equilibrarla il disco è inclinato in avanti di ${it(Math.atan(.5 * D.rho * D.f * 1600 / F.W) / r)}° soltanto.</p>` }) },

    { id: 'potenza', cap: 3, par: '§ 10.7 e 12', breve: 'Potenza', titolo: 'Quanta potenza serve', tappe: [
      { t: 'A punto fisso quasi tutta la potenza serve a spingere aria verso il basso: è la potenza indotta.', s: 'tavola', tav: 'potenza', p: { mostra: 'i' }, ini: { V: 0 }, n: ['PiV'] },
      { t: 'Avanzando, il rotore incontra aria nuova e deve accelerarla meno: la potenza indotta cala. È la portanza di traslazione.', s: 'tavola', tav: 'potenza', p: { mostra: 'i' }, d: 'accelera', c: ['vel'], n: ['PiV'] },
      { t: 'Crescono però la resistenza delle pale e, molto più in fretta, quella della fusoliera: la potenza totale ha la forma di una vasca.', s: 'tavola', tav: 'potenza', p: { mostra: 'tutte', punti: 1 }, ini: { V: 33 }, c: ['vel'], n: ['PtotV', 'margV'] },
      { t: 'Salendo di quota serve più potenza e il motore ne dà meno: il margine si chiude. Dove le curve si toccano è la quota di tangenza.', s: 'tavola', tav: 'potenza', p: { mostra: 'tutte', margine: 1 }, ini: { V: 33, quota: 0 }, d: 'sali', c: ['quota', 'vel'], n: ['margV', 'VcV'] }],
      teoria: teoria({
        formula: eq(`${q(Pg, 'RP')} = ${q(Pg, 'i')} + ${q(Pg, '0')} + ${q(Pg, 'p')} &nbsp;(58)`, `${q('V', 'c')} ≃ ${fr(`${q(Pg, 'disp')} − ${q(Pg, 'req')}`, i('W'))} &nbsp;(59)`, `${i('FM')} = ${fr(q(Pg, 'i,ideale'), q(Pg, 'reale'))} &nbsp;(44)`),
        perche: `<p>Il minimo della curva dà la massima autonomia oraria; la tangente dall’origine, cioè il minimo di ${Pg}/${i('V')}, dà la massima distanza. Già a 20–25 km/h la portanza di traslazione si sente: per questo l’elicottero può decollare in quota anche quando in hovering fuori effetto suolo il margine non basterebbe.</p>`,
        ipotesi: `<p>Modello mio, coerente con il § 12.2 ma con numeri scelti da me: ${q(Pg, 'i')} = ${it(D.kInd, 2)}·${i('W')}${q('v', 'i')}, ${q(Pg, '0')} con ${q('C', 'D0')} = ${it(D.Cd0, 3)}, ${q(Pg, 'p')} = ½${rho}${i('f')}${i('V')}³ con ${i('f')} = ${it(D.f)} m². Potenza disponibile al rotore principale ${it(D.Pdisp / 1e3, 0)} kW al livello del mare, proporzionale alla densità. Mancano rotore di coda, impianti e limiti di stallo e compressibilità.</p>`,
        esempio: `<p>A punto fisso: ${it(P0.Pi / 1e3, 0)} + ${it(P0.P0 / 1e3, 0)} = ${it(Ph / 1e3, 0)} kW, indice di merito ${it(F.FM, 2)}. A 33 m/s (119 km/h) bastano ${it(F.potenze(33).tot / 1e3, 0)} kW: con ${it(D.Pdisp / 1e3, 0)} kW disponibili, ${q('V', 'c')} ≈ ${it((D.Pdisp - F.potenze(33).tot) / F.W)} m/s.</p>` }) },

    { id: 'autorotazione', cap: 3, par: '§ 13', breve: 'Autorotazione', titolo: 'Se il motore si ferma', tappe: [
      { t: 'Piantata motore. Prima cosa: collettivo giù, subito. Il rotore non deve mai fermarsi.', s: 'fuori', v: 'insegue', script: 'piantata', n: ['nrN', 'vario'], c: [] },
      { t: 'In discesa l’aria sale attraverso il disco. La parte centrale della pala fa girare il rotore, l’estremità lo frena: i giri si stabilizzano.', s: 'tavola', tav: 'zone', p: {} },
      { t: 'Si scende in avanzamento. A circa 40 m la richiamata: muso su, discesa più lenta, giri in aumento. A un paio di metri, collettivo tutto su.', s: 'fuori', v: 'fuoriLatoLargo', script: 'autoro', n: ['nrN', 'quota', 'vario', 'velocita'] },
      { t: 'Non da ogni quota e velocità l’autorotazione riesce: le due zone rosse sono da evitare.', s: 'tavola', tav: 'quotaVel', ini: { hv: 60, vkm: 20 }, c: ['hv', 'vkm'] }],
      teoria: teoria({
        formula: eq(`${q('C', 'auto')} = ${q('C', 'res')} &nbsp;⟹&nbsp; ${Om}̇ = 0 &nbsp;(60)`, `${i('W')} ${q('V', 'd')} ≃ ${q(Pg, 'perdite')} + ${q(Pg, 'scia')} &nbsp;(47)`),
        perche: `<p>La velocità di discesa è uguale lungo la pala, quella tangenziale cresce con il raggio: l’incidenza cala dalla radice all’estremità. Fino a circa il 25% del raggio la pala è in stallo; fra 25% e 75% la risultante è inclinata in avanti e dà coppia motrice; oltre, è inclinata indietro e frena. L’energia viene dalla quota che si perde. Un aeroplano in stallo può recuperare; un rotore fermo no.</p>`,
        ipotesi: `<p>Sequenza qualitativa: quote, velocità e giri seguono i valori indicativi del § 13.5 e non un calcolo. Diagramma quota–velocità indicativo, come nella Figura 23: ogni elicottero ha il suo nel manuale di volo.</p>`,
        esempio: `<p>Discesa verticale in autorotazione: indicativamente 10–12 m/s, troppo per toccare terra. In avanzamento la discesa è più lenta e la richiamata la riduce ancora, a spese della velocità in avanti. Il rotore dell’elicottero guida a regime ha un’energia cinetica ½${q('I', 'r')}${Om}² = ${it(.5 * F.Ir * F.Om ** 2 / 1e3, 0)} kJ: è la riserva per l’ultimo istante.</p>` }) },

    { id: 'laboratorio', cap: 3, par: 'tutti i comandi', breve: 'Laboratorio', titolo: 'Laboratorio', lab: 1, tappe: [
      { t: 'Muovi un comando alla volta e segui la catena: piatto, pale, disco, elicottero.', s: 'testa', v: 'testaAlta', vola: 1, o: { traccia: 1, graf: 1, card: 1, tutte: 1, beta: 1 }, c: ['col', 'cic'], n: ['TW', 'tilt', 'velocita', 'vario'] }],
      teoria: blocco('Che cosa calcola il simulatore', `<p>Per ogni pala integra l’equazione del flappeggio (Runge-Kutta del quart’ordine). La trazione viene dalla teoria dell’elemento di pala unita a quella della quantità di moto, con la velocità di salita del momento.</p>`) + blocco('Semplificazioni', `<p>Testa ingrandita e pale accorciate nelle viste ravvicinate; cerniera di flappeggio sull’asse; pale rigide, svergolate linearmente; niente effetto suolo. Nel laboratorio le pale rispondono come a punto fisso e l’accelerazione in avanti è resa più rapida del vero.</p>`) + blocco('Elicottero guida', `<table><tr><td>Massa</td><td>${it(D.m, 0)} kg</td></tr><tr><td>Raggio del rotore</td><td>${it(D.R, 0)} m (come nel § 5.9)</td></tr><tr><td>Corda della pala</td><td>${it(D.c, 2)} m</td></tr><tr><td>Numero di pale</td><td>3</td></tr><tr><td>Regime</td><td>${D.n} giri/min</td></tr><tr><td>Svergolamento</td><td>${it(D.tw / r, 0)}°</td></tr><tr><td>Massa di una pala</td><td>${D.mb} kg</td></tr><tr><td>Passo a punto fisso (75% R)</td><td>${it(teq / r)}°</td></tr><tr><td>Motore, rotore di coda</td><td>${it(D.nMot, 0)} e ${it(D.nCoda, 0)} giri/min</td></tr></table><p>Valori tipici di un monomotore leggero a turbina, non di un modello preciso.</p>`) }
  ];
})();
