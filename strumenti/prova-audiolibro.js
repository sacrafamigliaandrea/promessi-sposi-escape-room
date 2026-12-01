// PROMESSI SPOSI ESCAPE ROOM — prova dell'audiolibro sincronizzato (scheda Leggi): il blocco AUDIOLIBRO di index.html
// (scritto da strumenti/audiolibro.py incorpora) contro i testi di testo/NN.js, e le funzioni pure del blocco ASCOLTO
// (capitolo valido o no, capoverso al tempo t, confini, formato del tempo, velocità, vignette della voce, scorrimento).
// Uso:  node strumenti/prova-audiolibro.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const RADICE = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(RADICE, 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const SRC = ['CONFIG', 'CAPITOLI', 'AUDIOLIBRO', 'ROMANZO', 'ASCOLTO'].map(taglia).join('\n');
const NOMI = ['CONFIG', 'CAPITOLI', 'AUDIOLIBRO', 'audioCapitolo', 'capoversoAlTempo', 'dentroCapitolo', 'capitoloFinito', 'frazioneCapoverso',
  'formatoTempo', 'velocitaSuccessiva', 'nomeVelocita', 'vignetteAllaVoce', 'cimaPerLaVoce', 'scartoDaScorrere', 'voceAvanzata', 'VELOCITA_ASCOLTO', 'ANTICIPO_VOCE'];
const X = vm.runInContext(SRC + '\n({' + NOMI.join(',') + '})', vm.createContext({}));

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };
const J = x => JSON.stringify(x);
function testo(n) {
  let d = null;
  vm.runInContext(fs.readFileSync(path.join(RADICE, 'testo', String(n).padStart(2, '0') + '.js'), 'utf8'), vm.createContext({ caricaTesto: x => { d = x; } }));
  return d;
}

// --- la leva e il blocco puro
t('leva CONFIG.AUDIOLIBRO presente e accesa di serie', X.CONFIG.AUDIOLIBRO === true);
const B = taglia('ASCOLTO');
t('niente DOM né memoria del dispositivo nel blocco ASCOLTO', !/\b(document|window|localStorage|sessionStorage|innerHTML)\b/.test(B));
const MOD = HTML.slice(HTML.indexOf('const Audiolibro = (() => {'), HTML.indexOf('const Romanzo = (() => {'));
t('il lettore (Audiolibro) non scrive sul dispositivo', MOD.length > 1000 && !/localStorage|sessionStorage|indexedDB|document\.cookie/.test(MOD));

// --- formato del blocco AUDIOLIBRO
const A = X.AUDIOLIBRO;
t('video e fonte', A && A.video === 'EElngqFx5sg' && /Ménéstrandise Audiolibri, voce di E\. Camponeschi/.test(A.fonte));
const capi = Object.keys(A.capitoli || {}).map(Number);
t('almeno un capitolo con i tempi', capi.length >= 1, capi);
t('chiavi = numeri di capitolo da 0 a 38', capi.every(n => Number.isInteger(n) && n >= 0 && n <= 38), capi);
let prec = -1;
capi.sort((a, b) => a - b).forEach(n => {
  const c = A.capitoli[n], d = testo(n), nome = 'capitolo ' + n + ': ';
  t(nome + 'campi rev, fine, c', c && typeof c.rev === 'number' && typeof c.fine === 'number' && Array.isArray(c.c), Object.keys(c || {}));
  t(nome + 'rev uguale a testo/NN.js', d && c.rev === d.rev, [c.rev, d && d.rev]);
  t(nome + 'un tempo per capoverso', d && c.c.length === d.capoversi.length, [c.c.length, d && d.capoversi.length]);
  t(nome + 'tempi numeri crescenti', c.c.every((x, k) => typeof x === 'number' && x >= 0 && (k === 0 || x > c.c[k - 1])));
  t(nome + 'fine dopo l\'ultimo capoverso', c.fine > c.c[c.c.length - 1], [c.fine, c.c[c.c.length - 1]]);
  t(nome + 'dentro il video (21 h 51 min) e dopo il capitolo precedente', c.c[0] > prec && c.fine < 78704, [prec, c.c[0], c.fine]);
  prec = c.fine;
  const v = X.audioCapitolo(X.CONFIG, A, n, d);
  t(nome + 'valido per l\'app', v && v.inizio === c.c[0] && v.fine === c.fine && Math.abs(v.durata - (c.fine - c.c[0])) < 1e-9 && v.video === A.video);
  t(nome + 'agganci delle vignette dentro i capoversi', (X.CAPITOLI[n].agganci || []).every(a => a >= 0 && a < c.c.length));
});

