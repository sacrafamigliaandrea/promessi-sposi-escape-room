// PROMESSI SPOSI ESCAPE ROOM — prova del blocco GIOCO di index.html (motore della partita, puro, senza DOM)
// e della stanza d'esempio sul capitolo I.
// Uso:  node strumenti/prova-gioco.js
// I blocchi CONFIG, CAPITOLI, REPERTORIO, REGOLE, GIOCO e STANZA-ESEMPIO girano in un contesto vm senza window né document:
// se il motore toccasse il DOM, qui si romperebbe.
const fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const SRC = ['CONFIG', 'CAPITOLI', 'REPERTORIO', 'REGOLE', 'GIOCO', 'STANZA-ESEMPIO'].map(taglia).join('\n');
const NOMI_R = ['apre', 'problemiStanza', 'normalizzaParola'];
const NOMI_G = ['nuovaPartita', 'tocca', 'prova', 'aiuto', 'rivedi', 'riepilogo', 'carteTrovate', 'rispostaGiusta', 'soluzioneLeggibile', 'mescola'];
const ctx = vm.createContext({});
const X = vm.runInContext(SRC + '\n({ R: {' + NOMI_R.join(',') + '}, G: {' + NOMI_G.join(',') + '}, STANZA_ESEMPIO, REPERTORIO, CONFIG })', ctx);
const { R, G, STANZA_ESEMPIO, REPERTORIO, CONFIG } = X;

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };

// --- appoggi
const stanza = STANZA_ESEMPIO;
const risposta = q => G.rispostaGiusta(q.s);
function apriTutte(p) {
  while (!p.fine) {
    const q = stanza.r[p.attivo];
    q.i.forEach(d => G.tocca(p, d.x, d.y));                        // trova tutti gli indizi del riquadro
    if (!G.prova(p, risposta(q)).ok) throw new Error('la risposta giusta non apre il riquadro ' + (p.attivo + 1));
  }
}
const cartaDelPrimoIndizioConCarta = s => { for (const q of s.r) for (const d of q.i) if (d.k) return d.k; return null; };

// --- il motore, sulla stanza d'esempio (prove del piano)
const p = G.nuovaPartita(stanza);
t('si parte dal riquadro 1', p.attivo === 0 && p.aperti === 0 && !p.fine);
t('tocco lontano', G.tocca(p, 0, 0) === -1);
t('tocco sull’indizio', G.tocca(p, stanza.r[0].i[0].x + 50, stanza.r[0].i[0].y) === 0 && p.trovati[0].includes(0));
t('risposta sbagliata non blocca', !G.prova(p, 'no').ok && p.errori[0] === 1 && p.attivo === 0);
t('prima spinta', G.aiuto(p).testo === stanza.r[0].h[0] && p.spinte[0] === 1);
t('seconda spinta', G.aiuto(p).testo === stanza.r[0].h[1] && p.spinte[0] === 2);
t('la soluzione apre il riquadro e resta segnata', G.aiuto(p).livello === 3 && p.soluzioni[0] === 1 && p.attivo === 1);
t('risposta giusta apre', G.prova(p, risposta(stanza.r[1])).ok && p.attivo === 2);
t('indizio di un riquadro non ancora aperto', G.tocca(p, stanza.r[5].i[0].x, stanza.r[5].i[0].y) === -1 || stanza.r[5].i[0].x === stanza.r[2].i[0].x);
G.rivedi(p, 0); t('rivedere non cambia il riquadro attivo', p.attivo === 2);
apriTutte(p);
t('uscita', p.fine && p.aperti === 9);
t('riepilogo: 9 aperte, 1 soluzione, 2 spinte', (r => r.aperte === 9 && r.soluzioni === 1 && r.spinte === 2)(G.riepilogo(p)), G.riepilogo(p));
t('stanza d’esempio valida', R.problemiStanza(STANZA_ESEMPIO).length === 0, R.problemiStanza(STANZA_ESEMPIO));
t('carta trovata nel taccuino', G.carteTrovate(p).includes(cartaDelPrimoIndizioConCarta(stanza)));
t('stanza d’esempio sul capitolo I con i 5 tipi', STANZA_ESEMPIO.cap === 1 && new Set(STANZA_ESEMPIO.r.map(q => q.s.t)).size === 5);
t('stanza d’esempio con protagonista don Abbondio', STANZA_ESEMPIO.pro === 'pp3' && REPERTORIO.pp3.nome === 'Don Abbondio' && STANZA_ESEMPIO.mis.length >= 10);

