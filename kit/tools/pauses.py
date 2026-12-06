# The voice waits while a battle plays out. Puts a stretch of silence into a voice clip right after a named word and moves every later
# word in words.json by exactly that much (nothing is time-stretched). Generalised from Zorawar v6's zorawar-pauses-v6.py.
#   one pause :  python -I -X utf8 kit\tools\pauses.py <film dir> n05_tibet गारतोक 1 1.2        (line, word, which occurrence, seconds)
#   the table :  python -I -X utf8 kit\tools\pauses.py <film dir> --all                          (film.json "pauses": line -> [[word, nth, seconds]])
#   undo      :  python -I -X utf8 kit\tools\pauses.py <film dir> n05_tibet --undo
# The clip as it was before any pause is kept as <film dir>\work\<line>.nopause.mp3 and the plain word times stay in words.json (t_np, e_np),
# so running it again starts from the plain clip: the new pause replaces the old one, it never adds to it. Run it AFTER splice_fateh.py
# (the splice refuses a line that is paused).
import json, os, shutil, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(HERE)), 'scripts'))
import envcfg

CFG = envcfg.load()
FFMPEG, FFPROBE = CFG['ffmpeg'], CFG['ffprobe']
strip = lambda s: ''.join(c for c in s.replace('‌', '').replace('‍', '') if c not in '…।,!?.')


def quietest(path, lo, hi):
    # the lowest-energy moment (middle of the longest run of near-minimum 10 ms windows) between lo and hi seconds: where the silence goes in
    b = subprocess.run([FFMPEG, '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768.0
    a, z = max(0, int(lo * 16000)), min(len(x) - 160, int(hi * 16000))
    hops = list(range(a, max(a + 1, z), 80))
    r = np.array([float(np.sqrt(np.mean(x[h:h + 160] ** 2))) for h in hops])
    ok = r <= r.min() * 1.5 + 1e-4
    best, run = (0, 0), None
    for i, f in enumerate(ok):
        if f:
            run = (run[0], i) if run else (i, i)
            if run[1] - run[0] >= best[1] - best[0]:
                best = run
        else:
            run = None
    return round((hops[(best[0] + best[1]) // 2] + 80) / 16000, 3)


def apply(film, line, items, undo=False):
    film = os.path.abspath(film)
    clip = os.path.join(film, 'voice', line + '.mp3')
    plain = os.path.join(film, 'work', line + '.nopause.mp3')
    wp = os.path.join(film, 'narration', 'words.json')
    words = json.load(open(wp, encoding='utf8'))
    if line not in words:
        sys.exit(f'{line} is not in {wp}')
    d = words[line]
    if not os.path.exists(clip) and not os.path.exists(plain):
        sys.exit(f'missing voice clip {clip}')
    if not d.get('paused') and not os.path.exists(plain):
        os.makedirs(os.path.dirname(plain), exist_ok=True)
        shutil.copy2(clip, plain)                 # first run: the clip as it is now is the plain one
    elif not os.path.exists(plain):
        sys.exit(f'{line} is paused but {plain} is missing')
    for w in d['words']:                          # back to the plain times
        w.setdefault('t_np', w['t']); w.setdefault('e_np', w['e'])
        w['t'], w['e'] = w['t_np'], w['e_np']
    plain_dur = d.setdefault('dur_np', d['dur'])
    d['dur'] = plain_dur
    d.pop('paused', None)
    if undo or not items:
        shutil.copy2(plain, clip)
        d['source'] = d.get('source', '').replace(' + a pause', '')
        json.dump(words, open(wp, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        print(f'{line}: pauses removed ({plain_dur:.3f} s)')
        return
    cuts = []                                      # (insert point in plain time, seconds, entry)
    for word, nth, secs in items:
        hits = [i for i, w in enumerate(d['words']) if strip(w['w']) == strip(word)]
        if len(hits) < nth:
            sys.exit(f'{line}: "{word}" #{nth} is not in the line ({len(hits)} found)')
        i = hits[nth - 1]
        w, nx = d['words'][i], d['words'][i + 1] if i + 1 < len(d['words']) else None
        at = quietest(plain, w['e_np'] - 0.05, (nx['t_np'] if nx else w['e_np'] + 0.3) + 0.05)     # the quietest moment between this word and the next
        cuts.append((at, float(secs), {'word': word, 'nth': nth, 'seconds': float(secs), 'at': at}))
    cuts.sort()
    # one ffmpeg graph: speech | silence | speech | silence | speech ...
    parts, labels, prev = [], [], 0.0
    for k, (at, secs, _) in enumerate(cuts):
        parts.append(f'[0:a]atrim={prev}:{at},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, at - prev - 0.005):.3f}:d=0.005[s{k}]')
        parts.append(f'anullsrc=r=44100:cl=mono,atrim=0:{secs},asetpts=PTS-STARTPTS[q{k}]')
        labels += [f'[s{k}]', f'[q{k}]']
        prev = at
    parts.append(f'[0:a]atrim={prev},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.005[s{len(cuts)}]')
    labels.append(f'[s{len(cuts)}]')
    parts.append(f'{"".join(labels)}concat=n={len(labels)}:v=0:a=1[o]')
    tmp = os.path.join(film, 'work', line + '.pause.tmp.mp3')
    subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', plain, '-filter_complex', ';'.join(parts), '-map', '[o]', '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '192k',
                    '-fflags', '+bitexact', '-flags:a', '+bitexact', tmp], check=True)
    new_dur = float(subprocess.run([FFPROBE, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tmp], capture_output=True, text=True, check=True).stdout)
    shutil.move(tmp, clip)
    for w in d['words']:                           # every word after an insert point moves by the silence put in before it
        add = sum(secs for at, secs, _ in cuts if (w['t_np'] + w['e_np']) / 2 >= at)      # a word counts as after the cut when its middle is
        w['t'], w['e'] = round(w['t_np'] + add, 3), round(w['e_np'] + add, 3)
    d['dur'] = round(new_dur, 3)
    d['paused'] = [e for _, _, e in cuts]
    if ' + a pause' not in d.get('source', ''):
        d['source'] = d.get('source', '') + ' + a pause'
    json.dump(words, open(wp, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(f'{line}: {len(cuts)} pause(s) ({", ".join(str(c[1]) + " s after " + c[2]["word"] for c in cuts)}); {plain_dur:.3f} s -> {d["dur"]:.3f} s')


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) == 2 and a[1] == '--all':
        table = json.load(open(os.path.join(os.path.abspath(a[0]), 'film.json'), encoding='utf8')).get('pauses', {})
        if not table:
            sys.exit('film.json has no "pauses" table')
        for line, items in table.items():
            apply(a[0], line, [tuple(i) for i in items])
    elif len(a) == 3 and a[2] == '--undo':
        apply(a[0], a[1], [], undo=True)
    elif len(a) == 5:
        apply(a[0], a[1], [(a[2], int(a[3]), float(a[4]))])
    else:
        sys.exit(__doc__)
