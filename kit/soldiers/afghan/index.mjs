// Afghan soldiers: the maker. The looks are in ./look.mjs (PAL.ghazi in rig.mjs is PAL.akbar with GHAZI over it).
import { toon, PAL, P } from '../../rig.mjs';
import { nalwaRankFoot as sipahi, nalwaRankRider as sawar } from '../../nalwa/soldiers.mjs';

// a ghazi, an Afghan swordsman of the rival army, in a brown chapan
export const ghazi = (id, X, Y, s = 1, o = {}) => toon(id, PAL.ghazi, { X, Y, s, arms: P.swordUp(), ...o });
// an Afghan foot soldier from the Nalwa film: pale turban over a maroon kulla, a green, brown or slate coat, sword, lance or jezail
export const nalwaAfghanFoot = (id, x, y, k, flip, weapon) => sipahi(id, x, y, k, flip, 'a', weapon);
// an Afghan rider from the Nalwa film: the same soldier mounted on the film's horse
export const nalwaAfghanRider = (id, x, y, k, flip, weapon) => sawar(id, x, y, k, flip, 'a', weapon);
