# Promessi Sposi Escape Room — documento di design

Escape room sui *Promessi Sposi* costruite dagli studenti, approvate dal docente, giocate dai compagni.
Data: 29/11/2026 · Stato: **approvato da Andrea il 29/11/2026**, con le aggiunte successive (repertorio, carte, protagonista).

Legenda: **[A]** = deciso da Andrea in conversazione · **[C]** = scelta mia, da confermare leggendo ·
**[M]** = misurato o verificato il 29/11/2026.

---

## 1. Intento

Gli studenti della Secondaria di I grado stanno leggendo i *Promessi Sposi* con la docente di Italiano. In rete
sul romanzo c'è di tutto, quasi sempre da guardare o da compilare. Qui gli studenti **costruiscono**: per un
capitolo che hanno letto trasformano la tavola illustrata (9 vignette) in una escape room a catena, in cui ogni
riquadro nasconde gli indizi che aprono il successivo. Il docente la approva e i compagni la giocano. [A]

Perché funziona didatticamente: per nascondere bene un indizio bisogna rileggere il capitolo con uno scopo,
scegliere che cosa conta, scrivere una consegna che non sia ambigua e prevedere dove i compagni si fermeranno.
Chi gioca ripassa il capitolo; chi costruisce lo deve possedere.

Modello dichiarato: **Houses Dash** (`~/Documents/ClaudeCode/Geometry_Dush/`, `README.md` e `housesdash.gs`).
Stessa struttura «Progetta e collauda», stesso archivio su Foglio Google con Apps Script, stessa approvazione. [A]

## 2. Obiettivi, non-obiettivi, anti-obiettivi

**Obiettivi**

