// PROMESSI SPOSI ESCAPE ROOM — prova del blocco AUTORE di index.html (puro, senza DOM): collaudo (scia, decadenza),
// debrief dell'autore nel campo deb, parametri dell'invio, errori dell'invio, righe dell'azione autore, gruppi di
// «Le mie stanze», versione successiva, Dati (abbandoni, aiuti medi, previsione contro realtà).
// Uso:  node strumenti/prova-dati.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const SRC = ['CONFIG', 'CAPITOLI', 'REPERTORIO', 'REGOLE', 'GIOCO', 'BACHECA', 'STANZA-ESEMPIO', 'OFFICINA', 'AUTORE'].map(taglia).join('\n');
const NOMI = ['firmaStanza', 'esitoCollaudo', 'registroCollaudo', 'statoCollaudo', 'puoInviare', 'codificaDeb', 'leggiDeb', 'CAMBI', 'BASI',
  'LISTA_AUTORE', 'paramInvio', 'erroreInvio', 'riquadroDelMotivo', 'rigaAutore', 'gruppiMie', 'sostituita', 'puoVersione', 'copiaVersione', 'datiStanza',
  'nuovaPartita', 'prova', 'aiuto', 'rispostaGiusta', 'codificaStanza', 'decodificaStanza', 'stanzaPulita', 'problemiStanza',
  'STANZA_ESEMPIO', 'CAPITOLI', 'CONFIG', 'erroreBozza', 'elencoRiquadri'];
const X = vm.runInContext(SRC + '\n({' + NOMI.join(',') + '})', vm.createContext({ crypto: require('crypto').webcrypto }));

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };
const J = x => JSON.stringify(x);
const copia = x => JSON.parse(JSON.stringify(x));
const ES = X.STANZA_ESEMPIO, SID = 'Sabc123456';

/* una partita giocata fino in fondo: soluzione[k] = true apre il riquadro k con il terzo aiuto */
function gioca(st, soluzione = []) {
  const p = X.nuovaPartita(X.stanzaPulita(st));
  for (let k = 0; k < 9; k++) {
    if (soluzione[k]) { X.aiuto(p); X.aiuto(p); X.aiuto(p); }
    else { X.prova(p, 'sbagliata'); X.prova(p, X.rispostaGiusta(st.r[k].s)); }
  }
  return p;
}

