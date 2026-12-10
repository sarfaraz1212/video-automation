// Sardar Azim Khan: the makers. The looks are in ./look.mjs.
import { toon, PAL, P } from '../../rig.mjs';

// Sardar Azim Khan: grey-blue turban over a green kulla, slate chapan, greying beard
export const azimKhan = (id, X, Y, s = 1, o = {}) => toon(id, PAL.azim, { X, Y, s, arms: P.swordUp(), ...o });
