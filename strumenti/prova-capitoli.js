// PROMESSI SPOSI ESCAPE ROOM — prova dei blocchi CAPITOLI e REPERTORIO di index.html.
// Uso:  node strumenti/prova-capitoli.js            controlla capitoli, agganci e catalogo
//       node strumenti/prova-capitoli.js --scrivi   riscrive in index.html i "capoversi" (lunghezze in caratteri)
//                                                   di ogni capitolo, letti da testo/NN.js, poi controlla
// Le lunghezze sono .length di stringa JS (unita' UTF-16), le stesse che usa il client.
const fs = require('fs'), path = require('path'), vm = require('vm');
const RADICE = path.join(__dirname, '..');
const FILE_HTML = path.join(RADICE, 'index.html');
let HTML = fs.readFileSync(FILE_HTML, 'utf8');

function blocco(nome, html) {
  const a = html.indexOf('/*' + nome + '-INIZIO*/'), b = html.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return { a: a + ('/*' + nome + '-INIZIO*/').length, b };
}
function valuta(nome, html) {
  const { a, b } = blocco(nome, html);
  return vm.runInContext(html.slice(a, b) + '\n' + nome, vm.createContext({}));
}
// testo/NN.js chiama caricaTesto({...}): lo eseguiamo in un contesto con una caricaTesto che cattura l'oggetto
function testo(n) {
  const f = path.join(RADICE, 'testo', String(n).padStart(2, '0') + '.js');
  if (!fs.existsSync(f)) return null;
  let preso = null;
  vm.runInContext(fs.readFileSync(f, 'utf8'), vm.createContext({ caricaTesto: o => { preso = o; } }));
  return preso;
}

// --scrivi: sostituisce ogni "capoversi: [...]" dentro il blocco CAPITOLI con le lunghezze reali
if (process.argv.includes('--scrivi')) {
  const { a, b } = blocco('CAPITOLI', HTML);
  let corpo = HTML.slice(a, b);
  corpo = corpo.replace(/(\n\s*(\d+):\s*\{[\s\S]*?capoversi:\s*)\[[^\]]*\]/g, (m, prima, n) => {
    const T = testo(+n);
    return prima + '[' + (T ? T.capoversi.map(c => c.length).join(',') : '') + ']';
  });
  HTML = HTML.slice(0, a) + corpo + HTML.slice(b);
  fs.writeFileSync(FILE_HTML, HTML);
  console.log('capoversi riscritti in index.html');
}

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };

// ---------- CAPITOLI
const CAPITOLI = valuta('CAPITOLI', HTML);
t('CAPITOLI ha 38 capitoli (1-38)', Object.keys(CAPITOLI).length === 38 && [...Array(38)].every((_, i) => CAPITOLI[i + 1]), Object.keys(CAPITOLI).length);
for (let n = 1; n <= 38; n++) {
  const C = CAPITOLI[n];
  if (!C) continue;
  const T = testo(n);
  t(`cap ${n}: testo/NN.js presente`, !!T);
  if (!T) continue;
  t(`cap ${n}: rev coincide con testo/NN.js`, C.rev === T.rev, [C.rev, T.rev]);
  t(`cap ${n}: titolo non vuoto`, typeof C.titolo === 'string' && C.titolo.trim().length > 0);
  t(`cap ${n}: disponibile`, C.disponibile === true);
  const lung = T.capoversi.map(c => c.length);
  t(`cap ${n}: capoversi coincide con le lunghezze di testo/NN.js`, Array.isArray(C.capoversi) && JSON.stringify(C.capoversi) === JSON.stringify(lung));
  if (!C.disponibile) continue;
  t(`cap ${n}: 9 didascalie non vuote`, Array.isArray(C.didascalie) && C.didascalie.length === 9 && C.didascalie.every(d => typeof d === 'string' && d.trim().length > 0));
  t(`cap ${n}: didascalie senza numero iniziale`, Array.isArray(C.didascalie) && C.didascalie.every(d => !/^\s*\d+\s*\./.test(d)));
  t(`cap ${n}: didascalie con apostrofi tipografici`, Array.isArray(C.didascalie) && C.didascalie.every(d => !d.includes("'")));
  const ag = C.agganci;
  t(`cap ${n}: 9 agganci interi`, Array.isArray(ag) && ag.length === 9 && ag.every(Number.isInteger));
  // gli agganci seguono la scena di ogni vignetta, in qualunque ordine (la tavola puo' riordinare le scene)
  t(`cap ${n}: fuori e' un array di vignette 1-9 distinte`, Array.isArray(C.fuori) && C.fuori.every(k => Number.isInteger(k) && k >= 1 && k <= 9) && new Set(C.fuori).size === C.fuori.length, C.fuori);
  t(`cap ${n}: agganci dentro il testo`, Array.isArray(ag) && ag.every(x => x >= 0 && x < T.capoversi.length), [ag, T.capoversi.length]);
  for (let k = 1; k <= 9; k++) t(`cap ${n}: vignetta ${k} esiste`, fs.existsSync(path.join(RADICE, 'vignette', String(n).padStart(2, '0'), k + '.webp')));
}
t('cap 1: titolo', CAPITOLI[1] && CAPITOLI[1].titolo === 'Don Abbondio e i Bravi', CAPITOLI[1] && CAPITOLI[1].titolo);
t('cap 1: didascalia 5', CAPITOLI[1] && CAPITOLI[1].didascalie && CAPITOLI[1].didascalie[4] === '«Questo matrimonio non s’ha da fare»', CAPITOLI[1] && CAPITOLI[1].didascalie && CAPITOLI[1].didascalie[4]);

