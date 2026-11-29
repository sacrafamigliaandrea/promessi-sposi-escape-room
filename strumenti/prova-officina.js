// PROMESSI SPOSI ESCAPE ROOM — prova del blocco OFFICINA di index.html (puro, senza DOM):
// campi su una riga, sid nuovo, stanza nuova e ripresa, estratto proposto, passo dalla selezione, distanza fra indizi,
// conteggi, problemi per riquadro, stato dei riquadri, parametri della bozza (peso), errori tradotti, macchina del salvataggio.
// Uso:  node strumenti/prova-officina.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const SRC = ['CONFIG', 'CAPITOLI', 'REPERTORIO', 'REGOLE', 'GIOCO', 'BACHECA', 'STANZA-ESEMPIO', 'OFFICINA'].map(taglia).join('\n');
const NOMI = ['unaRiga', 'stanzaPulita', 'nuovoSid', 'stanzaNuova', 'completaStanza', 'propostaEstratto', 'passoDaSelezione', 'allargaParola',
  'postoLibero', 'contaSerrature', 'problemiPerRiquadro', 'statoRiquadro', 'paramBozza', 'erroreBozza', 'oraMinuti',
  'nuovoSalvataggio', 'modificato', 'daSalvare', 'iniziaSalvataggio', 'esitoSalvataggio', 'testoSalvataggio', 'bloccaSalvataggio', 'cyrb53', 'DISTANZA_INDIZI',
  'problemiStanza', 'decodificaStanza', 'codificaStanza', 'nuovoCodice', 'STANZA_ESEMPIO', 'CAPITOLI', 'CONFIG', 'RE_SID_STANZA'];
const contesto = vm.createContext({ crypto: require('crypto').webcrypto });
const X = vm.runInContext(SRC + '\n({' + NOMI.join(',') + '})', contesto);

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };
const J = x => JSON.stringify(x);
const copia = x => JSON.parse(JSON.stringify(x));
// testo/01.js chiama caricaTesto({ cap, capoversi, ... }): lo si fa girare con una caricaTesto finta
let capitolo1 = null;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'testo', '01.js'), 'utf8'), { caricaTesto: d => { capitolo1 = d; } });

// --- campi su una riga
t('a capo e tabulazione diventano spazi', X.unaRiga('uno\ndue\r\ntre\tquattro') === 'uno due  tre quattro', X.unaRiga('uno\ndue\r\ntre\tquattro'));
t('caratteri di controllo tolti', X.unaRiga('a\u0000b\u007Fc') === 'a b c');
t('non stringa = vuoto', X.unaRiga(null) === '' && X.unaRiga(undefined) === '' && X.unaRiga(12) === '12');
t('il resto resta com’è (accenti, virgolette)', X.unaRiga('«Perché?» disse Renzo’') === '«Perché?» disse Renzo’');
{
  const sporca = copia(X.STANZA_ESEMPIO);
  sporca.tit = 'La sera\ndi don Abbondio'; sporca.mis = 'Missione\tcon tab'; sporca.r[0].i[0].t = 'riga\nuno'; sporca.r[0].c = 'consegna\r\n';
  sporca.r[0].h[1] = 'spinta\n'; sporca.r[1].s.v = 'ciot\ntoli'; sporca.r[3].s.v[0] = 'primo\tcartellino';
  const p = X.stanzaPulita(sporca);
  t('stanzaPulita: nessun carattere di controllo in nessun testo', !/[\x00-\x1F\x7F]/.test(JSON.stringify(p).replace(/\\[nrt]/g, m => m === '\\n' ? '\n' : m === '\\r' ? '\r' : '\t')), p);
  t('stanzaPulita: i testi restano al loro posto', p.tit === 'La sera di don Abbondio' && p.r[0].i[0].t === 'riga uno' && p.r[1].s.v === 'ciot toli' && p.r[3].s.v[0] === 'primo cartellino');
  t('stanzaPulita: non tocca l’originale', sporca.tit.indexOf('\n') > 0);
  t('stanzaPulita: numeri e carte intatti', p.r[0].i[0].x === 250 && p.r[0].i[0].k === 'a11' && J(p.r[7].s) === J(X.STANZA_ESEMPIO.r[7].s));
  t('stanzaPulita della stanza d’esempio = la stessa stanza', J(X.stanzaPulita(X.STANZA_ESEMPIO)) === J(X.STANZA_ESEMPIO));
}

