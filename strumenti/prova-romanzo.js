// PROMESSI SPOSI ESCAPE ROOM — prova del blocco ROMANZO di index.html (puro, senza DOM): ricerca fra i capitoli,
// stanze per capitolo, vignetta in lettura mentre scorre il testo, collegamento diretto #cap=12&leggi, capitoli vicini.
// Uso:  node strumenti/prova-romanzo.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const SRC = ['CONFIG', 'CAPITOLI', 'ROMANZO'].map(taglia).join('\n');
const NOMI = ['normalizzaRicerca', 'daRomano', 'cercaCapitoli', 'stanzePerCapitolo', 'vignetteInLettura', 'leggiCollegamento', 'capitoliVicini',
  'SCHEDE_CAPITOLO', 'CAPITOLI'];
const X = vm.runInContext(SRC + '\n({' + NOMI.join(',') + '})', vm.createContext({}));

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };
const J = x => JSON.stringify(x);
const TUTTI = Object.keys(X.CAPITOLI).map(Number).sort((a, b) => a - b);

// --- il blocco è puro: niente DOM, niente memoria del dispositivo
const B = taglia('ROMANZO');
t('niente DOM nel blocco', !/\b(document|window|localStorage|sessionStorage|innerHTML)\b/.test(B));

// --- normalizzazione e numeri romani
t('accenti, apostrofi tipografici e maiuscole', X.normalizzaRicerca('  L’Innominato, «Perché?» ') === 'l innominato perche');
t('vuoto e null', X.normalizzaRicerca('') === '' && X.normalizzaRicerca(null) === '');
const romano = n => { const r = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, c] of r) while (n >= v) { s += c; n -= v; } return s; };
t('ogni capitolo si legge dal suo numero romano', TUTTI.every(n => X.daRomano(romano(n)) === n && X.daRomano(romano(n).toLowerCase()) === n));
t('romani scritti male valgono 0', ['IIII', 'VV', 'IL', 'abc', '', 'XIIV'].every(s => X.daRomano(s) === 0));

// --- ricerca
t('ricerca vuota = tutti, nello stesso ordine', J(X.cercaCapitoli(X.CAPITOLI, TUTTI, '   ')) === J(TUTTI));
t('la ricerca non cambia l\'elenco dei capitoli aperti', (() => { const a = TUTTI.slice(); X.cercaCapitoli(X.CAPITOLI, a, 'renzo'); return J(a) === J(TUTTI); })());
const azz = X.cercaCapitoli(X.CAPITOLI, TUTTI, 'Azzecca');
t('nel titolo: «Azzecca» trova il capitolo III', azz.indexOf(3) >= 0, azz);
const bravi = X.cercaCapitoli(X.CAPITOLI, TUTTI, 'bravi');
t('«bravi» trova il capitolo I (titolo e didascalie)', bravi[0] === 1, bravi);
const perp = X.cercaCapitoli(X.CAPITOLI, TUTTI, 'perpetua');
t('in una didascalia: «Perpetua» trova il capitolo I', perp.indexOf(1) >= 0, perp);
t('ogni risultato contiene davvero la parola', perp.every(n => /perpetua/i.test(X.CAPITOLI[n].titolo + X.CAPITOLI[n].didascalie.join(' '))));
t('senza accenti: «poverta» o «città» come scritte', J(X.cercaCapitoli(X.CAPITOLI, TUTTI, 'citta')) === J(X.cercaCapitoli(X.CAPITOLI, TUTTI, 'città')));
t('apostrofo tipografico o dritto: uguale', J(X.cercaCapitoli(X.CAPITOLI, TUTTI, "l'innominato")) === J(X.cercaCapitoli(X.CAPITOLI, TUTTI, 'L’Innominato'))
  && X.cercaCapitoli(X.CAPITOLI, TUTTI, "l'innominato").length > 0);
const due = X.cercaCapitoli(X.CAPITOLI, TUTTI, 'don abbondio perpetua');
t('più parole: tutte devono esserci', due.length > 0 && due.every(n => { const s = (X.CAPITOLI[n].titolo + ' ' + X.CAPITOLI[n].didascalie.join(' ')).toLowerCase(); return s.includes('abbondio') && s.includes('perpetua'); }), due);
t('numero arabo: il capitolo con quel numero', J(X.cercaCapitoli(X.CAPITOLI, TUTTI, '12')) === '[12]');
t('numero romano: anche il capitolo con quel numero', X.cercaCapitoli(X.CAPITOLI, TUTTI, 'XXXI').indexOf(31) >= 0);
t('numero fuori dai capitoli: nessuno', J(X.cercaCapitoli(X.CAPITOLI, TUTTI, '99')) === '[]');
t('parola che non c\'è: nessuno', J(X.cercaCapitoli(X.CAPITOLI, TUTTI, 'astronave')) === '[]');
t('solo fra i capitoli aperti', J(X.cercaCapitoli(X.CAPITOLI, [2, 3], 'bravi').filter(n => n === 1)) === '[]');
t('capitolo aperto ma assente da CAPITOLI: ignorato', J(X.cercaCapitoli(X.CAPITOLI, [1, 77], 'bravi')) === '[1]');

