// PROMESSI SPOSI ESCAPE ROOM — ambiente Apps Script finto: quanto basta per far girare promessisposi.gs in Node
// (copia di quello di Houses Dash; cambia solo "interno", che espone le funzioni di controllo delle stanze)
// (foglio in memoria, cache, proprieta', blocco, posta, attivatori a tempo). Lo usa prova-apps-script.js.
// Posta e attivatori non fanno nulla da soli: "posta" raccoglie le mail che lo script spedirebbe, "attivatori" quelli
// che installerebbe; il giro dell'attivatore si fa a mano chiamando avvisi.controlla(). Con "stato" si simulano i
// guasti: mailRotta (la posta lancia un errore), quota (mail rimaste oggi), durante (funzione chiamata una volta
// mentre una mail sta partendo, per provare che cosa succede a un livello che arriva in quel momento).
// opz.props e opz.fogli: riusare proprieta' e fogli di un altro ambiente, come quando si reincolla lo script.
const fs = require('fs'), vm = require('vm');
function creaAmbiente(fileGs, opz = {}) {
  const fogli = opz.fogli || {}, props = opz.props || {}, cache = {};
  const posta = [], attivatori = [], registro = [], menu = [], avvisiNelFoglio = [];
  const stato = { proprietario: opz.proprietario || 'docente@example.test', quota: 100, mailRotta: false, durante: null, blocco: false };
  // letture: ogni getValues del foglio { r, c, nr, nc, blocco } (blocco = dentro waitLock … releaseLock), per misurare quanto
  // legge ogni azione e che cosa legge mentre tiene il blocco. Si svuota a mano (letture.length = 0).
  const letture = [];
  const adesso = opz.adesso || (() => Date.now());
  class Range {
    constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr, nc }); }
    getValues() { if (this.c + this.nc - 1 > this.sh.colonne) throw new Error('Le colonne sono fuori dai limiti del foglio'); letture.push({ r: this.r, c: this.c, nr: this.nr, nc: this.nc, blocco: stato.blocco }); const o = []; for (let i = 0; i < this.nr; i++) { const riga = this.sh.righe[this.r - 1 + i] || [], q = []; for (let j = 0; j < this.nc; j++) { const v = riga[this.c - 1 + j]; q.push(v === undefined ? '' : v); } o.push(q); } return o; }
    setValues(v) { if (this.c + this.nc - 1 > this.sh.colonne) throw new Error('Le colonne sono fuori dai limiti del foglio'); for (let i = 0; i < this.nr; i++) { const riga = this.sh.righe[this.r - 1 + i] = this.sh.righe[this.r - 1 + i] || []; for (let j = 0; j < this.nc; j++) riga[this.c - 1 + j] = v[i][j]; } return this; }
    getValue() { return this.getValues()[0][0]; }
    setValue(x) { return this.setValues([[x]]); }
    setNumberFormat() { return this; }
  }
  class Sheet {
    constructor() { this.righe = []; this.colonne = 26; }      // un foglio nuovo ha 26 colonne
    appendRow(a) { this.righe.push(a.slice()); } setFrozenRows() {} getLastRow() { return this.righe.length; } getMaxRows() { return 1000; }
    getMaxColumns() { return this.colonne; } insertColumnsAfter(dopo, quante) { this.colonne += quante; }
    getRange(r, c, nr = 1, nc = 1) { return new Range(this, r, c, nr, nc); }
  }
  const ss = { getSheetByName: n => fogli[n] || null, insertSheet: n => (fogli[n] = new Sheet()), toast: testo => { avvisiNelFoglio.push(String(testo)); } };
  const nuovoMenu = nome => ({ nome, voci: [], addItem(etichetta, funzione) { this.voci.push([etichetta, funzione]); return this; }, addSeparator() { return this; }, addToUi() { menu.push(this); } });
  const api = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, getUi: () => ({ createMenu: nuovoMenu }) },
    MailApp: {
      getRemainingDailyQuota: () => stato.quota,
      sendEmail(m) {
        if (stato.durante) { const f = stato.durante; stato.durante = null; f(); }
        if (stato.mailRotta) throw new Error('Servizio non disponibile: posta');
        if (stato.quota < 1) throw new Error('Servizio richiamato troppe volte in un giorno: email');
        stato.quota--; posta.push(m);
      },
    },
    ScriptApp: {
      getProjectTriggers: () => attivatori.slice(),
      deleteTrigger(t) { const i = attivatori.indexOf(t); if (i >= 0) attivatori.splice(i, 1); },
      newTrigger: funzione => ({ timeBased: () => ({ everyMinutes: minuti => ({ create() {
        if ([1, 5, 10, 15, 30].indexOf(minuti) < 0) throw new Error('everyMinutes: valore non ammesso');      // come Apps Script vero
        const t = { getHandlerFunction: () => funzione, minuti }; attivatori.push(t); return t;
      } }) }) }),
    },
    Session: { getEffectiveUser: () => ({ getEmail: () => stato.proprietario }) },
    Logger: { log: testo => { registro.push(String(testo)); } },
    ContentService: { MimeType: { JAVASCRIPT: 'application/javascript', JSON: 'application/json' }, createTextOutput: t => ({ testo: t, mime: 'text/plain', setMimeType(m) { this.mime = m; return this; } }) },
    LockService: { getScriptLock: () => ({ waitLock() { stato.blocco = true; }, releaseLock() { stato.blocco = false; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (cache[k] && cache[k].fino > adesso() ? cache[k].v : null), put: (k, v, s) => { cache[k] = { v, fino: adesso() + (s || 600) * 1000 }; }, remove: k => { delete cache[k]; } }) },
    Utilities: { formatDate(d, tz, fmt) {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset' }).formatToParts(d).map(x => [x.type, x.value]));
      if (fmt === 'yyyy-MM-dd') return `${p.year}-${p.month}-${p.day}`;
      if (fmt === 'HH') return p.hour;
      if (fmt === 'Z') { const m = /GMT([+-])(\d\d):(\d\d)/.exec(p.timeZoneName); return m ? m[1] + m[2] + m[3] : '+0000'; }
      throw new Error('formato non previsto: ' + fmt);
    } },
  };
  let codice = fs.readFileSync(fileGs, 'utf8');
  if (opz.sostituisci) for (const [a, b] of opz.sostituisci) codice = codice.replace(a, b);
  const nomi = Object.keys(api);
  // "interno": le funzioni di controllo dello script, per provarle direttamente (assenti nelle versioni vecchie)
  // "avvisi": le tre funzioni degli avvisi via mail; "haFunzione": dice se nello script esiste una funzione con quel nome
  const fabbrica = vm.runInThisContext(`(function(${nomi.join(',')}){${codice}\n;return { doGet, sblocca: typeof sbloccaAreaDocente === 'function' ? sbloccaAreaDocente : null,
    interno: typeof controlla_ === 'function' ? { controlla: controlla_, problemiStanza, apre, codificaStanza, decodificaStanza, aidDi, nomeCarta: nomeCarta_, indirizzoGioco: INDIRIZZO_GIOCO, INTESTAZIONI, N_COL } : null,
    avvisi: typeof controllaAvvisi === 'function' ? { attiva: attivaAvvisi, disattiva: disattivaAvvisi, controlla: controllaAvvisi } : null,
    apriFoglio: typeof onOpen === 'function' ? onOpen : null,
    haFunzione: nome => { try { return /^[A-Za-z_$][\\w$]*$/.test(nome) && typeof eval(nome) === 'function'; } catch (e) { return false; } } };})`);
  const { doGet, sblocca, interno, avvisi, apriFoglio, haFunzione } = fabbrica(...nomi.map(n => api[n]));
  const chiama = parametri => { const r = doGet({ parameter: Object.fromEntries(Object.entries(parametri).map(([k, v]) => [k, String(v)])) }); return r; };
  const json = parametri => JSON.parse(chiama(parametri).testo);
  return { chiama, json, fogli, cache, props, sblocca, interno, avvisi, apriFoglio, haFunzione, posta, attivatori, registro, menu, avvisiNelFoglio, stato, letture };
}
module.exports = { creaAmbiente };
