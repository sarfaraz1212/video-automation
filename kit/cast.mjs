// The named people of the Nalwa v5 and Akali v9 films drawn with the kit's toon() rig (the Akali film's own puppets are in akali/index.mjs).
// Each one stands on (X, Y) at scale s, feet on Y with the contact shadow; o = { flip, arms, ex, pose } as for toon(). Sizes come from FIG().
import { toon, PAL, P } from './rig.mjs';

// an Afghan mother in a chadar
export const afghanMother = (id, X, Y, s = 1, o = {}) => toon(id, PAL.mother, { X, Y, s, ...o });
