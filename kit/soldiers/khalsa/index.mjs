// Khalsa soldiers: the makers. The looks are in ./look.mjs.
import { jawan, man } from '../../rig.mjs';
import { akaliPerson } from '../../akali/index.mjs';
import { SIKH, SIKH_COAT, SIKH_CAP } from './look.mjs';

export { SIKH };
// a nihang of the jatha: blue robe, a small dumala with one chakkar, black beard (every third one in a saffron turban)
export const nihangSikh = (id, o = {}) => akaliPerson(id, { pal: 'nihang', ...o });
// a Sikh of Chamkaur standing (man() rig), i picks one of the three looks
export const sikhMan = (id, i, k, o = {}) => man(id, SIKH[i % 3], 'man', k, o);
// a Sikh of Chamkaur on the jawan body, i varies coat, pagri and step
export const sikh = (id, x, y, k, flip, weapon, i, o = {}) => jawan(id, x, y, k, flip, 'dogra', weapon, { coat: SIKH_COAT[i % 5], capCol: SIKH_CAP[(i + 2) % 5], phase: i % 2 === 1, ...o });