// --- capitolo valido o no (audioCapitolo)
const DATI = { rev: 3, capoversi: ['a', 'b', 'c'] };
const FINTO = { video: 'xyz', fonte: 'f', capitoli: { 5: { rev: 3, fine: 100, c: [10, 20, 30] } } };
const ON = { AUDIOLIBRO: true }, OFF = { AUDIOLIBRO: false };
const v5 = X.audioCapitolo(ON, FINTO, 5, DATI);
t('valido: inizio, fine, durata, copia dei tempi', v5 && v5.inizio === 10 && v5.fine === 100 && v5.durata === 90 && J(v5.c) === '[10,20,30]' && v5.c !== FINTO.capitoli[5].c);
t('leva false: nessun capitolo', X.audioCapitolo(OFF, FINTO, 5, DATI) === null && X.audioCapitolo(OFF, A, 1, testo(1)) === null);
t('leva assente: spento', X.audioCapitolo({}, FINTO, 5, DATI) === null && X.audioCapitolo(null, FINTO, 5, DATI) === null);
t('capitolo senza tempi', X.audioCapitolo(ON, FINTO, 6, DATI) === null);
t('revisione diversa: niente audio', X.audioCapitolo(ON, FINTO, 5, { rev: 4, capoversi: ['a', 'b', 'c'] }) === null);
t('capoversi in più o in meno: niente audio', X.audioCapitolo(ON, FINTO, 5, { rev: 3, capoversi: ['a', 'b'] }) === null
  && X.audioCapitolo(ON, FINTO, 5, { rev: 3, capoversi: ['a', 'b', 'c', 'd'] }) === null);
const con = c => ({ video: 'x', capitoli: { 5: Object.assign({ rev: 3, fine: 100, c: [10, 20, 30] }, c) } });
t('tempi non crescenti o uguali', X.audioCapitolo(ON, con({ c: [10, 30, 20] }), 5, DATI) === null && X.audioCapitolo(ON, con({ c: [10, 10, 20] }), 5, DATI) === null);
t('tempo non numerico, negativo o mancante', X.audioCapitolo(ON, con({ c: [10, null, 30] }), 5, DATI) === null && X.audioCapitolo(ON, con({ c: [-1, 20, 30] }), 5, DATI) === null
  && X.audioCapitolo(ON, con({ c: [10, '20', 30] }), 5, DATI) === null && X.audioCapitolo(ON, con({ c: [10, NaN, 30] }), 5, DATI) === null);
t('fine prima dell\'ultimo o mancante', X.audioCapitolo(ON, con({ fine: 30 }), 5, DATI) === null && X.audioCapitolo(ON, con({ fine: undefined }), 5, DATI) === null);
t('dati del testo mancanti o rotti', X.audioCapitolo(ON, FINTO, 5, null) === null && X.audioCapitolo(ON, FINTO, 5, { rev: 3 }) === null);
t('blocco senza video o senza capitoli', X.audioCapitolo(ON, { capitoli: FINTO.capitoli }, 5, DATI) === null && X.audioCapitolo(ON, { video: 'x' }, 5, DATI) === null && X.audioCapitolo(ON, null, 5, DATI) === null);
t('nomi ereditati non sono capitoli', X.audioCapitolo(ON, FINTO, 'constructor', DATI) === null && X.audioCapitolo(ON, FINTO, '__proto__', DATI) === null);

