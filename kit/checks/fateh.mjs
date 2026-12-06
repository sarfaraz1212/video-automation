// L31: "victory" in a Sikh or conquest sense is written फ़तेह (with the े) on screen and in the narration. फ़तह and फतह are wrong.
export const id = 'fateh';
export const ledger = ['L31'];
export const needs = [];

const WRONG = /^फ़?तह$/;          // फ + optional nukta + त + ह: a whole word
const tokens = (s) => String(s).normalize('NFC').split(/[\s.,;:!?"'()\-–—…।]+/).filter(Boolean);
export const wrong = (s) => tokens(s).filter((t) => WRONG.test(t));

// A line that film.json lists in fatehLines has Razz's own take spliced in for that word, so its transcript spelling is not heard or shown.
export function run({ build, timing }) {
  const out = [];
  const spliced = new Set((build.fatehLines || []).map((l) => Object.keys(build.line || {}).find((sc) => build.line[sc] === l)).filter(Boolean));
  for (const x of timing.TEXTS || []) for (const w of wrong(x.text)) out.push(`${x.scene}: text "${x.text}" spells victory ${w}; write फ़तेह`);
  for (const w of timing.WORDS || []) {
    if (spliced.has(w.scene)) continue;
    for (const bad of wrong(w.w)) out.push(`${w.scene}: the narration spells victory ${bad} at ${w.t.toFixed(2)} s; write फ़तेह, or list the line in fatehLines and splice Razz's take`);
  }
  return out;
}
