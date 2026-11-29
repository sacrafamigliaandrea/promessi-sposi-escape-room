// PROMESSI SPOSI ESCAPE ROOM — prova del blocco REGOLE di index.html (condiviso con Apps Script).
// Uso:  node strumenti/prova-regole.js
// Il blocco gira in un contesto vm SENZA TextEncoder/TextDecoder/btoa/atob/window/document/crypto, come in Apps Script V8:
// se passa qui, passa anche li'. crypto compare solo in un secondo contesto, per provare nuovoCodice (che e' solo del client).
const fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const CONFIG_SRC = taglia('CONFIG'), REGOLE_SRC = taglia('REGOLE');

// catalogo e capitoli di prova (quelli veri arrivano nel Task 5)
const PROVA_SRC = `
const CAPITOLI = { 8: { capoversi: [100, 1000] } };
const REPERTORIO = {
  pp1: { nome: 'Renzo', ruolo: 'promesso sposo', tipo: 'personaggio' },
  pp2: { nome: 'Lucia', ruolo: 'promessa sposa', tipo: 'personaggio' },
  pp3: { nome: 'Agnese', ruolo: 'madre di Lucia', tipo: 'personaggio' },
  a15: { nome: 'Il castello', ruolo: 'luogo', tipo: 'luogo' },
  s13: { nome: 'La notte', ruolo: 'scenario', tipo: 'scenario' },
};`;
const NOMI = ['normalizzaParola', 'apre', 'problemiStanza', 'contaIndizi', 'pesoStanza', 'codificaStanza', 'decodificaStanza',
  'cyrb53', 'aidDi', 'nuovoCodice', 'codiceValido', 'diffDa', 'previsioneCentrata'];
function carica(globali) {
  const ctx = vm.createContext(Object.assign({}, globali));
  return vm.runInContext(CONFIG_SRC + PROVA_SRC + REGOLE_SRC + '\n({' + NOMI.join(',') + '})', ctx);
}
const R = carica({});                                                        // contesto "Apps Script": niente crypto
const Rcrypto = carica({ crypto: { getRandomValues: a => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 4294967296); return a; } } });
const ctxVuoto = vm.createContext({});
const nonCe = n => vm.runInContext('typeof ' + n, ctxVuoto) === 'undefined';

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };

// --- costruttori di stanze di prova
const clona = o => JSON.parse(JSON.stringify(o));
function stanzaValida() {
  const tipi = [{ t: 'c', v: '273' }, { t: 'p', v: 'Azzeccagarbugli' }, { t: 'o', v: ['Renzo', 'Lucia', 'Agnese'] }, { t: 'u', v: { x: 500, y: 500, r: 60 } },
    { t: 'k', v: 'pp1' }, { t: 'c', v: '41' }, { t: 'p', v: 'Perpetua' }, { t: 'o', v: ['uno', 'due', 'tre', 'quattro'] }, { t: 'u', v: { x: 200, y: 300, r: 100 } }];
  return { f: 1, cap: 8, rev: 1, tit: 'La notte degli imbrogli', cop: 's13', pro: 'pp1',
    mis: 'Renzo deve entrare in canonica e scoprire che cosa nasconde don Abbondio.', est: [1, 0, 300],
    r: tipi.map((s, n) => ({ i: [{ x: 100 + n, y: 200, t: 'una traccia' }, { x: 600, y: 700 - n, t: 'un\'altra traccia', k: n === 0 ? 'pp1' : undefined }],
      c: 'Trova la via d\'uscita.', s, h: ['Guarda bene il disegno.', 'Rileggi il passo.'], p: null })) };
}
const mod = f => { const s = stanzaValida(); f(s); return s; };
const serraturaCarta = id => mod(s => { s.r[4].s.v = id; });
const indizioConCarta = id => mod(s => { s.r[0].i[0].k = id; });
const senza = k => mod(s => { delete s[k]; });
const conProtagonista = id => mod(s => { s.pro = id; });
const conMissione = m => mod(s => { s.mis = m; });
const conEstratto = e => mod(s => { s.est = e; });
const conCopertina = id => mod(s => { s.cop = id; });
const con19indizi = () => mod(s => { s.r[0].i.push({ x: 1, y: 1, t: 'extra' }); });
const con4inUno = () => mod(s => { s.r[0].i.push({ x: 1, y: 1, t: 'e' }, { x: 2, y: 2, t: 'e' }); s.r[1].i.pop(); s.r[2].i.pop(); });   // totale resta 18
const conZeroIndizi = () => mod(s => { s.r[0].i = []; s.r[1].i.push({ x: 1, y: 1, t: 'e' }); });
const ordine = v => mod(s => { s.r[2].s = { t: 'o', v }; });
const parola = v => mod(s => { s.r[1].s = { t: 'p', v }; });
const quattroCodici = () => mod(s => { s.r[1].s = { t: 'c', v: '12' }; s.r[2].s = { t: 'c', v: '34' }; });
const ottoRiquadri = () => mod(s => { s.r.pop(); });
const frammentoLungo = n => mod(s => { s.r[0].i[0].t = 'x'.repeat(n); });
const conTesto = x => mod(s => { s.r[0].c = x; });
const senzaSpinta2 = () => mod(s => { s.r[0].h.pop(); });
const codiceLungo = v => mod(s => { s.r[0].s = { t: 'c', v }; });
const passoFuori = () => mod(s => { s.r[0].p = [1, 900, 1100]; });
const passoLungo = () => mod(s => { s.r[0].p = [1, 0, 601]; });
const passoBuono = () => mod(s => { s.r[0].p = [1, 100, 500]; });
const indizioA = (x, y) => mod(s => { s.r[0].i[0].x = x; s.r[0].i[0].y = y; });
const stanzaDiPeso = n => mod(s => { s.zavorra = 'a'.repeat(n); });
const alteraUltimo = k => k.slice(0, 8) + (k[8] === '2' ? '3' : '2');

