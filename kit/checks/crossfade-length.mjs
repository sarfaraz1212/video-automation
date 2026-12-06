// T03: a crossfade lasts 0.3 s or less; a long full-frame crossfade is never used (it shows blotchy macroblocks).
import { shots } from './lib.mjs';

export const id = 'crossfade-length';
export const ledger = ['T03'];
export const needs = [];
export const MAX = 0.3;

export function run({ build }) {
  return shots(build).filter((s) => s.fade > MAX + 1e-9).map((s) => `${s.scene} shot ${s.name} fades in over ${s.fade.toFixed(2)} s, longer than ${MAX} s`);
}
