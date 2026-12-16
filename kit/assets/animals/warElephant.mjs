// A war elephant for any army, facing +x (flip for the other way). Drawn new: akaliElephant (kit/akali) stays Akali Phula Singh's.
import { OL, r1, r3 } from '../../rig.mjs';

const COLORS = { hide: '#8a8480', far: '#6c6764', tusk: '#f2ead2', nail: '#d8d0c0', cloth: '#8a1e30', trim: '#e0b040', wood: '#7a5230', woodDark: '#4a301c' };

// warElephant (animals): a war elephant of any army: caparison in the army's colour, a howdah, an optional mahout (svg the caller draws)
// (x, y) the middle of its feet line; the shoulder is 420 * k above it (a man is RIG.jawanH = 254). o: { cloth, howdah = true, mahout, colors }
// mahout: svg drawn around (0, 0), its seat on the neck. Legs are class la / lb (jog() walks them). Animate: <id> (x / y).
export function warElephant(id, x, y, k = 1, flip = false, o = {}) {
  const c = { ...COLORS, ...o.colors }, cloth = o.cloth || c.cloth;
  const leg = (lx, cls, col) => `<g transform="translate(${lx},-240)"><g class="${cls}"><rect x="-40" y="0" width="80" height="240" rx="24" fill="${col}" class="ol"/>${[-22, 2, 26].map((n) => `<ellipse cx="${n}" cy="228" rx="10" ry="9" fill="${c.nail}" stroke="${OL}" stroke-width="3"/>`).join('')}</g></g>`;
  const trunk = 'M282,-372 C360,-330 330,-200 352,-132 C362,-102 396,-104 398,-132';
  const fringe = [-170, -130, -90, -50, -10, 30, 70].map((fx) => `<path d="M${fx},-236 L${fx + 20},-206 L${fx + 40},-236 Z" fill="${c.trim}" stroke="${OL}" stroke-width="3"/>`).join('');
  const howdah = o.howdah === false ? '' : `<g id="${id}-howdah"><path d="M-130,-412 L-140,-520 L60,-520 L50,-412 Z" fill="${c.wood}" class="ol"/>
      <path d="M-136,-494 L56,-494" stroke="${c.woodDark}" stroke-width="10"/><path d="M-110,-470 L30,-470 L22,-428 L-102,-428 Z" fill="${cloth}" stroke="${c.trim}" stroke-width="7"/>
      ${[-140, -92, -44, 4, 60].map((px) => `<rect x="${px - 6}" y="-546" width="12" height="30" fill="${c.woodDark}" class="ol" style="stroke-width:3"/>`).join('')}
      <path d="M-148,-520 L68,-520" stroke="${c.trim}" stroke-width="10" stroke-linecap="round"/></g>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${r3(flip ? -k : k)},${r3(k)})"><g id="${id}" data-k="fig">
      <ellipse cx="20" cy="4" rx="290" ry="22" fill="rgba(30,20,24,0.28)"/>
      ${leg(-112, 'la', c.far)}${leg(128, 'lb', c.far)}
      <path d="M-232,-340 Q-290,-300 -272,-190" fill="none" stroke="${OL}" stroke-width="20" stroke-linecap="round"/><path d="M-232,-340 Q-290,-300 -272,-190" fill="none" stroke="${c.hide}" stroke-width="11" stroke-linecap="round"/><path d="M-280,-196 L-286,-150 L-262,-160 L-260,-196 Z" fill="${c.far}" class="ol" style="stroke-width:3"/>
      <ellipse id="${id}-body" cx="-20" cy="-300" rx="230" ry="120" fill="${c.hide}" class="ol"/>
      ${leg(-172, 'lb', c.hide)}${leg(76, 'la', c.hide)}
      <path d="M-184,-398 Q-30,-440 118,-398 L112,-236 L-178,-236 Z" fill="${cloth}" class="ol"/>
      <path d="M-166,-386 Q-30,-420 100,-386 L96,-256 L-160,-256 Z" fill="none" stroke="${c.trim}" stroke-width="9"/><circle cx="-32" cy="-322" r="30" fill="${c.trim}" stroke="${OL}" stroke-width="5"/>
      ${fringe}${howdah}
      <circle cx="228" cy="-372" r="98" fill="${c.hide}" class="ol"/>
      <path d="${trunk}" fill="none" stroke="${OL}" stroke-width="70" stroke-linecap="round"/><path d="${trunk}" fill="none" stroke="${c.hide}" stroke-width="58" stroke-linecap="round"/>
      <path d="M286,-312 Q330,-250 408,-276 Q350,-214 268,-292 Z" fill="${c.tusk}" class="ol" style="stroke-width:4"/>
      <path d="M198,-446 C108,-470 96,-330 132,-272 C170,-230 226,-290 214,-372 Z" fill="${c.far}" class="ol"/>
      <path d="M262,-462 L316,-404 L296,-352 L262,-372 Z" fill="${cloth}" stroke="${c.trim}" stroke-width="7" stroke-linejoin="round"/>
      <circle cx="266" cy="-386" r="10" fill="#ffffff"/><circle cx="269" cy="-386" r="6" fill="${OL}"/>
      ${o.mahout ? `<g id="${id}-mahout" transform="translate(168,-452)">${o.mahout}</g>` : ''}
    </g></g>`;
}