// --- sid nuovo
{
  const sids = Array.from({ length: 200 }, () => X.nuovoSid());
  t('sid: S + da 8 a 12 caratteri base36', sids.every(s => /^S[0-9a-z]{8,12}$/.test(s)), sids.slice(0, 3));
  t('sid: valido per lo script (RE_SID)', sids.every(s => X.RE_SID_STANZA.test(s)));
  t('sid: tutti diversi', new Set(sids).size === sids.length);
  const fisso = X.nuovoSid(n => { for (let i = 0; i < n.length; i++) n[i] = i; return n; });
  t('sid: usa i numeri a caso che riceve', fisso === 'S0123456789', fisso);
}

// --- stanza nuova
{
  const s = X.stanzaNuova(5, X.CAPITOLI);
  t('stanza nuova: capitolo, revisione, formato', s.cap === 5 && s.rev === X.CAPITOLI[5].rev && s.f === 1);
  t('stanza nuova: 9 riquadri vuoti', s.r.length === 9 && s.r.every(q => J(q.i) === '[]' && q.c === '' && q.s === null && J(q.h) === '["",""]' && !('p' in q)));
  t('stanza nuova: testi vuoti, niente carte', s.tit === '' && s.mis === '' && s.pro === null && s.cop === null && s.est === null);
  t('stanza nuova: si codifica e torna uguale', J(X.decodificaStanza(X.codificaStanza(s))) === J(s));
}

// --- stanza ripresa dall'archivio (completaStanza): forma sempre buona, contenuto mai inventato
{
  t('ripresa: la stanza d’esempio resta uguale', J(X.completaStanza(copia(X.STANZA_ESEMPIO))) === J(X.STANZA_ESEMPIO));
  const rotta = { cap: 2, tit: 7, r: [null, { i: 'x', c: 'ciao', h: ['uno'] }, { i: [{ x: 10, y: 20, t: 'a' }, 'spazzatura'], s: { t: 'c', v: '12' }, h: ['a', 'b', 'c'] }] };
  const c = X.completaStanza(rotta);
  t('ripresa: 9 riquadri', c.r.length === 9);
  t('ripresa: riquadro rovinato = vuoto', J(c.r[0].i) === '[]' && c.r[0].c === '' && c.r[0].s === null && J(c.r[0].h) === '["",""]');
  t('ripresa: consegna conservata, spinte a due', c.r[1].c === 'ciao' && J(c.r[1].h) === '["uno",""]');
  t('ripresa: indizi buoni conservati, spazzatura tolta', c.r[2].i.length === 1 && c.r[2].i[0].x === 10 && J(c.r[2].s) === '{"t":"c","v":"12"}' && J(c.r[2].h) === '["a","b"]');
  t('ripresa: titolo non testo = vuoto', c.tit === '' && c.cap === 2 && c.rev === X.CAPITOLI[2].rev);
  // serrature con un valore della forma sbagliata: l'editor non deve rompersi (s.v.map, x.length)
  const storte = { cap: 1, r: [{ s: { t: 'o', v: 'x' } }, { s: { t: 'u', v: { x: 'a' } } }, { s: { t: 'c', v: 12 } }, { s: { t: 'p', v: ['a'] } },
    { s: { t: 'k', v: { id: 'pp1' } } }, { s: { t: 'o', v: ['uno', 3, null] } }, { s: { t: 'u', v: { x: 10.4, y: 20, r: 60, z: 1 } } }, { s: { t: 'k', v: 'pp1' } }, { s: { t: 'z', v: 'x' } }] };
  const cs = X.completaStanza(storte).r.map(q => q.s);
  t('ripresa: ordine non elenco → elenco vuoto', J(cs[0]) === '{"t":"o","v":[]}', cs[0]);
  t('ripresa: punto con coordinate non numeriche → null', J(cs[1]) === '{"t":"u","v":null}', cs[1]);
  t('ripresa: codice numero → testo', J(cs[2]) === '{"t":"c","v":"12"}', cs[2]);
  t('ripresa: parola non testo → vuota', J(cs[3]) === '{"t":"p","v":""}', cs[3]);
  t('ripresa: carta non testo → null', J(cs[4]) === '{"t":"k","v":null}', cs[4]);
  t('ripresa: cartellini non testo → testo vuoto', J(cs[5]) === '{"t":"o","v":["uno","",""]}', cs[5]);
  t('ripresa: punto buono conservato (solo x, y, r)', J(cs[6]) === '{"t":"u","v":{"x":10.4,"y":20,"r":60}}', cs[6]);
  t('ripresa: carta buona e tipo sconosciuto', J(cs[7]) === '{"t":"k","v":"pp1"}' && cs[8] === null);
  t('ripresa: null se non è una stanza', X.completaStanza(null) === null && X.completaStanza('x') === null && X.completaStanza({ cap: 99 }) === null);
}

