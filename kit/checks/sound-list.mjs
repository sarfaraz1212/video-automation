// C12, C13 and the sound half of L14: what the cue list may and may not contain.
//  - never an elephant sound (the animal is drawn, not heard);
//  - one sound per cannon shot: two cannon cues within 0.3 s are a layered boom;
//  - the sparkle is used at most once in a film.
// (The rotation half of C13, another file of its kind on a repeat, needs variants in the sound table: it has one file per name today. It is `open` in the ledger.)
export const id = 'sound-list';
export const ledger = ['L14', 'C12', 'C13'];
export const needs = [];

const ELEPHANT = /elephant|trumpet|hathi/i, CANNON = /cannon|boom|toop/i, SPARKLE = /sparkle|twinkle|glitter/i;

export function run({ timing }) {
  const out = [];
  const cues = (timing.CUES || []).slice().sort((a, b) => a.at - b.at);
  for (const c of cues) if (ELEPHANT.test(c.name) || ELEPHANT.test(c.file)) out.push(`${c.scene}: an elephant sound (${c.name}) at ${c.at.toFixed(2)} s; elephants are never heard`);
  const cannon = cues.filter((c) => CANNON.test(c.name));
  for (let i = 1; i < cannon.length; i++) {
    if (cannon[i].at - cannon[i - 1].at < 0.3) out.push(`${cannon[i].scene}: two cannon cues ${(cannon[i].at - cannon[i - 1].at).toFixed(2)} s apart at ${cannon[i].at.toFixed(2)} s; one sound per cannon shot`);
  }
  const sparkles = cues.filter((c) => SPARKLE.test(c.name));
  if (sparkles.length > 1) out.push(`the sparkle sound is used ${sparkles.length} times (at ${sparkles.map((c) => c.at.toFixed(1)).join(', ')} s); at most once`);
  return out;
}
