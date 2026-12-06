# Tests for kit/tools/splice_fateh.py (every "फ़तह" is Razz's "फ़तेह"). Ported from tools/test-zorawar-splice-v6.py.
# Usage (from E:\video automation):  python -I -X utf8 kit\tools\test_splice_fateh.py
#   part 1 runs the tool on a scratch film folder and checks what it does (cut, level, words.json, original kept, safe to run twice)
#   part 2 checks the fixture film itself: all three clips are spliced
import json, os, shutil, subprocess, sys, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import envcfg
CFG = envcfg.load()
FFMPEG, FFPROBE = CFG['ffmpeg'], CFG['ffprobe']
FIX = os.path.join(ROOT, 'kit', 'fixtures', 'zorawar')
TOOL = os.path.join(HERE, 'splice_fateh.py')
LINES = json.load(open(os.path.join(FIX, 'film.json'), encoding='utf8'))['fatehLines']
fails = []


def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok:
        fails.append(msg)


def pcm(path):
    b = subprocess.run([FFMPEG, '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768.0


def dur(path):
    return float(subprocess.run([FFPROBE, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True, check=True).stdout)


def rms_db(x):
    x = x[np.abs(x) > 0.01] if np.any(np.abs(x) > 0.01) else x
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def run_tool(film, line, *extra):
    return subprocess.run([sys.executable, '-I', '-X', 'utf8', TOOL, film, line, *extra], capture_output=True, text=True, encoding='utf8')


# ---------------- part 1: the tool on a scratch film folder ----------------
check(os.path.exists(TOOL), 'kit/tools/splice_fateh.py exists')
if os.path.exists(TOOL):
    tmp = tempfile.mkdtemp(prefix='splice-test-', dir=CFG['env']['TMP'])
    try:
        for sub in ('voice', 'narration', 'takes'):
            os.makedirs(os.path.join(tmp, sub), exist_ok=True)
        shutil.copy2(os.path.join(FIX, 'takes', 'fateh.mp3'), os.path.join(tmp, 'takes', 'fateh.mp3'))
        real_words = json.load(open(os.path.join(FIX, 'narration', 'words.json'), encoding='utf8'))
        # the scratch film starts from the UNSPLICED clips (the plain cuts from the take)
        for line in ('n04_baltistan', 'n05_tibet'):
            src = os.path.join(FIX, 'plain', line + '.cut.mp3')
            shutil.copy2(src, os.path.join(tmp, 'voice', line + '.mp3'))
            d = real_words[line]
            last = d['words'][-1]
            if last.get('spliced'):
                last['t'], last['e'] = last['t_orig'], last['e_orig']
                for k in ('t_orig', 'e_orig', 'spliced'):
                    last.pop(k, None)
                d['dur'] = round(dur(src), 3)
        json.dump(real_words, open(os.path.join(tmp, 'narration', 'words.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        before = json.load(open(os.path.join(tmp, 'narration', 'words.json'), encoding='utf8'))

        line = 'n04_baltistan'
        clip = os.path.join(tmp, 'voice', line + '.mp3')
        keep = os.path.join(tmp, 'work', line + '.cut.mp3')
        orig_bytes = open(clip, 'rb').read()
        r = run_tool(tmp, line)
        check(r.returncode == 0, f'tool runs on {line} (exit {r.returncode}) {r.stderr[-300:]}')
        if r.returncode == 0:
            after = json.load(open(os.path.join(tmp, 'narration', 'words.json'), encoding='utf8'))
            last0, last1 = before[line]['words'][-1], after[line]['words'][-1]
            check(os.path.exists(keep) and open(keep, 'rb').read() == orig_bytes, 'the original clip is kept as work/<line>.cut.mp3')
            check(last1.get('spliced') is True and last1['t_orig'] == last0['t'] and last1['e_orig'] == last0['e'], 'last word flagged spliced, original times kept')
            check(abs(last1['t'] - (last0['t'] - 0.02)) < 0.002, f'the cut sits 20 ms before the word ({last1["t"]} vs {last0["t"]})')
            check(abs(dur(clip) - after[line]['dur']) < 0.01, f'words.json dur {after[line]["dur"]} matches the clip {dur(clip):.3f}')
            check(abs(dur(clip) - (last1['e'])) < 0.05, f'the clip ends where the new word ends ({dur(clip):.3f} vs {last1["e"]})')
            check(all(a == b for a, b in zip(before[line]['words'][:-1], after[line]['words'][:-1])), 'every earlier word keeps its time')
            check(all(before[k] == after[k] for k in before if k != line), 'other lines are untouched')
            o, n = pcm(keep), pcm(clip)
            cut = int((last1['t'] - 0.1) * 16000)
            check(float(np.max(np.abs(o[:cut] - n[:cut]))) < 0.05, 'the audio before the cut is the original take')
            c = int(last1['t'] * 16000)
            ref, new = n[max(0, c - 24000):c], n[c:int(last1['e'] * 16000)]
            check(abs(rms_db(ref) - rms_db(new)) <= 4.0, f'new word level {rms_db(new):.1f} dB vs speech before {rms_db(ref):.1f} dB (within 4 dB)')
            first_clip, first_words = open(clip, 'rb').read(), open(os.path.join(tmp, 'narration', 'words.json'), 'rb').read()
            r2 = run_tool(tmp, line)
            check(r2.returncode == 0, 'second run exits 0')
            check(open(clip, 'rb').read() == first_clip, 'second run leaves the clip byte-identical')
            check(open(os.path.join(tmp, 'narration', 'words.json'), 'rb').read() == first_words, 'second run leaves words.json byte-identical')
            check(open(keep, 'rb').read() == orig_bytes, 'second run keeps the same original')
        r3 = run_tool(tmp, 'n99_nothing')
        check(r3.returncode != 0, 'an unknown line is refused')
        r4 = run_tool(tmp, 'n04_baltistan', '--take', os.path.join(tmp, 'takes', 'nope.mp3'))
        check(r4.returncode != 0, 'a missing take is refused')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

# ---------------- part 2: the fixture film ----------------
words = json.load(open(os.path.join(FIX, 'narration', 'words.json'), encoding='utf8'))
for line in LINES:
    last = words[line]['words'][-1]
    check(last.get('spliced') is True, f'fixture {line}: last word "{last["w"]}" is Razz\'s फ़तेह take (spliced)')
    check(os.path.exists(os.path.join(FIX, 'plain', line + '.cut.mp3')), f'fixture {line}: the plain cut is kept in plain/')

print('\n%d failed' % len(fails) if fails else '\nall green')
sys.exit(1 if fails else 0)
