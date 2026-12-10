// Shehzada Sher Singh: the makers. The looks are in ./look.mjs.
import { akaliRjToon } from '../../akali/index.mjs';
import { SHER_SINGH } from './look.mjs';

// Maharaja Sher Singh in the Nalwa rig (rjToon): blue jama, saffron sash and a jewelled turban
export const sherSingh = (id, o = {}) => akaliRjToon(id, { pal: SHER_SINGH, ...o });
