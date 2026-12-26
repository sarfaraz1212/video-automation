// Hari Singh Nalwa v5: the rank soldiers (foot and mounted, Khalsa and Afghan) and the horse they ride,
// ported from tools/nalwa-generator.mjs lines 477-492 and 1018-1064. Copied, not imported.
// Changes: the reel restyle hook (MILD) is the identity. These names are not exported: the kit already has sawar and horse.
import { OL, r1 } from '../rig.mjs';
const KBLUE = '#1f3a8a', SAFF = '#f0902a';
const MILD = (s) => s;

// a flying horse in gold harness, facing +x, hooves near 0,0; legs swing in groups <id>-lf / <id>-lb
function horse(id, x, y, k, coat = '#2a1a14', mane = '#0f0a08') {
  const leg = (lid, lx) => `<g transform="translate(${lx},-92)"><g id="${lid}"><rect x="-11" y="0" width="22" height="92" rx="10" fill="${coat}" class="ol"/><rect x="-12" y="84" width="24" height="14" rx="4" fill="#e0b040" class="ol" style="stroke-width:3"/></g></g>`;
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${k})"><g id="${id}">
      <path d="M-116,-128 C-170,-118 -184,-60 -152,-26 C-154,-70 -138,-100 -110,-112 Z" fill="${mane}" class="ol"/>
      ${leg(`${id}-lb`, -78)}${leg(`${id}-lf`, 72)}
      <ellipse cx="0" cy="-124" rx="122" ry="54" fill="${coat}" class="ol"/>
      <path d="M68,-146 L118,-236 L160,-220 L112,-120 Z" fill="${coat}" class="ol"/>
      <path d="M116,-238 L192,-204 Q208,-192 198,-178 L150,-180 L122,-202 Z" fill="${coat}" class="ol"/>
      <path d="M124,-238 L130,-266 L142,-236 Z" fill="${coat}" class="ol"/>
      <path d="M110,-240 C88,-212 78,-172 70,-142 L88,-148 C96,-178 108,-208 124,-228 Z" fill="${mane}" class="ol"/>
      <circle cx="152" cy="-210" r="5" fill="#ffffff"/><circle cx="153" cy="-210" r="2.5" fill="${OL}"/>
      <path d="M-14,-176 L-14,-70 M40,-176 L40,-72" stroke="#e0b040" stroke-width="9"/>
      <path d="M118,-206 L190,-190" stroke="#e0b040" stroke-width="5"/>
      <path d="M128,-240 C120,-280 150,-292 160,-270 Z" fill="#c8283a" class="ol" style="stroke-width:3"/>
    </g></g>`;
}
// a generic soldier in ranks (feet at 0,0, ~330 units tall): side 'k' = Khalsa, 'a' = Afghan
function sipahi(id, x, y, k, flip, side, weapon) {
  const K = side === 'k';
  const skin = K ? '#c8946a' : '#cf9a74';
  const coat = K ? (weapon === 'lance' ? '#2a4a8a' : SAFF) : ['#2e5a3a', '#5a4a3a', '#3a4a5a'][Math.floor((x * 7 + y) % 3 + 3) % 3];
  const turban = K ? (weapon === 'lance' ? SAFF : KBLUE) : '#e8e0d0';
  const beard = K ? '#1d1410' : '#2a1e18';
  const head = K
    ? `<path d="M-40,-236 C-50,-280 -30,-312 0,-316 C30,-312 50,-280 40,-236 Q0,-248 -40,-236 Z" fill="${turban}" class="ol" style="stroke-width:4"/><path d="M-38,-252 Q0,-264 36,-276" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="4"/>`
    : `<path d="M-20,-250 L-14,-306 Q0,-314 14,-306 L20,-250 Z" fill="#7a2a2a" class="ol" style="stroke-width:4"/><path d="M-44,-232 C-56,-262 -36,-282 0,-282 C36,-282 56,-262 44,-232 Q0,-248 -44,-232 Z" fill="${turban}" class="ol" style="stroke-width:4"/>`;
  const wpn = weapon === 'jezail'
    ? `<g transform="rotate(-34 30 -150)"><rect x="24" y="-330" width="9" height="210" rx="3" fill="#5a3a1e" class="ol" style="stroke-width:3"/><path d="M22,-136 L40,-136 L46,-90 L18,-96 Z" fill="#7a4a24" class="ol" style="stroke-width:3"/><rect x="25" y="-340" width="7" height="16" fill="#9aa2ae"/><circle cx="28" cy="-170" r="10" fill="${skin}" class="ol" style="stroke-width:3"/><circle cx="28" cy="-262" r="10" fill="${skin}" class="ol" style="stroke-width:3"/></g>`
    : weapon === 'lance'
    ? `<rect x="32" y="-176" width="20" height="74" rx="10" fill="${coat}" class="ol"/><path d="M40,-80 L40,-400" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M40,-80 L40,-400" stroke="#8a5a2a" stroke-width="4.5"/><path d="M33,-400 L40,-436 L47,-400 Z" fill="#dfe4ee" class="ol" style="stroke-width:3"/><path d="M42,-392 L74,-384 L42,-374 Z" fill="${SAFF}" class="ol" style="stroke-width:2"/><circle cx="41" cy="-104" r="11" fill="${skin}" class="ol" style="stroke-width:3"/>`
    : `<g transform="rotate(30 44 -168)"><rect x="34" y="-246" width="20" height="82" rx="10" fill="${coat}" class="ol"/><path d="M40,-250 C34,-300 42,-340 62,-372 C56,-330 52,-296 50,-250 Z" fill="#e8edf4" class="ol" style="stroke-width:3"/><rect x="32" y="-254" width="26" height="7" rx="3" fill="#e0b040" class="ol" style="stroke-width:2"/><circle cx="44" cy="-246" r="11" fill="${skin}" class="ol" style="stroke-width:3"/></g>`;
  const shield = K && weapon !== 'lance' ? `<circle cx="-50" cy="-128" r="30" fill="#3a2418" class="ol" style="stroke-width:4"/><circle cx="-50" cy="-128" r="23" fill="none" stroke="#e0b040" stroke-width="4"/><circle cx="-50" cy="-128" r="6" fill="#c9ccd6"/>` : '';
  return MILD(`<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})"><g id="${id}">
      <rect x="-28" y="-74" width="22" height="74" rx="10" fill="#efe6d4" class="ol"/><rect x="6" y="-74" width="22" height="74" rx="10" fill="#efe6d4" class="ol"/>
      <path d="M-44,-176 Q-52,-124 -48,-50 L48,-50 Q52,-124 44,-176 Q0,-190 -44,-176 Z" fill="${coat}" class="ol"/>
      ${K ? `<path d="M-30,-172 L30,-172 L28,-118 L-28,-118 Z" fill="#c9ccd6" class="ol" style="stroke-width:3"/><circle cx="0" cy="-145" r="8" fill="#e0b040"/>` : `<path d="M-40,-174 L-52,-52 L-34,-52 L-24,-176 Z M40,-174 L52,-52 L34,-52 L24,-176 Z" fill="rgba(0,0,0,.18)"/>`}
      <rect x="-44" y="-104" width="88" height="12" rx="4" fill="${K ? KBLUE : '#7a2a2a'}" class="ol" style="stroke-width:3"/>
      <rect x="-56" y="-172" width="20" height="78" rx="10" fill="${coat}" class="ol" transform="rotate(12 -46 -172)"/><circle cx="-62" cy="-94" r="11" fill="${skin}" class="ol" style="stroke-width:3"/>
      ${wpn}
      <circle cx="0" cy="-214" r="36" fill="${skin}" class="ol"/>
      <path d="M-34,-214 C-38,-178 -18,-160 0,-158 C18,-160 38,-178 34,-214 L26,-212 C24,-196 12,-190 0,-192 C-12,-190 -24,-196 -26,-212 Z" fill="${beard}"/>
      <path d="M-16,-198 Q0,-206 16,-198" fill="none" stroke="${beard}" stroke-width="6" stroke-linecap="round"/>
      <path d="M-18,-226 L-5,-220 M18,-226 L5,-220" stroke="${OL}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="-11" cy="-213" rx="7.5" ry="5.5" fill="#ffffff" stroke="${OL}" stroke-width="1.5"/><ellipse cx="11" cy="-213" rx="7.5" ry="5.5" fill="#ffffff" stroke="${OL}" stroke-width="1.5"/>
      <circle cx="-10" cy="-213" r="3.4" fill="${OL}"/><circle cx="12" cy="-213" r="3.4" fill="${OL}"/>
      ${head}
      ${shield}
    </g></g>`);
}
// a mounted soldier: horse (facing +x) with a rider in saddle; legs swing in groups <id>-h-lf / <id>-h-lb
function sawar(id, x, y, k, flip, side, weapon = 'sword') {
  const K = side === 'k';
  const coat = K ? ['#f2eee6', '#6a4a2a', '#3a2418'][Math.abs(Math.round(x)) % 3] : ['#4a2e1e', '#2a1a14', '#8a6a4a'][Math.abs(Math.round(x)) % 3];
  const mane = coat === '#f2eee6' ? '#c8c0b0' : '#0f0a08';
  const rider = sipahi(`${id}-r`, -10, -120, 1, false, side, weapon);
  return MILD(`<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -k : k},${k})"><g id="${id}">
      ${rider}
      ${horse(`${id}-h`, 0, 0, 1, coat, mane)}
      <path d="M-60,-178 Q-10,-196 50,-180 L44,-150 Q-10,-164 -56,-150 Z" fill="${K ? '#c8283a' : '#2e5a3a'}" class="ol" style="stroke-width:3"/>
      <path d="M0,-176 L34,-120 L22,-64" fill="none" stroke="${OL}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M0,-176 L34,-120 L22,-64" fill="none" stroke="#efe6d4" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="32" cy="-58" rx="18" ry="9" fill="#4a2a14" class="ol" style="stroke-width:3"/>
    </g></g>`);
}

export { sipahi as nalwaRankFoot, sawar as nalwaRankRider };
