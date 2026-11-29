/* =====================================================================
   PROMESSI SPOSI ESCAPE ROOM — archivio condiviso (facoltativo)
   Classifica delle Casate · bozze delle stanze · bacheca · moderazione con nota · avvisi via mail al docente
   (derivato da housesdash.gs di Houses Dash: stessi nomi, stesso protocollo, stesse difese)

   COME SI INSTALLA
   1. Creare un Foglio Google → Estensioni → Apps Script → incollare questo file.
   2. Cambiare CHIAVE_DOCENTE qui sotto: una frase di almeno 12 caratteri. Finché resta quella di esempio
      l'area docente non si apre. Va cambiata qui, nell'editor di Apps Script, non nella copia del progetto.
   3. Distribuisci → Nuova distribuzione → App web
      Esegui come: Me · Chi ha accesso: Chiunque.
   4. Copiare l'indirizzo ".../exec" in CONFIG.URL_SCRIPT dentro index.html.
   5. Facoltativo: per ricevere una mail quando c'è una stanza da approvare, eseguire una volta attivaAvvisi (vedi AVVISI VIA MAIL).
   A ogni modifica: Gestisci distribuzioni → Modifica → NUOVA VERSIONE. Verifica: ".../exec" in incognito deve mostrare {"ok":true,...}.

   PROTOCOLLO (lo usa index.html). Scritture con pixel GET, letture e invii in JSONP (parametro callback).
   Nelle query non compare mai il carattere "|" (fa fallire il redirect di Apps Script): si usa "~".
   Una stanza è identificata da sid (S + 6-16 caratteri) e versione v (1-99): chiave = sid~v. L'autore NON viaggia
   nella richiesta: lo script lo ricava dal codice personale (aidDi), un "aid" mandato dal dispositivo è ignorato.
   ?action=presente&id=&casa=           check-in: una riga per giocatore e giorno
   ?action=punti&id=&casa=&punti=       totale di oggi del giocatore: si tiene il massimo (idempotente)
   ?action=classifica&callback=         { case: { tasso: { punti, presenti }, ... } }
   ?action=bozza&codice=&sid=&v=&cap=&titolo=&nick=&casa=&dati=&callback=
                                        salva la bozza (nessun controllo di forma, solo peso e caratteri) → { ok, salvato }
                                        errori: codice · in-attesa · approvata · nascosta · altro-autore · troppe · versione · pesante
                                        Il titolo salvato è sempre stanza.tit (dentro dati): il parametro titolo è ignorato.
   ?action=invia&codice=&sid=&v=&cap=&titolo=&nick=&casa=&diff=&dati=&scia=&deb=&callback=
                                        CONTROLLO A MONTE (vedi controlla_): se la stanza non lo supera la risposta è
                                        { ok:false, errore:"controllo", motivo:"..." } e non si scrive nulla; altrimenti { ok, stato:"attesa" }
                                        Si inviano solo righe nuove, bozze e stanze rimandate: errori in-attesa · approvata · nascosta ·
                                        versione (una versione alla volta, la nuova solo dopo l'approvazione o il nascondimento della precedente)
   ?action=stanze&callback=             bacheca: per ogni stanza la versione approvata più recente, SENZA dati
   ?action=stanza&sid=&v=&callback=     una stanza intera (solo approvata e sulla revisione attuale del capitolo)
   ?action=autore&codice=&callback=     tutte le righe di chi possiede quel codice, complete, con nota, rivedere, crediti
                                        e "superata": true se la revisione del capitolo è cambiata
   ?action=coda&chiave=&callback=       (docente) tutte le stanze inviate (non le bozze); "sbagliati" = chiavi errate di oggi;
                                        ogni stanza non ancora in bacheca porta "verifica" = esito del controllo rifatto adesso
   ?action=modera&chiave=&sid=&v=&stato=&salvato=&rivedere=&nota=&callback=
                                        (docente) attesa · rivedere · approvato · nascosto. "approvato" e "rivedere" valgono solo per
                                        una stanza in attesa (altrimenti errore "stato") e chiedono "salvato" = il campo salvato della
                                        riga come la coda l'ha mostrata: se nel frattempo è cambiata, errore "cambiata" (ricaricare la
                                        coda). "rivedere" chiede i riquadri da rivedere (9 caratteri 0/1, almeno un 1) e una nota da 3
                                        a 200 caratteri; "approvato" è accettato solo se la stanza supera il controllo: altrimenti
                                        errore "controllo" con "motivo"
   ?action=azzera&chiave=               (docente) azzera la classifica
   ?action=ritira&codice=&sid=&v=&cosa= segna un premio come ritirato → { ok, nuovo }. cosa: p pubblicazione (stanza approvata) ·
                                        v versione 2 o successiva approvata · t taratura (solo se la difficoltà dichiarata è centrata)
   DATI DI GIOCO (pixel GET, rispondono { ok } ma nessuno le legge; valgono solo per stanze approvate sulla revisione attuale):
   ?action=entra&sid=&v=                giocate + 1
   ?action=passo&sid=&v=&r=&e=&s=&l=    riquadro r (0-8): aperture + 1, errori + e, spinte + s, soluzioni + l (e, s, l tagliati fra 0 e 50)
   ?action=uscita&sid=&v=&s=&l=         uscite + 1, aiuti + s + l (s, l fra 0 e 50)
   ?action=voto&sid=&v=&voto=&m=&q=&k=  parere f·g·d; più riuscito + 1 sul riquadro m (0-8); ripensato + 1 su q (0-8); sblocchi[k-1] + 1 (k 1-5)
   Errori delle azioni del docente: "chiave" (con "rimasti") · "bloccato" (con "attesa" in secondi) · "chiave-debole"
   Ogni azione: una richiesta più lunga di LIMITI.richiesta caratteri, o un campo dati più lungo di LIMITI.dati, è
   rifiutata con errore "pesante" PRIMA di decifrare qualunque cosa.

   CONTROLLO A MONTE. Il server non può sapere se un indizio è fedele al romanzo (lo legge il docente), ma pretende la
   forma: stanza integra e dentro i limiti (problemiStanza), capitolo e revisione giusti, e un collaudo vero: le 9
   risposte dell'autore aprono le 9 serrature (apre). Le regole sono LO STESSO codice del gioco: stanno in fondo al
   file, fra REGOLE-COPIA-INIZIO e REGOLE-COPIA-FINE, e si rigenerano con "node strumenti/sincronizza-script.js".

   CODICE PERSONALE. Il gioco non salva nulla sul dispositivo: l'autore si riconosce da un codice di 9 caratteri che
   lo studente si segna. Nel foglio non c'è il codice ma il suo hash (colonna "aid"): chi legge il foglio o la bacheca
   non può risalire al codice, e senza il codice non si leggono bozze e note né si ritirano i premi.

   DATI RACCOLTI: nickname di fantasia, Casata, stanza, conteggi aggregati per stanza.
   L'identificativo dell'autore è l'hash del codice personale, creato a caso dal dispositivo. Nessun nome reale.
   ===================================================================== */
const CHIAVE_DOCENTE = 'cambiami';        // la digita il docente nell'area docente di index.html: almeno CHIAVE_MINIMA caratteri
const CHIAVE_MINIMA = 12;                 // con la chiave di esempio, o con una più corta di così, l'area docente resta chiusa
const MAX_TENTATIVI = 10;                 // chiavi sbagliate ammesse nella finestra qui sotto; poi non se ne valutano altre
const FINESTRA_MINUTI = 10;               // durata della finestra (e del blocco). Sblocco immediato: menu "Promessi Sposi Escape Room" del Foglio
const MODERAZIONE = true;                 // true: una stanza va in bacheca solo dopo l'approvazione
const AVVISI_OGNI_MINUTI = 5;             // avvisi via mail: ogni quanti minuti si guarda se è arrivata una stanza da approvare (1, 5, 10, 15 o 30)
const MAIL_AVVISI = '';                   // a chi scrivere; vuoto = all'account Google proprietario del foglio. Si legge quando si esegue attivaAvvisi
const MAX_AVVISI_AL_GIORNO = 30;          // tetto di mail al giorno (Gmail ne concede 100): oltre, le stanze nuove finiscono nell'avviso del giorno dopo
const INDIRIZZO_GIOCO = 'https://promessi-sposi-escape-room.vercel.app';   // PROVVISORIO: da confermare con l'indirizzo vero dell'app (Vercel). Compare nelle mail, senza barra finale
const AZZERA_OGNI_NOTTE = true;           // la classifica riparte ogni mezzanotte (ora italiana)
const CASE = ['aquila', 'cero', 'tasso', 'quercia'];
const MAX_PUNTI = 2000;                   // tetto di sicurezza per giocatore e giorno
const MAX_PER_AUTORE = 12;                // righe (stanze × versioni, bozze comprese) per autore
const FUSO = 'Europe/Rome';
const MAX_RIGHE_LETTE = 6000;
const MAX_CONTROLLI_CODA = 120;           // stanze ricontrollate a ogni apertura dell'area docente (le più recenti)
const MAX_SCIA = 1200;                    // il collaudo è codificaStanza di 9 risposte brevi: qualche centinaio di caratteri

/* colonne del foglio Stanze */
const C = { chiave: 0, sid: 1, v: 2, stato: 3, aid: 4, nick: 5, casa: 6, cap: 7, titolo: 8, diff: 9, dati: 10, scia: 11, deb: 12, creato: 13,
            salvato: 14, giocate: 15, uscite: 16, aiuti: 17, f: 18, g: 19, d: 20, riquadri: 21, sblocchi: 22, crediti: 23, nota: 24, rivedere: 25 };
const N_COL = 26;
const INTESTAZIONI = ['chiave', 'sid', 'v', 'stato', 'aid', 'nick', 'casa', 'cap', 'titolo', 'diff', 'dati', 'scia', 'deb', 'creato',
                      'salvato', 'giocate', 'uscite', 'aiuti', 'f', 'g', 'd', 'riquadri', 'sblocchi', 'crediti', 'nota', 'rivedere'];
/* riquadri: per ognuno dei 9 riquadri aperture, errori, spinte, soluzioni, più riuscito, ripensato (54 numeri);
   sblocchi: le 5 risposte a «che cosa ti ha sbloccato?»; rivedere: 9 caratteri 0/1 scelti dal docente */
const RIQUADRI_VUOTI = 'r' + new Array(54).fill(0).join('.');
const SBLOCCHI_VUOTI = 's' + new Array(5).fill(0).join('.');
const NIENTE_DA_RIVEDERE = '000000000';

function doGet(e) {
  const p = (e && e.parameter) || {};
  let out;
  try {
    // tetto sulla richiesta intera, prima di qualunque lavoro: le stanze più pesanti stanno sotto LIMITI.richiesta
    let peso = 0;
    Object.keys(p).forEach(function (k) { peso += k.length + String(p[k]).length + 2; });
    if (peso > LIMITI.richiesta) out = { ok: false, errore: 'pesante' };
    else switch (p.action) {
      case 'presente': case 'punti': registra_(p); out = { ok: true }; break;
      case 'classifica': out = classifica_(); break;
      case 'bozza': out = bozza_(p); break;
      case 'invia': out = invia_(p); break;
      case 'stanze': out = stanze_(); break;
      case 'stanza': out = stanza_(p); break;
      case 'autore': out = autore_(p); break;
      case 'coda': out = coda_(p); break;
      case 'modera': out = modera_(p); break;
      case 'azzera': out = azzera_(p); break;
      case 'ritira': out = ritira_(p); break;
      case 'entra': case 'passo': case 'uscita': case 'voto': out = gioco_(p); break;
      default: out = { ok: true, servizio: 'Promessi Sposi Escape Room', avvisi: avvisiAttivi_() };
    }
  } catch (err) {
    out = { ok: false, errore: String((err && err.message) || err) };
  }
  return risposta_(out, p.callback);
}

