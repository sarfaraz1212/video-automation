// Akali Naina Singh: the makers. The looks are in ./look.mjs.
import { akaliPerson } from '../../akali/index.mjs';

// Naina Singh, his father: blue robe and a single-ring dumala, long white beard
export const nainaSingh = (id, o = {}) => akaliPerson(id, { pal: 'naina', ...o });
