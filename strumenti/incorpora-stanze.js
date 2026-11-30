// PROMESSI SPOSI ESCAPE ROOM — incorpora le stanze pronte (strumenti/stanze/*.json) dentro index.html.
// Uso:  node strumenti/incorpora-stanze.js             controlla le stanze (verifica-stanze.js) e riscrive il blocco in index.html
//       node strumenti/incorpora-stanze.js --controlla esce con 1 se il blocco in index.html è diverso da quello che scriverebbe
//                                                      (non scrive nulla: va nell'elenco «Strumenti di verifica»)
// Ogni file JSON è { stanza, prove }: nel blocco entra solo `stanza`, in JSON compatto, con il capitolo come chiave:
//   /*STANZE-PRONTE-INIZIO*/ const STANZE_PRONTE = { 2: {…}, 4: {…}, … }; /*STANZE-PRONTE-FINE*/
// Se verifica-stanze.js trova anche un solo problema non scrive nulla. Idempotente: due esecuzioni di fila lasciano
// index.html identico. Per aggiungere o correggere una stanza: modifica il JSON, poi
//   node strumenti/verifica-stanze.js && node strumenti/incorpora-stanze.js
const fs = require('fs'), path = require('path'), cp = require('child_process');
const RADICE = path.join(__dirname, '..'), DIR = path.join(__dirname, 'stanze'), FILE = path.join(RADICE, 'index.html');
const INIZIO = '/*STANZE-PRONTE-INIZIO*/', FINE = '/*STANZE-PRONTE-FINE*/';
const soloControllo = process.argv.includes('--controlla');

const html = fs.readFileSync(FILE, 'utf8');
const a = html.indexOf(INIZIO), b = html.indexOf(FINE);
if (a < 0 || b < a) { console.error('incorpora-stanze: marcatori ' + INIZIO + ' … ' + FINE + ' non trovati in index.html'); process.exit(1); }

// 1. le stanze devono superare i controlli
const v = cp.spawnSync(process.execPath, [path.join(__dirname, 'verifica-stanze.js')], { encoding: 'utf8' });
if (v.status !== 0) {
  process.stdout.write(v.stdout || ''); process.stderr.write(v.stderr || '');
  console.error('incorpora-stanze: verifica-stanze.js ha trovato problemi, non scrivo nulla.');
  process.exit(1);
}

// 2. solo `stanza`, per capitolo, in ordine
const per = {};
fs.readdirSync(DIR).filter(f => /\.json$/.test(f)).sort().forEach(f => {
  const J = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const cap = J.stanza && J.stanza.cap;
  if (!Number.isInteger(cap)) { console.error('incorpora-stanze: ' + f + ' senza capitolo'); process.exit(1); }
  if (per[cap]) { console.error('incorpora-stanze: due stanze pronte sul capitolo ' + cap + ' (' + f + ')'); process.exit(1); }
  per[cap] = J.stanza;
});
// «</» diventa «<\/» (valido in JSON): un testo con </script> non chiude il tag
const corpo = Object.keys(per).map(Number).sort((x, y) => x - y)
  .map(c => c + ': ' + JSON.stringify(per[c]).replace(/<\//g, '<\\/')).join(',\n  ');
const blocco = INIZIO + '\nconst STANZE_PRONTE = {\n  ' + corpo + '\n};\n';
const nuovo = html.slice(0, a) + blocco + html.slice(b);

if (soloControllo) {
  if (nuovo !== html) { console.log('incorpora-stanze: il blocco in index.html è diverso dalle stanze in strumenti/stanze (esegui node strumenti/incorpora-stanze.js)'); process.exit(1); }
  console.log('incorpora-stanze: blocco aggiornato (' + Object.keys(per).length + ' stanze)'); process.exit(0);
}
if (nuovo !== html) fs.writeFileSync(FILE, nuovo);
console.log('incorpora-stanze: ' + Object.keys(per).length + ' stanze pronte (capitoli ' + Object.keys(per).join(', ') + ')' + (nuovo !== html ? ' scritte in index.html' : ': index.html già aggiornato'));