function risposta_(obj, cb) {
  const json = JSON.stringify(obj);
  if (cb && /^[\w$]{1,64}$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- fogli ---------- */
function foglio_(nome, intestazioni, colonneTesto, altreTesto) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.appendRow(intestazioni);
    sh.setFrozenRows(1);
    // testo semplice: senza, il foglio trasformerebbe "12e5" o "=..." in numeri e formule (e "000010000" in 10000)
    if (colonneTesto) sh.getRange(1, 1, sh.getMaxRows(), colonneTesto).setNumberFormat('@');
    (altreTesto || []).forEach(function (c) { sh.getRange(1, c + 1, sh.getMaxRows(), 1).setNumberFormat('@'); });
  }
  return sh;
}
const partite_ = () => foglio_('Partite', ['id', 'casa', 'punti', 'inizio', 'aggiornato'], 2);
const stanzeSh_ = () => foglio_('Stanze', INTESTAZIONI, 13, [C.crediti, C.nota, C.rivedere]);
function righe_(sh, nCol, max) {
  const ultima = sh.getLastRow(), n = Math.min(ultima - 1, max || MAX_RIGHE_LETTE);
  if (n <= 0) return { valori: [], prima: 2 };
  const prima = ultima - n + 1;
  // un foglio a cui sono state tolte le colonne vuote in fondo può averne meno di nCol: si legge quel che c'è
  return { valori: sh.getRange(prima, 1, n, Math.min(nCol, sh.getMaxColumns())).getValues(), prima: prima };
}
function conBlocco_(f) {
  const lock = LockService.getScriptLock();
  lock.waitLock(12000);
  try { return f(); } finally { lock.releaseLock(); }
}
const cache_ = () => CacheService.getScriptCache();
function dimentica_() { try { cache_().remove('classifica'); cache_().remove('stanze'); } catch (e) {} }

/* ---------- classifica delle Casate ---------- */
function registra_(p) {
  const id = String(p.id || '').slice(0, 64), casa = String(p.casa || '');
  if (!/^[\w~-]{6,64}$/.test(id) || CASE.indexOf(casa) < 0) return;
  const punti = Math.max(0, Math.min(MAX_PUNTI, parseInt(p.punti, 10) || 0));
  conBlocco_(function () {
    const sh = partite_(), ora = new Date(), r = righe_(sh, 3);
    let i = -1;
    for (let k = r.valori.length - 1; k >= 0; k--) if (String(r.valori[k][0]) === id) { i = k; break; }
    if (i >= 0) {
      const riga = r.prima + i, prima = Number(r.valori[i][2]) || 0;
      sh.getRange(riga, 2).setValue(casa);                       // se il giocatore cambia Casata, i punti di oggi lo seguono
      if (punti > prima) sh.getRange(riga, 3).setValue(punti);
      sh.getRange(riga, 5).setValue(ora);
    } else {
      sh.appendRow([id, casa, punti, ora, ora]);
    }
  });
  try { cache_().remove('classifica'); } catch (e) {}
}

function azzera_(p) {
  const no = docente_(p);
  if (no) return no;
  PropertiesService.getScriptProperties().setProperty('azzerato', String(Date.now()));
  dimentica_();
  return { ok: true };
}

/* Mezzanotte di oggi in Italia, in millisecondi (gestisce anche i giorni del cambio d'ora) */
function inizioOggi_() {
  const ora = new Date();
  const parti = Utilities.formatDate(ora, FUSO, 'yyyy-MM-dd').split('-').map(Number);
  const z = Utilities.formatDate(ora, FUSO, 'Z');   // es. +0200
  let t0 = Date.UTC(parti[0], parti[1] - 1, parti[2]) - (z[0] === '-' ? -1 : 1) * (Number(z.slice(1, 3)) * 60 + Number(z.slice(3, 5))) * 60000;
  const hh = Utilities.formatDate(new Date(t0), FUSO, 'HH');
  if (hh === '01') t0 -= 3600000; else if (hh === '23') t0 += 3600000;
  return t0;
}

/* Punteggio "a testa": il client divide i punti per i presenti (righe = giocatori entrati in gioco oggi) */
function classifica_() {
  try { const m = cache_().get('classifica'); if (m) return JSON.parse(m); } catch (e) {}
  const azz = Number(PropertiesService.getScriptProperties().getProperty('azzerato') || 0);
  const da = AZZERA_OGNI_NOTTE ? Math.max(azz, inizioOggi_()) : azz;
  const c = {};
  CASE.forEach(function (k) { c[k] = { punti: 0, presenti: 0 }; });
  righe_(partite_(), 4).valori.forEach(function (r) {
    const casa = String(r[1]);
    if (!c[casa]) return;
    const t = r[3] instanceof Date ? r[3].getTime() : 0;
    if (t < da) return;
    c[casa].punti += Number(r[2]) || 0;
    c[casa].presenti += 1;
  });
  const out = { case: c, da: da, ts: Date.now() };
  try { cache_().put('classifica', JSON.stringify(out), 5); } catch (e) {}     // 5 secondi: regge una classe che legge insieme
  return out;
}

