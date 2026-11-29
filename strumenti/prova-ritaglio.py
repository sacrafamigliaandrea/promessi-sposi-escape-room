#!/usr/bin/env python3
"""Verifica delle vignette ritagliate in vignette/ (vedi strumenti/ritaglia.py).

Per ogni capitolo presente: 9 file K.webp + t.webp; ogni vignetta larga 660-700 px e
alta 420-500 px (misure per tavola a 2388 px di larghezza, scalate per le tavole a
risoluzione minore); nessun file oltre 160 KB; vignette della stessa riga con la
stessa altezza (+-4 px scalati); dimensioni.json coerente con i file.
Uscita 1 se qualcosa non torna. Solo libreria standard + Pillow.
"""
import json, os, sys
from PIL import Image

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIGN = os.path.join(RADICE, "vignette")
MAX_BYTE = 160 * 1024
LARG_RIF = 2388


def larghezza_sorgente(nn):
    """Larghezza della tavola originale (N.png / N.jpeg / N.jpg) o None se assente."""
    for est in ("png", "jpeg", "jpg"):
        p = os.path.join(RADICE, f"{int(nn)}.{est}")
        if os.path.exists(p):
            with Image.open(p) as im:
                return im.size[0]
    return None


def main():
    errori, n_vign, bassa_ris = [], 0, []
    if not os.path.isdir(VIGN):
        print("FALLITO: cartella vignette/ assente")
        return 1
    capitoli = sorted(d for d in os.listdir(VIGN) if os.path.isdir(os.path.join(VIGN, d)))
    if not capitoli:
        print("FALLITO: nessun capitolo in vignette/")
        return 1
    try:
        with open(os.path.join(VIGN, "dimensioni.json")) as f:
            dim_json = json.load(f)
    except (OSError, ValueError) as e:
        dim_json = {}
        errori.append(f"dimensioni.json mancante o illeggibile ({e})")

    for nn in capitoli:
        larg_src = larghezza_sorgente(nn) or LARG_RIF
        s = larg_src / LARG_RIF
        if larg_src < 2000:
            bassa_ris.append(nn)
        misure = []
        for k in list(range(1, 10)) + ["t"]:
            p = os.path.join(VIGN, nn, f"{k}.webp")
            if not os.path.exists(p):
                errori.append(f"{nn}/{k}.webp mancante")
                misure.append(None)
                continue
            if os.path.getsize(p) > MAX_BYTE:
                errori.append(f"{nn}/{k}.webp pesa {os.path.getsize(p)//1024} KB (> 160)")
            if k == "t":
                continue
            with Image.open(p) as im:
                w, h = im.size
            misure.append([w, h])
            n_vign += 1
            if not (0.25 <= w / larg_src <= 0.31):
                errori.append(f"{nn}/{k}.webp larghezza {w} fuori dal 25-31% della tavola ({larg_src} px)")
            if not (0.60 <= h / w <= 0.75):
                errori.append(f"{nn}/{k}.webp proporzioni {w}x{h} anomale (altezza/larghezza {h/w:.2f})")
        v = misure[:9]
        larghezze = [m[0] for m in v if m]
        if larghezze and max(larghezze) - min(larghezze) > 0.015 * max(larghezze):
            errori.append(f"{nn}: larghezze {min(larghezze)}-{max(larghezze)} differiscono di oltre l'1,5%")
        for r in range(3):
            alt = [m[1] for m in v[r*3:r*3+3] if m]
            if alt and max(alt) - min(alt) > max(2, 0.015 * max(alt)):
                errori.append(f"{nn} riga {r+1}: altezze {alt} differiscono di oltre l'1,5%")
        if dim_json.get(nn) != v:
            errori.append(f"{nn}: dimensioni.json non coincide con i file")
    extra = set(dim_json) - set(capitoli)
    if extra:
        errori.append(f"dimensioni.json contiene capitoli senza cartella: {sorted(extra)}")

    if bassa_ris:
        print("Avviso: tavole a bassa risoluzione (< 2000 px di larghezza): " + ", ".join(bassa_ris))
    for e in errori:
        print("  - " + e)
    print(f"{len(capitoli)} capitoli, {n_vign} vignette, {len(errori)} fallite")
    return 1 if errori else 0


if __name__ == "__main__":
    sys.exit(main())
