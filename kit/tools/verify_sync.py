# Verify the voice of a rendered film against its build (generalised from tools/zorawar-verify-v6.py): transcribe the whole render
# (faster-whisper large-v3, word timestamps), align the script lines to what is heard, and compare every matched word's start with
# where the build placed it (the voice <audio> data-start in <project>/index.html + the clip-relative word time in narration/words.json).
#
#   python -I -X utf8 kit\tools\verify_sync.py <film dir> <render.mp4> <out.json>
#
# The numbers to expect (Zorawar v6): 362/383 words matched, median |delta| 0.027 s, p95 0.557 s. Numerals and short ending lines often go
# unmatched; that is normal. A line whose whole-film match is below MATCH_FLOOR (0.9) is transcribed again from its own cut of the render.
import json, os, re, statistics, sys, unicodedata

MATCH_FLOOR = 0.9
SIM_OK = 0.5


# ---------- matching (Devanagari-aware) ----------
def norm(s):
    s = unicodedata.normalize('NFD', s)
    s = s.replace('़', '')                 # nukta
    s = s.replace('ँ', 'ं')           # chandrabindu -> anusvara
    s = re.sub(r'[…।,!?.\-"\'“”‘’]', '', s)
    return unicodedata.normalize('NFC', s)


def sim(a, b):
    a, b = norm(a), norm(b)
    if not a or not b:
        return 0.0
    m, n2 = len(a), len(b)
    d = list(range(n2 + 1))
    for i2 in range(1, m + 1):
        prev, d[0] = d[0], i2
        for j2 in range(1, n2 + 1):
            cur = d[j2]
            d[j2] = min(d[j2] + 1, d[j2 - 1] + 1, prev + (a[i2 - 1] != b[j2 - 1]))
            prev = cur
    return 1 - d[n2] / max(m, n2)


def align(script_words, heard):
    # DP: match (cost 1 - sim), skip a script word (0.6), skip a heard word (0.6). Returns {script index: heard index}.
    S, H = len(script_words), len(heard)
    INF = 1e9
    C = [[INF] * (H + 1) for _ in range(S + 1)]
    B = [[None] * (H + 1) for _ in range(S + 1)]
    C[0][0] = 0
    for i2 in range(S + 1):
        for j2 in range(H + 1):
            c = C[i2][j2]
            if c >= INF:
                continue
            if i2 < S and j2 < H:
                v = c + (1 - sim(script_words[i2], heard[j2][0]))
                if v < C[i2 + 1][j2 + 1]:
                    C[i2 + 1][j2 + 1], B[i2 + 1][j2 + 1] = v, (i2, j2, 'm')
            if i2 < S and c + 0.6 < C[i2 + 1][j2]:
                C[i2 + 1][j2], B[i2 + 1][j2] = c + 0.6, (i2, j2, 's')
            if j2 < H and c + 0.6 < C[i2][j2 + 1]:
                C[i2][j2 + 1], B[i2][j2 + 1] = c + 0.6, (i2, j2, 'h')
    i2, j2, match = S, H, {}
    while (i2, j2) != (0, 0):
        pi, pj, kind = B[i2][j2]
        if kind == 'm':
            match[pi] = pj
        i2, j2 = pi, pj
    return match


def script_words_of(text):
    return [w for w in re.split(r'\s+', text.replace('…', '… ').strip()) if norm(w)]


# ---------- the comparison (pure: tested with a stand-in transcriber) ----------
def analyze(lines, words, starts, durs, heard, recheck=None, render='', log=print):
    """lines: [{'id','text'}]; words: words.json; starts/durs: voice clip start and length in the film; heard: [(word, s, e)] of the whole render.
    recheck(lid, text) -> (heard_in_film_time, match) re-transcribes one line's own cut. Returns the summary dict."""
    sw, owner = [], []
    for li, ln in enumerate(lines):
        for k, w in enumerate(script_words_of(ln['text'])):
            sw.append(w)
            owner.append((li, k))
    match = align(sw, heard)
    rows, allabs, misses = [], [], []
    for li, ln in enumerate(lines):
        lid = ln['id']
        wd = words[lid]['words']
        idx = [i for i, (l2, _) in enumerate(owner) if l2 == li]
        pairs = {i: (heard[match[i]] if i in match else None) for i in idx}
        good = sum(1 for i in idx if pairs[i] and sim(sw[i], pairs[i][0]) >= SIM_OK)
        method = 'whole film'
        if good < MATCH_FLOOR * len(idx) and recheck:
            h2, m2 = recheck(lid, ln['text'])
            alt = {i: (h2[m2[k]] if k in m2 else None) for k, i in enumerate(idx)}
            good2 = sum(1 for i in idx if alt[i] and sim(sw[i], alt[i][0]) >= SIM_OK)
            if good2 > good:
                pairs, method = alt, f'own cut of the render (whole-film pass matched {good}/{len(idx)})'
        deltas, matched = [], 0
        for i in idx:
            hw = pairs[i]
            if hw is None or sim(sw[i], hw[0]) < SIM_OK:
                misses.append({'line': lid, 'script': sw[i], 'heard': hw[0] if hw else None})
                continue
            matched += 1
            k = owner[i][1]
            if k < len(wd) and wd[k]['w'] == sw[i]:
                deltas.append(round(hw[1] - (starts[lid] + wd[k]['t']), 3))
        first = next((pairs[i] for i in idx if pairs[i]), None)
        row = {
            'id': lid, 'voice_start': starts[lid], 'planned_first_word': round(starts[lid] + wd[0]['t'], 3),
            'heard_first_word': first[1] if first else None, 'matched': f'{matched}/{len(idx)}', 'timed': len(deltas),
            'median_delta': round(statistics.median(deltas), 3) if deltas else None,
            'max_abs_delta': round(max(abs(d) for d in deltas), 3) if deltas else None,
            'method': method, 'heard_text': ' '.join(pairs[i][0] for i in idx if pairs[i]),
        }
        allabs += [abs(d) for d in deltas]
        rows.append(row)
        log(f"{lid:14s} voice@{row['voice_start']:7.2f}  first word planned {row['planned_first_word']:7.2f} heard {row['heard_first_word']}  "
            f"matched {row['matched']:7s} timed {row['timed']:3d} median d {row['median_delta']}  max |d| {row['max_abs_delta']}  [{method}]")
    return {'render': render, 'heard_words': len(heard), 'script_words': len(sw), 'timed_words': len(allabs),
            'median_abs_delta': round(statistics.median(allabs), 3) if allabs else None,
            'p95_abs_delta': round(sorted(allabs)[int(0.95 * (len(allabs) - 1))], 3) if allabs else None, 'lines': rows, 'misses': misses}


