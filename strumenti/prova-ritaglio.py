#!/usr/bin/env python3
"""Verifica le vignette ritagliate in vignette/ e, se esistono, repertorio/ e manzoni/ (vedi strumenti/ritaglia.py).
manzoni/ e' una tavola sola senza sottocartella (manzoni/K.webp, chiave "manzoni" nei json).

Per ogni tavola presente: 9 file K.webp + t.webp; le 9 vignette hanno la stessa larghezza (+-1,5%)
e quelle della stessa riga la stessa altezza (+-1,5%); le misure sono coerenti con la tavola sorgente
(larghezza 25-31% di quella della tavola, altezza/larghezza fra 0,60 e 0,75, targhetta compresa), quindi
valgono per qualunque layout e risoluzione; nessun file oltre 160 KB; dimensioni.json coerente con i
file. Le misure delle tavole sorgente (non presenti in git) vengono da sorgenti.json, scritto da
ritaglia.py; se l'originale c'e' si controlla che coincida. Uscita 1 se qualcosa non torna. Solo libreria standard + Pillow.
"""
import json, os, sys
from PIL import Image

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIGN = os.path.join(RADICE, "vignette")
REP = os.path.join(RADICE, "repertorio")
MANZ = os.path.join(RADICE, "manzoni")
ORIGINALI = {"manzoni": "Alessandro_Manzoni"}   # nome della tavola -> nome del file originale, se diverso
MAX_BYTE = 160 * 1024


def misure_sorgente_su_disco(nome):
    """[larghezza, altezza] della tavola originale nella radice (N.png / .jpeg / .jpg), o None.
    Gli originali sono fuori da git: serve solo come controllo incrociato quando ci sono."""
    for base in {ORIGINALI.get(nome, nome), str(int(nome)) if nome.isdigit() else nome}:
        for est in ("png", "jpeg", "jpg"):
            p = os.path.join(RADICE, f"{base}.{est}")
            if os.path.exists(p):
                with Image.open(p) as im:
                    return list(im.size)
    return None


def controlla(cartella, errori, bassa_ris, piatta=False):
    """Controlla una cartella di tavole ritagliate; restituisce (n_tavole, n_vignette).
    piatta: la cartella e' essa stessa la tavola (manzoni/), chiave = nome della cartella."""
    nome_dir = os.path.basename(cartella)
    tavole = [nome_dir] if piatta else sorted(d for d in os.listdir(cartella) if os.path.isdir(os.path.join(cartella, d)))
    file_di = (lambda nn, k: os.path.join(cartella, f"{k}.webp")) if piatta else (lambda nn, k: os.path.join(cartella, nn, f"{k}.webp"))
    n_vign = 0
    try:
        with open(os.path.join(cartella, "dimensioni.json")) as f:
            dim_json = json.load(f)
    except (OSError, ValueError) as e:
        dim_json = {}
        errori.append(f"{nome_dir}/dimensioni.json mancante o illeggibile ({e})")
    try:
        with open(os.path.join(cartella, "sorgenti.json")) as f:
            sorgenti = json.load(f)
    except (OSError, ValueError) as e:
        sorgenti = {}
        errori.append(f"{nome_dir}/sorgenti.json mancante o illeggibile ({e})")
    for nn in tavole:
        src = sorgenti.get(nn)
        if src is None:
            errori.append(f"{nome_dir}/{nn}: misure della tavola sorgente assenti in sorgenti.json")
        disco = misure_sorgente_su_disco(nn)
        if disco is not None and src is not None and disco != src:
            errori.append(f"{nome_dir}/{nn}: sorgenti.json dice {src} ma la tavola originale misura {disco}")
        larg_src = (src or disco or [2388, 1792])[0]
        if larg_src < 2000:
            bassa_ris.append(nn)
        misure = []
        for k in list(range(1, 10)) + ["t"]:
            p = file_di(nn, k)
            if not os.path.exists(p):
                errori.append(f"{nome_dir}/{nn}/{k}.webp mancante")
                misure.append(None)
                continue
            if os.path.getsize(p) > MAX_BYTE:
                errori.append(f"{nome_dir}/{nn}/{k}.webp pesa {os.path.getsize(p)//1024} KB (> 160)")
            if k == "t":
                continue
            with Image.open(p) as im:
                w, h = im.size
            misure.append([w, h])
            n_vign += 1
            if not (0.25 <= w / larg_src <= 0.31):
                errori.append(f"{nome_dir}/{nn}/{k}.webp larghezza {w} fuori dal 25-31% della tavola ({larg_src} px)")
            if not (0.60 <= h / w <= 0.75):
                errori.append(f"{nome_dir}/{nn}/{k}.webp proporzioni {w}x{h} anomale (altezza/larghezza {h/w:.2f})")
        v = misure[:9]
        larghezze = [m[0] for m in v if m]
        if larghezze and max(larghezze) - min(larghezze) > 0.015 * max(larghezze):
            errori.append(f"{nome_dir}/{nn}: larghezze {min(larghezze)}-{max(larghezze)} differiscono di oltre l'1,5%")
        for r in range(3):
            alt = [m[1] for m in v[r*3:r*3+3] if m]
            if alt and max(alt) - min(alt) > max(2, 0.015 * max(alt)):
                errori.append(f"{nome_dir}/{nn} riga {r+1}: altezze {alt} differiscono di oltre l'1,5%")
        if dim_json.get(nn) != v:
            errori.append(f"{nome_dir}/{nn}: dimensioni.json non coincide con i file")
    extra = (set(dim_json) | set(sorgenti)) - set(tavole)
    if extra:
        errori.append(f"{nome_dir}/dimensioni.json contiene tavole senza cartella: {sorted(extra)}")
    return len(tavole), n_vign


def main():
    errori, bassa_ris = [], []
    if not os.path.isdir(VIGN):
        print("FALLITO: cartella vignette/ assente")
        return 1
    n_cap, n_vign = controlla(VIGN, errori, bassa_ris)
    if n_cap == 0:
        print("FALLITO: nessun capitolo in vignette/")
        return 1
    n_rep = n_vrep = 0
    if os.path.isdir(REP):
        n_rep, n_vrep = controlla(REP, errori, bassa_ris)
    n_man = n_vman = 0
    if os.path.isdir(MANZ):
        n_man, n_vman = controlla(MANZ, errori, bassa_ris, piatta=True)
    if bassa_ris:
        print("Avviso: tavole a bassa risoluzione (< 2000 px di larghezza): " + ", ".join(bassa_ris))
    for e in errori:
        print("  - " + e)
    msg = f"{n_cap} capitoli, {n_vign} vignette"
    if n_rep:
        msg += f"; repertorio: {n_rep} tavole, {n_vrep} immagini"
    if n_man:
        msg += f"; Manzoni: {n_vman} vignette"
    print(f"{msg}, {len(errori)} fallite")
    return 1 if errori else 0


if __name__ == "__main__":
    sys.exit(main())
