#!/usr/bin/env python3
"""Prepara il testo del romanzo per "Le nove chiavi": scrive testo/00.js ... testo/38.js.

FONTE
  Wikisource in italiano, "I promessi sposi (1840)" (edizione definitiva con le
  vignette del Gonin), capitoli I-XXXVIII piu' l'Introduzione (come 00.js).
  https://it.wikisource.org/wiki/I_promessi_sposi_(1840)
LICENZA
  Testo e trascrizione di Wikisource: CC BY-SA 4.0 (v. pagina del progetto).
  L'attribuzione e' obbligatoria: ogni file riporta l'URL della pagina d'origine
  nel campo `fonte`, e l'app deve mostrare un credito a Wikisource.
COME RILANCIARLO
  python3 strumenti/prepara-testo.py        (un capitolo alla volta, ~2 s di pausa;
                                             se risponde 429 attende 30/60/90 s;
                                             il server rifiuta le richieste a raffica,
                                             quindi fino a 4 tentativi se la risposta
                                             non e' JSON)
  python3 strumenti/prova-testo.py          (verifica)
  Opzionale: python3 strumenti/prepara-testo.py 5 12   (solo i capitoli indicati)
FORMATO
  Ogni file contiene una sola chiamata
  caricaTesto({ cap, rev, titolo, fonte, capoversi: [...] });
  caricaTesto e' una funzione globale definita da chi carica il file.
PULIZIA
  Si tengono solo i <p> del testo; si scartano metadati dc:, marcatori di pagina
  [p. N], navigazione, tabelle, figure (vignette e didascalie), stili, note.
"""
import html, json, os, re, sys, time
import urllib.parse, urllib.request
from html.parser import HTMLParser
from pathlib import Path

USER_AGENT = 'prepara-testo/1.0'
API = 'https://it.wikisource.org/w/api.php'
BASE = 'I promessi sposi (1840)/'
USCITA = Path(__file__).resolve().parent.parent / 'testo'
PAUSA = 2.0
TENTATIVI = 4
ATTESA_RIFIUTO = 30  # secondi, moltiplicati per il numero del tentativo (HTTP 429)

NUMERI = ['', 'primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto', 'settimo', 'ottavo', 'nono',
          'decimo', 'undecimo', 'duodecimo', 'decimoterzo', 'decimoquarto', 'decimoquinto',
          'decimosesto', 'decimosettimo', 'decimottavo', 'decimonono', 'vigesimo',
          'vigesimoprimo', 'vigesimosecondo', 'vigesimoterzo', 'vigesimoquarto', 'vigesimoquinto',
          'vigesimosesto', 'vigesimosettimo', 'vigesimottavo', 'vigesimonono', 'trigesimo',
          'trigesimoprimo', 'trigesimosecondo', 'trigesimoterzo', 'trigesimoquarto',
          'trigesimoquinto', 'trigesimosesto', 'trigesimosettimo', 'trigesimottavo']