/* ---------- stanze ---------- */
const RE_SID = /^S[0-9a-z]{6,16}$/;
const RE_B64 = /^[A-Za-z0-9_-]+$/;            // dati e scia sono base64url (codificaStanza)
const RE_DEB = /^[0-9a-z.]{0,24}$/;           // debrief dell'autore: solo scelte, nessun testo libero
const DIFF = ['facile', 'media', 'difficile'], STATI_DOCENTE = ['attesa', 'rivedere', 'approvato', 'nascosto'];
function testo_(s, max) {
  return String(s == null ? '' : s).replace(/[\x00-\x1F\x7F]/g, '').replace(/[<>"\\]/g, '').replace(/^[\s=+\-@]+/, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
function versione_(v) { const n = parseInt(v, 10); return String(n) === String(v).trim() && n >= 1 && n <= 99 ? n : 0; }
function trova_(valori, chiave) { for (let k = valori.length - 1; k >= 0; k--) if (String(valori[k][C.chiave]) === chiave) return k; return -1; }
const haCapitolo_ = cap => Object.prototype.hasOwnProperty.call(CAPITOLI, cap);
const nomeCarta_ = id => carta_(id, 'personaggio') ? String(REPERTORIO[id].nome || '') : '';      // solo i personaggi hanno il nome nella copia del server
const carta_ = (id, tipo) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(REPERTORIO, id) && REPERTORIO[id].tipo === tipo ? id : null;
function numeri_(testo, lettera, n) {
  const out = String(testo || '').replace(new RegExp('^' + lettera), '').split('.').map(Number).filter(function (x) { return x >= 0; });
  while (out.length < n) out.push(0);
  return out.slice(0, n);
}
function rivedere_(x) { const s = String(x == null ? '' : x); return /^[01]{1,9}$/.test(s) ? ('000000000' + s).slice(-9) : NIENTE_DA_RIVEDERE; }   // un foglio senza formato testo ne fa un numero
/* la stanza decodificata è sulla revisione del capitolo che lo script conosce adesso? */
function attuale_(stanza, cap) {
  return !!stanza && typeof stanza === 'object' && stanza.cap === Number(cap) && haCapitolo_(stanza.cap) && stanza.rev === CAPITOLI[stanza.cap].rev;
}
const fedele_ = st => Array.isArray(st.r) && st.r.length === 9 && st.r.every(function (q) { return !!q && Array.isArray(q.p); });

/* ---------- controllo a monte ----------
   Il server non si fida del dispositivo che invia. Pretende, nell'ordine:
   1. peso e caratteri: dati ≤ LIMITI.dati e scia ≤ MAX_SCIA, in base64url; si guarda PRIMA di decifrare;
   2. stanza leggibile, sul capitolo dichiarato e sulla revisione attuale di quel capitolo;
   3. forma: problemiStanza vuoto (lo stesso controllo che l'officina fa sul dispositivo);
   4. collaudo vero: le 9 risposte dell'autore aprono, con apre, le 9 serrature.
   Restituisce { ok:true, indizi, fedele } oppure { ok:false, motivo }. fedele = passo del libro in tutti e 9 i riquadri. */
function controlla_(dati, scia, cap) {
  dati = String(dati == null ? '' : dati); scia = String(scia == null ? '' : scia);
  if (dati.length > LIMITI.dati) return { ok: false, motivo: 'la stanza è troppo pesante: accorcia qualche testo' };
  if (!RE_B64.test(dati)) return { ok: false, motivo: 'codice della stanza illeggibile' };
  if (scia.length > MAX_SCIA || !RE_B64.test(scia)) return { ok: false, motivo: 'collaudo illeggibile' };
  const stanza = decodificaStanza(dati);
  if (!stanza || typeof stanza !== 'object' || Array.isArray(stanza)) return { ok: false, motivo: 'codice della stanza illeggibile' };
  if (stanza.cap !== Number(cap) || !haCapitolo_(stanza.cap)) return { ok: false, motivo: 'il capitolo della stanza non coincide con quello dichiarato' };
  if (stanza.rev !== CAPITOLI[stanza.cap].rev) return { ok: false, motivo: 'la tavola o il testo del capitolo sono cambiati (revisione ' + CAPITOLI[stanza.cap].rev + '): la stanza va ricontrollata nell\'officina' };
  const prob = problemiStanza(stanza);
  if (prob.length) return { ok: false, motivo: prob[0] + (prob.length > 1 ? ' (e altri ' + (prob.length - 1) + ' problemi)' : '') };
  const risposte = decodificaStanza(scia);
  if (!Array.isArray(risposte) || risposte.length !== 9 || !risposte.every(function (x) { return typeof x === 'string'; })) return { ok: false, motivo: 'collaudo illeggibile' };
  for (let k = 0; k < 9; k++) {
    if (!apre(stanza.r[k].s, risposte[k])) return { ok: false, motivo: 'il collaudo non apre la serratura del riquadro ' + (k + 1) + ': rigioca la stanza da capo' };
  }
  return { ok: true, indizi: contaIndizi(stanza), fedele: fedele_(stanza) };
}

/* campi comuni a bozza e invio. Restituisce i campi puliti oppure { errore } */
function campi_(p) {
  const dati = String(p.dati == null ? '' : p.dati);
  if (dati.length > LIMITI.dati) return { errore: 'pesante' };            // prima di tutto, e prima di decifrare
  const aid = aidDi(String(p.codice || ''));                               // l'autore si ricava SOLO dal codice
  if (!aid) return { errore: 'codice' };
  const sid = String(p.sid || ''), v = versione_(p.v), cap = Number(p.cap), casa = String(p.casa || '');
  if (!RE_SID.test(sid) || !v) return { errore: 'identificativi non validi' };
  if (!haCapitolo_(cap) || String(cap) !== String(p.cap)) return { errore: 'capitolo inesistente' };
  if (CASE.indexOf(casa) < 0) return { errore: 'Casata mancante' };
  const nick = testo_(p.nick, 14).replace(/[^A-Za-z0-9_\u00C0-\u00FF]/g, '');
  if (nick.length < 3) return { errore: 'nickname troppo corto' };
  if (!RE_B64.test(dati)) return { errore: 'dati non validi' };
  // il titolo NON viene dal parametro "titolo": lo prende il chiamante dalla stanza decodificata (stanza.tit),
  // l'unico testo che problemiStanza controlla (lunghezza, indirizzi web, < >, caratteri invisibili)
  return { aid: aid, sid: sid, v: v, chiave: sid + '~' + v, cap: cap, casa: casa, nick: nick, titolo: '', dati: dati };
}
function rigaNuova_(f, stato, diff, scia, deb, ora) {
  return [f.chiave, f.sid, f.v, stato, f.aid, f.nick, f.casa, f.cap, f.titolo, diff, f.dati, scia, deb, ora, ora,
          0, 0, 0, 0, 0, 0, RIQUADRI_VUOTI, SBLOCCHI_VUOTI, '', '', NIENTE_DA_RIVEDERE];
}
/* dentro il blocco: la stanza appartiene a un altro autore? quante righe ha questo autore? dov'è la riga sid~v?
   VERSIONI: una alla volta (v al massimo una oltre la più alta di quel sid) e una nuova solo se la precedente è
   stata approvata o nascosta dal docente (una versione nascosta non è un vicolo cieco): altrimenti errore "versione". */
function situazione_(r, f) {
  let miei = 0, massima = 0, precedente = '';
  for (let k = 0; k < r.valori.length; k++) {
    const q = r.valori[k];
    if (String(q[C.sid]) === f.sid) {
      if (String(q[C.aid]) !== f.aid) return { errore: 'altro-autore' };
      massima = Math.max(massima, Number(q[C.v]) || 0);
      if (Number(q[C.v]) === f.v - 1) precedente = String(q[C.stato]);
    }
    if (String(q[C.aid]) === f.aid) miei++;
  }
  const i = trova_(r.valori, f.chiave);
  if (i < 0 && (f.v > massima + 1 || (f.v > 1 && precedente !== 'approvato' && precedente !== 'nascosto'))) return { errore: 'versione' };
  return { miei: miei, i: i };
}
/* "salvato" cresce a ogni scrittura della riga, anche due nello stesso millisecondo: modera lo usa per sapere
   se il docente sta decidendo sulla versione che ha letto */
const salvatoNuovo_ = q => Math.max(Date.now(), (q ? Number(q[C.salvato]) || 0 : 0) + 1);

/* Bozza: costruire una stanza richiede più di una lezione e il dispositivo non ricorda nulla. Nessun controllo di
   forma, solo peso, caratteri e una stanza che si lasci decifrare. Due dispositivi con lo stesso codice: vince
   l'ultimo salvataggio, sulla stessa riga (identità = sid~v, mai il testo di "dati"). */
function bozza_(p) {
  const f = campi_(p);
  if (f.errore) return { ok: false, errore: f.errore };
  const st = decodificaStanza(f.dati);
  if (!st || typeof st !== 'object' || Array.isArray(st)) return { ok: false, errore: 'dati non validi' };
  f.titolo = testo_(st.tit, LIMITI.titolo[1]);      // in bozza può essere ancora corto: il minimo si chiede all'invio
  return conBlocco_(function () {
    const sh = stanzeSh_(), r = righe_(sh, N_COL), s = situazione_(r, f);
    if (s.errore) return { ok: false, errore: s.errore };
    if (s.i >= 0) {
      const q = r.valori[s.i], prima = String(q[C.stato]), ora = salvatoNuovo_(q);
      if (prima === 'attesa') return { ok: false, errore: 'in-attesa' };
      if (prima === 'approvato') return { ok: false, errore: 'approvata' };
      if (prima === 'nascosto') return { ok: false, errore: 'nascosta' };      // decisione del docente: l'autore può fare la versione dopo
      // bozza, oppure rimandata dal docente: torna bozza; nota e riquadri da rivedere restano nelle loro colonne
      sh.getRange(r.prima + s.i, C.stato + 1, 1, 8).setValues([['bozza', f.aid, f.nick, f.casa, f.cap, f.titolo, String(q[C.diff] || ''), f.dati]]);
      sh.getRange(r.prima + s.i, C.salvato + 1).setValue(ora);
      return { ok: true, salvato: ora };
    }
    if (s.miei >= MAX_PER_AUTORE) return { ok: false, errore: 'troppe' };
    const ora = salvatoNuovo_(null);
    sh.appendRow(rigaNuova_(f, 'bozza', '', '', '', ora));
    return { ok: true, salvato: ora };
  });
}

function invia_(p) {
  const f = campi_(p);
  if (f.errore) return { ok: false, errore: f.errore };
  const diff = String(p.diff || ''), scia = String(p.scia == null ? '' : p.scia), deb = String(p.deb == null ? '' : p.deb);
  if (DIFF.indexOf(diff) < 0) return { ok: false, errore: 'difficoltà mancante' };
  if (!RE_DEB.test(deb)) return { ok: false, errore: 'dati non validi' };
  const esame = controlla_(f.dati, scia, f.cap);
  if (!esame.ok) return { ok: false, errore: 'controllo', motivo: esame.motivo };
  f.titolo = testo_(decodificaStanza(f.dati).tit, LIMITI.titolo[1]);      // dalla stanza controllata, mai dal parametro
  if (f.titolo.length < LIMITI.titolo[0]) return { ok: false, errore: 'titolo troppo corto' };
  const statoNuovo = MODERAZIONE ? 'attesa' : 'approvato';
  const esito = conBlocco_(function () {
    const sh = stanzeSh_(), r = righe_(sh, N_COL), s = situazione_(r, f);
    if (s.errore) return { ok: false, errore: s.errore };
    if (s.i >= 0) {
      // si inviano solo bozze e stanze rimandate: una stanza in coda non cambia sotto gli occhi del docente
      const q = r.valori[s.i], prima = String(q[C.stato]), ora = salvatoNuovo_(q);
      if (prima === 'attesa') return { ok: false, errore: 'in-attesa' };
      if (prima === 'approvato') return { ok: false, errore: 'approvata' };      // già in bacheca: si fa una versione nuova
      if (prima === 'nascosto') return { ok: false, errore: 'nascosta' };
      sh.getRange(r.prima + s.i, C.stato + 1, 1, 10).setValues([[statoNuovo, f.aid, f.nick, f.casa, f.cap, f.titolo, diff, f.dati, scia, deb]]);
      sh.getRange(r.prima + s.i, C.salvato + 1).setValue(ora);
      if (statoNuovo === 'attesa') daAvvisare_(f.chiave);      // bozza o rimandata: entra in coda adesso
      return { ok: true, stato: statoNuovo };
    }
    if (s.miei >= MAX_PER_AUTORE) return { ok: false, errore: 'troppe' };
    const ora = salvatoNuovo_(null);
    sh.appendRow(rigaNuova_(f, statoNuovo, diff, scia, deb, ora));
    if (statoNuovo === 'attesa') daAvvisare_(f.chiave);
    return { ok: true, stato: statoNuovo };
  });
  dimentica_();
  return esito;
}

/* una riga completa, per l'autore e per il docente */
function voce_(q) {
  return { sid: String(q[C.sid]), v: Number(q[C.v]), stato: String(q[C.stato]), nick: String(q[C.nick]), casa: String(q[C.casa]), cap: Number(q[C.cap]),
           titolo: String(q[C.titolo]), diff: String(q[C.diff]), dati: String(q[C.dati]), scia: String(q[C.scia]), deb: String(q[C.deb]),
           creato: Number(q[C.creato]) || 0, salvato: Number(q[C.salvato]) || 0,
           giocate: Number(q[C.giocate]) || 0, uscite: Number(q[C.uscite]) || 0, aiuti: Number(q[C.aiuti]) || 0,
           f: Number(q[C.f]) || 0, g: Number(q[C.g]) || 0, d: Number(q[C.d]) || 0,
           riquadri: numeri_(q[C.riquadri], 'r', 54), sblocchi: numeri_(q[C.sblocchi], 's', 5),
           crediti: String(q[C.crediti] || ''), nota: String(q[C.nota] || ''), rivedere: rivedere_(q[C.rivedere]) };
}

/* bacheca: per ogni stanza la versione approvata più recente, sulla revisione attuale del capitolo. Senza "dati":
   una stanza pesa fino a 9.000 caratteri, 300 stanze intere non starebbero né in una risposta né nella cache.
   cop, pro e mis vengono dalla stanza decodificata. */
function stanze_() {
  try { const m = cache_().get('stanze'); if (m) return JSON.parse(m); } catch (e) {}
  const ultimo = {};
  righe_(stanzeSh_(), N_COL).valori.forEach(function (q) {
    if (String(q[C.stato]) !== 'approvato') return;
    const st = decodificaStanza(String(q[C.dati]));
    if (!attuale_(st, q[C.cap])) return;                     // revisione del capitolo superata: fuori dalla bacheca
    const sid = String(q[C.sid]), v = Number(q[C.v]);
    if (!ultimo[sid] || v > ultimo[sid].v) ultimo[sid] = { q: q, st: st, v: v };
  });
  const stanze = Object.keys(ultimo).map(function (sid) {
    const q = ultimo[sid].q, st = ultimo[sid].st;
    return { sid: sid, v: ultimo[sid].v, cap: Number(q[C.cap]), titolo: String(q[C.titolo]), nick: String(q[C.nick]), casa: String(q[C.casa]),
             diff: String(q[C.diff]), fedele: fedele_(st), cop: carta_(st.cop, 'scenario'), pro: carta_(st.pro, 'personaggio'),
             mis: typeof st.mis === 'string' ? st.mis.slice(0, LIMITI.missione[1]) : '',
             giocate: Number(q[C.giocate]) || 0, uscite: Number(q[C.uscite]) || 0, aiuti: Number(q[C.aiuti]) || 0, creato: Number(q[C.creato]) || 0 };
  }).sort(function (a, b) { return b.creato - a.creato; }).slice(0, 300);
  const out = { ok: true, stanze: stanze };
  try { const t = JSON.stringify(out); if (t.length < 95000) cache_().put('stanze', t, 20); } catch (e) {}
  return out;
}

/* una stanza intera, per giocarla: solo approvata e sulla revisione attuale */
function stanza_(p) {
  const sid = String(p.sid || ''), v = versione_(p.v);
  if (!RE_SID.test(sid) || !v) return { ok: false, errore: 'non trovata' };
  const r = righe_(stanzeSh_(), N_COL), i = trova_(r.valori, sid + '~' + v);
  if (i < 0) return { ok: false, errore: 'non trovata' };
  const q = r.valori[i];
  if (String(q[C.stato]) !== 'approvato' || !attuale_(decodificaStanza(String(q[C.dati])), q[C.cap])) return { ok: false, errore: 'non trovata' };
  return { ok: true, sid: sid, v: v, nick: String(q[C.nick]), casa: String(q[C.casa]), diff: String(q[C.diff]), dati: String(q[C.dati]) };
}

/* tutte le righe (bozze comprese) di chi possiede il codice: bastano a ricostruire i progetti su un dispositivo
   che non ricorda nulla. "superata": la revisione del capitolo è cambiata, la stanza va ricontrollata. */
function autore_(p) {
  const aid = aidDi(String(p.codice || ''));
  if (!aid) return { ok: false, errore: 'codice' };
  const out = [];
  righe_(stanzeSh_(), N_COL).valori.forEach(function (q) {
    if (String(q[C.aid]) !== aid) return;
    const o = voce_(q), st = decodificaStanza(o.dati);
    o.superata = !!st && typeof st === 'object' && typeof st.cap === 'number' && !attuale_(st, o.cap);
    out.push(o);
  });
  return { ok: true, stanze: out };
}

/* un premio si ritira una volta sola: lo ricorda il foglio (colonna crediti), perché il dispositivo non ricorda nulla.
   p = pubblicazione (stanza approvata) · v = versione 2 o successiva approvata · t = taratura (difficoltà dichiarata centrata:
   previsioneCentrata, la stessa regola del gioco, sui dati della riga). Solo l'autore, con il suo codice. */
function ritira_(p) {
  const aid = aidDi(String(p.codice || '')), sid = String(p.sid || ''), v = versione_(p.v), cosa = String(p.cosa || '');
  if (!aid || !RE_SID.test(sid) || !v || cosa.length !== 1 || 'pvt'.indexOf(cosa) < 0) return { ok: false, errore: 'richiesta non valida' };
  return conBlocco_(function () {
    const sh = stanzeSh_(), r = righe_(sh, N_COL), i = trova_(r.valori, sid + '~' + v);
    if (i < 0 || String(r.valori[i][C.aid]) !== aid) return { ok: false, errore: 'stanza non trovata' };
    const q = r.valori[i];
    if (String(q[C.stato]) !== 'approvato' || (cosa === 'v' && v < 2)) return { ok: true, nuovo: false };
    if (cosa === 't' && !previsioneCentrata({ giocate: Number(q[C.giocate]) || 0, uscite: Number(q[C.uscite]) || 0, aiuti: Number(q[C.aiuti]) || 0, diff: String(q[C.diff]) })) return { ok: true, nuovo: false };
    const gia = String(q[C.crediti] || '');
    if (gia.indexOf(cosa) >= 0) return { ok: true, nuovo: false };
    sh.getRange(r.prima + i, C.crediti + 1).setValue(gia + cosa);
    return { ok: true, nuovo: true };
  });
}

/* ---------- dati di gioco ----------
   entra, passo, uscita, voto arrivano come pixel GET: nessuno legge la risposta, quindi non lanciano mai errori al client e
   non scrivono altro che questi contatori. Valgono solo per una stanza approvata e sulla revisione attuale del capitolo
   (altrimenti si ignorano); ogni valore è tagliato a un intervallo fisso, così un dispositivo malevolo non sposta le cifre
   più di quanto potrebbe una giocata vera. */
const MAX_CONTEGGIO = 50;                      // errori, spinte e soluzioni che una singola richiesta può aggiungere
const conta_ = x => Math.max(0, Math.min(MAX_CONTEGGIO, parseInt(x, 10) || 0));
const indice_ = (x, n) => { const s = String(x == null ? '' : x).trim(), k = parseInt(s, 10); return String(k) === s && k >= 0 && k < n ? k : -1; };
function gioco_(p) {
  try {
    const sid = String(p.sid || ''), v = versione_(p.v), azione = String(p.action);
    if (!RE_SID.test(sid) || !v) return { ok: false };
    return conBlocco_(function () {
      const sh = stanzeSh_(), r = righe_(sh, N_COL), i = trova_(r.valori, sid + '~' + v);
      if (i < 0) return { ok: false };
      const q = r.valori[i], riga = r.prima + i;
      if (String(q[C.stato]) !== 'approvato' || !attuale_(decodificaStanza(String(q[C.dati])), q[C.cap])) return { ok: false };
      const somma = function (col, n) { sh.getRange(riga, col + 1).setValue((Number(q[col]) || 0) + n); };
      const riquadri = function () { return numeri_(q[C.riquadri], 'r', 54); };
      const scrivi = function (n) { sh.getRange(riga, C.riquadri + 1).setValue('r' + n.join('.')); };
      if (azione === 'entra') {
        somma(C.giocate, 1);
      } else if (azione === 'passo') {
        const k = indice_(p.r, 9);
        if (k < 0) return { ok: false };
        const n = riquadri();
        n[k * 6] += 1; n[k * 6 + 1] += conta_(p.e); n[k * 6 + 2] += conta_(p.s); n[k * 6 + 3] += conta_(p.l);
        scrivi(n);
      } else if (azione === 'uscita') {
        somma(C.uscite, 1);
        sh.getRange(riga, C.aiuti + 1).setValue((Number(q[C.aiuti]) || 0) + conta_(p.s) + conta_(p.l));
      } else if (azione === 'voto') {
        const col = { f: C.f, g: C.g, d: C.d }[String(p.voto)];
        if (col == null) return { ok: false };
        somma(col, 1);
        const m = indice_(p.m, 9), pensato = indice_(p.q, 9), k = indice_(p.k, 6);
        if (m >= 0 || pensato >= 0) { const n = riquadri(); if (m >= 0) n[m * 6 + 4] += 1; if (pensato >= 0) n[pensato * 6 + 5] += 1; scrivi(n); }
        if (k >= 1) { const s = numeri_(q[C.sblocchi], 's', 5); s[k - 1] += 1; sh.getRange(riga, C.sblocchi + 1).setValue('s' + s.join('.')); }
      } else return { ok: false };
      return { ok: true };
    });
  } catch (e) { return { ok: false }; }      // un pixel non deve mai produrre un errore visibile al gioco
}

/* ---------- docente ----------
   Tre difese attorno alla chiave:
   1. se è ancora quella di esempio, o è più corta di CHIAVE_MINIMA, l'area docente non si apre affatto;
   2. dopo MAX_TENTATIVI chiavi sbagliate in FINESTRA_MINUTI non se ne valutano altre fino allo scadere,
      nemmeno quella giusta (altrimenti il limite non fermerebbe chi prova a raffica);
   3. le chiavi sbagliate di oggi vengono contate e mostrate al docente.
   Apps Script non conosce l'indirizzo di chi chiama: il limite è unico per tutti, quindi qualcuno può far
   scattare il blocco apposta. Per questo dura poco e si toglie dal Foglio: menu Promessi Sposi Escape Room → Sblocca area docente. */
function uguali_(a, b) {      // confronto che impiega lo stesso tempo qualunque sia il punto in cui le due chiavi divergono
  let diverso = a.length === b.length ? 0 : 1;
  for (let i = 0; i < b.length; i++) diverso |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  return diverso === 0;
}
function proprieta_(nome, predefinito) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(nome)) || predefinito; } catch (e) { return predefinito; }
}
const oggi_ = () => Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd');
/* restituisce null se la chiave è giusta, altrimenti la risposta d'errore da mandare al client */
function docente_(p) {
  if (CHIAVE_DOCENTE === 'cambiami' || CHIAVE_DOCENTE.length < CHIAVE_MINIMA) return { ok: false, errore: 'chiave-debole', minimo: CHIAVE_MINIMA };
  return conBlocco_(function () {
    const pr = PropertiesService.getScriptProperties(), ora = Date.now(), finestra = FINESTRA_MINUTI * 60000;
    let t = proprieta_('tentativi', { n: 0, da: 0 });
    if (ora - t.da >= finestra) t = { n: 0, da: ora };
    const attesa = Math.ceil((t.da + finestra - ora) / 1000);
    if (t.n >= MAX_TENTATIVI) return { ok: false, errore: 'bloccato', attesa: attesa };
    if (uguali_(String(p.chiave == null ? '' : p.chiave), CHIAVE_DOCENTE)) {
      if (t.n) pr.setProperty('tentativi', JSON.stringify({ n: 0, da: 0 }));     // chi entra con la chiave giusta azzera il conto
      return null;
    }
    t.n++;
    pr.setProperty('tentativi', JSON.stringify(t));
    const s = proprieta_('sbagliati', { giorno: '', n: 0 }), giorno = oggi_();
    pr.setProperty('sbagliati', JSON.stringify({ giorno: giorno, n: (s.giorno === giorno ? s.n : 0) + 1 }));
    return t.n >= MAX_TENTATIVI ? { ok: false, errore: 'bloccato', attesa: attesa } : { ok: false, errore: 'chiave', rimasti: MAX_TENTATIVI - t.n };
  });
}
function sbagliatiOggi_() { const s = proprieta_('sbagliati', null); return s && s.giorno === oggi_() ? Number(s.n) || 0 : 0; }