// --- collaudo
{
  const p = gioca(ES), e = X.esitoCollaudo(p);
  t('collaudo intero: ok con la scia', e.ok === true && typeof e.scia === 'string', e);
  t('la scia è codificaStanza delle 9 risposte giuste', J(X.decodificaStanza(e.scia)) === J(ES.r.map(q => X.rispostaGiusta(q.s))));
  t('scia nel formato che il server accetta (base64url, sotto 1200)', /^[A-Za-z0-9_-]+$/.test(e.scia) && e.scia.length < 1200);
  const conSol = X.esitoCollaudo(gioca(ES, { 2: true, 6: true }));
  t('riquadri aperti con la soluzione: collaudo non valido, si dice quali', conSol.ok === false && conSol.motivo === 'soluzione' && J(conSol.riquadri) === '[2,6]', conSol);
  const meta = X.nuovaPartita(X.stanzaPulita(ES)); X.prova(meta, X.rispostaGiusta(ES.r[0].s));
  t('partita a metà: collaudo incompleto', (e2 => e2.ok === false && e2.motivo === 'incompleto')(X.esitoCollaudo(meta)));
  t('niente partita: incompleto', X.esitoCollaudo(null).ok === false);

  const reg = X.registroCollaudo(p, SID, 1);
  t('registro: sid, v, firma della stanza giocata', reg.sid === SID && reg.v === 1 && reg.firma === X.firmaStanza(ES) && reg.ok);
  t('firma uguale per la stessa stanza, anche con testi su più righe ripuliti', (() => { const s = copia(ES); s.tit = 'La sera di\ndon Abbondio'; const s2 = copia(ES); s2.tit = 'La sera di don Abbondio'; return X.firmaStanza(s) === X.firmaStanza(s2); })());
  t('stato: riuscito sulla stessa stanza', X.statoCollaudo(reg, ES, SID, 1) === 'riuscito');
  const cambiata = copia(ES); cambiata.r[4].h[0] = 'Una spinta diversa.';
  t('stato: una modifica dopo il collaudo lo fa decadere', X.statoCollaudo(reg, cambiata, SID, 1) === 'decaduto');
  const spostato = copia(ES); spostato.r[0].i[0].x += 5;
  t('stato: anche spostare un indizio lo fa decadere', X.statoCollaudo(reg, spostato, SID, 1) === 'decaduto');
  t('stato: altra stanza o altra versione = da fare', X.statoCollaudo(reg, ES, 'Szzz999999', 1) === 'da fare' && X.statoCollaudo(reg, ES, SID, 2) === 'da fare');
  t('stato: nessun collaudo = da fare', X.statoCollaudo(null, ES, SID, 1) === 'da fare');
  const regKo = X.registroCollaudo(gioca(ES, { 0: true }), SID, 1);
  t('stato: collaudo con soluzioni = non riuscito', X.statoCollaudo(regKo, ES, SID, 1) === 'non riuscito');
  t('stato: collaudo non riuscito e stanza cambiata = da fare', X.statoCollaudo(regKo, cambiata, SID, 1) === 'da fare');
  t('si invia solo con collaudo riuscito e senza problemi', X.puoInviare(reg, ES, SID, 1) === true && X.puoInviare(reg, cambiata, SID, 1) === false && X.puoInviare(regKo, ES, SID, 1) === false);
  const rotta = copia(ES); rotta.tit = 'x';
  const regRotta = X.registroCollaudo((() => { const q = gioca(rotta); return q; })(), SID, 1);
  t('con un problema della stanza non si invia, anche col collaudo', X.puoInviare(regRotta, rotta, SID, 1) === false);
}

// --- debrief dell'autore (deb): solo scelte, formato accettato dal server /^[0-9a-z.]{0,24}$/
{
  const RE_DEB = /^[0-9a-z.]{0,24}$/;
  t('solo previsione', X.codificaDeb({ inciampo: 5 }) === 'i5');
  t('versione 2: cambio e dato', X.codificaDeb({ inciampo: 3, cambio: ['s', 'i'], dato: ['b', 'e'] }) === 'i3.cis.deb', X.codificaDeb({ inciampo: 3, cambio: ['s', 'i'], dato: ['b', 'e'] }));
  const tutto = X.codificaDeb({ inciampo: 9, cambio: X.CAMBI.map(c => c[0]), dato: X.BASI.map(c => c[0]) });
  t('tutto scelto sta nel formato del server', RE_DEB.test(tutto), tutto);
  t('scelte sconosciute e doppie ignorate', X.codificaDeb({ inciampo: 2, cambio: ['x', 'i', 'i'], dato: ['z'] }) === 'i2.ci');
  t('previsione fuori campo: niente', X.codificaDeb({ inciampo: 0 }) === '' && X.codificaDeb({ inciampo: 10 }) === '' && X.codificaDeb({}) === '');
  t('lettura', J(X.leggiDeb('i3.cis.deb')) === J({ inciampo: 3, cambio: ['i', 's'], dato: ['e', 'b'] }), X.leggiDeb('i3.cis.deb'));
  t('lettura di sola previsione', J(X.leggiDeb('i7')) === J({ inciampo: 7, cambio: [], dato: [] }));
  t('lettura di spazzatura', J(X.leggiDeb('<b>')) === J({ inciampo: 0, cambio: [], dato: [] }) && X.leggiDeb(null).inciampo === 0);
  t('andata e ritorno', ['i1', 'i9.cp', 'i4.dap', 'i6.cic.dbe'].every(s => X.codificaDeb(X.leggiDeb(s)) === X.codificaDeb(X.leggiDeb(X.codificaDeb(X.leggiDeb(s))))));
  t('lista di controllo: le 5 voci della sezione 13', X.LISTA_AUTORE.length === 5 && /da solo/.test(X.LISTA_AUTORE[0]));
}

