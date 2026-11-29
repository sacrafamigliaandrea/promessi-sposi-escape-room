// PROMESSI SPOSI ESCAPE ROOM — prova del blocco DOCENTE di index.html (puro, senza DOM): righe della coda ripulite,
// gruppi e filtro per capitolo, soluzione detta al docente, riquadri da rivedere (9 caratteri 0/1), nota, parametri di
// modera (con il salvato della riga letta), errori dell'accesso e della moderazione tradotti, passo del romanzo,
// esito del controllo del server, rubrica e liste di controllo (sezione 13 del design).
// Uso:  node strumenti/prova-docente.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const SRC = ['CONFIG', 'CAPITOLI', 'REPERTORIO', 'REGOLE', 'GIOCO', 'BACHECA', 'STANZA-ESEMPIO', 'OFFICINA', 'AUTORE', 'DOCENTE'].map(taglia).join('\n');
const NOMI = ['soluzioneDocente', 'rigaCoda', 'gruppiCoda', 'stringaRivedere', 'notaPulita', 'problemaRimando', 'paramModera', 'erroreAccesso',
  'erroreModera', 'attesaLeggibile', 'branoDa', 'fuoriCapitolo', 'verificaLeggibile', 'AVVISO_CAMBIATA', 'LISTA_DOCENTE', 'RUBRICA',
  'LIVELLI_RUBRICA', 'DOMANDE_DISCUSSIONE', 'richiestaCoda', 'LISTA_AUTORE', 'STANZA_ESEMPIO', 'codificaStanza', 'CAPITOLI', 'REPERTORIO'];
const X = vm.runInContext(SRC + '\n({' + NOMI.join(',') + '})', vm.createContext({}));

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };
const J = x => JSON.stringify(x);
const ES = X.STANZA_ESEMPIO;

// --- soluzione detta al docente, per tipo di serratura
{
  const c = X.soluzioneDocente({ t: 'c', v: '1628' });
  t('codice: tipo e cifre', c.tipo === 'Codice' && c.testo === '1628', c);
  t('parola', (s => s.tipo === 'Parola' && s.testo === 'ciottoli')(X.soluzioneDocente({ t: 'p', v: 'ciottoli' })));
  const o = X.soluzioneDocente({ t: 'o', v: ['Prima', 'Seconda', 'Terza'] });
  t('ordine: i cartellini nell\'ordine giusto, numerati', o.tipo === 'Ordine' && J(o.voci) === J(['Prima', 'Seconda', 'Terza']) && o.testo === '1. Prima · 2. Seconda · 3. Terza', o);
  const u = X.soluzioneDocente({ t: 'u', v: { x: 390, y: 355, r: 60 } });
  t('punto: «zona sulla vignetta»', u.tipo === 'Punto' && u.testo === 'zona sulla vignetta', u);
  const k = X.soluzioneDocente({ t: 'k', v: 'ps1' });
  t('carta: il nome della carta e il suo id', k.tipo === 'Carta' && k.testo === 'I Bravi' && k.carta === 'ps1', k);
  const k2 = X.soluzioneDocente({ t: 'k', v: 'zz9' });
  t('carta sconosciuta: detto, senza id', k2.carta === null && /sconosciuta/.test(k2.testo), k2);
  t('serratura mancante', (s => s.tipo === 'Serratura mancante' && s.testo === '')(X.soluzioneDocente(null)));
  t('tipo sconosciuto', (s => /sconosciut/i.test(s.tipo))(X.soluzioneDocente({ t: 'x', v: '1' })));
  t('ordine storto non rompe', (s => s.tipo === 'Ordine' && J(s.voci) === '[]')(X.soluzioneDocente({ t: 'o', v: 'abc' })));
}