/* Sblocco immediato dell'area docente. Dal Foglio: menu Promessi Sposi Escape Room → Sblocca area docente.
   In alternativa, dall'editor di Apps Script: scegliere questa funzione ed Esegui. */
function sbloccaAreaDocente() {
  PropertiesService.getScriptProperties().setProperty('tentativi', JSON.stringify({ n: 0, da: 0 }));
  try { SpreadsheetApp.getActiveSpreadsheet().toast('Area docente sbloccata.', 'Promessi Sposi Escape Room'); } catch (e) {}
}
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Promessi Sposi Escape Room').addItem('Sblocca area docente', 'sbloccaAreaDocente')
    .addSeparator().addItem('Attiva gli avvisi via mail', 'attivaAvvisi').addItem('Disattiva gli avvisi via mail', 'disattivaAvvisi').addToUi();
}

/* tutte le stanze inviate (le bozze sono private: le vede solo chi ha il codice). Per quelle non ancora in bacheca
   il controllo si rifà adesso: vale anche per le righe scritte da una versione precedente dello script e per le
   stanze nate su una revisione del capitolo che nel frattempo è cambiata. */
function coda_(p) {
  const no = docente_(p);
  if (no) return no;
  const stanze = righe_(stanzeSh_(), N_COL, 600).valori.filter(function (q) { return String(q[C.stato]) !== 'bozza'; })
    .map(function (q) { const o = voce_(q); o.aid = String(q[C.aid]); return o; }).sort(function (a, b) { return b.creato - a.creato; });
  let fatti = 0;
  stanze.forEach(function (o) { if (o.stato !== 'approvato' && fatti < MAX_CONTROLLI_CODA) { o.verifica = controlla_(o.dati, o.scia, o.cap); fatti++; } });
  return { ok: true, stanze: stanze, sbagliati: sbagliatiOggi_(), controllo: true };
}

function modera_(p) {
  const no = docente_(p);
  if (no) return no;
  const sid = String(p.sid || ''), v = versione_(p.v), stato = String(p.stato || '');
  if (!RE_SID.test(sid) || !v || STATI_DOCENTE.indexOf(stato) < 0) return { ok: false, errore: 'richiesta non valida' };
  let rivedere = NIENTE_DA_RIVEDERE, nota = '';
  if (stato === 'rivedere') {      // rimandare vuol dire dire all'autore dove e perché
    rivedere = String(p.rivedere || '');
    if (!/^[01]{9}$/.test(rivedere) || rivedere.indexOf('1') < 0) return { ok: false, errore: 'rivedere', motivo: 'tocca almeno un riquadro da rivedere' };
    nota = testo_(p.nota, 1000);
    if (nota.length < 3 || nota.length > 200) return { ok: false, errore: 'nota', motivo: 'la nota deve avere da 3 a 200 caratteri' };
  }
  const esito = conBlocco_(function () {
    const sh = stanzeSh_(), r = righe_(sh, N_COL), i = trova_(r.valori, sid + '~' + v);
    if (i < 0) return { ok: false, errore: 'stanza non trovata' };
    const q = r.valori[i];
    if (String(q[C.stato]) === 'bozza') return { ok: false, errore: 'bozza' };      // non ancora inviata dall'autore
    if (stato === 'approvato' || stato === 'rivedere') {
      // si decide solo su una stanza in coda, e solo sulla versione che il docente ha letto (salvato della coda)
      if (String(q[C.stato]) !== 'attesa') return { ok: false, errore: 'stato', motivo: 'la stanza non è in attesa: ricarica la coda' };
      if (String(Number(q[C.salvato]) || 0) !== String(p.salvato == null ? '' : p.salvato).trim()) return { ok: false, errore: 'cambiata', motivo: 'la stanza è cambiata da quando hai aperto la coda: ricaricala' };
    }
    if (stato === 'approvato') {      // in bacheca entra solo ciò che supera il controllo, qualunque cosa ci sia nel foglio
      const esame = controlla_(q[C.dati], q[C.scia], q[C.cap]);
      if (!esame.ok) return { ok: false, errore: 'controllo', motivo: esame.motivo };
    }
    sh.getRange(r.prima + i, C.stato + 1).setValue(stato);
    if (stato === 'rivedere' || stato === 'approvato') {      // approvata: la nota del rimando non serve più
      sh.getRange(r.prima + i, C.nota + 1).setValue(nota);
      sh.getRange(r.prima + i, C.rivedere + 1).setValue(rivedere);
    }
    return { ok: true };
  });
  dimentica_();
  return esito;
}

/* ---------- avvisi via mail ----------
   Quando una stanza entra in attesa, invia_ ne segna la chiave nella proprietà "avvisi". Un attivatore a tempo
   chiama controllaAvvisi ogni AVVISI_OGNI_MINUTI: se c'è qualcosa di segnato e quelle stanze aspettano ancora, parte
   UNA mail con tutta la coda (le nuove in testa). Chi sta già approvando dal vivo non riceve nulla.
   Non servono password: la mail la spedisce lo script, che gira con l'account del proprietario del foglio.

   COME SI ATTIVA (una volta sola): nell'editor scegliere la funzione attivaAvvisi → Esegui; oppure, dal Foglio
   ricaricato, menu Promessi Sposi Escape Room → Attiva gli avvisi via mail. Google chiede il permesso di inviare mail e di
   gestire gli attivatori, poi arriva una mail di prova. Meglio farlo PRIMA di pubblicare la Nuova versione:
   lo script distribuito ha bisogno di quel permesso anche per rispondere al gioco.
   DESTINATARIO: l'account proprietario del foglio, oppure MAIL_AVVISI se compilato. Si decide quando si esegue
   attivaAvvisi e resta memorizzato anche reincollando lo script.
   PER SMETTERE: disattivaAvvisi, dall'editor o dallo stesso menu.
   NELLA MAIL: titolo, capitolo, protagonista, missione, nickname di fantasia, Casata, difficoltà, versione e il link all'area
   docente (INDIRIZZO_GIOCO + /?docente=1). Mai la chiave docente, mai i codici personali o le firme. */
