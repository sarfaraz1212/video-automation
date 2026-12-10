// Mahan Singh, commander of the Jamrud garrison: the makers. The looks are in ./look.mjs.
import { toon, PAL, P } from '../../rig.mjs';

// Mahan Singh, commander of the Jamrud garrison: blue jama, saffron dastar and sash, full black beard
export const mahanSingh = (id, X, Y, s = 1, o = {}) => toon(id, PAL.mahan, { X, Y, s, ...o });