// --- righe della coda
const DATI = X.codificaStanza(ES);
const riga = (o = {}) => ({ sid: 'Sabc123456', v: 1, cap: 1, stato: 'attesa', nick: 'Volpe_42', titolo: 'La sera', diff: 'media', dati: DATI, scia: 'xyz',
  salvato: 1000, creato: 900, nota: '', rivedere: '000000000', tarata: false, giocate: 0, uscite: 0,
  verifica: { ok: true, indizi: 18, fedele: true }, aid: 'a123', ...o });
{
  const r = X.rigaCoda(riga());
  t('riga buona: campi e chiave', r && r.sid === 'Sabc123456' && r.v === 1 && r.chiave === 'Sabc123456~1' && r.salvato === 1000 && r.stato === 'attesa', r);
  t('riga buona: stanza decodificata e completata', r.stanza && r.stanza.r.length === 9 && r.stanza.tit === ES.tit);
  t('riga buona: verifica ripulita', J(r.verifica) === J({ ok: true, motivo: '', indizi: 18, fedele: true }), r.verifica);
  t('riga: niente aid (non serve al docente)', !('aid' in r));
  t('riga: niente creato (non serve)', !('creato' in r));
  t('sid storto', X.rigaCoda(riga({ sid: 'S<b>' })) === null);
  t('versione storta', X.rigaCoda(riga({ v: 0 })) === null && X.rigaCoda(riga({ v: 2.5 })) === null);
  t('capitolo inesistente', X.rigaCoda(riga({ cap: 99 })) === null);
  t('stato bozza o sconosciuto: fuori', X.rigaCoda(riga({ stato: 'bozza' })) === null && X.rigaCoda(riga({ stato: 'x' })) === null);
  t('non oggetto', X.rigaCoda(null) === null && X.rigaCoda('x') === null);
  t('testi su una riga e tagliati', (x => x.nick.length <= 14 && !/\n/.test(x.titolo) && x.titolo.length <= 32)(X.rigaCoda(riga({ nick: 'abcdefghijklmnopqrstuvwxyz', titolo: 'a\nb' + 'x'.repeat(60) }))));
  t('dati illeggibili: stanza null, la riga resta (si può nascondere)', (x => x && x.stanza === null)(X.rigaCoda(riga({ dati: '%%%' }))));
  t('verifica assente: null', X.rigaCoda(riga({ verifica: undefined })).verifica === null);
  t('verifica non superata con motivo', (x => x.ok === false && x.motivo === 'Riquadro 3: manca la serratura.')(X.rigaCoda(riga({ verifica: { ok: false, motivo: 'Riquadro 3: manca la serratura.' } })).verifica));
  t('rivedere storto: nove zeri', X.rigaCoda(riga({ rivedere: '12' })).rivedere === '000000000');
  t('salvato numerico anche se arriva come testo', X.rigaCoda(riga({ salvato: '1234' })).salvato === 1234);
  t('tarata solo se true', X.rigaCoda(riga({ tarata: 'true' })).tarata === false && X.rigaCoda(riga({ tarata: true })).tarata === true);
  t('stanza di un altro capitolo: non si completa', X.rigaCoda(riga({ cap: 2 })).stanza === null);
}

// --- gruppi e filtro per capitolo
{
  const righe = [
    riga({ sid: 'Saaaaaa1', salvato: 300, cap: 1 }),
    riga({ sid: 'Saaaaaa2', salvato: 100, cap: 1 }),
    riga({ sid: 'Saaaaaa3', salvato: 200, cap: 3, dati: X.codificaStanza(Object.assign({}, ES, { cap: 3 })) }),
    riga({ sid: 'Sbbbbbb1', stato: 'approvato', salvato: 50, creato: 50 }),
    riga({ sid: 'Sbbbbbb1', v: 2, stato: 'approvato', salvato: 80, creato: 80 }),
    riga({ sid: 'Scccccc1', stato: 'rivedere', nota: 'Rivedi il 3', rivedere: '001000000' }),
    riga({ sid: 'Sdddddd1', stato: 'nascosto', cap: 3 }),
  ].map(X.rigaCoda);
  const g = X.gruppiCoda(righe, 0);
  t('attesa: la più vecchia prima (si legge in ordine d\'arrivo)', J(g.attesa.map(r => r.sid)) === J(['Saaaaaa2', 'Saaaaaa3', 'Saaaaaa1']), g.attesa.map(r => r.sid));
  t('bacheca: la più recente prima', J(g.bacheca.map(r => r.v)) === '[2,1]');
  t('bacheca: la versione superata è segnata', g.bacheca[1].sostituita === true && g.bacheca[0].sostituita === false);
  t('rimandate e nascoste a parte', g.rimandate.length === 1 && g.nascoste.length === 1);
  t('totale in attesa', g.totaleAttesa === 3);
  t('capitoli con stanze in attesa, contati', J(g.capitoli) === J([{ cap: 1, attesa: 2 }, { cap: 3, attesa: 1 }]), g.capitoli);
  const g3 = X.gruppiCoda(righe, 3);
  t('filtro: solo il capitolo scelto in ogni gruppo', g3.attesa.length === 1 && g3.attesa[0].sid === 'Saaaaaa3' && g3.bacheca.length === 0 && g3.nascoste.length === 1);
  t('filtro: totale e capitoli restano di tutta la coda', g3.totaleAttesa === 3 && g3.capitoli.length === 2);
  t('righe nulle ignorate', X.gruppiCoda([null, undefined], 0).attesa.length === 0);
}

