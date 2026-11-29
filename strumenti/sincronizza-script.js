// PROMESSI SPOSI ESCAPE ROOM — tiene allineate le regole del server a quelle del gioco.
// Il server (promessisposi.gs) ricontrolla ogni stanza con le STESSE regole di index.html: questo script copia il
// blocco REGOLE da index.html dentro promessisposi.gs, fra i segnaposto REGOLE-COPIA-INIZIO e REGOLE-COPIA-FINE.
// Prima del blocco scrive le sole definizioni che le regole leggono, così il blocco gira senza modifiche:
//   LIMITI, TOLLERANZA_PUNTO, FASCE (da CONFIG) e un CONFIG minimo che li raccoglie;
//   CAPITOLI ridotto a { rev, capoversi } (testi, didascalie e agganci al server non servono);
//   REPERTORIO ridotto a { tipo } (più nome per i personaggi: serve alla mail di avviso al docente).
// nuovoCodice (l'unica funzione che nomina crypto) viene copiata ma non è mai chiamata dal server: niente gira al caricamento.
// Da rilanciare ogni volta che si toccano REGOLE, CONFIG.LIMITI / TOLLERANZA_PUNTO / FASCE, i capoversi o la revisione
// di un capitolo, il repertorio; poi lo script va reincollato nell'editor di Apps Script e pubblicato come Nuova versione.
// Se le due copie divergono il server rifiuta stanze che il gioco considera valide (o viceversa).
//
// Uso:  node strumenti/sincronizza-script.js              copia il blocco
//       node strumenti/sincronizza-script.js --controlla  dice solo se le due copie coincidono (esce con 1 se no)
const fs = require('fs'), path = require('path'), vm = require('vm');
const fileIndex = path.join(__dirname, '..', 'index.html'), fileGs = path.join(__dirname, '..', 'promessisposi.gs');
const INIZIO = '/*REGOLE-COPIA-INIZIO', FINE = '/*REGOLE-COPIA-FINE*/';

function taglia(h, nome) {
  const a = h.indexOf('/*' + nome + '-INIZIO*/'), b = h.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('in index.html non trovo il blocco ' + nome);
  return h.slice(a, b + ('/*' + nome + '-FINE*/').length);
}
/* valuta un blocco "const NOME = {...}" e restituisce il valore */
const valore = (blocco, nome) => vm.runInContext(blocco + '\n;' + nome, vm.createContext({}));
const js = x => JSON.stringify(x);      // JSON è JavaScript valido: niente riscritture a mano

/* il blocco come deve comparire in promessisposi.gs */
function bloccoDaIndex() {
  const h = fs.readFileSync(fileIndex, 'utf8');
  const config = valore(taglia(h, 'CONFIG'), 'CONFIG'), capitoli = valore(taglia(h, 'CAPITOLI'), 'CAPITOLI'), repertorio = valore(taglia(h, 'REPERTORIO'), 'REPERTORIO');
  if (!config.LIMITI || !(config.TOLLERANZA_PUNTO >= 0) || !Array.isArray(config.FASCE)) throw new Error('in CONFIG mancano LIMITI, TOLLERANZA_PUNTO o FASCE');
  const regole = taglia(h, 'REGOLE');
  const caps = Object.keys(capitoli).map(n => {
    const c = capitoli[n];
    if (!(c.rev >= 1) || !Array.isArray(c.capoversi)) throw new Error('capitolo ' + n + ': mancano rev o capoversi');
    return '  ' + n + ': { rev: ' + c.rev + ', capoversi: [' + c.capoversi.join(',') + '] },';
  });
  // per i personaggi si copia anche il nome: lo usa la mail al docente (protagonista della stanza)
  const rep = Object.keys(repertorio).map(id => id + ': { tipo: \'' + repertorio[id].tipo + '\'' + (repertorio[id].tipo === 'personaggio' ? ', nome: ' + js(repertorio[id].nome) : '') + ' }');
  const righe = [];
  for (let i = 0; i < rep.length; i += 6) righe.push('  ' + rep.slice(i, i + 6).join(', ') + ',');
  return INIZIO + ' — copia di index.html generata da strumenti/sincronizza-script.js: non modificare a mano */\n'
    + '/* le leve che le regole leggono (da CONFIG di index.html) */\n'
    + 'const LIMITI = ' + js(config.LIMITI) + ';\n'
    + 'const TOLLERANZA_PUNTO = ' + config.TOLLERANZA_PUNTO + ';\n'
    + 'const FASCE = ' + js(config.FASCE) + ';\n'
    + 'const CONFIG = { LIMITI: LIMITI, TOLLERANZA_PUNTO: TOLLERANZA_PUNTO, FASCE: FASCE };\n'
    + '/* per capitolo: revisione e lunghezze dei capoversi (da CAPITOLI di index.html) */\n'
    + 'const CAPITOLI = {\n' + caps.join('\n') + '\n};\n'
    + '/* per carta: il tipo, e il nome dei personaggi (da REPERTORIO di index.html) */\n'
    + 'const REPERTORIO = {\n' + righe.join('\n') + '\n};\n'
    + regole + '\n' + FINE;
}
/* il blocco che c'è adesso in promessisposi.gs (null se manca) */
function bloccoInGs(gs) {
  const i = gs.indexOf(INIZIO), j = gs.indexOf(FINE);
  return i >= 0 && j > i ? { testo: gs.slice(i, j + FINE.length), i, j: j + FINE.length } : null;
}
const allineato = () => { const q = bloccoInGs(fs.readFileSync(fileGs, 'utf8')); return !!q && q.testo === bloccoDaIndex(); };
module.exports = { allineato, bloccoDaIndex };

if (require.main === module) {
  const nuovo = bloccoDaIndex();
  let gs = fs.readFileSync(fileGs, 'utf8');
  const q = bloccoInGs(gs);
  if (process.argv[2] === '--controlla') {
    const uguali = !!q && q.testo === nuovo;
    console.log(uguali ? 'Regole del server allineate a index.html' : 'DIVERSE: il blocco in promessisposi.gs non coincide con index.html (rilancia senza --controlla)');
    process.exit(uguali ? 0 : 1);
  }
  if (q && q.testo === nuovo) { console.log('Già allineato: nessuna modifica'); process.exit(0); }
  gs = q ? gs.slice(0, q.i) + nuovo + gs.slice(q.j) : gs.replace(/\s*$/, '') + '\n\n' + nuovo + '\n';
  fs.writeFileSync(fileGs, gs);
  console.log('promessisposi.gs aggiornato: ' + nuovo.split('\n').length + ' righe copiate. Ora va reincollato in Apps Script (Nuova versione).');
}