// --- capoverso al tempo t (l'ultimo k con c[k] <= t + 0.15)
const c = [10, 20, 30];
t('prima del primo: -1', X.capoversoAlTempo(c, 0) === -1 && X.capoversoAlTempo(c, 9.8) === -1);
t('0,15 s d\'anticipo', X.ANTICIPO_VOCE === 0.15 && X.capoversoAlTempo(c, 9.85) === 0 && X.capoversoAlTempo(c, 19.84) === 0 && X.capoversoAlTempo(c, 19.85) === 1);
t('esattamente sul tempo', X.capoversoAlTempo(c, 10) === 0 && X.capoversoAlTempo(c, 20) === 1 && X.capoversoAlTempo(c, 30) === 2);
t('in mezzo e dopo l\'ultimo', X.capoversoAlTempo(c, 25) === 1 && X.capoversoAlTempo(c, 9999) === 2);
t('tempo non valido o tempi vuoti: -1', X.capoversoAlTempo(c, NaN) === -1 && X.capoversoAlTempo(c, undefined) === -1 && X.capoversoAlTempo([], 5) === -1 && X.capoversoAlTempo(null, 5) === -1);
t('un capoverso solo', X.capoversoAlTempo([4], 3) === -1 && X.capoversoAlTempo([4], 4) === 0);
if (capi.length) {
  const c1 = A.capitoli[capi[0]].c;
  t('sui tempi veri: ogni c[k] dà k, e un attimo prima k-1', c1.every((x, k) => X.capoversoAlTempo(c1, x) === k && X.capoversoAlTempo(c1, x - 0.2) === k - 1));
  t('sui tempi veri: a metà fra due capoversi dà il primo', c1.slice(0, -1).every((x, k) => X.capoversoAlTempo(c1, (x + c1[k + 1]) / 2) === k));
}

// --- confini
const a = v5;
t('mai prima di c[0]', X.dentroCapitolo(a, 3) === 10 && X.dentroCapitolo(a, -50) === 10);
t('mai oltre la fine', X.dentroCapitolo(a, 150) === 100);
t('dentro resta com\'è', X.dentroCapitolo(a, 42.5) === 42.5);
t('tempo non valido: l\'inizio', X.dentroCapitolo(a, NaN) === 10 && X.dentroCapitolo(a, undefined) === 10);
t('capitolo finito a fine - 0,25', X.capitoloFinito(a, 99.75) && X.capitoloFinito(a, 100) && X.capitoloFinito(a, 200) && !X.capitoloFinito(a, 99.7) && !X.capitoloFinito(a, NaN) && !X.capitoloFinito(a, undefined));
t('frazione del capoverso', X.frazioneCapoverso(a, 0, 10) === 0 && X.frazioneCapoverso(a, 0, 15) === 0.5 && X.frazioneCapoverso(a, 2, 65) === 0.5);
t('frazione tenuta fra 0 e 1, indice fuori: 0', X.frazioneCapoverso(a, 0, 5) === 0 && X.frazioneCapoverso(a, 0, 50) === 1 && X.frazioneCapoverso(a, -1, 15) === 0 && X.frazioneCapoverso(a, 3, 15) === 0);

// --- formato del tempo
t('m:ss', X.formatoTempo(0) === '0:00' && X.formatoTempo(9.9) === '0:09' && X.formatoTempo(75) === '1:15' && X.formatoTempo(2327.2) === '38:47');
t('h:mm:ss dall\'ora in su', X.formatoTempo(3600) === '1:00:00' && X.formatoTempo(3725) === '1:02:05');
t('negativi e non numeri: 0:00', X.formatoTempo(-3) === '0:00' && X.formatoTempo(NaN) === '0:00' && X.formatoTempo(undefined) === '0:00' && X.formatoTempo('12') === '0:00');

// --- velocità
t('tre velocità', J(X.VELOCITA_ASCOLTO) === '[0.75,1,1.25]');
t('giro delle velocità', X.velocitaSuccessiva(0.75) === 1 && X.velocitaSuccessiva(1) === 1.25 && X.velocitaSuccessiva(1.25) === 0.75);
t('velocità sconosciuta: 1', X.velocitaSuccessiva(2) === 1 && X.velocitaSuccessiva(undefined) === 1);
t('nome con la virgola', X.nomeVelocita(0.75) === '0,75×' && X.nomeVelocita(1) === '1×' && X.nomeVelocita(1.25) === '1,25×');

// --- vignette della voce (stessa regola di vignetteInLettura)
const ag = [0, 3, 3, 7, 10, 12, 15, 20, 25];
t('prima che la voce cominci: nessuna', J(X.vignetteAllaVoce(ag, [], -1)) === '[]');
t('al primo capoverso: la 1', J(X.vignetteAllaVoce(ag, [], 0)) === '[0]' && J(X.vignetteAllaVoce(ag, [], 2)) === '[0]');
t('due vignette sullo stesso aggancio', J(X.vignetteAllaVoce(ag, [], 3)) === '[1,2]' && J(X.vignetteAllaVoce(ag, [], 6)) === '[1,2]');
t('l\'ultima', J(X.vignetteAllaVoce(ag, [], 40)) === '[8]');
t('le vignette fuori non si accendono', J(X.vignetteAllaVoce(ag, [9], 40)) === '[7]');
t('agganci in qualunque ordine', J(X.vignetteAllaVoce([5, 0, 9], [], 6)) === '[0]');
t('senza agganci: nessuna', J(X.vignetteAllaVoce(undefined, undefined, 4)) === '[]');
if (capi.length) {
  const n = capi[0], C = X.CAPITOLI[n];
  t('sui veri agganci: al capoverso dell\'aggancio si accende quella vignetta', C.agganci.every((g, k) => (C.fuori || []).indexOf(k + 1) >= 0 || X.vignetteAllaVoce(C.agganci, C.fuori, g).indexOf(k) >= 0));
}

