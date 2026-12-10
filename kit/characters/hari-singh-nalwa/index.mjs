// Sardar Hari Singh Nalwa: the Nalwa film's toon, the young Nalwa, and the Akali film's Nalua: the makers. The looks are in ./look.mjs.
import { toon, PAL, P } from '../../rig.mjs';
import { akaliRjToon } from '../../akali/index.mjs';
import { NALUA_IN_AKALI } from './look.mjs';

// Sardar Hari Singh Nalwa: red-and-blue dastar with chakar and kalgi plumes, grey beard over a chainmail coif, gold char-aina plate, a painted dhal and a talwar
export const hariSinghNalwa = (id, X, Y, s = 1, o = {}) => toon(id, PAL.nalwa, { X, Y, s, arms: P.swordUp(), ...o });
// the young Hari Singh: saffron jama, plain red dastar, his first beard
export const youngNalwa = (id, X, Y, s = 1, o = {}) => toon(id, PAL.nalwaYoung, { X, Y, s, ...o });
// Hari Singh Nalwa in the Nalwa rig as the Akali film draws him (rjToon): red jama, gold torso
export const naluaInAkali = (id, o = {}) => akaliRjToon(id, { pal: NALUA_IN_AKALI, ...o });