// --- parametri dell'invio
{
  const scia = X.esitoCollaudo(gioca(ES)).scia;
  const p = X.paramInvio(ES, SID, 1, 'ABCDEFGHJ', 'Volpe_42', 'facile', scia, 'i5');
  t('invio: azione e campi del protocollo', p.action === 'invia' && p.sid === SID && p.v === 1 && p.cap === 1 && p.nick === 'Volpe_42' && p.diff === 'facile' && p.scia === scia && p.deb === 'i5' && p.codice === 'ABCDEFGHJ', p);
  t('invio: niente titolo (lo prende il server dalla stanza)', !('titolo' in p));
  t('invio: dati = stanza ripulita', J(X.decodificaStanza(p.dati)) === J(X.stanzaPulita(ES)));
  t('invio: difficoltà mancante', X.paramInvio(ES, SID, 1, 'C', 'n', '', scia, 'i5').errore === 'difficoltà mancante');
  t('invio: deb storto', X.paramInvio(ES, SID, 1, 'C', 'n', 'media', scia, 'I5!').errore === 'dati non validi');
  const pesante = copia(ES); pesante.mis = 'x'.repeat(9000);
  t('invio: troppo pesante non parte', X.paramInvio(pesante, SID, 1, 'C', 'n', 'media', scia, 'i5').errore === 'pesante');
}

// --- errori dell'invio
{
  ['in-attesa', 'nascosta', 'approvata', 'versione'].forEach(e => t('frase propria per ' + e, (x => x.testo && x.testo !== X.erroreBozza(e) && x.riquadro === -1)(X.erroreInvio({ ok: false, errore: e })), X.erroreInvio({ ok: false, errore: e })));
  t('frasi tutte diverse', new Set(['in-attesa', 'nascosta', 'approvata', 'versione'].map(e => X.erroreInvio({ errore: e }).testo)).size === 4);
  const c = X.erroreInvio({ ok: false, errore: 'controllo', motivo: 'il collaudo non apre la serratura del riquadro 3: rigioca la stanza da capo' });
  t('controllo: il motivo, sul riquadro indicato', c.riquadro === 2 && /riquadro 3/.test(c.testo), c);
  const c2 = X.erroreInvio({ ok: false, errore: 'controllo', motivo: 'Riquadro 5: la consegna deve avere da 1 a 120 caratteri. (e altri 2 problemi)' });
  t('controllo con «Riquadro N:»', c2.riquadro === 4, c2);
  t('controllo senza riquadro', X.erroreInvio({ ok: false, errore: 'controllo', motivo: 'il capitolo della stanza non coincide' }).riquadro === -1);
  t('altri errori: le frasi della bozza', X.erroreInvio({ ok: false, errore: 'altro-autore' }).testo === X.erroreBozza('altro-autore'));
  t('nessuna risposta = rete', X.erroreInvio(null).testo === X.erroreBozza('rete'));
  t('riquadroDelMotivo', X.riquadroDelMotivo('Riquadro 9: x') === 8 && X.riquadroDelMotivo('nel riquadro 1 manca') === 0 && X.riquadroDelMotivo('niente') === -1 && X.riquadroDelMotivo('riquadro 12') === -1);
}

