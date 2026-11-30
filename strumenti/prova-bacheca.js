// PROMESSI SPOSI ESCAPE ROOM — prova del blocco BACHECA di index.html (puro, senza DOM): capitoli aperti,
// pulizia e raggruppamento dell'elenco «stanze», decisione se una giocata va all'archivio, parametri di passo, uscita e voto.
// Uso:  node strumenti/prova-bacheca.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const SRC = ['CONFIG', 'CAPITOLI', 'REPERTORIO', 'REGOLE', 'GIOCO', 'BACHECA', 'STANZA-ESEMPIO', 'STANZE-PRONTE'].map(taglia).join('\n');
const NOMI = ['capitoliAperti', 'vocePulita', 'voceEsempio', 'vocePronta', 'raggruppaBacheca', 'registraGiocata', 'stanzaMia', 'stanzaGiocabile', 'datiPasso', 'datiUscita',
  'datiVoto', 'SBLOCCHI', 'PARERI', 'nuovaPartita', 'tocca', 'prova', 'aiuto', 'rispostaGiusta', 'codificaStanza', 'decodificaStanza',
  'STANZA_ESEMPIO', 'STANZE_PRONTE', 'problemiStanza', 'CAPITOLI', 'CONFIG'];
const X = vm.runInContext(SRC + '\n({' + NOMI.join(',') + '})', vm.createContext({}));

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };
const J = x => JSON.stringify(x);

// --- capitoli aperti
const tutti = X.capitoliAperti('tutti', X.CAPITOLI);
t('tutti = i disponibili, in ordine', tutti.length === Object.keys(X.CAPITOLI).filter(k => X.CAPITOLI[k].disponibile).length && tutti.every((n, i) => i === 0 || n > tutti[i - 1]));
t('elenco di numeri', J(X.capitoliAperti([5, 1, 3], X.CAPITOLI)) === '[1,3,5]');
t('testo con intervalli', J(X.capitoliAperti('1-3, 8', X.CAPITOLI)) === '[1,2,3,8]');
t('intervallo rovesciato e spazzatura', J(X.capitoliAperti('4-2, x, 99', X.CAPITOLI)) === '[2,3,4]');
t('vuoto o assente = tutti', J(X.capitoliAperti('', X.CAPITOLI)) === J(tutti) && J(X.capitoliAperti(undefined, X.CAPITOLI)) === J(tutti));
t('un capitolo non disponibile resta fuori', (() => { const C = { 1: { disponibile: true }, 2: { disponibile: false } }; return J(X.capitoliAperti('tutti', C)) === '[1]' && J(X.capitoliAperti([2], C)) === '[]'; })());

// --- voci del server
const voce = (o = {}) => ({ sid: 'Sabc1234', v: 1, cap: 3, titolo: 'Il latino', nick: 'Volpe_42', diff: 'media', fedele: true, tarata: false,
  cop: 's11', pro: 'pp1', mis: 'Renzo deve capire.', giocate: 4, uscite: 2, aiuti: 7, creato: 1000, ...o });
const v0 = X.vocePulita(voce());
t('voce buona', v0 && v0.sid === 'Sabc1234' && v0.cap === 3 && v0.titolo === 'Il latino' && v0.fedele === true && v0.giocate === 4 && v0.cop === 's11' && v0.pro === 'pp1', v0);
t('voce senza aiuti e uscite (non servono alla scheda)', !('aiuti' in v0) && !('uscite' in v0));
t('sid storto', X.vocePulita(voce({ sid: 'S<b>12345' })) === null && X.vocePulita(voce({ sid: 'abc12345' })) === null);
t('versione storta', X.vocePulita(voce({ v: 0 })) === null && X.vocePulita(voce({ v: 1.5 })) === null && X.vocePulita(voce({ v: 'x' })) === null);
t('capitolo inesistente', X.vocePulita(voce({ cap: 99 })) === null);
t('non oggetto', X.vocePulita(null) === null && X.vocePulita('x') === null);
t('carte sbagliate tolte', (v => v.cop === null && v.pro === null)(X.vocePulita(voce({ cop: 'pp1', pro: 's11' }))));
t('difficoltà sconosciuta vuota', X.vocePulita(voce({ diff: 'impossibile' })).diff === '');
t('badge solo se true', (v => v.fedele === false && v.tarata === false)(X.vocePulita(voce({ fedele: 'si', tarata: 1 }))));
t('testi tagliati e senza caratteri di controllo', (v => v.titolo.length <= X.CONFIG.LIMITI.titolo[1] && !/\n/.test(v.mis) && v.nick.length <= 14)
  (X.vocePulita(voce({ titolo: 'x'.repeat(200), mis: 'a\nb', nick: 'n'.repeat(40) }))));
