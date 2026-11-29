# Promessi Sposi Escape Room

Escape room sui *Promessi Sposi* costruite dagli studenti della Scuola Sacra Famiglia di Orzinuovi: per un
capitolo letto, la tavola illustrata (9 vignette) diventa una stanza a catena in cui ogni riquadro nasconde gli
indizi per aprire il successivo. Il docente approva, i compagni giocano.

Progetto e decisioni: [`docs/2026-11-29-escape-room-design.md`](docs/2026-11-29-escape-room-design.md).
Piano di costruzione: [`docs/2026-11-29-escape-room-piano.md`](docs/2026-11-29-escape-room-piano.md).

## File della cartella

| File | A che cosa serve |
|---|---|
| `index.html` | Tutta l'app. |
| `vignette/NN/K.webp` | Vignetta K (1–9) del capitolo NN, ritagliata dalle tavole. |
| `testo/NN.js` | Il capitolo NN diviso in capoversi. |
| `audio/trailer.mp3` | Voce del trailer d'apertura (copione in `docs/trailer-copione.md`, Azure AI Speech). Se manca, il trailer va con i soli sottotitoli; se c'è, i tagli si scalano sulla sua durata. |
| `promessisposi.gs` | Apps Script dell'archivio (Foglio Google). Non va online. |
| `strumenti/` | Ritaglio, preparazione del testo, prove, server di prova. Non vanno online. |
| `stampabili/` | Etichette per il codice personale, rubrica. Non vanno online. |
| `docs/` | Design e piano. Non vanno online. |
| `N.png` | Tavole originali (fuori da git e dal deploy). |

## Crediti

Alessandro Manzoni, *I promessi sposi* (edizione 1840), testo da
[Wikisource](https://it.wikisource.org/wiki/I_promessi_sposi_(1840)), CC BY-SA 4.0.

Illustrazioni originali per la scuola: Andrea Cerioli · Scuola Sacra Famiglia di Orzinuovi.
