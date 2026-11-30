# Decisioni prese durante la costruzione

Elenco delle scelte fatte senza chiederti, con il costo se sono sbagliate. Ricontrollale: quelle che non ti vanno bene si cambiano.

## Contenuti

1. **Capitoli 27–30 e 31–38.** Le tavole arrivate durante il lavoro sono entrate tutte. Il ritaglio misura la griglia invece di presupporla, così regge anche la cornice diversa delle tavole 31–38. La tavola 30 è a metà risoluzione: vignette meno nitide finché non la rigeneri.
2. **Frase finale del capitolo XXXVIII** fissata sul testo scaricato da Wikisource, non a memoria. Il tetto di 9.000 parole per capitolo dipende dal capitolo XXIV, che ne ha 8.671.
3. **Agganci vignetta → testo esatti, in qualunque ordine.** Il piano li voleva crescenti, ma in 15–20 capitoli la tavola mette le scene in un ordine diverso dal romanzo. Le scene raccontate in un altro capitolo sono segnate in `fuori` e l'officina avvisa lo studente. Agganci incerti, da far vedere alla collega: cap. 2 v3, 7 v6, 12 v7, 19 v6–v7, 28 v6.
4. **Carta «I Bravi».** Nel catalogo il nome è «I Bravi»: la didascalia della tavola, «il Griso e Nibbio», è sbagliata, perché il Nibbio è dell'Innominato. Corretta il 30 novembre 2026: la didascalia della tavola ora è «I BRAVI — Gli sgherri di Don Rodrigo».
5. **Didascalia 8 di Manzoni** in minuscolo, «l'incontro con Garibaldi»: sulla tavola c'è un refuso.
6. **Ritaglio di Manzoni** in `manzoni/`, separato dal repertorio: non sono carte di gioco.

## Gioco e officina

7. **Copertina = uno scenario** scelto dall'autore (proposta mia, che non hai obiettato).
8. **Estratto d'ingresso proposto dall'officina** a partire dal capoverso agganciato alla vignetta 1; lo studente lo sposta o lo accorcia (80–900 caratteri). È la mia lettura di «devi già mostrare l'estratto».
9. **Campi dell'officina su una riga:** un «a capo» incollato diventa uno spazio.
10. **Collaudo legato alla «fotografia» della stanza:** se lo studente modifica e poi rimette tutto com'era, il collaudo torna valido.
11. **Una versione nascosta non chiude la strada:** dopo una versione nascosta si può fare la successiva.
12. **Le giocate dell'autore sulla propria stanza non entrano nei dati.** Lo riconosco dal codice personale inserito nella sessione.
13. **Gli studenti hanno un solo codice per stanza** anche in coppia. Se il codice cambia con una stanza aperta già salvata, l'app la salva con il codice vecchio e la chiude con un avviso.
14. **Salvataggi che non si sovrascrivono:** se la stessa stanza è stata salvata da un altro iPad, o da un salvataggio più recente, l'officina avvisa in ambra e smette di salvare quella stanza invece di sovrascriverla. Costo: un avviso in più per le coppie che lavorano su due iPad.

## Area docente

15. **«Rimetti in coda»** per le stanze nascoste: utile se ne nascondi una per sbaglio.
16. **Approva e rimanda lavorano sulla versione che hai letto:** se lo studente l'ha cambiata nel frattempo, la coda si ricarica con un avviso.

## Aspetto e piattaforma

17. **Crediti senza link dentro l'app:** in SPIN un link potrebbe far uscire dall'app e perdere il lavoro in memoria. I link restano nel README.
18. **iPadOS 15 o successivo** dichiarato come requisito minimo.

## Problemi noti, lasciati per il prossimo intervento

- **Messaggio sbagliato in un caso raro.** Se un salvataggio scade ma arriva lo stesso, l'invio successivo può bloccare la stanza con il messaggio «salvata da un altro dispositivo». Non si perde nulla: si riapre da «Riprendi una bozza».
- **Script: manca `SpreadsheetApp.flush()` prima di rilasciare il blocco.** Indebolisce il controllo dei salvataggi in una finestra di tempo piccola. La correzione è di una riga, al prossimo aggiornamento dello script.
- **Script: due casi da millisecondi.** `stanza_` non riconferma la chiave fra due letture. Inoltre «Ne ho già uno», premuto durante il primo salvataggio in corso, porta a un errore «altro-autore».
