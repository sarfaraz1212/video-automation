# Word timings for a film's voice clips (faster-whisper large-v3, HF_HOME from env.json). Generalised from tools/film-words.py.
# For each line in <film dir>/narration/lines.json: transcribe voice/<id>.mp3 (padded, so Whisper keeps the last
# word). Digits Whisper writes ("1834", "15") are spelled out as the script says them. When a script word is still
# unmatched, the clip is transcribed again in chunks cut at its pauses (a long pass can drop the tail), and each word
# takes whichever pass heard it better. Then every pause in the audio is matched to a punctuation mark of the script;
# Whisper's times are kept only inside their own phrase, the rest (and spoken numbers) are spread by letter count.
# Uses the GPU when the CUDA libraries already in site-packages work, else the CPU.
# Writes narration/words.json and narration/words-report.txt.
# Usage: python -I -X utf8 kit\tools\film_words.py <film dir> [lineId ...]
import json, os, re, site, subprocess, sys, tempfile, unicodedata
from pathlib import Path

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'scripts'))
import envcfg
CFG = envcfg.load()
os.environ.setdefault('HF_HOME', CFG['env']['HF_HOME'])
os.environ.setdefault('HF_HUB_OFFLINE', '1')
for sp in site.getsitepackages():
    for d in Path(sp, 'nvidia').glob('*/bin'):
        os.environ['PATH'] = str(d) + os.pathsep + os.environ['PATH']
        os.add_dll_directory(str(d))
import numpy as np

FFMPEG = CFG['ffmpeg']
ONES = ('शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस '
        'पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस '
        'बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास').split()


