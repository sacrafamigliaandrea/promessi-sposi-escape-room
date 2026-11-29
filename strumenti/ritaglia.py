#!/usr/bin/env python3
"""Ritaglia le 9 vignette di ogni tavola dei Promessi Sposi.

Uso:
    python3 strumenti/ritaglia.py            # tutte le tavole N.png / N.jpeg / N.jpg nella radice
    python3 strumenti/ritaglia.py 27 28 29   # solo i capitoli indicati

QUANDO ARRIVANO NUOVE TAVOLE: copiarle nella radice del progetto come N.png (o N.jpeg / N.jpg),
lanciare `python3 strumenti/ritaglia.py N` e poi `python3 strumenti/prova-ritaglio.py`.
Lo script MISURA la griglia, senza coordinate fisse: cerca i filetti scuri superiori delle 9 cornici
(corse scure larghe quanto una vignetta; nelle tavole a doppio filetto tiene quello interno), poi per
ogni riga il bordo inferiore della targhetta della didascalia. Controlli (la tavola viene SALTATA con
un messaggio e non si scrive nulla se falliscono): esattamente 9 cornici in griglia 3x3, stessa
larghezza (+-1,5%), stessa altezza per riga, proporzioni plausibili, bordi inferiori concordi.
Funziona sia con le tavole a doppio filetto (1-30) sia a filetto singolo (31-38). Tavole a
risoluzione minore (es. 30.jpeg, 1152 px) sono gestite scalando le soglie con la larghezza.

Ogni ritaglio va dal filetto interno della cornice (+4 px) al bordo inferiore della targhetta
(+4 px). Uscita: vignette/NN/K.webp (K = 1..9 in ordine di lettura, qualita' 82, dimensione nativa),
vignette/NN/t.webp (tavola intera a 960 px) e vignette/dimensioni.json con le dimensioni di ogni vignetta.
"""
import json, os, sys
import numpy as np
from PIL import Image

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
USCITA = os.path.join(RADICE, "vignette")
LARG_RIF = 2388      # larghezza di riferimento delle tavole 1-26: le soglie in px si scalano da qui
MARGINE = 4          # px di filetto da includere
SOGLIA_SCURO = 120   # grigio sotto cui un pixel e' filetto
SOGLIA_SCURO_BR = 165  # idem per tavole a bassa risoluzione (filetti sottili e sfumati)
QUALITA = 82
QUALITA_T = 70       # miniatura della tavola: margine sotto il limite di 160 KB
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


def corse_riga(v, minimo, massimo):
    """Tutte le corse continue di True lunghe fra minimo e massimo: [(inizio, fine)]."""
    d = np.diff(np.concatenate(([0], v.view(np.int8), [0])))
    ini, fin = np.where(d == 1)[0], np.where(d == -1)[0]
    return [(int(i), int(f) - 1) for i, f in zip(ini, fin) if minimo <= f - i <= massimo]


def filetti_superiori(scuro, s):
    """Cerca i filetti orizzontali superiori delle cornici: corse scure larghe quanto una vignetta
    (600-720 px a 2388). Restituisce [(y, x0, x1)]: y = prima riga del filetto. Nelle tavole a doppio
    filetto si tiene solo quello interno; sotto un filetto il dipinto puo' essere scuro, quindi righe
    consecutive con gli stessi estremi contano come un solo filetto."""
    gr = []   # [y_prima, y_ultima, x0, x1]
    for y in range(scuro.shape[0]):
        for x0, x1 in corse_riga(scuro[y], 600 * s, 720 * s):
            for g in gr:
                if g[1] == y - 1 and abs(g[2] - x0) <= 2 and abs(g[3] - x1) <= 2:
                    g[1] = y
                    break
            else:
                gr.append([y, y, x0, x1])
    # Le vere cornici si riconoscono perche' lo stesso rettangolo (stessi estremi x0-x1) si ripete in
    # 3 righe distanti fra loro; il dipinto scuro, le targhette e il titolo non lo fanno.
    tol = 5 * s + 1
    valide = []   # (x0, x1, [riga1, riga2, riga3]) con riga = (y, x0, x1)
    for seme in sorted(gr, key=lambda g: (g[2], g[3], g[0])):
        if any(abs(v[0] - seme[2]) <= 2 * s + 1 and abs(v[1] - seme[3]) <= 2 * s + 1 for v in valide):
            continue   # rettangolo gia' trovato
        gs = [h for h in gr if abs(h[2] - seme[2]) <= tol and abs(h[3] - seme[3]) <= tol]
        # candidati righe: prima riga di ogni gruppo di filetti vicini (sotto un filetto il dipinto
        # puo' essere scuro); si cerca la terna con passo uguale fra righe
        righe = []
        for g in sorted(gs, key=lambda g: g[0]):
            if not righe or g[0] - righe[-1][0] > 8 * s:
                righe.append((g[0], g[2], g[3]))
        terne = [(abs((b[0] - a[0]) - (c[0] - b[0])), a, b, c)
                 for i, a in enumerate(righe) for j, b in enumerate(righe[i + 1:], i + 1)
                 for c in righe[j + 1:]
                 if b[0] - a[0] > 300 * s and abs((b[0] - a[0]) - (c[0] - b[0])) <= 0.02 * (c[0] - a[0])]
        if terne:
            valide.append((seme[2], seme[3], list(min(terne)[1:])))

    # varianti dello stesso rettangolo (estremi entro tol): resta la piu' larga
    valide.sort(key=lambda v: v[0] - v[1])
    uniche = []
    for v in valide:
        if not any(abs(v[0] - u[0]) <= tol and abs(v[1] - u[1]) <= tol for u in uniche):
            uniche.append(v)
    valide = uniche

    def es_interno(o, c):
        """o sta 6-16 px dentro c (anche se un lato di c e' nascosto in parte)."""
        a, b = o[0] - c[0], c[1] - o[1]
        return (-3 * s - 1 <= a <= 16 * s and -3 * s - 1 <= b <= 16 * s
                and (6 * s <= a or 6 * s <= b) and a + b >= 8 * s)

    # nelle tavole a doppio filetto anche il filetto esterno si ripete 3 volte: si tiene l'interno
    interne = [c for c in valide
               if not any(es_interno(o, c) for o in valide if o is not c)]
    return [r for c in interne for r in c[2]]


