// PROMESSI SPOSI ESCAPE ROOM — prova del trailer d'apertura (blocchi TRAILER e TRAILER-TEMPI di index.html).
// Uso:  node strumenti/prova-trailer.js
// Controlla: frasi e quadri in ordine di tempo, durata totale 60-70 s, ogni frase del copione (docs/trailer-copione.md,
// «Testo semplice») presente una volta sola e nell'ordine, la scala dei tempi sulla durata vera di audio/trailer.mp3
// (conserva l'ordine e finisce esattamente alla fine della voce), la ricerca del quadro attivo, le immagini sul disco.
const fs = require('fs'), path = require('path'), vm = require('vm');
const RADICE = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(RADICE, 'index.html'), 'utf8');
const COPIONE = fs.readFileSync(path.join(RADICE, 'docs', 'trailer-copione.md'), 'utf8');

function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a + ('/*' + nome + '-INIZIO*/').length, b);
}
const ctx = vm.createContext({});
vm.runInContext(taglia('TRAILER') + '\n' + taglia('TRAILER-TEMPI') + '\nthis.TRAILER = TRAILER; this.tempiTrailer = tempiTrailer; this.cueAttivo = cueAttivo; this.avanzaTempo = avanzaTempo;', ctx);
const { TRAILER, tempiTrailer, cueAttivo, avanzaTempo } = ctx;

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };
const crescente = l => l.every((x, i) => i === 0 || x.t > l[i - 1].t);

// ---------- dati
t('frasi non vuote', Array.isArray(TRAILER.frasi) && TRAILER.frasi.length > 0);
t('quadri non vuoti', Array.isArray(TRAILER.quadri) && TRAILER.quadri.length > 0);
t('frasi in ordine di tempo (strettamente crescenti)', crescente(TRAILER.frasi));
t('quadri in ordine di tempo (strettamente crescenti)', crescente(TRAILER.quadri));
t('primo quadro a 0 s', TRAILER.quadri[0].t === 0);
t('le frasi stanno dentro la voce', TRAILER.frasi.every(f => f.t >= 0 && f.t < TRAILER.durata));
t('i quadri stanno dentro la voce', TRAILER.quadri.every(q => q.t >= 0 && q.t < TRAILER.durata));
const totale = TRAILER.durata + TRAILER.coda;
t('durata totale fra 60 e 70 s', totale >= 60 && totale <= 70, totale);
t('ogni frase dura almeno 0,8 s', TRAILER.frasi.every((f, i, l) => (i + 1 < l.length ? l[i + 1].t : TRAILER.durata) - f.t >= 0.8));
t('ogni quadro dura almeno 0,6 s', TRAILER.quadri.every((q, i, l) => (i + 1 < l.length ? l[i + 1].t : TRAILER.durata) - q.t >= 0.6));
t('sottotitoli corti (al massimo 90 caratteri, due righe)', TRAILER.frasi.every(f => f.testo.length <= 90), TRAILER.frasi.filter(f => f.testo.length > 90).map(f => f.testo));
const TIPI = ['foto', 'carta', 'griglia', 'nastro', 'serrature', 'trittico', 'titolo'];
t('tipi di quadro noti', TRAILER.quadri.every(q => TIPI.includes(q.tipo)), TRAILER.quadri.filter(q => !TIPI.includes(q.tipo)).map(q => q.tipo));
// i passi (tempi interni di griglie, serrature, trittico, timbro) stanno dentro il loro quadro e sono in ordine
TRAILER.quadri.forEach((q, i, l) => {
  if (!q.passi) return;
  const fine = i + 1 < l.length ? l[i + 1].t : TRAILER.durata + TRAILER.coda;
  t('passi del quadro ' + (i + 1) + ' in ordine e dentro il quadro', q.passi.every((p, j) => p >= q.t && p < fine && (j === 0 || p >= q.passi[j - 1])), q.passi);
});
t('serrature con tre passi (scene, chiusura, apertura) o uno (fermati)', TRAILER.quadri.filter(q => q.tipo === 'serrature').every(q => q.passi && q.passi.length === (q.modo === 'fermati' ? 1 : 3)));
t('griglie e serrature con 9 immagini', TRAILER.quadri.filter(q => q.tipo === 'griglia' || q.tipo === 'serrature').every(q => q.imgs && q.imgs.length === 9));
t('trittico: tre immagini, tre nomi, tre passi', TRAILER.quadri.filter(q => q.tipo === 'trittico').every(q => q.imgs.length === 3 && q.nomi.length === 3 && q.passi.length === 3));
t("c'è la tavola che si chiude a serrature e si riapre", TRAILER.quadri.some(q => q.tipo === 'serrature' && q.modo !== 'fermati'));
t("c'è una griglia 3×3", TRAILER.quadri.some(q => q.tipo === 'griglia'));
t('niente emoji nei testi del trailer', !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(JSON.stringify(TRAILER)));