const RE_MAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/;
const MAX_SEGNATI = 200;                  // chiavi tenute nella proprietà "avvisi" (un valore non può superare 9 KB)
const MAX_RIGHE_MAIL = 20;                // stanze elencate per gruppo: oltre, "e altre N"

function elenco_(nome) { const v = proprieta_(nome, []); return Array.isArray(v) ? v : []; }
/* segna che una stanza è entrata in attesa: lo leggerà controllaAvvisi. La chiama invia_, dentro il blocco */
function daAvvisare_(chiave) {
  try {
    const segnati = elenco_('avvisi');
    if (segnati.indexOf(chiave) >= 0) return;
    segnati.push(chiave);
    PropertiesService.getScriptProperties().setProperty('avvisi', JSON.stringify(segnati.slice(-MAX_SEGNATI)));
  } catch (e) {}      // un avviso mancato non deve far fallire l'invio
}
function inAttesa_() {
  return righe_(stanzeSh_(), N_COL).valori.filter(function (q) { return String(q[C.stato]) === 'attesa'; })
    .map(voce_).sort(function (a, b) { return b.creato - a.creato; });
}
function attivatoriAvvisi_() { return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'controllaAvvisi'; }); }
function avvisiAttivi_() { try { return attivatoriAvvisi_().length > 0; } catch (e) { return false; } }
function destinatario_() {
  const scritto = String(PropertiesService.getScriptProperties().getProperty('avvisiA') || '');
  return RE_MAIL.test(scritto) ? scritto : Session.getEffectiveUser().getEmail();
}
const ogniQuanto_ = () => AVVISI_OGNI_MINUTI === 1 ? 'ogni minuto' : 'ogni ' + AVVISI_OGNI_MINUTI + ' minuti';
const quante_ = n => n === 1 ? '1 stanza' : n + ' stanze';

/* La chiama l'attivatore a tempo. Si può anche eseguire a mano dall'editor: restituisce (e scrive nel registro) che cosa ha fatto */
function controllaAvvisi() {
  const segnati = elenco_('avvisi');
  if (!segnati.length) return 'niente di nuovo';
  const pr = PropertiesService.getScriptProperties(), giorno = oggi_();
  let conto = proprieta_('avvisiSpediti', { giorno: '', n: 0 });
  if (conto.giorno !== giorno) conto = { giorno: giorno, n: 0 };
  // oltre il tetto non si spedisce e non si cancella nulla: le stanze restano segnate per il primo giro di domani
  if (conto.n >= MAX_AVVISI_AL_GIORNO || MailApp.getRemainingDailyQuota() < 1) return detto_('limite di mail di oggi raggiunto: se ne riparla domani');
  const coda = inAttesa_(), nuove = coda.filter(function (o) { return segnati.indexOf(o.sid + '~' + o.v) >= 0; });
  let esito = 'le stanze segnate non aspettano più (approvate o rimandate): nessuna mail';
  if (nuove.length) {
    const vecchie = coda.filter(function (o) { return nuove.indexOf(o) < 0; });
    spedisci_(destinatario_(), mailAvviso_(nuove, vecchie, conto.n + 1 >= MAX_AVVISI_AL_GIORNO));      // se non parte, l'errore esce qui e nulla viene cancellato
    pr.setProperty('avvisiSpediti', JSON.stringify({ giorno: giorno, n: conto.n + 1 }));
    esito = 'mail spedita: ' + nuove.length + ' nuove, ' + coda.length + ' in attesa';
  }
  // si tolgono solo le chiavi lette all'inizio: una stanza arrivata mentre la mail partiva resta segnata per il giro dopo
  conBlocco_(function () {
    pr.setProperty('avvisi', JSON.stringify(elenco_('avvisi').filter(function (k) { return segnati.indexOf(k) < 0; })));
  });
  return detto_(esito);
}

/* Da eseguire una volta (editor, oppure menu del Foglio): chiede i permessi, manda una mail di prova
   e accende l'attivatore. Rieseguirla non crea doppioni: serve anche per cambiare destinatario o cadenza. */
function attivaAvvisi() {
  if ([1, 5, 10, 15, 30].indexOf(AVVISI_OGNI_MINUTI) < 0) throw new Error('AVVISI_OGNI_MINUTI deve valere 1, 5, 10, 15 oppure 30: ora vale ' + AVVISI_OGNI_MINUTI);
  const scelto = String(MAIL_AVVISI || '').trim();
  if (scelto && !RE_MAIL.test(scelto)) throw new Error('MAIL_AVVISI non è un indirizzo valido: ' + scelto);
  const a = scelto || Session.getEffectiveUser().getEmail();
  if (!RE_MAIL.test(a)) throw new Error('Non riesco a leggere l\'indirizzo del proprietario del foglio: scrivilo in MAIL_AVVISI');
  // prima la mail di prova: se non parte, non resta acceso un attivatore che non può avvisare nessuno
  spedisci_(a, mailDiProva_(inAttesa_()));
  PropertiesService.getScriptProperties().setProperty('avvisiA', a);
  attivatoriAvvisi_().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('controllaAvvisi').timeBased().everyMinutes(AVVISI_OGNI_MINUTI).create();
  return detto_('Avvisi attivi: scrivo a ' + a + ' quando una stanza aspetta l\'approvazione (controllo ' + ogniQuanto_() + '). Ti ho appena mandato una mail di prova.', true);
}
function disattivaAvvisi() {
  const quantiErano = attivatoriAvvisi_().map(function (t) { ScriptApp.deleteTrigger(t); }).length;
  return detto_(quantiErano ? 'Avvisi via mail disattivati.' : 'Gli avvisi via mail non erano attivi.', true);
}
function detto_(testo, ancheNelFoglio) {
  if (ancheNelFoglio) try { SpreadsheetApp.getActiveSpreadsheet().toast(testo, 'Promessi Sposi Escape Room', 12); } catch (e) {}
  try { Logger.log(testo); } catch (e) {}
  return testo;
}

/* ---- testo delle mail: una versione semplice e una in HTML, con gli stessi contenuti ---- */
function spedisci_(a, m) { MailApp.sendEmail({ to: a, subject: m.oggetto, body: m.testo, htmlBody: m.html, name: 'Promessi Sposi Escape Room' }); }
const html_ = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const conMaiuscola_ = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
function mailAvviso_(nuove, vecchie, ultimoDiOggi) {
  const n = nuove.length + vecchie.length;
  return mail_('Promessi Sposi Escape Room: ' + quante_(n) + ' in attesa di approvazione',
    n === 1 ? 'C\'è 1 stanza in attesa di approvazione.' : 'Ci sono ' + n + ' stanze in attesa di approvazione.',
    [{ titolo: vecchie.length ? 'Nuove' : '', voci: nuove }, { titolo: 'Già in coda', voci: vecchie }],
    ['Per leggerle e pubblicarle apri l\'area docente del gioco (il link qui sotto) e inserisci la tua chiave.']
      .concat(ultimoDiOggi ? ['Questo è l\'ultimo avviso di oggi (il tetto è ' + MAX_AVVISI_AL_GIORNO + ' al giorno): le stanze che arrivano da adesso le trovi nell\'avviso di domani.'] : []));
}
function mailDiProva_(coda) {
  return mail_('Promessi Sposi Escape Room: avvisi via mail attivi', 'Gli avvisi via mail sono attivi.',
    [{ titolo: 'In attesa adesso', voci: coda }],
    ['Da adesso ricevi una mail a questo indirizzo quando una stanza aspetta la tua approvazione. Il foglio controlla ' + ogniQuanto_() + ' e raggruppa in una sola mail le stanze arrivate nel frattempo.',
     coda.length ? 'Per approvare quelle elencate qui sopra: area docente del gioco, con la tua chiave.' : 'In questo momento nessuna stanza aspetta l\'approvazione.']);
}
/* capitolo in numeri romani (1-38) */
function romano_(n) {
  const T = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  T.forEach(function (t) { while (n >= t[0]) { out += t[1]; n -= t[0]; } });
  return out;
}
/* di una stanza in coda, per la mail: capitolo, protagonista e missione (dalla stanza decodificata: nessun dato personale) */
function dettagliMail_(o) {
  const st = decodificaStanza(o.dati), ok = !!st && typeof st === 'object' && !Array.isArray(st);
  return { capitolo: 'capitolo ' + (o.cap >= 1 ? romano_(o.cap) : o.cap),
           protagonista: ok ? nomeCarta_(st.pro) : '', missione: ok && typeof st.mis === 'string' ? testo_(st.mis, LIMITI.missione[1]) : '' };
}
/* una stanza nella mail: titolo in grassetto, poi righe di dettaglio. Mai la chiave docente, mai codici o firme degli autori */
function voceMail_(o) {
  const d = dettagliMail_(o);
  return { titolo: '«' + o.titolo + '»', righe: [
    d.capitolo + (d.protagonista ? ' · protagonista: ' + d.protagonista : ''),
    d.missione ? 'missione: ' + d.missione : '',
    'di ' + o.nick + ' · Casata ' + conMaiuscola_(o.casa) + ' · difficoltà ' + o.diff + ' · versione ' + o.v ].filter(Boolean) };
}
const linkDocente_ = () => INDIRIZZO_GIOCO ? INDIRIZZO_GIOCO.replace(/\/+$/, '') + '/?docente=1' : '';
/* gruppi = [{ titolo, voci }]: i gruppi vuoti si saltano; paragrafi = righe di testo sotto l'elenco */
function mail_(oggetto, apertura, gruppi, paragrafi) {
  const piede = 'Avviso automatico del foglio Promessi Sposi Escape Room: al massimo una mail ' + ogniQuanto_() + ' e ' + MAX_AVVISI_AL_GIORNO + ' al giorno. ' +
                'Per non riceverne più: nel Foglio, menu Promessi Sposi Escape Room → Disattiva gli avvisi via mail.';
  const testo = [apertura], html = [], link = linkDocente_();
  gruppi.forEach(function (g) {
    if (!g.voci.length) return;
    const mostrate = g.voci.slice(0, MAX_RIGHE_MAIL), altre = g.voci.length - mostrate.length, voci = mostrate.map(voceMail_);
    const coda = altre > 0 ? '… e ' + (altre === 1 ? 'un\'altra' : 'altre ' + altre) : '';
    testo.push((g.titolo ? g.titolo.toUpperCase() + '\n' : '') + voci.map(function (v) { return '- ' + v.titolo + '\n  ' + v.righe.join('\n  '); }).join('\n') + (coda ? '\n' + coda : ''));
    if (g.titolo) html.push('<p style="margin:16px 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#82623E">' + html_(g.titolo) + '</p>');
    html.push('<ul style="margin:0 0 4px;padding-left:20px">' + voci.map(function (v) {
      return '<li style="margin-bottom:8px"><b>' + html_(v.titolo) + '</b>' + v.righe.map(function (r) { return '<br>' + html_(r); }).join('') + '</li>'; }).join('') + '</ul>' +
      (coda ? '<p style="margin:0 0 4px 20px;color:#82623E">' + html_(coda) + '</p>' : ''));
  });
  const pulsante = link ? '<p style="margin:18px 0"><a href="' + html_(link) + '" style="display:inline-block;background:#3A2412;color:#FAF1DC;text-decoration:none;font-weight:bold;padding:10px 18px;border-radius:8px">Apri l\'area docente</a>' +
          '<span style="display:block;margin-top:6px;font-size:12px;color:#82623E">' + html_(link) + '</span></p>' : '';
  return {
    oggetto: oggetto,
    testo: testo.concat(paragrafi, link ? ['Area docente: ' + link] : [], ['--\n' + piede]).join('\n\n'),
    html: '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#3A2412;max-width:560px">' +
          '<p style="margin:0 0 4px;font-size:13px;font-weight:bold;letter-spacing:.08em;color:#82623E">PROMESSI SPOSI ESCAPE ROOM</p>' +
          '<p style="margin:0 0 12px;font-size:18px;font-weight:bold">' + html_(apertura) + '</p>' + html.join('') +
          paragrafi.map(function (p) { return '<p style="margin:14px 0 0">' + html_(p) + '</p>'; }).join('') + pulsante +
          '<p style="margin:0;padding-top:10px;border-top:1px solid #C8B79A;font-size:12px;color:#82623E">' + html_(piede) + '</p></div>',
  };
}

