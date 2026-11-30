// PROMESSI SPOSI ESCAPE ROOM — prova del blocco TESTO-GIOCO di index.html (puro, senza DOM): la leva
// TESTO_AL_GIOCATORE, il capoverso a cui si apre «Il testo del capitolo» per ogni riquadro, la ricerca facoltativa
// (CONFIG.RICERCA_NEL_TESTO) e, a livello di sorgente, che la finestra del testo non tocchi la partita.
// Uso:  node strumenti/prova-testo-gioco.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const SRC = ['CONFIG', 'CAPITOLI', 'ROMANZO', 'TESTO-GIOCO'].map(taglia).join('\n');
const NOMI = ['levaTesto', 'capoversoDelRiquadro', 'capoversiCon', 'prossimoTrovato', 'CAPITOLI', 'CONFIG'];
const X = vm.runInContext(SRC + '\n({' + NOMI.join(',') + '})', vm.createContext({}));

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };
const J = x => JSON.stringify(x);

// --- il blocco è puro
const B = taglia('TESTO-GIOCO');
t('niente DOM né memoria del dispositivo nel blocco', !/\b(document|window|localStorage|sessionStorage|innerHTML)\b/.test(B));

// --- le leve
t('predefinita: finestra', X.CONFIG.TESTO_AL_GIOCATORE === 'finestra');
t('ricerca spenta di serie', X.CONFIG.RICERCA_NEL_TESTO === false);
t('finestra: pulsante, passo all’apertura e a richiesta', J(X.levaTesto('finestra')) === J({ finestra: true, apertura: true, passo: true }));
t('apertura: niente pulsante, passo all’apertura', J(X.levaTesto('apertura')) === J({ finestra: false, apertura: true, passo: true }));
t('sempre: pulsante, passo solo a richiesta', J(X.levaTesto('sempre')) === J({ finestra: true, apertura: false, passo: true }));
t('mai: niente di niente', J(X.levaTesto('mai')) === J({ finestra: false, apertura: false, passo: false }));
t('maiuscole e spazi non contano', J(X.levaTesto('  Apertura ')) === J(X.levaTesto('apertura')));
t('valore sconosciuto, vuoto o null = finestra', ['boh', '', null, undefined, 3, 'constructor', '__proto__', 'toString'].every(v => J(X.levaTesto(v)) === J(X.levaTesto('finestra'))));
t('la leva restituisce una copia', (() => { const a = X.levaTesto('mai'); a.passo = true; return X.levaTesto('mai').passo === false; })());

// --- dove si apre il testo
const c1 = X.CAPITOLI[1];
t('capitolo I, riquadro 1: capoverso 0', J(X.capoversoDelRiquadro(c1, 0)) === J({ n: c1.agganci[0], fuori: false }));
t('capitolo I, riquadro 4: il suo aggancio', X.capoversoDelRiquadro(c1, 3).n === c1.agganci[3] && c1.agganci[3] === 9);
t('capitolo I, riquadro 8: il suo aggancio', X.capoversoDelRiquadro(c1, 7).n === c1.agganci[7] && c1.agganci[7] === 30);
t('capitolo I, riquadro 9 (fuori): in cima con la nota', J(X.capoversoDelRiquadro(c1, 8)) === J({ n: -1, fuori: true }));
t('capitolo senza dati: in cima', J(X.capoversoDelRiquadro(null, 2)) === J({ n: -1, fuori: false }) && J(X.capoversoDelRiquadro({}, 2)) === J({ n: -1, fuori: false }));
t('aggancio oltre la fine del testo: in cima', X.capoversoDelRiquadro({ agganci: [5, 99] }, 1, 20).n === -1 && X.capoversoDelRiquadro({ agganci: [5, 19] }, 1, 20).n === 19);
t('aggancio storto: in cima', [-1, 2.5, '3', null].every(v => X.capoversoDelRiquadro({ agganci: [v] }, 0).n === -1));
let tutti = true, fuoriVisti = 0;
Object.keys(X.CAPITOLI).forEach(n => {
  const c = X.CAPITOLI[n];
  for (let k = 0; k < 9; k++) {
    const d = X.capoversoDelRiquadro(c, k, c.capoversi.length);
    if (d.fuori) { fuoriVisti++; if (d.n !== -1 || c.fuori.indexOf(k + 1) < 0) tutti = false; }
    else if (d.n !== c.agganci[k] || d.n < 0 || d.n >= c.capoversi.length) tutti = false;
  }
});
t('38 capitoli × 9 riquadri: aggancio dentro il testo, oppure in cima se fuori', tutti);
t('le scene «fuori» sono tutte riconosciute', fuoriVisti === Object.keys(X.CAPITOLI).reduce((s, n) => s + (X.CAPITOLI[n].fuori || []).length, 0), fuoriVisti);

