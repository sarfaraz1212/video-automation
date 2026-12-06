// The named people of the Nalwa v5 and Akali v9 films drawn with the kit's toon() rig (the Akali film's own puppets are in akali/index.mjs).
// Each one stands on (X, Y) at scale s, feet on Y with the contact shadow; o = { flip, arms, ex, pose } as for toon(). Sizes come from FIG().
import { toon, PAL, P } from './rig.mjs';

// Sardar Hari Singh Nalwa: red-and-blue dastar with chakar and kalgi plumes, grey beard over a chainmail coif, gold char-aina plate, a painted dhal and a talwar
export const hariSinghNalwa = (id, X, Y, s = 1, o = {}) => toon(id, PAL.nalwa, { X, Y, s, arms: P.swordUp(), ...o });
// the young Hari Singh: saffron jama, plain red dastar, his first beard
export const youngNalwa = (id, X, Y, s = 1, o = {}) => toon(id, PAL.nalwaYoung, { X, Y, s, ...o });
// Maharaja Ranjit Singh: cream jama, jewelled royal turban with a white kalgi, white beard, his blind left eye drawn closed
export const ranjitSingh = (id, X, Y, s = 1, o = {}) => toon(id, PAL.ranjit, { X, Y, s, ...o });
// Sardar Akbar Khan: white turban over a maroon kulla, green chapan, trimmed black beard, amber eyes
export const akbarKhan = (id, X, Y, s = 1, o = {}) => toon(id, PAL.akbar, { X, Y, s, arms: P.swordUp(), ...o });
// Sardar Azim Khan: grey-blue turban over a green kulla, slate chapan, greying beard
export const azimKhan = (id, X, Y, s = 1, o = {}) => toon(id, PAL.azim, { X, Y, s, arms: P.swordUp(), ...o });
// Mahan Singh, commander of the Jamrud garrison: blue jama, saffron dastar and sash, full black beard
export const mahanSingh = (id, X, Y, s = 1, o = {}) => toon(id, PAL.mahan, { X, Y, s, ...o });
// a ghazi, an Afghan swordsman of the rival army, in a brown chapan
export const ghazi = (id, X, Y, s = 1, o = {}) => toon(id, PAL.ghazi, { X, Y, s, arms: P.swordUp(), ...o });
// an Afghan mother in a chadar
export const afghanMother = (id, X, Y, s = 1, o = {}) => toon(id, PAL.mother, { X, Y, s, ...o });