// ---------- il copione: «Testo semplice», righe che iniziano con "> "
const sez = COPIONE.slice(COPIONE.indexOf('## Testo semplice'));
const testo = sez.split('\n').filter(r => r.startsWith('> ')).map(r => r.slice(2).trim()).join(' ');
t('copione letto', testo.length > 400, testo.length);
const unite = TRAILER.frasi.map(f => f.testo).join(' ');
t('i sottotitoli sono il testo semplice del copione, parola per parola', unite === testo, { unite, testo });
const frasi = testo.split(/(?<=[.])\s+/);
t('copione: almeno 15 frasi', frasi.length >= 15, frasi.length);
let da = 0, inOrdine = true;
frasi.forEach(f => {
  const n = unite.split(f).length - 1;
  t('frase presente una volta sola: ' + f, n === 1, n);
  const i = unite.indexOf(f, da); if (i < 0) inOrdine = false; else da = i + f.length;
});
t('frasi del copione nell\'ordine del copione', inOrdine);
t('nessun sottotitolo spezza una parola', TRAILER.frasi.every(f => /^\S/.test(f.testo) && /\S$/.test(f.testo)));

// ---------- scala dei tempi
const base = tempiTrailer(TRAILER, 0);
t('senza audio: fattore 1', base.fattore === 1);
t('senza audio: tempi invariati', base.frasi.every((f, i) => f.t === TRAILER.frasi[i].t) && base.quadri.every((q, i) => q.t === TRAILER.quadri[i].t));
t('senza audio: fine = durata + coda', Math.abs(base.fine - totale) < 1e-9, base.fine);
t('durata assurda (NaN, Infinity) = senza audio', tempiTrailer(TRAILER, NaN).fattore === 1 && tempiTrailer(TRAILER, Infinity).fattore === 1);
[48, 58.37, TRAILER.durata, 66.2, 80].forEach(d => {
  const s = tempiTrailer(TRAILER, d);
  t('scala ' + d + ' s: frasi ancora in ordine', crescente(s.frasi));
  t('scala ' + d + ' s: quadri ancora in ordine', crescente(s.quadri));
  t('scala ' + d + ' s: la voce finisce alla durata dell\'audio', s.voce === d, s.voce);
  t('scala ' + d + ' s: fine = audio + coda (la coda non si scala)', Math.abs(s.fine - (d + TRAILER.coda)) < 1e-9, s.fine);
  t('scala ' + d + ' s: ultima frase prima della fine della voce', s.frasi[s.frasi.length - 1].t < d);
  t('scala ' + d + ' s: proporzioni conservate', s.frasi.every((f, i) => Math.abs(f.t - TRAILER.frasi[i].t * d / TRAILER.durata) < 0.002));
  t('scala ' + d + ' s: anche i passi interni si scalano', s.quadri.every((q, i) => !q.passi || q.passi.every((p, j) => Math.abs(p - TRAILER.quadri[i].passi[j] * d / TRAILER.durata) < 0.002)));
  t('scala ' + d + ' s: i dati originali restano intatti', TRAILER.frasi[1].t === base.frasi[1].t);
});

