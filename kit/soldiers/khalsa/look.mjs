// Khalsa soldiers: the Akali film's Nihangs, the regular Khalsa army of 1838-44, the Sikhs of Chamkaur: how they look. Pure data, no imports, so rig.mjs and akali/index.mjs can import it.

// v4: Khalsa regular, 1838-44 (RESEARCH.md v4 additions D). Used by the foot soldier `jawan(..., 'khalsa')` and rider `sawar(..., 'khalsa')`.
export const KHALSA_REGULAR = { coat: ['#c42a22', '#b8241e', '#c42a22'], cap: 'pagri', capCol: ['#d83030', '#f0c030', '#b8243a'], trou: '#f4f0e8', skin: '#c48a62', face: 'stache', xbelt: '#1a1412' };

// Used by the Akali film's `person(id, { pal: 'nihang' })` and `nihangSikh()`.
export const NIHANG = { skin: '#8a5c3e', robe: '#2f5cba', robeD: '#1f3f8c', sash: '#f0902a', turban: '#24489e', turbanD: '#173274', beard: '#1c1410', bt: 'full', hw: 'dumalaS', chakkar: 1, legs: '#22325e', brow: 12, gatra: '#e8b04a', farla: '#f0902a' };

// the Sikhs of Chamkaur, drawn with man(): blue, cream and saffron, full beards. Used by sikhMan().
export const SIKH_BASE = { skin: '#c98e64', skinSh: '#a8704a', armband: false, band: '#c9ccd6', shoe: '#3a2418', hw: 'pagriPlain', hair: '#1a1410', beard: '#1a1410', beardHi: '#3a3030',
  beardType: 'full', stache: 'plain', stacheCol: '#1a1410', lid: 5, browW: 8, neck: false };
export const SIKH = [
  { ...SIKH_BASE, cloth: '#2a4a8a', clothSh: '#1f3a6a', border: '#e0b040', torso: '#2a4a8a', sleeve: '#2a4a8a', legs: '#e8e0cc', belt: '#e8902a', sash: '#e8902a', crown: '#1f3a8a', crownSh: '#142a66' },
  { ...SIKH_BASE, cloth: '#efe6d0', clothSh: '#d6c8a8', border: '#2a4a8a', torso: '#efe6d0', sleeve: '#efe6d0', legs: '#efe6d0', belt: '#2a4a8a', sash: '#2a4a8a', crown: '#f0902a', crownSh: '#c8701a' },
  { ...SIKH_BASE, cloth: '#e8902a', clothSh: '#c8701a', border: '#1f3a8a', torso: '#e8902a', sleeve: '#e8902a', legs: '#efe6d0', belt: '#1f3a8a', sash: '#1f3a8a', crown: '#1f3a8a', crownSh: '#142a66' },
];
// the same Sikhs on the jawan body: coat and pagri colours. Used by sikh().
export const SIKH_COAT = ['#2a4a8a', '#ece4d0', '#e8902a', '#33569a', '#d8d0bc'], SIKH_CAP = ['#1f3a8a', '#f0902a', '#1f3a8a', '#f0902a', '#1f3a8a'];
