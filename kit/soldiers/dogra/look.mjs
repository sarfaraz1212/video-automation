// Dogra soldiers (General Zorawar Singh's army): how they look. Pure data, no imports, so rig.mjs and akali/index.mjs can import it.

// v4: no uniform (Datta scroll): muted layers + a blanket wrap. Used by the foot soldier `jawan(..., 'dogra')` and rider `sawar(..., 'dogra')`.
export const DOGRA = { coat: ['#7a3a2c', '#5a4a2a', '#8a5a2a'], cap: 'pagri', capCol: ['#f0962a', '#b8243a', '#e8c040'], trou: '#e8dcc4', skin: '#c48a62', face: 'stache', wrap: '#8a7a5a' };

// v4: wool wrap + sheepskin collar. Used by the foot soldier `jawan(..., 'dograW')` and rider `sawar(..., 'dograW')`.
export const DOGRA_WINTER = { coat: ['#6a3a30', '#4a3a2a', '#5a4030'], cap: 'pagri', capCol: ['#f0962a', '#b8243a', '#d8a030'], trou: '#5a4a3a', skin: '#c48a62', face: 'stache', fur: '#a8865a', wrap: '#9a8a6a' };
