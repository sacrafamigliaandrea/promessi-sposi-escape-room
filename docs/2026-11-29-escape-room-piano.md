# Promessi Sposi Escape Room — piano di costruzione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** costruire l'app in cui gli studenti trasformano la tavola di un capitolo dei *Promessi Sposi* in una
escape room a 9 riquadri, il docente la approva e i compagni la giocano.

**Architecture:** un solo `index.html` (vanilla JS/CSS) con accanto le cartelle dei contenuti (`vignette/`,
`testo/`); archivio su Foglio Google con `promessisposi.gs`, derivato da `housesdash.gs`. Le regole che decidono
se una stanza è valida e se una serratura si apre stanno in un blocco `REGOLE` di `index.html`, copiato nello
script da `strumenti/sincronizza-script.js`: gioco e server danno sempre la stessa risposta.

**Tech Stack:** HTML/CSS/JS vanilla, Google Fonts; Google Apps Script (V8); Node 26 per le prove (nessun
pacchetto npm); Python 3 con Pillow 12 per il ritaglio; `gh` per GitHub; Vercel.

**Spec:** `docs/2026-11-29-escape-room-design.md` (approvato da Andrea il 29/11/2026). Il modello da cui si
copiano nomi, protocollo e difese è `~/Documents/ClaudeCode/Geometry_Dush/` (`README.md`, `housesdash.gs`,
`index.html`, `strumenti/`).

## Global Constraints

