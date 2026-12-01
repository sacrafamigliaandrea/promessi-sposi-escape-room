# Promessi Sposi Escape Room

Escape room sui *Promessi Sposi* costruite dagli studenti della Scuola Sacra Famiglia di Orzinuovi: per un
capitolo letto, la tavola illustrata (9 vignette) diventa una stanza a catena in cui ogni riquadro nasconde gli
indizi per aprire il successivo. Il docente la approva, i compagni la giocano, l'autore riceve i dati.

Indirizzo: <https://promessi-sposi-escape-room.vercel.app> (repository pubblico
`sacrafamigliaandrea/promessi-sposi-escape-room`, pubblicato da Vercel a ogni push).
Un solo `index.html` (vanilla JS/CSS, circa 400 KB) più le cartelle dei contenuti. Nessuna dipendenza oltre a
Google Fonts e, solo per l'audiolibro della scheda Leggi, la YouTube IFrame API (caricata al primo tocco su «Ascolta il capitolo»). Modello dichiarato: Houses Dash (`~/Documents/ClaudeCode/Geometry_Dush/`), stessa struttura
«Progetta e collauda», stesso archivio su Foglio Google con Apps Script, stessa approvazione.

Progetto e decisioni: [`docs/2026-11-29-escape-room-design.md`](docs/2026-11-29-escape-room-design.md).
Piano di costruzione: [`docs/2026-11-29-escape-room-piano.md`](docs/2026-11-29-escape-room-piano.md).

## Da fare per Andrea

1. **Reincollare `promessisposi.gs` PRIMA che gli studenti usino l'app.** Lo script è cambiato nella correzione
   finale: salvataggi che non si sovrascrivono fra due dispositivi con lo stesso codice (concorrenza ottimista,
   errore «cambiata»), blocco più corto con una classe intera al lavoro (si leggono solo le colonne che servono) e
   nome di una carta del repertorio. Incollarlo tutto nell'editor di Apps Script, **riscrivere la propria
   `CHIAVE_DOCENTE`** (nel file della cartella resta `cambiami`), poi Gestisci distribuzioni → Modifica →
   **Nuova versione**. Il foglio non cambia struttura: bozze e stanze già salvate restano valide e si riaprono
   come prima, e una pagina rimasta aperta con la versione vecchia continua a salvare (senza il controllo nuovo).
   Vedi «Collegare l'archivio».