// --- riquadri da rivedere e nota
{
  t('stringa dei riquadri', X.stringaRivedere([0, 8]) === '100000001' && X.stringaRivedere([4]) === '000010000');
  t('doppioni e fuori campo ignorati', X.stringaRivedere([2, 2, -1, 9, 1.5, 'x']) === '001000000');
  t('nessun riquadro: nove zeri', X.stringaRivedere([]) === '000000000' && X.stringaRivedere(null) === '000000000');
  t('nota ripulita come fa lo script', X.notaPulita('  <Rivedi>\n  il "3"  ') === 'Rivedi il 3' && X.notaPulita('=somma') === 'somma');
  t('rimando: serve un riquadro', /riquadro/.test(X.problemaRimando([], 'Rivedi la consegna') || ''));
  t('rimando: nota troppo corta', /almeno 3/.test(X.problemaRimando([1], ' a ') || ''));
  t('rimando: nota troppo lunga', /200/.test(X.problemaRimando([1], 'x'.repeat(201)) || ''));
  t('rimando: nota di 200 va bene', X.problemaRimando([1], 'x'.repeat(200)) === null);
  t('rimando: la lunghezza si conta dopo la pulizia', /almeno 3/.test(X.problemaRimando([1], '<<>>ab') || ''));
}

// --- parametri di modera
{
  const r = X.rigaCoda(riga({ salvato: 4321 }));
  const a = X.paramModera('chiave-lunga-1', r, 'approvato');
  t('approva: salvato della riga letta', J(a) === J({ action: 'modera', chiave: 'chiave-lunga-1', sid: 'Sabc123456', v: 1, stato: 'approvato', salvato: 4321 }), a);
  const rv = X.paramModera('chiave-lunga-1', r, 'rivedere', [2, 6], '  Il riquadro 3 non è nel capitolo. ');
  t('rimanda: salvato, riquadri e nota pulita', rv.stato === 'rivedere' && rv.salvato === 4321 && rv.rivedere === '001000100' && rv.nota === 'Il riquadro 3 non è nel capitolo.', rv);
  t('rimanda senza riquadri: errore, non parte nulla', !!X.paramModera('k', r, 'rivedere', [], 'nota lunga').errore);
  t('rimanda con nota corta: errore', !!X.paramModera('k', r, 'rivedere', [1], 'no').errore);
  const n = X.paramModera('k', r, 'nascosto');
  t('nascondi: senza salvato né nota', J(n) === J({ action: 'modera', chiave: 'k', sid: 'Sabc123456', v: 1, stato: 'nascosto' }), n);
  t('rimetti in coda (attesa)', X.paramModera('k', r, 'attesa').stato === 'attesa' && !('salvato' in X.paramModera('k', r, 'attesa')));
  t('stato sconosciuto: errore', !!X.paramModera('k', r, 'azzera').errore);
  t('senza riga: errore', !!X.paramModera('k', null, 'approvato').errore);
}

// --- la coda non parte mai con la chiave vuota (lo script la conterebbe come chiave sbagliata)
{
  t('coda con la chiave', J(X.richiestaCoda('prova-chiave-lunga')) === J({ action: 'coda', chiave: 'prova-chiave-lunga' }));
  t('coda con chiave vuota o di soli spazi: null', X.richiestaCoda('') === null && X.richiestaCoda('   ') === null && X.richiestaCoda(null) === null && X.richiestaCoda(undefined) === null);
}

