// PROMESSI SPOSI ESCAPE ROOM — prova di promessisposi.gs con il foglio finto: bozze, invio con controllo a monte,
// bacheca, moderazione con nota, revisione del capitolo, tetti di peso, chiave docente, badge di taratura (niente Casate, punti, classifica).
// Uso:  node strumenti/prova-apps-script.js
// Da rilanciare dopo ogni modifica a promessisposi.gs (e dopo node strumenti/sincronizza-script.js), prima di
// pubblicare la nuova versione.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { creaAmbiente } = require('./apps-script-finto.js');
const GS = path.join(__dirname, '..', 'promessisposi.gs');
let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };

// --- le regole del gioco, prese da index.html (con capitoli e repertorio veri): servono a costruire stanze e scie
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const taglia = nome => { const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/'); if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato'); return HTML.slice(a, b); };
const R = vm.runInContext(taglia('CONFIG') + taglia('CAPITOLI') + taglia('REPERTORIO') + taglia('REGOLE')
  + '\n({ codificaStanza, decodificaStanza, problemiStanza, codiceValido, aidDi, ALFABETO_CODICE, cyrb53 })', vm.createContext({}));
const codifica = o => R.codificaStanza(o), decodifica = s => R.decodificaStanza(s);
const codice = otto => otto + R.ALFABETO_CODICE[R.cyrb53(otto) % R.ALFABETO_CODICE.length];
const K1 = codice('RENZ2345'), K2 = codice('PQRS6789'), K3 = codice('AGNE2468');

// --- stanze di prova sul capitolo 8 (capoverso 1: 930 caratteri)
const clona = o => JSON.parse(JSON.stringify(o));
function stanzaValida() {
  const tipi = [{ t: 'c', v: '273' }, { t: 'p', v: 'Azzeccagarbugli' }, { t: 'o', v: ['Renzo', 'Lucia', 'Agnese'] }, { t: 'u', v: { x: 500, y: 500, r: 60 } },
    { t: 'k', v: 'pp1' }, { t: 'c', v: '41' }, { t: 'p', v: 'Perpetua' }, { t: 'o', v: ['uno', 'due', 'tre', 'quattro'] }, { t: 'k', v: 'a13' }];
  return { f: 1, cap: 8, rev: 1, tit: 'La notte degli imbrogli', cop: 's13', pro: 'pp1',
    mis: 'Renzo deve entrare in canonica e scoprire che cosa nasconde don Abbondio.', est: [1, 0, 300],
    r: tipi.map((s, n) => ({ i: [{ x: 100 + n, y: 200, t: 'una traccia' }, { x: 600, y: 700 - n, t: 'un\'altra traccia' }],
      c: 'Trova la via d\'uscita.', s, h: ['Guarda bene il disegno.', 'Rileggi il passo.'], p: null })) };
}
const mod = f => { const s = stanzaValida(); f(s); return s; };
const altraStanza = mod(s => { s.tit = 'Il matrimonio a sorpresa'; });
const con19indizi = () => mod(s => { s.r[0].i.push({ x: 1, y: 1, t: 'extra' }); });
const fedele = () => mod(s => { s.r.forEach((q, n) => { q.p = [1, n * 10, n * 10 + 200]; }); });
function stanzaDiPeso(n) {          // stanza la cui codifica supera di poco n caratteri
  const s = stanzaValida(); s.zavorra = '';
  while (codifica(s).length < n) s.zavorra += 'a';
  return s;
}
/* le risposte giuste del collaudo, nella forma che apre() vuole */
const risposta = s => s.t === 'o' ? s.v.map((x, i) => i).join('') : s.t === 'u' ? s.v.x + '.' + s.v.y : String(s.v);
const sciaDi = (stanza, sbagliataAl) => codifica(stanza.r.map((q, n) => n === sbagliataAl ? 'sbagliata' : risposta(q.s)));
const bozza = (codice, sid, v, stanza = stanzaValida(), extra = {}) =>
  ({ action: 'bozza', codice, sid, v, cap: stanza.cap, titolo: stanza.tit, nick: 'TassoTenace', casa: 'tasso', dati: codifica(stanza), ...extra });
function invia(codice, sid, v, opz = {}) {
  let stanza = opz.stanza || stanzaValida();
  if (opz.testo) stanza = mod(s => { s.r[2].c = opz.testo; });
  if (opz.tit) stanza = { ...stanza, tit: opz.tit };                 // il titolo vero è quello dentro la stanza
  return { action: 'invia', codice, sid, v, cap: stanza.cap, titolo: opz.titolo || stanza.tit, nick: opz.nick || 'TassoTenace', casa: 'tasso', diff: 'media',
           dati: codifica(stanza), scia: opz.scia || sciaDi(stanza, opz.sciaSbagliataAl), deb: '5' };
}
const CHIAVE = 'prova-chiave-lunga', RIGA_CHIAVE = "const CHIAVE_DOCENTE = 'cambiami';";
const CON_CHIAVE = [RIGA_CHIAVE, "const CHIAVE_DOCENTE = 'prova-chiave-lunga';"];
const g = creaAmbiente(GS, { sostituisci: [CON_CHIAVE] });
const TITOLO = 7, NICK = 5, AID = 4, STATO = 3, SALVATO = 13;
/* il docente modera la riga che ha letto: "salvato" (predefinito: quello attuale nel foglio) dice quale versione del contenuto */
const modera = (sid, v, stato, rivedere, nota, salvato) => ({ action: 'modera', chiave: CHIAVE, sid, v, stato, rivedere, nota,
  salvato: salvato === undefined ? rigaDi(sid + '~' + v)[SALVATO] : salvato });
const righe = () => (g.fogli.Stanze ? g.fogli.Stanze.righe.slice(1) : []);
const righeDi = chiave => righe().filter(r => r[0] === chiave).length;
const rigaDi = chiave => righe().find(r => r[0] === chiave) || [];
const mia = (amb, codice, sid) => amb.json({ action: 'autore', codice }).stanze.find(s => s.sid === sid) || {};

