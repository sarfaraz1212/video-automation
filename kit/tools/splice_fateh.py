# Replaces the last word of a voice clip ("फ़तह!" -> "फ़तेह!") with Razz's own one-word take, cut just before the word and joined with a
# 20 ms crossfade, level matched to the 1.5 s of speech before the word. The plain cut is kept as <film>/work/<line>.cut.mp3; running it
# again starts from that file, so it is safe. (Generalised from Zorawar v6's zorawar-splice-v6.py.)
#
#   python -I -X utf8 kit\tools\splice_fateh.py <film dir> <line id> [--take <take.mp3>]      (take default: <film dir>\takes\fateh.mp3)
#
# <film dir> holds voice\<line>.mp3 and narration\words.json (film.json "fatehLines" lists the lines that end in the word).
import json, os, shutil, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(HERE)), 'scripts'))
import envcfg

args = sys.argv[1:]
take_arg = None
if '--take' in args:
    i = args.index('--take')
    take_arg = args[i + 1] if i + 1 < len(args) else sys.exit('--take needs a file')
    del args[i:i + 2]
if len(args) != 2:
    sys.exit('usage: splice_fateh.py <film dir> <line id, e.g. n04_baltistan> [--take <take.mp3>]')
FILM = os.path.abspath(args[0])
LINE = args[1]
CFG = envcfg.load()
FFMPEG, FFPROBE = CFG['ffmpeg'], CFG['ffprobe']
CLIP = os.path.join(FILM, 'voice', LINE + '.mp3')
ORIG = os.path.join(FILM, 'work', LINE + '.cut.mp3')
NEW = os.path.abspath(take_arg) if take_arg else os.path.join(FILM, 'takes', 'fateh.mp3')
WP = os.path.join(FILM, 'narration', 'words.json')
PRE = 1.5          # seconds of speech before the word that the new word is level matched to

words = json.load(open(WP, encoding='utf8'))
if LINE not in words:
    sys.exit(f'{LINE} is not in {WP}')
for p in (NEW,) + ((CLIP,) if not os.path.exists(ORIG) else ()):
    if not os.path.exists(p):
        sys.exit('missing ' + p)
os.makedirs(os.path.dirname(ORIG), exist_ok=True)
if not os.path.exists(ORIG):
    shutil.copy2(CLIP, ORIG)          # the plain cut from the take, kept so this can run again


def pcm(path):
    b = subprocess.run([FFMPEG, '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768.0


def rms_db(x):
    x = x[np.abs(x) > 0.01] if np.any(np.abs(x) > 0.01) else x
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


d = words[LINE]
if d.get('paused'):
    sys.exit(f'{LINE} has a pause in it: run  pauses.py {FILM} {LINE} --undo  first, splice, then put the pause back')
last = d['words'][-1]
if last.get('spliced'):                    # start again from the plain cut's own times
    last['t'], last['e'] = last['t_orig'], last['e_orig']
cut_at = round(last['t'] - 0.02, 3)        # keep the take up to just before the word
orig, new = pcm(ORIG), pcm(NEW)
ref = orig[max(0, int((cut_at - PRE) * 16000)):int(cut_at * 16000)]
sp = np.where(np.abs(new) > 0.02)[0]
new_end = round(min(len(new) / 16000, sp[-1] / 16000 + 0.12), 3)
gain = float(np.clip(rms_db(ref) - rms_db(new[:int(new_end * 16000)]), -9, 9))
print(f'{LINE}: cut the take at {cut_at:.3f} s; new word 0-{new_end:.2f} s; level before {rms_db(ref):.1f} dB, new {rms_db(new[:int(new_end * 16000)]):.1f} dB -> gain {gain:+.1f} dB')
tmp = os.path.join(FILM, 'work', LINE + '.splice.tmp.mp3')
fc = (f'[0:a]atrim=0:{cut_at},asetpts=PTS-STARTPTS,afade=t=out:st={cut_at - 0.02:.3f}:d=0.02[a];'
      f'[1:a]atrim=0:{new_end:.3f},asetpts=PTS-STARTPTS,volume={gain:.2f}dB,afade=t=in:st=0:d=0.02,afade=t=out:st={new_end - 0.08:.3f}:d=0.08[b];'
      f'[a][b]concat=n=2:v=0:a=1[o]')
subprocess.run([FFMPEG, '-v', 'error', '-y', '-i', ORIG, '-i', NEW, '-filter_complex', fc, '-map', '[o]', '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '192k', '-fflags', '+bitexact', '-flags:a', '+bitexact', tmp], check=True)
dur = float(subprocess.run([FFPROBE, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tmp], capture_output=True, text=True, check=True).stdout)
shutil.move(tmp, CLIP)
last.setdefault('t_orig', last['t']); last.setdefault('e_orig', last['e'])
last['t'] = cut_at; last['e'] = round(cut_at + new_end, 3); last['heard'] = 'फ़तेह (Razz, separate take)'; last['sim'] = 1.0; last['spliced'] = True
d['dur'] = round(dur, 3)
d['source_plain'] = d.get('source_plain') or d.get('source', '').split(' + ')[0]
d['source'] = d['source_plain'] + f' + {os.path.basename(NEW)} for "फ़तेह!"'
json.dump(words, open(WP, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'{LINE} is now {dur:.3f} s; "{last["w"]}" starts at {cut_at:.3f} s and ends {last["e"]:.3f} s')