// ---------- ricerca del quadro o della frase attiva
const L = [{ t: 0 }, { t: 1.5 }, { t: 3 }, { t: 7.25 }];
t('cueAttivo prima del primo: -1', cueAttivo([{ t: 0.3 }], 0.1) === -1);
t('cueAttivo esattamente su un inizio', cueAttivo(L, 1.5) === 1 && cueAttivo(L, 0) === 0);
t('cueAttivo in mezzo', cueAttivo(L, 2.9) === 1 && cueAttivo(L, 5) === 2);
t('cueAttivo dopo l\'ultimo', cueAttivo(L, 99) === 3);
t('cueAttivo lista vuota', cueAttivo([], 3) === -1);
t('cueAttivo coincide con la ricerca lineare su tutto il trailer', [...Array(700)].every((_, k) => {
  const x = k / 10, lin = base.quadri.reduce((m, q, i) => (q.t <= x ? i : m), -1);
  return cueAttivo(base.quadri, x) === lin;
}));

// ---------- orologio: pausa e ripresa (avanzaTempo)
const S0 = { modo: 'orologio', fermo: false, tAudio: 0, finita: false, voce: 62, orologio: 10, dopoVoce: 0 };
const ap = avanzaTempo(S0, 0.05);
t('orologio: avanza di dt', Math.abs(ap.t - 10.05) < 1e-9 && Math.abs(ap.orologio - 10.05) < 1e-9);
t('orologio: dt limitato a 0,1 s (scatti, pagina nascosta)', Math.abs(avanzaTempo(S0, 5).t - 10.1) < 1e-9);
t('orologio: dt negativo o mancante = fermo', avanzaTempo(S0, -1).t === 10 && avanzaTempo(S0).t === 10);
t('pausa (orologio): niente avanza', avanzaTempo({ ...S0, fermo: true }, 0.1).t === 10 && avanzaTempo({ ...S0, fermo: true }, 0.1).orologio === 10);
// ripresa dallo stesso punto: 30 passi fermi in mezzo non spostano il tempo
let st = { ...S0 }; for (let k = 0; k < 20; k++) st = { ...st, ...avanzaTempo(st, 0.05) };
const prima = st.orologio; for (let k = 0; k < 30; k++) st = { ...st, ...avanzaTempo({ ...st, fermo: true }, 0.1) };
t('pausa e ripresa: si riparte dallo stesso istante', st.orologio === prima && Math.abs(avanzaTempo(st, 0.05).t - (prima + 0.05)) < 1e-9);
const SV = { modo: 'voce', fermo: false, tAudio: 33.2, finita: false, voce: 58, orologio: 0, dopoVoce: 0 };
t('voce: il tempo è quello dell\'audio', avanzaTempo(SV, 0.05).t === 33.2);
t('voce in pausa: resta sul punto dell\'audio', avanzaTempo({ ...SV, fermo: true }, 0.1).t === 33.2);
t('voce finita: la coda conta da sé', Math.abs(avanzaTempo({ ...SV, finita: true, dopoVoce: 1 }, 0.05).t - 59.05) < 1e-9);
t('voce quasi alla fine (20 ms): si passa alla coda', avanzaTempo({ ...SV, tAudio: 57.99 }, 0.05).t > 58);
t('coda in pausa: ferma', avanzaTempo({ ...SV, finita: true, dopoVoce: 1, fermo: true }, 0.1).t === 59);
t('attesa: tempo 0', avanzaTempo({ ...S0, modo: 'attesa' }, 0.1).t === 0);
t('avanzaTempo non modifica lo stato ricevuto', (() => { const x = { ...S0 }; avanzaTempo(x, 0.1); return x.orologio === 10; })());