t('giocate negative o assenti = 0', X.vocePulita(voce({ giocate: -3 })).giocate === 0 && X.vocePulita(voce({ giocate: undefined })).giocate === 0);

// --- raggruppamento
const es = X.voceEsempio(X.STANZA_ESEMPIO);
t('voce d’esempio', es.esempio === true && es.cap === 1 && es.titolo === X.STANZA_ESEMPIO.tit && es.fedele === true);
const voci = [voce({ sid: 'Sold1234', cap: 1, creato: 10 }), voce({ sid: 'Snew1234', cap: 1, creato: 30 }), voce({ sid: 'Smid1234', cap: 1, creato: 20 }),
  voce({ sid: 'Sdue1234', cap: 2, creato: 5 }), voce({ sid: 'Sver1234', cap: 2, v: 1, creato: 1 }), voce({ sid: 'Sver1234', cap: 2, v: 2, creato: 2, titolo: 'Seconda' }),
  voce({ sid: 'Schiuso1', cap: 7 })].map(X.vocePulita);
const g = X.raggruppaBacheca(voci, [1, 2, 3], es);
t('un gruppo per capitolo aperto, in ordine', J(g.map(x => x.cap)) === '[1,2,3]');
t('capitolo chiuso: le sue stanze non compaiono', !g.some(x => x.stanze.some(s => s.sid === 'Schiuso1')));
t('esempio in testa al capitolo I', g[0].stanze[0].esempio === true);
t('dentro il capitolo le più recenti prima', J(g[0].stanze.slice(1).map(s => s.sid)) === J(['Snew1234', 'Smid1234', 'Sold1234']));
t('approvate non conta l’esempio', g[0].approvate === 3 && g[0].stanze.length === 4);
t('una stanza una volta sola, versione più alta', g[1].stanze.filter(s => s.sid === 'Sver1234').length === 1 && g[1].stanze.find(s => s.sid === 'Sver1234').v === 2);
t('capitolo vuoto: gruppo senza stanze', g[2].approvate === 0 && g[2].stanze.length === 0);
t('capitolo I chiuso: c’è lo stesso, per l’esempio', (r => r[0].cap === 1 && r[0].stanze.length === 1 && r[0].stanze[0].esempio && r[1].cap === 4)(X.raggruppaBacheca(voci, [4], es)));
t('senza voci (archivio irraggiungibile)', (r => r[0].stanze.length === 1 && r[0].approvate === 0)(X.raggruppaBacheca(null, [1, 2], es)));

