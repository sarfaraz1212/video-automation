// Sardar Akbar Khan: the makers. The looks are in ./look.mjs.
import { toon, PAL, P } from '../../rig.mjs';

// Sardar Akbar Khan: white turban over a maroon kulla, green chapan, trimmed black beard, amber eyes
export const akbarKhan = (id, X, Y, s = 1, o = {}) => toon(id, PAL.akbar, { X, Y, s, arms: P.swordUp(), ...o });