// ---------- mappatura a tratti sui tempi veri della voce (TRAILER.voce = { durata, inizi })
{
  const n = TRAILER.frasi.length;
  // voce finta: frasi con velocità diverse, durata 80 s
  const inizi = TRAILER.frasi.map((f, i) => Math.round((0.25 + i * 4.5 + (i % 3) * 0.7) * 1000) / 1000);
  const T2 = { ...TRAILER, voce: { durata: 80, inizi } };
  const m = tempiTrailer(T2, 80);
  t('a tratti: attiva con inizi e durata coerenti', m.aTratti === true);
  t('a tratti: ogni frase comincia esattamente al suo inizio vero', m.frasi.every((f, i) => Math.abs(f.t - inizi[i]) < 0.002), m.frasi.map(f => f.t));
  t('a tratti: quadri ancora in ordine', crescente(m.quadri));
  t('a tratti: primo quadro a 0', m.quadri[0].t === 0);
  t('a tratti: ultimo quadro prima della fine della voce', m.quadri[m.quadri.length - 1].t < 80);
  t('a tratti: un quadro che parte con una frase parte con la sua voce',
    TRAILER.quadri.every((q, i) => { const k = TRAILER.frasi.findIndex(f => f.t === q.t); return k < 0 || Math.abs(m.quadri[i].t - inizi[k]) < 0.002; }));
  t('a tratti: passi dentro il loro quadro', m.quadri.every((q, i, l) => !q.passi || q.passi.every(x => x >= q.t && x < (i + 1 < l.length ? l[i + 1].t : 80))));
  t('a tratti: fine = voce + coda', m.voce === 80 && m.fine === 80 + TRAILER.coda);
  t('a tratti: durata del file diversa di più di 1,5 s = fattore unico', tempiTrailer(T2, 83).aTratti === false);
  t('a tratti: inizi di lunghezza sbagliata = fattore unico', tempiTrailer({ ...TRAILER, voce: { durata: 80, inizi: inizi.slice(1) } }, 80).aTratti === false);
  t('a tratti: senza audio nulla cambia', tempiTrailer(T2, 0).aTratti === false && tempiTrailer(T2, 0).frasi[0].t === TRAILER.frasi[0].t);
  t('voce vera nei dati: inizi uno per frase e crescenti', !TRAILER.voce || (TRAILER.voce.inizi.length === n && TRAILER.voce.inizi.every((x, i, l) => i === 0 || x > l[i - 1])));
  const mp3 = path.join(RADICE, 'audio', 'trailer.mp3');
  t('voce vera nei dati: durata vicina a quella del file (se c\'è)', !TRAILER.voce || !fs.existsSync(mp3) ||
    Math.abs(TRAILER.voce.durata - durataMp3(mp3)) <= 1.5, TRAILER.voce && TRAILER.voce.durata);
}
function durataMp3(f) {
  try { return parseFloat(require('child_process').execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString()); }
  catch (e) { return TRAILER.voce ? TRAILER.voce.durata : 0; }   // senza ffprobe la prova non si può fare: non fallisce
}

// ---------- immagini sul disco (solo del progetto)
const immagini = new Set();
TRAILER.quadri.forEach(q => { [q.img, q.fondo].concat(q.imgs || []).forEach(p => { if (p) immagini.add(p); }); });
t('almeno 30 immagini diverse', immagini.size >= 30, immagini.size);
immagini.forEach(p => {
  t('immagine del progetto: ' + p, /^(vignette\/\d\d\/(\d|t)|manzoni\/(\d|t)|repertorio\/[a-z_0-9]+\/(\d|t))\.webp$/.test(p));
  t('immagine sul disco: ' + p, fs.existsSync(path.join(RADICE, p)));
});
t('audio atteso in audio/trailer.mp3', TRAILER.audio === 'audio/trailer.mp3');

console.log(`prova-trailer: ${ok} ok, ${ko} falliti`);
process.exit(ko ? 1 : 0);