// --- estratto proposto
{
  const C = capitolo1.capoversi;
  const e = X.propostaEstratto(C, 0);
  t('estratto: un pezzo del capoverso agganciato', Array.isArray(e) && e[0] === 0 && e[1] === 0, e);
  const len = e[2] - e[1], testo = C[0].slice(e[1], e[2]);
  t('estratto: dentro 80-900', len >= 80 && len <= 900, len);
  t('estratto del capitolo I: la prima frase intera (629 caratteri: nessuna fine frase prima dei 600)', J(e) === J([0, 0, 629]), e);
  t('estratto: finisce a fine frase', /[.!?…»”]$/.test(testo), testo.slice(-30));
  t('estratto: valido per problemiStanza', (() => { const s = copia(X.STANZA_ESEMPIO); s.est = e; return !X.problemiStanza(s).some(m => /estratto/.test(m)); })());
  // capoverso corto (meno di 80): si passa al successivo abbastanza lungo
  const corti = ['Breve.', 'Anche questo è corto.', 'Questo capoverso invece è abbastanza lungo da fare da estratto: supera di sicuro gli ottanta caratteri richiesti. E continua.'];
  const e2 = X.propostaEstratto(corti, 0);
  t('estratto: salta i capoversi troppo corti', e2 && e2[0] === 2 && e2[1] === 0 && e2[2] === corti[2].length, e2);
  // capoverso intero sotto i 600: tutto
  const frasi = 'Prima frase breve. ' + 'x'.repeat(700) + '. Fine.';
  t('estratto: fine frase dopo i 80 caratteri, anche oltre i 600 se prima non ce n’è', J(X.propostaEstratto([frasi], 0)) === J([0, 0, 720]), X.propostaEstratto([frasi], 0));
  const frasi2 = 'Una frase che arriva oltre gli ottanta caratteri, perché deve fare da estratto vero. Seconda frase. ' + 'y'.repeat(800);
  t('estratto: l’ultima fine frase entro i 600', J(X.propostaEstratto([frasi2], 0)) === J([0, 0, frasi2.indexOf('Seconda frase.') + 14]), X.propostaEstratto([frasi2], 0));
  t('estratto: capoverso sotto i 600 = intero', J(X.propostaEstratto(corti, 2)) === J([2, 0, corti[2].length]));
  // nessuna fine frase fra 80 e 600: taglio all'ultimo spazio
  const lungo = ('parola ').repeat(150);
  const e3 = X.propostaEstratto([lungo], 0);
  t('estratto: senza punti si taglia a uno spazio', e3 && e3[2] - e3[1] <= 600 && e3[2] - e3[1] >= 80 && lungo[e3[2]] === ' ', e3);
  t('estratto: nessun capoverso lungo = null', X.propostaEstratto(['corto', 'corto'], 0) === null && X.propostaEstratto([], 0) === null);
  t('estratto: aggancio fuori dai capoversi = dal primo', J(X.propostaEstratto(corti, 99)) === J([2, 0, corti[2].length]));
}

