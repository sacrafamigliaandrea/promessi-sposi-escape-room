#!/usr/bin/env python3
"""Ritaglia le 9 vignette di ogni tavola dei Promessi Sposi.

Uso:
    python3 strumenti/ritaglia.py            # tutte le tavole N.png / N.jpeg / N.jpg nella radice
    python3 strumenti/ritaglia.py 27 28 29   # solo i capitoli indicati

QUANDO ARRIVANO NUOVE TAVOLE (es. 27-38): copiarle nella radice del progetto come N.png (o
N.jpeg / N.jpg), lanciare `python3 strumenti/ritaglia.py N` e poi `python3 strumenti/prova-ritaglio.py`.
Lo script NON usa coordinate fisse: cerca i filetti scuri delle cornici (doppio filetto su carta
chiara) e usa le misure di riferimento (tavole 1-26, 2388 x 1792, scalate per la larghezza reale)
solo per controllare il risultato. Se una tavola non ha esattamente 9 cornici, o se una cornice e'
lontana oltre 20 px (scalati) dal riferimento, la tavola viene saltata con un messaggio e non si
scrive nulla: in quel caso guardare la tavola e, se e' davvero diversa, aggiornare i RIF_*.

Ogni ritaglio va dal filetto interno della cornice (+4 px) fino al bordo inferiore della targhetta
della didascalia (che sporge sotto la parte dipinta). Uscita: vignette/NN/K.webp (K = 1..9 in
ordine di lettura, qualita' 82, dimensione nativa), vignette/NN/t.webp (tavola intera a 960 px) e
vignette/dimensioni.json con le dimensioni in pixel di ogni vignetta.
"""
import json, os, sys
import numpy as np
from PIL import Image

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
USCITA = os.path.join(RADICE, "vignette")
LARG_RIF = 2388
# Riferimenti a 2388 px: filetto interno sinistro/destro delle 3 colonne, fondo della parte dipinta
# delle 3 righe (misure di partenza del progetto, +-2 px).
RIF_COL = [(114, 798), (850, 1534), (1588, 2272)]
RIF_FONDO = [684, 1172, 1660]
RIF_TOP = [287, 777, 1264]   # filetto interno superiore delle 3 righe
TOLLERANZA = 20      # px a 2388, scalati
MARGINE = 4          # px di filetto da includere
SOGLIA_SCURO = 120   # grigio sotto cui un pixel e' filetto
SOGLIA_SCURO_BR = 165  # idem per tavole a bassa risoluzione (filetti sottili e sfumati)
QUALITA = 82
LARG_T = 960


def trova_tavole(argv):
    tav = {}
    for f in os.listdir(RADICE):
        nome, _, est = f.rpartition(".")
        if nome.isdigit() and est.lower() in ("png", "jpeg", "jpg"):
            tav[int(nome)] = os.path.join(RADICE, f)
    if argv:
        voluti = [int(a) for a in argv]
        mancanti = [n for n in voluti if n not in tav]
        if mancanti:
            sys.exit(f"Tavole non trovate nella radice: {mancanti}")
        return {n: tav[n] for n in sorted(voluti)}
    return dict(sorted(tav.items()))


def corsa_1d(v):
    """(lunghezza, inizio) della corsa continua piu' lunga di True in un vettore booleano."""
    if not v.any():
        return 0, 0
    d = np.diff(np.concatenate(([0], v.view(np.int8), [0])))
    ini, fin = np.where(d == 1)[0], np.where(d == -1)[0]
    i = int(np.argmax(fin - ini))
    return int(fin[i] - ini[i]), int(ini[i])


def gruppi(ys):
    """Raggruppa indici consecutivi (tolleranza 1) in [(primo, ultimo)]."""
    out = []
    for y in ys:
        if out and y - out[-1][1] <= 2:
            out[-1][1] = y
        else:
            out.append([y, y])
    return out