- Un solo `index.html` con CSS e JS in linea, vanilla, nessun framework, nessuna build, nessun npm. Dipendenze: solo Google Fonts.
- Mai emoji Unicode nell'interfaccia: icone SVG, CSS o badge di testo.
- Mai rosso: errori e avvisi in ambra; riscontri in ambra/ocra, verde oliva, azzurro lago.
- Colori di base: carta `#F4E8D0`, carta chiara `#FAF1DC`, sabbia `#C8B79A`, filetto `#82623E`, inchiostro `#3A2412`.
- Ottimizzata per 1920 × 1080 (monitor da 22"); utilizzabile su iPad in orizzontale. **Deve funzionare in SPIN Safe Browser su iPad** (richiesta di Andrea): motore WebKit dentro un'app con filtro dei contenuti. Niente `window.open`, download, Fullscreen API, service worker, `navigator.share` obbligatorio; audio solo dopo un tocco; domini necessari, da far sbloccare se il filtro li ferma: l'indirizzo Vercel dell'app, `script.google.com`, `script.googleusercontent.com`, `fonts.googleapis.com`, `fonts.gstatic.com`. Solo Pointer Events, `touch-action` sulle aree di tocco, `100dvh`.
- Il gioco non scrive nulla sul dispositivo: niente `localStorage`, `sessionStorage`, cookie, IndexedDB.
- Nessun dato personale: nickname di fantasia. Nessuna IA. **Niente Casate, punti né classifiche** (decisione di Andrea, 29/11/2026): al loro posto il badge «Taratura riuscita» sulla scheda della stanza.
- Testo degli studenti scritto nella pagina solo con `textContent`, mai come HTML.
- Nessun timer nel punteggio, nessuno «streak», nessuna ricompensa casuale, nessuna classifica dei singoli.
- Apps Script: scritture con pixel GET, letture e invii in JSONP; mai `|` nelle query (separatore `~`); colonne di testo in formato `@`; «Esegui come Me», accesso «Chiunque», Nuova versione a ogni modifica.
- La chiave docente vera non compare mai nel repository: in `promessisposi.gs` resta `'cambiami'`.
- Decodifica base64 a ciclo, mai `String.fromCharCode.apply`.
- Testo del romanzo: solo l'edizione 1840 di Wikisource, con credito (CC BY-SA).
- Crediti: prima riga da sola «Alessandro Manzoni, *I promessi sposi* (edizione 1840) — testo da Wikisource, CC BY-SA 4.0»; sotto, più piccolo e separato, «Illustrazioni originali per la scuola: Andrea Cerioli · Scuola Sacra Famiglia di Orzinuovi». Mai sulla stessa riga, mai l'illustratore prima di Manzoni.
- Ovunque compaia il testo del romanzo, sopra c'è `manzoni/7.webp` con «Il testo è quello dell'edizione definitiva del 1840» (componente `Testo.intestazione()`, Task 8). Il video `promessi_sposi.mp4` non entra nell'app né nel repository.
- Limiti misurati: richiesta GET allo script ≤ 10.500 caratteri, campo `dati` ≤ 9.000.
- Soluzioni tecniche risolte documentate nel README o in un commento nel codice.
- Nei crediti non compare «Coordinamento didattico: Prof.ssa L. Ferraboschi»; sede: solo Orzinuovi.

## Review Focus

1. **Rete che cade mentre si salva la bozza** (iPad lontano dal ripetitore): l'officina mostra «non salvata» in ambra e ritenta; non dice mai «salvata» se la risposta non è arrivata. Prova nel Task 11.
2. **Risposte scritte con la tastiera dell'iPad**, che mette la maiuscola iniziale e l'apostrofo tipografico (`L’Innominato`), o con accenti e spazi in più: devono aprire la serratura. Prova nel Task 4.
3. **Stesso codice personale su due dispositivi** (coppia che lavora su due iPad): vince l'ultimo salvataggio, nessuna riga doppia, chi riapre vede la versione più recente. Prova nel Task 6.
4. **Testo maldestro o malevolo**: `=HYPERLINK(...)`, `<b>`, `www.sito.it`, un nickname «Mario Rossi» con spazio. Formula neutralizzata, tag tolti, link rifiutato con il motivo, nickname ridotto ai caratteri ammessi. Prova nel Task 6.
5. **Stanza approvata su una revisione vecchia del capitolo**: esce dalla bacheca e l'autore la vede «da ricontrollare». Prova nel Task 6.

---

## Struttura dei file

```
index.html                 tutta l'app; blocchi marcati: CONFIG, CAPITOLI, REGOLE, GIOCO, STANZA-ESEMPIO
promessisposi.gs              Apps Script (non va online); blocco REGOLE-COPIA generato
vignette/NN/K.webp         vignetta K (1–9) del capitolo NN (01–38), didascalia compresa
vignette/NN/t.webp         tavola intera ridotta a 960 px di larghezza
repertorio/<tavola>/K.webp personaggi, luoghi, scenari (8 tavole, 72 immagini)
testo/NN.js                capitolo NN in capoversi
strumenti/ritaglia.py      tavole → vignette
strumenti/prepara-testo.py Wikisource → testo/NN.js
strumenti/agganci.html     controllo a occhio degli agganci vignetta → capoverso
strumenti/misura-limite.html  misura dal browser della lunghezza massima di una richiesta allo script
strumenti/prova-regole.js  prove del blocco REGOLE
strumenti/prova-gioco.js   prove del blocco GIOCO
strumenti/apps-script-finto.js   ambiente Apps Script in memoria (adattato da Houses Dash)
strumenti/prova-apps-script.js   prove di promessisposi.gs
strumenti/sincronizza-script.js  copia REGOLE e tabelle dei capitoli in promessisposi.gs
strumenti/server-prova.js  server locale: file statici + /exec finto con promessisposi.gs
stampabili/etichette-codice.html  12 etichette per il codice personale (da Houses Dash)
docs/                      design e piano (non vanno online)
README.md  .gitignore  .vercelignore  .claude/launch.json
```

Le prove girano con `node strumenti/<nome>.js` e stampano `N superate, M fallite`; escono con codice 1 se
qualcosa fallisce. Usano lo schema di `Geometry_Dush/strumenti/prova-apps-script.js` (funzione `t(nome, cond, extra)`).
I blocchi di `index.html` si caricano nelle prove ritagliandoli fra i loro segnaposto (`/*REGOLE-INIZIO*/ …
/*REGOLE-FINE*/`) ed eseguendoli con `vm` in un contesto che espone `CONFIG` e `CAPITOLI`.

---

### Task 1: Repository e struttura

**Files:**
- Create: `.gitignore`, `.vercelignore`, `README.md` (scheletro), `.claude/launch.json`
- Move: `docs/` resta com'è

**Interfaces:**
- Produces: repository `sacrafamigliaandrea/<nome>` su GitHub, ramo `main`, con i due documenti in `docs/`.

- [ ] **Step 1: Inizializzare git nella cartella**

Run: `git init -b main` in `/Users/sacrafamigliamac/Documents/ClaudeCode/Promessi_sposi`
Expected: `Initialized empty Git repository`

- [ ] **Step 2: Scrivere `.gitignore`**

Esclude: `/*.png` (tavole originali, 9–14 MB l'una: restano sul Mac), `*.mp4`, `.DS_Store`, `__pycache__/`, `.claude/settings.local.json`.
Non esclude `vignette/` e `testo/`: sono il contenuto dell'app.

- [ ] **Step 3: Scrivere `.vercelignore`**

Esclude: `*.png` nella radice, `*.mp4`, `*.gs`, `strumenti`, `stampabili`, `docs`, `.claude`, `README.md`.

- [ ] **Step 4: Scrivere lo scheletro di `README.md`**

Titolo, una riga su che cos'è, rimando a `docs/2026-11-29-escape-room-design.md`, sezione «File della
cartella» con la tabella dei file di questo piano, credito della fonte del testo:
«Testo: *I promessi sposi* (1840), Wikisource, CC BY-SA 4.0». Il resto si riempie nel Task 14.

- [ ] **Step 5: Scrivere `.claude/launch.json`**

Una configurazione `prova` con `runtimeExecutable: "node"`, `runtimeArgs: ["strumenti/server-prova.js"]`, `port: 8787`.

- [ ] **Step 6: Primo commit**

```bash
git add .gitignore .vercelignore README.md .claude/launch.json docs
git commit -m "Struttura del progetto, design e piano"
```

- [ ] **Step 7: Creare il repository su GitHub (solo dopo la conferma di Andrea su nome e visibilità)**

Run: `gh repo create sacrafamigliaandrea/<nome> --<public|private> --source . --remote origin --push`
Expected: URL del repository e `branch 'main' set up to track 'origin/main'`.
Nome: `promessi-sposi-escape-room` (creato pubblico il 29/11/2026). Vercel si collega nel Task 14.

---

### Task 2: Vignette

**Files:**
- Create: `strumenti/ritaglia.py`, `strumenti/prova-ritaglio.py`
- Create (generati): `vignette/01/1.webp` … `vignette/26/9.webp`, `vignette/NN/t.webp`

**Interfaces:**
- Produces: `vignette/NN/K.webp` (NN a due cifre, K da 1 a 9, ordine di lettura per righe), `vignette/NN/t.webp`. Le dimensioni in pixel di ogni vignetta vanno in `vignette/dimensioni.json`: `{"01": [[w,h], … 9 voci], …}`.

Misure di partenza [M, 26 tavole su 26, 2388 × 1792]: colonne delle vignette a x = 114–798, 850–1534,
1588–2272 (±2 px); la parte dipinta di ogni riga finisce a y = 684, 1172, 1660 e sotto c'è la targhetta della
didascalia. Lo script **cerca** i rettangoli delle cornici (filetto scuro su carta chiara) e usa queste misure
solo per controllarli: le tavole 27–38 potrebbero essere diverse.

- [ ] **Step 1: Scrivere `strumenti/prova-ritaglio.py`**

Per ogni capitolo presente in `vignette/`: 9 file `K.webp` più `t.webp`; ogni vignetta larga fra 660 e 700 px
e alta fra 420 e 500 px; nessun file oltre 160 KB; le vignette di una stessa riga hanno la stessa altezza ±4 px;
`dimensioni.json` coincide con i file. Uscita 1 se qualcosa non torna.

- [ ] **Step 2: Lanciarla e verificare che fallisca**

Run: `python3 strumenti/prova-ritaglio.py`
Expected: FALLITO, cartella `vignette/` assente.

- [ ] **Step 3: Scrivere `strumenti/ritaglia.py`**

`python3 strumenti/ritaglia.py [N …]` (senza argomenti: tutte le tavole `N.png` presenti). Trova le 9 cornici,
ritaglia ognuna comprendendo la targhetta della didascalia e 4 px di filetto, salva WebP qualità 82 a
dimensione nativa, più `t.webp` a 960 px. Se trova un numero di rettangoli diverso da 9, o rettangoli fuori di
oltre 20 px dalle misure di partenza, si ferma su quella tavola con un messaggio e non scrive nulla.
Commento in testa: come si usa quando arrivano le tavole 27–38.

- [ ] **Step 4: Lanciare ritaglio e prova**

Run: `python3 strumenti/ritaglia.py && python3 strumenti/prova-ritaglio.py`
Expected: `234 vignette`, `0 fallite`. Guardare a occhio `vignette/01/5.webp`, `vignette/08/1.webp`, `vignette/20/9.webp`: cornice intera, didascalia leggibile, nessun pezzo della vignetta accanto.

- [ ] **Step 5: Commit**

```bash
git add strumenti/ritaglia.py strumenti/prova-ritaglio.py vignette
git commit -m "Ritaglio delle 234 vignette dei capitoli I-XXVI"
```

---

### Task 3: Testo del romanzo

**Files:**
- Create: `strumenti/prepara-testo.py`, `strumenti/prova-testo.py`
- Create (generati): `testo/00.js` (Introduzione), `testo/01.js` … `testo/38.js`

**Interfaces:**
- Produces: ogni `testo/NN.js` contiene una sola chiamata
  `caricaTesto({ cap: N, rev: 1, titolo: 'Capitolo primo', fonte: '<url Wikisource>', capoversi: ['…', …] })`.
  `caricaTesto` è una funzione globale definita da chi carica il file (app o pagina di controllo).

- [ ] **Step 1: Scrivere `strumenti/prova-testo.py`**

Per ogni file: si carica con un `caricaTesto` finto; `cap` coincide col nome del file; almeno 20 capoversi;
totale parole fra 4.000 e 8.000 per i capitoli 1–38; nessun capoverso contiene `[p.`, `◄`, `►`, tag HTML,
`dc:` o numeri di pagina isolati; il capitolo I comincia con «Quel ramo del lago di Como» e il XXXVIII finisce
con «… a chi l'ha scritto e anche un pochino a chi l'ha raccomodato.» (verificare la frase esatta sul testo
scaricato e fissarla nella prova).

- [ ] **Step 2: Lanciarla e verificare che fallisca**

Run: `python3 strumenti/prova-testo.py` → Expected: FALLITO, cartella `testo/` assente.

- [ ] **Step 3: Scrivere `strumenti/prepara-testo.py`**

Legge `https://it.wikisource.org/w/api.php?action=parse&page=I_promessi_sposi_(1840)/Capitolo_<romano>&prop=text&format=json&formatversion=2`
(e `/Introduzione`), una richiesta alla volta con 2 secondi di pausa e fino a 4 tentativi se la risposta non è
JSON (il 29/11 il server ha respinto le richieste a raffica). User-Agent generico, nessun dato personale.
Toglie intestazioni, metadati `dc:`, numeri di pagina, note, didascalie delle immagini, navigazione;
divide nei capoversi dell'originale (`<p>`). Scrive i file in UTF-8 con le stringhe in JSON.

- [ ] **Step 4: Lanciare preparazione e prova**

Run: `python3 strumenti/prepara-testo.py && python3 strumenti/prova-testo.py`
Expected: 39 file, `0 fallite`. Peso totale fra 1,1 e 1,6 MB.

- [ ] **Step 5: Commit**

```bash
git add strumenti/prepara-testo.py strumenti/prova-testo.py testo
git commit -m "Testo del romanzo (1840) da Wikisource, diviso in capoversi"
```

---

### Task 4: Regole condivise

**Files:**
- Create: `index.html` (solo scheletro: `<head>`, `CONFIG`, `CAPITOLI` vuoto, blocco `REGOLE`)
- Create: `strumenti/prova-regole.js`

**Interfaces:**
- Produces, nel blocco `/*REGOLE-INIZIO*/ … /*REGOLE-FINE*/` (JavaScript puro, niente DOM, gira identico in Apps Script):
  - `normalizzaParola(s: string) → string`
  - `apre(serratura: Serratura, risposta: string) → boolean`
  - `problemiStanza(stanza: Stanza, limiti = CONFIG.LIMITI) → string[]` (vuoto = valida; messaggi in italiano per lo studente)
  - `contaIndizi(stanza) → number` · `pesoStanza(stanza) → number` (lunghezza di `codificaStanza`)
  - `codificaStanza(oggetto) → string` (JSON → UTF-8 → base64url) · `decodificaStanza(s: string) → oggetto | null`
  - `cyrb53(s, seed = 0) → number` (copia esatta da Houses Dash) · `aidDi(codice) → string` (`'a' + cyrb53(codice).toString(36)`, `''` se il codice non è valido)
  - `nuovoCodice() → string` · `codiceValido(s) → string | null` (restituisce il codice pulito, 9 caratteri, o null)
  - `diffDa(aiutiMedi: number) → 'facile' | 'media' | 'difficile'` (0–3 · 4–8 · 9 e oltre, soglie in `CONFIG.FASCE`)
  - `previsioneCentrata({ diff, giocate, uscite, aiuti }) → boolean` (uscite ≥ 5, uscite × 2 ≥ giocate, `diffDa(aiuti / uscite) === diff`)
- Formato della stanza (vale per gioco, officina, server):

```js
Stanza = { f: 1, cap: 8, rev: 1, tit: 'La notte degli imbrogli', cop: 's13' | null,
  pro: 'pp1',                       // protagonista: id di una carta personaggio (obbligatorio)
  mis: 'Renzo deve …',              // missione, 10–140 caratteri (obbligatoria)
  est: [capoverso, inizio, fine],   // estratto d'ingresso, 80–900 caratteri, dentro un capoverso (obbligatorio)
  r: [Riquadro × 9] }
Riquadro = {
  i: [{ x, y, t, k? }],    // indizi: coordinate intere 0–1000 sulla vignetta, t = frammento, k = id di una carta (facoltativo)
  c: 'consegna',
  s: Serratura,
  h: ['spinta 1', 'spinta 2'],
  p: [capoverso, inizio, fine] | null   // passo facoltativo, posizioni in caratteri
}
Serratura = { t: 'c', v: '273' }                  // codice
          | { t: 'p', v: 'Azzeccagarbugli' }      // parola
          | { t: 'o', v: ['Renzo', 'Lucia', 'Agnese'] }   // ordine giusto; il gioco mescola
          | { t: 'u', v: { x, y, r } }            // punto: zona sulla vignetta, r fra 30 e 150
          | { t: 'k', v: 'pp1' }                  // carta: id di un personaggio o di un luogo del repertorio
```

- Risposte (`apre`, scia del collaudo): codice e parola = testo digitato; ordine = indici dei cartellini nell'ordine scelto, come cifre (`'021'`); punto = `'x.y'`; carta = id della carta.
- Id delle carte: sigla della tavola + numero della vignetta (1–9). Sigle: `pp` personaggi_principali, `ps` personaggi_secondari, `ap` altri_personaggi, `a1` `a2` `a3` ambienti1–3 (carte), `s1` `s2` scenari1–2 (solo copertine). Il catalogo `REPERTORIO` (Task 5) dà per ogni id nome, ruolo e tipo (`personaggio` · `luogo` · `scenario`); `problemiStanza` rifiuta un `k`, una serratura carta o una `cop` che non ci sono, una serratura carta su uno scenario e una `cop` che non è uno scenario. Finché `REPERTORIO` è vuoto (prima del Task 5), le prove usano un catalogo di prova.
- Altre leve in `CONFIG` (sezione 12 del design), definite qui con questi valori e usate dai task successivi: `CAPITOLI_APERTI: 'tutti'`, `TESTO_AL_GIOCATORE: 'apertura'`, `RAGGIO_INDIZIO: 70`, `BOZZA_OGNI_SECONDI: 60`, `GIOCATE_PER_DATI: 5`, `PUNTI: { serratura: 1, uscita: 1, parere: 2, approvata: 40, versione2: 20, taratura: 30 }`, `TITOLO: 'Promessi Sposi Escape Room'`, `CREDITO: ''`, `URL_SCRIPT: ''`.
- `CONFIG.LIMITI = { indiziMin: 9, indiziMax: 18, perRiquadro: [1, 3], frammento: 80, consegna: 120, spinta: 100, cartellino: 24, carte: [3, 5], codice: [2, 4], parola: [2, 16], tipoMax: 3, passoMax: 600, titolo: [3, 32], raggio: [30, 150], missione: [10, 140], estratto: [80, 900], dati: 9000, richiesta: 10500 }`; `CONFIG.TOLLERANZA_PUNTO = 20`; `CONFIG.FASCE = [3, 8]`.

- [ ] **Step 1: Scrivere `strumenti/prova-regole.js`**

Funzione d'appoggio `stanzaValida()`: 9 riquadri, 2 indizi ciascuno (18, uno con carta `pp1`), serrature `c,p,o,u,k,c,p,o,u`, copertina `s13`.

```js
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
t('risposta vuota o assurda', !R.apre({ t: 'c', v: '273' }, '') && !R.apre({ t: 'u', v: { x: 1, y: 1, r: 30 } }, 'abc'));
t('stanza valida', R.problemiStanza(stanzaValida()).length === 0);
t('19 indizi', /indizi/.test(R.problemiStanza(con19indizi()).join()));
t('4 indizi in un riquadro', /indizi/.test(R.problemiStanza(con4inUno()).join()));
t('4 serrature dello stesso tipo', /serratur/.test(R.problemiStanza(quattroCodici()).join()));
t('8 riquadri', /riquadri/.test(R.problemiStanza(ottoRiquadri()).join()));
t('frammento di 81 caratteri', R.problemiStanza(frammentoLungo(81)).length === 1);
t('link nel testo', /indirizz/.test(R.problemiStanza(conTesto('vai su www.sito.it')).join()));
t('una spinta sola', R.problemiStanza(senzaSpinta2()).length === 1);
t('codice di 5 cifre', R.problemiStanza(codiceLungo('12345')).length === 1);
t('passo oltre il capitolo', /passo/.test(R.problemiStanza(passoFuori()).join()));
t('coordinate fuori dalla vignetta', R.problemiStanza(indizioA(1001, 10)).length === 1);
t('troppo pesante', /pesante/.test(R.problemiStanza(stanzaDiPeso(9001)).join()));
const s = stanzaValida(); s.r[0].c = 'perché «così» – ’Renzo’ e Lucia';
t('codifica andata e ritorno', JSON.stringify(R.decodificaStanza(R.codificaStanza(s))) === JSON.stringify(s));
t('codifica di 9000 caratteri senza errori', R.decodificaStanza(R.codificaStanza({ x: 'è'.repeat(4500) })).x.length === 4500);
t('codice illeggibile', R.decodificaStanza('!!!') === null);
const k = R.nuovoCodice();
t('codice personale', /^[2-9A-HJKMNP-Z]{9}$/.test(k) && R.codiceValido(k) === k);
t('codice con trattini e minuscole', R.codiceValido(k.toLowerCase().replace(/(...)(...)(...)/, '$1-$2 $3')) === k);
t('codice con un carattere cambiato', R.codiceValido(alteraUno(k)) === null);
t('aid come Houses Dash', R.aidDi(k) === 'a' + R.cyrb53(k).toString(36));
t('fasce', R.diffDa(3) === 'facile' && R.diffDa(3.5) === 'media' && R.diffDa(8) === 'media' && R.diffDa(9) === 'difficile');
t('previsione: pochi giocatori', !R.previsioneCentrata({ diff: 'facile', giocate: 4, uscite: 4, aiuti: 4 }));
t('previsione: tutti abbandonano', !R.previsioneCentrata({ diff: 'facile', giocate: 20, uscite: 5, aiuti: 5 }));
t('previsione centrata', R.previsioneCentrata({ diff: 'media', giocate: 8, uscite: 6, aiuti: 30 }));
```

`passoFuori()` e gli estratti usano un `CAPITOLI` di prova con `capoversi: [100, 1000]` per il capitolo 8; `stanzaValida()` ha `pro: 'pp1'`, una missione di 60 caratteri, `est: [1, 0, 300]`.

- [ ] **Step 2: Lanciarla e verificare che fallisca**

Run: `node strumenti/prova-regole.js` → Expected: errore, blocco `REGOLE` non trovato in `index.html`.

- [ ] **Step 3: Scrivere lo scheletro di `index.html` e il blocco `REGOLE`**

`nuovoCodice` e `codiceValido` seguono l'algoritmo di `Geometry_Dush/index.html` (righe 600–640: 8 caratteri
casuali con `crypto.getRandomValues` più 1 di controllo, alfabeto senza 0 1 I L O). `problemiStanza` legge le
lunghezze dei capoversi da `CAPITOLI[cap].capoversi` (array di numeri) per controllare il passo.
`normalizzaParola`: minuscole, `normalize('NFD')` senza segni diacritici, via spazi, apostrofi (`'` `’`),
trattini, punti. Link: `/(https?:|www\.|\.(it|com|org|net)\b)/i` in qualunque testo.

- [ ] **Step 4: Lanciare la prova**

Run: `node strumenti/prova-regole.js` → Expected: `0 fallite`.

- [ ] **Step 5: Commit**

```bash
git add index.html strumenti/prova-regole.js
git commit -m "Regole condivise: serrature, forma della stanza, codifica, codice personale"
```

---

### Task 5: Elenco dei capitoli e agganci al testo

**Files:**
- Modify: `index.html` (blocco `/*CAPITOLI-INIZIO*/ … /*CAPITOLI-FINE*/`)
- Create: `strumenti/agganci.html`, `strumenti/prova-capitoli.js`

**Interfaces:**
- Produces also (blocco `/*REPERTORIO-INIZIO*/ … /*REPERTORIO-FINE*/`): `REPERTORIO = { pp1: { nome: 'Renzo Tramaglino', ruolo: 'Il giovane filatore', tipo: 'personaggio', img: 'repertorio/personaggi_principali/1.webp' }, … }` per le 72 immagini, nomi e ruoli trascritti dalle didascalie (per gli scenari `ruolo` vuoto e `nome` = didascalia senza numero). Prova in `strumenti/prova-capitoli.js`: 72 voci, 27 personaggi, 27 luoghi, 18 scenari, ogni `img` esiste, `pp1.nome === 'Renzo Tramaglino'`, `a15.nome === 'Il castello dell’Innominato'` (verificare la grafia sulla tavola).
- Produces: `CAPITOLI = { 1: { rev: 1, titolo: 'Don Abbondio e i Bravi', didascalie: [9 stringhe], agganci: [9 indici di capoverso], capoversi: [lunghezze in caratteri], fuori: [numeri dei riquadri la cui scena è raccontata in un altro capitolo], disponibile: true }, … }` per i capitoli 1–38 (dal 27 in poi `disponibile: false`, didascalie e agganci vuoti).

- [ ] **Step 1: Scrivere `strumenti/prova-capitoli.js`**

Per ogni capitolo disponibile: 9 didascalie non vuote; 9 agganci crescenti o uguali, ognuno minore del numero
di capoversi di `testo/NN.js`; `capoversi` coincide con le lunghezze reali di `testo/NN.js`; titolo non vuoto.
Capitolo 1: `didascalie[4] === '«Questo matrimonio non s’ha da fare»'`.

- [ ] **Step 2: Lanciarla e verificare che fallisca**

Run: `node strumenti/prova-capitoli.js` → Expected: FALLITO, capitoli vuoti.

- [ ] **Step 3: Compilare `CAPITOLI`**

Titoli e didascalie si trascrivono guardando le tavole (sono incise nell'immagine). Gli agganci si scelgono
leggendo il capitolo: il capoverso in cui comincia la scena della vignetta. Le lunghezze dei capoversi le
scrive uno script d'appoggio dentro `strumenti/prova-capitoli.js --scrivi`.

- [ ] **Step 4: Scrivere `strumenti/agganci.html`**

Pagina che carica `index.html` come testo, estrae `CAPITOLI`, e per un capitolo scelto mostra le 9 vignette,
ognuna accanto al suo capoverso; si apre con `http://localhost:8787/strumenti/agganci.html`.

- [ ] **Step 5: Lanciare la prova e guardare la pagina**

Run: `node strumenti/prova-capitoli.js` → Expected: `0 fallite`. Nella pagina, capitoli I, VIII, XX: ogni capoverso racconta la scena della sua vignetta.

- [ ] **Step 6: Commit**

```bash
git add index.html strumenti/agganci.html strumenti/prova-capitoli.js
git commit -m "Elenco dei capitoli con didascalie e agganci al testo"
```

---

### Task 6: Apps Script — stanze, bozze, controllo, moderazione

**Files:**
- Create: `promessisposi.gs` (partendo da una copia di `Geometry_Dush/housesdash.gs`)
- Create: `strumenti/apps-script-finto.js` (copia di quello di Houses Dash, con `Utilities` invariato)
- Create: `strumenti/sincronizza-script.js`, `strumenti/prova-apps-script.js`, `strumenti/misura-limite.html`

**Interfaces:**
- Consumes: blocco `REGOLE` e tabella `CAPITOLI` (Task 4 e 5).
- Produces: fra `/*REGOLE-COPIA-INIZIO` e `/*REGOLE-COPIA-FINE*/` lo script contiene il blocco `REGOLE`, `const LIMITI = …`, `const TOLLERANZA_PUNTO = …`, `const FASCE = …`, `const CAPITOLI = { N: { rev, capoversi } }` (solo questi due campi) e `const REPERTORIO = { id: { tipo } }` (solo il tipo).
- Foglio `Stanze`, colonne in quest'ordine: `chiave, sid, v, stato, aid, nick, casa, cap, titolo, diff, dati, scia, deb, creato, salvato, giocate, uscite, aiuti, f, g, d, riquadri, sblocchi, crediti, nota, rivedere`. Le prime 13 in formato `@`. `chiave = sid + '~' + v`. `riquadri` = `'r'` + 54 numeri separati da `.` (per ognuno dei 9: aperture, errori, spinte, soluzioni, più riuscito, ripensato). `sblocchi` = `'s'` + 5 numeri. `rivedere` = 9 caratteri `0`/`1`.
- Stati: `bozza`, `attesa`, `rivedere`, `approvato`, `nascosto`.
- Azioni (oltre a quelle ereditate senza modifiche `presente`, `punti`, `classifica`, `azzera`):

| Azione | Parametri | Risposta |
|---|---|---|
| `bozza` (JSONP) | `codice, sid, v, cap, titolo, nick, casa, dati` | `{ ok, salvato }` · errori `codice`, `in-attesa`, `approvata`, `altro-autore`, `troppe`, `pesante` |
| `invia` (JSONP) | `codice, sid, v, cap, titolo, nick, casa, diff, dati, scia, deb` | `{ ok, stato: 'attesa' }` · `{ ok:false, errore:'controllo', motivo }` |
| `stanze` (JSONP) | — | `{ ok, stanze: [{ sid, v, cap, titolo, nick, casa, diff, fedele, cop, pro, mis, giocate, uscite, aiuti, creato }] }` (senza `dati`: `cop`, `pro`, `mis` estratti dalla stanza decodificata; esclude le stanze con `rev` superato) |
| `stanza` (JSONP) | `sid, v` | `{ ok, sid, v, nick, casa, diff, dati }` (solo approvate e con `rev` attuale) |
| `autore` (JSONP) | `codice` | tutte le righe dell'autore, complete, con `nota`, `rivedere`, `crediti` e `superata: true` se `rev` non è più attuale |
| `coda` (JSONP, docente) | `chiave` | come Houses Dash; ogni stanza non in bacheca porta `verifica` = esito di `controlla_` rifatto ora |
| `modera` (JSONP, docente) | `chiave, sid, v, stato, rivedere, nota` | `rivedere` chiede almeno un `1` e una nota da 3 a 200 caratteri; `approvato` solo se `controlla_` passa |

- `sid` = `/^S[0-9a-z]{6,16}$/`; l'autore si ricava sempre dal `codice` sul server (`aidDi`), mai da un `aid` mandato dal dispositivo. `MAX_PER_AUTORE = 12` righe.
- `controlla_(dati, scia, cap) → { ok:true, indizi, fedele } | { ok:false, motivo }`: decodifica, `cap` coincide, `rev` attuale, `problemiStanza` vuoto, la scia (`codificaStanza` di un array di 9 risposte) apre tutte e 9 le serrature con `apre`. `fedele` = passo presente in tutti e 9.

- [ ] **Step 1: Scrivere `strumenti/prova-apps-script.js` (stanze, bozze, controllo, moderazione)**

Con `creaAmbiente('promessisposi.gs', { sostituisci: [["const CHIAVE_DOCENTE = 'cambiami';", "const CHIAVE_DOCENTE = 'prova-chiave-lunga'"]] })`:

```js
t('risposta di base', g.json({}).servizio === 'Promessi Sposi Escape Room');
t('bozza salvata', g.json(bozza(K1, 'Sabc12345', 1)).ok === true);
t('bozza riscritta, nessuna riga doppia', g.json(bozza(K1, 'Sabc12345', 1, altraStanza)).ok && righeDi('Sabc12345~1') === 1);
t('stesso codice da due dispositivi: vince l’ultimo', decodifica(g.json({ action: 'autore', codice: K1 }).stanze[0].dati).tit === altraStanza.tit);
t('bozza di un altro autore', g.json(bozza(K2, 'Sabc12345', 1)).errore === 'altro-autore');
t('bozza con codice sbagliato', g.json(bozza('AAAAAAAAA', 'Sxyz12345', 1)).errore === 'codice');
t('invio con collaudo che non apre il riquadro 7', g.json(invia(K1, 'Sabc12345', 1, { sciaSbagliataAl: 6 })).motivo.includes('7'));
t('invio con 19 indizi', /indizi/.test(g.json(invia(K1, 'Sabc12345', 1, { stanza: con19indizi() })).motivo));
t('invio valido → attesa', g.json(invia(K1, 'Sabc12345', 1)).stato === 'attesa');
t('bozza su stanza in attesa', g.json(bozza(K1, 'Sabc12345', 1)).errore === 'in-attesa');
t('nessuna stanza in bacheca prima dell’approvazione', g.json({ action: 'stanze' }).stanze.length === 0);
t('rimanda senza nota', g.json(modera('Sabc12345', 1, 'rivedere', '000010000', '')).ok === false);
t('rimanda con nota', g.json(modera('Sabc12345', 1, 'rivedere', '000010000', 'Il codice del 5 non torna col testo')).ok);
t('l’autore legge la nota', g.json({ action: 'autore', codice: K1 }).stanze[0].nota.startsWith('Il codice'));
t('dopo il rimando la bozza si può salvare', g.json(bozza(K1, 'Sabc12345', 1)).ok);
t('approvazione', g.json(invia(K1, 'Sabc12345', 1)).ok && g.json(modera('Sabc12345', 1, 'approvato')).ok);
t('in bacheca senza dati', (s => s.sid === 'Sabc12345' && !('dati' in s))(g.json({ action: 'stanze' }).stanze[0]));
t('stanza intera', decodifica(g.json({ action: 'stanza', sid: 'Sabc12345', v: 1 }).dati).r.length === 9);
t('formula neutralizzata', !/^[=+\-@]/.test(rigaDi('Sdef12345~1')[TITOLO]));   // titolo inviato '=HYPERLINK("x")'
t('tag tolti dal nickname', !/[<>]/.test(rigaDi('Sdef12345~1')[NICK]));
t('nickname con spazio ridotto', rigaDi('Sghi12345~1')[NICK] === 'MarioRossi');     // poi lo vede il docente
t('link rifiutato', /indirizz/.test(g.json(invia(K3, 'Slnk12345', 1, { testo: 'www.sito.it' })).motivo));
t('richiesta oltre il tetto', g.json(bozza(K1, 'Sbig12345', 1, stanzaDiPeso(9001))).errore === 'pesante');
// revisione del capitolo superata: si rilancia lo script con CAPITOLI[8].rev = 2
t('stanza vecchia fuori dalla bacheca', g2.json({ action: 'stanze' }).stanze.length === 0);
t('l’autore la vede superata', g2.json({ action: 'autore', codice: K1 }).stanze[0].superata === true);
t('approvare una stanza superata', g2.json(modera('Sabc12345', 1, 'approvato')).errore === 'controllo');
t('blocco REGOLE allineato', require('./sincronizza-script.js').allineato());
```

Più, invariate da Houses Dash: chiave debole, 10 tentativi in 10 minuti, sblocco, JSONP con callback valido e callback pericoloso ignorato.

- [ ] **Step 2: Lanciarla e verificare che fallisca**

Run: `node strumenti/prova-apps-script.js` → Expected: errore, `promessisposi.gs` assente.

- [ ] **Step 3: Scrivere `strumenti/sincronizza-script.js`**

Come quello di Houses Dash: copia il blocco `REGOLE` di `index.html` fra i segnaposto di `promessisposi.gs`,
aggiunge `LIMITI`, `TOLLERANZA_PUNTO`, `FASCE` da `CONFIG` e `rev` e `capoversi` da `CAPITOLI`; `--controlla`
esce con 1 se le copie divergono; esporta `allineato()`.

- [ ] **Step 4: Scrivere `promessisposi.gs`**

Partire da `housesdash.gs`: tenere intestazione d'installazione (con i nomi nuovi), costanti, `doGet`,
`risposta_`, `foglio_`, `righe_`, `conBlocco_`, cache, classifica, `testo_`, `uguali_`, `docente_`,
`sbloccaAreaDocente`, `onOpen` (menu «Promessi Sposi Escape Room»), avvisi. Togliere fisica, scia e livelli; scrivere le
azioni della tabella. `INDIRIZZO_GIOCO` resta da compilare nel Task 14. Nickname: `testo_(p.nick, 14)` poi solo
`[A-Za-z0-9_À-ÿ]`, minimo 3. Titolo: `testo_(p.titolo, 32)`, minimo 3. `stanze_` in cache 20 secondi
come `livelli_`.

- [ ] **Step 5: Sincronizzare e lanciare la prova**

Run: `node strumenti/sincronizza-script.js && node strumenti/prova-apps-script.js` → Expected: `0 fallite`.

- [ ] **Step 6: Scrivere `strumenti/misura-limite.html` e misurare dal browser**

Pagina che, con `?script=<url /exec>`, chiama in JSONP l'azione di base con un parametro di riempimento di
8.000, 10.500, 12.000 e 14.000 caratteri e scrive quali risposte arrivano. Aprirla nel browser dell'app con
l'indirizzo dello script di Houses Dash già distribuito (sola lettura).
Expected: 10.500 arriva. Se non arriva: aggiungere al Task 6 l'invio in due parti (`invia` con `parte=1|2`,
riquadri 1–5 e 6–9, ricomposti dal server sotto blocco prima del controllo) con le sue prove, e chiedere ad
Andrea di ripetere la misura su un iPad.

- [ ] **Step 7: Commit**

```bash
git add promessisposi.gs strumenti/apps-script-finto.js strumenti/sincronizza-script.js strumenti/prova-apps-script.js strumenti/misura-limite.html
git commit -m "Apps Script: bozze, invio con controllo a monte, bacheca, moderazione con nota"
```

---

### Task 7: Apps Script — dati di gioco, premi, avvisi

**Files:**
- Modify: `promessisposi.gs`, `strumenti/prova-apps-script.js`

**Interfaces:**
- Produces, scritture con pixel GET (rispondono `{ok}` ma nessuno le legge):

| Azione | Parametri | Effetto (solo su stanze approvate) |
|---|---|---|
| `entra` | `sid, v` | `giocate + 1` |
| `passo` | `sid, v, r (0–8), e, s, l` | aperture del riquadro `r` + 1, errori + e, spinte + s, soluzioni + l (e, s, l fra 0 e 50) |
| `uscita` | `sid, v, s, l` | `uscite + 1`, `aiuti + s + l` (s, l fra 0 e 50) |
| `voto` | `sid, v, voto (f·g·d), m (0–8), q (0–8), k (1–5)` | parere; più riuscito + 1 su `m`; ripensato + 1 su `q`; `sblocchi[k-1] + 1` |

- `ritira`: come Houses Dash con `cosa` ∈ `p` (approvata), `v` (versione ≥ 2 approvata), `t` (solo se `previsioneCentrata` sulla riga).
- **Avviso via mail a ogni consegna** [richiesta esplicita di Andrea]: quando uno studente invia una stanza e questa entra in
  `attesa` (anche dopo un rimando), il docente riceve una mail, raggruppata come in Houses Dash (`daAvvisare_`, attivatore ogni
  `AVVISI_OGNI_MINUTI = 5`, al massimo `MAX_AVVISI_AL_GIORNO = 30`, `attivaAvvisi` / `disattivaAvvisi`, voce nel menu del Foglio).
  La mail riporta titolo, capitolo, protagonista, missione, nickname, Casata, difficoltà, versione e il link
  `INDIRIZZO_GIOCO + '/?docente=1'`, che apre l'app direttamente sulla richiesta della chiave docente. Mai la chiave, mai codici
  personali o firme. Una stanza approvata compare subito in bacheca (cache delle stanze svuotata da `modera`).

- [ ] **Step 1: Aggiungere le prove**

```js
t('entra conta la giocata', (g.px({ action: 'entra', sid, v: 1 }), riga()[GIOCATE] === 1));
t('passo sul riquadro 3', (g.px({ action: 'passo', sid, v: 1, r: 2, e: 2, s: 1, l: 0 }), riquadri()[2].join() === '1,2,1,0,0,0'));
t('abbandono: entra senza uscita non tocca gli aiuti', riga()[USCITE] === 0 && riga()[AIUTI] === 0);
t('uscita', (g.px({ action: 'uscita', sid, v: 1, s: 3, l: 1 }), riga()[USCITE] === 1 && riga()[AIUTI] === 4));
t('valori assurdi tagliati', (g.px({ action: 'passo', sid, v: 1, r: 9, e: 999 }), riquadri().length === 9 && riquadri()[8][1] <= 50));
t('voto completo', (g.px({ action: 'voto', sid, v: 1, voto: 'g', m: 4, q: 6, k: 2 }), riga()[G] === 1 && riquadri()[4][4] === 1 && riquadri()[6][5] === 1 && sblocchi()[1] === 1));
t('dati su stanza non approvata ignorati', (g.px({ action: 'entra', sid: sidInAttesa, v: 1 }), rigaDi(sidInAttesa + '~1')[GIOCATE] === 0));
t('premio di pubblicazione una volta sola', ritira('p').nuovo === true && ritira('p').nuovo === false);
t('taratura non centrata', ritira('t').nuovo === false);
t('taratura centrata', (portaA({ giocate: 8, uscite: 6, aiuti: 30, diff: 'media' }), ritira('t').nuovo === true));
t('una mail raggruppata per giro', mailDopoTreInvii().length === 1);
t('la mail porta protagonista, missione e link all’area docente', (m => m.body.includes('Renzo') && m.body.includes('/?docente=1') && !m.body.includes('prova-chiave-lunga'))(mailDopoTreInvii()[0]));
t('rinvio dopo un rimando: nuovo avviso', avvisoDopoRimandoERinvio() === true);
t('approvata: subito in bacheca', (approva(), g.json({ action: 'stanze' }).stanze.some(x => x.sid === sid)));
```

- [ ] **Step 2: Lanciarle e verificare che falliscano**

Run: `node strumenti/prova-apps-script.js` → Expected: FALLITO sulle nuove voci.

- [ ] **Step 3: Scrivere `entra_`, `passo_`, `uscita_`, `voto_`, adattare `ritira_` e i testi delle mail**

- [ ] **Step 4: Lanciare la prova**

Run: `node strumenti/sincronizza-script.js --controlla && node strumenti/prova-apps-script.js` → Expected: `0 fallite`.

- [ ] **Step 5: Commit**

```bash
git add promessisposi.gs strumenti/prova-apps-script.js
git commit -m "Apps Script: dati delle giocate per riquadro, premi, avvisi via mail"
```

---

### Task 8: Interfaccia di base, veste pergamena, server di prova

**Files:**
- Modify: `index.html`
- Create: `strumenti/server-prova.js`, `stampabili/etichette-codice.html` (copia da Houses Dash con titolo cambiato)

**Interfaces:**
- Produces:
  - `Rete.pixel(p: object)` · `Rete.jsonp(p: object, ms = 10000) → Promise<object>` · `Rete.attiva: boolean` — l'indirizzo è `CONFIG.URL_SCRIPT`, oppure `?script=` **solo** se `location.hostname` è `localhost` o `127.0.0.1`.
  - `S` = stato della sessione (`nick`, `casa`, `codice`, `puntiOggi`, `idPartita`), mai salvato; `salva()` vuota come in Houses Dash.
  - `mostra(idSchermata)` · `Modale.apri(html)` / `Modale.chiudi()` (contenuto nuovo a ogni apertura, come Houses Dash).
  - `caricaTesto(dati)` globale e `Testo.capitolo(n) → Promise<{ capoversi }>` (carica `testo/NN.js` con un `<script>`, una volta sola).
  - Schermate: `avvio`, `menu`, `bacheca`, `gioco`, `officina`, `mie`, `docente`.
  - `strumenti/server-prova.js`: `http://localhost:8787` serve i file della cartella; `/exec` esegue `promessisposi.gs` in `apps-script-finto.js` (chiave `prova-chiave-lunga`), con il foglio in memoria e `?reset=1` per svuotarlo.

- [ ] **Step 1: Scrivere `strumenti/server-prova.js` e aprirlo nel browser dell'app**

Run: configurazione `prova` di `.claude/launch.json`. Expected: `http://localhost:8787/?script=http://localhost:8787/exec` risponde.

- [ ] **Step 2: Costruire veste e schermate**

Variabili CSS con i colori dei Global Constraints; cartiglio per i titoli (maiuscoletto con grazie,
Google Fonts), filetto per le cornici, targhette per le didascalie, carattere molto leggibile per i testi.
Avvio con la tavola del capitolo I come fondo velato e il pulsante «Entra»; menu con Casata, nickname,
codice personale («Ne ho già uno»), Bacheca, Officina, Le mie stanze, classifica di oggi, area docente.
Senza script: riquadro ambra «Modalità prova: nulla viene salvato né pubblicato».

- [ ] **Step 3: Verificare nel browser**

A 1920 × 1080 e a 1024 × 768 (iPad orizzontale): tutte le schermate raggiungibili; con «Ne ho già uno» un
codice sbagliato dà un avviso ambra; ricaricando la pagina Casata, nickname e codice spariscono;
`localStorage.length === 0`, `sessionStorage.length === 0`, `document.cookie === ''`; console senza errori;
nessun carattere fuori dal Basic Multilingual Plane nel file (`grep -P '[\x{1F000}-\x{1FFFF}]' index.html` vuoto).

- [ ] **Step 4: Commit**

```bash
git add index.html strumenti/server-prova.js stampabili/etichette-codice.html
git commit -m "Interfaccia di base in stile pergamena, rete, server di prova"
```

---

### Task 8b: Togliere Casate, punti e classifica

Decisione di Andrea (29/11/2026). Toglie quanto ereditato da Houses Dash e già costruito nei Task 6–8.

**Files:**
- Modify: `promessisposi.gs`, `strumenti/prova-apps-script.js`, `strumenti/apps-script-finto.js` se serve, `strumenti/sincronizza-script.js` se serve, `index.html`, `docs` no

**Interfaces:**
- Produces: script senza `presente`, `punti`, `classifica`, `azzera`, `ritira`, foglio `Partite`, costanti `CASE`, `MAX_PUNTI`, `AZZERA_OGNI_NOTTE`; foglio `Stanze` senza le colonne `casa` e `crediti` (le altre restano nell'ordine attuale); parametro `casa` ignorato da `bozza` e `invia`; `stanze` e `autore` portano `tarata: previsioneCentrata(riga)`; la mail di avviso senza Casata. Interfaccia senza scelta della Casata, senza classifica, `S` senza `casa` e `puntiOggi`.

- [ ] **Step 1: Prove** — in `prova-apps-script.js` togliere le prove di classifica, azzeramento e premi; aggiungere: `t('azioni tolte', ['presente','punti','classifica','azzera','ritira'].every(a => g.json({ action: a }).servizio === 'Promessi Sposi Escape Room'))` (un'azione sconosciuta dà la risposta di base), `t('colonne senza casa e crediti', !INTESTAZIONI.includes('casa') && !INTESTAZIONI.includes('crediti'))`, `t('tarata in bacheca', stanzaPortataA({ giocate: 8, uscite: 6, aiuti: 30, diff: 'media' }).tarata === true)`, `t('mail senza Casata', !/casat/i.test(mailDopoTreInvii()[0].body))`.
- [ ] **Step 2: Lanciarle e vederle fallire.**
- [ ] **Step 3: Togliere dallo script e dall'interfaccia** quanto elencato in Interfaces; menu con nickname, codice personale, collegamenti, area docente.
- [ ] **Step 4: Verificare** — `node strumenti/prova-regole.js`, `node strumenti/sincronizza-script.js --controlla`, `node strumenti/prova-apps-script.js`, `node strumenti/prova-capitoli.js`; nel browser: menu senza Casate e classifica a 1920×1080 e 1024×768, console senza errori.
- [ ] **Step 5: Commit** — `git commit -m "Via Casate, punti e classifica"`

### Task 8c: Pagina di controllo per SPIN Safe Browser

Da eseguire subito dopo il Task 9: serve ad Andrea per provare sugli iPad della scuola, prima del resto, che il filtro di SPIN non blocchi ciò da cui l'app dipende.

**Files:**
- Create: `prova-dispositivo.html` (nella radice, va online con l'app; nessun dato personale, sola lettura)

- [ ] **Step 1:** Pagina autonoma (CSS e JS in linea, stessa veste pergamena) che esegue e mostra in una tabella, con esito verde oliva / ambra e una frase chiara per ogni riga: browser e versione (user agent), larghezza e altezza dello schermo; caricamento dei caratteri Google Fonts (`document.fonts.check`); immagine WebP (`vignette/01/1.webp`); un `testo/01.js` caricato con `<script>`; JSONP verso `CONFIG.URL_SCRIPT` letto da `index.html` (azione di base, attende `servizio: 'Promessi Sposi Escape Room'`) e, se risponde, `action=stanze`; richiesta JSONP lunga 10.500 caratteri; Pointer Events (`window.PointerEvent`); attributo `inert` (`'inert' in HTMLElement.prototype`); `100dvh` (`CSS.supports('height','100dvh')`); `String.prototype.normalize`; riproduzione di un breve suono dopo il tocco di un pulsante (Web Audio, nessun file); storage non usato. In fondo: «Fai una foto a questa pagina e mandala al docente» e l'elenco dei domini da sbloccare se una riga è ambra.
- [ ] **Step 2:** Verifica nel browser dell'app a 1024×768: tutte le righe verdi con il server di prova (`?script=` accettato solo in locale) e con lo script reale in sola lettura.
- [ ] **Step 3:** Commit — `git commit -m "Pagina di controllo per SPIN Safe Browser"`

### Task 9: Motore di gioco e stanza d'esempio

**Files:**
- Modify: `index.html` (blocchi `/*GIOCO-INIZIO*/ … /*GIOCO-FINE*/` e `/*STANZA-ESEMPIO*/`, schermata `gioco`)
- Create: `strumenti/prova-gioco.js`

**Interfaces:**
- Consumes: `apre`, `Stanza` (Task 4).
- Produces (blocco `GIOCO`, puro, senza DOM):
  - `carteTrovate(p) → string[]` (id delle carte degli indizi trovati, in ordine di ritrovamento, senza doppioni)
  - `nuovaPartita(stanza) → Partita` con `attivo` (0–8), `aperti` (0–9), `trovati[9]` (indici degli indizi trovati), `errori[9]`, `spinte[9]`, `soluzioni[9]`, `fine: boolean`
  - `tocca(p, x, y) → indice dell'indizio trovato | -1` (raggio `CONFIG.RAGGIO_INDIZIO = 70`, solo nel riquadro attivo)
  - `prova(p, risposta) → { ok: boolean }` (se ok apre il riquadro successivo; la nona apre l'uscita)
  - `aiuto(p) → { livello: 1 | 2 | 3, testo: string | null }` (1 e 2 = spinte dell'autore, 3 = soluzione: apre il riquadro)
  - `rivedi(p, k)` (torna a un riquadro già aperto senza cambiare `attivo`)
  - `riepilogo(p) → { aperte, spinte, soluzioni, errori }` (nessun punteggio)
- `STANZA_ESEMPIO` sul capitolo I, scritta e verificata sul testo, valida per `problemiStanza`; usa tutti e quattro i tipi di serratura.

- [ ] **Step 1: Scrivere `strumenti/prova-gioco.js`**

```js
const p = G.nuovaPartita(stanza);
t('si parte dal riquadro 1', p.attivo === 0 && p.aperti === 0 && !p.fine);
t('tocco lontano', G.tocca(p, 0, 0) === -1);
t('tocco sull’indizio', G.tocca(p, stanza.r[0].i[0].x + 50, stanza.r[0].i[0].y) === 0 && p.trovati[0].includes(0));
t('risposta sbagliata non blocca', !G.prova(p, 'no').ok && p.errori[0] === 1 && p.attivo === 0);
t('prima spinta', G.aiuto(p).testo === stanza.r[0].h[0] && p.spinte[0] === 1);
t('seconda spinta', G.aiuto(p).testo === stanza.r[0].h[1] && p.spinte[0] === 2);
t('soluzione apre e costa il punto', G.aiuto(p).livello === 3 && p.soluzioni[0] === 1 && p.attivo === 1);
t('risposta giusta apre', G.prova(p, risposta(stanza.r[1])).ok && p.attivo === 2);
t('indizio di un riquadro non ancora aperto', G.tocca(p, stanza.r[5].i[0].x, stanza.r[5].i[0].y) === -1 || stanza.r[5].i[0].x === stanza.r[2].i[0].x);
G.rivedi(p, 0); t('rivedere non cambia il riquadro attivo', p.attivo === 2);
apriTutte(p);
t('uscita', p.fine && p.aperti === 9);
t('riepilogo: 9 aperte, 1 soluzione, 2 spinte', (r => r.aperte === 9 && r.soluzioni === 1 && r.spinte === 2)(G.riepilogo(p)));
t('stanza d’esempio valida', R.problemiStanza(STANZA_ESEMPIO).length === 0);
t('carta trovata nel taccuino', G.carteTrovate(p).includes(cartaDelPrimoIndizioConCarta(stanza)));
t('stanza d’esempio sul capitolo I con i 5 tipi', STANZA_ESEMPIO.cap === 1 && new Set(STANZA_ESEMPIO.r.map(q => q.s.t)).size === 5);
t('stanza d’esempio con protagonista don Abbondio', STANZA_ESEMPIO.pro === 'pp3' && REPERTORIO.pp3.nome === 'Don Abbondio' && STANZA_ESEMPIO.mis.length >= 10);
```

- [ ] **Step 2: Lanciarla e verificare che fallisca**

Run: `node strumenti/prova-gioco.js` → Expected: errore, blocco `GIOCO` assente.

- [ ] **Step 3: Scrivere il blocco `GIOCO` e la stanza d'esempio**

- [ ] **Step 4: Lanciare la prova**

Run: `node strumenti/prova-gioco.js` → Expected: `0 fallite`.

- [ ] **Step 5: Schermata `gioco` prima in bianco e nero**

Un riquadro giocabile con pulsanti grezzi (vignetta, tocco, taccuino, serratura, aiuto): giocare la stanza
d'esempio dall'inizio alla fine. Solo dopo, la veste: mappa della tavola con celle sigillate (sabbia), riquadro
attivo grande, taccuino con «indizi trovati 1 di 2» e le carte trovate (immagine e nome), serratura del
tipo giusto (cifre, campo parola, cartellini da riordinare toccandoli in sequenza, tocco sulla vignetta,
repertorio intero di personaggi e luoghi da cui scegliere la carta, con le carte già trovate in evidenza),
schermata d'uscita con lo scenario di copertina come fondo, aiuto con il costo detto prima,
passo del romanzo all'apertura secondo `CONFIG.TESTO_AL_GIOCATORE` (`'apertura'` predefinito, `'mai'`,
`'sempre'` = pannello del testo senza ricerca). Riscontri sul compito («Non è questo. Hai trovato tutti e 2
gli indizi?»), mai sulla persona. Nessun timer.
**Finestra d'ingresso** (`Modale`): copertina, protagonista con immagine e nome, missione, estratto del capitolo
(caricato da `testo/NN.js` con le posizioni di `est`) con la firma «Manzoni, capitolo …»; pulsante «Entra nella
stanza». Pulsante «La missione» sempre visibile durante il gioco per riaprirla. Uscita: «<nome del protagonista>
ce l'ha fatta». Nel testo dell'interfaccia il protagonista è il soggetto («Aiuta Renzo ad aprire…»).
Tutorial della stanza d'esempio nei quattro momenti (contesto → obiettivo → come si gioca → riassunto), primi
due riquadri guidati.

- [ ] **Step 6: Verificare nel browser**

Stanza d'esempio giocata tre volte per intero (una chiedendo tutte le soluzioni), a 1920 × 1080 e a
1024 × 768, con il mouse e con il tocco emulato; serratura «ordine» e «punto» usabili senza tastiera; console
senza errori.

- [ ] **Step 7: Commit**

```bash
git add index.html strumenti/prova-gioco.js
git commit -m "Motore di gioco, schermata del riquadro, stanza d'esempio sul capitolo I"
```

---

### Task 10: Bacheca, giocata completa, debrief

**Files:**
- Modify: `index.html` (schermate `bacheca`, `gioco`, `menu`)

**Interfaces:**
- Consumes: `Rete` (Task 8), azioni `stanze`, `stanza`, `entra`, `passo`, `uscita`, `voto` (Task 6, 7), blocco `GIOCO` (Task 9).

- [ ] **Step 1: Bacheca**

Stanze raggruppate per capitolo (solo capitoli in `CONFIG.CAPITOLI_APERTI`, predefinito: tutti i
disponibili), scheda con lo scenario di copertina, protagonista, missione, titolo, nickname, difficoltà dichiarata, badge «Fedele al testo» e «Taratura riuscita», giocate.
La stanza d'esempio è sempre in testa al capitolo I. Senza nickname non si entra in una stanza.

- [ ] **Step 2: Giocata collegata all'archivio**

All'ingresso `entra`; a ogni serratura aperta `passo` con errori, spinte e soluzioni di quel
riquadro; all'uscita `uscita`, poi debrief (le due domande a scelta della sezione 6.6 del design), parere
(più facile · giusta · più difficile) e riquadro più riuscito → un solo `voto`. La stanza d'esempio non manda nulla all'archivio. Una stanza giocata dal suo autore (codice personale inserito) non manda dati all'archivio: falserebbe i numeri che gli tornano.

- [ ] **Step 4: Verificare con il server di prova**

Con `?reset=1`: pubblicare a mano due stanze (chiamate dirette a `/exec`), approvarle, giocarne una per
intero e abbandonare l'altra al riquadro 3. Nel foglio in memoria (`/exec?action=coda&chiave=prova-chiave-lunga`):
prima stanza `giocate 1, uscite 1`, aiuti giusti, voto registrato; seconda `giocate 1, uscite 0`, aperture solo
sui riquadri 1 e 2.

- [ ] **Step 5: Commit**

```bash
git add index.html
git commit -m "Bacheca per capitolo, giocata registrata per riquadro, debrief"
```

---

### Task 11: Officina

**Files:**
- Modify: `index.html` (schermata `officina`)

**Interfaces:**
- Consumes: `problemiStanza`, `contaIndizi`, `pesoStanza`, `codificaStanza` (Task 4), `Testo.capitolo` (Task 8), azione `bozza` (Task 6).
- Produces: `Officina.stanza` (la bozza corrente, formato `Stanza`), `Officina.salva() → Promise<boolean>`, stato del salvataggio `'salvata' | 'in corso' | 'non salvata'`.

- [ ] **Step 1: Editor del riquadro**

Scelta del capitolo (solo disponibili e aperti); **scheda della stanza** prima dei riquadri: titolo,
protagonista (solo carte personaggio), missione con contatore, estratto proposto partendo dal capoverso
agganciato alla vignetta 1 (i primi 600 caratteri, tagliati a fine frase) che l'autore sposta o accorcia
evidenziando nel pannello del testo, copertina fra gli scenari; striscia dei 9 riquadri (vuoto · in lavorazione ·
completo); vignetta grande su cui si piazzano gli indizi toccando e si spostano trascinando (Pointer Events),
distanza minima fra due indizi 140 unità; frammenti, carta facoltativa per ogni indizio (scelta dal
repertorio di personaggi e luoghi), consegna, serratura (cinque tipi; per «punto» si disegna la zona sulla
vignetta, per «carta» si sceglie dal repertorio), due spinte, scelta della copertina fra gli scenari, con contatori di caratteri; contatore «indizi 11 di 18» e «serrature:
codice 2 di 3 …» sempre visibili; i problemi di `problemiStanza` mostrati sul riquadro che li causa, in ambra.
«Prova questo riquadro» lo apre nel motore di gioco.

- [ ] **Step 2: Testo del capitolo e passo**

Pannello «Testo del capitolo» che si apre all'aggancio del riquadro, si scorre, cerca una parola (se il riquadro
è in `CAPITOLI[cap].fuori`, sopra il testo compare in azzurro «Questa scena è raccontata in un altro capitolo:
cerca nel capitolo vicino il punto giusto»); si
evidenzia un brano (massimo 600 caratteri) e «Usa come passo» lo salva come `[capoverso, inizio, fine]`.
Su iPad il pannello è un cassetto a comparsa.

- [ ] **Step 3: Bozza sul server**

Al primo salvataggio il codice personale è obbligatorio: se manca, lo crea e lo mostra in grande chiedendo di
segnarlo. Si salva lasciando un riquadro e ogni `CONFIG.BOZZA_OGNI_SECONDI = 60` se ci sono modifiche.
L'indicatore dice «salvata alle 10:42» solo dopo la risposta `ok`; se la risposta non arriva entro 10 secondi:
«non salvata» in ambra e nuovo tentativo al giro successivo. «Le mie stanze» riapre una bozza dal codice.
Peso calcolato prima dell'invio: oltre `LIMITI.dati` l'officina lo dice e non manda nulla.
Tutti i campi di testo dell'officina sono su una riga: un «a capo» incollato diventa uno spazio prima del
salvataggio (le regole rifiutano i caratteri di controllo, `\n` e `\t` compresi).
Risposte d'errore di `bozza` da tradurre per lo studente, in ambra: `in-attesa` («La stanza aspetta il docente: non
si può modificare finché non la approva o te la rimanda»), `approvata` («È già in bacheca: per cambiarla crea la
versione successiva»), `nascosta`, `versione`, `altro-autore`, `troppe`, `pesante`, `codice`.

- [ ] **Step 4: Verificare con il server di prova (Review Focus 1)**

Costruire una stanza intera; ricaricare la pagina; riaprirla con il codice: identica. Poi fermare il server di
prova, modificare un riquadro e uscirne: compare «non salvata» in ambra, mai «salvata». Riavviare il server:
al giro successivo torna «salvata». Su 1024 × 768 piazzare e trascinare indizi col tocco emulato.

- [ ] **Step 5: Commit**

```bash
git add index.html
git commit -m "Officina: editor dei riquadri, testo del capitolo, passo, bozza sul server"
```

---

### Task 12: Collaudo, invio, Le mie stanze, Dati, versione 2

**Files:**
- Modify: `index.html` (schermate `officina`, `mie`)

**Interfaces:**
- Consumes: blocco `GIOCO` (Task 9), azioni `invia`, `autore` (Task 6, 7), `previsioneCentrata`, `diffDa` (Task 4).

- [ ] **Step 1: Collaudo e invio**

«Collauda la stanza» la fa giocare da capo all'autore con il motore vero; le 9 risposte che aprono le
serrature formano la scia. «Invia» si accende solo con il collaudo completo e senza problemi; se si modifica
la stanza dopo il collaudo, il collaudo decade. Prima dell'invio: difficoltà dichiarata (facile 0–3 · media
4–8 · difficile 9 o più aiuti in media), riquadro che secondo l'autore fermerà di più i compagni (nel campo
`deb`), lista di controllo dell'autore (sezione 13 del design) da spuntare. Se il server rifiuta, il motivo
compare in ambra sul riquadro indicato. Gli errori `in-attesa`, `nascosta`, `approvata`, `versione` hanno ognuno la sua frase per lo studente.

- [ ] **Step 2: Le mie stanze**

Dal codice personale: bozze, in attesa (con la scritta «Il docente riceve un avviso e la pubblicherà dopo averla letta»), da rivedere (con la nota del docente e i riquadri segnati
evidenziati nell'officina), in bacheca (con «Gioca» per provarla come la vedono i compagni), da ricontrollare (revisione del capitolo superata).

- [ ] **Step 3: Dati e versione 2**

Dopo 5 giocate: giocate, uscite, aiuti medi a chi esce, abbandoni per riquadro (aperture del riquadro
precedente meno aperture di questo), errori, spinte, soluzioni per riquadro, pareri, riquadro più riuscito,
previsione dell'inciampo contro il riquadro con più abbandoni ed errori. «Versione 2» chiede che cosa cambio
(indizi · serratura · spinte · consegna) e su quale dato (errori · aiuti · abbandoni · pareri), poi apre
l'officina sulla copia con `v + 1`. Il badge «Taratura riuscita» compare quando `previsioneCentrata` è vera (lo calcola il server in `stanze` e `autore`).

- [ ] **Step 4: Verificare con il server di prova**

Ciclo intero: bozza → collaudo → invio → rimando con nota sul riquadro 5 → correzione → nuovo invio →
approvazione → 5 giocate (chiamate dirette) → Dati coerenti con le giocate → versione 2 → invio → approvazione;
dopo una ricarica, riscrivendo il codice, l'autore ritrova bozze, stanze in bacheca e Dati.

- [ ] **Step 5: Commit**

```bash
git add index.html
git commit -m "Collaudo, invio, Le mie stanze con nota del docente, Dati e versione 2"
```

---

### Task 13: Area docente

**Files:**
- Modify: `index.html` (schermata `docente`)

**Interfaces:**
- Consumes: azioni `coda`, `modera`, `azzera` (Task 6), difese della chiave ereditate.

- [ ] **Step 1: Coda**

Come Houses Dash per chiave, blocco dei tentativi, chiavi sbagliate di oggi, «Esci». Con `?docente=1` (link della mail) l'app si apre direttamente sulla richiesta della chiave. In testa a ogni stanza:
protagonista, missione ed estratto, come li vedrà chi gioca. Poi una
riga per riquadro: miniatura della vignetta con indizi e zona del «punto», frammenti, consegna, soluzione,
spinte, passo del romanzo accanto quando c'è; esito del controllo del server; lista di controllo di chi
approva (sezione 13 del design). Pulsanti «Approva», «Rimanda» (si toccano i riquadri da rivedere e si scrive
la nota), «Nascondi». «Approva» e «Rimanda» mandano a `modera` il `salvato` della riga letta: se lo
studente l'ha cambiata nel frattempo il server risponde `cambiata` e l'area docente ricarica la coda con
l'avviso «La stanza è cambiata da quando l'hai aperta: rileggila». Filtro per capitolo. Stanze già in bacheca in un elenco a parte.

- [ ] **Step 2: Rubrica**

Area docente → Rubrica: rubrica di osservazione (quattro criteri su quattro livelli: fedeltà al testo ·
chiarezza di indizi e consegne · taratura · revisione sui dati), lista di controllo dell'autore, domande per la
discussione finale, pulsante Stampa con foglio di stile per la stampa.

- [ ] **Step 3: Verificare con il server di prova**

Chiave sbagliata 10 volte: blocco con l'attesa in secondi; chiave giusta dopo lo sblocco: coda visibile;
approvare, rimandare con nota, nascondere; una stanza rimandata scompare dalla coda e compare all'autore.
Stampa della rubrica in anteprima, su A4.

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "Area docente: coda leggibile a colpo d'occhio, rimando con nota, rubrica"
```

---

### Task 13b: Trailer d'apertura

Copione approvato da Andrea: `docs/trailer-copione.md` (testo, SSML per Speech Studio, sottotitoli). Voce: `audio/trailer.mp3`, generata da Andrea con Azure AI Speech (livello gratuito). Finché il file manca, il trailer funziona con i soli sottotitoli.

**Files:**
- Modify: `index.html` (schermata `trailer`, blocco `/*TRAILER-INIZIO*/ … /*TRAILER-FINE*/` con la sequenza dei quadri)
- Create: `audio/` (il file lo aggiunge Andrea)

- [ ] **Step 1: Sequenza** — 60–70 s, orizzontale, una frase dei sottotitoli per quadro, ognuna con il suo tempo d'inizio in secondi (allineati alle pause del copione; se l'MP3 c'è, i tempi si correggono sulla traccia vera). Immagini solo del progetto: tavole del capitolo I e altri capitoli, vignette di Manzoni, repertorio. Movimenti in stile trailer social: zoom lenti, carrellate, tagli netti, scritte cinetiche grandi, una vignetta che si chiude con una serratura e si riapre. Solo CSS (transform, opacity) e `requestAnimationFrame`; nessuna libreria.
- [ ] **Step 2: Comportamento** — parte dopo «Entra» alla prima apertura della sessione (dopo un tocco: l'audio è sbloccato), si salta in ogni momento («Salta», Esc), si rivede dalla home («Guarda il trailer»). Sottotitoli sempre visibili, leggibili a 3 metri. Con «riduci movimento» del sistema: dissolvenze al posto dei movimenti. Tappeto musicale sintetizzato con Web Audio, sotto la voce (volume basso), spegnibile. Funziona in SPIN Safe Browser (niente Fullscreen API).
- [ ] **Step 3: Verifica** — nel browser a 1920×1080 e 1024×768, con e senza `audio/trailer.mp3`; durata misurata; «Salta» porta al menu; console pulita.
- [ ] **Step 4: Commit** — `git commit -m "Trailer d'apertura"`

### Task 14: README, verifica finale, Vercel

**Files:**
- Modify: `README.md`, `promessisposi.gs` (`INDIRIZZO_GIOCO`), `index.html` (`CONFIG.CREDITO`)

- [ ] **Step 1: README completo**

Sul calco di quello di Houses Dash: struttura «Progetta e collauda», regole della stanza, schermate,
collegare l'archivio (passi di installazione dello script, chiave, Nuova versione, avvisi), controllo a monte,
dati raccolti, «sul dispositivo non resta nulla», codice personale, leve in `CONFIG`, contenuti (come
aggiungere le tavole 27–38: ritaglio, didascalie e agganci in `CAPITOLI`, `disponibile: true`, prova dei
capitoli, sincronizzazione dello script, Nuova versione; capitolo con stanze = tavola e testo congelati),
soluzioni tecniche riusabili, strumenti di verifica, pubblicazione, che cosa è stato verificato e che cosa no.

- [ ] **Step 2: Tutte le prove**

Run: `python3 strumenti/prova-ritaglio.py && python3 strumenti/prova-testo.py && node strumenti/prova-regole.js && node strumenti/prova-capitoli.js && node strumenti/prova-gioco.js && node strumenti/sincronizza-script.js --controlla && node strumenti/prova-apps-script.js`
Expected: tutte `0 fallite`.

- [ ] **Step 3: Tre stanze vere nel browser**

Con il server di prova: costruire tre stanze su capitoli diversi, approvarle, giocarle per intero (una
chiedendo tutte le soluzioni). Console senza errori; nessuna scrittura sul dispositivo.

- [ ] **Step 4: Commit e push**

```bash
git add README.md promessisposi.gs index.html
git commit -m "README, crediti, verifica finale"
git push
```

- [ ] **Step 5: Collegare Vercel (Andrea, dal sito di Vercel)**

New Project → Import del repository → Framework «Other», nessun comando di build, cartella radice. Poi
l'indirizzo assegnato va in `INDIRIZZO_GIOCO` e si spinge di nuovo. Lo script si installa seguendo il README;
il suo indirizzo `/exec` va in `CONFIG.URL_SCRIPT`.

- [ ] **Step 6: Prima prova sullo script vero (con Andrea)**

L'indirizzo `/exec` in incognito risponde `{"ok":true,"servizio":"Promessi Sposi Escape Room",...}`; una stanza di prova
salvata, inviata, approvata e giocata; poi nascosta.
