// Measure the rigs at k = 1: writes work/v3/measure.html, which prints each rig's bounding boxes (getBBox) into <pre>.
// Run:  node zorawar-singh/gen-v3/measure.mjs  then  python tools/page-text.py zorawar-singh/work/v3/measure.html
import { writeFileSync, mkdirSync } from 'node:fs';
import { toon, jawan, horse, yak, PAL, P } from './rig.mjs';

const t = (id, pal) => toon(id, pal, { X: 0, Y: 0, s: 1, arms: P.rest() });
const items = {
  toonZorawar: t('a', PAL.zorawar), toonYoung: t('b', PAL.young), toonGulab: t('c', PAL.gulab), toonTibet: t('d', PAL.tibet),
  jawanDogra: jawan('e', 0, 0, 1, false, 'dogra', 'none'), jawanTibet: jawan('f', 0, 0, 1, false, 'tibet', 'none'), jawanBalti: jawan('g', 0, 0, 1, false, 'balti', 'none'), jawanLadakhi: jawan('h', 0, 0, 1, false, 'ladakhi', 'none'),
  horse: horse('i', 0, 0, 1), yak: yak('j', 0, 0, 1, false, false),
};
const html = `<!doctype html><body>${Object.entries(items).map(([n, s]) => `<svg id="s-${n}" width="900" height="900" viewBox="-450 -850 900 900"><g id="m-${n}">${s}</g></svg>`).join('')}
<pre id="out"></pre><script>
const out = {};
for (const n of ${JSON.stringify(Object.keys(items))}) {
  const g = document.getElementById('m-' + n);
  const b = g.getBBox();
  const heads = [...g.querySelectorAll('ellipse, circle')].filter(e => (e.tagName === 'ellipse' && e.getAttribute('rx') === '68') || (e.getAttribute('r') === '36' && e.getAttribute('cy') === '-214'));
  const hb = heads.length ? heads[0].getBBox() : null;
  out[n] = { top: Math.round(b.y), bottom: Math.round(b.y + b.height), width: Math.round(b.width), skull: hb ? Math.round(hb.y) : null };
}
document.getElementById('out').textContent = JSON.stringify(out, null, 1);
</script></body>`;
mkdirSync('zorawar-singh/work/v3', { recursive: true });
writeFileSync('zorawar-singh/work/v3/measure.html', html);
console.log('wrote zorawar-singh/work/v3/measure.html');