// --- base, protocollo
t('risposta di base', g.json({}).servizio === 'Promessi Sposi Escape Room' && g.json({}).ok === true && g.json({}).avvisi === false);
t('JSONP con callback valido', /^__pse1\(\{.*\}\);$/.test(g.chiama({ action: 'stanze', callback: '__pse1' }).testo));
t('callback pericoloso ignorato', g.chiama({ action: 'stanze', callback: 'alert(1)//' }).mime === 'application/json');
t('i codici di prova sono validi, AAAAAAAAA no', [K1, K2, K3, codice('TRXP2345'), codice('NUWV2345')].every(k => R.codiceValido(k) === k) && R.codiceValido('AAAAAAAAA') === null);
t('stessa firma dell\'autore nel gioco e nel server', g.interno.aidDi(K1) === R.aidDi(K1) && R.aidDi(K1).length > 3);

// --- bozze
let r = g.json(bozza(K1, 'Sabc12345', 1));
t('bozza salvata', r.ok === true && r.salvato > 0, r);
t('il foglio Stanze ha le 24 colonne nell\'ordine previsto, senza casa e crediti', g.fogli.Stanze.righe[0].join(',') === 'chiave,sid,v,stato,aid,nick,cap,titolo,diff,dati,scia,deb,creato,salvato,giocate,uscite,aiuti,f,g,d,riquadri,sblocchi,nota,rivedere');
t('colonne senza casa e crediti', !g.interno.INTESTAZIONI.includes('casa') && !g.interno.INTESTAZIONI.includes('crediti') && g.interno.INTESTAZIONI.length === g.interno.N_COL);
const riga0 = rigaDi('Sabc12345~1');
t('riga nuova: stato bozza, firma dal codice, contatori a zero', riga0[STATO] === 'bozza' && riga0[AID] === R.aidDi(K1) && riga0[20] === 'r' + new Array(54).fill(0).join('.') && riga0[21] === 's0.0.0.0.0' && riga0[23] === '000000000', riga0);
t('il parametro casa è ignorato', !riga0.includes('tasso') && riga0.length === 24);
t('bozza riscritta, nessuna riga doppia', g.json(bozza(K1, 'Sabc12345', 1, altraStanza)).ok && righeDi('Sabc12345~1') === 1);
t('richiesta senza base (pagina di una versione precedente): nessun controllo, vince l’ultimo', decodifica(g.json({ action: 'autore', codice: K1 }).stanze[0].dati).tit === altraStanza.tit);
t('bozza di un altro autore', g.json(bozza(K2, 'Sabc12345', 1)).errore === 'altro-autore');
t('un aid mandato dal dispositivo non conta', g.json(bozza(K2, 'Sabc12345', 1, undefined, { aid: R.aidDi(K1) })).errore === 'altro-autore' && rigaDi('Sabc12345~1')[AID] === R.aidDi(K1));
t('bozza con codice sbagliato', g.json(bozza('AAAAAAAAA', 'Sxyz12345', 1)).errore === 'codice');
t('bozza con identificativo storto', g.json(bozza(K1, 'Lxyz12345', 1)).ok === false && g.json(bozza(K1, 'Sxyz', 1)).ok === false && g.json(bozza(K1, 'Sxyz12345', 0)).ok === false);
t('bozza con dati non decifrabili', g.json({ ...bozza(K1, 'Sxyz12345', 1), dati: 'abc<script>' }).ok === false && g.json({ ...bozza(K1, 'Sxyz12345', 1), dati: 'AAAA' }).ok === false);
t('una bozza non va in coda né in bacheca', g.json({ action: 'stanze' }).stanze.length === 0 && g.json({ action: 'coda', chiave: CHIAVE }).stanze.length === 0);
t('il titolo della bozza viene dalla stanza, non dal parametro', g.json(bozza(K1, 'Sabc12345', 1, altraStanza, { titolo: 'www.sito.it/x' })).ok && rigaDi('Sabc12345~1')[TITOLO] === altraStanza.tit);
t('una bozza non si modera', g.json(modera('Sabc12345', 1, 'approvato')).ok === false && rigaDi('Sabc12345~1')[STATO] === 'bozza');

// --- invio con controllo a monte
const righePrima = righe().length;
r = g.json(invia(K1, 'Sabc12345', 1, { sciaSbagliataAl: 6 }));
t('invio con collaudo che non apre il riquadro 7', r.ok === false && r.errore === 'controllo' && r.motivo.includes('7'), r);
r = g.json(invia(K1, 'Sabc12345', 1, { stanza: con19indizi() }));
t('invio con 19 indizi', r.errore === 'controllo' && /indizi/.test(r.motivo), r);
t('collaudo illeggibile', /collaudo/.test(g.json(invia(K1, 'Sabc12345', 1, { scia: 'xyz' })).motivo) && /collaudo/.test(g.json(invia(K1, 'Sabc12345', 1, { scia: codifica(['273']) })).motivo));
t('collaudo troppo lungo', g.json(invia(K1, 'Sabc12345', 1, { scia: 'A'.repeat(1300) })).ok === false);
t('capitolo dichiarato diverso da quello della stanza', /capitolo/.test(g.json({ ...invia(K1, 'Sabc12345', 1), cap: 9 }).motivo));
t('difficoltà mancante', g.json({ ...invia(K1, 'Sabc12345', 1), diff: 'impossibile' }).ok === false);
t('un rifiuto non tocca la riga', righe().length === righePrima && rigaDi('Sabc12345~1')[STATO] === 'bozza');
r = g.json(invia(K1, 'Sabc12345', 1));
t('invio valido → attesa', r.ok === true && r.stato === 'attesa', r);
t('l\'invio segna l\'avviso per il docente', JSON.parse(g.props.avvisi || '[]').includes('Sabc12345~1'));
t('bozza su stanza in attesa', g.json(bozza(K1, 'Sabc12345', 1)).errore === 'in-attesa');
const datiInAttesa = rigaDi('Sabc12345~1')[9];
t('nuovo invio su stanza in attesa: rifiutato, il contenuto non cambia', g.json(invia(K1, 'Sabc12345', 1, { stanza: altraStanza })).errore === 'in-attesa' && rigaDi('Sabc12345~1')[9] === datiInAttesa);
t('invio di un altro autore', g.json(invia(K2, 'Sabc12345', 1)).errore === 'altro-autore');
t('nessuna stanza in bacheca prima dell’approvazione', g.json({ action: 'stanze' }).stanze.length === 0);
t('stanza in attesa non si scarica', g.json({ action: 'stanza', sid: 'Sabc12345', v: 1 }).ok === false);
let cd = g.json({ action: 'coda', chiave: CHIAVE });
t('coda: la stanza in attesa porta l\'esito del controllo rifatto', cd.ok && cd.controllo === true && cd.stanze.length === 1 && cd.stanze[0].verifica.ok === true && cd.stanze[0].verifica.indizi === 18 && cd.stanze[0].verifica.fedele === false, cd.stanze[0]);
t('coda senza chiave', g.json({ action: 'coda', chiave: 'sbagliata' }).ok === false);