// --- passo dalla selezione
{
  const testo = '  Renzo arrivò tutto festoso. Lucia era in casa.  ';
  const p = X.passoDaSelezione(testo, 4, 0, testo.length, 600, 1);
  t('passo: spazi ai bordi tolti', p.pos && p.pos[0] === 4 && p.pos[1] === 2 && p.pos[2] === testo.length - 2, p);
  t('passo: inizio e fine scambiati si raddrizzano', J(X.passoDaSelezione(testo, 4, 30, 2, 600, 1)) === J(X.passoDaSelezione(testo, 4, 2, 30, 600, 1)));
  t('passo: troppo lungo', X.passoDaSelezione('x'.repeat(700), 0, 0, 650, 600, 1).errore === 'lungo');
  t('passo: troppo corto (estratto)', X.passoDaSelezione(testo, 0, 2, 20, 900, 80).errore === 'corto');
  t('passo: vuoto', X.passoDaSelezione(testo, 0, 0, 2, 600, 1).errore === 'vuoto' && X.passoDaSelezione(testo, 0, 5, 5, 600, 1).errore === 'vuoto');
  t('passo: fuori dal capoverso tagliato ai bordi', (r => r.pos && r.pos[2] <= testo.length)(X.passoDaSelezione(testo, 0, 2, 500, 600, 1)));
  t('passo: il passo vale per problemiStanza', (() => {
    const s = copia(X.STANZA_ESEMPIO), r = X.passoDaSelezione(capitolo1.capoversi[9], 9, 0, 590, 600, 1);
    s.r[0].p = r.pos; return r.pos && !X.problemiStanza(s).length;
  })());
}

// --- allargare a parole intere (ripiego «tocca l'inizio e la fine»)
{
  const s = 'Quel ramo del lago di Como';
  t('parola: dall’interno all’inizio e alla fine', J(X.allargaParola(s, 6, 15)) === J([5, 18]), X.allargaParola(s, 6, 15));
  t('parola: già ai bordi', J(X.allargaParola(s, 0, 4)) === J([0, 4]));
  t('parola: rovesciato', J(X.allargaParola(s, 15, 6)) === J([5, 18]));
  t('parola: in fondo', J(X.allargaParola(s, 23, 24)) === J([22, 26]));
}

// --- distanza minima fra indizi
{
  const ind = [{ x: 100, y: 100 }, { x: 500, y: 500 }];
  t('posto libero lontano', X.postoLibero(ind, 800, 800) === true);
  t('troppo vicino (meno di 140)', X.postoLibero(ind, 200, 150) === false);
  t('esattamente 140 va bene', X.postoLibero(ind, 240, 100) === true);
  t('l’indizio che si sposta non conta se stesso', X.postoLibero(ind, 120, 110, 0) === true && X.postoLibero(ind, 120, 110, 1) === false);
  t('DISTANZA_INDIZI = 140', X.DISTANZA_INDIZI === 140);
}

// --- conteggi delle serrature
{
  const c = X.contaSerrature(X.STANZA_ESEMPIO);
  t('serrature della stanza d’esempio', J(c) === J({ c: 2, p: 2, o: 2, u: 1, k: 2 }), c);
  t('serrature di una stanza nuova: tutto a zero', J(X.contaSerrature(X.stanzaNuova(1, X.CAPITOLI))) === J({ c: 0, p: 0, o: 0, u: 0, k: 0 }));
}

// --- problemi per riquadro e stato dei riquadri
{
  const s = copia(X.STANZA_ESEMPIO);
  s.r[4].c = ''; s.r[6].i = []; s.tit = 'x';
  const P = X.problemiPerRiquadro(X.problemiStanza(s));
  t('problemi della stanza: quelli senza riquadro', P.stanza.length === 1 && /titolo/.test(P.stanza[0]), P.stanza);
  t('problemi del riquadro 5 sul riquadro 5, senza il prefisso', P.riquadri[4].length === 1 && /^la consegna/.test(P.riquadri[4][0]), P.riquadri[4]);
  t('problemi del riquadro 7', P.riquadri[6].some(m => /indizi/.test(m)));
  t('gli altri riquadri senza problemi', P.riquadri.filter((x, i) => i !== 4 && i !== 6).every(x => x.length === 0));
  t('riquadro 10 o più: un solo numero non confonde 1 con 10', X.problemiPerRiquadro(['Riquadro 1: a', 'Riquadro 10: b']).riquadri[0].length === 1);
  const nuova = X.stanzaNuova(1, X.CAPITOLI), PN = X.problemiPerRiquadro(X.problemiStanza(nuova));
  t('stato: riquadro vuoto', X.statoRiquadro(nuova.r[0], PN.riquadri[0]) === 'vuoto');
  t('stato: completo', X.statoRiquadro(s.r[0], P.riquadri[0]) === 'completo');
  t('stato: in lavorazione', X.statoRiquadro(s.r[4], P.riquadri[4]) === 'lavoro');
  nuova.r[2].c = 'una domanda';
  t('stato: basta una consegna per essere in lavorazione', X.statoRiquadro(nuova.r[2], PN.riquadri[2]) === 'lavoro');
}