def voice_starts(index_html):
    """{line id: (data-start, data-duration)} of the voice <audio> clips in a built index.html."""
    starts, durs = {}, {}
    for m in re.finditer(r'<audio[^>]*src="assets/voice/([A-Za-z0-9_]+)\.mp3"[^>]*data-start="([\d.]+)"[^>]*data-duration="([\d.]+)"', index_html):
        starts[m.group(1)], durs[m.group(1)] = float(m.group(2)), float(m.group(3))
    return starts, durs


# ---------- the real thing ----------
def main():
    import subprocess, tempfile, site
    from pathlib import Path
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'scripts'))
    import envcfg
    cfg = envcfg.load()
    os.environ.setdefault('HF_HOME', cfg['env']['HF_HOME'])
    os.environ.setdefault('HF_HUB_OFFLINE', '1')
    for sp in site.getsitepackages():
        for d in Path(sp, 'nvidia').glob('*/bin'):
            os.environ['PATH'] = str(d) + os.pathsep + os.environ['PATH']
            os.add_dll_directory(str(d))
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    film = os.path.abspath(sys.argv[1])
    render, outj = os.path.abspath(sys.argv[2]), os.path.abspath(sys.argv[3])
    ffmpeg = cfg['ffmpeg']
    work = os.path.join(film, 'work', 'verify')
    os.makedirs(work, exist_ok=True)
    tempfile.tempdir = work
    from faster_whisper import WhisperModel
    state = {}
    try:
        state['model'], state['dev'] = WhisperModel('large-v3', device='cuda', compute_type='float16'), 'cuda'
    except Exception as e:  # noqa: BLE001
        print('cuda failed, using cpu:', e)
        state['model'], state['dev'] = WhisperModel('large-v3', device='cpu', compute_type='int8'), 'cpu'

    def transcribe(path, pad=1.5):
        tmp = os.path.join(work, 'v-' + os.path.basename(path) + '.wav')
        subprocess.run([ffmpeg, '-v', 'error', '-y', '-i', path, '-af', f'apad=pad_dur={pad}', '-ar', '16000', '-ac', '1', tmp], check=True)
        try:
            segs, _ = state['model'].transcribe(tmp, language='hi', beam_size=5, word_timestamps=True)
            return [(w.word.strip(), round(w.start, 3), round(w.end, 3)) for s in segs for w in s.words]
        except RuntimeError as e:
            if state['dev'] != 'cuda':
                raise
            print('cuda transcription failed, switching to cpu:', e)
            state['model'], state['dev'] = WhisperModel('large-v3', device='cpu', compute_type='int8'), 'cpu'
            return transcribe(path, pad)

    lines = json.load(open(os.path.join(film, 'narration', 'lines.json'), encoding='utf8'))['lines']
    words = json.load(open(os.path.join(film, 'narration', 'words.json'), encoding='utf8'))
    starts, durs = voice_starts(open(os.path.join(film, 'project', 'index.html'), encoding='utf8').read())

    def recheck(lid, text):
        a = max(0.0, starts[lid] - 0.4)
        cut = os.path.join(work, f'verify-{lid}.wav')
        subprocess.run([ffmpeg, '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{durs[lid] + 1.0:.3f}', '-i', render, '-vn', '-ac', '1', '-ar', '16000', cut], check=True)
        h = [(w, round(s0 + a, 3), round(e0 + a, 3)) for w, s0, e0 in transcribe(cut, pad=1.0)]
        return h, align(script_words_of(text), h)

    heard = transcribe(render, pad=0.5)
    print('heard', len(heard), 'words in the render')
    summary = analyze(lines, words, starts, durs, heard, recheck, render)
    print('all timed words:', summary['timed_words'], 'of', summary['script_words'], ' median |d|', summary['median_abs_delta'], ' p95 |d|', summary['p95_abs_delta'])
    print('misses:', len(summary['misses']))
    json.dump(summary, open(outj, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('wrote', outj)


if __name__ == '__main__':
    main()