// ---------- REPERTORIO
const REPERTORIO = valuta('REPERTORIO', HTML);
const ids = Object.keys(REPERTORIO);
t('REPERTORIO: 72 voci', ids.length === 72, ids.length);
const conta = tipo => ids.filter(id => REPERTORIO[id].tipo === tipo).length;
t('REPERTORIO: 27 personaggi', conta('personaggio') === 27, conta('personaggio'));
t('REPERTORIO: 27 luoghi', conta('luogo') === 27, conta('luogo'));
t('REPERTORIO: 18 scenari', conta('scenario') === 18, conta('scenario'));
const SIGLE = { pp: 'personaggi_principali', ps: 'personaggi_secondari', ap: 'altri_personaggi', a1: 'ambienti1', a2: 'ambienti2', a3: 'ambienti3', s1: 'scenari1', s2: 'scenari2' };
const TIPO = { pp: 'personaggio', ps: 'personaggio', ap: 'personaggio', a1: 'luogo', a2: 'luogo', a3: 'luogo', s1: 'scenario', s2: 'scenario' };
for (const sigla in SIGLE) for (let k = 1; k <= 9; k++) {
  const id = sigla + k, v = REPERTORIO[id];
  t(`${id}: presente`, !!v);
  if (!v) continue;
  t(`${id}: img giusta`, v.img === `repertorio/${SIGLE[sigla]}/${k}.webp`, v.img);
  t(`${id}: img esiste`, fs.existsSync(path.join(RADICE, v.img)));
  t(`${id}: tipo`, v.tipo === TIPO[sigla], v.tipo);
  t(`${id}: nome non vuoto`, typeof v.nome === 'string' && v.nome.trim().length > 0);
  t(`${id}: ruolo stringa`, typeof v.ruolo === 'string');
  t(`${id}: niente apostrofi dritti`, !(v.nome + v.ruolo).includes("'"));
  if (v.tipo === 'personaggio') t(`${id}: ruolo non vuoto`, v.ruolo.trim().length > 0);
  if (v.tipo === 'scenario') t(`${id}: ruolo vuoto`, v.ruolo === '');
}
t('pp1.nome', REPERTORIO.pp1 && REPERTORIO.pp1.nome === 'Renzo Tramaglino', REPERTORIO.pp1 && REPERTORIO.pp1.nome);
t('pp1.ruolo', REPERTORIO.pp1 && REPERTORIO.pp1.ruolo === 'Il giovane filatore', REPERTORIO.pp1 && REPERTORIO.pp1.ruolo);
t('a15.nome', REPERTORIO.a15 && REPERTORIO.a15.nome === 'Il castello dell’Innominato', REPERTORIO.a15 && REPERTORIO.a15.nome);

console.log(ko === 0 ? `PROVA CAPITOLI: ${ok} riuscite, 0 fallite` : `PROVA CAPITOLI: FALLITO — ${ok} riuscite, ${ko} fallite`);
process.exit(ko === 0 ? 0 : 1);