// --- portabilita': il blocco non deve toccare nulla che Apps Script non ha
['TextEncoder', 'TextDecoder', 'btoa', 'atob', 'window', 'document', 'crypto'].forEach(n => t('contesto senza ' + n, nonCe(n)));
t('niente API di browser nel blocco', !/\b(TextEncoder|TextDecoder|btoa|atob|window|document)\b/.test(REGOLE_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
t('niente String.fromCharCode.apply', !/fromCharCode\.apply/.test(REGOLE_SRC));

// --- parole e serrature
t('parola: maiuscole, accenti, spazi', R.normalizzaParola('Don  Abbondìo') === 'donabbondio');
t('parola: apostrofo tipografico', R.normalizzaParola('L’Innominato') === R.normalizzaParola("l'innominato"));
t('parola: trattino', R.normalizzaParola('Azzecca-garbugli') === 'azzeccagarbugli');
t('parola: maiuscola iniziale da iPad', R.apre({ t: 'p', v: 'perpetua' }, 'Perpetua '));
t('codice', R.apre({ t: 'c', v: '273' }, '273') && !R.apre({ t: 'c', v: '273' }, '237'));
t('codice con spazi', R.apre({ t: 'c', v: '273' }, ' 2 7 3 '));
t('ordine', R.apre({ t: 'o', v: ['a', 'b', 'c'] }, '012') && !R.apre({ t: 'o', v: ['a', 'b', 'c'] }, '021'));
t('punto nel raggio più tolleranza', R.apre({ t: 'u', v: { x: 500, y: 500, r: 60 } }, '560.540'));   // 72 ≤ 80
t('punto fuori', !R.apre({ t: 'u', v: { x: 500, y: 500, r: 60 } }, '590.500'));                      // 90 > 80
t('carta', R.apre({ t: 'k', v: 'pp1' }, 'pp1') && !R.apre({ t: 'k', v: 'pp1' }, 'pp2'));
t('risposta vuota o assurda', !R.apre({ t: 'c', v: '273' }, '') && !R.apre({ t: 'u', v: { x: 1, y: 1, r: 30 } }, 'abc'));
t('serratura rovinata non apre e non lancia', !R.apre(null, 'x') && !R.apre({ t: 'z', v: 1 }, 'x') && !R.apre({ t: 'o', v: 'abc' }, '012'));

// --- regole della stanza
t('carta inesistente nella serratura', /carta/.test(R.problemiStanza(serraturaCarta('zz9')).join()));
t('carta su uno scenario', /carta/.test(R.problemiStanza(serraturaCarta('s13')).join()));
t('indizio con carta inesistente', /carta/.test(R.problemiStanza(indizioConCarta('pp0')).join()));
t('senza protagonista', /protagonista/.test(R.problemiStanza(senza('pro')).join()));
t('protagonista che è un luogo', /protagonista/.test(R.problemiStanza(conProtagonista('a15')).join()));
t('missione di 9 caratteri', /missione/.test(R.problemiStanza(conMissione('x'.repeat(9))).join()));
t('missione di 141 caratteri', /missione/.test(R.problemiStanza(conMissione('x'.repeat(141))).join()));
t('missione con un link', /indirizz/.test(R.problemiStanza(conMissione('vedi www.sito.it per Renzo')).join()));
t('senza estratto', /estratto/.test(R.problemiStanza(senza('est')).join()));
t('estratto di 79 caratteri', /estratto/.test(R.problemiStanza(conEstratto([0, 0, 79])).join()));
t('estratto di 901 caratteri', /estratto/.test(R.problemiStanza(conEstratto([1, 0, 901])).join()));
t('estratto oltre il capoverso', /estratto/.test(R.problemiStanza(conEstratto([0, 50, 150])).join()));   // capoverso 0 lungo 100
t('copertina che non è uno scenario', /copertina/.test(R.problemiStanza(conCopertina('pp1')).join()));
t('copertina nulla va bene', R.problemiStanza(conCopertina(null)).length === 0);
t('stanza valida', R.problemiStanza(stanzaValida()).length === 0, R.problemiStanza(stanzaValida()));
t('19 indizi', /indizi/.test(R.problemiStanza(con19indizi()).join()));
t('4 indizi in un riquadro', R.problemiStanza(con4inUno()).length === 1 && /^Riquadro 1: .*indizi/.test(R.problemiStanza(con4inUno())[0]), R.problemiStanza(con4inUno()));
t('0 indizi in un riquadro', R.problemiStanza(conZeroIndizi()).length === 1 && /^Riquadro 1: .*indizi/.test(R.problemiStanza(conZeroIndizi())[0]), R.problemiStanza(conZeroIndizi()));
t('ordine con 2 cartellini', /^Riquadro 3: .*cartellini/.test(R.problemiStanza(ordine(['a', 'b'])).join()));
t('ordine con 3 e 5 cartellini', R.problemiStanza(ordine(['a', 'b', 'c'])).length === 0 && R.problemiStanza(ordine(['a', 'b', 'c', 'd', 'e'])).length === 0);
t('ordine con 6 cartellini', /^Riquadro 3: .*cartellini/.test(R.problemiStanza(ordine(['a', 'b', 'c', 'd', 'e', 'f'])).join()));
t('ordine con cartellini uguali', /uguali/.test(R.problemiStanza(ordine(['a', 'b', 'A'])).join()));
t('parola fatta solo di segni', /^Riquadro 2: .*parola/.test(R.problemiStanza(parola('..')).join()) && /parola/.test(R.problemiStanza(parola("' -")).join()));
t('parola di una lettera dopo la normalizzazione', /parola/.test(R.problemiStanza(parola('a. ')).join()));
t('parola con spazi e apostrofi valida', R.problemiStanza(parola("L'Innominato")).length === 0);
t('4 serrature dello stesso tipo', /serratur/.test(R.problemiStanza(quattroCodici()).join()));
t('8 riquadri', /riquadri/.test(R.problemiStanza(ottoRiquadri()).join()));
t('frammento di 81 caratteri', R.problemiStanza(frammentoLungo(81)).length === 1, R.problemiStanza(frammentoLungo(81)));
t('frammento: messaggio col numero del riquadro', /^Riquadro 1: /.test(R.problemiStanza(frammentoLungo(81))[0]));
t('link nel testo', /indirizz/.test(R.problemiStanza(conTesto('vai su www.sito.it')).join()));
const sporco = x => /invisibili/.test(R.problemiStanza(x).join());
t('segni < > nella consegna', sporco(conTesto('apri <b>qui</b>')) && sporco(conTesto('a > b')));
t('carattere di controllo nella consegna', sporco(conTesto('Tro\u0001va')) && sporco(conTesto('a\u007Fb')) && sporco(conTesto('riga\nnuova')));
t('segni vietati in titolo, missione, frammento, spinta, cartellino, parola', sporco(mod(s => { s.tit = 'Ti\u0007tolo'; })) && sporco(conMissione('Renzo deve <fuggire> dal paese natale'))
  && sporco(mod(s => { s.r[0].i[0].t = 'un <indizio>'; })) && sporco(mod(s => { s.r[0].h[0] = 'guarda\tbene'; })) && sporco(ordine(['Renzo', 'Lu<cia', 'Agnese'])) && sporco(parola('Perpe>tua')));
t('accenti, apostrofi e virgolette restano ammessi', !sporco(conTesto('Perché l’Innominato dice «sì»? È "vero"?')));
t('una spinta sola', R.problemiStanza(senzaSpinta2()).length === 1, R.problemiStanza(senzaSpinta2()));
t('codice di 5 cifre', R.problemiStanza(codiceLungo('12345')).length === 1, R.problemiStanza(codiceLungo('12345')));
t('passo oltre il capitolo', /passo/.test(R.problemiStanza(passoFuori()).join()));
t('passo troppo lungo', /passo/.test(R.problemiStanza(passoLungo()).join()));
t('passo buono', R.problemiStanza(passoBuono()).length === 0, R.problemiStanza(passoBuono()));
t('coordinate fuori dalla vignetta', R.problemiStanza(indizioA(1001, 10)).length === 1, R.problemiStanza(indizioA(1001, 10)));
t('coordinate non intere', R.problemiStanza(indizioA(10.5, 10)).length === 1);
t('troppo pesante', /pesante/.test(R.problemiStanza(stanzaDiPeso(9001)).join()));
t('stanza rovinata non lancia', R.problemiStanza(null).length > 0 && R.problemiStanza({}).length > 0 && R.problemiStanza({ r: 'x', est: 'y' }).length > 0);
t('conteggio indizi', R.contaIndizi(stanzaValida()) === 18 && R.contaIndizi({}) === 0);
t('peso = lunghezza della codifica', R.pesoStanza(stanzaValida()) === R.codificaStanza(stanzaValida()).length);

// --- codifica
const s = stanzaValida(); s.r[0].c = 'perché «così» – ’Renzo’ e Lucia';
t('codifica andata e ritorno', JSON.stringify(R.decodificaStanza(R.codificaStanza(s))) === JSON.stringify(s));
t('codifica: alfabeto base64url senza riempimento', /^[A-Za-z0-9_-]+$/.test(R.codificaStanza(s)));
t('codifica uguale a Buffer (UTF-8 + base64url)', R.codificaStanza(s) === Buffer.from(JSON.stringify(s), 'utf8').toString('base64url'));
t('codifica di 9000 caratteri senza errori', R.decodificaStanza(R.codificaStanza({ x: 'è'.repeat(4500) })).x.length === 4500);
t('codifica con caratteri fuori dal piano base', R.decodificaStanza(R.codificaStanza({ x: 'a\u{1F600}b' })).x === 'a\u{1F600}b');
t('codice illeggibile', R.decodificaStanza('!!!') === null);
t('decodifica di ciò che non è JSON', R.decodificaStanza('AAAA') === null && R.decodificaStanza('') === null && R.decodificaStanza(null) === null);

// --- codice personale
const k = Rcrypto.nuovoCodice();
t('codice personale', /^[2-9A-HJKMNP-Z]{9}$/.test(k) && R.codiceValido(k) === k, k);
t('nuovoCodice senza crypto (ripiego)', /^[2-9A-HJKMNP-Z]{9}$/.test(R.nuovoCodice()));
t('codice con trattini e minuscole', R.codiceValido(k.toLowerCase().replace(/(...)(...)(...)/, '$1-$2 $3')) === k);
t('codice con un carattere cambiato', R.codiceValido(alteraUltimo(k)) === null);
t('codice di lunghezza sbagliata', R.codiceValido(k.slice(1)) === null && R.codiceValido(null) === null);
t('aid come Houses Dash', R.aidDi(k) === 'a' + R.cyrb53(k).toString(36));
t('aid di un codice non valido', R.aidDi('xxx') === '');
// valori calcolati con la funzione di Geometry_Dush/index.html
t('cyrb53 identica a Houses Dash', R.cyrb53('prova') === 4088407074640625 && R.cyrb53('Promessi') === 7996920523177321 && R.cyrb53('K7', 3) === 7230282418400154);

// --- fasce e previsione
t('fasce', R.diffDa(3) === 'facile' && R.diffDa(3.5) === 'media' && R.diffDa(8) === 'media' && R.diffDa(9) === 'difficile');
t('previsione: pochi giocatori', !R.previsioneCentrata({ diff: 'facile', giocate: 4, uscite: 4, aiuti: 4 }));
t('previsione: tutti abbandonano', !R.previsioneCentrata({ diff: 'facile', giocate: 20, uscite: 5, aiuti: 5 }));
t('previsione centrata', R.previsioneCentrata({ diff: 'media', giocate: 8, uscite: 6, aiuti: 30 }));

console.log(ok + ' superate, ' + ko + ' fallite');
process.exit(ko ? 1 : 0);