// --- righe dell'azione autore
const riq = (per) => { const n = []; for (let k = 0; k < 9; k++) n.push(...(per[k] || [0, 0, 0, 0, 0, 0])); return n; };
const riga = (o = {}) => ({ sid: SID, v: 1, stato: 'approvato', nick: 'Volpe_42', cap: 1, titolo: 'La sera', diff: 'facile', dati: X.codificaStanza(ES),
  scia: '', deb: 'i5', creato: 1, salvato: 100, giocate: 0, uscite: 0, aiuti: 0, f: 0, g: 0, d: 0, riquadri: riq([]), sblocchi: [0, 0, 0, 0, 0],
  tarata: false, nota: '', rivedere: '000000000', superata: false, ...o });
{
  const r = X.rigaAutore(riga());
  t('riga buona', r && r.sid === SID && r.v === 1 && r.stato === 'approvato' && r.riquadri.length === 54 && r.sblocchi.length === 5, r);
  t('riga: sid storto', X.rigaAutore(riga({ sid: '<b>' })) === null);
  t('riga: stato sconosciuto', X.rigaAutore(riga({ stato: 'boh' })) === null);
  t('riga: capitolo inesistente', X.rigaAutore(riga({ cap: 99 })) === null);
  t('riga: numeri sporchi diventano 0', (x => x.giocate === 0 && x.riquadri[0] === 0 && x.riquadri.length === 54)(X.rigaAutore(riga({ giocate: -3, riquadri: ['x', -1] }))));
  t('riga: rivedere storto = niente da rivedere', X.rigaAutore(riga({ rivedere: '12' })).rivedere === '000000000');
  t('riga: tarata e superata solo se true', (x => x.tarata === false && x.superata === false)(X.rigaAutore(riga({ tarata: 'si', superata: 1 }))));
  t('riga: titolo e nota su una riga', (x => x.titolo === 'a b' && x.nota === 'c d')(X.rigaAutore(riga({ titolo: 'a\nb', nota: 'c\td' }))));
}

// --- gruppi di «Le mie stanze»
{
  const righe = [riga({ sid: 'Sbozza0001', stato: 'bozza', salvato: 5 }), riga({ sid: 'Sattesa001', stato: 'attesa' }),
    riga({ sid: 'Srived0001', stato: 'rivedere', nota: 'Il 5 non torna', rivedere: '000010000' }),
    riga({ sid: 'Srived0002', stato: 'bozza', nota: 'Rimandata e ripresa', rivedere: '100000000', salvato: 7 }),
    riga({ sid: 'Sbach0001', stato: 'approvato' }), riga({ sid: 'Snasc0001', stato: 'nascosto' }),
    riga({ sid: 'Svecch001', stato: 'approvato', superata: true }), riga({ sid: 'Sbozza0002', stato: 'bozza', salvato: 9 })].map(X.rigaAutore);
  const g = X.gruppiMie(righe);
  const sids = a => a.map(r => r.sid).join(',');
  t('bozze, le più recenti prima', sids(g.bozze) === 'Sbozza0002,Sbozza0001', sids(g.bozze));
  t('in attesa', sids(g.attesa) === 'Sattesa001');
  t('da rivedere: rimandate e rimandate già riprese', sids(g.rivedere) === 'Srived0001,Srived0002', sids(g.rivedere));
  t('in bacheca', sids(g.bacheca) === 'Sbach0001');
  t('nascoste', sids(g.nascoste) === 'Snasc0001');
  t('da ricontrollare: revisione del capitolo superata', sids(g.ricontrollare) === 'Svecch001');
  t('ogni riga in un gruppo solo', Object.keys(g).reduce((n, k) => n + g[k].length, 0) === righe.length);
  // versione 1 approvata e versione 2 approvata: in bacheca resta la 2, la 1 va fra le precedenti
  const v1 = X.rigaAutore(riga({ sid: 'Sdue00001', v: 1, stato: 'approvato' })), v2 = X.rigaAutore(riga({ sid: 'Sdue00001', v: 2, stato: 'approvato' }));
  const g2 = X.gruppiMie([v1, v2]);
  t('versione sostituita: fra le precedenti', sids(g2.bacheca) === 'Sdue00001' && g2.bacheca[0].v === 2 && g2.precedenti.length === 1 && g2.precedenti[0].v === 1);
  t('sostituita solo da una versione approvata più alta', X.sostituita([v1, v2], v1) && !X.sostituita([v1, v2], v2)
    && !X.sostituita([v1, X.rigaAutore(riga({ sid: 'Sdue00001', v: 2, stato: 'attesa' }))], v1));
}

