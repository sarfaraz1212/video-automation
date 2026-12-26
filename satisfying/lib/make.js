// node make.js <spec.json> <assets folder>   -> film.json, frames.bin, sound.wav
// spec: {"type": "tray", "seconds": 30, "seed": 7}
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { simulate } from './sim.js';
import { synth, wav } from './sound.js';

const [specFile, out] = process.argv.slice(2), spec = JSON.parse(readFileSync(specFile, 'utf8'));
const { bin, events, ...film } = simulate(spec.type, spec.seconds, spec.seed);
writeFileSync(join(out, 'film.json'), JSON.stringify(film));
writeFileSync(join(out, 'frames.bin'), bin ? Buffer.from(bin.buffer, bin.byteOffset, bin.byteLength) : Buffer.alloc(0));
writeFileSync(join(out, 'sound.wav'), wav(synth({ dur: film.dur, events }, 48000), 48000));
console.log(JSON.stringify({ seconds: film.dur, hits: events.length, finish: film.T ?? null, balls: film.counts ? film.counts.at(-1) : null }));