// --- stanze pronte (STANZE_PRONTE, generate da strumenti/incorpora-stanze.js)
const caps = Object.keys(X.STANZE_PRONTE).map(Number);
t('ci sono stanze pronte', caps.length >= 5, caps);
caps.forEach(c => {
  const st = X.STANZE_PRONTE[c];
  t('pronta ' + c + ': cap = chiave', st.cap === c);
  t('pronta ' + c + ': problemiStanza vuoto e giocabile', X.problemiStanza(st).length === 0 && X.stanzaGiocabile(st, c) === true, X.problemiStanza(st));
});
const pr = caps.map(c => X.vocePronta(X.STANZE_PRONTE[c]));
t('voce pronta: esempio+pronta, media, fedele', pr.every(v => v.esempio === true && v.pronta === true && v.diff === 'media' && v.fedele === true && v.sid === '' && v.giocate === 0));
t('voce pronta: titolo, protagonista e missione della stanza', pr.every((v, i) => v.titolo === X.STANZE_PRONTE[caps[i]].tit && v.pro === X.STANZE_PRONTE[caps[i]].pro && v.mis === X.STANZE_PRONTE[caps[i]].mis));
t('voce pronta: difficoltà dichiarata, se c’è', X.vocePronta(Object.assign({}, X.STANZE_PRONTE[caps[0]], { diff: 'difficile' })).diff === 'difficile');
t('voce pronta: nessun dato inviato (registraGiocata falso)', pr.every(v => X.registraGiocata(v, []) === false && X.registraGiocata(v, undefined) === false));
const gp = X.raggruppaBacheca(voci, [1, 2, 3, 4], es, pr);
const g2 = gp.find(x => x.cap === 2), g4 = gp.find(x => x.cap === 4), g1 = gp.find(x => x.cap === 1);
t('pronta in testa al suo capitolo, prima dei compagni', g2.stanze[0].pronta === true && g2.stanze[0].cap === 2 && g2.stanze.slice(1).every(s => !s.pronta) && g2.stanze[1].sid === 'Sdue1234');
t('i conti dei compagni non contano la pronta', g2.approvate === 2 && g2.stanze.length === 3 && g4.approvate === 0 && g4.stanze.length === 1);
t('capitolo I: l’esempio resta primo, nessuna pronta', g1.stanze[0].esempio === true && !g1.stanze[0].pronta && g1.approvate === 3 && g1.stanze.length === 4);
t('capitolo non aperto: la sua pronta non compare', !X.raggruppaBacheca(voci, [1, 3], es, pr).some(x => x.stanze.some(s => s.pronta)));
t('senza archivio le pronte ci sono lo stesso', X.raggruppaBacheca(null, [2], es, pr).find(x => x.cap === 2).stanze.length === 1);
t('senza il quarto argomento nulla cambia', X.raggruppaBacheca(voci, [1, 2, 3], es).every((x, i) => x.stanze.length === g.find(y => y.cap === x.cap).stanze.length));

// --- giocata all'archivio sì o no
t('stanza di un compagno: si registra', X.registraGiocata(v0, []) === true && X.registraGiocata(v0, undefined) === true);
t('stanza d’esempio: mai', X.registraGiocata(es, []) === false);
t('stanza dell’autore: mai', X.registraGiocata(v0, ['Sxyz9999', 'Sabc1234']) === false);
t('stanzaMia: solo una stanza vera nell’elenco dell’autore', X.stanzaMia(v0, ['Sabc1234']) === true && X.stanzaMia(v0, []) === false && X.stanzaMia(es, ['Sabc1234']) === false);
t('sid storto: mai', X.registraGiocata({ sid: '../x' }, []) === false && X.registraGiocata(null, []) === false);

// --- stanza scaricata: regge il motore?
const dec = X.decodificaStanza(X.codificaStanza(X.STANZA_ESEMPIO));
t('la stanza d’esempio codificata e decodificata è giocabile', X.stanzaGiocabile(dec, 1) === true);
t('capitolo diverso da quello della scheda', X.stanzaGiocabile(dec, 2) === false);
t('rovinata', X.stanzaGiocabile(null) === false && X.stanzaGiocabile({ ...dec, r: dec.r.slice(0, 8) }) === false
  && X.stanzaGiocabile({ ...dec, r: dec.r.map((q, i) => i === 4 ? { ...q, s: { t: 'z' } } : q) }) === false
  && X.stanzaGiocabile({ ...dec, r: dec.r.map((q, i) => i === 2 ? { ...q, i: [] } : q) }) === false);
