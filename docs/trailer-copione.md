# Trailer d'apertura — copione per la voce

Approvato da Andrea il 29/11/2026. Durata prevista: 60–70 secondi.
Voce: Microsoft, voce neurale femminile italiana (consigliate `it-IT-ElsaNeural` o `it-IT-IsabellaNeural`),
generata da Andrea con **Azure AI Speech, livello gratuito** → Speech Studio → *Audio Content Creation*.

## Come generare l'audio

1. Su portal.azure.com crea una risorsa **Speech** (Servizi di Azure AI → Voce), piano tariffario **Free F0**.
2. Apri **Speech Studio** (speech.microsoft.com) → *Audio Content Creation* → nuovo file.
3. Passa alla vista **SSML** e incolla il blocco qui sotto (sostituisce tutto).
4. Ascolta con *Riproduci*; se una frase corre troppo, alza il valore di `break` che la precede.
5. *Esporta* → formato **MP3, 48 kHz, 96 kbit/s** (o il più vicino disponibile), mono.
6. Salva il file come `audio/trailer.mp3` nella cartella del progetto.

Le pause (`break`) segnano i tagli del montaggio: non toglierle, servono per sincronizzare le immagini.

## SSML

```xml
<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="it-IT">
  <voice name="it-IT-ElsaNeural">
    <mstts:express-as style="narration-professional">
      <prosody rate="-4%">
        Milano, milleseicentoventotto.<break time="500ms"/>
        Un lago, due ragazzi,<break time="250ms"/> un matrimonio che <emphasis level="moderate">non s'ha da fare</emphasis>.
        <break time="900ms"/>
        Duecento anni fa Alessandro Manzoni ha scritto una storia che parla ancora di noi:<break time="350ms"/>
        la paura e il coraggio,<break time="200ms"/> i potenti e chi non ha voce,<break time="200ms"/>
        la peste,<break time="150ms"/> la fuga,<break time="150ms"/> il perdono.
        <break time="700ms"/>
        L'Italia ha imparato a leggere su queste pagine.<break time="400ms"/>
        <emphasis level="strong">Adesso tocca a te.</emphasis>
        <break time="900ms"/>
        Scegli un capitolo che hai letto.<break time="300ms"/>
        La sua tavola ha nove scene:<break time="250ms"/> trasformale in nove serrature.
        <break time="600ms"/>
        Scegli chi deve uscire:<break time="250ms"/> Renzo,<break time="150ms"/> Lucia,<break time="150ms"/> fra Cristoforo.
        <break time="400ms"/>
        Nascondi gli indizi nei dettagli,<break time="200ms"/> scrivi gli enigmi,<break time="200ms"/>
        prova tu per primo la tua stanza.
        <break time="700ms"/>
        Il docente la legge e la pubblica.<break time="300ms"/> Poi la giocano i tuoi compagni.<break time="300ms"/>
        E tu scopri dove si sono fermati.
        <break time="900ms"/>
        <prosody rate="-10%">Leggi bene.<break time="400ms"/> Nascondi meglio.</prosody>
        <break time="800ms"/>
        Promessi Sposi Escape Room.<break time="500ms"/> <emphasis level="strong">Entra.</emphasis>
      </prosody>
    </mstts:express-as>
  </voice>
</speak>
```

Se lo stile `narration-professional` non è disponibile per la voce scelta, togli le due righe
`<mstts:express-as …>` e `</mstts:express-as>`: il resto funziona uguale.

## Testo semplice (per i sottotitoli)

> Milano, 1628. Un lago, due ragazzi, un matrimonio che *non s'ha da fare*.
> Duecento anni fa Alessandro Manzoni ha scritto una storia che parla ancora di noi: la paura e il coraggio, i potenti e chi non ha voce, la peste, la fuga, il perdono.
> L'Italia ha imparato a leggere su queste pagine. Adesso tocca a te.
> Scegli un capitolo che hai letto. La sua tavola ha nove scene: trasformale in nove serrature.
> Scegli chi deve uscire: Renzo, Lucia, fra Cristoforo. Nascondi gli indizi nei dettagli, scrivi gli enigmi, prova tu per primo la tua stanza.
> Il docente la legge e la pubblica. Poi la giocano i tuoi compagni. E tu scopri dove si sono fermati.
> Leggi bene. Nascondi meglio.
> Promessi Sposi Escape Room. Entra.