2. **Aprire `prova-dispositivo.html` nel SPIN Safe Browser su un iPad della scuola** e controllare che tutte le
   righe siano verdi (indirizzo: <https://promessi-sposi-escape-room.vercel.app/prova-dispositivo.html>).
   Vedi «iPad e SPIN Safe Browser».
3. **Voce del trailer:** c'è già, generata con Chatterbox (open source, licenza MIT). Per cambiarla basta sostituire `audio/trailer.mp3` con un file dallo stesso nome, per esempio una voce Azure seguendo [`docs/trailer-copione.md`](docs/trailer-copione.md).
   Finché manca, il trailer va con i soli sottotitoli.
4. Didascalie sbagliate delle tavole: **corrette** (30 novembre 2026). Nelle tavole sorgenti sono state riscritte
   «I BRAVI — Gli sgherri di Don Rodrigo» (prima «il Griso e Nibbio»: il Nibbio è dell'Innominato), la vignetta 5 del
   capitolo XX «L'Innominato chiama il Nibbio» (prima «contatta Egidio») e la vignetta 8 di Manzoni («l'incontro»
   minuscolo); poi `ritaglia.py 20`, `--repertorio`, `--manzoni`. Resta da sapere: la vignetta 5 del capitolo X
   (Egidio e Gertrude nella cella) è più esplicita del testo; se serve va rigenerata l'immagine.
5. **Chiedere alla collega di Italiano di controllare gli agganci incerti**: capitolo 2 vignetta 3, 7 v6,
   12 v7, 19 v6–v7, 28 v6. Si guardano in `strumenti/agganci.html` (vedi «Strumenti di verifica»).
6. **La tavola del capitolo XXX è a metà risoluzione** (`30.jpeg`, 1152 px di larghezza): se possibile
   rigenerarla a 2388 × 1792 e ritagliarla di nuovo **prima che esistano stanze su quel capitolo** (vedi
   «Contenuti»).

## File della cartella

| File | A che cosa serve |
|---|---|
| `index.html` | Tutta l'app. |
| `vignette/NN/K.webp` | Vignetta K (1–9) del capitolo NN, ritagliata dalle tavole, didascalia compresa. `t.webp` è la tavola intera ridotta. |
| `repertorio/<tavola>/K.webp` | Le carte: personaggi (3 tavole), luoghi (3), scenari senza figure (2). |
| `manzoni/K.webp` | La tavola «Alessandro Manzoni — La vita e le opere», 9 vignette. |
| `testo/NN.js` | Il capitolo NN (00 = Introduzione) diviso in capoversi, edizione 1840. |
| `audio/trailer.mp3` | Voce del trailer d'apertura (Chatterbox, voce predefinita in italiano, 77 s). `audio/LEGGIMI.txt` dice come è stata fatta. |
| `prova-dispositivo.html` | Pagina di controllo per SPIN Safe Browser. Va online. |
| `guida-docenti.html` | Guida per i docenti di Lettere: metodologie, scopi, costruzione delle stanze, competenze sul testo, percorso in classe, valutazione. Va online, collegata dalla schermata iniziale. |
| `promessisposi.gs` | Apps Script dell'archivio (Foglio Google). Non va online. |
| `strumenti/` | Ritaglio, preparazione del testo, prove, server di prova. Non vanno online. |
| `stampabili/` | Etichette per il codice personale. Non vanno online. |
| `docs/` | Design, piano, copione del trailer. Non vanno online. |
| `N.png`, `30.jpeg`, tavole del repertorio e di Manzoni | Originali (9–15 MB l'uno): fuori da git e dal deploy (`.gitignore`, `.vercelignore`). |
| `promessi_sposi.mp4` | Video di un editore, con pubblicità: non entra né nel repository né nel sito. Materiale da proiettare. |

## La struttura didattica: «Progetta e collauda»

Per i colleghi di Lettere c'è una guida pensata per loro, senza dettagli tecnici: <https://promessi-sposi-escape-room.vercel.app/guida-docenti.html> (file `guida-docenti.html`, stampabile).


Una sola meccanica: **progettazione sotto vincolo, con collaudo e revisione sui dati**.
Non vince la stanza più difficile: una stanza è riuscita quando i compagni la aprono chiedendo più o meno gli aiuti
che l'autore aveva previsto.

1. **La stanza = un capitolo = 9 riquadri**, uno per vignetta, nell'ordine della tavola. La catena è lineare: la
   serratura del riquadro *k* scopre il riquadro *k + 1*, la nona apre l'uscita. Chi gioca può tornare ai
   riquadri già aperti, quindi un indizio può rimandare a un riquadro precedente, mai a uno successivo.
2. **Protagonista, missione, estratto** (obbligatori). L'autore sceglie il protagonista fra le carte personaggio
   (chi gioca è nei suoi panni), scrive la missione (10–140 caratteri: «Renzo deve uscire dallo studio
   dell'Azzecca-garbugli prima che il dottore capisca contro chi vuole fare causa») e fissa l'estratto
   d'ingresso (80–900 caratteri, un capoverso solo). L'officina lo propone dal punto del capitolo agganciato
   alla vignetta 1; l'autore lo sposta evidenziando un altro brano. Sceglie anche la **copertina**, uno
   scenario del repertorio. Entrando nella stanza si apre la finestra d'ingresso (copertina, protagonista,
   missione, estratto con l'intestazione di Manzoni); si riapre dal pulsante «La missione».
3. **In ogni riquadro**: da 1 a 3 **indizi**, punti piazzati sulla vignetta che, toccati, rivelano un frammento
   (massimo 80 caratteri) e facoltativamente una carta del repertorio, che finisce nel taccuino; una
   **consegna** (massimo 120 caratteri); una **serratura**; due **spinte** (massimo 100 caratteri: la prima
   orienta, la seconda quasi risolve; il terzo aiuto è la soluzione e la mostra il gioco); facoltativo, il
   **passo** del libro da cui nasce l'indizio (al massimo 600 caratteri, in un capoverso).
4. **Cinque serrature**, tutte a risposta esatta (il gioco dice solo giusto o sbagliato):

   | Serratura | Che cosa scrive l'autore | Come si confronta |
   |---|---|---|
   | Codice | Da 2 a 4 cifre | Uguaglianza |
   | Parola | Da 2 a 16 lettere, anche nomi di più parole («don Abbondio») | Senza maiuscole, accenti, spazi, apostrofi, trattini |
   | Ordine | Da 3 a 5 cartellini (massimo 24 caratteri), tutti diversi | Il gioco li mescola, conta la sequenza |
   | Punto | Una zona della vignetta (cerchio) | Il tocco cade nel cerchio, più `TOLLERANZA_PUNTO` |
   | Carta | Una carta del repertorio (personaggio o luogo) | Si sceglie dal repertorio intero (54 carte), mai fra poche opzioni |

5. **Il repertorio.** Otto tavole di Andrea: 27 personaggi, 27 luoghi (sono le carte, con nome e ruolo
   trascritti dalla didascalia) e 18 scenari senza figure (le copertine, anche come fondo dell'uscita).
6. **Il vincolo.** Da **9 a 18 indizi** in tutta la stanza: tre per riquadro non ci stanno, bisogna decidere dove
   servono. **Nessun tipo di serratura più di 3 volte**: con 9 serrature e 5 tipi ne compaiono almeno 3.
   L'autosufficienza (una serratura si apre con ciò che si vede, i riquadri già aperti e il capitolo) la
   controlla chi approva.
7. **Collaudo.** «Invia al docente» si accende solo dopo che l'autore ha giocato la propria stanza da capo e ha
   aperto da solo tutte e 9 le serrature, senza chiedere la soluzione. Le sue 9 risposte (la «scia»)
   accompagnano la stanza e il server le ricontrolla. Qualunque modifica successiva fa decadere il collaudo.
8. **Difficoltà dichiarata**: facile (0–3 aiuti in media a giocatore), media (4–8), difficile (9 o più).
   Aiuti = spinte + soluzioni. La media si calcola **su chi esce**; chi abbandona compare a parte, come abbandono
   nel riquadro in cui si è fermato.
9. **Previsione.** All'invio l'autore indica il riquadro che fermerà di più i compagni; i Dati la confrontano con
   il riquadro che ha avuto più abbandoni ed errori. Compila anche la lista di controllo dell'autore.
10. **Dati per l'autore**, leggibili dopo 5 giocate (`GIOCATE_PER_DATI`): giocate, uscite (e percentuale), aiuti
    medi; per ogni riquadro aperture, abbandoni, errori, spinte e soluzioni, «ci ha fatto ripensare», «più
    riuscito»; pareri (più facile · giusta · più difficile del dichiarato); che cosa li ha sbloccati;
    previsione contro realtà.
11. **Versione 2.** Nasce da una scelta dichiarata: che cosa cambio (indizi · serratura · spinte · consegna) e su
    quale dato mi baso (errori · aiuti · abbandoni · pareri). Riparte dalla stanza approvata, va ricollaudata e
    ripassa dall'approvazione. Una versione alla volta.
12. **Debrief**, tutto a scelte (nessun testo libero in più da moderare). Chi gioca, all'uscita: in quale riquadro
    ha dovuto ripensare al capitolo, che cosa l'ha sbloccato, un parere sulla difficoltà, il riquadro più
    riuscito. L'autore: la previsione dopo il collaudo, la scelta motivata prima della versione 2. In classe:
    le domande per la discussione finale, in Area docente → Rubrica.
13. **«Taratura riuscita».** Niente Casate, punti né classifiche (decisione di Andrea, 29/11/2026). L'unico
    riconoscimento è il badge di testo «Taratura riuscita» sulla scheda della stanza, in bacheca e in «Le mie
    stanze», quando la previsione di difficoltà è centrata: almeno 5 uscite, almeno metà di chi è entrato è
    uscito, aiuti medi nella fascia dichiarata. Una stanza che tutti abbandonano non è «facile».
    Una stanza con il passo in tutti e 9 i riquadri porta anche il badge «Fedele al testo».

Scelte fatte apposta: nessun timer, nessuna classifica, nessuna ricompensa casuale, nessuno «streak», errori
senza penalità (il riscontro è sul compito: «Non è questo il codice. Hai trovato tutti e 2 gli indizi?»), aiuti
solo su richiesta, ciascuno annunciato prima di essere mostrato. Nessuna IA, né per gli studenti né nell'app.

## Schermate

- **Home**: titolo a cartiglio, la **striscia della vita di Manzoni** (le 9 vignette della sua tavola con le
  didascalie; toccandole si ingrandiscono, con «precedente» e «successivo»), il pulsante **Entra**, i crediti.
  «Entra» avvia il **trailer d'apertura** (vedi sotto), che si può saltare.
- **Il romanzo** (sezione 8.1 del design; nel codice è ancora lo schermo `menu`): la schermata dopo il trailer.
  In alto «Guarda il trailer», **Le mie stanze** e **Area docente**; la striscia **Prova subito** (la stanza
  d'esempio del capitolo I, senza nickname); l'indice dei **38 capitoli**, ciascuno con la sua tavola (miniatura
  caricata solo quando serve), il sottotitolo e il numero di stanze in bacheca (nessun numero mentre carica o se
  l'archivio non risponde). Il campo **Cerca** filtra per parole del sottotitolo e delle didascalie (personaggi,
  luoghi) o per numero del capitolo, anche romano. In basso «Tutte le stanze» (la Bacheca) e «Officina».
  Tornando qui, l'ultimo capitolo aperto è segnato.
- **Pagina del capitolo** («Capitolo I — Don Abbondio e i Bravi», con capitolo precedente e successivo), tre schede:
  **Leggi**: le 9 vignette della tavola accanto al testo integrale (Manzoni e l'edizione 1840 in testa, 20 px,
  righe di circa 70 caratteri); toccando una vignetta il testo va al capoverso in cui comincia la sua scena e lo
  evidenzia; scorrendo, si accende la vignetta che si sta leggendo (le scene raccontate in un altro capitolo hanno
  la loro nota); in fondo capitolo precedente e successivo; «Vedi la tavola intera»; **«Ascolta il capitolo»**
  (audiolibro integrale sincronizzato, vedi «L'audiolibro»). **Gioca**: le stanze dei
  compagni su quel capitolo (l'esempio in testa al I); il nickname si chiede solo entrando nella stanza di un
  compagno. **Costruisci**: che cosa si fa, l'officina già sul capitolo e il rimando a «Guida passo passo».
  Ultimo capitolo e ultima scheda restano in memoria finché la pagina è aperta. Collegamento diretto:
  `index.html#cap=12` o `#cap=12&leggi` (anche `&gioca`, `&costruisci`, numeri romani) apre la pagina del
  capitolo senza trailer; letto il collegamento l'indirizzo torna pulito.
- **Bacheca** (da «Tutte le stanze»): a sinistra i capitoli aperti con il numero di stanze, a destra le schede del capitolo scelto
  (copertina, protagonista, titolo, autore, missione, difficoltà dichiarata, badge, giocate). La stanza
  d'esempio sul capitolo I, scritta da noi, è sempre la prima: fa da tutorial (contesto, obiettivo, come si gioca
  nei riquadri 1 e 2, riassunto all'uscita) e da modello per chi costruisce.
- **Gioco**: in alto la mappa della tavola (aperte · attiva · sigillate) e i contatori (serrature, spinte,
  soluzioni); a sinistra la vignetta grande, a destra il taccuino («indizi trovati 1 di 2»: si sa quanti sono,
  non dove), la serratura e «Chiedi una spinta». All'apertura, se l'autore ha dichiarato il passo, compare
  «Manzoni lo racconta così». In alto, accanto a «La missione», **«Il testo del capitolo»** (in ogni stanza:
  esempio, compagni, le proprie, prova del docente, collaudo e «Prova questo riquadro»): una finestra grande con
  l'intestazione di Manzoni e il capitolo intero (20 px, misura della scheda Leggi), aperta al capoverso in cui
  comincia la scena del riquadro sullo schermo ed evidenziata (scena raccontata in un altro capitolo: in cima, con
  la nota); si scorre tutto, si chiude con «Chiudi», Esc o toccando fuori e il fuoco torna al pulsante. **Senza
  ricerca**: cercando la parola si aprirebbero le serrature «parola» e «codice» senza leggere (leva
  `RICERCA_NEL_TESTO`). Non è un aiuto: non cambia contatori, riepilogo né i dati di passo e uscita. All'uscita: «Renzo Tramaglino ce l'ha fatta», il riepilogo e il debrief.
  «Esci» chiede conferma: il gioco non salva nulla, rientrando si riparte dal riquadro 1.
- **Officina** (dalla scheda Costruisci, già sul capitolo; oppure da «Officina» in fondo al romanzo): si sceglie il
  capitolo (o «Riprendi una bozza»). Il pulsante in alto a sinistra riporta al capitolo o al romanzo. Barra con titolo, contatori («indizi 11 di 18»,
  serrature per tipo) e stato del salvataggio; striscia Scheda + 9 riquadri (vuoto · in lavorazione ·
  completo); al centro la scheda della stanza o il riquadro; a destra il pannello **Testo del capitolo**
  (cassetto a comparsa sotto i 1366 px, cioè su iPad). Gli indizi si posano toccando la vignetta e si
  trascinano; ogni riquadro ha «Prova questo riquadro». Sotto la scheda: «Collauda la stanza» e «Invia al
  docente». Ogni problema è scritto in ambra accanto a ciò che lo causa.
- **Le mie stanze**: in testa la **firma** (nickname di fantasia, da 3 a 14 lettere, cifre e trattino basso;
  «Proponi» ne inventa uno) e il **codice personale** con «Ne ho già uno»; sotto, tutte le righe del codice personale in uso, divise in Da rivedere (con la nota del docente
  e i riquadri segnati), Bozze, In attesa del docente, In bacheca (con «Gioca», che non manda dati, «Dati» e
  «Versione 2»), Da ricontrollare (revisione del capitolo superata), Tolte dalla bacheca, Versioni precedenti.
- **Area docente** (chiave scritta a mano): a sinistra i conteggi (da approvare, in bacheca, chiavi sbagliate
  oggi), il filtro per capitolo e l'indice; a destra la lista di controllo di chi approva e la stanza aperta come
  la vedrà chi gioca, poi un riquadro per riga (vignetta con indizi e zona del «punto», frammenti, consegna,
  soluzione in chiaro, spinte, passo del romanzo, «scena raccontata in un altro capitolo»), con l'esito del
  controllo del server. In fondo: **Approva** · **Rimanda** (si toccano i riquadri da rivedere e si scrive una
  nota, 3–200 caratteri) · **Nascondi** · **Prova** (gioca la stanza senza mandare nulla). **Rubrica**: rubrica
  di osservazione su quattro criteri e quattro livelli (fedeltà al testo, chiarezza di indizi e consegne,
  taratura, revisione sui dati), le due liste di controllo e le domande per la discussione finale, con
  «Stampa» (si stampa solo la rubrica). Con `?docente=1` nell'indirizzo, il link della mail di avviso, l'app si
  apre direttamente sulla richiesta della chiave.

Aspetto: pergamena, come le tavole (carta `#F4E8D0`, inchiostro `#3A2412`, filetto `#82623E`). Un carattere solo,
ad alta leggibilità: Atkinson Hyperlegible anche per titoli, cartigli e pulsanti (niente maiuscoletto né spaziature
larghe: la gerarchia la fanno grandezza e peso), anche in `guida-docenti.html`, `prova-dispositivo.html` e
`stampabili/etichette-codice.html`. Nessun colore di portale. Mai rosso: avvisi in ambra, riuscite in
verde oliva, informazioni in azzurro lago. Icone SVG, nessuna emoji.

## Il testo del romanzo

- **Fonte**: Wikisource, *I promessi sposi (1840)*, un file per capitolo, scaricato e ripulito da
  `strumenti/prepara-testo.py` (numeri di pagina, didascalie delle incisioni e navigazione tolti, testo diviso in
  capoversi). Testo in pubblico dominio, trascrizione CC BY-SA 4.0: il credito è nella home e qui sotto. Niente
  note, parafrasi o riassunti.
- **Caricamento**: `testo/NN.js` chiama la funzione globale `caricaTesto({ cap, rev, titolo, fonte, capoversi })`
  e si carica con un `<script>` a richiesta, una volta per capitolo (funziona anche aprendo `index.html` da disco,
  dove `fetch` non va).
- **Agganci**: ogni vignetta è agganciata al capoverso in cui comincia la sua scena (`CAPITOLI[n].agganci`):
  aprendo il riquadro 5 il pannello del testo si apre lì. Le vignette la cui scena è raccontata in un altro
  capitolo sono in `CAPITOLI[n].fuori`: il loro aggancio è il capoverso più vicino (il primo o l'ultimo) e
  officina e area docente lo segnalano («scena raccontata in un altro capitolo»).
- **Nell'officina**: il testo si scorre e si cerca (frecce per il risultato precedente e successivo); si evidenzia
  un brano e si tocca «Usa come passo» o «Usa come estratto». Dove la selezione non funziona (alcuni iPad) c'è
  «Tocca l'inizio e la fine». Passo ed estratto si salvano come posizione (capoverso, inizio, fine), non come
  testo: non pesano e non c'è nulla da moderare.
- **Intestazione di Manzoni**: sopra il testo, ovunque compaia (pannello dell'officina, finestra d'ingresso,
  passo all'apertura della serratura, finestra «Il testo del capitolo» nel gioco), c'è la vignetta 7 della sua tavola, «La prima edizione e la risciacquatura
  in Arno», con la nota «Il testo è quello dell'edizione definitiva del 1840».
- **A chi gioca**: la finestra «Il testo del capitolo» durante il gioco e il passo all'apertura della serratura;
  leve `TESTO_AL_GIOCATORE` e `RICERCA_NEL_TESTO` (vedi «Leve»). Logica pura nel blocco `TESTO-GIOCO`.

### L'audiolibro

Nella scheda **Leggi** si ascolta il capitolo mentre lo si legge: audiolibro integrale «I Promessi Sposi, A. Manzoni
- Audiolibro Integrale», Ménéstrandise Audiolibri, voce di E. Camponeschi, un solo video YouTube (`EElngqFx5sg`,
21 h 51 min). L'audio non è nel repository: lo suona il lettore YouTube incorporato. Leva `CONFIG.AUDIOLIBRO`.

- **Tempi**: per ogni capitolo il secondo del video in cui la voce comincia ogni capoverso (`c[k]`) e quello in cui
  il capitolo finisce, misurati sulla trascrizione parola per parola (`strumenti/audiolibro.py`: trascrivi, allinea,
  incorpora; la docstring spiega il metodo). Sono nel blocco `AUDIOLIBRO` di `index.html`, che scrive solo lo script.
  Ogni capitolo porta la `rev` del testo su cui è misurato: se il testo cambia revisione, o se i tempi non sono uno
  per capoverso, quel capitolo resta senza audio («Audiolibro in preparazione per questo capitolo») finché non si
  rilancia lo script. Oggi: capitolo I (gli altri si aggiungono con `python3 strumenti/audiolibro.py incorpora`).
- **Che cosa vede lo studente**: «Ascolta il capitolo» sopra la tavola; al primo tocco si prepara il lettore, poi
  «Ascolta». Il capoverso letto dalla voce ha il fondo oliva e il filetto bruno (diverso dall'azzurro della scena
  toccata) e il testo scorre da solo per tenerlo nel terzo alto della colonna; la vignetta della scena porta il segno
  delle cuffie. Scorrendo a mano lo scorrimento automatico si ferma e compare «Segui la voce». Ogni capoverso ha
  «Ascolta da questo capoverso»; toccando una vignetta anche la voce va all'inizio della sua scena. Comandi nostri:
  suona/pausa, indietro e avanti di 10 s, barra del capitolo, tempo, velocità 0,75 / 1 / 1,25, audio sì/no, chiudi.
  Si suona solo dentro il capitolo: alla fine pausa, «Fine del capitolo» e «Capitolo successivo» (lì la voce riparte
  solo con un nuovo tocco). Cambiando scheda, capitolo o schermata l'audio va in pausa; la posizione resta solo in
  memoria finché la pagina è aperta.
- **Lettore senza distrattori**: IFrame API con `controls:0, disablekb:1, rel:0, iv_load_policy:3, playsinline:1`,
  iframe senza puntatore, nostro riquadro sopra il video finché non suona e in pausa. Mentre suona il video (solo la
  copertina fissa) resta scoperto e grande almeno 200 × 200, come chiede YouTube. All'avvio e dopo un salto YouTube
  mostra per qualche secondo, dentro il video, titolo e canale: non si toglie senza coprire il video.
- **Se YouTube è bloccato** (l'API non arriva in 10 s, o il lettore dà errore): riquadro ambra «L'audiolibro non si
  apre su questo dispositivo…», con «Riprova»; il testo resta tutto leggibile. Lo stesso avviso se la voce non
  avanza: dopo 3 s ferma il video si scopre per il tocco diretto, dopo 12 s ambra (filtro che lascia passare YouTube
  ma blocca il flusso `*.googlevideo.com`). Chi non tocca «Ascolta» non contatta YouTube. Il lettore è quello senza
  cookie (`www.youtube-nocookie.com`; l'API arriva da `www.youtube.com`): l'app non salva nulla, il lettore può
  tenere nella sua memoria dati propri. Nella modalità «tocca il video» l'iframe riceve il dito, quindi anche titolo
  e logo di YouTube sono toccabili: è solo la rete di sicurezza.
- **Sottotitoli automatici**: YouTube accende da sé i sottotitoli generati (senza punteggiatura, spesso sbagliati).
  `cc_load_policy:0` e `unloadModule('captions')` a lettore pronto, a ogni partenza, dopo ogni salto e ogni 2 s.
- **Prova**: `node strumenti/prova-audiolibro.js`; su iPad la riga «YouTube (audiolibro)» di `prova-dispositivo.html`.

## Collegare l'archivio

Senza Apps Script (`CONFIG.URL_SCRIPT` vuoto) l'app funziona in prova: stanza d'esempio, officina e collaudo, ma
nulla viene salvato né pubblicato, e l'officina lo dice con un riquadro ambra. Oggi l'archivio è collegato:
`CONFIG.URL_SCRIPT` punta allo script installato sul Foglio di Andrea.

1. Crea un Foglio Google → Estensioni → Apps Script → incolla tutto `promessisposi.gs`.
2. Nell'editor, e solo lì, cambia `CHIAVE_DOCENTE`: una frase di almeno 12 caratteri. Con la chiave di esempio
   (`cambiami`) o con una più corta l'area docente non si apre.
3. Scegli la funzione `attivaAvvisi` → **Esegui** e autorizza (invio di mail e attivatori; su un account
   gmail.com può comparire «Google non ha verificato questa app»: Avanzate → Vai al progetto). Arriva una mail di
   prova. Va fatto **prima** della distribuzione: lo script distribuito ha bisogno di quei permessi.
4. Distribuisci → Nuova distribuzione → **App web** · Esegui come **Me** · Chi ha accesso **Chiunque**.
5. Copia l'indirizzo che finisce con `/exec` in `CONFIG.URL_SCRIPT`, in testa a `index.html`, e pubblica.
6. Controllo: l'indirizzo `/exec` aperto in incognito risponde
   `{"ok":true,"servizio":"Promessi Sposi Escape Room","avvisi":true}`.

**A ogni modifica dello script**: reincollare tutto il file, **riscrivere la propria chiave** (nel file della
cartella resta `cambiami`), Gestisci distribuzioni → Modifica (la matita) → Versione: **Nuova versione** →
Distribuisci. L'indirizzo `/exec` non cambia.

**Chi aggiorna da una versione con Casate e classifica**: prima del primo uso cancellare dal Foglio le schede
vecchie `Stanze` e `Partite`. La struttura delle colonne è cambiata; `Stanze` si ricrea da sola alla prima
scrittura, `Partite` non serve più.

Il Foglio ha un menu **Promessi Sposi Escape Room**: Sblocca area docente · Attiva gli avvisi via mail ·
Disattiva gli avvisi via mail.

### Controllo a monte: il server controlla la forma, il docente legge il senso

Il server non può sapere se un indizio è fedele al romanzo: quello lo legge il docente. Ma non si fida del
dispositivo che invia e pretende (`controlla_`):

1. struttura integra: 9 riquadri, ognuno con indizi, consegna, serratura, due spinte; protagonista, missione,
   estratto, copertina;
2. limiti rispettati: lunghezze, coordinate dentro la vignetta, soluzione della forma giusta per il suo tipo;
3. vincolo rispettato: indizi fra 9 e 18, nessun tipo di serratura più di 3 volte;
4. testo pulito: niente indirizzi web, niente `<` o `>`, niente caratteri di controllo;
5. passo ed estratto dentro i confini del capitolo, sulla revisione attuale del capitolo;
6. **collaudo vero**: le 9 risposte dell'autore, ricontrollate con le stesse regole di confronto del gioco,
   aprono tutte e 9 le serrature.

Quando: **all'invio** (ciò che non passa non entra in coda e lo studente legge il motivo, in ambra sul riquadro
che nomina); **all'apertura dell'area docente** (le 120 stanze più recenti non ancora in bacheca vengono
ricontrollate in quel momento: vale anche per righe ritoccate a mano nel foglio); **all'approvazione** («approvato»
è rifiutato a una stanza che non supera il controllo). Le bozze non hanno controllo di forma, solo di peso e di
caratteri.

Le regole sono **lo stesso codice** del gioco: il blocco `REGOLE` di `index.html` è copiato in fondo a
`promessisposi.gs`, fra `REGOLE-COPIA-INIZIO` e `REGOLE-COPIA-FINE`, da `node strumenti/sincronizza-script.js`,
insieme a `LIMITI`, `TOLLERANZA_PUNTO`, `FASCE`, capoversi e revisione dei capitoli e al repertorio ridotto (tipo,
e nome dei personaggi per la mail). Non si modifica a mano. Va rilanciato dopo ogni modifica a `REGOLE`, a quelle
leve, ai capoversi o alla revisione di un capitolo, al repertorio; poi lo script si reincolla e si pubblica una
Nuova versione. `--controlla` dice se le due copie coincidono (lo verifica anche `prova-apps-script.js`).

### Chiave e sicurezza

La chiave vera va scritta **solo nell'editor di Apps Script**, mai in `promessisposi.gs` della cartella: il
repository è pubblico.

- **Che cosa protegge**: l'area docente (vedere la coda, approvare, rimandare, nascondere).
- **Chiave debole**: con `cambiami` o con meno di 12 caratteri l'area docente resta chiusa.
- **Tentativi**: dopo 10 chiavi sbagliate in 10 minuti non se ne valutano altre fino allo scadere, nemmeno quella
  giusta. Apps Script non conosce l'indirizzo di chi chiama, quindi il limite è unico per tutti: dura poco e si
  toglie dal menu del Foglio, **Sblocca area docente**. L'area docente mostra quante chiavi sbagliate sono state
  provate oggi.
- **Sul dispositivo**: la chiave non viene salvata, resta in memoria finché la pagina è aperta; «Esci» la
  dimentica subito.
- **Moderazione con controllo di concorrenza**: «Approva» e «Rimanda» mandano il campo `salvato` della riga come la
  coda l'ha mostrata; se nel frattempo l'autore l'ha cambiata, lo script risponde «cambiata» e la coda si ricarica.
- **Che cosa non protegge**: le soluzioni. Chi apre gli strumenti di sviluppo del browser le legge (non-obiettivo
  dichiarato). I dati di gioco arrivano senza login: valgono come riscontro all'autore, non come valutazione.

### Avvisi via mail

Quando uno studente invia una stanza, al docente arriva una mail. Nessuna password da nessuna parte: la spedisce
lo script (`MailApp`) con l'account proprietario del Foglio.

- **Come funziona**: l'invio segna la stanza nelle proprietà dello script; un attivatore chiama `controllaAvvisi`
  ogni `AVVISI_OGNI_MINUTI` (5) e, se c'è qualcosa che aspetta ancora, manda **una sola mail raggruppata** con la
  coda, le nuove in testa. Una classe che invia insieme produce una mail ogni 5 minuti, non una per stanza; chi
  sta approvando dal vivo non ne riceve.
- **Tetto**: `MAX_AVVISI_AL_GIORNO` (30) mail al giorno, ben sotto le 100 di Gmail; oltre, le stanze restano
  segnate e finiscono nel primo avviso del giorno dopo.
- **Contenuto**: titolo, capitolo, protagonista, missione, nickname, difficoltà, versione, e il link `INDIRIZZO_GIOCO/?docente=1` che apre
  l'app sulla richiesta della chiave. Mai la chiave, mai codici personali o firme.
- **Destinatario**: il proprietario del Foglio; per un altro indirizzo, scriverlo in `MAIL_AVVISI` nell'editor e
  rieseguire `attivaAvvisi`. **Spegnerli**: `disattivaAvvisi`.
- `INDIRIZZO_GIOCO` è `https://promessi-sposi-escape-room.vercel.app` (senza barra finale).

## Dati raccolti

Nickname di fantasia, contenuto della stanza (scritto dagli studenti, letto dal docente prima della bacheca),
conteggi aggregati per stanza e per riquadro (giocate, uscite, aiuti, aperture, errori, spinte, soluzioni,
risposte del debrief, pareri). L'autore è identificato dall'hash del suo codice personale (colonna `aid`), non dal
codice. Nessun nome, classe, indirizzo o identificativo del giocatore: le giocate non sono collegate a nessuno.
L'interfaccia chiede di non usare nome e cognome e il docente controlla nickname e titolo prima di approvare.
Gli avvisi via mail non aggiungono dati sugli studenti. Ogni autore ha al massimo 12 righe nel foglio (stanze ×
versioni, bozze comprese).

**Cancellare una riga** (per esempio a uno studente che ha raggiunto le 12 righe e riceve «Hai già 12 stanze o
versioni in archivio»): nel Foglio, scheda **Stanze**, trovare la riga (colonne `titolo`, `nick` e `cap`: titolo e capitolo sono quelli che lo studente vede in Le mie stanze), clic destro sul numero della riga → **Elimina riga**. Si cancella la riga
intera, mai solo qualche cella; la stanza sparisce da bacheca, coda e Le mie stanze. Meglio farlo fuori dall'ora di
lezione: le partite in corso in quel momento possono perdere qualche conteggio.

### Sul dispositivo non resta nulla

Il gioco non scrive e non legge nulla sul dispositivo: né `localStorage`, né `sessionStorage`, né cookie, né
IndexedDB, nessun service worker. **Ricaricando la pagina si riparte da zero**: nickname, codice, partita in
corso, stanze aperte in questa sessione, chiave del docente. Serve sui dispositivi condivisi.

Che cosa comporta:

- **Bozze**: costruire una stanza richiede più di una lezione, quindi la bozza si salva **nell'archivio**, non sul
  dispositivo: lasciando un riquadro, lasciando la schermata, ogni 60 secondi se ci sono modifiche
  (`BOZZA_OGNI_SECONDI`) e **quando la pagina va in secondo piano** (altra app, tablet bloccato, scheda chiusa:
  `visibilitychange` e `pagehide`). Chiudendo o ricaricando con modifiche non salvate il browser chiede conferma,
  dove lo fa (`beforeunload`; su iPad spesso no). «salvata alle HH:MM» compare solo dopo la risposta
  dell'archivio; senza risposta in 25 secondi, «non salvata» in ambra e nuovo tentativo. Su iPad una scheda
  lasciata in secondo piano può essere ricaricata dal sistema: si perde al massimo ciò che non era ancora partito.
- **Due dispositivi con lo stesso codice** (o un salvataggio vecchio rimasto per strada che arriva dopo uno
  nuovo) non si sovrascrivono: ogni bozza e ogni invio portano il `salvato` della riga che la pagina conosce, e lo
  script rifiuta con «cambiata» se nel frattempo la riga è stata scritta da altri. L'officina lo dice in ambra
  («Questa stanza è stata salvata da un altro dispositivo o da un salvataggio più recente: riaprila da “Riprendi
  una bozza” per non perdere nulla») e smette di salvare quella stanza. Se la riga l'aveva scritta la pagina
  stessa con un salvataggio rimasto senza risposta, se ne accorge (firma dei dati) e riparte da sola.
- **Una partita** si gioca in una seduta (20–30 minuti): non si riprende.

### Codice personale

L'autore si riconosce da un codice di 9 caratteri (per esempio `7D7-5ET-XT6`: 8 a caso più 1 di controllo,
senza i caratteri che si confondono, 0 1 I L O; maiuscole, trattini e spazi non contano). Il gioco ne crea uno a
ogni sessione e lo mostra in «Le mie stanze»; **al primo salvataggio della bozza lo mostra in grande e chiede di
segnarlo**; chi ha già un codice tocca lì «Ho già un codice», lo scrive e la bozza si salva firmata con quello.
In una sessione successiva: Le mie stanze → «Ne ho già uno» → si riscrive il codice → tornano bozze, stanze
inviate, note del docente e Dati, e il nickname se non è già scelto. Chi lavora in coppia usa un codice solo e
firma con un nickname. Il codice serve dal primo salvataggio: chi lo perde, perde la bozza (non si recupera).
Se si cambia codice («Ne ho già uno») mentre nell'officina è aperta una stanza già salvata con il codice di
prima, la stanza si salva un'ultima volta con quel codice e si chiude (si ritrova in Le mie stanze con quel
codice); una stanza mai salvata resta aperta e si salverà con il codice nuovo.
Non è una password: chi legge il codice di un compagno può modificarne le bozze (tutto passa comunque
dall'approvazione).

Etichette da stampare: `stampabili/etichette-codice.html` (A4, 12 etichette da 97 × 46,8 mm; il comando per il
PDF con Chrome è in testa al file).

## iPad e SPIN Safe Browser

A scuola gli iPad usano SPIN Safe Browser, che filtra i domini. `prova-dispositivo.html` (online, accanto
all'app) controlla una per una le cose da cui l'app dipende e dice in verde o in ambra se passano: dispositivo e
browser, caratteri (Google Fonts), immagini WebP, testo del capitolo, illustrazioni, lettura dell'indirizzo
dell'archivio da `index.html`, archivio (risposta di base, elenco delle stanze, richiesta lunga), Pointer Events,
`aspect-ratio`, `inset`, `100dvh`, container query, `normalize`, Web Audio, memoria del dispositivo (`inert` solo
informativo: l'app funziona anche senza). La pagina legge soltanto: non scrive nell'archivio e non salva nulla.

La finestra «Il testo del capitolo» usa solo ciò che c'è da iPadOS 15: altezza in `100vh` con `100dvh` sopra
(dove manca, resta `vh`), scorrimento al capoverso istantaneo; lo scorrimento morbido (solo per «Trova il
prossimo», con la ricerca accesa) si usa dove `scrollBehavior` esiste e senza «riduci movimento», altrimenti salta.

**Requisito: iPadOS 15 o successivo** (`aspect-ratio` arriva con iPadOS 15, `inset` con 14.5). Su un iPad più
vecchio `prova-dispositivo.html` si apre lo stesso e dice in ambra che cosa manca.

Domini da sbloccare in SPIN se una riga è ambra (la pagina li evidenzia):

- `promessi-sposi-escape-room.vercel.app` (l'app, le immagini, il testo);
- `script.google.com` e `script.googleusercontent.com` (l'archivio: `/exec` risponde con un redirect);
- `fonts.googleapis.com` e `fonts.gstatic.com` (i caratteri; senza, l'app funziona con i caratteri di sistema);
- `www.youtube.com` (l'API), `www.youtube-nocookie.com` (il lettore), `i.ytimg.com`, `s.ytimg.com` e
  `*.googlevideo.com` (l'audiolibro della scheda Leggi; senza,
  il testo si legge lo stesso e compare un avviso ambra).

L'app non usa Fullscreen API, `window.open`, download né memoria del dispositivo, che SPIN può bloccare.

## Il trailer d'apertura

Toccando «Entra» nella home parte un trailer di 60–70 secondi: le vignette delle tavole montate a quadri, con
zoom e carrellate, sottotitoli e un tappeto musicale sintetizzato dal browser (Web Audio, nessun file: accordi
lenti a 84 battiti al minuto, che si abbassano sotto la voce). Si salta con «Salta», si toglie la musica con
«Musica», si rivede dal romanzo («Guarda il trailer»). Alla fine (o con «Salta») si arriva a **Il romanzo**. Si mette in pausa da solo quando la pagina è nascosta e si
riprende dallo stesso punto; con «riduci movimento» i quadri si danno il cambio in dissolvenza.

La voce è `audio/trailer.mp3`. **Finché il file manca il trailer va con i soli sottotitoli** (in console resta un
404 su quel file: è previsto). Con il file, i tempi dei tagli si scalano da soli sulla sua durata.

Per generarlo: Azure AI Speech, livello gratuito → Speech Studio → *Audio Content Creation*, vista SSML, voce
`it-IT-ElsaNeural` (o `it-IT-IsabellaNeural`), esporta MP3 mono, salva come `audio/trailer.mp3`. Copione SSML
completo, testo dei sottotitoli e passi dettagliati in [`docs/trailer-copione.md`](docs/trailer-copione.md). Le
pause (`break`) segnano i tagli: non toglierle. Dopo una modifica al copione, `node strumenti/prova-trailer.js`
verifica che i sottotitoli di `index.html` coincidano.

## Contenuti: tavole, didascalie, agganci

Tutte le 38 tavole dei capitoli ci sono e tutti i capitoli sono disponibili.

- **Ritaglio**: `python3 strumenti/ritaglia.py` (tutte le tavole `N.png` / `N.jpeg` / `N.jpg` della radice),
  `python3 strumenti/ritaglia.py 27 28` (solo quei capitoli), `--repertorio` (le 8 tavole del repertorio),
  `--manzoni` (la tavola `Alessandro_Manzoni.png`). Lo script **misura** la griglia, senza coordinate fisse: cerca
  i filetti delle 9 cornici e il bordo inferiore delle targhette, regge il doppio filetto (tavole 1–30) e il
  filetto singolo (31–38), scala le soglie sulle tavole a risoluzione minore. Se qualcosa non torna salta la tavola
  e non scrive nulla. Uscita in WebP qualità 82 a dimensione nativa, didascalia compresa, più `t.webp`,
  `dimensioni.json` e `sorgenti.json` (le misure delle tavole originali, che non sono nel repository). Richiede
  Pillow e numpy. Poi `python3 strumenti/prova-ritaglio.py`.
- **Didascalie e agganci** stanno in `CAPITOLI`, in `index.html`: per ogni capitolo `rev` (revisione), `titolo`
  (sottotitolo della tavola), `disponibile`, `didascalie` (le 9 incise, in ordine di lettura per righe),
  `agganci` (capoverso di `testo/NN.js` in cui comincia ogni scena), `fuori`, `capoversi` (lunghezze, scritte da
  `node strumenti/prova-capitoli.js --scrivi`). Il repertorio sta in `REPERTORIO` (nome, ruolo, tipo,
  immagine), la vita di Manzoni in `MANZONI`.
- Dopo aver cambiato capoversi, revisione o repertorio: `node strumenti/sincronizza-script.js`, poi reincollare
  lo script e pubblicare una Nuova versione.
- **Capitolo con stanze = tavola e testo congelati.** Le stanze salvano coordinate sulla vignetta e posizioni nel
  testo: un disegno nuovo o un testo ripreparato le romperebbe senza avviso. Una tavola si può rigenerare e
  ritagliare di nuovo **finché su quel capitolo non esistono stanze**. Se proprio serve dopo, si alza `rev` del
  capitolo: le stanze nate sulla revisione vecchia escono dalla bacheca e compaiono all'autore e al docente come
  «da ricontrollare» (`superata`), e vanno rifatte.

## Leve in `CONFIG`

In testa a `index.html`, fra `CONFIG-INIZIO` e `CONFIG-FINE` (il blocco lo leggono anche le prove).

| Leva | Valore | Significato |
|---|---|---|
| `TITOLO` | `'Promessi Sposi Escape Room'` | Nome dell'app. |
| `CREDITO` | `''` | Scritta facoltativa sotto il titolo della home; vuota, non compare. |
| `URL_SCRIPT` | indirizzo `/exec` | Apps Script dell'archivio; vuoto = modalità prova. |
| `CAPITOLI_APERTI` | `'tutti'` | Capitoli in bacheca e in officina: `'tutti'` (i disponibili), un elenco `'1,2,5'`, intervalli `'1-8'` o misti `'1-8, 12'`, oppure un array `[1, 3, 5]`. Contano solo i capitoli `disponibile: true`. |
| `TESTO_AL_GIOCATORE` | `'finestra'` | `'finestra'`: pulsante «Il testo del capitolo» sempre visibile durante il gioco (capitolo intero, aperto al punto della scena del riquadro) e passo dell'autore che si apre da solo quando la serratura si apre (e resta in «Manzoni lo racconta così»); `'apertura'`: niente pulsante, solo il passo all'apertura (la predefinita fino al 30/11/2026); `'sempre'`: pulsante del testo e passo solo a richiesta, mai da solo; `'mai'`: né pulsante né passo. Un valore sconosciuto vale `'finestra'`. |
| `AUDIOLIBRO` | `true` | Scheda Leggi: «Ascolta il capitolo», audiolibro integrale su YouTube in sincrono con il testo, per i capitoli che hanno i tempi (blocco `AUDIOLIBRO`). `false`: nessuna traccia dell'audiolibro, né pulsante né crediti, e nessun contatto con YouTube. |
| `RICERCA_NEL_TESTO` | `false` | `true` aggiunge alla finestra «Il testo del capitolo» un campo «Cerca nel capitolo» con «Trova il prossimo» (capoverso per capoverso, senza maiuscole e accenti). Spenta di serie: cercando la parola si aprirebbero le serrature «parola» e «codice» senza leggere il testo. |
| `RAGGIO_INDIZIO` | `70` | Area sensibile di un indizio sulla vignetta, in unità 0–1000. |
| `TOLLERANZA_PUNTO` | `20` | Margine aggiunto al raggio della zona di una serratura «punto». Vale anche per il server. |
| `BOZZA_OGNI_SECONDI` | `60` | Intervallo del salvataggio automatico della bozza (se ci sono modifiche). |
| `GIOCATE_PER_DATI` | `5` | Giocate minime prima che l'autore legga i Dati. Non governa «Taratura riuscita»: la soglia di 5 uscite è fissa in `previsioneCentrata` (blocco `REGOLE`, copiato nello script). |
| `FASCE` | `[3, 8]` | Aiuti medi per uscita: 0–3 facile, 4–8 media, 9 e oltre difficile. Vale anche per il server. |
| `LIMITI` | oggetto | Vincoli della stanza, validi anche per il server (vedi sotto). |

`LIMITI`: `indiziMin` 9 e `indiziMax` 18 (indizi nella stanza); `perRiquadro` [1, 3]; `frammento` 80;
`consegna` 120; `spinta` 100; `cartellino` 24 e `carte` [3, 5] (cartellini della serratura «ordine»); `codice`
[2, 4] cifre; `parola` [2, 16] lettere; `tipoMax` 3 (serrature dello stesso tipo); `passoMax` 600; `titolo`
[3, 32]; `raggio` [30, 150] (zona del «punto»); `missione` [10, 140]; `estratto` [80, 900]; `dati` 9000 e
`richiesta` 10500 (tetti di peso in caratteri, sotto i 12.000 misurati per una GET su Apps Script).

Le leve che valgono anche per il server (`LIMITI`, `TOLLERANZA_PUNTO`, `FASCE`) dopo una modifica chiedono
`node strumenti/sincronizza-script.js` e Nuova versione dello script. Nello script: `MODERAZIONE` (true),
`MAX_PER_AUTORE` (12), `AVVISI_OGNI_MINUTI`, `MAX_AVVISI_AL_GIORNO`, `MAIL_AVVISI`, `INDIRIZZO_GIOCO`.

## Soluzioni tecniche riusabili

- **Regole condivise fra gioco e server.** Il blocco `REGOLE` di `index.html` è JavaScript puro, senza DOM, ed è
  copiato tale e quale in `promessisposi.gs` da `sincronizza-script.js`, che scrive prima del blocco solo le
  definizioni che legge (`LIMITI`, `CAPITOLI` ridotto, `REPERTORIO` ridotto). Gioco e server non possono essere in
  disaccordo su che cosa è valido; una prova confronta le due copie.
- **UTF-8 e base64url scritti a mano.** Apps Script non ha `TextEncoder`, `TextDecoder`, `btoa`, `atob`: la stanza
  (JSON con chiavi corte) passa da UTF-8 a base64url con funzioni nostre, senza compressione. Decodifica sempre a
  ciclo, mai `String.fromCharCode.apply` (stack overflow su Safari). `prova-regole.js` gira in un contesto senza
  quelle funzioni, come Apps Script.
- **JSONP e pixel.** Il redirect di `/exec` rompe `fetch`: letture, bozze e invii in JSONP (callback casuale,
  tempo massimo 10–25 s: 25 per bozza, invio e decisioni del docente), dati di gioco con un pixel GET (`new Image().src`). Mai `|` nelle query: separatore `~`.
  Colonne di testo del foglio in formato `@` (altrimenti `000010000` diventa 10000). Tetto sulla richiesta intera
  controllato **prima** di decifrare.
- **`?script=` solo in locale.** L'indirizzo dell'archivio si può cambiare dall'indirizzo della pagina solo da
  `localhost` o `127.0.0.1`: una pagina pubblica non può essere indotta a mandare i dati altrove.
- **Macchina del salvataggio** (blocco `OFFICINA`): `versione` cresce a ogni modifica, `salvata` è la versione
  confermata dall'ultima risposta ok, `inVolo` il tentativo in corso. «salvata alle» solo dopo una risposta ok e
  se nel frattempo non è cambiato nulla; le risposte di un giro superato si ignorano; un rifiuto del server si
  ritenta solo dopo una modifica.
- **Concorrenza ottimista sulle bozze.** La pagina tiene `base` = il `salvato` della riga (dalla risposta della
  bozza o dall'azione autore) e lo manda con bozza e invio; lo script, sotto blocco, rifiuta con «cambiata» se la
  riga esiste e il suo `salvato` è diverso (riga nuova: base vuota). La risposta porta anche la `firma` (cyrb53)
  dei dati attuali: se coincide con quella di un salvataggio partito da questa pagina e rimasto senza risposta, la
  pagina adotta il nuovo `salvato` e riparte; altrimenti blocca i salvataggi di quella stanza. Una richiesta senza
  `base` (pagina vecchia) non viene controllata.
- **Blocco corto con una classe intera.** Lo script ha un solo blocco (`LockService`) per tutte le scritture. Per
  trovare una riga legge di tutte le righe solo le 5 colonne che la identificano (chiave, sid, v, stato, aid), mai
  `dati` e `scia`; della riga trovata legge e scrive solo le celle che servono. I pixel di gioco cercano la riga
  fuori dal blocco e la tengono in cache 2 minuti; dentro il blocco riconfermano la chiave e riscrivono i soli
  contatori. Il docente controlla la stanza fuori dal blocco e dentro riconferma che `salvato` non sia cambiato.
  `apps-script-finto.js` registra ogni lettura (righe, colonne, dentro o fuori dal blocco) e
  `prova-apps-script.js` lo verifica con 42 righe da 8.000 caratteri.
- **Gettoni contro le risposte vecchie.** Bacheca, Le mie stanze e area docente numerano ogni richiesta (`giro`):
  una risposta arrivata dopo che l'utente ha cambiato schermata o capitolo viene scartata invece di ridisegnare
  sopra lo stato nuovo.
- **Collaudo a «fotografia».** All'esito del collaudo si salva la codifica della stanza ripulita (`firmaStanza`);
  «Invia» è acceso solo se la stanza attuale ha la stessa fotografia. Qualunque modifica, anche un carattere, fa
  decadere il collaudo senza dover seguire i singoli campi.
- **Ripiego per le container query.** La vignetta si dimensiona con le container query; dove mancano (iPadOS
  sotto la 16, anche dentro SPIN) `dimensionaVignetta` calcola la misura più grande che sta nello spazio con il
  rapporto 690:463. Con la classe `senza-cq` su `<html>` il ripiego si forza anche altrove, per provarlo.
- **Logica pura separata dal disegno.** I blocchi `GIOCO`, `BACHECA`, `OFFICINA`, `AUTORE`, `DOCENTE`, `ROMANZO`, `ASCOLTO`,
  `TRAILER-TEMPI` non toccano il DOM: le prove li ritagliano da `index.html` fra i marcatori e li eseguono in
  Node con `vm`. Se toccassero il DOM, la prova si romperebbe.
- **Vignetta in lettura.** Nella scheda Leggi ogni scorrimento (al più uno per fotogramma, `requestAnimationFrame`)
  misura solo i capoversi d'aggancio (`offsetTop` dentro il contenitore che scorre, `position:relative`) e passa a
  `vignetteInLettura` la riga di lettura a un terzo dell'altezza; in fondo al testo la riga diventa infinita, così
  si accendono anche le ultime scene. Funziona con gli agganci in qualunque ordine e con due vignette sullo stesso
  capoverso; le scene «fuori» non si accendono scorrendo.
- **Audio YouTube che parte su iPad.** WebKit fa partire con l'audio il `<video>` dentro l'iframe solo se
  `playVideo()` arriva dentro un gesto dell'utente (non in `onReady`, non dopo un'attesa). Il primo tocco crea il
  lettore; a lettore pronto «Ascolta» chiama `seekTo` + `playVideo` in modo sincrono nel suo click. Prima del primo
  ascolto i salti spostano solo la posizione in memoria (un `seekTo` su un lettore mai partito lo farebbe partire
  fuori dal gesto). Rete di sicurezza: se dopo 3 s non suona, il video si scopre e riceve il dito (classe `tocca`):
  lo studente tocca il video stesso, poi si torna ai nostri comandi e la voce va al punto chiesto (`Audiolibro`).
- **Voce e testo in sincrono.** Ogni 250 ms `getCurrentTime()`; capoverso = l'ultimo `c[k] <= t + 0,15`
  (`capoversoAlTempo`, ricerca binaria). Lo scorrimento automatico tiene il capoverso a un ottavo dell'altezza, e
  per un capoverso più lungo di metà schermo la riga stimata (interpolazione lineare fra `c[k]` e `c[k+1]`) a un
  terzo; si muove solo oltre un dodicesimo di scarto. Rotella, dito e tasti sospendono il seguito; lo scroll
  automatico non lo sospende (finestra di 1,2 s). Subito dopo un salto il lettore può dare ancora il tempo vecchio:
  per 1,5 s i tempi fuori dal capitolo si ignorano (`assesto`). Logica pura nel blocco `ASCOLTO`.
- **Collegamento diretto senza memoria.** `#cap=12&leggi` si legge all'avvio e a ogni `hashchange`, poi
  `history.replaceState` toglie il cancelletto: un collegamento si può condividere, ma ricaricando la pagina si
  riparte dalla home come sempre.
- **Testo degli studenti mai come HTML.** Sempre `textContent` o `esc()`, anche nell'area docente.
- **Modali**: il contenuto sta in un contenitore nuovo a ogni apertura (gli ascoltatori non si sommano); le
  schermate sotto diventano `inert`, con una trappola del Tab dove `inert` manca.
- **iPad**: solo Pointer Events (tocco = `pointerdown` e `pointerup` vicini; chi scorre non tocca), nessuna
  informazione affidata al passaggio del mouse, audio sbloccato dentro un tocco.
- **Orologio del trailer**: se la voce suona comanda `audio.currentTime`, altrimenti un orologio interno con passo
  massimo 0,1 s per fotogramma (si ferma a pagina nascosta). La logica (`avanzaTempo`, `tempiTrailer`) è pura e
  provata a parte.
- **Avvisi raggruppati da Apps Script** (ereditato da Houses Dash): l'invio alza un segnale nelle proprietà, un
  attivatore a tempo legge e spedisce, e alla fine toglie sotto blocco solo le chiavi lette all'inizio: una stanza
  arrivata mentre la mail partiva non si perde.

## Stanze pronte

Cinque stanze già costruite, una sui capitoli II, IV, VIII, X e XX (come la stanza d'esempio del capitolo I, ma senza tutorial). Compaiono nella scheda «Gioca» del capitolo prima delle stanze dei compagni, nella bacheca (prime del loro capitolo) e con il segno «stanza pronta» sulla scheda del capitolo nel romanzo. Si giocano come l'esempio: senza nickname, senza scrivere nulla nell'archivio (`registraGiocata` è falso, perché la voce ha `esempio: true`), e non entrano nei numeri «N stanze» dei compagni. Difficoltà «media», salvo una `diff` dichiarata nella stanza. Il badge «Fedele al testo» c'è se tutti e nove i passi sono presenti.

Le stanze vivono in `strumenti/stanze/capNN.json` (`{ stanza, prove }`, lo stesso formato `Stanza` dell'officina; i revisori correggono lì). Il blocco `STANZE_PRONTE` di `index.html` (fra `/*STANZE-PRONTE-INIZIO*/` e `/*STANZE-PRONTE-FINE*/`) è **generato**: non si modifica a mano.

Per aggiungere o correggere una stanza pronta:

1. scrivi o correggi il JSON in `strumenti/stanze/` (una sola stanza per capitolo);
2. `node strumenti/verifica-stanze.js`: regole della stanza, prove contro il testo del capitolo;
3. `node strumenti/incorpora-stanze.js`: rifà la verifica e, se tutto passa, riscrive il blocco (idempotente; con un solo errore non scrive nulla).

`node strumenti/incorpora-stanze.js --controlla` esce con 1 se il blocco in `index.html` non coincide con i JSON.

## Strumenti di verifica

Tutte da rilanciare dopo una modifica; ognuna esce con 1 se qualcosa fallisce.

| Comando | Che cosa controlla |
|---|---|
| `python3 strumenti/prova-ritaglio.py` | Vignette di 38 capitoli, repertorio (8 tavole) e Manzoni: 9 file più `t.webp`, misure coerenti con la tavola sorgente, peso massimo 160 KB, `dimensioni.json` coerente. Avvisa per le tavole sotto i 2000 px (oggi la 30). |
| `python3 strumenti/prova-testo.py` | I 39 file di `testo/`: formato `caricaTesto({...})`, fonte Wikisource, 4.000–9.000 parole per capitolo, capoversi non vuoti e senza spazi ai bordi, inizio del capitolo I e fine del XXXVIII. |
| `node strumenti/prova-regole.js` | Blocco `REGOLE` in un contesto senza `TextEncoder`/`btoa`/`window`/`crypto`, come Apps Script: confronto delle serrature, codifica, problemi della stanza, codice personale. |
| `node strumenti/prova-capitoli.js` | `CAPITOLI` e `REPERTORIO`: 38 capitoli disponibili, revisione e capoversi coincidenti con `testo/NN.js`, 9 didascalie, 9 agganci dentro il testo, `fuori` valido, vignette sul disco; catalogo di 72 carte (27 · 27 · 18). `--scrivi` riscrive i capoversi. Non dice se un aggancio è giusto: quello si guarda in `agganci.html`. |
| `node strumenti/prova-gioco.js` | Motore della partita e stanza d'esempio: indizi, tentativi, aiuti in tre gradini, riepilogo. |
| `node strumenti/prova-testo-gioco.js` | Blocco `TESTO-GIOCO`: leva `TESTO_AL_GIOCATORE` (quattro valori, sconosciuti = `'finestra'`), capoverso a cui si apre il testo per ogni riquadro dei 38 capitoli (scene «fuori» in cima), ricerca facoltativa e «Trova il prossimo»; nel sorgente, che ogni lettura della leva passi da `levaTesto` e che la finestra non tocchi la partita (non è un aiuto). |
| `node strumenti/prova-bacheca.js` | Capitoli aperti (anche elenchi e intervalli), pulizia dell'elenco «stanze», stanze pronte in testa al loro capitolo e fuori dai conti, giocate registrate o no, parametri di passo, uscita e voto. |
| `node strumenti/prova-officina.js` | Stanza nuova e ripresa, estratto proposto, passo dalla selezione, distanza fra indizi, conteggi, problemi per riquadro, peso della bozza, macchina del salvataggio. |
| `node strumenti/prova-dati.js` | Collaudo e sua decadenza, debrief dell'autore, invio e suoi errori, righe di Le mie stanze, versione successiva, Dati (abbandoni, aiuti medi, previsione). |
| `node strumenti/prova-docente.js` | Righe della coda ripulite, gruppi e filtro, soluzione in chiaro, riquadri da rivedere e nota, parametri di modera, errori tradotti, rubrica e liste. |
| `node strumenti/prova-assistente.js` | Passi della «Guida passo passo» (campi, lunghezze, ordine, selettori presenti come attributo `id`/`class` o scritti da `campo()`/`cartaScelta()`) e posizione di etichetta e freccia su 1920×1080, 1024×768 e 768×1024. |
| `node strumenti/verifica-stanze.js` | Le stanze pronte in `strumenti/stanze/*.json`: regole della stanza, revisione del capitolo, cinque tipi di serratura, passo a parole intere in ogni riquadro, la prova dentro il passo, citazioni degli indizi presenti nel capitolo. |
| `node strumenti/incorpora-stanze.js --controlla` | Il blocco `STANZE_PRONTE` di `index.html` coincide con quello che si scriverebbe dai JSON (senza `--controlla` lo riscrive, dopo `verifica-stanze.js`). |
| `node strumenti/prova-romanzo.js` | Blocco `ROMANZO`: ricerca fra i capitoli (accenti, apostrofi, più parole, numeri arabi e romani), stanze per capitolo (una per sid, esempio escluso), vignetta in lettura dalla posizione dei capoversi (agganci in disordine, vignette con lo stesso capoverso, scene «fuori»), collegamento `#cap=12&leggi`, capitoli vicini. |
| `node strumenti/prova-audiolibro.js` | Blocco `AUDIOLIBRO` contro `testo/NN.js` (stessa `rev`, un tempo per capoverso, tempi crescenti, fine dopo l'ultimo) e blocco `ASCOLTO`: capitolo valido o no (leva spenta, rev diversa, tempi rotti), capoverso al tempo t (anticipo 0,15 s, sui tempi veri), confini del capitolo, formato del tempo, velocità, vignette della voce, scorrimento; nella pagina lettore senza distrattori, API caricata solo al tocco, avviso ambra, crediti. |
| `python3 strumenti/audiolibro.py incorpora --controlla` | Il blocco `AUDIOLIBRO` coincide con quello che si scriverebbe dalle trascrizioni (senza `--controlla` lo riscrive). |
| `node strumenti/prova-trailer.js` | Frasi e quadri in ordine, durata 60–70 s, ogni frase del copione presente una volta e in ordine, scala sulla durata vera dell'MP3, immagini sul disco. |
| `node strumenti/sincronizza-script.js --controlla` | Le regole copiate in `promessisposi.gs` coincidono con quelle di `index.html` (senza `--controlla` le ricopia). |
| `node strumenti/prova-apps-script.js` | `promessisposi.gs` su un foglio finto (`apps-script-finto.js`): bozze, invio con controllo a monte, bacheca, moderazione con nota e concorrenza, revisione del capitolo, tetti di peso, chiave docente e blocco dei tentativi, dati di gioco, badge di taratura, avvisi via mail con posta e attivatori simulati. |

Altri strumenti:

- `node strumenti/server-prova.js` (o la configurazione `prova` di `.claude/launch.json`), poi
  <http://localhost:8787/?script=http://localhost:8787/exec>: l'app con un archivio vero ma in memoria (lo script
  gira dentro il foglio finto). Chiave docente `prova-chiave-lunga`; `/exec?reset=1` svuota il foglio e rilegge
  lo script. Risponde solo dalla macchina stessa. **Mai provare sullo script vero.**
- `strumenti/agganci.html` (da `http://localhost:8787/strumenti/agganci.html`): per un capitolo, le 9 vignette
  accanto al capoverso agganciato, e il catalogo del repertorio. Serve al controllo a occhio degli agganci.
- `strumenti/misura-limite.html`: misura dal browser quanto può essere lunga una richiesta allo script.
- `python3 strumenti/prepara-testo.py [capitoli]`: riscarica e ripulisce il testo da Wikisource.

## Pubblicazione

GitHub (`sacrafamigliaandrea/promessi-sposi-escape-room`, pubblico) → Vercel, progetto collegato al repository:
ogni push su `main` pubblica. Framework «Other», nessun comando di build, cartella radice. `.vercelignore` tiene
fuori originali, `*.gs`, `strumenti`, `stampabili`, `docs`, `README.md`; vanno online `index.html`,
`prova-dispositivo.html`, `vignette/`, `repertorio/`, `manzoni/`, `testo/`, `audio/`. `.gitignore` tiene fuori
dal repository le tavole originali e il video.

## Che cosa è stato verificato, e che cosa no

**Verificato (30/11/2026).**

- Tutte le prove automatiche: ritaglio (342 vignette, 72 carte, 9 vignette di Manzoni), testo (39 file), regole
  (85), capitoli (1319), gioco (49), testo nel gioco (40), bacheca (50), officina (98), dati (88), docente (81), trailer (220), Apps
  Script sul foglio finto (155), regole del server allineate. Zero fallite.
- Nel browser, con il server di prova (1600 × 1000): tre stanze costruite nell'officina su tre capitoli diversi
  (II, VIII, XII), con tutti e cinque i tipi di serratura, carte legate agli indizi, passo e codice personale
  mostrato al primo salvataggio; bozze salvate («salvata alle»); collaudo riuscito e invio di tutte e tre; coda
  dell'area docente con «controllo superato», approvazione con un clic, rubrica. Poi, dopo una ricarica e con un
  altro nickname, le tre stanze giocate per intero dalla bacheca: una con errori e una spinta, una normale, una
  **chiedendo tutte le soluzioni** (18 spinte, 9 soluzioni); debrief rifiutato se incompleto, poi inviato; un
  abbandono dopo il riquadro 1. Altre giocate simulate con chiamate dirette a `/exec`. Dopo una ricarica,
  «Ne ho già uno» con il codice ha ritrovato le tre stanze; i Dati tornano con i conteggi attesi (aperture,
  abbandoni, errori, spinte e soluzioni per riquadro, pareri, sblocchi, previsione) e le tre schede portano
  «Taratura riuscita».
- Console senza errori, tranne il 404 previsto su `audio/trailer.mp3`. Nulla sul dispositivo: `localStorage`,
  `sessionStorage`, cookie, IndexedDB, cache e service worker vuoti durante e dopo le partite.
- Sullo script vero, in questa verifica, nulla: tutte le prove sono state fatte sul server di prova.

**Non verificato.**

- iPad vero e SPIN Safe Browser: tocchi, cassetto del testo, selezione nel testo, audio, fluidità. È il punto 2 di
  «Da fare per Andrea».
- L'audiolibro su iPad (01/12/2026): provato in Chrome sul Mac (suona, sincronia misurata in 8 punti, salti, fine
  del capitolo, avviso ambra con YouTube finto bloccato, «tocca il video» simulato), non ancora con il gesto di WebKit
  su un iPad vero né dietro SPIN.
- Scritture sullo script vero (bozza, invio, approvazione, giocata, mail di avviso): provate solo sul foglio
  finto, per non sporcare il Foglio di Andrea. La prima prova reale si fa con lo script reincollato.
- La voce del trailer è stata generata e pubblicata dopo la verifica nel browser: la sincronizzazione sulla durata vera (77 s) è provata solo con file di prova, non ascoltata in aula.
- La musica del trailer: provata nella logica (tempi, volume sotto la voce), non all'ascolto.
- Il giudizio di una classe: soglie (18 indizi, fasce di difficoltà, raggio degli indizi) tarate per calcolo, non
  ancora con gli studenti.

## Crediti

Alessandro Manzoni, *I promessi sposi* (edizione 1840) — testo da
[Wikisource](https://it.wikisource.org/wiki/I_promessi_sposi_(1840)), CC BY-SA 4.0.

Illustrazioni originali per la scuola: Andrea Cerioli · Scuola Sacra Famiglia di Orzinuovi.

Audiolibro: Ménéstrandise Audiolibri, voce di E. Camponeschi (YouTube, video `EElngqFx5sg`, incorporato con il
lettore di YouTube).
