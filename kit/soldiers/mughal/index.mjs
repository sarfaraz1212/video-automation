// Mughal soldiers: the maker. The look is in ./look.mjs.
import { jawan, sawar } from '../../rig.mjs';
import { MUGHAL_COAT, MUGHAL_CAP } from './look.mjs';

// a Mughal soldier of the host at Chamkaur on the jawan body (Balti cap), i varies coat, cap and step
export const mughal = (id, x, y, k, flip, weapon, i, o = {}) => jawan(id, x, y, k, flip, 'balti', weapon, { coat: MUGHAL_COAT[i % 5], capCol: MUGHAL_CAP[(i + 1) % 4], phase: i % 2 === 1, scowl: o.angry, ...o });

// a Mughal horseman of the host (the jawan rig on the kit's horse), i varies coat and cap like mughal()
export const mughalRider = (id, x, y, k, flip, weapon, i, o = {}) => sawar(id, x, y, k, flip, 'balti', weapon, undefined, { coat: MUGHAL_COAT[i % 5], capCol: MUGHAL_CAP[(i + 1) % 4], scowl: o.angry, ...o });
