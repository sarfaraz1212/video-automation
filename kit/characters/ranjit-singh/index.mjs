// Maharaja Ranjit Singh (the Nalwa film's toon; the Akali film draws him on its own rig, akali/index.mjs RJ): the makers. The looks are in ./look.mjs.
import { toon, PAL, P } from '../../rig.mjs';

// Maharaja Ranjit Singh: cream jama, jewelled royal turban with a white kalgi, white beard, his blind left eye drawn closed
export const ranjitSingh = (id, X, Y, s = 1, o = {}) => toon(id, PAL.ranjit, { X, Y, s, ...o });
