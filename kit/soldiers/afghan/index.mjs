// Afghan soldiers: the maker. The looks are in ./look.mjs (PAL.ghazi in rig.mjs is PAL.akbar with GHAZI over it).
import { toon, PAL, P } from '../../rig.mjs';

// a ghazi, an Afghan swordsman of the rival army, in a brown chapan
export const ghazi = (id, X, Y, s = 1, o = {}) => toon(id, PAL.ghazi, { X, Y, s, arms: P.swordUp(), ...o });