// --- parametri della bozza e peso
{
  const s = copia(X.STANZA_ESEMPIO), codice = X.nuovoCodice();
  s.tit = 'Il\ntitolo';
  const p = X.paramBozza(s, 'Sabcdefgh1', 1, codice, 'Volpe_42');
  t('bozza: azione e campi del protocollo', p.action === 'bozza' && p.codice === codice && p.sid === 'Sabcdefgh1' && p.v === 1 && p.cap === 1 && p.nick === 'Volpe_42', Object.keys(p));
  t('bozza: niente titolo né casa fra i parametri', !('titolo' in p) && !('casa' in p));
  t('bozza: base vuota per una riga nuova, il salvato per una riga che c\'è', p.base === '' && X.paramBozza(s, 'Sabcdefgh1', 1, codice, 'Volpe_42', 1764500000000).base === '1764500000000');
  t('bozza: dati = stanza pulita codificata', J(X.decodificaStanza(p.dati)) === J(X.stanzaPulita(s)) && X.decodificaStanza(p.dati).tit === 'Il titolo');
  const pesante = copia(X.STANZA_ESEMPIO);
  pesante.r.forEach(q => { q.c = 'ü'.repeat(120); q.h = ['é'.repeat(100), 'à'.repeat(100)]; q.i.forEach(d => { d.t = 'ò'.repeat(80); }); });
  const pp = X.paramBozza(pesante, 'Sabcdefgh1', 1, codice, 'Volpe_42');
  t('bozza troppo pesante: nessun parametro, errore pesante', pp.errore === 'pesante' && !pp.dati && pp.peso > X.CONFIG.LIMITI.dati, pp);
}

// --- errori del server tradotti per lo studente
{
  t('in-attesa: la frase del piano', X.erroreBozza('in-attesa') === 'La stanza aspetta il docente: non si può modificare finché non la approva o te la rimanda.');
  t('approvata: la frase del piano', X.erroreBozza('approvata') === 'È già in bacheca: per cambiarla crea la versione successiva.');
  const tutti = ['codice', 'in-attesa', 'approvata', 'nascosta', 'versione', 'altro-autore', 'troppe', 'cambiata', 'pesante', 'rete', 'nickname troppo corto'];
  const frasi = tutti.map(X.erroreBozza);
  t('ogni errore ha la sua frase, diversa dalle altre', new Set(frasi).size === tutti.length && frasi.every(f => typeof f === 'string' && f.length > 20), frasi);
  t('nessuna frase mostra la sigla tecnica', ['in-attesa', 'altro-autore', 'nickname troppo corto'].every(e => frasi.every(f => f.indexOf(e) < 0)) && frasi.every((f, i) => f !== tutti[i]));
  t('errore sconosciuto: frase generica con il motivo', /archivio/.test(X.erroreBozza('boh')) && X.erroreBozza('boh').indexOf('boh') >= 0);
  t('errore vuoto: frase generica', /archivio/.test(X.erroreBozza('')));
}

// --- ora
t('ora: HH:MM con gli zeri', X.oraMinuti(new Date(2026, 10, 29, 9, 5)) === '09:05' && X.oraMinuti(new Date(2026, 10, 29, 22, 42)) === '22:42');