// --- errori tradotti
{
  t('chiave sbagliata con i tentativi rimasti', /Chiave sbagliata/.test(X.erroreAccesso({ ok: false, errore: 'chiave', rimasti: 3 })) && /3 tentativi/.test(X.erroreAccesso({ errore: 'chiave', rimasti: 3 })));
  t('un tentativo: singolare', /1 tentativo[^i]/.test(X.erroreAccesso({ errore: 'chiave', rimasti: 1 })));
  const b = X.erroreAccesso({ errore: 'bloccato', attesa: 598 });
  t('blocco: attesa in secondi', /598 secondi/.test(b) && /Sblocca area docente/.test(b), b);
  t('chiave debole: il minimo', /12 caratteri/.test(X.erroreAccesso({ errore: 'chiave-debole', minimo: 12 })));
  t('risposta vuota', /vuota/i.test(X.erroreAccesso(null)));
  t('errore sconosciuto: detto com\'è, una riga', (s => /pippo/.test(s) && !/\n/.test(s))(X.erroreAccesso({ errore: 'pippo\nx' })));
  t('attesa leggibile', X.attesaLeggibile(45) === '45 secondi' && X.attesaLeggibile(1) === '1 secondo' && X.attesaLeggibile(600) === '600 secondi (circa 10 minuti)' && X.attesaLeggibile('x') === '60 secondi (circa 1 minuto)');

  const c = X.erroreModera({ ok: false, errore: 'cambiata', motivo: 'ricaricala' });
  t('cambiata: avviso esatto e coda da ricaricare', c.testo === 'La stanza è cambiata da quando l\'hai aperta: rileggila' && c.azione === 'ricarica' && c.cambiata === true, c);
  t('AVVISO_CAMBIATA alla lettera', X.AVVISO_CAMBIATA === 'La stanza è cambiata da quando l\'hai aperta: rileggila');
  t('stato: ricarica', X.erroreModera({ errore: 'stato' }).azione === 'ricarica' && X.erroreModera({ errore: 'stanza non trovata' }).azione === 'ricarica');
  t('chiave e blocco: si torna alla chiave', X.erroreModera({ errore: 'chiave', rimasti: 2 }).azione === 'chiave' && X.erroreModera({ errore: 'bloccato', attesa: 9 }).azione === 'chiave');
  t('controllo: il motivo del server, si resta', (e => e.azione === 'resta' && /Riquadro 4: manca/.test(e.testo))(X.erroreModera({ errore: 'controllo', motivo: 'Riquadro 4: manca la serratura.' })));
  t('nota rifiutata: il motivo', /200/.test(X.erroreModera({ errore: 'nota', motivo: 'la nota deve avere da 3 a 200 caratteri' }).testo));
  t('rete: si resta', (e => e.azione === 'resta' && /rete/.test(e.testo))(X.erroreModera(null)));
}

// --- passo del romanzo, scene fuori capitolo, esito del controllo
{
  const cap = ['Quel ramo del lago di Como, che volge a mezzogiorno.', 'e poi la strada continua senza fine'];
  t('passo intero di un capoverso', X.branoDa(cap, [0, 0, cap[0].length]) === 'Quel ramo del lago di Como, che volge a mezzogiorno.');
  t('passo preso a metà frase: puntini davanti e dietro', X.branoDa(cap, [1, 2, 15]) === '…poi la strada…', X.branoDa(cap, [1, 2, 15]));
  t('posizione storta: vuoto', X.branoDa(cap, [5, 0, 3]) === '' && X.branoDa(cap, null) === '' && X.branoDa(null, [0, 0, 3]) === '');
  t('fuori capitolo: capitolo I, vignetta 9', X.fuoriCapitolo(1, 8) === true && X.fuoriCapitolo(1, 0) === false && X.fuoriCapitolo(99, 0) === false);
  const ok1 = X.verificaLeggibile({ ok: true, indizi: 18, fedele: true });
  t('controllo superato: oliva, indizi e passo', ok1.tipo === 'oliva' && /18 indizi/.test(ok1.testo) && /passo/.test(ok1.testo), ok1);
  const ko1 = X.verificaLeggibile({ ok: false, motivo: 'il collaudo non apre la serratura del riquadro 2' });
  t('controllo non superato: ambra con il motivo', ko1.tipo === 'ambra' && /riquadro 2/.test(ko1.testo), ko1);
  t('controllo non rifatto: lago', X.verificaLeggibile(null).tipo === 'lago');
}

// --- rubrica, liste di controllo, domande (sezione 13)
{
  t('lista di chi approva: 5 voci del design', X.LISTA_DOCENTE.length === 5 && /fedele/i.test(X.LISTA_DOCENTE[0][0]) && /nickname/i.test(X.LISTA_DOCENTE[4][0]));
  t('rubrica: 4 criteri nell\'ordine del design', J(X.RUBRICA.map(c => c.criterio)) === J(['Fedeltà al testo', 'Chiarezza di indizi e consegne', 'Taratura', 'Revisione sui dati']), X.RUBRICA.map(c => c.criterio));
  t('rubrica: 4 livelli per criterio, tutti scritti', X.LIVELLI_RUBRICA.length === 4 && X.RUBRICA.every(c => c.livelli.length === 4 && c.livelli.every(l => typeof l === 'string' && l.length > 20)));
  t('domande per la discussione', X.DOMANDE_DISCUSSIONE.length >= 5);
  t('niente emoji nei testi', !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(J([X.LISTA_DOCENTE, X.RUBRICA, X.DOMANDE_DISCUSSIONE, X.LIVELLI_RUBRICA])));
}

console.log(ok + ' superate, ' + ko + ' fallite');
process.exit(ko ? 1 : 0);