/*REGOLE-COPIA-INIZIO — copia di index.html generata da strumenti/sincronizza-script.js: non modificare a mano */
/* le leve che le regole leggono (da CONFIG di index.html) */
const LIMITI = {"indiziMin":9,"indiziMax":18,"perRiquadro":[1,3],"frammento":80,"consegna":120,"spinta":100,"cartellino":24,"carte":[3,5],"codice":[2,4],"parola":[2,16],"tipoMax":3,"passoMax":600,"titolo":[3,32],"raggio":[30,150],"missione":[10,140],"estratto":[80,900],"dati":9000,"richiesta":10500};
const TOLLERANZA_PUNTO = 20;
const FASCE = [3,8];
const CONFIG = { LIMITI: LIMITI, TOLLERANZA_PUNTO: TOLLERANZA_PUNTO, FASCE: FASCE };
/* per capitolo: revisione e lunghezze dei capoversi (da CAPITOLI di index.html) */
const CAPITOLI = {
  1: { rev: 1, capoversi: [3990,3136,288,1435,642,1795,607,1488,487,2139,127,210,320,132,254,179,57,233,267,254,359,20,20,214,791,4167,1435,2099,1897,3106,441,39,91,96,86,96,77,197,149,263,89,10,10,103,23,296,680,102,46,77,195,62,19,328,175,329,16,124,55,117,258,115,50,328] },
  2: { rev: 1, capoversi: [2051,524,65,1566,166,31,63,130,27,44,91,24,17,27,44,329,91,84,237,353,102,51,38,112,57,89,77,11,250,95,74,14,216,59,223,36,35,41,52,89,139,31,111,13,151,541,26,28,25,164,43,19,274,1198,78,46,186,57,173,45,182,188,124,296,152,667,50,162,339,134,77,157,52,19,19,50,18,44,58,15,169,84,87,129,183,363,66,1241,218,325,83,81,286,158,1253,2959,621,342,1560,188,99,219,38,49,20,122,68,247,423,140,217] },
  3: { rev: 1, capoversi: [591,73,78,875,119,456,146,429,179,44,675,156,223,163,46,183,155,152,797,35,618,1224,1705,40,229,50,89,131,114,543,149,356,29,48,192,611,368,29,377,48,957,568,858,388,935,92,1954,800,152,580,447,13,227,275,566,1219,39,72,358,187,217,236,115,179,40,1745,780,782,89,10,99,1530,74,310,258,189,631,219,122,119,91,52,76,257] },
  4: { rev: 1, capoversi: [2330,235,921,373,2341,2841,1877,55,32,65,323,89,29,208,91,76,91,110,1152,469,624,1671,40,530,1111,1593,2039,1079,699,912,1742,138,392,1449,1364,578,1429,135,567,260] },
  5: { rev: 1, capoversi: [977,57,337,1817,464,65,35,30,159,163,198,612,805,54,98,14,107,564,1333,1409,507,16,10,25,851,383,1810,333,80,747,351,466,100,193,272,100,217,59,340,77,137,305,455,394,39,25,124,31,12,644,277,112,115,99,121,62,121,57,117,152,226,66,37,248,249,546,133,162,780,110,270,179,169,337,198,995,1279,574,163,108,33,38,80,120,139,251,47,534,430,69,42,41,208,47,67,586,805] },
  6: { rev: 1, capoversi: [229,1039,253,942,225,532,373,238,293,488,138,181,153,640,24,360,27,590,195,188,642,488,1642,334,25,98,22,242,210,79,444,465,1044,532,461,149,544,32,78,109,266,42,517,27,549,498,90,186,161,124,135,99,48,103,86,294,64,273,53,301,155,378,229,186,189,419,1637,495,354,93,112,112,103,15,32,549,79,9,50,43,325,37,16,40,17,18,41,109,91,77,11,7,15,9,59,128,66,168,86,157,250,207,260,68,31,198,47,206,84,115,81,632,368] },
  7: { rev: 1, capoversi: [319,162,585,267,254,61,136,66,1465,369,160,132,191,26,35,126,81,60,152,79,227,305,406,144,519,104,194,123,98,17,22,62,605,164,99,147,85,47,38,48,182,247,611,114,304,17,77,599,117,265,177,151,31,74,407,1571,278,1194,975,43,100,1808,150,34,90,29,139,11,83,31,793,134,46,342,1384,142,95,165,98,137,132,41,655,17,1179,523,1639,394,339,1880,145,56,21,578,294,80,87,344,218,647,365,335,1337,252,931,1452,646,178,184,262,65,228,435] },
  8: { rev: 1, capoversi: [465,930,58,68,131,174,70,122,99,307,54,52,50,115,293,923,42,48,466,489,89,117,77,18,140,36,17,119,162,57,357,71,114,221,1571,1845,567,835,605,497,7327,1636,61,61,65,65,176,524,389,212,235,36,77,268,668,716,57,510,64,367,119,57,55,840,161,229,2860,2873,281,1829,691,1598,218,331,955,313,150,1888,1221,1185,183] },
  9: { rev: 1, capoversi: [803,1511,471,1409,446,654,343,344,344,970,4272,280,430,335,40,460,177,136,295,444,1401,244,286,616,893,325,1060,534,2573,493,7212,3070,2450,2275,637,493,404,3200,1072] },
  10: { rev: 1, capoversi: [545,354,1321,122,789,394,690,717,285,37,43,40,191,118,297,1016,1191,562,326,263,84,456,854,1386,970,477,282,881,2268,2390,111,81,30,255,249,748,1610,1325,2459,563,309,30,424,511,75,110,63,256,225,83,1287,522,1178,1228,1371,526,1467,654,1612,773,1417,415,2204,1837,263,1137] },
  11: { rev: 1, capoversi: [1987,267,445,206,376,280,473,38,945,625,222,250,575,68,562,21,59,23,353,1031,411,286,174,67,719,216,3343,3428,147,2020,582,42,32,39,7,169,9,566,226,45,9,175,518,1178,1503,929,2154,28,111,4681,1625,107,67,448,128,203,78,1238,665,93,61,64,20,36,858] },
  12: { rev: 1, capoversi: [1743,2188,720,2537,737,1412,1910,614,234,362,291,543,875,227,461,745,475,534,1142,918,471,227,449,209,246,123,294,121,38,43,522,283,197,336,129,1495,320,686,1092,589,729,1193] },
  13: { rev: 1, capoversi: [1165,66,1022,1532,1815,393,431,437,304,1176,369,409,237,459,3959,1585,210,43,28,187,251,1405,94,253,391,483,1192,2278,860,657,468,834,264,193,64,406,242,569,564,1292,415,647,408,1006,116,110,171] },
  14: { rev: 1, capoversi: [2139,2140,29,1081,2090,808,134,248,60,135,298,46,31,34,100,245,89,387,132,1874,51,681,49,43,27,196,226,110,49,17,219,145,496,103,71,139,182,192,271,63,305,243,224,472,909,549,159,87,328,187,217,314,477,112,34,162,59,186,587,1023,693,148,109,32,786,237,65,119,70,102,138,123,137,256,863,43,94,1176,988,256,195,612,55,78,1016,1500] },
  15: { rev: 1, capoversi: [908,538,787,861,50,209,133,108,529,62,134,119,104,170,123,902,670,100,565,434,613,1826,67,2233,127,122,69,78,24,160,158,136,54,194,262,152,299,101,21,50,12,19,202,35,15,112,59,69,70,63,90,61,58,49,45,157,87,33,122,601,165,116,109,84,75,104,26,58,67,111,81,34,41,38,35,126,71,43,425,2177,526,171,58,1692,173,258,113,154,508,1151,406,186,1509,551,1791,389,559,307,594,986,281] },
  16: { rev: 1, capoversi: [3840,43,47,79,303,596,872,629,1694,450,496,906,1030,282,48,112,128,156,103,372,994,535,136,547,59,30,226,79,50,31,323,149,123,179,135,38,25,67,44,109,24,92,225,319,168,556,133,68,75,264,245,531,14,27,37,45,204,76,468,13,144,29,36,40,477,48,358,1271,42,266,19,607,17,443,15,106,20,1060,11,91,23,157,12,140,259,18,305,31,40,77,771,83,116,17,331,6,1154,19,1072,507,204,37,220,432] },
  17: { rev: 1, capoversi: [1916,263,1706,755,1226,398,787,2269,754,1265,906,425,1738,664,645,2023,174,996,44,33,21,62,530,694,572,406,637,285,694,582,172,2069,280,31,528,164,706,26,372,35,26,86,159,45,140,100,1861,19,22,20,195,57,360,172,234,173,282,42,83,264] },
  18: { rev: 1, capoversi: [2802,1808,2936,681,712,809,360,551,171,376,1147,1611,878,529,1261,446,43,38,31,28,85,15,11,4,11,21,117,59,45,63,104,32,359,33,12,133,744,157,542,351,32,56,200,152,1913,340,36,146,19,103,213,176,46,292,213,134,168,370,20,211,53,68,13,278,44,463,88,565,15,57,331,773,46,248,35,616,84,571,350,207] },
  19: { rev: 1, capoversi: [2072,555,866,1230,546,32,600,250,230,571,198,425,296,92,192,121,184,57,249,307,59,87,304,609,951,757,338,198,552,11,869,261,143,736,697,204,677,123,52,47,200,144,193,165,283,696,905,1572,1965,582,820,3408,1920,187] },
  20: { rev: 1, capoversi: [867,1305,618,1444,607,577,1014,3425,768,476,765,581,458,423,815,225,86,132,324,199,364,1060,58,580,513,1153,204,68,187,527,72,715,114,211,65,20,111,29,41,86,783,15,78,111,945,889,89,478,2291,54,157,493,23,46,20,305,424] },
  21: { rev: 1, capoversi: [492,374,217,745,124,254,215,313,320,31,204,9,163,31,86,63,152,66,173,425,230,989,305,130,8,7,295,120,146,314,169,235,144,93,201,37,176,272,790,190,436,141,295,15,30,129,107,225,278,131,303,69,1029,97,567,109,79,36,1043,274,134,120,121,27,255,3353,681,1043,1217,1230,177,2789,2848,1040] },
  22: { rev: 1, capoversi: [1102,779,93,99,321,91,242,410,288,969,714,820,1370,2041,1607,563,5143,912,1766,1304,1550,646,957,477,672,515] },
  23: { rev: 1, capoversi: [224,62,30,287,113,128,97,309,45,139,329,94,732,212,830,786,486,180,151,62,556,343,154,84,65,333,141,1995,478,312,162,248,259,1068,397,202,244,337,298,36,627,55,79,489,142,59,22,55,414,924,377,414,472,55,83,33,16,377,38,62,202,1488,197,222,567,628,98,809,718,1992,104,85,646,198,463,130,132,121,946,951,3618,1112,893,493,1234,520] },
  24: { rev: 1, capoversi: [645,122,76,85,114,422,606,298,163,180,39,286,155,804,133,367,67,491,546,517,124,100,78,471,30,260,51,193,65,225,162,418,69,57,510,275,497,40,39,41,35,91,123,1685,731,3349,311,424,227,912,994,1786,1523,340,241,307,128,34,21,713,90,66,295,49,41,62,496,99,766,593,606,328,66,890,1166,494,564,569,130,164,308,1180,24,49,222,191,404,319,238,59,420,841,162,608,582,482,78,106,898,72,212,184,64,202,206,220,77,187,81,224,418,234,1097,80,679,81,183,147,29,115,92,156,115,830,363,134,1401,2154,1051,865,963,628] },
  25: { rev: 1, capoversi: [322,1417,515,1542,1273,620,1310,647,122,195,214,534,154,1845,299,434,1388,936,881,1810,543,645,740,384,340,563,986,319,164,445,453,185,256,245,445,53,199,88,129,81,111,1533,630,541,401,103,1909,32] },
  26: { rev: 1, capoversi: [673,928,715,445,1286,615,1074,219,203,223,412,1191,328,442,228,1529,1146,542,133,1039,53,737,685,1114,889,229,242,128,1469,175,101,51,130,19,49,13,357,739,513,111,90,45,301,197,199,1059,86,622,369,239,77,453,406,236,924,550,579,1252,454,463,411,767] },
  27: { rev: 1, capoversi: [649,1812,134,733,1454,1979,1273,1242,187,2251,954,401,416,1187,109,1675,43,650,1643,1043,1541,776,1391,1489,1146,1008,2213,1329,888,1060,187] },
  28: { rev: 1, capoversi: [2223,717,706,294,631,1849,497,1569,1707,781,2264,559,1201,737,119,1322,1506,260,1010,617,1066,1609,938,645,461,655,391,1550,717,1215,2108,744,356,191,1677,83,744,1441,745,2043,172,270,1992,326,1314,612,186] },
  29: { rev: 1, capoversi: [67,3955,484,161,45,14,85,7,90,400,18,115,114,2081,46,105,10,447,39,96,38,231,223,180,567,329,869,219,11,258,152,486,497,334,59,133,98,229,182,103,64,53,16,62,46,45,340,192,197,323,664,137,57,201,173,145,87,162,174,171,270,334,94,152,423,120,308,3099,1920,182,1086,1047,1765,211,229,1003] },
  30: { rev: 1, capoversi: [647,111,556,181,446,76,200,769,266,573,289,884,220,41,189,90,473,61,280,176,280,32,124,25,221,125,335,62,189,145,214,80,201,857,1288,578,364,618,1127,4129,384,255,462,151,869,178,496,1411,965,547,195,145,97,407,465,154] },
  31: { rev: 1, capoversi: [853,2806,1043,529,664,1283,220,919,804,1182,375,409,400,601,1119,415,473,380,1094,382,997,352,1261,954,2112,2216,1981,885,1733,1639,1967,1357,911,1521,542,569,157] },
  32: { rev: 1, capoversi: [2911,192,525,1951,196,736,891,640,1259,659,1537,786,452,1745,1018,1987,1098,1207,967,557,1495,3781,1369,1587,397,1396,262,1084,443,1210,830,1283,204,1607] },
  33: { rev: 1, capoversi: [576,585,321,126,399,116,677,3097,620,97,14,29,16,27,10,18,19,85,89,87,76,42,18,233,51,86,161,38,1077,581,158,503,197,311,55,224,227,768,348,704,687,879,181,2061,33,217,58,86,178,77,200,63,170,50,27,1013,1121,1035,981,353,692,61,43,26,77,58,643,421,39,48,107,19,59,8,160,50,36,92,54,30,113,123,548,28,15,64,88,26,105,17,93,94,142,20,61,56,287,150,16,37,325,185,51,112,35,66,198,306,337,3201,1533,77,60,46,253,455,649,1766,398,911,802,1118] },
  34: { rev: 1, capoversi: [687,973,490,2088,1296,295,1239,627,1157,150,402,306,97,201,186,43,1091,1030,270,897,799,1459,98,2592,2718,602,261,882,294,1460,530,654,549,132,326,1680,718,388,179,143,73,48,44,52,30,63,41,143,1048,248,638,1099,1085,251,147,327,413,128,133,92,441,256,122,136,43,253,509,384,731,789,838,86,488,1258,598,311] },
  35: { rev: 1, capoversi: [923,547,1234,1919,1117,1790,206,1177,597,366,258,78,28,410,77,61,21,47,15,86,180,42,25,127,40,32,434,193,90,378,135,239,442,410,89,77,55,220,95,31,204,225,1080,528,66,78,19,1241,237,106,476,90,312,1215,90,106,598,82,116,148,14,32,23,150,40,1162,228,21,73,163,20,197,145,165,782,444,715,86,188,220,136] },
  36: { rev: 1, capoversi: [636,782,304,645,2089,252,841,1039,483,2023,936,1158,340,479,661,464,107,118,23,36,149,81,205,67,171,61,132,251,57,138,183,91,53,96,486,187,63,118,736,178,73,28,33,6,8,28,99,79,248,91,150,33,84,24,430,48,455,292,96,33,25,552,274,293,103,204,339,1156,308,428,223,96,419,1993,530,47,23,15,27,29,94,11,523,32,40,72,40,51,566,31,732,93,162,117,77,242,36,61,91,71,64,211,16,225,126,98,256,235,19,305,358,628,91,439,179,1171,26,642,307,111,61,396,476,114,332,185,90,56,28,139,85,113,242,449,298,47,453] },
  37: { rev: 1, capoversi: [748,578,2120,519,835,478,600,1241,457,58,40,7,136,23,15,137,913,147,102,224,228,615,814,517,272,69,15,488,27,223,175,1283,296,119,264,1263,337,198,861,207,801,1185,663,259,918,939,171,515,294,1649,52,402,762,898,192,74] },
  38: { rev: 1, capoversi: [163,840,116,153,554,537,659,284,440,592,570,194,187,135,1565,253,71,375,159,26,9,379,185,952,44,784,64,73,37,92,380,794,32,1106,88,109,48,72,48,548,80,221,543,958,332,64,34,302,102,16,59,378,1432,271,1290,47,137,72,209,992,269,198,467,621,250,565,760,578,1193,215,953,226,671,1014,1342,386,1180,528,671,510,502,494,200] },
};
/* per carta: il tipo, e il nome dei personaggi (da REPERTORIO di index.html) */
const REPERTORIO = {
  pp1: { tipo: 'personaggio', nome: "Renzo Tramaglino" }, pp2: { tipo: 'personaggio', nome: "Lucia Mondella" }, pp3: { tipo: 'personaggio', nome: "Don Abbondio" }, pp4: { tipo: 'personaggio', nome: "Fra Cristoforo" }, pp5: { tipo: 'personaggio', nome: "Don Rodrigo" }, pp6: { tipo: 'personaggio', nome: "Agnese" },
  pp7: { tipo: 'personaggio', nome: "L’Innominato" }, pp8: { tipo: 'personaggio', nome: "Cardinale Federigo Borromeo" }, pp9: { tipo: 'personaggio', nome: "La Monaca di Monza (Gertrude)" }, ps1: { tipo: 'personaggio', nome: "I Bravi (il Griso e Nibbio)" }, ps2: { tipo: 'personaggio', nome: "Perpetua" }, ps3: { tipo: 'personaggio', nome: "Azzecca-garbugli" },
  ps4: { tipo: 'personaggio', nome: "Il Conte Attilio" }, ps5: { tipo: 'personaggio', nome: "Egidio" }, ps6: { tipo: 'personaggio', nome: "Il sarto del villaggio" }, ps7: { tipo: 'personaggio', nome: "Tonio" }, ps8: { tipo: 'personaggio', nome: "Il dottore Tadino" }, ps9: { tipo: 'personaggio', nome: "Il Griso nella peste" },
  ap1: { tipo: 'personaggio', nome: "Il Padre Provinciale" }, ap2: { tipo: 'personaggio', nome: "Il Conte Zio" }, ap3: { tipo: 'personaggio', nome: "Il Podestà di Lecco" }, ap4: { tipo: 'personaggio', nome: "La vecchia del castello" }, ap5: { tipo: 'personaggio', nome: "Bortolo Tramaglino" }, ap6: { tipo: 'personaggio', nome: "La mercantessa" },
  ap7: { tipo: 'personaggio', nome: "Il vecchio servitore" }, ap8: { tipo: 'personaggio', nome: "Il monatto" }, ap9: { tipo: 'personaggio', nome: "Don Ferrante e Donna Prassede" }, a11: { tipo: 'luogo' }, a12: { tipo: 'luogo' }, a13: { tipo: 'luogo' },
  a14: { tipo: 'luogo' }, a15: { tipo: 'luogo' }, a16: { tipo: 'luogo' }, a17: { tipo: 'luogo' }, a18: { tipo: 'luogo' }, a19: { tipo: 'luogo' },
  a21: { tipo: 'luogo' }, a22: { tipo: 'luogo' }, a23: { tipo: 'luogo' }, a24: { tipo: 'luogo' }, a25: { tipo: 'luogo' }, a26: { tipo: 'luogo' },
  a27: { tipo: 'luogo' }, a28: { tipo: 'luogo' }, a29: { tipo: 'luogo' }, a31: { tipo: 'luogo' }, a32: { tipo: 'luogo' }, a33: { tipo: 'luogo' },
  a34: { tipo: 'luogo' }, a35: { tipo: 'luogo' }, a36: { tipo: 'luogo' }, a37: { tipo: 'luogo' }, a38: { tipo: 'luogo' }, a39: { tipo: 'luogo' },
  s11: { tipo: 'scenario' }, s12: { tipo: 'scenario' }, s13: { tipo: 'scenario' }, s14: { tipo: 'scenario' }, s15: { tipo: 'scenario' }, s16: { tipo: 'scenario' },
  s17: { tipo: 'scenario' }, s18: { tipo: 'scenario' }, s19: { tipo: 'scenario' }, s21: { tipo: 'scenario' }, s22: { tipo: 'scenario' }, s23: { tipo: 'scenario' },
  s24: { tipo: 'scenario' }, s25: { tipo: 'scenario' }, s26: { tipo: 'scenario' }, s27: { tipo: 'scenario' }, s28: { tipo: 'scenario' }, s29: { tipo: 'scenario' },
};
/*REGOLE-INIZIO*/
/* ----- parole e serrature ----- */
function normalizzaParola(s) {
  return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[\s'’‘`´\-–—.]/g, '');
}
const DISTANZA = (a, b, c, d) => Math.sqrt((a - c) * (a - c) + (b - d) * (b - d));
/* risposta: codice e parola = testo digitato · ordine = indici nell'ordine scelto ('021') · punto = 'x.y' · carta = id */
function apre(serratura, risposta) {
  try {
    if (!serratura || typeof risposta !== 'string') return false;
    const v = serratura.v;
    switch (serratura.t) {
      case 'c': { const a = risposta.replace(/\s/g, ''); return a !== '' && a === String(v).replace(/\s/g, ''); }
      case 'p': { const a = normalizzaParola(risposta); return a !== '' && a === normalizzaParola(v); }
      case 'o': {
        if (!Array.isArray(v)) return false;
        let giusto = ''; for (let i = 0; i < v.length; i++) giusto += i;
        const a = risposta.replace(/\s/g, ''); return a !== '' && a === giusto;
      }
      case 'u': {
        const m = /^\s*(\d+)\.(\d+)\s*$/.exec(risposta);
        return !!m && DISTANZA(+m[1], +m[2], v.x, v.y) <= v.r + CONFIG.TOLLERANZA_PUNTO;
      }
      case 'k': return risposta.trim() !== '' && risposta.trim() === v;
    }
  } catch (e) {}
  return false;
}

/* ----- codifica: JSON -> UTF-8 -> base64url, tutto a mano ----- */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function utf8Byte(testo) {
  const b = [];
  for (let i = 0; i < testo.length; i++) {
    let c = testo.charCodeAt(i);
    if (c >= 0xD800 && c < 0xDC00 && i + 1 < testo.length) {
      const d = testo.charCodeAt(i + 1);
      if (d >= 0xDC00 && d < 0xE000) { c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00); i++; }
    }
    if (c >= 0xD800 && c < 0xE000) c = 0xFFFD;            // metà di una coppia: carattere di sostituzione
    if (c < 0x80) b.push(c);
    else if (c < 0x800) b.push(0xC0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) b.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else b.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return b;
}
function utf8Testo(b) {
  let t = '';
  for (let i = 0; i < b.length;) {
    const c = b[i];
    let n = c < 0x80 ? 0 : c >= 0xC2 && c < 0xE0 ? 1 : c >= 0xE0 && c < 0xF0 ? 2 : c >= 0xF0 && c < 0xF5 ? 3 : -1;
    let cp = n === 0 ? c : n === 1 ? c & 31 : n === 2 ? c & 15 : c & 7;
    if (n < 0) { t += '\uFFFD'; i++; continue; }
    let buono = true;
    for (let j = 1; j <= n; j++) { const x = b[i + j]; if (x === undefined || (x & 192) !== 128) { buono = false; break; } cp = (cp << 6) | (x & 63); }
    if (!buono) { t += '�'; i++; continue; }
    i += n + 1;
    if (cp >= 0x10000) { cp -= 0x10000; t += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023)); }
    else t += String.fromCharCode(cp);
  }
  return t;
}
function codificaStanza(oggetto) {
  const b = utf8Byte(JSON.stringify(oggetto));
  let o = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
    o += B64[n >> 18] + B64[(n >> 12) & 63];
    if (i + 1 < b.length) o += B64[(n >> 6) & 63];
    if (i + 2 < b.length) o += B64[n & 63];
  }
  return o;
}
function decodificaStanza(s) {
  try {
    if (typeof s !== 'string' || s === '' || s.length % 4 === 1) return null;
    const b = []; let acc = 0, bit = 0;
    for (let i = 0; i < s.length; i++) {
      const v = B64.indexOf(s[i]);
      if (v < 0) return null;
      acc = (acc << 6) | v; bit += 6;
      if (bit >= 8) { bit -= 8; b.push((acc >> bit) & 255); acc &= (1 << bit) - 1; }
    }
    return JSON.parse(utf8Testo(b));
  } catch (e) { return null; }
}
function pesoStanza(stanza) { try { return codificaStanza(stanza).length; } catch (e) { return 0; } }
function contaIndizi(stanza) {
  let n = 0;
  if (stanza && Array.isArray(stanza.r)) for (let i = 0; i < stanza.r.length; i++) if (stanza.r[i] && Array.isArray(stanza.r[i].i)) n += stanza.r[i].i.length;
  return n;
}