def trova_cornice(scuro, s, rif_x, rif_top, rif_fondo):
    """Cerca la cornice attorno alla posizione di riferimento. Restituisce
    (x0, x1, y0, ydip, ytarg) del filetto interno, o una stringa con il motivo del fallimento."""
    tol = round(TOLLERANZA * s)
    H, W = scuro.shape
    xa, xb = max(0, round(rif_x[0] * s) - tol - 15), min(W, round(rif_x[1] * s) + tol + 16)
    # 1. filetto orizzontale in alto: un doppio filetto (esterno + interno), si prende l'interno
    cand = []
    for y in range(max(0, round(rif_top * s) - tol - 15), min(H, round(rif_top * s) + tol + 1)):
        n, i = corsa_1d(scuro[y, xa:xb])
        if 640 * s <= n <= 720 * s:
            cand.append((y, xa + i, xa + i + n - 1))
    gr = gruppi([c[0] for c in cand])
    coppia = [i for i in range(len(gr) - 1) if 7 * s <= gr[i + 1][0] - gr[i][0] <= 15 * s + 2]
    if not coppia:
        return "doppio filetto superiore non trovato"
    g_int = gr[coppia[0] + 1]
    ytop = g_int[0]   # prima riga del gruppo: sotto il filetto la parte dipinta puo' essere scura
    riga = [c for c in cand if c[0] == g_int[0]][0]
    x0, x1 = riga[1], riga[2]
    # 2. fondo della parte dipinta: filetto orizzontale (interrotto dalla targhetta) piu' vicino alla posizione di riferimento
    cand = []
    for y in range(max(0, round(rif_fondo * s) - tol - 15), min(H, round(rif_fondo * s) + tol + 16)):
        if scuro[y, x0:x1 + 1].sum() >= 300 * s:   # conta, non corsa: la targhetta spezza il filetto
            cand.append(y)
    gr = gruppi(cand)
    if not gr:
        return "fondo della parte dipinta non trovato"
    best = min(gr, key=lambda g: abs(g[1] - rif_fondo * s))
    ydip = best[1]   # ultima riga del gruppo (sopra puo' esserci una parte dipinta scura)
    # 3. bordo inferiore della targhetta della didascalia: ultimo filetto lungo prima della
    #    cornice della riga successiva (il filetto esterno della cornice passa dietro la targhetta)
    cand = [y for y in range(int(ydip) + round(10 * s), min(H, int(ydip) + round(72 * s)))
            if corsa_1d(scuro[y, x0:x1 + 1])[0] >= 200 * s]
    if not cand:
        return "targhetta della didascalia non trovata"
    ytarg = gruppi(cand)[-1][1]
    return x0, x1, ytop, ydip, ytarg


def controlla(f, rif_x, rif_fondo, s):
    """Messaggio di errore o None, confrontando una cornice con le misure di riferimento."""
    x0, x1, _y0, ydip, _yt = f
    tol = TOLLERANZA * s
    if abs(x0 - rif_x[0] * s) > tol or abs(x1 - rif_x[1] * s) > tol:
        return f"colonna x={x0}-{x1} lontana dal riferimento {rif_x[0]*s:.0f}-{rif_x[1]*s:.0f}"
    if abs(ydip - rif_fondo * s) > tol:
        return f"fondo dipinto y={ydip:.0f} lontano dal riferimento {rif_fondo*s:.0f}"
    return None


def ritaglia(n, percorso):
    im = Image.open(percorso).convert("RGB")
    s = im.size[0] / LARG_RIF
    scuro = np.asarray(im.convert("L")) < (SOGLIA_SCURO if s >= 0.8 else SOGLIA_SCURO_BR)
    cornici = []
    for r in range(3):
        for c in range(3):
            f = trova_cornice(scuro, s, RIF_COL[c], RIF_TOP[r], RIF_FONDO[r])
            err = f if isinstance(f, str) else controlla(f, RIF_COL[c], RIF_FONDO[r], s)
            if err:
                print(f"Tavola {n:02d}: SALTATA - vignetta {r*3+c+1}: {err}")
                return None
            cornici.append(f)
    m = round(MARGINE * s)
    cartella = os.path.join(USCITA, f"{n:02d}")
    os.makedirs(cartella, exist_ok=True)
    dims = []
    for k, (x0, x1, y0, _yd, yt) in enumerate(cornici, 1):
        v = im.crop((x0 - m, int(y0) - m, x1 + m + 1, int(yt) + m))
        v.save(os.path.join(cartella, f"{k}.webp"), "WEBP", quality=QUALITA, method=6)
        dims.append(list(v.size))
    w, h = im.size
    t = im.resize((LARG_T, round(h * LARG_T / w)), Image.LANCZOS)
    t.save(os.path.join(cartella, "t.webp"), "WEBP", quality=QUALITA, method=6)
    print(f"Tavola {n:02d}: 9 vignette ({dims[0][0]}x{dims[0][1]} circa)")
    return dims


def main():
    tavole = trova_tavole(sys.argv[1:])
    os.makedirs(USCITA, exist_ok=True)
    p_dim = os.path.join(USCITA, "dimensioni.json")
    try:
        with open(p_dim) as f:
            tutte = json.load(f)
    except (OSError, ValueError):
        tutte = {}
    saltate = 0
    for n, p in tavole.items():
        d = ritaglia(n, p)
        if d is None:
            saltate += 1
        else:
            tutte[f"{n:02d}"] = d
    with open(p_dim, "w") as f:
        json.dump(dict(sorted(tutte.items())), f, separators=(",", ":"))
    if saltate:
        print(f"{saltate} tavole saltate")
        sys.exit(1)


if __name__ == "__main__":
    main()