// --- il motore: casi in più
t('riepilogo senza punti', JSON.stringify(Object.keys(G.riepilogo(p)).sort()) === JSON.stringify(['aperte', 'errori', 'soluzioni', 'spinte']));
t('riepilogo: errori contati', G.riepilogo(p).errori === 1);
t('a partita finita niente tocchi, prove né aiuti', G.tocca(p, stanza.r[8].i[0].x, stanza.r[8].i[0].y) === -1 && !G.prova(p, risposta(stanza.r[8])).ok && G.aiuto(p).livello === 0);
t('carte in ordine di ritrovamento, senza doppioni', (() => {
  const q = G.nuovaPartita(stanza), atteso = [];
  stanza.r.forEach(r => r.i.forEach(d => { if (d.k && !atteso.includes(d.k)) atteso.push(d.k); }));
  apriTutte(q); apriTutte(q);
  const c = G.carteTrovate(q); return c.length === new Set(c).size && JSON.stringify(c) === JSON.stringify(atteso);
})());
t('carte: copia, non lo stato', (() => { const q = G.nuovaPartita(stanza); G.tocca(q, stanza.r[0].i[0].x, stanza.r[0].i[0].y); G.carteTrovate(q).push('zz'); return G.carteTrovate(q).length === 1; })());
t('lo stesso indizio toccato due volte conta una volta', (() => { const q = G.nuovaPartita(stanza), d = stanza.r[0].i[0]; G.tocca(q, d.x, d.y); G.tocca(q, d.x + 5, d.y); return q.trovati[0].length === 1; })());
t('tocco al bordo del raggio', (() => { const q = G.nuovaPartita(stanza), d = stanza.r[0].i[0], R0 = CONFIG.RAGGIO_INDIZIO;
  return G.tocca(q, d.x, d.y + R0 + 1) !== 0 && G.tocca(q, d.x, d.y + R0) === 0; })());
t('rivedere un riquadro chiuso non si può', (() => { const q = G.nuovaPartita(stanza); return G.rivedi(q, 4) === false && q.vista === 0 && G.rivedi(q, 0) === true; })());
t('rivedere sposta solo la vista', (() => { const q = G.nuovaPartita(stanza); G.prova(q, risposta(stanza.r[0])); G.rivedi(q, 0); return q.vista === 0 && q.attivo === 1; })());
t('tocchi solo nel riquadro attivo anche mentre si rivede', (() => { const q = G.nuovaPartita(stanza); G.prova(q, risposta(stanza.r[0])); G.rivedi(q, 0);
  const d = stanza.r[0].i[1]; return G.tocca(q, d.x, d.y) === -1 || stanza.r[1].i.some(e => Math.hypot(e.x - d.x, e.y - d.y) <= CONFIG.RAGGIO_INDIZIO); })());
t('le risposte giuste restano (scia per il collaudo)', (() => { const q = G.nuovaPartita(stanza); G.prova(q, ' ' + risposta(stanza.r[0]) + ' '); G.aiuto(q); G.aiuto(q); G.aiuto(q);
  return q.risposte[0] === ' ' + risposta(stanza.r[0]) + ' ' && q.risposte[1] === null; })());
t('le risposte giuste aprono tutte e 9 le serrature', stanza.r.every(q => R.apre(q.s, risposta(q))));
t('soluzione leggibile per ogni tipo', stanza.r.every(q => typeof G.soluzioneLeggibile(q.s) === 'string' && G.soluzioneLeggibile(q.s).length > 0));
t('soluzione leggibile: ordine e carta', G.soluzioneLeggibile({ t: 'o', v: ['a', 'b', 'c'] }) === 'a · b · c' && G.soluzioneLeggibile({ t: 'k', v: 'pp3' }) === 'Don Abbondio');
t('mescola: mai l’ordine giusto, sempre tutti gli indici', (() => {
  for (let n = 3; n <= 5; n++) for (let k = 0; k < 200; k++) { const m = G.mescola(n); if (m.join('') === Array.from({ length: n }, (_, i) => i).join('') || [...m].sort().join('') !== Array.from({ length: n }, (_, i) => i).join('')) return false; }
  return true; })());
