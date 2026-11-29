// PROMESSI SPOSI ESCAPE ROOM — server di prova in locale: l'app con un archivio vero, ma in memoria.
// Uso:  node strumenti/server-prova.js          (oppure la configurazione "prova" di .claude/launch.json)
//       poi apri  http://localhost:8787/?script=http://localhost:8787/exec
// - Serve i file della cartella del progetto (index.html, vignette/, testo/, repertorio/, stampabili/...).
// - /exec esegue promessisposi.gs dentro apps-script-finto.js, come farebbe l'app web di Apps Script: stesse azioni,
//   stesse risposte JSONP (?callback=...). La chiave docente è 'prova-chiave-lunga' (nel .gs resta 'cambiami').
// - Il foglio vive in memoria: si perde a ogni riavvio. /exec?reset=1 lo svuota senza riavviare.
// - Risponde solo a richieste dalla macchina stessa (localhost): la cartella non va esposta in rete.
// - Il .gs si rilegge a ogni reset: dopo una modifica allo script basta /exec?reset=1.
// L'app accetta ?script= solo se la pagina è aperta da localhost o 127.0.0.1 (vedi Rete in index.html).
const http = require('http'), fs = require('fs'), path = require('path');
const { creaAmbiente } = require('./apps-script-finto.js');

const PORTA = +process.env.PORT || 8787;
const RADICE = path.resolve(__dirname, '..');
const GS = path.join(RADICE, 'promessisposi.gs');
const CHIAVE = 'prova-chiave-lunga', RIGA_CHIAVE = "const CHIAVE_DOCENTE = 'cambiami';";
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };

let ambiente = null;
function nuovoAmbiente() {
  if (!fs.readFileSync(GS, 'utf8').includes(RIGA_CHIAVE)) throw new Error('in promessisposi.gs non trovo la riga ' + RIGA_CHIAVE);
  ambiente = creaAmbiente(GS, { sostituisci: [[RIGA_CHIAVE, "const CHIAVE_DOCENTE = '" + CHIAVE + "';"]] });
}
nuovoAmbiente();

const locale = ind => /^(::1|127\.\d+\.\d+\.\d+|::ffff:127\.\d+\.\d+\.\d+)$/.test(ind || '');

function exec(url, res) {
  const p = Object.fromEntries(url.searchParams);
  let testo, mime;
  if (p.reset === '1') {
    nuovoAmbiente();
    const json = JSON.stringify({ ok: true, azzerato: true });
    const cb = /^[\w$]{1,64}$/.test(p.callback || '') ? p.callback : '';
    testo = cb ? cb + '(' + json + ');' : json; mime = cb ? 'application/javascript' : 'application/json';
    console.log('[exec] foglio svuotato');
  } else {
    const r = ambiente.chiama(p);
    testo = r.testo; mime = r.mime;
    console.log('[exec]', p.action || '(saluto)', testo.length > 160 ? testo.slice(0, 160) + '...' : testo);
  }
  res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(testo);
}

function statico(url, res) {
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch (e) { rel = ''; }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(RADICE, '.' + rel);
  // niente fuori dalla cartella, niente file nascosti (.git, .claude, .superpowers)
  if (!file.startsWith(RADICE + path.sep) || file.slice(RADICE.length).split(path.sep).some(x => x.startsWith('.'))) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Vietato');
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Non trovato: ' + rel); }
    res.writeHead(200, { 'Content-Type': TIPI[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    // un file che sparisce o non si legge a metà invio: si chiude la risposta invece di far cadere il server
    fs.createReadStream(file).on('error', e => { console.error('[file]', rel, e.message); res.destroy(e); }).pipe(res);
  });
}

http.createServer((req, res) => {
  if (!locale(req.socket.remoteAddress)) { res.writeHead(403); return res.end(); }
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (url.pathname === '/exec') return exec(url, res);
    statico(url, res);
  } catch (e) {
    console.error(e);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Errore del server di prova: ' + e.message);
  }
}).listen(PORTA, () => {
  console.log('Server di prova: http://localhost:' + PORTA + '/?script=http://localhost:' + PORTA + '/exec');
  console.log('Chiave docente: ' + CHIAVE + ' · foglio in memoria · /exec?reset=1 lo svuota');
});