// --- versione successiva
{
  const v1 = X.rigaAutore(riga({ stato: 'approvato' })), v2b = X.rigaAutore(riga({ v: 2, stato: 'bozza' }));
  t('versione 2 da una stanza in bacheca', X.puoVersione([v1], v1) === true);
  t('non se esiste già la versione dopo', X.puoVersione([v1, v2b], v1) === false);
  t('da una nascosta sì, da bozza/attesa/rivedere no', X.puoVersione([X.rigaAutore(riga({ stato: 'nascosto' }))], X.rigaAutore(riga({ stato: 'nascosto' })))
    && ['bozza', 'attesa', 'rivedere'].every(s => { const r = X.rigaAutore(riga({ stato: s })); return !X.puoVersione([r], r); }));
  t('non oltre la 99', (r => !X.puoVersione([r], r))(X.rigaAutore(riga({ v: 99 }))));
  const c = X.copiaVersione(v1);
  t('copia: stessa stanza, v + 1, stesso sid', c && c.sid === SID && c.v === 2 && J(c.stanza.r) === J(ES.r) && c.stanza.tit === ES.tit, c && c.v);
  t('copia: sulla revisione attuale del capitolo', c.stanza.rev === X.CAPITOLI[1].rev);
  t('copia illeggibile', X.copiaVersione(X.rigaAutore(riga({ dati: 'xx' }))) === null);
}

// --- Dati
{
  // 8 giocate: 6 aprono il riquadro 1, 5 il 2, poi 5 fino all'uscita (5 uscite, 12 aiuti)
  const per = {};
  per[0] = [6, 4, 2, 0, 1, 0]; per[1] = [5, 9, 3, 1, 0, 2]; per[2] = [5, 1, 0, 0, 3, 0];
  for (let k = 3; k < 9; k++) per[k] = [5, 0, 1, 0, 0, 0];
  per[8] = [5, 2, 0, 1, 1, 3];
  const r = X.rigaAutore(riga({ giocate: 8, uscite: 5, aiuti: 12, f: 1, g: 3, d: 1, riquadri: riq(per), sblocchi: [2, 1, 0, 1, 1], deb: 'i2', diff: 'facile' }));
  const d = X.datiStanza(r);
  t('dati pronti dopo GIOCATE_PER_DATI giocate', d.pronti === true && X.datiStanza(X.rigaAutore(riga({ giocate: X.CONFIG.GIOCATE_PER_DATI - 1 }))).pronti === false);
  t('giocate, uscite, aiuti medi a chi esce', d.giocate === 8 && d.uscite === 5 && d.aiutiMedi === 2.4, d);
  t('fascia degli aiuti medi', d.diffReale === 'facile');
  t('abbandoni: riquadro 1 = giocate − aperture del riquadro 1', d.riquadri[0].abbandoni === 2, d.riquadri[0]);
  t('abbandoni: aperture del precedente − aperture di questo', d.riquadri[1].abbandoni === 1 && d.riquadri[2].abbandoni === 0, d.riquadri.map(x => x.abbandoni));
  t('abbandoni in tutto = giocate − uscite', d.riquadri.reduce((n, x) => n + x.abbandoni, 0) === 3);
  t('errori, spinte, soluzioni per riquadro', d.riquadri[1].errori === 9 && d.riquadri[1].spinte === 3 && d.riquadri[1].soluzioni === 1 && d.riquadri[0].aperture === 6);
  t('ripensato per riquadro', d.riquadri[1].ripensato === 2 && d.riquadri[8].ripensato === 3);
  t('riquadro più riuscito', J(d.piuRiusciti) === '[2]', d.piuRiusciti);
  t('pareri', d.pareri.f === 1 && d.pareri.g === 3 && d.pareri.d === 1 && d.pareri.totale === 5);
  t('sblocchi con le loro voci', d.sblocchi.length === 5 && d.sblocchi[0].n === 2 && /consegna/.test(d.sblocchi[0].testo));
  t('inciampo reale = più abbandoni + errori', J(d.inciampo) === '[1]', d.inciampo);
  t('previsione dell\'autore letta da deb', d.previsto === 1);
  t('previsione centrata', d.centrata === true);
  const d2 = X.datiStanza(X.rigaAutore(riga({ giocate: 8, uscite: 5, aiuti: 12, riquadri: riq(per), deb: 'i7' })));
  t('previsione mancata', d2.previsto === 6 && d2.centrata === false);
  t('senza previsione', X.datiStanza(X.rigaAutore(riga({ giocate: 8, riquadri: riq(per), deb: '' }))).previsto === -1);
  const vuota = X.datiStanza(X.rigaAutore(riga()));
  t('nessuna uscita: aiuti medi assenti, nessun inciampo, nessun riuscito', vuota.aiutiMedi === null && vuota.diffReale === '' && J(vuota.inciampo) === '[]' && J(vuota.piuRiusciti) === '[]');
  // pari merito: tutti i riquadri a pari merito
  const pari = {}; pari[0] = [5, 3, 0, 0, 2, 0]; for (let k = 1; k < 9; k++) pari[k] = [5, 0, 0, 0, 0, 0]; pari[4] = [5, 3, 0, 0, 2, 0];
  const dp = X.datiStanza(X.rigaAutore(riga({ giocate: 5, uscite: 5, riquadri: riq(pari) })));
  t('pari merito: tutti i riquadri', J(dp.inciampo) === '[0,4]' && J(dp.piuRiusciti) === '[0,4]', dp.inciampo);
  // dati incoerenti (un riquadro aperto più del precedente): abbandoni mai negativi
  const strano = {}; strano[0] = [2, 0, 0, 0, 0, 0]; strano[1] = [4, 0, 0, 0, 0, 0];
  t('abbandoni mai negativi', X.datiStanza(X.rigaAutore(riga({ giocate: 1, riquadri: riq(strano) }))).riquadri.every(x => x.abbandoni >= 0));
  t('taratura dal server', X.datiStanza(X.rigaAutore(riga({ tarata: true }))).tarata === true);
  // previsione centrata solo con un riquadro, uno solo, davanti a tutti
  t('pari merito con il riquadro previsto fra quelli: non centrata', X.datiStanza(X.rigaAutore(riga({ giocate: 5, uscite: 5, riquadri: riq(pari), deb: 'i1' }))).centrata === false);
  const zero = {}; for (let k = 0; k < 9; k++) zero[k] = [5, 0, 0, 0, 0, 0];
  const dz = X.datiStanza(X.rigaAutore(riga({ giocate: 5, uscite: 5, riquadri: riq(zero), deb: 'i1' })));
  t('nessun abbandono né errore in nessun riquadro: non centrata', dz.centrata === false && J(dz.inciampo) === '[]', dz);
}