// --- rimanda con nota
t('rimanda senza nota', g.json(modera('Sabc12345', 1, 'rivedere', '000010000', '')).ok === false);
t('rimanda senza riquadri segnati', g.json(modera('Sabc12345', 1, 'rivedere', '000000000', 'Il codice del 5 non torna col testo')).ok === false);
t('rimanda con nota troppo lunga', g.json(modera('Sabc12345', 1, 'rivedere', '000010000', 'x'.repeat(201))).ok === false);
const salvatoLetto = cd.stanze[0].salvato;
t('la coda porta il salvato della riga', salvatoLetto === rigaDi('Sabc12345~1')[SALVATO] && salvatoLetto > 0);
t('moderare senza dire quale versione si è letta', g.json(modera('Sabc12345', 1, 'approvato', undefined, undefined, '')).errore === 'cambiata');
t('stato inesistente', g.json(modera('Sabc12345', 1, 'bozza')).ok === false && g.json(modera('Sabc12345', 1, 'cancellato')).ok === false);
t('rimanda con nota', g.json(modera('Sabc12345', 1, 'rivedere', '000010000', 'Il codice del 5 non torna col testo')).ok);
let au = mia(g, K1, 'Sabc12345');
t('l’autore legge la nota', g.json({ action: 'autore', codice: K1 }).stanze[0].nota.startsWith('Il codice'));
t('...con i riquadri da rivedere e lo stato', au.rivedere === '000010000' && au.stato === 'rivedere' && au.superata === false, au);
t('una stanza rimandata non si approva così com\'è', g.json(modera('Sabc12345', 1, 'approvato')).errore === 'stato' && rigaDi('Sabc12345~1')[STATO] === 'rivedere');
t('dopo il rimando la bozza si può salvare', g.json(bozza(K1, 'Sabc12345', 1)).ok);
t('...e torna bozza, con nota e riquadri ancora leggibili', (q => q.stato === 'bozza' && q.nota.startsWith('Il codice') && q.rivedere === '000010000')(mia(g, K1, 'Sabc12345')));
t('una bozza rimandata non si approva', g.json(modera('Sabc12345', 1, 'approvato')).errore === 'bozza');
t('rinvio dopo il rimando → attesa', g.json(invia(K1, 'Sabc12345', 1)).stato === 'attesa');
t('approvare da una coda letta prima del rinvio: «cambiata»', g.json(modera('Sabc12345', 1, 'approvato', undefined, undefined, salvatoLetto)).errore === 'cambiata' && rigaDi('Sabc12345~1')[STATO] === 'attesa');
t('...e anche rimandare', g.json(modera('Sabc12345', 1, 'rivedere', '100000000', 'Nota su una versione vecchia', salvatoLetto)).errore === 'cambiata');
t('approvazione', g.json(modera('Sabc12345', 1, 'approvato')).ok);
t('approvata: nota e riquadri da rivedere azzerati', mia(g, K1, 'Sabc12345').nota === '' && mia(g, K1, 'Sabc12345').rivedere === '000000000');
t('bozza su stanza approvata', g.json(bozza(K1, 'Sabc12345', 1)).errore === 'approvata');
t('nuovo invio su stanza approvata', g.json(invia(K1, 'Sabc12345', 1)).errore === 'approvata');

// --- bacheca
const s0 = g.json({ action: 'stanze' }).stanze[0] || {};
t('in bacheca senza dati', (s => s.sid === 'Sabc12345' && !('dati' in s))(g.json({ action: 'stanze' }).stanze[0]));
t('scheda in bacheca: copertina, protagonista, missione, dati di gioco', s0.cop === 's13' && s0.pro === 'pp1' && s0.mis.startsWith('Renzo deve') && s0.cap === 8 && s0.v === 1 && s0.fedele === false
  && s0.nick === 'TassoTenace' && !('casa' in s0) && s0.tarata === false && s0.diff === 'media' && s0.giocate === 0 && s0.uscite === 0 && s0.aiuti === 0 && s0.creato > 0 && !('scia' in s0) && !('aid' in s0), s0);
t('stanza intera', decodifica(g.json({ action: 'stanza', sid: 'Sabc12345', v: 1 }).dati).r.length === 9);
t('stanza inesistente', g.json({ action: 'stanza', sid: 'Snone12345', v: 1 }).ok === false && g.json({ action: 'stanza', sid: 'x', v: 1 }).ok === false);
t('una stanza fedele al testo lo dice in bacheca', g.json(invia(K2, 'Sfed12345', 1, { stanza: fedele() })).stato === 'attesa' && g.json(modera('Sfed12345', 1, 'approvato')).ok
  && g.json({ action: 'stanze' }).stanze.find(s => s.sid === 'Sfed12345').fedele === true);
