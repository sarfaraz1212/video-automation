// Sardar Hari Singh Nalwa: the Nalwa film's toon, the young Nalwa, and the Akali film's Nalua: how they look. Pure data, no imports, so rig.mjs and akali/index.mjs can import it.
const SAFF = '#f0902a', KBLUE = '#1f3a8a';

// Sardar Hari Singh Nalwa: blue-and-red dastar with a saffron band, chakar and kalgi plumes; kesari chola under a char-aina plate; steel kara; full grey beard over a chainmail coif
export const NALWA = { skin: '#d9a476', skinSh: '#b8845a', cloth: '#c8283a', clothSh: '#9a1c2a', border: '#e0b040', sash: null, torso: '#c8283a', sleeve: '#c8283a', band: '#c9ccd6', armband: false,
    vambrace: true, shawl: '#f2e6c8', legs: '#c8a040', shoe: '#a01a2a', belt: '#f0c030', beltH: 34, neck: false, armor: 'gold', gem: '#c8283a', shieldCol: '#b87a4a',
    crown: '#c8283a', crownSh: '#9a1c2a', hw: 'nalwa', hair: '#1d1410', beard: '#8a8078', beardHi: '#c8c0b8', beardType: 'long', stache: 'curl',
    glow: '#fff3b0', glowHalo: '#ffc64a', eg: 'lak', lid: 5, browW: 10, angry: true };

// the young Hari Singh: same face, first beard, a plain dastar, no armour
export const NALWA_YOUNG = { skin: '#d9a476', skinSh: '#b8845a', cloth: '#eea040', clothSh: '#c8801a', border: KBLUE, sash: KBLUE, torso: '#eea040', sleeve: '#eea040', band: '#c9ccd6', armband: false,
    legs: '#f4ead8', shoe: '#5a2a14', belt: '#f4ead8', beltH: 22, neck: false, gem: '#c8283a', crown: '#c8283a', crownSh: '#9a1c2a', dastarBand: '#f0a020', hw: 'dastarYoung',
    hair: '#1d1410', beard: '#2a1a12', beardType: 'young', stache: 'young', glow: '#fff3b0', glowHalo: '#ffc64a', eg: 'lak', lid: 5, browW: 8 };

// Nalwa-rig variants (rjToon o.pal overrides RJ for that figure only): Hari Singh Nalua (red dastar, three black plumes, grey beard, gold chest armour, cream shawl, red sleeves) and Shehzada Sher Singh (young: dark beard, blue jama) v9: twoEyes - only the Maharaja has the closed blind eye; every other figure on this rig gets two open eyes and a thinner lid
export const NALUA_IN_AKALI = { twoEyes: true, lid: 2.5, cloth: '#b8282e', clothSh: '#8a1a22', border: '#f0c04a', sash: '#f0902a', torso: '#e0b040', sleeve: '#b8282e', band: '#c9ccd6', legs: '#b8282e', shoe: '#8a2a1a', belt: '#f0c04a',
  crown: '#b8282e', crownSh: '#7a1018', hair: '#8e8e8a', beard: '#8e8e8a', beardHi: '#c8c8c2', shawl: '#f1e6cc', gold: '#f0c04a', plume: '#16100e', plumes: 3, gem: '#f0902a', skin: '#c99068', skinSh: '#a8704a' };