def raggruppa(valori, tol):
    """Cluster 1D di valori ordinati entro tol: lista di liste."""
    out = []
    for v in sorted(valori):
        if out and v - out[-1][-1] <= tol:
            out[-1].append(v)
        else:
            out.append([v])
    return out


def trova_griglia(scuro, s):
    """Trova le 9 cornici misurando la tavola (nessuna posizione fissa). Restituisce
    ([(x0, x1, y0, ybase)] in ordine di lettura, None) oppure (None, motivo)."""
    top = filetti_superiori(scuro, s)
    if len(top) != 9:
        return None, f"trovati {len(top)} filetti superiori di cornice, attesi 9"
    righe = raggruppa([y for y, _, _ in top], 3 * s + 1)
    colonne = raggruppa([x for _, x, _ in top], 3 * s + 1)
    if len(righe) != 3 or len(colonne) != 3 or any(len(r) != 3 for r in righe):
        return None, f"le cornici non formano una griglia 3x3 ({len(righe)} righe, {len(colonne)} colonne)"
    larg = [x1 - x0 for _, x0, x1 in top]
    if max(larg) > min(larg) * 1.015 + 1:
        return None, f"larghezze delle cornici discordanti ({min(larg)}-{max(larg)})"
    top.sort(key=lambda c: (round(c[0] / (40 * s)), c[1]))
    H = scuro.shape[0]
    celle, offset = [], []
    for r in range(3):
        riga = top[r * 3:r * 3 + 3]
        y0 = int(np.median([c[0] for c in riga]))
        if r < 2:
            limite = int(np.median([c[0] for c in top[(r + 1) * 3:(r + 1) * 3 + 3]]) - 16 * s)
        else:
            limite = min(H - 1, y0 + max(offset) + round(4 * s))   # la stessa altezza delle righe sopra
        basi = []
        for (_, x0, x1) in riga:
            ys = [y for y in range(y0 + round(300 * s), limite + 1)
                  if scuro[y, x0:x1 + 1].sum() >= 200 * s]
            if not ys:
                return None, f"riga {r+1}: bordo inferiore della targhetta non trovato"
            basi.append(raggruppa(ys, 2)[-1][-1])
        yb = int(np.median(basi))
        if max(basi) - min(basi) > 3 * s + 1:
            return None, f"riga {r+1}: bordi inferiori discordanti {basi}"
        offset.append(yb - y0)
        for (_, x0, x1) in riga:
            celle.append((x0, x1, y0, yb))
    if max(offset) - min(offset) > 0.015 * max(offset) + 2:
        return None, f"altezze delle righe discordanti {offset}"
    w, h = celle[0][1] - celle[0][0], offset[0]
    if not (0.25 <= w / (s * LARG_RIF) <= 0.31 and 0.6 <= h / w <= 0.75):
        return None, f"proporzioni anomale delle cornici ({w}x{h})"
    return celle, None


def ritaglia(n, percorso):
    im = Image.open(percorso).convert("RGB")
    s = im.size[0] / LARG_RIF
    scuro = np.asarray(im.convert("L")) < (SOGLIA_SCURO if s >= 0.8 else SOGLIA_SCURO_BR)
    cornici, err = trova_griglia(scuro, s)
    if err:
        print(f"Tavola {n:02d}: SALTATA - {err}")
        return None
    m = round(MARGINE * s)
    cartella = os.path.join(USCITA, f"{n:02d}")
    os.makedirs(cartella, exist_ok=True)
    dims = []
    for k, (x0, x1, y0, yt) in enumerate(cornici, 1):
        v = im.crop((x0 - m, y0 - m, x1 + m + 1, yt + m))
        v.save(os.path.join(cartella, f"{k}.webp"), "WEBP", quality=QUALITA, method=6)
        dims.append(list(v.size))
    w, h = im.size
    t = im.resize((LARG_T, round(h * LARG_T / w)), Image.LANCZOS)
    t.save(os.path.join(cartella, "t.webp"), "WEBP", quality=QUALITA_T, method=6)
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