// --- la ricerca (solo con RICERCA_NEL_TESTO), sul testo vero del capitolo I
let TESTO = null;
vm.runInContext(fs.readFileSync(path.join(DIR, 'testo', '01.js'), 'utf8'), vm.createContext({ caricaTesto: d => { TESTO = d; } }));
const cap1 = TESTO.capoversi;
const perpetua = X.capoversiCon(cap1, 'Perpetua');
t('Perpetua: più capoversi, in ordine', perpetua.length > 3 && perpetua.every((v, i) => i === 0 || v > perpetua[i - 1]) && perpetua.every(i => /perpetua/i.test(cap1[i])), perpetua);
t('maiuscole e accenti non contano', J(X.capoversiCon(cap1, 'PERPETUA')) === J(perpetua) && J(X.capoversiCon(cap1, 'perche')) === J(X.capoversiCon(cap1, 'perché')));
t('meno di due lettere: niente', X.capoversiCon(cap1, 'a').length === 0 && X.capoversiCon(cap1, '  ').length === 0 && X.capoversiCon(cap1, null).length === 0);
t('parola che non c’è: niente', X.capoversiCon(cap1, 'astronave').length === 0);
t('capoversi mancanti: niente', X.capoversiCon(null, 'Perpetua').length === 0);
t('trova il prossimo: dal primo, poi in fila, poi di nuovo il primo', [X.prossimoTrovato(3, -1), X.prossimoTrovato(3, 0), X.prossimoTrovato(3, 1), X.prossimoTrovato(3, 2)].join() === '0,1,2,0');
t('trova il prossimo senza risultati', X.prossimoTrovato(0, -1) === -1 && X.prossimoTrovato(0, 2) === -1);
t('trova il prossimo da una posizione storta', X.prossimoTrovato(4, 9) === 0);

// --- nella pagina: chi legge la leva passa da levaTesto; la finestra del testo non tocca la partita
const diretti = HTML.replace(/\/\*CONFIG-INIZIO\*\/[\s\S]*?\/\*CONFIG-FINE\*\//, '').match(/CONFIG\.TESTO_AL_GIOCATORE/g) || [];
const viaLeva = HTML.match(/levaTesto\(CONFIG\.TESTO_AL_GIOCATORE\)/g) || [];
t('ogni lettura della leva passa da levaTesto', diretti.length > 0 && diretti.length === viaLeva.length, [diretti.length, viaLeva.length]);
t('nessun confronto con i vecchi valori', !/TESTO_AL_GIOCATORE\s*[!=]==/.test(HTML));
const a = HTML.indexOf('  function testoCapitolo() {'), b = HTML.indexOf('/* ---------- uscita:', a);
const F = a > 0 && b > a ? HTML.slice(a, b) : '';
t('la finestra del testo esiste', F.length > 0);
t('la finestra non è un aiuto: niente spinte, soluzioni, dati, riepilogo', F && !/\b(manda|aiuto|riepilogo|datiPasso|datiUscita|chiediAiuto|tenta)\(|p\.(spinte|soluzioni|errori|trovati|aperti|attivo)\b/.test(F));
t('la finestra non scrive sul dispositivo', F && !/localStorage|sessionStorage|document\.cookie/.test(F));
t('testo dei capoversi da textContent', F && /e\.textContent = x/.test(F));
t('ricerca solo con la leva', F && /CONFIG\.RICERCA_NEL_TESTO === true/.test(F) && /if \(!ricerca\) return;/.test(F));
t('«Carico il capitolo…» e «Riprova» in ambra', F && /Carico il capitolo…/.test(F) && /riquadro ambra[\s\S]*gt-riprova/.test(F));
t('pulsante «Il testo del capitolo» nella testata del gioco, con l’icona del libro', /id="g-testo"[^>]*><svg class="ic" aria-hidden="true"><use href="#i-libro"\/><\/svg><span>Il testo<span class="g-lungo"> del capitolo<\/span><\/span><\/button>\s*<button class="btn piccolo" id="g-missione"/.test(HTML));
t('il pulsante si mostra secondo la leva, in ogni stanza', /\$\('#g-testo'\)\.hidden = !levaTesto\(CONFIG\.TESTO_AL_GIOCATORE\)\.finestra;/.test(HTML));
t('niente emoji nella finestra', F && !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(F));

// --- documentazione
const README = fs.readFileSync(path.join(DIR, 'README.md'), 'utf8'), GUIDA = fs.readFileSync(path.join(DIR, 'guida-docenti.html'), 'utf8');
t('README: le due leve', /`TESTO_AL_GIOCATORE` \| `'finestra'`/.test(README) && /`RICERCA_NEL_TESTO` \| `false`/.test(README));
t('guida per i docenti: il testo del capitolo durante il gioco', /Il testo del capitolo/.test(GUIDA));

console.log(ok + ' superate, ' + ko + ' fallite');
process.exit(ko ? 1 : 0);
