#!/usr/bin/env python3
"""Audiolibro sincronizzato: tempi d'inizio di ogni capoverso nell'audiolibro integrale su YouTube.

L'audiolibro: «I Promessi Sposi, A. Manzoni - Audiolibro Integrale», Ménéstrandise Audiolibri, voce di E. Camponeschi,
https://www.youtube.com/watch?v=EElngqFx5sg (un video solo, 78703 s). Nell'app lo suona il lettore YouTube incorporato;
l'audio NON e' nel repository. Per misurare i tempi serve una copia locale della traccia, `audiolibro.mp3` nella radice
del progetto (esclusa da git con /*.mp3; deve cominciare dal secondo zero del video).

Uso (tre passi, ognuno riprende da dove si era fermato):
  1. trascrizione, parola per parola, con i tempi (mlx-whisper, sul Mac con chip Apple; circa 9x il tempo reale,
     due ore e mezza per tutto il romanzo). Serve un ambiente Python con mlx-whisper:
        uv venv --python 3.12 .venv-audiolibro && uv pip install --python .venv-audiolibro/bin/python mlx-whisper
        .venv-audiolibro/bin/python strumenti/audiolibro.py trascrivi [N ...]
     -> strumenti/audiolibro-trascrizioni/NN.json (escluse da git: sono grandi e contengono il testo letto)
  2. allineamento della trascrizione ai capoversi di testo/NN.js e controllo della qualita':
        python3 strumenti/audiolibro.py allinea [N ...]
  3. scrittura del blocco AUDIOLIBRO in index.html (oppure --controlla: esce con 1 se il blocco e' diverso):
        python3 strumenti/audiolibro.py incorpora [--controlla]

Come funziona l'allineamento: testo e trascrizione si riducono a parole minuscole senza accenti e senza apostrofi,
poi difflib.SequenceMatcher cerca i tratti uguali. Sono «ancore» solo i tratti di almeno 3 parole uguali di fila (un
«e» o un «di» isolato non conta). L'inizio di un capoverso e' il tempo della sua prima parola se e' un'ancora; se no
(per esempio «Oh!» trascritto diversamente) si interpola fra l'ancora precedente e la successiva. Capitolo I: 92% delle
parole ancorate, 55 capoversi su 64 con la prima parola ancorata; 12 capoversi a caso ritagliati dal tempo calcolato e
ritrascritti da capo cominciano tutti con le prime parole del capoverso.
Un capitolo entra nel blocco solo se: tempi crescenti, almeno 80% di parole ancorate, ogni capoverso con un tempo.
La revisione del testo (rev di testo/NN.js) viene scritta nel blocco: se il testo cambia, l'app ignora i tempi vecchi.
"""
import bisect, difflib, json, os, re, subprocess, sys, time, unicodedata

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(RADICE, 'audiolibro.mp3')
TRASCR = os.path.join(RADICE, 'strumenti', 'audiolibro-trascrizioni')
INDEX = os.path.join(RADICE, 'index.html')
VIDEO = 'EElngqFx5sg'
DURATA = 78703.003
FONTE = 'Ménéstrandise Audiolibri, voce di E. Camponeschi'
# Indice della descrizione del video (il secondo «Capitolo XXI» dell'indice e' il XXII)
INDICE = ['0:00', '38:52', '1:05:56', '1:38:15', '2:10:43', '2:41:54', '3:11:33', '3:50:06', '4:35:55', '5:20:02',
          '6:08:10', '6:46:33', '7:15:10', '7:46:24', '8:18:05', '8:50:21', '9:21:24', '9:53:52', '10:23:42', '10:54:10',
          '11:23:06', '11:54:38', '12:20:32', '12:59:01', '13:53:40', '14:23:23', '14:55:07', '15:27:21', '16:11:58',
          '16:40:32', '17:04:52', '17:41:29', '18:19:10', '18:59:37', '19:42:39', '20:09:45', '20:50:05', '21:17:17']
MARG = 20          # secondi in piu' prima e dopo il capitolo, per non perdere attacco e chiusa
MIN_ANCORA = 3     # parole uguali di fila per fare un'ancora
MIN_ANCORATE = 0.80
INIZIO_BL, FINE_BL = '/*AUDIOLIBRO-INIZIO*/', '/*AUDIOLIBRO-FINE*/'


def sec(s):
    v = 0
    for p in s.split(':'):
        v = v * 60 + int(p)
    return v


INIZI = [sec(s) for s in INDICE]