def romano(n):
    out = ''
    for v, s in ((10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')):
        while n >= v:
            out += s
            n -= v
    return out


def pagina(cap):
    return BASE + ('Introduzione' if cap == 0 else 'Capitolo ' + romano(cap))


def titolo(cap):
    return 'Introduzione' if cap == 0 else 'Capitolo ' + NUMERI[cap]


def url_pagina(cap):
    return 'https://it.wikisource.org/wiki/' + urllib.parse.quote(pagina(cap).replace(' ', '_'), safe='/()_')


def scarica(cap):
    # PREPARA_CACHE=<cartella>: salva/riusa le pagine scaricate (utile per rifinire l'estrazione)
    cache = os.environ.get('PREPARA_CACHE')
    if cache and (Path(cache) / ('%02d.html' % cap)).exists():
        return (Path(cache) / ('%02d.html' % cap)).read_text(encoding='utf-8')
    h = _scarica(cap)
    if cache:
        Path(cache).mkdir(parents=True, exist_ok=True)
        (Path(cache) / ('%02d.html' % cap)).write_text(h, encoding='utf-8')
    return h


def _scarica(cap):
    q = urllib.parse.urlencode({'action': 'parse', 'page': pagina(cap), 'prop': 'text',
                                'format': 'json', 'formatversion': 2})
    ultimo = None
    for t in range(1, TENTATIVI + 1):
        try:
            req = urllib.request.Request(API + '?' + q, headers={'User-Agent': USER_AGENT})
            with urllib.request.urlopen(req, timeout=60) as r:
                d = json.loads(r.read().decode('utf-8'))
            return d['parse']['text']
        except Exception as e:  # risposta non JSON, errore di rete, pagina assente
            ultimo = e
            print('  tentativo %d/%d fallito: %s' % (t, TENTATIVI, e))
            time.sleep(ATTESA_RIFIUTO * t if '429' in str(e) else PAUSA * t * 2)
    raise RuntimeError('capitolo %d non scaricabile: %s' % (cap, ultimo))


VOID = {'br', 'img', 'link', 'meta', 'hr', 'input', 'wbr'}
# elementi interi da scartare
SCARTA_TAG = {'style', 'script', 'figure', 'table', 'sup', 'noscript'}
# classi/id da scartare (metadati, numeri di pagina, intestazioni, navigazione)
SCARTA_CLASSI = {'numeropagina', 'ws-noexport', 'metadata', 'noprint', 'mw-editsection',
                 'quality-msg', 'prp-pages-output-header', 'frecciaCapitolo', 'Sezione_note', 'references'}
# nota: titolo del romanzo e "CAPITOLO ..." stanno in div.centertext, che pero' contiene anche
# versi centrati (cap. XXVIII): non si scarta il div, si scartano le righe TUTTE MAIUSCOLE (v. chiudi)


# capolettere senza testo alternativo nell'immagine (lette sul testo: "Lo sventurato vicario...")
CAPOLETTERE = {13: 'L'}

BLOCCHI = {'p', 'div', 'figure', 'table', 'tr', 'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3', 'h4'}


class Estrattore(HTMLParser):
    """Flusso di testo: il capoverso si chiude a ogni elemento di blocco.

    Nota (soluzione documentata): su Wikisource i primi capoversi di alcuni
    capitoli (quelli con la capolettera) NON sono dentro <p>, ma testo "nudo"
    tra elementi di blocco; per questo non ci si limita ai <p>.
    """

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pila = []        # (tag, scartato)
        self.corr = []
        self.capoversi = []
        self.prefisso = ''    # capolettera rimasta sola in un capoverso
        self.dopo_figura = False  # una vignetta ha interrotto il testo dopo l'ultimo capoverso

    def scartato(self):
        return any(s for _, s in self.pila)

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            if tag == 'br' and not self.scartato():
                self.corr.append(' ')
            return
        a = dict(attrs)
        classi = set((a.get('class') or '').split())
        s = tag in SCARTA_TAG or bool(classi & SCARTA_CLASSI) or a.get('id') in ('dati', 'ws-data')
        if tag == 'div' and (a.get('style') or '').startswith('display:none'):
            s = True
        if tag in BLOCCHI and not s and not self.scartato():
            self.chiudi()
        if 'numeropagina' in classi and not self.scartato() and not ''.join(self.corr).strip():
            self.dopo_figura = True   # il capoverso e' spezzato da un cambio di pagina: v. chiudi()
        if tag == 'figure' and not self.scartato():
            self.chiudi()
            self.dopo_figura = True
        self.pila.append((tag, s))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        # chiude fino al tag corrispondente (HTML ben formato nella risposta dell'API)
        chiuso_scartato = False
        for i in range(len(self.pila) - 1, -1, -1):
            if self.pila[i][0] == tag:
                chiuso_scartato = self.pila[i][1]
                del self.pila[i:]
                break
        if tag in BLOCCHI and not self.scartato() and not chiuso_scartato:
            self.chiudi()

    def handle_data(self, data):
        if not self.scartato():
            self.corr.append(data)

    def chiudi(self):
        t = ''.join(self.corr)
        self.corr = []
        t = re.sub(r'\s+', ' ', t.replace('\u00a0', ' ')).strip()
        t = re.sub(r'(?<=“) | (?=”)', '', t)   # la fonte compone « “ parola ” » con spazi
        if not t:
            return
        m = re.fullmatch('\ue000([^\ue001]*)\ue001', t)
        if m:                 # la capolettera e' un blocco a se': va unita al capoverso che segue
            self.prefisso = m.group(1)
            return
        t = re.sub('\ue000([^\ue001]*)\ue001\\s*', r'\1', t)
        if re.fullmatch(r'[A-ZÀ-Ù ,.\']{3,60}', t):   # titolo del romanzo, "CAPITOLO XIII.", "INTRODUZIONE."
            return
        t = self.prefisso + t
        self.prefisso = ''
        # Soluzione documentata: le vignette del Gonin e i cambi di pagina cadono anche NEL MEZZO
        # di un capoverso (</p><figure>...</figure> o <p>[p. N], poi il resto della frase in
        # minuscolo): si riuniscono.
        prec = self.capoversi[-1] if self.capoversi else ''
        # si unisce se il precedente finisce con , o ; (frase certamente interrotta, anche se il
        # pezzo seguente comincia in maiuscola: cap. XI, XXVII) oppure se il seguente comincia in
        # minuscolo dopo una vignetta/cambio pagina/punteggiatura non finale.
        if prec and (prec[-1] in ',;' or (t[0].islower() and (self.dopo_figura or prec[-1] not in '.!?:”»…"'))):
            self.capoversi[-1] += ' ' + t
        else:
            self.capoversi.append(t)
        self.dopo_figura = False


def estrai(testo_html, cap=None):
    testo_html = re.sub(r'<!--.*?-->', '', testo_html, flags=re.S)
    # capolettera: la lettera e' nel testo alternativo dell'immagine (a volte "L'") o in uno
    # span nascosto; se manca (cap. XIII) si usa CAPOLETTERE. Si sostituisce con un segnaposto
    # che l'estrattore riunisce al resto del capoverso.
    def capolettera(m):
        interno = m.group(1)
        n = re.search(r'<span style="display:none;">([^<]+)</span>', interno) or re.search(r'<img alt="([^"]+)"', interno)
        lettera = html.unescape(n.group(1)) if n else CAPOLETTERE.get(cap)
        if not lettera:
            raise RuntimeError('capolettera non riconoscibile nel capitolo %d' % cap)
        return '\ue000' + lettera + '\ue001'
    testo_html = re.sub(r'<div class="dropinitial"[^>]*>(.*?)</div>', capolettera, testo_html, flags=re.S)
    e = Estrattore()
    e.feed(testo_html)
    e.chiudi()
    return e.capoversi


def scrivi(cap, capoversi):
    USCITA.mkdir(exist_ok=True)
    dati = {'cap': cap, 'rev': 1, 'titolo': titolo(cap), 'fonte': url_pagina(cap), 'capoversi': capoversi}
    # una sola chiamata, stringhe in JSON (UTF-8, niente escape non-ASCII)
    corpo = json.dumps(dati, ensure_ascii=False, indent=1)
    (USCITA / ('%02d.js' % cap)).write_text('caricaTesto(' + corpo + ');\n', encoding='utf-8')


def cache_scarta(cap):
    cache = os.environ.get('PREPARA_CACHE')
    if cache:
        f = Path(cache) / ('%02d.html' % cap)
        if f.exists():
            f.unlink()


def completo(cap, cp):
    """Guardia contro risposte troncate: capoversi, parole e finale con punteggiatura."""
    parole = sum(len(c.split()) for c in cp)
    minimo_cp, minimo_parole = (3, 1000) if cap == 0 else (20, 4000)
    return len(cp) >= minimo_cp and parole >= minimo_parole and cp[-1][-1] in '.!?”»…'


def main():
    if len(sys.argv) == 3:
        capitoli = range(int(sys.argv[1]), int(sys.argv[2]) + 1)
    else:
        capitoli = range(0, 39)
    for i, cap in enumerate(capitoli):
        if i and not (os.environ.get('PREPARA_CACHE') and (Path(os.environ['PREPARA_CACHE']) / ('%02d.html' % cap)).exists()):
            time.sleep(PAUSA)
        for tentativo in range(TENTATIVI):
            cp = estrai(scarica(cap), cap)
            if completo(cap, cp):
                break
            print('  estrazione incompleta (%d capoversi), riprovo' % len(cp))
            cache_scarta(cap)     # con PREPARA_CACHE la pagina in cache e' la stessa: va riscaricata
            time.sleep(ATTESA_RIFIUTO)
        else:
            raise RuntimeError('capitolo %d: estrazione incompleta' % cap)
        scrivi(cap, cp)
        print('%s: %d capoversi, %d parole' % (titolo(cap), len(cp), sum(len(c.split()) for c in cp)))


if __name__ == '__main__':
    main()