1. Ogni studente (o coppia) costruisce una stanza completa su un capitolo letto, la collauda e la invia.
2. Nessuna stanza arriva ai compagni senza l'approvazione del docente.
3. L'autore riceve i dati delle giocate, riquadro per riquadro, e può pubblicare una versione 2 motivata.
4. Funziona in autonomia su Mac (monitor da 22") e iPad, su dispositivi condivisi.
5. Il testo originale del romanzo è a portata di mano mentre si costruisce. [A]

**Non-obiettivi** (fuori dalla prima versione)

- Nessuna IA generativa, né per gli studenti né nell'app: gli enigmi li scrivono loro.
- Niente correzione automatica del contenuto: l'app non sa se un indizio è fedele al romanzo.
- Niente ripresa di una partita interrotta: una stanza si gioca in una seduta (20–30 minuti).
- Niente telefono: il formato minimo è l'iPad.
- Niente commenti liberi fra studenti e niente chat.
- Niente protezione contro chi apre gli strumenti di sviluppo del browser per leggere le soluzioni.
- Il video `promessi_sposi.mp4` non entra nell'app: è di un editore e contiene pubblicità. Resta materiale da
  proiettare in classe.
- Niente note, parafrasi o riassunti del testo: solo il testo del 1840.

**Anti-obiettivi** (sarebbe un fallimento anche se funzionasse)

- **Il quiz travestito.** Se le stanze diventano nove domande a risposta chiusa, abbiamo rifatto il Genially.
- **La caccia al pixel.** Indizi introvabili, toccando a caso: frustrazione senza lettura.
- **Il blocco totale.** Un riquadro ambiguo che ferma tutti e fa abbandonare la stanza.
- **Il contenuto sbagliato in bacheca.** Una soluzione che contraddice il romanzo, approvata per fretta.
- **L'approvazione che non regge.** Se leggere una stanza costa al docente più di due minuti, la coda si ferma.
- **La gara dei singoli.** Nessuna classifica individuale, nessun premio alla velocità.

## 3. Vincoli

Dal `CLAUDE.md` globale e dalla skill `meccaniche-di-gioco`; valgono tutti.

- **Tecnici.** Un solo `index.html` con CSS e JS in linea, vanilla, nessun framework, nessuna build. Dipendenze:
  solo Google Fonts. Accanto al file stanno le cartelle dei contenuti (`vignette/`, `testo/`): 342 immagini non
  si incorporano. Pubblicazione GitHub (`sacrafamigliaandrea`) → Vercel.
- **Interfaccia.** Mai emoji Unicode (icone SVG, CSS o badge di testo). Mai rosso: errori e avvisi in ambra.
  Ottimizzata per il 22"; utilizzabile su iPad in orizzontale.
- **Studenti sotto i 14 anni.** Nessun dato personale: nickname di fantasia. Nessuna IA.
- **Dispositivi condivisi.** Il gioco non scrive nulla sul dispositivo: niente `localStorage`, `sessionStorage`,
  cookie. Chi si siede dopo non trova niente di chi c'era prima.
- **Gioco.** Una sola meccanica. Aiuti solo su richiesta, graduati, a costo dichiarato. Nessun timer nel
  punteggio, nessuno «streak», nessuna ricompensa casuale, nessuna eliminazione. Riscontro sul compito, mai
  sulla persona. Chiusura con debrief, non con un punteggio.
- **Apps Script.** «Esegui come Me», accesso «Chiunque», Nuova versione a ogni modifica. Mai `|` nelle query
  (separatore `~`). Colonne di testo in formato `@`.
- **Testo degli studenti.** Sempre scritto nella pagina con `textContent`, mai come HTML.

## 4. Materiali

| Materiale | Stato | Note |
|---|---|---|
| Tavole `1.png`…`26.png` | presenti 26 su 38 | Generate da Andrea [A]. 2388 × 1792 px, griglia 3 × 3 regolare, cartiglio con il titolo, ogni vignetta ha numero e didascalia incisi nell'immagine [M]. |
| Tavole 27–38 | in arrivo [A] | L'app deve accoglierle senza modifiche al codice: basta rilanciare il ritaglio e aggiungere le voci all'elenco dei capitoli. |
| Testo del romanzo | da preparare | Edizione 1840 su Wikisource: 38 capitoli più introduzione; il capitolo I risulta «riletto e controllato». Pubblico dominio; la trascrizione è CC BY-SA, quindi si cita la fonte [M]. |
| Video | escluso | Vedi non-obiettivi. |

Numeri utili:

- **Vignetta.** Circa 680 × 440 px nativi (stima sulla tavola 1; il valore esatto esce dal ritaglio). In gioco
  viene mostrata a circa 900 px: l'acquerello regge, ma i dettagli minuti non sono nitidi. Gli indizi vanno
  quindi su elementi grandi (un cappello, una porta, una candela), e i punti toccabili hanno un raggio largo.
  Una tavola si può rigenerare a risoluzione più alta e ritagliare di nuovo **finché su quel capitolo non
  esistono stanze**: dopo, tavola e testo del capitolo sono congelati (vedi 11).
- **Testo.** Misurati 14 capitoli su 38: da 4.463 a 7.441 parole, media 5.824 [M]. Romanzo intero: circa
  220.000 parole e 1,3 MB (stima). Un capitolo non si rilegge dentro l'officina: va reso navigabile.
- **Richieste allo script.** Una GET di 12.000 caratteri viene accettata, una di 16.000 riceve errore 400
  [M, con `curl` sullo script di Houses Dash, in sola lettura]. Da ripetere dal browser sullo script nuovo.

## 5. Approcci considerati

**Che cosa costruisce l'autore in ogni riquadro**

| Approccio | Pro | Contro | Esito |
|---|---|---|---|
| **A. Indizi nella vignetta + serratura a risposta esatta** (modello EXIT: il gioco dice solo giusto o sbagliato) | L'autore decide che cosa nascondere e dove; il motore non deve capire il ragionamento; si presta ad aiuti graduati | Costo di sviluppo alto; rischio caccia al pixel, da prevenire | **Scelto** [A] |
| B. Enigmi a stampo (cifrario, anagramma, «chi l'ha detto» da compilare) | Qualità uniforme, sviluppo rapido | L'autore riempie un modulo: torna il quiz travestito | Scartato |
| C. Oggetti e inventario (raccogli nel riquadro 2, usi nel 6) | Più «escape room vera» | Dipendenze incrociate difficili da progettare a 12 anni e da controllare sul server | Scartato |

Scartati in partenza: domanda a scelta multipla per riquadro (esiste già ovunque) e risposta aperta valutata
dall'app (servirebbe IA).

**Dove vive la stanza**

| Approccio | Esito |
|---|---|
| Tutto in un link, senza server | Scartato: Andrea vuole approvazione e bacheca comune, come in Houses Dash [A] |
| **Foglio Google + Apps Script, sul modello di `housesdash.gs`** | **Scelto** [A] |

**Come entra il testo del romanzo**

| Approccio | Esito |
|---|---|
| Passo del romanzo obbligatorio per ogni riquadro | Scartato da Andrea |
| **Testo consultabile nell'officina; dichiarare il passo è facoltativo** | **Scelto** [A] |

## 6. La struttura didattica: «Progetta e collauda»

Una sola meccanica: **progettazione sotto vincolo, con collaudo e revisione sui dati**.
Non vince la stanza più difficile: una stanza è riuscita quando i compagni la aprono chiedendo più o meno
gli aiuti che l'autore aveva previsto.

| Houses Dash | Promessi Sposi Escape Room |
|---|---|
| Pezzi con un budget | Indizi con un tetto per stanza; serrature con un limite per tipo |
| Collaudo: l'autore arriva in fondo, la scia viene rigiocata dal server | L'autore apre tutte e 9 le serrature; le sue 9 risposte vengono ricontrollate dal server |
| Difficoltà dichiarata in tentativi | Difficoltà dichiarata in aiuti chiesti in media da un giocatore |
| Mappa degli inciampi per tratto | Per ogni riquadro: quanti l'hanno aperto, errori, spinte, soluzioni |
| Versione 2 motivata dai dati | Uguale |

### 6.1 La stanza [C dove non indicato]

- Una stanza = un capitolo = **9 riquadri**, uno per vignetta, nell'ordine della tavola. [A]
- La catena è lineare: la serratura del riquadro *k* scopre il riquadro *k + 1*; la nona apre l'uscita. [A]
- **Protagonista, missione, estratto** [A, obbligatori]. Ogni stanza ha un personaggio del romanzo che deve
  risolvere gli enigmi: lo studente gioca nei suoi panni. L'autore sceglie il **protagonista** fra le carte
  personaggio del repertorio, scrive la **missione** (da 10 a 140 caratteri: «Renzo deve uscire dallo studio
  dell'Azzeccagarbugli prima che il dottore capisca contro chi vuole fare causa») e fissa l'**estratto** del
  capitolo da cui la stanza parte (da 80 a 900 caratteri). L'officina propone l'estratto partendo dal punto
  del capitolo agganciato alla prima vignetta; l'autore lo sposta o lo accorcia. Il protagonista vale per
  tutta la stanza, non per il singolo riquadro; nei capitoli corali si sceglie un testimone.
- **Finestra d'ingresso** [A]. Entrando nella stanza si apre una finestra con copertina, protagonista
  (immagine e nome), missione ed estratto del libro («Manzoni, capitolo VIII»). Si riapre durante il gioco
  dal pulsante «La missione». All'uscita: «Renzo ce l'ha fatta».
- Chi gioca può sempre tornare ai riquadri già aperti. Un indizio può quindi rimandare a un riquadro
  precedente («ricorda il numero del riquadro 2»), mai a uno successivo.

### 6.2 Che cosa mette l'autore in un riquadro

| Elemento | Regola |
|---|---|
| **Indizi** | Da 1 a 3 punti piazzati sulla vignetta. Ognuno, toccato, rivela un frammento di testo (massimo 80 caratteri). A un indizio si può legare una **carta del repertorio** (un personaggio o un luogo): trovata, finisce nel taccuino con immagine e nome. [A] |
| **Consegna** | La domanda della serratura (massimo 120 caratteri). |
| **Serratura** | Una fra quattro, tutte a risposta esatta (tabella sotto). |
| **Spinte** | Due aiuti scritti dall'autore (massimo 100 caratteri l'uno): il primo orienta, il secondo quasi risolve. Il terzo aiuto è la soluzione e la mostra il gioco. |
| **Passo** (facoltativo) [A] | Un brano del capitolo evidenziato dall'autore: «l'indizio nasce da qui». |

| Serratura | Che cosa scrive l'autore | Come si confronta |
|---|---|---|
| **Codice** | Da 2 a 4 cifre | Uguaglianza |
| **Parola** | Una parola o un nome, da 2 a 16 lettere contate senza spazi («Azzeccagarbugli», «don Abbondio») | Senza maiuscole, accenti, spazi, apostrofi, trattini |
| **Ordine** | Da 3 a 5 cartellini (massimo 24 caratteri) nell'ordine giusto | Il gioco li mescola; conta la sequenza |
| **Punto** | Una zona della vignetta | Il giocatore tocca il dettaglio giusto, con una tolleranza |
| **Carta** [A] | Una carta del repertorio (personaggio o luogo) | Il giocatore la sceglie dal repertorio intero, non da poche opzioni: così non diventa una scelta multipla |

**Il repertorio.** Otto tavole di Andrea, ritagliate in `repertorio/`: personaggi (3 tavole, 27 figure), luoghi
(3 tavole, 27) e scenari senza figure umane (2 tavole, 18). Personaggi e luoghi sono le carte; ognuna ha un
nome e una riga di ruolo, trascritti dalla didascalia. Gli scenari fanno da **copertina** della stanza,
scelta dall'autore: compare sulla scheda in bacheca e come fondo della schermata d'uscita. [C]

### 6.3 Il vincolo (il «budget»)

- **Al massimo 18 indizi in tutta la stanza** (da 9 a 18). Tre indizi in ogni riquadro non ci stanno: bisogna
  decidere dove servono. La rinuncia è la decisione.
- **Nessun tipo di serratura più di 3 volte.** Con 9 serrature e 5 tipi ne compaiono almeno 3.
- **Autosufficienza** (la controlla chi approva, non la macchina): una serratura si apre con ciò che si vede
  nel riquadro, con i riquadri già aperti e con ciò che si sa del capitolo.

### 6.4 Collaudo, difficoltà, dati, versione 2

1. **Collaudo.** «Invia» si accende solo dopo che l'autore ha giocato la propria stanza da capo e ha aperto
   tutte e 9 le serrature. Le 9 risposte date («scia») accompagnano la stanza.
2. **Difficoltà dichiarata.** Facile (0–3 aiuti in media a giocatore), media (4–8), difficile (9 o più).
   Aiuti = spinte + soluzioni chieste in tutta la stanza. La media si calcola **su chi esce**: una giocata
   comincia quando si entra nella stanza (segnale `entra`) e finisce con l'uscita, che porta con sé i totali.
   Chi abbandona non abbassa la media: compare a parte, come abbandono al riquadro in cui si è fermato.
3. **Previsione dell'inciampo.** Dopo il collaudo l'autore indica il riquadro che, secondo lui, fermerà di più
   i compagni. La schermata Dati metterà a confronto previsione e realtà.
4. **Dati dei compagni** (leggibili dopo almeno 5 giocate): giocate, uscite, aiuti medi; per ogni riquadro
   quanti l'hanno aperto, errori, spinte, soluzioni; pareri (più facile · giusta · più difficile del dichiarato);
   riquadro più riuscito. La previsione di difficoltà vale come centrata solo con almeno 5 uscite e se è
   uscita almeno la metà di chi è entrato: una stanza che tutti abbandonano non è «facile».
5. **Versione 2.** Nasce da una scelta dichiarata: che cosa cambio (indizi · serratura · spinte · consegna) e
   su quale dato mi baso (errori · aiuti · abbandoni · pareri). Passa di nuovo dall'approvazione.

### 6.5 Chi gioca

- Sceglie una stanza dalla bacheca, raggruppata per capitolo. [A: sceglie i capitoli che ha letto]
- Vede la tavola con 9 celle sigillate; la prima è aperta.
- Nel riquadro: tocca la vignetta per trovare gli indizi. Un contatore dice «indizi trovati 1 di 2»: si sa
  quanti ce ne sono, non dove. I frammenti trovati restano nel **taccuino**.
- Risponde alla serratura. Se sbaglia: nessun blocco, nessuna penalità; il riscontro è sul compito
  («Non è questo. Hai trovato tutti e 2 gli indizi?»). Ogni errore viene contato per l'autore.
- **Aiuti su richiesta**, in tre gradini: spinta, seconda spinta, soluzione. Prima di ogni gradino il gioco
  dice quanto costa.
- Quando la serratura si apre, se l'autore ha dichiarato il passo, compare: «Manzoni lo racconta così».
- All'uscita: riepilogo (serrature aperte, spinte, soluzioni), debrief, parere per l'autore.

Nessun timer, da nessuna parte.

### 6.6 Debrief

Tutte risposte a scelta, come il campo `deb` di Houses Dash: nessun testo libero in più da moderare.

- **Chi gioca, all'uscita:** «In quale riquadro hai dovuto ripensare al capitolo?» (sceglie il riquadro);
  «Che cosa ti ha sbloccato?» (rileggere la consegna · un indizio che avevo saltato · ricordare il capitolo ·
  una spinta · la soluzione).
- **L'autore, dopo il collaudo:** la previsione dell'inciampo (6.4, punto 3).
- **L'autore, prima della versione 2:** che cosa cambio e su quale dato mi baso (6.4, punto 5).
- **In classe:** domande per la discussione finale, nell'Area docente → Rubrica.

### 6.7 Niente punti, niente Casate [A]

Decisione di Andrea (29/11/2026): l'app non ha Casate, punti né classifiche. La motivazione viene dal costruire
una stanza che i compagni giocano davvero e dai dati che tornano all'autore. Restano:

- **firma della stanza:** un nickname di fantasia;
- **taratura riuscita:** quando la previsione di difficoltà è centrata (almeno 5 uscite, almeno metà di chi è
  entrato è uscito, aiuti medi nella fascia dichiarata) la scheda della stanza porta il badge di testo «Taratura
  riuscita», in bacheca e in «Le mie stanze»;
- **per chi gioca:** il riepilogo della stanza (serrature aperte, spinte, soluzioni) e, in «Le mie stanze», le
  stanze aperte in questa sessione. Le spinte e le soluzioni sono contate e mostrate, senza costo in punti.

### 6.8 Il gate di `RIGIOCABILITA.md` §0

Decisione: sì (autore: che cosa nascondo e quanto; giocatore: cerco ancora o chiedo aiuto). Stato che cambia:
sì. Scarsità: sì (tetto agli indizi, punto perso con la soluzione). Seconda partita con esito migliore: no per
chi gioca la stessa stanza, sì per l'autore con la versione 2. Tre sì su quattro: passa.
**Limite dichiarato:** una stanza si gioca una volta sola; la varietà viene dal numero di autori e dalle versioni 2.

## 7. Il testo del romanzo nell'app

- **Fonte.** Wikisource, *I promessi sposi (1840)*, un file per capitolo. Si toglie tutto ciò che non è testo
  (numeri di pagina, didascalie delle incisioni, navigazione) e si divide in capoversi. Credito in fondo
  all'app e nel README.
- **Formato.** `testo/01.js` … `testo/38.js`, caricati a richiesta con un `<script>` che chiama una funzione
  globale. Così funziona anche aprendo `index.html` da disco, dove `fetch` non va. [C]
- **Nell'officina.** Pannello «Testo del capitolo» accanto alla vignetta: si scorre e si cerca una parola.
  Ogni vignetta è **agganciata al punto del capitolo che illustra**: aprendo il riquadro 5 il testo si apre lì.
  I 342 agganci (234 subito) li preparo io leggendo didascalia e testo; una pagina di controllo
  (`strumenti/agganci.html`) mostra vignetta e capoverso affiancati, per una verifica a occhio di Andrea o
  della collega di Italiano. [C]
- **Il passo dichiarato.** L'autore evidenzia un brano e tocca «Usa come passo». Si salva come posizione
  (capoverso e caratteri di inizio e fine), non come testo: non pesa e non c'è nulla da moderare. Lunghezza
  massima: 600 caratteri.
- **Incentivo senza obbligo.** Una stanza con il passo in tutti e 9 i riquadri porta in bacheca il badge di
  testo «Fedele al testo». Chi approva vede il passo accanto a indizi e soluzione. [C]
- **A chi gioca.** Leva `TESTO_AL_GIOCATORE`: `apertura` (predefinito: il passo compare quando la serratura si
  apre), `mai`, `sempre` (libro aperto: pannello del testo disponibile durante il gioco, senza ricerca). [C]

## 8. Schermate

Bozzetti indicativi per il 22" (1920 × 1080). Su iPad il pannello del testo diventa un cassetto a comparsa.

**Officina, un riquadro**

```
 Officina · Capitolo VIII · riquadro 5 di 9              indizi 11 di 18 · bozza salvata alle 10:42
 [1][2][3][4][5][6][7][8][9]   striscia dei riquadri: vuoto · in lavorazione · completo
+----------------------------------------+---------------------------+---------------------------+
|                                        | INDIZI  2 di 3            | TESTO DEL CAPITOLO        |
|   vignetta 5, grande                   |  A «Conta le piume»       | ...aperto al punto della  |
|   (A)        (B)   punti dell'autore:  |  B «Aperto a pagina 7»    | vignetta 5. Si scorre,    |
|   si piazzano toccando, si trascinano  | SERRATURA   codice        | si cerca una parola,      |
|                                        |  consegna: ...            | si evidenzia un brano.    |
|                                        |  soluzione: 2 7 3         |                           |
|                                        | SPINTE  1) ...  2) ...    | [Usa come passo]          |
+----------------------------------------+---------------------------+---------------------------+
 [Prova questo riquadro]                                        [Collauda la stanza]  [Invia]
```

**Gioco, un riquadro**

```
 Capitolo VIII · «La notte degli imbrogli» · di Volpe_42 (Tasso)        serrature 4 di 9 · aiuti 2
 mappa della tavola: [1][2][3][4] aperte · [5] attiva · [6][7][8][9] sigillate
+----------------------------------------------------+------------------------------------------+
|                                                    | TACCUINO  indizi trovati: 1 di 2         |
|   vignetta 5, grande                               |  riquadro 5 · «Conta le piume»           |
|                                                    | SERRATURA  «Scrivi il codice...»         |
|                                                    |   [ _ ][ _ ][ _ ]   [Prova]              |
|                                                    | [Chiedi una spinta]                      |
+----------------------------------------------------+------------------------------------------+
```

**Area docente, coda**

```
 «La notte degli imbrogli» · cap. VIII · Volpe_42 (Tasso) · dichiarata: media · controllata dal server
 R1 [miniatura con i punti] indizi «...» «...» | consegna «...» | codice 273 | spinte «...» «...» | passo «...»
 R2 ...
 [Approva]   [Rimanda: tocca i riquadri da rivedere + nota]   [Nascondi]
```

Altre schermate, sul calco di Houses Dash: avvio, menu (nickname, codice personale), bacheca per capitolo, «Le mie stanze» con i Dati, Area docente → Rubrica.

### 8.1 Ingresso dal romanzo [A, 30/11/2026]

Dopo il trailer lo studente trova **il romanzo**, non un menu di funzioni: una striscia «Prova subito» (stanza
d'esempio) e l'indice dei 38 capitoli, ciascuno con la sua tavola, il titolo e il numero di stanze in bacheca; in
alto «Le mie stanze» e «Area docente». Toccando un capitolo si apre la **pagina del capitolo** con tre schede:
**Leggi** (tavola con le 9 vignette accanto al testo integrale, Manzoni in testa; la vignetta toccata porta al suo
capoverso, il capoverso letto illumina la sua vignetta; capitolo precedente e successivo), **Gioca** (le stanze dei
compagni su quel capitolo) e **Costruisci** (officina già sul capitolo). Il nickname si chiede solo per giocare una
stanza di un compagno o per costruire; firma e codice personale stanno in «Le mie stanze». L'app è così insieme
lettura del romanzo ed escape room.

**Caratteri** [A, 30/11/2026]: in tutta l'app solo caratteri ad alta leggibilità: Atkinson Hyperlegible anche per titoli, cartigli e pulsanti (niente maiuscoletto decorativo). Le etichette dell'assistente passo passo sono blu (azzurro lago, testo chiaro).

**Aspetto: pergamena, come le illustrazioni.** [A] Nessun colore di portale: né il verde `#1B6D3F` né il blu
`#123E90`. L'app ha una veste propria, come Houses Dash, e deve sembrare la continuazione delle tavole:
carta, inchiostro bruno, cornici a filetto, cartigli per i titoli, didascalie su targhetta.

Colori campionati su cinque tavole (1, 8, 13, 20, 26), coerenti fra loro [M]. Sono il punto di partenza: il
costruttore li ritocca verificando il contrasto.

| Ruolo | Colore | Da dove viene |
|---|---|---|
| Carta, fondo della pagina | `#F4E8D0` | margine delle tavole |
| Carta chiara, pannelli e campi | `#FAF1DC` | zona del sottotitolo |
| Sabbia, celle sigillate e fondi secondari | `#C8B79A` | tinta dominante |
| Filetto, cornici e bordi | `#82623E` | linea della cornice esterna |
| Inchiostro, testi e titoli | `#3A2412` | lettere del cartiglio (contrasto sulla carta circa 12:1) |

Riscontri, presi dalle tinte dell'acquerello e mai rossi: **ambra/ocra** per errori e avvisi, **verde oliva**
per ciò che è riuscito, **azzurro lago** per le informazioni. Il rosso dei mantelli dei bravi resta nelle
vignette e non entra nell'interfaccia. Caratteri: Atkinson Hyperlegible ovunque, anche per titoli, cartigli e pulsanti (vedi «Caratteri», 30/11/2026);
la gerarchia la fanno grandezza e peso, niente maiuscoletto. Mai emoji.

**Manzoni nell'app** [A]. La tavola «Alessandro Manzoni — La vita e le opere» (9 vignette, ritagliate in
`manzoni/K.webp`) compare in due punti. Nella home, sotto il titolo, c'è la striscia dei nove momenti della vita, con
le didascalie; toccandoli si ingrandiscono. Sopra il testo del romanzo, ovunque compaia (pannello dell'officina,
finestra d'ingresso, passo all'apertura della serratura), c'è la vignetta 7, «La prima edizione e la risciacquatura
in Arno», con la nota «Il testo è quello dell'edizione definitiva del 1840».

**Crediti** [A]. Prima riga, da sola: «Alessandro Manzoni, *I promessi sposi* (edizione 1840) — testo da Wikisource,
CC BY-SA 4.0». Sotto, più piccolo e separato: «Illustrazioni originali per la scuola: Andrea Cerioli · Scuola Sacra
Famiglia di Orzinuovi». Mai sulla stessa riga, mai il nome dell'illustratore prima di quello di Manzoni.

**Indirizzo.** Proprio su Vercel, come `housesdash.vercel.app`; il nome segue il titolo definitivo. La scheda
su un portale è fuori da questo progetto. Credito della schermata iniziale in `CONFIG.CREDITO`. [C]

## 9. Archivio: Foglio Google + Apps Script

File `promessisposi.gs`, derivato da `housesdash.gs`: si tengono nomi, protocollo e difese.

**Si eredita quasi uguale:** `doGet` con `action`, `risposta_` (JSON o JSONP), `foglio_`, `righe_`,
`conBlocco_`, cache; codice personale (`autore`, `aidDi_`, `cyrb53`); area docente (`docente_` con chiave di almeno 12 caratteri, 10 tentativi in
10 minuti, confronto a tempo costante, `sbloccaAreaDocente`); avvisi via mail raggruppati (`attivaAvvisi`,
`controllaAvvisi`, `disattivaAvvisi`); `MODERAZIONE = true`.

**Cambia o è nuovo:**

| Punto | Che cosa cambia |
|---|---|
| Foglio `Stanze` (era `Livelli`) | Colonne: `chiave, sid, v, stato, aid, nick, cap, titolo, diff, dati, scia, deb, creato, giocate, uscite, aiuti, f, g, d, riquadri, crediti, nota`. `riquadri` = per ognuno dei 9: aperture, errori, spinte, soluzioni, voti «più riuscito». |
| Stati | `bozza` (nuovo), `attesa`, `rivedere` (nuovo), `approvato`, `nascosto`. |
| **Bozze sul server** (nuovo) | Costruire una stanza richiede più di una lezione e il dispositivo non ricorda nulla. L'officina salva la bozza nel foglio (azione `bozza`, in JSONP per avere la conferma) quando si lascia un riquadro e a intervalli. La bozza è visibile solo a chi ha il codice personale. Nessun controllo di forma sulle bozze, solo dimensione e caratteri. |
| **Rimanda con nota** (nuovo) | `modera` accetta `stato=rivedere` con i riquadri da rivedere (9 bit) e una nota del docente (massimo 200 caratteri). L'autore la legge in «Le mie stanze», corregge e rinvia. |
| Bacheca | `stanze` restituisce l'elenco **senza** `dati`; `stanza&sid=&v=` restituisce una stanza intera. Una stanza pesa fino a 7.000 caratteri: 300 stanze complete non starebbero né in una risposta né nella cache. |
| Dati di gioco | Pixel GET: `entra&sid=&v=` all'ingresso (conta la giocata), `passo&sid=&v=&r=&err=&sp=&sol=` a ogni serratura aperta, `uscita&sid=&v=&sp=&sol=` con i totali della giocata, `voto` (parere, riquadro più riuscito, debrief). Così i dati arrivano anche da chi abbandona, ed è il dato che serve di più all'autore. Colonne: `giocate` = ingressi, `uscite`, `aiuti` = somma degli aiuti di chi è uscito. |
| **Controllo a monte** `controlla_` | Vedi sotto. |

**Formato della stanza.** JSON con chiavi corte → UTF-8 → base64url, **senza compressione**. Una stanza al
massimo di tutti i limiti di 6.2 e 6.3 pesa circa 7.300–7.500 caratteri in base64url (calcolo del revisore).
Tetto imposto: `dati` ≤ 9.000 caratteri, richiesta intera ≤ 10.500, sotto i 12.000 misurati. L'officina
conta il peso vero e lo dice prima di inviare. Niente `CompressionStream`, niente `Utilities.ungzip`: un
rischio in meno. La codifica sul dispositivo è a ciclo, mai `String.fromCharCode.apply`. [C]

Da provare per prima cosa, dal browser e sullo script nuovo: la misura è stata fatta con `curl`, senza
cookie. Se il limite riguarda l'intera intestazione, un browser con un account Google aperto ha meno
margine. Via d'uscita già decisa: la stanza parte in due richieste (riquadri 1–5 e 6–9) e lo script la
ricompone prima del controllo.

**Controllo a monte: il server controlla la forma, il docente legge il senso.**
A differenza di Houses Dash, qui il server non può sapere se un indizio è giusto. Può pretendere:

1. struttura integra: 9 riquadri, ognuno con indizi, consegna, serratura, due spinte;
2. limiti rispettati: lunghezze, coordinate dentro la vignetta, soluzione della forma giusta per il suo tipo;
3. vincolo rispettato: indizi totali fra 9 e 18, nessun tipo di serratura più di 3 volte;
4. testo pulito: nessun indirizzo web, nessun `<` o `>`, nessun carattere di controllo;
5. passo, se c'è, dentro i confini del capitolo (tabella dei capoversi per capitolo copiata nello script);
6. **collaudo vero**: le 9 risposte dell'autore, ricontrollate dal server con le stesse regole di confronto del
   gioco, aprono tutte e 9 le serrature.

Come in Houses Dash: all'invio (ciò che non passa non entra in coda e lo studente legge il motivo),
all'apertura dell'Area docente, all'approvazione. Le regole di confronto e di forma sono **lo stesso codice**
nel gioco e nello script: un blocco di `index.html` copiato in `promessisposi.gs` da
`strumenti/sincronizza-script.js`, fra due segnaposto.

**Approvare è leggere.** Il docente legge 9 riquadri per stanza. Stima: 10–15 secondi a riquadro, circa due
minuti a stanza; una classe di 24 che lavora in coppia produce 12 stanze, cioè 20–25 minuti. La coda è
disegnata per questo: tutto il riquadro su una riga, il passo del romanzo accanto quando c'è, «Rimanda»
toccando i riquadri sbagliati. La stessa chiave può usarla la collega di Italiano. [C]

**Chiave.** Segnaposto `cambiami` nel file della cartella; la chiave vera si scrive solo nell'editor di Apps
Script.

**Senza script.** Se `CONFIG.URL_SCRIPT` è vuoto l'app funziona in prova: stanza d'esempio, officina e
collaudo, ma nulla viene salvato né pubblicato, e l'officina lo dice con un riquadro ambra.

## 10. Dati raccolti e identità

Come Houses Dash: nickname di fantasia, conteggi aggregati per stanza. L'autore si riconosce dal
**codice personale** di 9 caratteri (8 a caso più 1 di controllo, senza 0 1 I L O); nel foglio c'è solo il
derivato. Etichette da stampare in `stampabili/`.

Differenza che conta: qui il codice serve **dal primo salvataggio della bozza**, non solo alla pubblicazione.
Chi lo perde, perde la bozza. Il gioco lo mostra in grande al primo salvataggio e chiede di segnarlo.
Chi lavora in coppia usa un codice solo e firma la stanza con un nickname. [C]

Nessuna distinzione per classe, come in Houses Dash: una bacheca e una coda per tutti, raggruppate per
capitolo. È una domanda aperta (vedi 18): separare le classi dopo vorrebbe dire rimettere mano a un foglio
già pieno.

## 11. Contenuti e file

```
index.html            tutta l'app
promessisposi.gs         Apps Script (non va online)
vignette/NN/K.webp    le vignette ritagliate (NN capitolo, K riquadro)
vignette/NN/t.webp    la tavola intera ridotta, per la mappa
repertorio/<tavola>/K.webp  personaggi, luoghi, scenari
testo/NN.js           il capitolo NN diviso in capoversi
stampabili/           etichette del codice, rubrica
strumenti/            ritaglio, preparazione del testo, agganci, verifiche (non vanno online)
docs/                 questo documento (non va online)
README.md             istruzioni e soluzioni tecniche riusabili
.vercelignore         tiene fuori originali, strumenti, docs, script
```

- **Elenco dei capitoli** in `index.html`: per ogni capitolo titolo della tavola, 9 didascalie, 9 agganci al
  testo, disponibile sì o no, numero di revisione. `CONFIG.CAPITOLI_APERTI` dice quali capitoli sono aperti
  (predefinito: tutti quelli disponibili; sono gli studenti a scegliere quelli che hanno letto [A]).
- **Capitolo aperto = tavola e testo congelati.** Le stanze salvano coordinate sulla vignetta e posizioni nel
  testo: un disegno nuovo o un testo ripreparato le romperebbe senza avviso. Ogni stanza porta con sé la
  revisione del capitolo su cui è nata; se non coincide con quella dell'elenco, la stanza esce dalla bacheca
  e compare all'autore e al docente come «da ricontrollare». [C]
- **Ritaglio.** Script in `strumenti/` (con `sips` o `ffmpeg`, già presenti sul Mac): dalle tavole alle
  vignette WebP, didascalia compresa. Stima: 60–100 KB l'una, 20–30 MB a romanzo completo. Gli originali
  (9–14 MB l'uno) restano fuori dal deploy.
- **Stanza d'esempio.** Una stanza sul capitolo I, scritta da me e verificata sul testo, incorporata in
  `index.html`. Fa da tutorial per chi gioca (contesto → obiettivo → meccanica → riassunto, primi riquadri
  guidati) e da modello per chi costruisce. Il primo giorno la bacheca è vuota: senza, non si parte. [C]

## 12. Leve didattiche (`CONFIG`, in testa a `index.html`)

Capitoli aperti · tetto di indizi per stanza · limite per tipo di serratura · lunghezze dei testi · fasce di
difficoltà · giocate minime prima di leggere i dati · testo al giocatore · tolleranza della
serratura «punto» · raggio dei punti toccabili · intervallo di salvataggio della bozza · stanze per autore ·
titolo dell'app e credito della schermata iniziale. Quelle che toccano il controllo a monte valgono anche per
lo script: dopo averle cambiate, `sincronizza-script.js` e Nuova versione.

## 13. Valutazione

- **Lista di controllo dell'autore**, nell'officina prima di inviare: l'ho aperta tutta da solo · ogni
  serratura ha una sola risposta possibile · le spinte aiutano senza dire la soluzione · niente dipende da un
  riquadro successivo · ho ricontrollato sul testo.
- **Lista di controllo di chi approva**, sopra la coda: fedele al romanzo · non ambigua · spinte graduate ·
  linguaggio adeguato · nickname e titolo a posto.
- **Rubrica di osservazione** (Area docente → Rubrica, con Stampa), quattro criteri su quattro livelli:
  fedeltà al testo · chiarezza degli indizi e delle consegne · taratura (previsione contro dati) · revisione
  sui dati (versione 2).
- **Domande per la discussione finale.**

## 14. Verifica

Sul modello di Houses Dash: prove dello script su un foglio finto (`strumenti/`), ciclo completo nel browser
con un server di prova (bozza → invio → rimando con nota → nuovo invio → approvazione → bacheca → giocata →
dati → versione 2), comandi a tocco e da tastiera, console senza errori. Prima di consegnare: tre stanze
giocate per intero, di cui una chiedendo tutte le soluzioni. Restano ad Andrea: prova su un iPad vero e
prima pubblicazione sullo script reale.

## 15. Che cosa resta al costruttore

Ordine del lavoro, struttura interna di `index.html`, nomi delle funzioni nuove, formato esatto del JSON della
stanza e della colonna `riquadri`, disegno delle icone, scelta dei caratteri, animazioni, testi
dell'interfaccia, soglie numeriche non indicate qui (raggio dei punti, distanza minima fra indizi, intervallo
di salvataggio), organizzazione degli strumenti. Da leggere prima di disegnare l'interfaccia:
`~/Documents/ClaudeCode/1_File_base/design-system-webapp-didattiche.md` e `PROMPT-BASE-WEBAPP.md`.
Regola della skill: prima il ciclo di gioco di un riquadro in bianco e nero con pulsanti grezzi, poi la grafica.

## 16. Rischi

| Rischio | Contromisura |
|---|---|
| Caccia al pixel | Contatore degli indizi, raggio largo, indizi su elementi grandi, prima spinta |
| Blocco su un riquadro ambiguo | Tre gradini di aiuto; i dati mostrano all'autore dove ci si ferma; «Rimanda» in approvazione |
| Carico dell'approvazione | Coda a colpo d'occhio, lavoro in coppia, seconda persona con la chiave |
| Scheda dell'iPad scaricata in secondo piano | Bozza salvata sul server a ogni riquadro: si perde al massimo il riquadro in corso |
| Codice personale perso | Mostrato in grande al primo salvataggio, etichette da stampare; non è recuperabile |
| Vignette poco nitide | Indizi su elementi grandi; tavole rigenerabili a risoluzione maggiore prima che il capitolo abbia stanze |
| Limite della richiesta più basso dal browser che da `curl` | Prova dal browser come prima attività; invio in due richieste come via d'uscita |
| Stanza abbandonata da tutti che risulta «facile» | Media degli aiuti solo su chi esce; premio solo se esce almeno metà di chi entra |
| 25 salvataggi nello stesso momento | `conBlocco_` e scritture brevi; da provare con richieste in parallelo |
| Risoluzione delle tavole 27–38 diversa | Il ritaglio misura la griglia, non la presuppone |

## 17. Scelte mie, da confermare

1. Titolo «Promessi Sposi Escape Room» (scelto da Andrea il 29/11/2026).
2. ~~Casate e classifica~~: tolte da Andrea il 29/11/2026.
3. Bozze salvate sul server; codice personale necessario dal primo salvataggio.
4. Nuovo stato «rivedere» con nota del docente.
5. Vincolo: massimo 18 indizi per stanza, nessun tipo di serratura più di 3 volte.
6. ~~Punti~~: tolti da Andrea il 29/11/2026; resta il badge «Taratura riuscita».
7. Debrief a scelte, nessun testo libero oltre alla stanza.
8. Agganci vignetta → testo preparati da me, con pagina di controllo.
9. Badge «Fedele al testo» per chi dichiara il passo in tutti i riquadri.
10. Stanza d'esempio sul capitolo I, che fa anche da tutorial.
11. Nessuna compressione dei dati della stanza.
12. La didascalia resta dentro la vignetta ritagliata.
13. Capitolo aperto = tavola e testo congelati; ogni stanza ricorda la revisione del capitolo.
14. Una stanza ha una firma sola (un nickname), anche se costruita in coppia.
15. La media degli aiuti si calcola su chi esce; il premio per la previsione centrata chiede almeno 5 uscite
    e che sia uscita almeno metà di chi è entrato.
16. Serratura «parola»: fino a 16 lettere, anche nomi di più parole; spazi, apostrofi e trattini non contano.
17. Tetti di peso: `dati` ≤ 9.000 caratteri, richiesta ≤ 10.500.
18. Indirizzo Vercel proprio, come Houses Dash; nessuna scheda di portale in questo progetto.
19. Colori di riscontro ambra, verde oliva e azzurro lago, presi dalle tavole.
20. Scenari del repertorio come copertina della stanza e fondo dell'uscita; serratura «carta» con scelta dal
    repertorio intero.
21. Estratto d'ingresso proposto dall'officina a partire dall'aggancio della vignetta 1; lunghezza 80–900
    caratteri; missione 10–140 caratteri.

## 18. Domanda aperta

**Classi:** una bacheca e una coda uniche per tutte le classi (come Houses Dash), oppure stanze separate
per classe? Con la separazione servono una colonna in più nel foglio e un filtro su bacheca e coda.
In mancanza di indicazioni: bacheca unica.

## 19. Revisione

Riletto il 29/11/2026 da un revisore nel ruolo del costruttore. Sei domande: quattro risolte nel documento
(punti 13–17 delle scelte mie), due portate ad Andrea. L'aspetto è deciso (pergamena, sezione 8); resta
aperta la domanda sulle classi (sezione 18).