t('aiuto: livelli 1, 2, 3 in fila, poi il riquadro dopo riparte da 1', (() => { const q = G.nuovaPartita(stanza);
  const l = [G.aiuto(q).livello, G.aiuto(q).livello, G.aiuto(q), G.aiuto(q).livello]; return l[0] === 1 && l[1] === 2 && l[2].livello === 3 && l[2].testo === null && l[3] === 1 && q.attivo === 1; })());

// --- la stanza d'esempio contro il testo del capitolo I (testo/01.js)
let TESTO = null;
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'testo', '01.js'), 'utf8'), vm.createContext({ caricaTesto: d => { TESTO = d; } }));
const pezzo = pos => TESTO.capoversi[pos[0]].slice(pos[1], pos[2]);
t('estratto: l’attacco del romanzo', /^Quel ramo del lago di Como/.test(pezzo(stanza.est)) && /nuovi seni\.$/.test(pezzo(stanza.est)), pezzo(stanza.est).slice(0, 40));
t('missione al massimo di 140 caratteri', stanza.mis.length <= 140, stanza.mis.length);
t('missione fedele al capitolo: il segreto lo confida a Perpetua', !/senza tradire/i.test(stanza.mis));
t('carta dei bravi senza nomi sbagliati', REPERTORIO.ps1.nome === 'I Bravi');
t('copertina: il bivio del tabernacolo', stanza.cop === 's11');
t('ogni riquadro ha il suo passo, che comincia e finisce a parola intera', stanza.r.every(q => {
  if (!q.p) return false;
  const c = TESTO.capoversi[q.p[0]], a = q.p[1], b = q.p[2];
  return (a === 0 || /[\s“]/.test(c[a - 1])) && (b === c.length || /[\s,;:.!?”]/.test(c[b]) || /[.!?”;,]/.test(c[b - 1]));
}), stanza.r.map(q => q.p && pezzo(q.p).slice(0, 30)));
/* ogni soluzione detta dal testo: la parola (o il numero, o il nome) compare nel passo del suo riquadro */
const nelPasso = (k, re) => re.test(pezzo(stanza.r[k].p));
t('R1: l’anno 1628 nel passo', stanza.r[0].s.v === '1628' && nelPasso(0, /anno 1628/));
t('R2: i ciottoli nel passo', normalizzare(stanza.r[1].s.v) === 'ciottoli' && nelPasso(1, /i ciottoli che facevano inciampo/));
t('R3: i bravi nel passo, carta dei Bravi', stanza.r[2].s.v === 'ps1' && nelPasso(2, /specie de’ bravi/));
t('R4: la battuta di don Abbondio nel passo, cartellini nell’ordine del dialogo', stanza.r[3].s.t === 'o' && nelPasso(3, /Lei ha intenzione/));
t('R5: don Rodrigo nel passo, carta di Don Rodrigo', stanza.r[4].s.v === 'pp5' && REPERTORIO.pp5.nome === 'Don Rodrigo' && nelPasso(4, /don Rodrigo nostro padrone/));
t('R6: il cuor di leone nel passo', normalizzare(stanza.r[5].s.v) === 'leone' && nelPasso(5, /cuor di leone/));
t('R7: i venticinque lettori nel passo', stanza.r[6].s.v === '25' && nelPasso(6, /venticinque lettori/));
t('R8: il bicchiere nel passo, il punto sul bicchiere', stanza.r[7].s.t === 'u' && nelPasso(7, /bicchiere del mio vino/));
t('R9: il lume nel passo, la sera in ordine', stanza.r[8].s.t === 'o' && nelPasso(8, /prese il lume/));
t('indizi con carte del repertorio (personaggi o luoghi)', stanza.r.every(q => q.i.every(d => !d.k || ['personaggio', 'luogo'].includes(REPERTORIO[d.k].tipo))));
t('nessuna carta-soluzione regalata da un indizio', stanza.r.every(q => q.s.t !== 'k' || !stanza.r.some(r => r.i.some(d => d.k === q.s.v))));
function normalizzare(s) { return R.normalizzaParola(s); }

console.log(ok + ' superate, ' + ko + ' fallite');
process.exit(ko ? 1 : 0);
