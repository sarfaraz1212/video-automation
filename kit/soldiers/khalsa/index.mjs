// Khalsa soldiers: the makers. The looks are in ./look.mjs.
import { jawan, man } from '../../rig.mjs';
import { akaliPerson } from '../../akali/index.mjs';
import { nalwaRankFoot as sipahi, nalwaRankRider as sawar } from '../../nalwa/soldiers.mjs';
import { SIKH, SIKH_COAT, SIKH_CAP } from './look.mjs';

export { SIKH };
// a nihang of the jatha: blue robe, a small dumala with one chakkar, black beard (every third one in a saffron turban)
export const nihangSikh = (id, o = {}) => akaliPerson(id, { pal: 'nihang', ...o });
// #id's own origin is the man's feet (groundFight rotates #id to make him fall).
// a nihang on foot, angry and ready to fight, sized like the jawan body (same arguments as sikh()), each with his own skin tone
const TONES = ['#e6c29c', '#c99a70', '#a46c46', '#d8aa80', '#b98258', '#8a5c3e'];
export const nihangFoot = (id, x, y, k, flip, type, weapon = 'sword', o = {}) => {
  const i = Math.abs(Math.round(x / 37 + y / 53)), saffron = i % 3 === 1 ? { turban: '#f0902a', turbanD: '#c86a10', farla: '#1d3a8f' } : {};
  return `<g transform="translate(${x},${y})"><g id="${id}" data-k="fig"><ellipse cx="0" cy="4" rx="${Math.round(56 * k)}" ry="${Math.round(11 * k)}" fill="rgba(30,20,24,0.3)"/>${akaliPerson(null, { x: 0, y: 0, s: Math.round(k * 500) / 1000, pal: 'nihang', flip,
    item: weapon === 'spear' ? 'spear' : 'sword', pose: o.pose || 'point', eyes: o.eyes || (o.angry === false ? 'O' : 'A'), p: { skin: TONES[i % TONES.length], ...saffron } })}</g></g>`;
};
// a Sikh of Chamkaur standing (man() rig), i picks one of the three looks
export const sikhMan = (id, i, k, o = {}) => man(id, SIKH[i % 3], 'man', k, o);
// a Sikh of Chamkaur on the jawan body, i varies coat, pagri and step
export const sikh = (id, x, y, k, flip, weapon, i, o = {}) => jawan(id, x, y, k, flip, 'dogra', weapon, { coat: SIKH_COAT[i % 5], capCol: SIKH_CAP[(i + 2) % 5], phase: i % 2 === 1, ...o });
// a Khalsa foot soldier from the Nalwa film: saffron coat and blue dastar, or a blue coat and saffron dastar with a lance; sword, lance or jezail
export const nalwaKhalsaFoot = (id, x, y, k, flip, weapon) => sipahi(id, x, y, k, flip, 'k', weapon);
// a Khalsa rider from the Nalwa film: the same soldier mounted on the film's horse
export const nalwaKhalsaRider = (id, x, y, k, flip, weapon) => sawar(id, x, y, k, flip, 'k', weapon);
