// PROMESSI SPOSI ESCAPE ROOM — prova della «Guida passo passo» dell'officina (blocchi ASSISTENTE e ASSISTENTE-POSIZIONE di index.html).
// Uso:  node strumenti/prova-assistente.js
// Controlla: i passi (campi, lunghezze, lati, niente emoji, ogni selettore presente come attributo id/class nel markup o
// scritto dal codice dell'officina con id="…" (anche dentro una stringa, id=\"…\") o dagli aiutanti campo()/cartaScelta(),
// ogni «prepara» definito in Assistente), il calcolo della posizione (lato scelto quando c'è spazio, etichetta sempre dentro
// la finestra a 12 px dai bordi, freccia dal bordo dell'etichetta al bordo del bersaglio) su 1920×1080, 1024×768, 768×1024.
const fs = require('fs'), path = require('path'), vm = require('vm');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function taglia(nome) {
  const a = HTML.indexOf('/*' + nome + '-INIZIO*/'), b = HTML.indexOf('/*' + nome + '-FINE*/');
  if (a < 0 || b < a) throw new Error('blocco ' + nome + ' non trovato in index.html');
  return HTML.slice(a + ('/*' + nome + '-INIZIO*/').length, b);
}
const ctx = vm.createContext({});
vm.runInContext(taglia('ASSISTENTE') + '\n' + taglia('ASSISTENTE-POSIZIONE') + '\nthis.PASSI = PASSI_ASSISTENTE; this.pos = posizioneAssistente;', ctx);
const { PASSI, pos } = ctx;

let ok = 0, ko = 0;
const t = (nome, cond, extra) => { if (cond) ok++; else { ko++; console.log('  FALLITO:', nome, extra === undefined ? '' : JSON.stringify(extra)); } };