// --- macchina del salvataggio
{
  const s = X.nuovoSalvataggio();
  t('nuovo: niente da salvare, mai «salvata»', !X.daSalvare(s) && !/salvata alle/.test(X.testoSalvataggio(s).testo));
  X.modificato(s);
  t('dopo una modifica: da salvare', X.daSalvare(s) && s.stato !== 'salvata');
  const tok = X.iniziaSalvataggio(s);
  t('in corso: stato e testo', s.stato === 'in corso' && /in corso/.test(X.testoSalvataggio(s).testo) && !X.daSalvare(s));
  X.esitoSalvataggio(s, tok, { ok: true, salvato: 123 }, '10:42');
  t('risposta ok: «salvata alle 10:42»', s.stato === 'salvata' && X.testoSalvataggio(s).testo === 'salvata alle 10:42' && X.testoSalvataggio(s).tipo === 'oliva' && !X.daSalvare(s));

  // rete che cade: mai «salvata», nuovo tentativo al giro dopo
  X.modificato(s);
  t('modifica dopo il salvataggio: non dice più «salvata alle»', !/^salvata alle/.test(X.testoSalvataggio(s).testo) && X.daSalvare(s), X.testoSalvataggio(s));
  const tok2 = X.iniziaSalvataggio(s);
  X.esitoSalvataggio(s, tok2, null, '10:43', 'rete');
  t('niente risposta: «non salvata» in ambra', s.stato === 'non salvata' && /^non salvata/.test(X.testoSalvataggio(s).testo) && X.testoSalvataggio(s).tipo === 'ambra', X.testoSalvataggio(s));
  t('niente risposta: si ritenta al giro dopo anche senza nuove modifiche', X.daSalvare(s));
  const tok3 = X.iniziaSalvataggio(s);
  X.esitoSalvataggio(s, tok3, { ok: true, salvato: 200 }, '10:44');
  t('rete tornata: «salvata alle 10:44»', X.testoSalvataggio(s).testo === 'salvata alle 10:44');

  // rifiuto del server: non si ritenta finché la stanza non cambia
  X.modificato(s);
  const tok4 = X.iniziaSalvataggio(s);
  X.esitoSalvataggio(s, tok4, { ok: false, errore: 'in-attesa' }, '10:45');
  t('rifiuto: «non salvata» con la frase per lo studente', s.stato === 'non salvata' && X.testoSalvataggio(s).dettaglio === X.erroreBozza('in-attesa'), X.testoSalvataggio(s));
  t('rifiuto: niente nuovo tentativo senza modifiche', !X.daSalvare(s));
  X.modificato(s);
  t('rifiuto: dopo una modifica si ritenta', X.daSalvare(s));

  // risposta vecchia (di un tentativo superato): ignorata
  const s2 = X.nuovoSalvataggio(); X.modificato(s2);
  const a = X.iniziaSalvataggio(s2);
  X.esitoSalvataggio(s2, a, null, '11:00', 'rete');
  const b = X.iniziaSalvataggio(s2);
  X.esitoSalvataggio(s2, a, { ok: true }, '11:01');
  t('risposta di un tentativo vecchio: ignorata', s2.stato === 'in corso');
  X.esitoSalvataggio(s2, b, { ok: true }, '11:02');
  t('la risposta giusta conta', s2.stato === 'salvata' && X.testoSalvataggio(s2).testo === 'salvata alle 11:02');

  // modifiche durante il volo: la risposta ok salva solo ciò che era partito
  const s3 = X.nuovoSalvataggio(); X.modificato(s3);
  const c = X.iniziaSalvataggio(s3); X.modificato(s3);
  X.esitoSalvataggio(s3, c, { ok: true }, '12:00');
  t('modifica durante il volo: resta da salvare', X.daSalvare(s3) && !/^salvata alle/.test(X.testoSalvataggio(s3).testo), X.testoSalvataggio(s3));

  // bozza ripresa dall'archivio: parte già salvata
  const s4 = X.nuovoSalvataggio('09:30');
  t('ripresa: «salvata alle» dall’archivio, niente da salvare', s4.stato === 'salvata' && X.testoSalvataggio(s4).testo === 'salvata alle 09:30' && !X.daSalvare(s4));
  // troppo pesante: non parte nulla, «non salvata»
  const s5 = X.nuovoSalvataggio(); X.modificato(s5);
  X.esitoSalvataggio(s5, null, null, '', 'pesante');
  t('pesante: «non salvata» senza tentativo', s5.stato === 'non salvata' && X.testoSalvataggio(s5).dettaglio === X.erroreBozza('pesante') && !X.daSalvare(s5));
}