const conRiquadro = (k, f) => ({ ...dec, r: dec.r.map((q, i) => i === k ? f(q) : q) });
t('codice senza valore', X.stanzaGiocabile(conRiquadro(0, q => ({ ...q, s: { t: 'c' } })), 1) === false);
t('codice non di cifre', X.stanzaGiocabile(conRiquadro(0, q => ({ ...q, s: { t: 'c', v: 'abc' } })), 1) === false);
t('spinte non testi', X.stanzaGiocabile(conRiquadro(1, q => ({ ...q, h: [1, { x: 2 }] })), 1) === false);
t('passo del tipo sbagliato', X.stanzaGiocabile(conRiquadro(2, q => ({ ...q, p: 'capoverso 3' })), 1) === false
  && X.stanzaGiocabile(conRiquadro(2, q => ({ ...q, p: [1, 2] })), 1) === false);
t('ordine con cartellini non testi', X.stanzaGiocabile(conRiquadro(3, q => ({ ...q, s: { t: 'o', v: [1, 2, 3] } })), 1) === false);
t('carta fuori dal repertorio', X.stanzaGiocabile(conRiquadro(2, q => ({ ...q, s: { t: 'k', v: 'zz9' } })), 1) === false);
t('indizio con coordinate testo', X.stanzaGiocabile(conRiquadro(0, q => ({ ...q, i: [{ x: '1', y: 2, t: 'a' }, q.i[1]] })), 1) === false);
t('dati che fanno inciampare problemiStanza: false, non un errore', (() => { try { return X.stanzaGiocabile({ ...dec, r: dec.r.map(() => ({ get i() { throw new Error('x'); } })) }, 1) === false; } catch (e) { return false; } })());

// --- passo, uscita, voto su una partita vera
const st = X.STANZA_ESEMPIO, p = X.nuovaPartita(st);
X.prova(p, 'no'); X.prova(p, 'no'); X.aiuto(p); X.prova(p, X.rispostaGiusta(st.r[0].s));
t('passo del riquadro 1: 2 errori, 1 spinta, 0 soluzioni', J(X.datiPasso(p, 0)) === J({ r: 0, e: 2, s: 1, l: 0 }), X.datiPasso(p, 0));
X.aiuto(p); X.aiuto(p); X.aiuto(p);
t('passo del riquadro 2 aperto con la soluzione', J(X.datiPasso(p, 1)) === J({ r: 1, e: 0, s: 2, l: 1 }));
while (!p.fine) X.prova(p, X.rispostaGiusta(st.r[p.attivo].s));
t('uscita: spinte e soluzioni in tutto', J(X.datiUscita(p)) === J({ s: 3, l: 1 }));
t('voto completo', J(X.datiVoto({ d1: '3', d2: 'spinta', d3: 'difficile', d4: '9' })) === J({ voto: 'd', m: 8, q: 2, k: 4 }));
t('voto: k segue l’ordine di SBLOCCHI (1-5)', X.SBLOCCHI.every((s, i) => X.datiVoto({ d1: '1', d2: s[0], d3: 'giusta', d4: '1' }).k === i + 1) && X.SBLOCCHI.length === 5);
t('voto: pareri f g d', X.PARERI.map(x => X.datiVoto({ d1: '1', d2: 'consegna', d3: x[0], d4: '1' }).voto).join('') === 'fgd');
t('voto incompleto o storto: null', X.datiVoto({ d1: '', d2: 'spinta', d3: 'giusta', d4: '1' }) === null && X.datiVoto({ d1: '1', d2: 'boh', d3: 'giusta', d4: '1' }) === null
  && X.datiVoto({ d1: '1', d2: 'spinta', d3: 'media', d4: '1' }) === null && X.datiVoto({ d1: '10', d2: 'spinta', d3: 'giusta', d4: '1' }) === null
  && X.datiVoto({ d1: '1', d2: 'spinta', d3: 'giusta', d4: '0' }) === null && X.datiVoto(null) === null);

console.log(ok + ' superate, ' + ko + ' fallite');
process.exit(ko ? 1 : 0);