/* ----- codice personale: identità dell'autore (stesso algoritmo di Houses Dash) ----- */
function cyrb53(s, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0, c; i < s.length; i++) {
    c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
  h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
const ALFABETO_CODICE = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';         // niente 0 1 I L O
const controlloCodice = otto => ALFABETO_CODICE[cyrb53(otto) % ALFABETO_CODICE.length];
/* solo client: 8 caratteri a caso + 1 di controllo. crypto è nominato solo qui dentro. */
function nuovoCodice() {
  const n = new Uint32Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(n);
  else for (let i = 0; i < 8; i++) n[i] = Math.floor(Math.random() * 4294967296);
  let otto = ''; for (let i = 0; i < 8; i++) otto += ALFABETO_CODICE[n[i] % ALFABETO_CODICE.length];
  return otto + controlloCodice(otto);
}
/* da ciò che lo studente scrive (minuscole, trattini, spazi) al codice vero; null se non è un codice */
function codiceValido(s) {
  const t = String(s == null ? '' : s).toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (t.length !== 9) return null;
  for (let i = 0; i < 9; i++) if (ALFABETO_CODICE.indexOf(t[i]) < 0) return null;
  return controlloCodice(t.slice(0, 8)) === t[8] ? t : null;
}
const aidDi = codice => { const c = codiceValido(codice); return c ? 'a' + cyrb53(c).toString(36) : ''; };

/* ----- difficoltà prevista ----- */
function diffDa(aiutiMedi) { return aiutiMedi <= CONFIG.FASCE[0] ? 'facile' : aiutiMedi <= CONFIG.FASCE[1] ? 'media' : 'difficile'; }
function previsioneCentrata(d) {
  return d.uscite >= 5 && d.uscite * 2 >= d.giocate && diffDa(d.aiuti / d.uscite) === d.diff;
}

/* ----- validità della stanza: messaggi in italiano per l'autore; "Riquadro N: " = si aggancia al riquadro (1-based) ----- */
const RE_LINK = /(https?:|www\.|\.(it|com|org|net)\b)/i;
const RE_SPORCO = /[<>\x00-\x1F\x7F]/;      // segni da HTML e caratteri invisibili (di controllo): mai nei testi dello studente
function problemiStanza(stanza, limiti = CONFIG.LIMITI) {
  const P = [];
  if (!stanza || typeof stanza !== 'object' || Array.isArray(stanza)) return ['La stanza è vuota o rovinata: riparti dalla bozza.'];
  const L = limiti, intero = (v, a, b) => typeof v === 'number' && v === Math.floor(v) && v >= a && v <= b;
  const lung = (s, [a, b]) => typeof s === 'string' && s.trim().length >= a && s.trim().length <= b;
  const carta = id => (typeof id === 'string' && Object.prototype.hasOwnProperty.call(REPERTORIO, id)) ? REPERTORIO[id] : null;
  const cap = (typeof stanza.cap === 'number' && Object.prototype.hasOwnProperty.call(CAPITOLI, stanza.cap)) ? CAPITOLI[stanza.cap] : null;
  const capoversi = cap && Array.isArray(cap.capoversi) ? cap.capoversi : null;
  /* [capoverso, inizio, fine] dentro un capoverso del capitolo; restituisce la lunghezza o -1 */
  const posizione = (p) => {
    if (!Array.isArray(p) || p.length !== 3 || !capoversi) return -1;
    if (!intero(p[0], 0, capoversi.length - 1) || !intero(p[1], 0, 1e9) || !intero(p[2], 0, 1e9)) return -1;
    return p[2] > p[1] && p[2] <= capoversi[p[0]] ? p[2] - p[1] : -1;
  };
  const testi = [];                                          // ogni testo scritto dallo studente, per cercare i link

  if (!cap) P.push('Il capitolo della stanza non c\'è: scegli di nuovo la tavola.');
  if (!lung(stanza.tit, L.titolo)) P.push('Il titolo deve avere da ' + L.titolo[0] + ' a ' + L.titolo[1] + ' caratteri.');
  testi.push(['', stanza.tit]);
  if (stanza.cop != null) { const c = carta(stanza.cop); if (!c || c.tipo !== 'scenario') P.push('La copertina deve essere uno scenario del repertorio.'); }
  const pro = carta(stanza.pro);
  if (!pro || pro.tipo !== 'personaggio') P.push('Scegli il protagonista: una carta personaggio del repertorio.');
  if (!lung(stanza.mis, L.missione)) P.push('La missione deve avere da ' + L.missione[0] + ' a ' + L.missione[1] + ' caratteri.');
  testi.push(['', stanza.mis]);
  const lenEst = posizione(stanza.est);
  if (!(lenEst >= L.estratto[0] && lenEst <= L.estratto[1])) P.push('L\'estratto d\'ingresso deve essere un pezzo di un solo capoverso, da ' + L.estratto[0] + ' a ' + L.estratto[1] + ' caratteri.');

  const r = Array.isArray(stanza.r) ? stanza.r : [];
  if (r.length !== 9) P.push('Servono esattamente 9 riquadri (ora sono ' + r.length + ').');
  const tipi = {};
  let totIndizi = 0;
  r.forEach((q, n) => {
    const A = 'Riquadro ' + (n + 1) + ': ';
    if (!q || typeof q !== 'object') { P.push(A + 'il riquadro è vuoto o rovinato.'); return; }
    const ind = Array.isArray(q.i) ? q.i : [];
    totIndizi += ind.length;
    if (ind.length < L.perRiquadro[0] || ind.length > L.perRiquadro[1]) P.push(A + 'servono da ' + L.perRiquadro[0] + ' a ' + L.perRiquadro[1] + ' indizi (ora sono ' + ind.length + ').');
    ind.forEach(d => {
      if (!d || !intero(d.x, 0, 1000) || !intero(d.y, 0, 1000)) { P.push(A + 'un indizio sta fuori dalla vignetta: spostalo sul disegno.'); return; }
      if (!lung(d.t, [1, L.frammento])) P.push(A + 'il frammento di un indizio deve avere da 1 a ' + L.frammento + ' caratteri.');
      testi.push([A, d.t]);
      if (d.k != null && !carta(d.k)) P.push(A + 'un indizio porta una carta che non è nel repertorio.');
    });
    if (!lung(q.c, [1, L.consegna])) P.push(A + 'la consegna deve avere da 1 a ' + L.consegna + ' caratteri.');
    testi.push([A, q.c]);
    const h = Array.isArray(q.h) ? q.h : [];
    if (h.length !== 2) P.push(A + 'servono due spinte (aiuti graduali).');
    h.forEach(x => { if (!lung(x, [1, L.spinta])) P.push(A + 'ogni spinta deve avere da 1 a ' + L.spinta + ' caratteri.'); testi.push([A, x]); });
    const s = q.s;
    if (!s || typeof s !== 'object') P.push(A + 'manca la serratura.');
    else {
      tipi[s.t] = (tipi[s.t] || 0) + 1;
      if (s.t === 'c') { if (!(typeof s.v === 'string' && /^\d+$/.test(s.v) && s.v.length >= L.codice[0] && s.v.length <= L.codice[1])) P.push(A + 'il codice deve avere da ' + L.codice[0] + ' a ' + L.codice[1] + ' cifre.'); }
      else if (s.t === 'p') { if (!(typeof s.v === 'string' && normalizzaParola(s.v).length >= L.parola[0] && normalizzaParola(s.v).length <= L.parola[1])) P.push(A + 'la parola segreta deve avere da ' + L.parola[0] + ' a ' + L.parola[1] + ' lettere (spazi, apostrofi, trattini e punti non contano).'); testi.push([A, s.v]); }
      else if (s.t === 'o') {
        if (!(Array.isArray(s.v) && s.v.length >= L.carte[0] && s.v.length <= L.carte[1] && s.v.every(x => lung(x, [1, L.cartellino])))) P.push(A + 'l\'ordine vuole da ' + L.carte[0] + ' a ' + L.carte[1] + ' cartellini di al massimo ' + L.cartellino + ' caratteri.');
        else if (new Set(s.v.map(x => normalizzaParola(x))).size !== s.v.length) P.push(A + 'nell\'ordine due cartellini sono uguali: devono essere tutti diversi.');
        else s.v.forEach(x => testi.push([A, x]));
      }
      else if (s.t === 'u') { if (!(s.v && intero(s.v.x, 0, 1000) && intero(s.v.y, 0, 1000) && intero(s.v.r, L.raggio[0], L.raggio[1]))) P.push(A + 'il punto da toccare deve stare sulla vignetta, con una zona da ' + L.raggio[0] + ' a ' + L.raggio[1] + '.'); }
      else if (s.t === 'k') { const c = carta(s.v); if (!c || (c.tipo !== 'personaggio' && c.tipo !== 'luogo')) P.push(A + 'la serratura a carta vuole un personaggio o un luogo del repertorio.'); }
      else P.push(A + 'la serratura è di un tipo che non conosco.');
    }
    if (q.p != null) {
      const lp = posizione(q.p);
      if (lp < 0 || lp > L.passoMax) P.push(A + 'il passo del libro deve stare dentro un capoverso e non superare ' + L.passoMax + ' caratteri.');
    }
  });
  if (totIndizi < L.indiziMin || totIndizi > L.indiziMax) P.push('Gli indizi in tutto devono essere da ' + L.indiziMin + ' a ' + L.indiziMax + ' (ora sono ' + totIndizi + ').');
  Object.keys(tipi).forEach(t => { if (tipi[t] > L.tipoMax) P.push('Ci sono ' + tipi[t] + ' serrature dello stesso tipo: al massimo ' + L.tipoMax + '.'); });
  testi.forEach(([A, x]) => { if (typeof x === 'string' && RE_LINK.test(x)) P.push(A + 'niente indirizzi internet nei testi.'); });
  testi.forEach(([A, x]) => { if (typeof x === 'string' && RE_SPORCO.test(x)) P.push(A + 'niente segni < > né caratteri invisibili nei testi.'); });
  if (pesoStanza(stanza) > L.dati) P.push('La stanza è troppo pesante: accorcia qualche testo.');
  return P;
}
/*REGOLE-FINE*/
/*REGOLE-COPIA-FINE*/