t('nascondere toglie dalla bacheca', g.json(modera('Sfed12345', 1, 'nascosto')).ok && !g.json({ action: 'stanze' }).stanze.some(s => s.sid === 'Sfed12345'));
t('una stanza nascosta non si rinvia né si riscrive', g.json(invia(K2, 'Sfed12345', 1, { stanza: fedele() })).errore === 'nascosta' && g.json(bozza(K2, 'Sfed12345', 1)).errore === 'nascosta' && rigaDi('Sfed12345~1')[STATO] === 'nascosto');
t('una stanza nascosta non si approva direttamente', g.json(modera('Sfed12345', 1, 'approvato')).errore === 'stato');
g.props.avvisi = '[]'; g.json(invia(K2, 'Sfed12345', 1, { stanza: fedele() }));
t('...né genera un nuovo avviso', g.props.avvisi === '[]');
t('versione 2 approvata: in bacheca solo la più recente', g.json(invia(K1, 'Sabc12345', 2, { stanza: altraStanza })).stato === 'attesa' && g.json(modera('Sabc12345', 2, 'approvato')).ok
  && (q => q.length === 1 && q[0].v === 2)(g.json({ action: 'stanze' }).stanze.filter(s => s.sid === 'Sabc12345')));
g.json(modera('Sabc12345', 2, 'nascosto'));
t('...e nascosta la 2 torna la 1', g.json({ action: 'stanze' }).stanze.find(s => s.sid === 'Sabc12345').v === 1);
// versioni: una alla volta, e la nuova solo dopo che la precedente è in bacheca
t('versione che salta un numero', g.json(bozza(K1, 'Sabc12345', 5)).errore === 'versione');
t('versione nuova dopo una nascosta: accettata (la nascosta non è un vicolo cieco)', g.json(bozza(K2, 'Sfed12345', 2)).ok === true && g.json(invia(K2, 'Sfed12345', 2, { stanza: fedele() })).stato === 'attesa');
t('versione 3 con la 2 in attesa', g.json(bozza(K2, 'Sfed12345', 3)).errore === 'versione' && g.json(invia(K2, 'Sfed12345', 3)).errore === 'versione');
t('versione 2 senza la 1', g.json(bozza(K2, 'Snuo12345', 2)).errore === 'versione');

// --- testo maldestro o malevolo
t('invio con titolo-formula e nickname con tag', g.json(invia(K3, 'Sdef12345', 1, { tit: '=HYPERLINK("x")', nick: '<img>Nick_ok' })).ok);
t('formula neutralizzata', !/^[=+\-@]/.test(rigaDi('Sdef12345~1')[TITOLO]));
t('tag tolti dal nickname', !/[<>]/.test(rigaDi('Sdef12345~1')[NICK]));
t('invio con nickname «Mario Rossi»', g.json(invia(K3, 'Sghi12345', 1, { nick: 'Mario Rossi' })).ok);
t('nickname con spazio ridotto', rigaDi('Sghi12345~1')[NICK] === 'MarioRossi');
t('nickname troppo corto', g.json(invia(K3, 'Sjkl12345', 1, { nick: 'a b' })).ok === false && g.json(invia(K3, 'Sjkl12345', 1, { tit: '==' })).ok === false);
t('versione 2 con la 1 ancora in attesa', g.json(invia(K3, 'Sghi12345', 2)).errore === 'versione');
r = g.json(invia(K3, 'Stit12345', 1, { tit: 'www.sito.it/x' }));
t('titolo con link rifiutato', r.errore === 'controllo' && /indirizz/.test(r.motivo), r);
t('titolo con caratteri di controllo rifiutato', /invisibili/.test(g.json(invia(K3, 'Stit12345', 1, { tit: 'Ti\u0001tolo\u0007' })).motivo || ''));
t('un titolo-link nel parametro non arriva nel foglio', g.json(invia(K3, 'Stit12345', 1, { titolo: 'www.sito.it/x' })).ok && rigaDi('Stit12345~1')[TITOLO] === stanzaValida().tit);
t('caratteri di controllo tolti dal nickname', g.json(invia(K3, 'Sctl12345', 1, { nick: 'Ma\u0001rio\u007F_1' })).ok && rigaDi('Sctl12345~1')[NICK] === 'Mario_1');
t('...e dalla nota del docente', g.json(modera('Sctl12345', 1, 'rivedere', '010000000', 'Ri\u0007leggi\u0000 il riquadro 2')).ok && rigaDi('Sctl12345~1')[22] === 'Rileggi il riquadro 2');
t('link rifiutato', /indirizz/.test(g.json(invia(K3, 'Slnk12345', 1, { testo: 'www.sito.it' })).motivo));
t('nessuna cella comincia con =', righe().every(q => q.every(x => !(typeof x === 'string' && /^[=+\-@]/.test(x)))));

// --- tetti di peso: si rifiuta PRIMA di decifrare
t('richiesta oltre il tetto', g.json(bozza(K1, 'Sbig12345', 1, stanzaDiPeso(9001))).errore === 'pesante');
t('...anche all\'invio', g.json(invia(K1, 'Sbig12345', 1, { stanza: stanzaDiPeso(9001) })).errore === 'pesante');
const quasi = stanzaDiPeso(8900);
t('stanza di 8.900 caratteri: la bozza passa', g.json(bozza(K1, 'Sbig12345', 1, quasi)).ok === true);
t('richiesta intera oltre 10.500 caratteri: rifiutata', g.json(bozza(K1, 'Sbig12345', 1, quasi, { riempi: 'x'.repeat(1700) })).errore === 'pesante');
t('nessuna riga per le richieste troppo pesanti', righeDi('Sbig12345~1') === 1);

// --- tetto di righe per autore
const K4 = codice('TRXP2345');
for (let k = 0; k < 12; k++) g.json(bozza(K4, 'Strop' + String(k).padStart(4, '0'), 1));
t('dodici righe per autore', g.json({ action: 'autore', codice: K4 }).stanze.length === 12);
t('la tredicesima no', g.json(bozza(K4, 'Strop9999', 1)).errore === 'troppe' && g.json(invia(K4, 'Strop9998', 1)).errore === 'troppe');
t('...ma le sue righe si riscrivono', g.json(bozza(K4, 'Strop0003', 1, altraStanza)).ok === true);

