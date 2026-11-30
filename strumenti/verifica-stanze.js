// PROMESSI SPOSI ESCAPE ROOM — controllo delle stanze già pronte (stanze d'esempio dei capitoli).
// Uso:  node strumenti/verifica-stanze.js                 tutte le stanze in strumenti/stanze/*.json
//       node strumenti/verifica-stanze.js strumenti/stanze/cap04.json
// Ogni file JSON contiene { stanza: <formato Stanza dell'app>, prove: [9 espressioni regolari, una per riquadro] }.
// prove[k] deve comparire nel passo (p) del riquadro k: è la frase del romanzo che contiene la soluzione.
// Controlli: regole della stanza (problemiStanza, le stesse del server), capitolo e revisione attuali, i cinque tipi di
// serratura, protagonista personaggio, copertina scenario, passo in tutti e nove i riquadri a parole intere,
// estratto d'ingresso dentro il capitolo, ogni citazione fra «…» degli indizi presente nel capitolo (i puntini … e …. e
// i trattini … sostituiscono parole nascoste), la carta-soluzione mai legata a un indizio dello stesso riquadro.
const fs = require('fs'), path = require('path'), vm = require('vm');
const RADICE = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(RADICE, 'index.html'), 'utf8');
function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a, b);
}
const ctx = vm.createContext({});
const { R, REPERTORIO, CAPITOLI } = vm.runInContext(['CONFIG', 'CAPITOLI', 'REPERTORIO', 'REGOLE'].map(taglia).join('\n') +
  '\n({ R: { problemiStanza, normalizzaParola }, REPERTORIO, CAPITOLI })', ctx);

const file = process.argv.slice(2);
const DIR = path.join(__dirname, 'stanze');
const elenco = file.length ? file : (fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => /\.json$/.test(f)).map(f => path.join(DIR, f)) : []);
if (!elenco.length) { console.log('verifica-stanze: nessuna stanza da controllare'); process.exit(0); }

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };
const norm = s => String(s).replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');

elenco.forEach(f => {
  const nome = path.basename(f);
  let J; try { J = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { t(nome + ': JSON leggibile', false, e.message); return; }
  const st = J.stanza, prove = J.prove || [];
  const cap = st && st.cap, C = CAPITOLI[cap];
  t(nome + ': capitolo esistente', !!C, cap);
  if (!C) return;
  let TESTO = null;
  vm.runInContext(fs.readFileSync(path.join(RADICE, 'testo', String(cap).padStart(2, '0') + '.js'), 'utf8'),
    vm.createContext({ caricaTesto: d => { TESTO = d; } }));
  const capitolo = norm(TESTO.capoversi.join(' ')).toLowerCase();   // maiuscole non contano: le citazioni possono cominciare una frase
  const pezzo = pos => TESTO.capoversi[pos[0]].slice(pos[1], pos[2]);
  const probl = R.problemiStanza(st);
  t(nome + ': regole della stanza (problemiStanza vuoto)', probl.length === 0, probl);
  t(nome + ': revisione del capitolo attuale', st.rev === C.rev);
  t(nome + ': i cinque tipi di serratura', new Set(st.r.map(q => q.s.t)).size === 5, st.r.map(q => q.s.t).join(''));
  t(nome + ': protagonista personaggio', REPERTORIO[st.pro] && REPERTORIO[st.pro].tipo === 'personaggio', st.pro);
  t(nome + ': copertina scenario', !st.cop || (REPERTORIO[st.cop] && REPERTORIO[st.cop].tipo === 'scenario'), st.cop);
  t(nome + ': missione fino a 140 caratteri', st.mis && st.mis.length <= 140, st.mis && st.mis.length);
  t(nome + ': estratto dentro un capoverso', Array.isArray(st.est) && TESTO.capoversi[st.est[0]] && st.est[2] <= TESTO.capoversi[st.est[0]].length);
  t(nome + ': nove prove', prove.length === 9);
  st.r.forEach((q, k) => {
    const N = nome + ' R' + (k + 1);
    t(N + ': passo presente', Array.isArray(q.p));
    if (!Array.isArray(q.p)) return;
    const c = TESTO.capoversi[q.p[0]] || '', a = q.p[1], b = q.p[2];
    t(N + ': passo a parole intere', (a === 0 || /[\s“«(]/.test(c[a - 1])) && (b === c.length || /[\s,;:.!?”»)]/.test(c[b]) || /[.!?”»;,]/.test(c[b - 1])), pezzo(q.p).slice(0, 40));
    if (prove[k]) t(N + ': la prova compare nel passo', new RegExp(prove[k]).test(norm(pezzo(q.p))), prove[k]);
    // citazioni fra «» negli indizi e nella consegna: devono stare nel capitolo (le parti nascoste con … o …. sono saltate)
    [...q.i.map(x => x.t), q.c].forEach(txt => {
      (String(txt).match(/«([^»]+)»/g) || []).forEach(cit => {
        const pezzi = norm(cit.slice(1, -1)).split(/…+|\.{3,}|\s—\s/).map(x => x.trim().replace(/^[\s,;:.]+|[\s,;:.]+$/g, '')).filter(x => x.length >= 6);
        pezzi.forEach(p => t(N + ': citazione nel capitolo', capitolo.includes(p.toLowerCase()), p));
      });
    });
    if (q.s.t === 'k') t(N + ': la carta-soluzione non è legata a un indizio dello stesso riquadro', !q.i.some(x => x.k === q.s.v), q.s.v);
    if (q.s.t === 'k') t(N + ': carta-soluzione personaggio o luogo', REPERTORIO[q.s.v] && REPERTORIO[q.s.v].tipo !== 'scenario', q.s.v);
  });
});
console.log(`verifica-stanze: ${ok} superate, ${ko} fallite`);
process.exit(ko ? 1 : 0);