// --- concorrenza ottimista: base, firme dei salvataggi partiti, «cambiata»
{
  const s = X.nuovoSalvataggio();
  t('nuova stanza: base vuota, non bloccata', s.base === '' && s.bloccata === false && X.nuovoSalvataggio('09:30', 1764500000000).base === '1764500000000');
  X.modificato(s);
  const g1 = X.iniziaSalvataggio(s, 'f1');
  X.esitoSalvataggio(s, g1, { ok: true, salvato: 111 }, '10:00');
  t('risposta ok: la base diventa il salvato della risposta', s.base === '111' && s.inviati.length === 0);
  // un salvataggio resta senza risposta (tempo scaduto) ma arriva lo stesso all'archivio
  X.modificato(s);
  const g2 = X.iniziaSalvataggio(s, 'f2');
  X.esitoSalvataggio(s, g2, null, '10:01', 'rete');
  t('senza risposta: base invariata, firma ricordata', s.base === '111' && s.inviati.indexOf('f2') >= 0 && X.daSalvare(s));
  X.modificato(s);
  const g3 = X.iniziaSalvataggio(s, 'f3');
  X.esitoSalvataggio(s, g3, { ok: false, errore: 'cambiata', salvato: 222, firma: 'f2' }, '10:02');
  t('«cambiata» con la firma di un proprio salvataggio: base aggiornata, si riparte subito, niente blocco', s.base === '222' && !s.bloccata && s.errore === 'ripresa' && X.daSalvare(s) && X.testoSalvataggio(s).tipo !== 'ambra', s);
  const g4 = X.iniziaSalvataggio(s, 'f4');
  X.esitoSalvataggio(s, g4, { ok: true, salvato: 333 }, '10:03');
  t('...e il nuovo tentativo, con la base giusta, salva', s.stato === 'salvata' && s.base === '333' && X.testoSalvataggio(s).testo === 'salvata alle 10:03');
  // un altro dispositivo con lo stesso codice ha salvato
  X.modificato(s);
  const g5 = X.iniziaSalvataggio(s, 'f5');
  X.esitoSalvataggio(s, g5, { ok: false, errore: 'cambiata', salvato: 444, firma: 'altrui' }, '10:04');
  t('«cambiata» di un altro dispositivo: bloccata, in ambra con la frase per lo studente', s.bloccata === true && s.stato === 'non salvata' && X.testoSalvataggio(s).tipo === 'ambra' && X.testoSalvataggio(s).dettaglio === X.erroreBozza('cambiata') && /Riprendi una bozza/.test(X.testoSalvataggio(s).dettaglio), X.testoSalvataggio(s));
  t('bloccata: niente «Riprova adesso», base non toccata', X.testoSalvataggio(s).riprova === false && s.base === '333');
  t('bloccata: nessun salvataggio automatico, nemmeno dopo altre modifiche', !X.daSalvare(s) && (X.modificato(s), X.modificato(s), !X.daSalvare(s)));
  t('bloccata: mai «salvata alle»', !/salvata alle/.test(X.testoSalvataggio(s).testo));
  // l'invio risponde «cambiata»: la bozza si blocca allo stesso modo
  const s2 = X.nuovoSalvataggio('08:00', 5); X.modificato(s2);
  X.bloccaSalvataggio(s2);
  t('blocco dall\'invio: niente più salvataggi', s2.bloccata && !X.daSalvare(s2) && X.testoSalvataggio(s2).dettaglio === X.erroreBozza('cambiata'));
  // una risposta «cambiata» senza firma (o di un tentativo superato) non sblocca nulla
  const s3 = X.nuovoSalvataggio(); X.modificato(s3);
  const h = X.iniziaSalvataggio(s3, 'z');
  X.esitoSalvataggio(s3, h, { ok: false, errore: 'cambiata', salvato: 9 }, '11:00');
  t('«cambiata» senza firma: bloccata', s3.bloccata === true);
  t('le firme ricordate hanno un tetto', (() => { const x = X.nuovoSalvataggio(); for (let i = 0; i < 30; i++) { X.modificato(x); const k = X.iniziaSalvataggio(x, 'f' + i); X.esitoSalvataggio(x, k, null, '', 'rete'); } return x.inviati.length === 20 && x.inviati[19] === 'f29'; })());
  t('la firma è la stessa del server (cyrb53 dei dati)', typeof X.cyrb53('abc') === 'number' && X.cyrb53('abc') === X.cyrb53('abc') && X.cyrb53('abc') !== X.cyrb53('abd'));
}

console.log(`${ok} superate, ${ko} fallite`);
process.exit(ko ? 1 : 0);