// --- autore
t('autore: codice non valido', g.json({ action: 'autore', codice: 'AAAAAAAAA' }).errore === 'codice');
t('autore: un codice mai usato non vede nulla', g.json({ action: 'autore', codice: codice('NUWV2345') }).stanze.length === 0);
au = g.json({ action: 'autore', codice: K1 }).stanze;
t('autore: righe complete', au.length === 3 && au.every(q => typeof q.dati === 'string' && 'scia' in q && 'nota' in q && 'rivedere' in q && 'tarata' in q && !('casa' in q) && !('crediti' in q) && 'riquadri' in q) && au.every(q => q.aid === undefined || q.aid === R.aidDi(K1)), au.map(q => q.sid + '~' + q.v));
t('il codice non è scritto nel foglio', !JSON.stringify(g.fogli.Stanze.righe).includes(K1));

// --- revisione del capitolo superata: si rilancia lo script con CAPITOLI[8].rev = 2, sullo stesso foglio
const g2 = creaAmbiente(GS, { sostituisci: [CON_CHIAVE, ['\n  8: { rev: 1,', '\n  8: { rev: 2,']], fogli: g.fogli, props: g.props });
t('la revisione è cambiata davvero nello script rilanciato', g2.json({ action: 'stanze' }).ok === true && /revisione/.test(g2.interno.controlla(codifica(stanzaValida()), sciaDi(stanzaValida()), 8).motivo || ''));
t('stanza vecchia fuori dalla bacheca', g2.json({ action: 'stanze' }).stanze.length === 0);
t('...e non si scarica', g2.json({ action: 'stanza', sid: 'Sabc12345', v: 1 }).ok === false);
t('l’autore la vede superata', g2.json({ action: 'autore', codice: K1 }).stanze[0].superata === true);
t('approvare una stanza superata (in attesa)', g2.json(modera('Sdef12345', 1, 'approvato')).errore === 'controllo' && rigaDi('Sdef12345~1')[STATO] === 'attesa');
t('...una già approvata non si «riapprova»', g2.json(modera('Sabc12345', 1, 'approvato')).errore === 'stato');
t('coda: le stanze in attesa superate risultano non valide', g2.json({ action: 'coda', chiave: CHIAVE }).stanze.filter(q => q.stato === 'attesa').every(q => q.verifica && q.verifica.ok === false));

// --- regole allineate
t('blocco REGOLE allineato', require('./sincronizza-script.js').allineato());
const gs = fs.readFileSync(GS, 'utf8');
t('nella copia del server i capitoli hanno solo rev e capoversi, il repertorio tipo (e nome dei soli personaggi)', !/didascalie|agganci|img:|ruolo:/.test(gs.slice(gs.indexOf('/*REGOLE-COPIA-INIZIO'), gs.indexOf('/*REGOLE-INIZIO'))));
t('le regole del server danno gli stessi problemi di quelle del gioco', [stanzaValida(), con19indizi(), mod(s => { s.r[2].c = 'www.sito.it'; }), mod(s => { s.pro = 's13'; }), stanzaDiPeso(9001)]
  .every(s => JSON.stringify(g.interno.problemiStanza(clona(s))) === JSON.stringify(R.problemiStanza(clona(s)))));
t('la chiave docente nel file è il segnaposto', gs.includes(RIGA_CHIAVE));

// --- azioni tolte con le Casate: un'azione sconosciuta dà la risposta di base
t('azioni tolte', ['presente', 'punti', 'classifica', 'azzera', 'ritira'].every(a => g.json({ action: a }).servizio === 'Promessi Sposi Escape Room'));
t('il foglio Partite non esiste più', !g.fogli.Partite);

// --- chiave docente: segnaposto, lunghezza minima, blocco dei tentativi, sblocco (ereditate)
const seg = creaAmbiente(GS);
t('con la chiave di esempio l\'area docente resta chiusa', seg.json({ action: 'coda', chiave: 'cambiami' }).errore === 'chiave-debole' && seg.json({ action: 'modera', chiave: 'cambiami', sid: 'Sabc12345', v: 1, stato: 'approvato' }).errore === 'chiave-debole');
t('...ma il gioco funziona lo stesso', seg.json({ action: 'stanze' }).ok === true && seg.json(bozza(K1, 'Sabc12345', 1)).ok === true);
const corta = creaAmbiente(GS, { sostituisci: [[RIGA_CHIAVE, "const CHIAVE_DOCENTE = 'undicicarat';"]] });
t('chiave più corta del minimo: area chiusa', corta.json({ action: 'coda', chiave: 'undicicarat' }).errore === 'chiave-debole');
const b = creaAmbiente(GS, { sostituisci: [CON_CHIAVE] });
for (let k = 1; k <= 9; k++) r = b.json({ action: 'coda', chiave: 'tentativo' + k });
t('nona chiave sbagliata: ne resta una', r.errore === 'chiave' && r.rimasti === 1, r);
t('la chiave giusta entra e azzera il conto', b.json({ action: 'coda', chiave: CHIAVE }).ok === true && JSON.parse(b.props.tentativi).n === 0);
t('le chiavi sbagliate di oggi arrivano al docente', b.json({ action: 'coda', chiave: CHIAVE }).sbagliati === 9);
for (let k = 1; k <= 10; k++) r = b.json({ action: 'modera', chiave: 'x' + k, sid: 'Sabc12345', v: 1, stato: 'approvato' });
t('decima sbagliata: blocco', r.errore === 'bloccato' && r.attesa > 0 && r.attesa <= 600, r);
t('durante il blocco non passa nemmeno la chiave giusta', b.json({ action: 'coda', chiave: CHIAVE }).errore === 'bloccato');
t('durante il blocco il gioco continua', b.json({ action: 'stanze' }).ok === true);
b.sblocca();
t('sblocco dal Foglio', b.json({ action: 'coda', chiave: CHIAVE }).ok === true);
for (let k = 1; k <= 10; k++) b.json({ action: 'coda', chiave: 'y' + k });
const tt = JSON.parse(b.props.tentativi); tt.da -= 11 * 60000; b.props.tentativi = JSON.stringify(tt);
t('il blocco scade da solo dopo la finestra', b.json({ action: 'coda', chiave: CHIAVE }).ok === true);
t('maiuscole diverse o uno spazio in più: chiave sbagliata', b.json({ action: 'coda', chiave: 'Prova-chiave-lunga' }).ok === false && b.json({ action: 'coda', chiave: CHIAVE + ' ' }).ok === false);

