// The sound library every film draws on (CC0 / Pixabay / CC BY; see assets/sfx/CREDITS.txt): name -> [file, peak, length].
// The files are not in git: python kit/tools/fetch_sfx.py copies them into assets/sfx/.
export const SFX = {
  whoosh: ['sfx_001', 0.162, 0.575], energy: ['sfx_003', 0.722, 1.821], riser: ['sfx_008', 3.472, 10.032], quake: ['sfx_009', 1.839, 7.24],
  deep: ['sfx_011', 0.649, 3.156], clash: ['sfx_012', 0.012, 0.729], thud: ['sfx_014', 0.052, 0.554], clang: ['sfx_015', 0.039, 1.387],
  swell: ['sfx_017', 1.986, 2.592], spell: ['sfx_023', 0.175, 0.857], charge: ['sfx_024', 0.282, 1.1], unsheath: ['sfx_034', 0.186, 1.013],
  impact: ['sfx_035', 0.059, 2.116],
  gallop: ['nw_gallop', 1.627, 16.514], gallopBed: ['nw_gallop', 0, 16.514], volley: ['nw_volley', 1.32, 10.121], musket: ['nw_musket', 0.721, 2.4],
  drum: ['nw_drums', 7.197, 18.692], drumBed: ['nw_drums', 0, 18.692], yell: ['nw_yell', 3.816, 15.743], yellBed: ['nw_yell', 0, 15.743], slash: ['nw_slash', 0.077, 0.325],
  blizzardBed: ['zs_blizzard', 0, 45.253], stormBed: ['zs_windstorm', 0, 34.0], snowBed: ['zs_snowstep', 0, 6.845], fireBed: ['zs_fire', 0, 39.563],
  snap: ['zs_snap', 2.132, 3.993], avalanche: ['zs_avalanche', 1.889, 2.262], horn: ['zs_horn', 1.296, 11.311], bell: ['zs_bell', 0.012, 5.929],
};
export const SFX_DUCK = 0.45;                         // a sound under the voice plays at this fraction of its volume
export const BURST = { drum: 7.0, yell: 3.5 };        // a short drum or yell burst starts at this point of its file
