// Akali Phula Singh, and the young Phula Singh: the makers. The looks are in ./look.mjs.
import { akaliPerson } from '../../akali/index.mjs';

// Akali Phula Singh ji, the Nihang jathedar: deep-blue robe, the three-tier steel and gold dumala, full white beard, saffron sash, regalia and a sheathed talwar
export const akaliPhulaSingh = (id, o = {}) => akaliPerson(id, { pal: 'phula', ...o });
// young Phula Singh, the boy of the birth scene: plain blue pagri, no beard
export const youngPhula = (id, o = {}) => akaliPerson(id, { pal: 'young', ...o });