// --- scorrimento: la voce nel terzo alto
t('capoverso corto: cima a un ottavo della vista', X.cimaPerLaVoce(1000, 200, 800, 0.7) === 900);
t('mai sopra l\'inizio del testo', X.cimaPerLaVoce(50, 200, 800, 0) === 0);
t('capoverso lungo: all\'inizio come un corto', X.cimaPerLaVoce(1000, 1600, 800, 0) === 900);
t('capoverso lungo: la riga stimata resta a un terzo', Math.abs(X.cimaPerLaVoce(1000, 1600, 900, 0.5) - (1000 + 800 - 300)) < 1e-9);
t('capoverso lungo: la meta cresce con la voce', X.cimaPerLaVoce(1000, 1600, 900, 0.2) < X.cimaPerLaVoce(1000, 1600, 900, 0.6));
t('si scorre solo oltre un dodicesimo della vista', !X.scartoDaScorrere(100, 150, 840) && X.scartoDaScorrere(100, 171, 840) && X.scartoDaScorrere(171, 100, 840));

// --- guardia d'avvio: la voce è partita se il tempo supera di 0,3 s il punto chiesto
t('ferma sul punto chiesto: non partita', !X.voceAvanzata(2000, 2000) && !X.voceAvanzata(2000, 2000.3));
t('oltre 0,3 s: partita', X.voceAvanzata(2000, 2000.31) && X.voceAvanzata(3.4, 12));
t('tempo vecchio prima di un salto in avanti: non partita', !X.voceAvanzata(2000, 11.6));
t('tempo non valido: non partita', !X.voceAvanzata(2000, NaN) && !X.voceAvanzata(2000, undefined) && !X.voceAvanzata(undefined, 5));
const MODG = HTML.slice(HTML.indexOf('const Audiolibro = (() => {'), HTML.indexOf('const Romanzo = (() => {'));
t('la guardia si scioglie mentre la voce avanza e si riarma a ogni salto', /function batti\(\)[\s\S]*?guardiaSciolta\(\)/.test(MODG) && /if \(vuole\) guardia\(t\)/.test(MODG));

// --- la pagina: lettore senza distrattori, API caricata solo al tocco, avviso ambra, crediti
t('IFrame API caricata solo da Audiolibro (al primo tocco)', (HTML.match(/youtube\.com\/iframe_api/g) || []).length === 1 && !/<script[^>]+youtube/.test(HTML));
t('parametri del lettore', /controls: 0, disablekb: 1, rel: 0, iv_load_policy: 3, playsinline: 1, enablejsapi: 1/.test(HTML) && /host: 'https:\/\/www\.youtube-nocookie\.com'/.test(HTML) && /cc_load_policy: 0/.test(HTML) && /unloadModule\('captions'\)/.test(HTML));
t('iframe senza puntatore', /\.au-video iframe,#au-yt\{[^}]*pointer-events:none/.test(HTML));
t('avviso ambra, mai rosso', /class="riquadro ambra au-errore"/.test(HTML) && /forse YouTube è bloccato dalla rete della scuola/.test(HTML));
t('crediti dell\'audiolibro sotto il lettore e nella pagina, senza link', /<p class="au-crediti">Audiolibro: Ménéstrandise Audiolibri, voce di E\. Camponeschi \(YouTube\)<\/p>/.test(HTML)
  && (HTML.match(/data-audiolibro>Audiolibro: Ménéstrandise/g) || []).length === 2 && !/href="[^"]*youtube/.test(HTML));
t('«Ascolta da qui» con aria-label', /'aria-label', 'Ascolta da questo capoverso'/.test(HTML));

console.log(ko ? `prova-audiolibro: ${ok} riuscite, ${ko} FALLITE` : `prova-audiolibro: tutte le ${ok} prove riuscite`);
process.exit(ko ? 1 : 0);