// ---------- i passi
t('fra 12 e 16 passi', PASSI.length >= 12 && PASSI.length <= 16, PASSI.length);
const LATI = ['auto', 'sopra', 'sotto', 'sinistra', 'destra'];
const ids = PASSI.map(p => p.id);
t('id unici', new Set(ids).size === ids.length, ids);
// gli id dei campi della scheda li scrivono due aiutanti dell'officina: si controlla che scrivano davvero id="${id}"
t('gli aiutanti campo() e cartaScelta() scrivono id="${id}"', /const campo = \(id,[\s\S]{0,300}?<input id="\$\{id\}"/.test(HTML) && /const cartaScelta = \(c, vuoto, id, scegli\)[\s\S]{0,400}?id="\$\{id\}"/.test(HTML));
const daAiutante = nome => new RegExp("\\bcampo\\('" + nome + "',").test(HTML) || new RegExp("\\bcartaScelta\\([^;\\n]*?, '" + nome + "', '").test(HTML);
PASSI.forEach((p, i) => {
  const n = 'passo ' + (i + 1) + ' (' + p.id + ')';
  t(n + ': campi', typeof p.id === 'string' && typeof p.bersaglio === 'string' && typeof p.titolo === 'string' && typeof p.testo === 'string');
  t(n + ': titolo al massimo 40 caratteri', p.titolo.length > 0 && p.titolo.length <= 40, p.titolo.length);
  t(n + ': testo al massimo 220 caratteri', p.testo.length > 20 && p.testo.length <= 220, p.testo.length);
  t(n + ': lato noto', LATI.includes(p.lato), p.lato);
  // ogni parte del selettore (#id o .classe) esiste davvero come attributo: id="…" (o id=\"…\" dentro una stringa),
  // class="… …"; per gli id scritti dagli aiutanti dell'officina, il nome passato come id a campo('…', …) o come terzo
  // argomento di cartaScelta(…, …, '…', …), che scrivono id="${id}". Una stringa qualunque fra apici non basta più.
  p.bersaglio.split(',').map(x => x.trim()).forEach(sel => {
    const m = /^([#.])([a-z][a-z0-9-]*)$/.exec(sel);
    t(n + ': selettore semplice ' + sel, !!m);
    if (!m) return;
    const nome = m[2];
    const c = m[1] === '#'
      ? HTML.includes('id="' + nome + '"') || HTML.includes('id=\\"' + nome + '\\"') || daAiutante(nome)
      : new RegExp('class="[^"]*\\b' + nome + '\\b').test(HTML);
    t(n + ': ' + sel + ' presente in index.html', c);
  });
  if (p.prepara !== undefined) t(n + ': prepara «' + p.prepara + '» definito in Assistente', new RegExp('\\b' + p.prepara + ':\\s*\\(').test(HTML), p.prepara);
});
t('primo passo: il capitolo', /capitolo/i.test(PASSI[0].titolo));
t('ultimo passo: collaudo e invio', /collauda/i.test(PASSI[PASSI.length - 1].titolo) && /invia/i.test(PASSI[PASSI.length - 1].testo));
const ORDINE = ['capitolo', 'titolo', 'protagonista', 'missione', 'estratto', 'copertina', 'striscia', 'vignetta', 'serratura', 'spinte', 'passo', 'contatori', 'salvataggio', 'collaudo'];
t('ordine della guida per i docenti', ORDINE.every((x, i) => i === 0 || ids.indexOf(x) > ids.indexOf(ORDINE[i - 1])), ids);
t('niente emoji nei passi', !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(JSON.stringify(PASSI)));
t('niente HTML nei passi (si scrivono con textContent)', !/[<>]/.test(JSON.stringify(PASSI)));
t('il codice dei passi non usa innerHTML', !/innerHTML/.test(taglia('ASSISTENTE')));

// ---------- la posizione
const M = 12, D = 40, EPS = 1;
const dentroFinestra = (r, v) => r.x >= M - EPS && r.y >= M - EPS && r.x + r.w <= v.w - M + EPS && r.y + r.h <= v.h - M + EPS;
const tra = (v, a, b) => v >= a - EPS && v <= b + EPS;
// un punto sul bordo di un rettangolo { l, t, r, b }
const sulBordo = (x, y, q) => ((Math.abs(x - q.l) <= EPS || Math.abs(x - q.r) <= EPS) && tra(y, q.t, q.b)) || ((Math.abs(y - q.t) <= EPS || Math.abs(y - q.b) <= EPS) && tra(x, q.l, q.r));
function controlla(nome, b, c, v, lato) {
  const r = pos(b, c, v, lato, { margine: M, distanza: D });
  t(nome + ': etichetta dentro la finestra a 12 px', dentroFinestra(r, v), r);
  if (r.freccia) {
    const f = r.freccia, k = { l: r.x, t: r.y, r: r.x + r.w, b: r.y + r.h };
    const q = { l: Math.max(b.left, 0), t: Math.max(b.top, 0), r: Math.min(b.left + b.width, v.w), b: Math.min(b.top + b.height, v.h) };
    t(nome + ': la freccia parte dal bordo dell\'etichetta', sulBordo(f.x1, f.y1, k), { f, k });
    t(nome + ': la freccia arriva sul bordo del bersaglio', sulBordo(f.x2, f.y2, q), { f, q });
    t(nome + ': la freccia non parte da dentro il bersaglio', !(f.x1 > q.l + EPS && f.x1 < q.r - EPS && f.y1 > q.t + EPS && f.y1 < q.b - EPS), { f, q });
  }
  return r;
}
const GRANDE = { w: 1920, h: 1080 }, IPAD = { w: 1024, h: 768 }, ALTO = { w: 768, h: 1024 }, CARTA = { w: 400, h: 240 };

let r = controlla('senza bersaglio', null, CARTA, GRANDE, 'auto');
t('senza bersaglio: al centro, senza freccia', r.lato === 'centro' && r.freccia === null && r.x === 760 && r.y === 420, r);
r = controlla('bersaglio fuori dalla finestra', { left: 100, top: 1200, width: 200, height: 40 }, CARTA, GRANDE, 'auto');
t('bersaglio fuori: al centro, senza freccia', r.lato === 'centro' && r.freccia === null, r);

r = controlla('campo in alto a sinistra', { left: 30, top: 200, width: 600, height: 60 }, CARTA, GRANDE, 'sotto');
t('campo in alto: etichetta sotto, con freccia verticale in su', r.lato === 'sotto' && r.freccia && r.freccia.y1 === r.y && r.freccia.y2 === 260 && r.freccia.y1 > r.freccia.y2, r);
r = controlla('pulsanti in fondo', { left: 400, top: 980, width: 500, height: 60 }, CARTA, GRANDE, 'auto');
t('in fondo: etichetta sopra', r.lato === 'sopra' && r.freccia && r.freccia.y1 === r.y + r.h && r.freccia.y2 === 980, r);
r = controlla('vignetta alta a sinistra', { left: 20, top: 150, width: 900, height: 900 }, CARTA, GRANDE, 'auto');
t('vignetta a sinistra: etichetta a destra', r.lato === 'destra' && r.freccia && r.freccia.x1 === r.x && r.freccia.x2 === 920, r);
r = controlla('cassetto del testo a destra', { left: 1500, top: 0, width: 420, height: 1080 }, CARTA, GRANDE, 'auto');
t('cassetto a destra: etichetta a sinistra', r.lato === 'sinistra' && r.freccia && r.freccia.x1 === r.x + r.w && r.freccia.x2 === 1500, r);
r = controlla('lato richiesto: sinistra', { left: 900, top: 400, width: 200, height: 60 }, CARTA, GRANDE, 'sinistra');
t('lato richiesto rispettato quando c\'è spazio', r.lato === 'sinistra', r);
r = controlla('lato richiesto senza spazio', { left: 40, top: 400, width: 200, height: 60 }, CARTA, GRANDE, 'sinistra');
t('lato richiesto senza spazio: ne sceglie un altro', r.lato !== 'sinistra' && r.freccia !== null, r);
r = controlla('lato richiesto sopra, bersaglio in cima', { left: 600, top: 20, width: 300, height: 50 }, CARTA, IPAD, 'sopra');
t('niente spazio sopra: va sotto', r.lato === 'sotto', r);
// bersaglio enorme: controlla() verifica già etichetta dentro la finestra e freccia (se c'è) da bordo a bordo
controlla('bersaglio grande quanto la finestra', { left: -6, top: -6, width: 1036, height: 780 }, CARTA, IPAD, 'auto');
r = controlla('bersaglio vicino al bordo destro (iPad)', { left: 900, top: 300, width: 118, height: 50 }, CARTA, IPAD, 'sotto');
t('vicino al bordo destro: etichetta spinta dentro, freccia sul bersaglio', r.lato === 'sotto' && r.x + r.w <= 1024 - 12 && r.freccia && r.freccia.x2 >= 900 && r.freccia.x2 <= 1018, r);
r = controlla('pulsante in fondo al cassetto (iPad)', { left: 820, top: 700, width: 190, height: 56 }, CARTA, IPAD, 'auto');
t('pulsante in fondo a destra: etichetta sopra o a sinistra', r.lato === 'sopra' || r.lato === 'sinistra', r);
r = controlla('etichetta più grande della finestra', { left: 100, top: 100, width: 50, height: 50 }, { w: 2000, h: 1200 }, IPAD, 'auto');
t('etichetta enorme: ristretta alla finestra meno i margini', r.w === 1000 && r.h === 744 && r.x === 12 && r.y === 12, r);

// a caso: migliaia di bersagli su tre finestre e tre misure di etichetta
let seme = 7;
const caso = () => { seme = (seme * 1103515245 + 12345) % 2147483648; return seme / 2147483648; };
let conFreccia = 0, casi = 0;
[GRANDE, IPAD, ALTO].forEach(v => [{ w: 400, h: 240 }, { w: 360, h: 320 }, { w: 300, h: 180 }].forEach(c => {
  for (let i = 0; i < 1500; i++) {
    const w = 10 + caso() * v.w * (caso() < 0.2 ? 1.1 : 0.5), h = 10 + caso() * v.h * (caso() < 0.2 ? 1.1 : 0.4);
    const b = { left: caso() * (v.w + 100) - 60, top: caso() * (v.h + 100) - 60, width: w, height: h };
    const lato = LATI[Math.floor(caso() * LATI.length)];
    const prima = ko;
    const x = controlla('caso ' + v.w + '×' + v.h + ' #' + i, b, c, v, lato);
    casi++; if (x.freccia) conFreccia++;
    // se il lato richiesto ci stava, dev'essere quello
    const q = { l: Math.max(b.left, 0), t: Math.max(b.top, 0), r: Math.min(b.left + b.width, v.w), b: Math.min(b.top + b.height, v.h) };
    const spazio = { sotto: v.h - q.b - M, sopra: q.t - M, destra: v.w - q.r - M, sinistra: q.l - M };
    const serve = { sotto: c.h + D, sopra: c.h + D, destra: c.w + D, sinistra: c.w + D };
    if (x.lato !== 'centro' && lato !== 'auto' && spazio[lato] >= serve[lato]) t('caso #' + i + ': lato richiesto scelto', x.lato === lato, { lato, x });
    // con un lato libero la freccia c'è sempre
    if (x.lato !== 'centro' && ['sotto', 'sopra', 'destra', 'sinistra'].some(s => spazio[s] >= serve[s])) t('caso #' + i + ': con spazio, la freccia c\'è', x.freccia !== null, { b, c, v, x });
    if (ko > prima + 5) break;
  }
}));
t('la maggior parte dei casi ha la freccia', conFreccia > casi * 0.6, { conFreccia, casi });

console.log(ko ? `prova-assistente: ${ok} riuscite, ${ko} FALLITE` : `prova-assistente: tutte le ${ok} prove riuscite`);
process.exit(ko ? 1 : 0);