def norm_parole(s):
    s = unicodedata.normalize('NFKD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"[’'`]", ' ', s)
    return [w for w in re.split(r'[^a-z0-9]+', s) if w]


def testo(n):
    t = open(os.path.join(RADICE, 'testo', f'{n:02d}.js'), encoding='utf8').read()
    return json.loads(t[t.index('(') + 1:t.rindex(')')])


def trascrivi(capitoli):
    import mlx_whisper
    os.makedirs(TRASCR, exist_ok=True)
    if not os.path.exists(AUDIO):
        sys.exit('manca ' + AUDIO)
    for n in capitoli:
        dest = os.path.join(TRASCR, f'{n:02d}.json')
        if os.path.exists(dest):
            continue
        a = max(0, INIZI[n - 1] - MARG)
        b = min(DURATA, (INIZI[n] if n < 38 else DURATA) + MARG)
        wav = os.path.join(TRASCR, f'{n:02d}.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-to', str(b), '-i', AUDIO, '-ac', '1', '-ar', '16000', wav], check=True)
        t0 = time.time()
        r = mlx_whisper.transcribe(wav, path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language='it',
                                   word_timestamps=True, condition_on_previous_text=False, verbose=None,
                                   initial_prompt='I promessi sposi di Alessandro Manzoni. Renzo, Lucia, don Abbondio, Perpetua.')
        parole = [{'w': w['word'], 's': round(w['start'] + a, 2), 'e': round(w['end'] + a, 2), 'p': round(w.get('probability', 0), 3)}
                  for seg in r['segments'] for w in seg.get('words', [])]
        json.dump({'cap': n, 'da': a, 'a': b, 'parole': parole}, open(dest + '.tmp', 'w'), ensure_ascii=False)
        os.replace(dest + '.tmp', dest)
        os.remove(wav)
        print(f'cap {n}: {len(parole)} parole, audio {b - a:.0f}s in {time.time() - t0:.0f}s', flush=True)


def allinea(n):
    """-> dict con i tempi d'inizio dei capoversi (secondi assoluti nel video) e gli indicatori di qualita'."""
    T = json.load(open(os.path.join(TRASCR, f'{n:02d}.json'), encoding='utf8'))
    tw, tt = [], []
    for w in T['parole']:
        for x in norm_parole(w['w']):
            tw.append(x)
            tt.append((w['s'], w['e']))
    X = testo(n)
    caps = X['capoversi']
    xw, xcap = [], []
    for k, c in enumerate(caps):
        for x in norm_parole(c):
            xw.append(x)
            xcap.append(k)
    blocchi = [b for b in difflib.SequenceMatcher(None, xw, tw, autojunk=False).get_matching_blocks() if b.size >= MIN_ANCORA]
    anc = [(b.a + d, tt[b.b + d][0]) for b in blocchi for d in range(b.size)]
    ia = [a for a, _ in anc]

    def tempo(i):
        k = bisect.bisect_left(ia, i)
        if k < len(ia) and ia[k] == i:
            return anc[k][1], 0
        if 0 < k < len(ia):
            (a0, t0), (a1, t1) = anc[k - 1], anc[k]
            return t0 + (t1 - t0) * (i - a0) / (a1 - a0), min(i - a0, a1 - i)
        if k == 0:
            return anc[0][1] - 0.35 * (ia[0] - i), ia[0] - i
        return anc[-1][1] + 0.35 * (i - ia[-1]), i - ia[-1]

    primo = {}
    for i, k in enumerate(xcap):
        primo.setdefault(k, i)
    c, dubbi = [], []
    for k in range(len(caps)):
        if k not in primo:
            c.append(None)
            continue
        t, dist = tempo(primo[k])
        c.append(round(t, 1))
        if dist > 2:
            dubbi.append((k, dist, caps[k][:50]))
    ultimo = max(b.b + b.size - 1 for b in blocchi)
    ts = [t for t in c if t is not None]
    return {'cap': n, 'rev': X['rev'], 'c': c, 'fine': round(tt[ultimo][1] + 0.5, 1),
            'ancorate': len(anc) / max(1, len(xw)), 'crescenti': all(b > a for a, b in zip(ts, ts[1:])),
            'completo': all(t is not None for t in c), 'dubbi': dubbi}


def capitoli_trascritti():
    return sorted(int(f[:2]) for f in os.listdir(TRASCR) if re.fullmatch(r'\d\d\.json', f)) if os.path.isdir(TRASCR) else []


def buono(r):
    return r['crescenti'] and r['completo'] and r['ancorate'] >= MIN_ANCORATE


def blocco():
    righe = []
    for n in capitoli_trascritti():
        r = allinea(n)
        if not buono(r):
            print(f'cap {n}: SCARTATO (ancorate {r["ancorate"]:.0%}, crescenti {r["crescenti"]}, completo {r["completo"]})')
            continue
        righe.append(f'{n}: {{ rev: {r["rev"]}, fine: {r["fine"]}, c: {json.dumps(r["c"])} }}')
    return (INIZIO_BL + f"\nconst AUDIOLIBRO = {{\n  video: '{VIDEO}', fonte: '{FONTE}',\n  capitoli: {{\n    "
            + ',\n    '.join(righe) + '\n  }\n};\n'), len(righe)


def main():
    arg = sys.argv[1:]
    if not arg:
        sys.exit(__doc__)
    cmd, resto = arg[0], arg[1:]
    if cmd == 'trascrivi':
        trascrivi([int(a) for a in resto] or list(range(1, 39)))
    elif cmd == 'allinea':
        for n in [int(a) for a in resto] or capitoli_trascritti():
            r = allinea(n)
            print(f'cap {n}: capoversi {len(r["c"])}, ancorate {r["ancorate"]:.1%}, crescenti {r["crescenti"]}, '
                  f'inizio {r["c"][0]}, fine {r["fine"]}, {"OK" if buono(r) else "DA GUARDARE"}')
            for d in r['dubbi'][:10]:
                print('   capoverso lontano dalle ancore', d)
    elif cmd == 'incorpora':
        html = open(INDEX, encoding='utf8').read()
        a, b = html.find(INIZIO_BL), html.find(FINE_BL)
        if a < 0 or b < a:
            sys.exit('audiolibro: marcatori AUDIOLIBRO non trovati in index.html')
        bl, quanti = blocco()
        nuovo = html[:a] + bl + html[b:]
        if '--controlla' in resto:
            if nuovo != html:
                sys.exit('audiolibro: il blocco AUDIOLIBRO in index.html non e\' aggiornato')
            print(f'audiolibro: blocco aggiornato ({quanti} capitoli)')
        else:
            open(INDEX, 'w', encoding='utf8').write(nuovo)
            print(f'audiolibro: {quanti} capitoli scritti in index.html')
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