// --- elenco dei riquadri detto allo studente
t('elenco: uno', X.elencoRiquadri([0]) === '1' && X.elencoRiquadri([]) === '');
t('elenco: due', X.elencoRiquadri([0, 1]) === '1 e 2');
t('elenco: tre con la virgola', X.elencoRiquadri([0, 1, 2]) === '1, 2 e 3', X.elencoRiquadri([0, 1, 2]));
t('elenco: quattro', X.elencoRiquadri([2, 4, 6, 8]) === '3, 5, 7 e 9');

// --- invio: base per la concorrenza ottimista
{
  const p = X.paramInvio(ES, SID, 1, 'ABCDEFGHJ', 'Volpe_42', 'media', 'scia', 'i3', '1764500000000');
  t('invio: porta la base', p.action === 'invia' && p.base === '1764500000000', p);
  t('invio: base vuota se non c\'è', X.paramInvio(ES, SID, 1, 'ABCDEFGHJ', 'Volpe_42', 'media', 'scia', 'i3').base === '');
  t('invio: «cambiata» detta allo studente, senza sigla', /Riprendi una bozza/.test(X.erroreInvio({ ok: false, errore: 'cambiata' }).testo) && X.erroreInvio({ ok: false, errore: 'cambiata' }).testo.indexOf('cambiata') < 0);
}

console.log(`${ok} superate, ${ko} fallite`);
process.exit(ko ? 1 : 0);
