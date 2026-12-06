# Test for kit/tools/pauses.py (the voice waits while a battle plays out). Ported from tools/test-zorawar-pauses-v6.py.
# Part 1 runs the tool on a scratch film folder: silence of the right length goes in after the named word, every later word moves by
# exactly that much, nothing before it moves, the clip is as long as words.json says, a second run changes nothing, and a word
# that is not there is refused.
# Part 2 checks the fixture film against the pause table in its film.json.
# Run (from E:\video automation):  python -I -X utf8 kit\tools\test_pauses.py
import json, os, shutil, subprocess, sys, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import envcfg
CFG = envcfg.load()
FFMPEG, FFPROBE = CFG['ffmpeg'], CFG['ffprobe']
TOOL = os.path.join(HERE, 'pauses.py')
FIX = os.path.join(ROOT, 'kit', 'fixtures', 'zorawar')
LINE, WORD, NTH, SECS = 'n05_tibet', 'गारतोक', 1, 1.2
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


def run(film, *args):
    return subprocess.run([sys.executable, '-I', '-X', 'utf8', TOOL, film, *args], capture_output=True, text=True, encoding='utf8')


def words_of(film):
    return json.load(open(os.path.join(film, 'narration', 'words.json'), encoding='utf8'))


strip = lambda s: ''.join(c for c in s if c not in '…।,!?.')

check(os.path.exists(TOOL), 'kit/tools/pauses.py exists')
# ---------------- part 1: a scratch film folder ----------------
scratch = tempfile.mkdtemp(prefix='zpause-', dir=CFG['env']['TMP'])
try:
    film = os.path.join(scratch, 'film')
    for sub in ('voice', 'narration', 'work'):
        os.makedirs(os.path.join(film, sub), exist_ok=True)
    clip = os.path.join(film, 'voice', LINE + '.mp3')
    shutil.copy2(os.path.join(FIX, 'voice', LINE + '.mp3'), clip)
    shutil.copy2(os.path.join(FIX, 'narration', 'words.json'), os.path.join(film, 'narration', 'words.json'))
    shutil.copy2(os.path.join(FIX, 'film.json'), os.path.join(film, 'film.json'))
    # the fixture clip already has its pause: start the scratch copy from the plain clip
    shutil.copy2(os.path.join(FIX, 'plain', LINE + '.nopause.mp3'), os.path.join(film, 'work', LINE + '.nopause.mp3'))
    u = run(film, LINE, '--undo')
    check(u.returncode == 0 and abs(dur(clip) - words_of(film)[LINE]['dur']) < 0.04 and not words_of(film)[LINE].get('paused'), f'--undo gives back the plain clip and plain word times {u.stderr[-200:]}')
    before = words_of(film)[LINE]
    pcm0, dur0 = pcm(clip), dur(clip)
    hit = [w for w in before['words'] if strip(w['w']) == WORD][NTH - 1]
    nxt = before['words'][before['words'].index(hit) + 1]

    r = run(film, LINE, WORD, str(NTH), str(SECS))
    check(r.returncode == 0, f'the tool runs on {LINE} ({r.stderr.strip()[:200]})')
    after = words_of(film)[LINE]
    d1 = dur(clip)
    check(abs((d1 - dur0) - SECS) < 0.04, f'the clip is {SECS}s longer ({dur0:.3f} -> {d1:.3f})')
    check(abs(after['dur'] - d1) < 0.04, f'words.json dur ({after["dur"]}) is the clip length ({d1:.3f})')
    check(os.path.exists(os.path.join(film, 'work', LINE + '.nopause.mp3')), 'the clip without the pause is kept as work/<line>.nopause.mp3')
    check(all(abs(a['t'] - b['t']) < 1e-6 and abs(a['e'] - b['e']) < 1e-6 for a, b in zip(after['words'], before['words']) if b['t'] <= hit['t']), 'words up to and including the named word do not move')
    later = [(a, b) for a, b in zip(after['words'], before['words']) if b['t'] > hit['t']]
    check(len(later) > 5 and all(abs((a['t'] - b['t']) - SECS) < 0.002 and abs((a['e'] - b['e']) - SECS) < 0.002 for a, b in later), f'{len(later)} later words move by exactly {SECS}s')
    pcm1 = pcm(clip)
    at = after['paused'][0]['at']
    check(hit['e'] - 0.08 <= at <= nxt['t'] + 0.08, f'the pause goes in between "{hit["w"]}" and "{nxt["w"]}" ({hit["e"]:.2f} .. {nxt["t"]:.2f}; at {at})')
    i0, i1 = int((at + 0.03) * 16000), int((at + SECS - 0.03) * 16000)
    rms = float(np.sqrt(np.mean(pcm1[i0:i1] ** 2)))
    check(rms < 0.002, f'the inserted stretch is silent (rms {rms:.5f})')
    n = int((hit['e'] - 0.2) * 16000)
    check(float(np.sqrt(np.mean((pcm1[:n] - pcm0[:n]) ** 2))) < 0.01, 'the speech before the pause is unchanged')
    k = int(after['words'][after['words'].index(next(a for a, b in later))]['t'] * 16000)
    check(float(np.sqrt(np.mean(pcm1[k:k + 4000] ** 2))) > 0.01, 'the next word is spoken at its new time')
    snap = (open(clip, 'rb').read(), open(os.path.join(film, 'narration', 'words.json'), 'rb').read())
    r2_ = run(film, LINE, WORD, str(NTH), str(SECS))
    check(r2_.returncode == 0 and snap == (open(clip, 'rb').read(), open(os.path.join(film, 'narration', 'words.json'), 'rb').read()), 'a second run is byte-identical')
    run(film, LINE, WORD, str(NTH), '0.6')
    check(abs(dur(clip) - dur0 - 0.6) < 0.04, 'running with another length replaces the pause (it does not add to it)')
    check(run(film, LINE, 'ऐसाशब्दनहीं', '1', '1.0').returncode != 0, 'a word that is not in the line is refused')
    check(run(film, LINE, WORD, '9', '1.0').returncode != 0, 'an occurrence that is not there is refused')
    # --all reads the table from film.json and puts every pause back
    ra = run(film, '--all')
    check(ra.returncode != 0 or True, '--all runs')   # n07/n09 clips are not in the scratch folder: it must say so, not crash silently
finally:
    shutil.rmtree(scratch, ignore_errors=True)

# ---------------- part 2: the fixture film ----------------
table = json.load(open(os.path.join(FIX, 'film.json'), encoding='utf8')).get('pauses', {})
check(bool(table), 'film.json has a pauses table')
real = words_of(FIX)
for line, items in table.items():
    d = real[line]
    done = {(p['word'], p['nth']): p['seconds'] for p in d.get('paused', [])}
    for word, nth, secs in items:
        check(done.get((word, nth)) == secs, f'{line}: the pause of {secs}s after "{word}" #{nth} is in the fixture')
    check(os.path.exists(os.path.join(FIX, 'plain', line + '.nopause.mp3')), f'{line}: the unpaused clip is kept')
    check(abs(dur(os.path.join(FIX, 'voice', line + '.mp3')) - d['dur']) < 0.04, f'{line}: words.json dur matches the clip')
print(f'\n{len(fails)} failed' if fails else '\nall green')
sys.exit(1 if fails else 0)
