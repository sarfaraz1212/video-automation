// L25: a text stays long enough to read. Floor: 0.5 s + 0.15 s per word. (Zorawar v6, the bar, has its tightest text at 0.19 s per word;
// hyperframes check's own line_unread warning is the finer reading-speed test.)
import { words, r2 } from './lib.mjs';

export const id = 'text-hold';
export const ledger = ['L25'];
export const needs = [];
export const BASE = 0.5, PER_WORD = 0.15;

export function run({ timing }) {
  const out = [];
  for (const x of timing.TEXTS || []) {
    const need = BASE + PER_WORD * words(x.text).length, hold = x.e - x.t;
    if (hold < need - 1e-9) out.push(`${x.scene}: "${x.text}" holds ${hold.toFixed(2)} s, needs ${need.toFixed(2)} s (0.5 s + 0.15 s a word)`);
  }
  return out;
}