t('...il nome c’è per i personaggi e non per i luoghi', g.interno.nomeCarta('pp1') === 'Renzo Tramaglino' && g.interno.nomeCarta('a13') === '' && g.interno.nomeCarta('xx') === '');

// --- dati di gioco: pixel GET che aggiornano solo stanze approvate sulla revisione attuale
const gp = creaAmbiente(GS, { sostituisci: [CON_CHIAVE] });
const GIOCATE = 14, USCITE = 15, AIUTI = 16, VG = 18, RIQ = 20, SBL = 21, DIFFC = 8;
const rigaP = ch => gp.fogli.Stanze.righe.slice(1).find(x => x[0] === ch) || [];
function approvaP(sid, v, K, stanza) {
  gp.json(invia(K, sid, v, { stanza: stanza || stanzaValida() }));
  return gp.json({ action: 'modera', chiave: CHIAVE, sid, v, stato: 'approvato', salvato: rigaP(sid + '~' + v)[SALVATO] }).ok;
}
approvaP('Sgio12345', 1, K1);
gp.json(invia(K2, 'Satt12345', 1));
const SID = 'Sgio12345', riga = () => rigaP(SID + '~1');
const riquadri = () => { const n = riga()[RIQ].slice(1).split('.').map(Number); return Array.from({ length: 9 }, (_, k) => n.slice(k * 6, k * 6 + 6)); };
const sblocchi = () => riga()[SBL].slice(1).split('.').map(Number);
const px = o => gp.json({ ...o, sid: o.sid || SID, v: o.v || 1 });
t('entra conta la giocata', (px({ action: 'entra' }), riga()[GIOCATE] === 1));
t('passo sul riquadro 3', (px({ action: 'passo', r: 2, e: 2, s: 1, l: 0 }), riquadri()[2].join() === '1,2,1,0,0,0'));
t('abbandono: entra senza uscita non tocca gli aiuti', riga()[USCITE] === 0 && riga()[AIUTI] === 0);
t('uscita', (px({ action: 'uscita', s: 3, l: 1 }), riga()[USCITE] === 1 && riga()[AIUTI] === 4));
t('valori assurdi tagliati', (px({ action: 'passo', r: 9, e: 999 }), px({ action: 'passo', r: 8, e: 999, s: -5, l: 'abc' }), riquadri().length === 9 && riquadri()[8][1] === 50 && riquadri()[8][2] === 0 && riquadri()[8][3] === 0));
t('...riquadro fuori da 0-8 ignorato, uscita con valori enormi tagliata', (px({ action: 'uscita', s: 9999, l: 9999 }), riga()[AIUTI] === 104 && riga()[USCITE] === 2 && riquadri().reduce((a, q) => a + q[0], 0) === 2));
t('voto completo', (px({ action: 'voto', voto: 'g', m: 4, q: 6, k: 2 }), riga()[VG] === 1 && riquadri()[4][4] === 1 && riquadri()[6][5] === 1 && sblocchi()[1] === 1));
t('voto: m, q e k fuori misura non toccano nulla', (px({ action: 'voto', voto: 'f', m: 9, q: -1, k: 6 }), riga()[17] === 1 && riquadri().reduce((a, q) => a + q[4] + q[5], 0) === 2 && sblocchi().reduce((a, x) => a + x, 0) === 1));
t('voto di un tipo inesistente ignorato', (px({ action: 'voto', voto: 'x', m: 0, q: 0, k: 1 }), riga()[17] === 1 && riga()[VG] === 1 && riga()[19] === 0 && riquadri()[0][4] === 0));
t('dati su stanza non approvata ignorati', (px({ action: 'entra', sid: 'Satt12345' }), rigaP('Satt12345~1')[GIOCATE] === 0));
t('...e su stanze o versioni inesistenti', px({ action: 'entra', sid: 'Snone12345' }).ok === false && px({ action: 'entra', v: 7 }).ok === false && riga()[GIOCATE] === 1);
t('parametri in più non scrivono altrove', (px({ action: 'entra', giocate: 999, stato: 'nascosto', aid: 'x', nick: 'Altro' }), riga()[GIOCATE] === 2 && riga()[STATO] === 'approvato' && riga()[NICK] === 'TassoTenace' && riga()[AID] === R.aidDi(K1)));
t('mai un errore al client, nemmeno con parametri assurdi', ['entra', 'passo', 'uscita', 'voto'].every(a => { const o = gp.json({ action: a, sid: '<x>', v: 'zz', r: {}, e: '1e999', s: NaN, voto: 'g' }); return typeof o.ok === 'boolean' && !o.errore; }));
t('i dati di gioco si vedono in bacheca', (q => q.giocate === 2 && q.uscite === 2 && q.aiuti === 104)(gp.json({ action: 'stanze' }).stanze.find(s => s.sid === SID)));
const gv = creaAmbiente(GS, { sostituisci: [CON_CHIAVE, ['\n  8: { rev: 1,', '\n  8: { rev: 2,']], fogli: gp.fogli, props: gp.props });
t('revisione del capitolo superata: i dati non si contano', (gv.json({ action: 'entra', sid: SID, v: 1 }), riga()[GIOCATE] === 2));
// --- taratura riuscita: il badge «tarata» viene dai dati della riga (previsioneCentrata, la regola del gioco)
const portaA = d => { const q = riga(); q[GIOCATE] = d.giocate; q[USCITE] = d.uscite; q[AIUTI] = d.aiuti; q[DIFFC] = d.diff; delete gp.cache.stanze; };
const stanzaPortataA = d => (portaA(d), gp.json({ action: 'stanze' }).stanze.find(s => s.sid === SID));
t('tarata in bacheca', stanzaPortataA({ giocate: 8, uscite: 6, aiuti: 30, diff: 'media' }).tarata === true);
t('non tarata: difficoltà dichiarata sbagliata', stanzaPortataA({ giocate: 8, uscite: 6, aiuti: 30, diff: 'facile' }).tarata === false);
t('non tarata: poche uscite', stanzaPortataA({ giocate: 8, uscite: 4, aiuti: 20, diff: 'media' }).tarata === false);
t('tarata anche per l\'autore', (portaA({ giocate: 8, uscite: 6, aiuti: 30, diff: 'media' }), gp.json({ action: 'autore', codice: K1 }).stanze.find(s => s.sid === SID && s.v === 1).tarata === true));
t('la versione 2 appena approvata non è tarata', approvaP(SID, 2, K1, altraStanza) && gp.json({ action: 'autore', codice: K1 }).stanze.find(s => s.v === 2).tarata === false);