// --- stanze per capitolo
const voci = [{ sid: 'Sa1', v: 1, cap: 1 }, { sid: 'Sa1', v: 2, cap: 1 }, { sid: 'Sb2', v: 1, cap: 1 }, { sid: 'Sc3', v: 1, cap: 12 },
  { esempio: true, sid: '', v: 0, cap: 1 }, null, { sid: 'Sd4', v: 1, cap: 99 }, { sid: '', v: 1, cap: 2 }];
const conti = X.stanzePerCapitolo(voci, [1, 2, 12]);
t('due versioni della stessa stanza contano una volta', conti[1] === 2, conti);
t('ogni capitolo aperto ha il suo conto, anche zero', conti[2] === 0 && conti[12] === 1 && Object.keys(conti).length === 3, conti);
t('l\'esempio, le voci rotte e i capitoli chiusi non contano', !(99 in conti));
t('le stanze pronte (esempio:true, pronta:true) non contano', J(X.stanzePerCapitolo([{ esempio: true, pronta: true, sid: '', v: 0, cap: 2 }, { sid: 'Se1', v: 1, cap: 2 }], [2, 4])) === '{"2":1,"4":0}');
t('elenco assente: tutti a zero', J(X.stanzePerCapitolo(null, [1, 2])) === '{"1":0,"2":0}');

// --- vignetta in lettura
const ag = [0, 1, 1, 9, 13, 24, 29, 30, 63], fuori = [9];
const cima = {}; [0, 1, 9, 13, 24, 29, 30, 63].forEach((c, i) => { cima[c] = i * 1000; });
t('prima del primo aggancio: la vignetta 1 (aggancio in cima)', J(X.vignetteInLettura(ag, fuori, cima, 0)) === '[0]');
t('riga prima di ogni aggancio: nessuna', J(X.vignetteInLettura(ag, fuori, { 0: 50, 1: 60 }, 10)) === '[]');
t('due vignette con lo stesso capoverso si accendono insieme', J(X.vignetteInLettura(ag, fuori, cima, 1500)) === '[1,2]');
t('l\'ultima sopra la riga, non la prima', J(X.vignetteInLettura(ag, fuori, cima, 4999)) === '[5]');
t('esattamente sulla riga vale', J(X.vignetteInLettura(ag, fuori, cima, 5000)) === '[6]');
t('una vignetta «fuori» non si accende scorrendo', J(X.vignetteInLettura(ag, fuori, cima, 1e9)) === '[7]');
t('agganci in disordine: conta la posizione nel testo', J(X.vignetteInLettura([5, 2, 8], [], { 2: 100, 5: 300, 8: 900 }, 400)) === '[0]');
t('capoversi senza misura: ignorati', J(X.vignetteInLettura([0, 4], [], { 0: 0 }, 1e6)) === '[0]');
t('sui veri agganci: ogni capitolo ha almeno una vignetta che si accende in fondo', TUTTI.every(n => {
  const c = X.CAPITOLI[n], m = {}; c.agganci.forEach(a => { m[a] = a * 10; });
  return X.vignetteInLettura(c.agganci, c.fuori, m, 1e9).length >= 1;
}));

// --- collegamento diretto
t('#cap=12', J(X.leggiCollegamento('#cap=12', TUTTI)) === '{"cap":12,"scheda":""}');
t('#cap=12&leggi', J(X.leggiCollegamento('#cap=12&leggi', TUTTI)) === '{"cap":12,"scheda":"leggi"}');
t('senza cancelletto, maiuscole, romano', J(X.leggiCollegamento('CAP=xii&Gioca', TUTTI)) === '{"cap":12,"scheda":"gioca"}');
t('scheda=costruisci', J(X.leggiCollegamento('#cap=3&scheda=costruisci', TUTTI)) === '{"cap":3,"scheda":"costruisci"}');
t('scheda sconosciuta: ignorata', J(X.leggiCollegamento('#cap=3&balla', TUTTI)) === '{"cap":3,"scheda":""}');
t('capitolo inesistente o chiuso: null', X.leggiCollegamento('#cap=40', TUTTI) === null && X.leggiCollegamento('#cap=5', [1, 2]) === null);
t('niente capitolo: null', X.leggiCollegamento('#leggi', TUTTI) === null && X.leggiCollegamento('', TUTTI) === null && X.leggiCollegamento(null, TUTTI) === null);
t('spazzatura: null, mai un errore', X.leggiCollegamento('#cap=%E0%A4%A', TUTTI) === null && X.leggiCollegamento('#cap=12abc', TUTTI) === null);
t('le tre schede', J(X.SCHEDE_CAPITOLO) === '["leggi","gioca","costruisci"]');

// --- capitoli vicini
t('in mezzo', J(X.capitoliVicini(TUTTI, 12)) === '{"prima":11,"dopo":13}');
t('primo e ultimo', X.capitoliVicini(TUTTI, 1).prima === 0 && X.capitoliVicini(TUTTI, TUTTI[TUTTI.length - 1]).dopo === 0);
t('fra capitoli aperti a salti', J(X.capitoliVicini([1, 5, 9], 5)) === '{"prima":1,"dopo":9}');
t('capitolo non aperto: nessun vicino', J(X.capitoliVicini([1, 5], 3)) === '{"prima":0,"dopo":0}');

console.log(ko ? `prova-romanzo: ${ok} riuscite, ${ko} FALLITE` : `prova-romanzo: tutte le ${ok} prove riuscite`);
process.exit(ko ? 1 : 0);
