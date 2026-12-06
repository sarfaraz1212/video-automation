// Film constants and scene timing in real seconds, from the voice clips themselves.
// Generalised from Zorawar v6's words.mjs: the order, the line of each scene, the tails, the total and the ending hold come from
// <film dir>/film.json. W(line, word, nth) = the time inside its scene at which that script word starts (words from
// narration/words.json, written by film_words.py; the clip starts `lead` seconds into its scene). Durations are whole frames;
// the last scene takes whatever is left of the total.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function loadFilm(dir) {
  const f = JSON.parse(readFileSync(join(dir, 'film.json'), 'utf8'));
  const film = {
    fps: 30, lead: 0.3, endingHold: 1.5, voiceLufs: -15.5, tail: {}, haze: {}, expectShots: {}, battle: { hold: 1.0, fight: 1.5 },
    tailRange: { default: [0.4, 1.6] }, ...f,
  };
  for (const k of ['id', 'total', 'order', 'line']) if (film[k] === undefined) throw new Error(`film.json has no "${k}"`);
  for (const id of film.order) if (!film.line[id]) throw new Error(`film.json: scene ${id} has no line`);
  return film;
}

export function timing(film, dir) {
  const { fps: FPS, total: TOTAL, lead: LEAD, order: ORDER, line: LINE, tail: TAIL } = film;
  const words = JSON.parse(readFileSync(join(dir, 'narration', 'words.json'), 'utf8'));
  for (const id of ORDER) if (!words[LINE[id]]) throw new Error(`narration/words.json has no line ${LINE[id]} (scene ${id})`);
  const frames = {};
  let used = 0;
  for (const id of ORDER.slice(0, -1)) {
    if (TAIL[id] === undefined) throw new Error(`film.json: scene ${id} has no tail`);
    frames[id] = Math.round((LEAD + words[LINE[id]].dur + TAIL[id]) * FPS);
    used += frames[id];
  }
  const last = ORDER[ORDER.length - 1];
  frames[last] = TOTAL * FPS - used;
  if (frames[last] < (LEAD + words[LINE[last]].dur + film.endingHold) * FPS) throw new Error(`no room: ${last} needs ${words[LINE[last]].dur}s plus a ${film.endingHold} s hold, ${frames[last] / FPS}s left`);
  const DUR = {}, OFF = {};
  let at = 0;
  for (const id of ORDER) {
    OFF[id] = Math.round((at / FPS) * 1000) / 1000;
    at += frames[id];
    DUR[id] = Math.round((Math.round((at / FPS) * 1000) / 1000 - OFF[id]) * 1000) / 1000;
  }
  const strip = (s) => s.normalize('NFC').replace(/[…।,!?.]/g, '');
  const find = (id, word, nth) => {
    const hits = words[LINE[id]].words.filter((w) => strip(w.w) === strip(word));
    if (hits.length < nth) throw new Error(`word "${word}" #${nth} is not in ${LINE[id]}`);
    return hits[nth - 1];
  };
  const W = (id, word, nth = 1) => Math.round((LEAD + find(id, word, nth).t) * 100) / 100;
  return { DUR, OFF, W, words, frames };
}