// --- avvisi via mail al docente, a ogni consegna
const mp = () => creaAmbiente(GS, { sostituisci: [CON_CHIAVE] });
const gm = mp();
const consegna = (amb, sid, K, nick) => amb.json(invia(K, sid, 1, { nick }));
consegna(gm, 'Smai00001', K1, 'RenzoFan'); consegna(gm, 'Smai00002', K2, 'LuciaFan'); consegna(gm, 'Smai00003', K3, 'AgneseFan');
const esitoGiro = gm.avvisi.controlla();
t('una mail raggruppata per giro', /mail spedita/.test(esitoGiro) && gm.posta.length === 1 && /3 stanze/.test(gm.posta[0].subject), gm.posta.map(m => m.subject));
const mail0 = gm.posta[0] || { body: '', htmlBody: '' };
t('la mail porta protagonista, missione e link all’area docente', mail0.body.includes('Renzo Tramaglino') && mail0.body.includes('Renzo deve entrare in canonica') && mail0.body.includes('/?docente=1') && !mail0.body.includes(CHIAVE) && !mail0.body.includes(K1));
t('...titolo, capitolo in numeri romani, nickname, difficoltà, versione', ['La notte degli imbrogli', 'VIII', 'RenzoFan', 'media', 'versione 1'].every(x => mail0.body.includes(x)), mail0.body);
t('...e la versione HTML dice le stesse cose, senza la chiave', ['Renzo Tramaglino', '/?docente=1', 'La notte degli imbrogli'].every(x => mail0.htmlBody.includes(x)) && !mail0.htmlBody.includes(CHIAVE));
t('nessun codice personale né firma nella mail', ![K1, K2, K3, R.aidDi(K1), R.aidDi(K2), R.aidDi(K3)].some(x => mail0.body.includes(x) || mail0.htmlBody.includes(x)));
const mailDopoTreInvii = () => gm.posta;
t('mail senza Casata', !/casat/i.test(mailDopoTreInvii()[0].body) && !/casat/i.test(mailDopoTreInvii()[0].htmlBody));
t('un secondo giro senza novità non spedisce', gm.avvisi.controlla() === 'niente di nuovo' && gm.posta.length === 1);
function avvisoDopoRimandoERinvio() {
  const a = mp(); a.json(invia(K1, 'Sriv00001', 1)); a.avvisi.controlla();
  const q = a.fogli.Stanze.righe[1];
  a.json({ action: 'modera', chiave: CHIAVE, sid: 'Sriv00001', v: 1, stato: 'rivedere', rivedere: '100000000', nota: 'Rivedi il riquadro 1', salvato: q[SALVATO] });
  a.json(bozza(K1, 'Sriv00001', 1)); a.json(invia(K1, 'Sriv00001', 1));
  a.avvisi.controlla();
  return a.posta.length === 2 && a.posta[1].body.includes('La notte degli imbrogli');
}
t('rinvio dopo un rimando: nuovo avviso', avvisoDopoRimandoERinvio() === true);
t('il link usa INDIRIZZO_GIOCO (segnaposto provvisorio ben formato)', /^https:\/\/[a-z0-9.-]+$/.test(g.interno.indirizzoGioco));
t('approvata: subito in bacheca', (gm.json({ action: 'stanze' }), gm.json({ action: 'modera', chiave: CHIAVE, sid: 'Smai00001', v: 1, stato: 'approvato', salvato: gm.fogli.Stanze.righe[1][SALVATO] }).ok && gm.json({ action: 'stanze' }).stanze.some(x => x.sid === 'Smai00001')));

// --- menu del Foglio e avvisi
g.apriFoglio();
t('menu «Promessi Sposi Escape Room», ogni voce chiama una funzione che esiste', g.menu.length === 1 && g.menu[0].nome === 'Promessi Sposi Escape Room' && g.menu[0].voci.length === 3 && g.menu[0].voci.every(v => g.haFunzione(v[1])), g.menu[0]);
t('il giro degli avvisi spedisce una mail per le stanze in attesa', /mail spedita/.test(g.avvisi.controlla()) && g.posta.length === 1 && !g.posta[0].body.includes(K1) && !g.posta[0].body.includes(CHIAVE), g.posta[0] && g.posta[0].body);

