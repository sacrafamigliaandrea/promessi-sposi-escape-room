#!/usr/bin/env python3
"""Prova del testo del romanzo: controlla testo/00.js ... testo/38.js.

Ogni file contiene una sola chiamata caricaTesto({...}); qui la si esegue con
una funzione finta e si verificano le regole del progetto.
Uso: python3 strumenti/prova-testo.py
"""
import json, re, sys
from pathlib import Path

RADICE = Path(__file__).resolve().parent.parent
CARTELLA = RADICE / 'testo'
# Frase finale del capitolo XXXVIII, letta dal testo scaricato (edizione 1840).
FINE_38 = 'Ma se in vece fossimo riusciti ad annoiarvi, credete che non s’è fatto apposta.'
# (apostrofo tipografico ’ come nella fonte; prima: «… vogliatene bene a chi l’ha scritta, e anche un pochino a chi l’ha raccomodata.»)
INIZIO_1 = 'Quel ramo del lago di Como'

fallite = []
def controlla(cond, msg):
    if not cond:
        fallite.append(msg)

def carica(path):
    src = path.read_text(encoding='utf-8')
    m = re.fullmatch(r'\s*caricaTesto\((\{.*\})\);?\s*', src, re.S)
    if not m:
        return None
    # chiavi non quotate: le trasformo in JSON
    obj = re.sub(r'^\{\s*', '{', m.group(1))
    obj = re.sub(r'([{,]\s*)(cap|rev|titolo|fonte|capoversi)\s*:', r'\1"\2":', obj)
    return json.loads(obj)

# Capoversi che nel testo scaricato terminano senza punteggiatura finale per un difetto della
# fonte (verificato sul sorgente Wikisource): nel cap. XXXVI manca il punto dopo «gli andò incontro»
# (cambio di pagina; il capoverso seguente e' un nuovo capoverso di dialogo).
ECCEZIONI_FINALE = {(36, 'e gli andò incontro')}

PROIBITI = [r'\[p\.', '◄', '►', r'<[^>]+>', r'dc:', r'^\s*\d+\s*$']

def main():
    if not CARTELLA.is_dir():
        print('FALLITO: cartella testo/ assente')
        return 1
    n = 0
    for k in range(0, 39):
        p = CARTELLA / ('%02d.js' % k)
        if not p.exists():
            fallite.append('%s mancante' % p.name); continue
        d = carica(p)
        if d is None:
            fallite.append('%s: formato non valido' % p.name); continue
        n += 1
        cp = d.get('capoversi', [])
        controlla(d.get('cap') == k, '%s: cap=%r' % (p.name, d.get('cap')))
        controlla(d.get('rev') == 1, '%s: rev' % p.name)
        controlla(str(d.get('fonte', '')).startswith('https://it.wikisource.org/'), '%s: fonte' % p.name)
        controlla(bool(d.get('titolo')), '%s: titolo' % p.name)
        controlla(len(cp) >= (20 if k >= 1 else 3), '%s: solo %d capoversi' % (p.name, len(cp)))  # l'Introduzione e' breve (pochi capoversi lunghi)
        if k >= 1:
            parole = sum(len(c.split()) for c in cp)
            # il capitolo XXIV conta 8.671 parole: il tetto e' 9.000, non 8.000
            controlla(4000 <= parole <= 9000, '%s: %d parole' % (p.name, parole))
        for i, c in enumerate(cp):
            controlla(isinstance(c, str) and c.strip() == c and c, '%s: capoverso %d vuoto/spazi' % (p.name, i))
            if c[-1] in ',;' or (c[-1] not in '.!?:”»…"\'—„’' and not any(k == e[0] and c.endswith(e[1]) for e in ECCEZIONI_FINALE)):
                fallite.append('%s: capoverso %d finisce senza punteggiatura finale: ...%s' % (p.name, i, c[-30:]))
            for pat in PROIBITI:
                if re.search(pat, c):
                    fallite.append('%s: capoverso %d contiene %s' % (p.name, i, pat)); break
    if (CARTELLA / '01.js').exists():
        d = carica(CARTELLA / '01.js')
        controlla(d and d['capoversi'][0].startswith(INIZIO_1), '01.js non comincia con «%s»' % INIZIO_1)
    if (CARTELLA / '38.js').exists():
        d = carica(CARTELLA / '38.js')
        ult = d['capoversi'][-1]
        # la frase finale deve essere una frase a se' (preceduta da punto e spazio, o da sola)
        controlla(ult.endswith(FINE_38) and (ult == FINE_38 or ult[:-len(FINE_38)].endswith('. ')),
                  '38.js: finale diverso da quello atteso')
    print('%d file letti, %d fallite' % (n, len(fallite)))
    for f in fallite[:30]:
        print('  -', f)
    return 1 if fallite or n != 39 else 0

sys.exit(main())