def spell(n):
    if n < len(ONES):
        return [ONES[n]]
    if 1100 <= n <= 1999 and n % 100 < len(ONES):
        return [ONES[n // 100], 'सौ'] + ([ONES[n % 100]] if n % 100 else [])
    if n >= 1000 and n % 1000 == 0 and n // 1000 < len(ONES):
        return [ONES[n // 1000], 'हज़ार']
    return None


def expand(heard):
    out = []
    for w, t, e in heard:
        if norm(w) in (norm('गुरुजी'), norm('गुरूजी')):   # Whisper joins "गुरु जी": the greeting "वाहेगुरु जी" then went unmatched and the take could not be cut
            mid = round(t + (e - t) * 2 / 3, 3)
            out += [('गुरु', t, mid), ('जी', mid, e)]
            continue
        digits = re.sub(r'[,\u2026।!?.]', '', w)
        parts = spell(int(digits)) if digits.isdigit() else None
        if not parts:
            out.append((w, t, e))
            continue
        total = sum(len(p) for p in parts)
        at = t
        for p in parts:
            d = (e - t) * len(p) / total
            out.append((p, round(at, 3), round(at + d, 3), 'digits'))
            at += d
    return out


def norm(s):
    s = unicodedata.normalize('NFD', s)
    s = s.replace('\u093c', '').replace('\u0901', '\u0902')
    s = re.sub(r'[\u2026।,!?.\-"\'“”‘’:;]', '', s)
    return unicodedata.normalize('NFC', s)


def sim(a, b):
    a, b = norm(a), norm(b)
    if not a or not b:
        return 0.0
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        prev, d[0] = d[0], i
        for j in range(1, len(b) + 1):
            cur = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] != b[j - 1]))
            prev = cur
    return 1 - d[len(b)] / max(len(a), len(b))


def align(script, heard):
    S, H = len(script), len(heard)
    C = [[1e9] * (H + 1) for _ in range(S + 1)]
    B = [[None] * (H + 1) for _ in range(S + 1)]
    C[0][0] = 0
    for i in range(S + 1):
        for j in range(H + 1):
            c = C[i][j]
            if c >= 1e9:
                continue
            if i < S and j < H:
                v = c + (1 - sim(script[i], heard[j][0]))
                if v < C[i + 1][j + 1]:
                    C[i + 1][j + 1], B[i + 1][j + 1] = v, (i, j, 'm')
            if i < S and c + 0.6 < C[i + 1][j]:
                C[i + 1][j], B[i + 1][j] = c + 0.6, (i, j, 's')
            if j < H and c + 0.6 < C[i][j + 1]:
                C[i][j + 1], B[i][j + 1] = c + 0.6, (i, j, 'h')
    i, j, match = S, H, {}
    while (i, j) != (0, 0):
        pi, pj, kind = B[i][j]
        if kind == 'm':
            match[pi] = pj
        i, j = pi, pj
    return [(heard[match[i]], sim(script[i], heard[match[i]][0])) if i in match and sim(script[i], heard[match[i]][0]) >= 0.2 else None for i in range(S)]


def script_words(text):
    return [w for w in re.split(r'\s+', text.replace('…', '… ').strip()) if norm(w)]


def envelope(path):
    pcm = subprocess.run([FFMPEG, '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
    n = len(x) // 160
    return 20 * np.log10(np.sqrt(np.mean(x[: n * 160].reshape(n, 160) ** 2, axis=1) + 1e-12)), len(x) / 16000


def pauses(db, floor=-45, least=20):
    out, k = [], 0
    while k < len(db):
        if db[k] < floor:
            e = k
            while e < len(db) and db[e] < floor:
                e += 1
            if e - k >= least:
                out.append((k / 100, e / 100))
            k = e
        else:
            k += 1
    return out


def chunks(db, dur, want=6.0, least=2.2):
    cuts = [0.0]
    for a, b in pauses(db):
        mid = (a + b) / 2
        if mid - cuts[-1] >= want and dur - mid >= least:
            cuts.append(mid)
    return list(zip(cuts, cuts[1:] + [dur]))


def anchor(sw, ws, db, dur):
    # Whisper drifts around pauses and spoken numbers, the audio does not: match each pause in the clip to one punctuation
    # mark of the script, then keep Whisper's times only inside their own phrase and spread the rest by letter count.
    loudest = [k for k in range(len(db)) if db[k] >= -45]
    onset, end = loudest[0] / 100, (loudest[-1] + 1) / 100
    ps = [(a, b) for a, b in pauses(db, -45, 18) if a > onset and b < end]
    size = [len(norm(w)) for w in sw]
    marks = [i for i, w in enumerate(sw[:-1]) if w[-1] in ',।?!…']
    speech = (end - onset) - sum(b - a for a, b in ps)

    def clock(fraction):
        left, t = fraction * speech, onset
        for a, b in ps:
            if left <= a - t:
                break
            left, t = left - (a - t), b
        return t + left

    even = [clock(sum(size[: i + 1]) / sum(size)) for i in marks]
    heard = [ws[i + 1]['t'] if ws[i + 1]['t'] is not None and not ws[i + 1].get('rough') else even[j] for j, i in enumerate(marks)]

    def apart(j, pause):
        a, b = pause
        return max(0.0, a - heard[j], heard[j] - b - 0.3) + 0.15 * abs(even[j] - a)

    n, m = len(ps), len(marks)
    C = [[1e9] * (m + 1) for _ in range(n + 1)]
    B = [[None] * (m + 1) for _ in range(n + 1)]
    C[0][0] = 0
    for i in range(n + 1):
        for j in range(m + 1):
            steps = []
            if i < n and j < m:
                steps.append((i + 1, j + 1, apart(j, ps[i]), True))
            if j < m:
                steps.append((i, j + 1, 0.05, False))
            if i < n:
                steps.append((i + 1, j, 8.0, False))
            for a, b, cost, hit in steps:
                if C[i][j] + cost < C[a][b]:
                    C[a][b], B[a][b] = C[i][j] + cost, (i, j, hit)
    i, j, pairs = n, m, []
    while (i, j) != (0, 0):
        pi, pj, hit = B[i][j]
        if hit:
            pairs.append((marks[pj], ps[pi]))
        i, j = pi, pj
    pairs.reverse()
    starts = [(0, onset)] + [(w + 1, b) for w, (a, b) in pairs]
    ends = [a for _, (a, b) in pairs] + [end]
    stops = [w for w, _ in starts[1:]] + [len(ws)]
    for (first, t0), t1, stop in zip(starts, ends, stops):
        keep, last = {first: t0}, t0
        for k in range(first + 1, stop):
            t = ws[k]['t']
            if t is not None and not ws[k].get('rough') and last + 0.08 <= t <= t1 - 0.05 * (stop - k):
                keep[k], last = t, t
        known = sorted(keep) + [stop]
        for a, b in zip(known, known[1:]):
            ta, tb = keep[a], keep[b] if b < stop else t1
            total, at = sum(size[a:b]), 0
            for k in range(a, b):
                ws[k]['t'] = round(ta + (tb - ta) * at / total, 3)
                at += size[k]
        for k in range(first, stop):
            ws[k]['e'] = round(ws[k + 1]['t'] if k + 1 < stop else t1, 3)
            ws[k].pop('rough', None)
    return len(pairs), n


def load():
    from faster_whisper import WhisperModel
    try:
        m = WhisperModel('large-v3', device='cuda', compute_type='int8_float16')
        list(m.transcribe(np.zeros(16000, dtype=np.float32), language='hi')[0])
        return m, 'GPU'
    except Exception as ex:
        print('GPU not usable:', str(ex).splitlines()[0][:160], flush=True)
        return WhisperModel('large-v3', device='cpu', compute_type='int8', cpu_threads=8), 'CPU'


def main():
    proj = os.path.abspath(sys.argv[1])
    only = set(sys.argv[2:])
    lines = json.load(open(os.path.join(proj, 'narration', 'lines.json'), encoding='utf8'))['lines']
    wp = os.path.join(proj, 'narration', 'words.json')
    out = json.load(open(wp, encoding='utf8')) if only and os.path.exists(wp) else {}
    model, device = load()
    print('whisper large-v3 on', device, flush=True)

    def transcribe(path, start=0.0, length=None):
        tmp = os.path.join(tempfile.gettempdir(), 'fw-' + os.path.basename(proj) + '-' + os.path.basename(path) + '.wav')
        cut = ['-ss', f'{start:.3f}'] + (['-t', f'{length:.3f}'] if length else [])
        subprocess.run([FFMPEG, '-v', 'error', '-y', *cut, '-i', path, '-af', 'adelay=200,apad=pad_dur=1.5', '-ar', '16000', '-ac', '1', tmp], check=True)
        segs, _ = model.transcribe(tmp, language='hi', beam_size=5, word_timestamps=True, condition_on_previous_text=False)
        top = start + (length or 1e6)
        return [(w.word.strip(), round(min(top, start + max(0.0, w.start - 0.2)), 3), round(min(top, start + max(0.0, w.end - 0.2)), 3)) for s in segs for w in s.words]

    report = []
    for l in lines:
        if only and l['id'] not in only:
            continue
        clip = os.path.join(proj, 'voice', l['id'] + '.mp3')
        db, dur = envelope(clip)
        sw = script_words(l['text'])
        whole = transcribe(clip)
        passes = [align(sw, expand(whole))]
        texts = ['whole : ' + ' '.join(h[0] for h in whole)]
        if any(m is None or m[1] < 0.6 for m in passes[0]):
            parts = [h for a, b in chunks(db, dur) for h in transcribe(clip, a, b - a)]
            passes.insert(0, align(sw, expand(parts)))
            texts.append('chunks: ' + ' '.join(h[0] for h in parts))
        ws, last = [], 0.0
        for i, w in enumerate(sw):
            cands = [p[i] for p in passes if p[i] is not None and p[i][0][1] >= last - 0.05]
            if cands:
                h, s = max(cands, key=lambda c: c[1])
                ws.append({'w': w, 't': h[1], 'e': max(h[2], h[1] + 0.05), 'heard': h[0], 'sim': round(s, 2), **({'rough': True} if len(h) > 3 else {})})
                last = h[1]
            else:
                ws.append({'w': w, 't': None, 'e': None, 'heard': None, 'sim': 0})
        for w in ws:
            if w['t'] is None:
                w['interp'] = True
        anchored, found = anchor(sw, ws, db, dur)
        onset = ws[0]['t']
        out[l['id']] = {'dur': round(dur, 3), 'onset': round(onset, 3), 'words': ws}
        tail = transcribe(clip, max(0.0, dur - 7), min(7.0, dur))
        low = [f"{w['w']}~{w['heard']}" for w in ws if w['sim'] < 0.6]
        block = (f"{l['id']}  dur {dur:.2f}s  words {sum(1 for w in ws if not w.get('interp'))}/{len(sw)}  pauses anchored {anchored}/{found}\n"
                 f"  script: {l['text']}\n  " + '\n  '.join(texts) + f"\n  tail  : {' '.join(h[0] for h in tail)}\n  low-sim: {low}\n")
        report.append(block)
        print(block, flush=True)
        json.dump(out, open(wp, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    with open(os.path.join(proj, 'narration', 'words-report.txt'), 'a' if only else 'w', encoding='utf8') as f:
        f.write('\n'.join(report))
    print('wrote', wp)


if __name__ == '__main__':
    main()