// --- concorrenza ottimista: base = il salvato che la pagina conosce della riga
{
  const gc = creaAmbiente(GS, { sostituisci: [CON_CHIAVE] });
  const riga = ch => gc.fogli.Stanze.righe.slice(1).find(x => x[0] === ch) || [];
  let a = gc.json(bozza(K1, 'Scon12345', 1, stanzaValida(), { base: '' }));
  t('concorrenza: riga nuova con base vuota → salvata', a.ok === true && a.salvato > 0, a);
  const b = gc.json(bozza(K1, 'Scon12345', 1, altraStanza, { base: a.salvato }));
  t('concorrenza: base giusta → salvata, con un salvato nuovo', b.ok === true && b.salvato > a.salvato, b);
  const datiOra = riga('Scon12345~1')[9];
  const c = gc.json(bozza(K1, 'Scon12345', 1, stanzaValida(), { base: a.salvato }));
  t('concorrenza: base vecchia → «cambiata» con il salvato attuale, la riga non cambia', c.ok === false && c.errore === 'cambiata' && c.salvato === b.salvato && riga('Scon12345~1')[9] === datiOra && riga('Scon12345~1')[SALVATO] === b.salvato, c);
  t('concorrenza: «cambiata» porta la firma dei dati attuali', c.firma === String(R.cyrb53(datiOra)) && c.firma !== String(R.cyrb53(codifica(stanzaValida()))), c);
  t('concorrenza: base vuota su una riga che esiste già (un altro dispositivo l\'ha creata) → «cambiata»', gc.json(bozza(K1, 'Scon12345', 1, stanzaValida(), { base: '' })).errore === 'cambiata' && riga('Scon12345~1')[9] === datiOra);
  t('concorrenza: base non numerica → «cambiata»', gc.json(bozza(K1, 'Scon12345', 1, stanzaValida(), { base: 'x' })).errore === 'cambiata');
  t('concorrenza: invio con base vecchia → «cambiata», niente in coda', gc.json({ ...invia(K1, 'Scon12345', 1), base: a.salvato }).errore === 'cambiata' && riga('Scon12345~1')[STATO] === 'bozza' && !JSON.parse(gc.props.avvisi || '[]').includes('Scon12345~1'));
  t('concorrenza: invio con base giusta → attesa', gc.json({ ...invia(K1, 'Scon12345', 1), base: b.salvato }).stato === 'attesa');
  t('concorrenza: invio di una riga nuova con base vuota → attesa', gc.json({ ...invia(K2, 'Scon67890', 1), base: '' }).stato === 'attesa');
  t('concorrenza: gli errori di stato vengono prima di «cambiata»', gc.json(bozza(K1, 'Scon12345', 1, stanzaValida(), { base: 'x' })).errore === 'in-attesa');
}

// --- classe intera: per trovare la riga si leggono solo le colonne che la identificano, dentro il blocco il minimo
{
  const gl = creaAmbiente(GS, { sostituisci: [CON_CHIAVE] });
  const rigaL = ch => gl.fogli.Stanze.righe.slice(1).find(x => x[0] === ch) || [];
  const KS = [K1, K2, K3, codice('TRXP2345'), codice('NUWV2345')];
  for (let k = 0; k < 40; k++) gl.json(bozza(KS[k % 5], 'Scla' + String(k).padStart(5, '0'), 1, stanzaDiPeso(8000)));
  gl.json(invia(K1, 'Sgra12345', 1));
  gl.json({ action: 'modera', chiave: CHIAVE, sid: 'Sgra12345', v: 1, stato: 'approvato', salvato: rigaL('Sgra12345~1')[SALVATO] });
  const DATI = 10, SCIA = 11;      // colonne del foglio (da 1)
  const copre = (l, col) => l.c <= col && col <= l.c + l.nc - 1;
  const misura = f => { gl.letture.length = 0; const x = f(); return { x, l: gl.letture.slice() }; };
  const strette = l => l.filter(x => x.nr > 1).every(x => x.nc <= 5);              // di molte righe solo le colonne che identificano
  const leggera = l => l.filter(x => x.blocco).every(x => !copre(x, DATI) && !copre(x, SCIA) && x.nr === 1);
  let m = misura(() => gl.json({ action: 'passo', sid: 'Sgra12345', v: 1, r: 0, e: 1 }));
  t('pixel: conta davvero', m.x.ok === true && rigaL('Sgra12345~1')[20].startsWith('r1.1.'), m.x);
  t('pixel: delle 42 righe legge al più chiave … stato', strette(m.l) && m.l.some(x => x.nr > 40), m.l);
  t('pixel: nel blocco né dati né scia, al più 2 letture di una riga', leggera(m.l) && m.l.filter(x => x.blocco).length <= 2, m.l);
  m = misura(() => gl.json({ action: 'entra', sid: 'Sgra12345', v: 1 }));
  t('pixel successivo: la riga è in cache, nessuna lettura di altre righe', m.x.ok === true && m.l.every(x => x.nr === 1) && rigaL('Sgra12345~1')[14] === 1, m.l);
  m = misura(() => gl.json(bozza(K1, 'Scla00000', 1, stanzaValida())));
  t('bozza su una riga esistente: colonne strette, nel blocco niente dati né scia', m.x.ok === true && strette(m.l) && m.l.filter(x => x.blocco && x.nr > 1).every(x => x.nc <= 5) && m.l.filter(x => x.blocco && x.nr === 1).every(x => !copre(x, DATI) && !copre(x, SCIA)), m.l);
  m = misura(() => gl.json(invia(K1, 'Scla00000', 1)));
  t('invio: colonne strette, nel blocco niente dati né scia', m.x.stato === 'attesa' && strette(m.l) && m.l.filter(x => x.blocco && x.nr === 1).every(x => !copre(x, DATI) && !copre(x, SCIA)), m.l);
  m = misura(() => gl.json({ action: 'modera', chiave: CHIAVE, sid: 'Scla00000', v: 1, stato: 'approvato', salvato: rigaL('Scla00000~1')[SALVATO] }));
  t('modera: approva leggendo fuori dal blocco una riga sola; nel blocco niente dati', m.x.ok === true && strette(m.l) && leggera(m.l), m.l);
  t('modera toglie la riga giocabile dalla cache: una stanza nascosta smette subito di contare', (gl.json({ action: 'modera', chiave: CHIAVE, sid: 'Sgra12345', v: 1, stato: 'nascosto' }), gl.json({ action: 'entra', sid: 'Sgra12345', v: 1 }).ok === false && rigaL('Sgra12345~1')[14] === 1));
  m = misura(() => gl.json({ action: 'stanza', sid: 'Scla00000', v: 1 }));
  t('stanza intera: colonne strette per cercarla', m.x.ok === true && strette(m.l), m.l);
}

console.log(`Apps Script: ${ok} controlli superati, ${ko} falliti`);
process.exit(ko ? 1 : 0);
