# Role
You write the code of one scene of a vertical Hindi history film (1080x1920). Result: `{{out}}`, new code that draws every shot of the plan with the kit and looks as rich as the finished films. The pipeline builds it after you reply.

# Inputs (read in this order)
1. The scene: `{{scene_json}}`: its shots with their times in scene seconds, the line with the time of every word, the battles, what each shot shows.
2. How scenes of this kind were made, worked examples first, then the rules: {{row}}
3. The cards of the blocks in the plan, on hand only: the kit lines below already have each block's call and what it draws, so open a card only for a block you use whose line is not enough, never all of them: {{cards}}
4. Approved people and things in this scene (draw them from these cards, never anew): {{library}}
5. `{{film}}/film.json` (haze colours between scenes, chosen cuts).
6. The kit lines for this scene, below: every block of the plan with its call and what it draws, the camera, texts, sound names and what each build check fails on. All blocks are imported from `../kit.mjs`. The whole kit on one page is `{{reference}}`: open it only for a block that is not below.
{{new_cast}}
{{notes}}
Input 6 replaces exploring the kit: open a kit source only for a block you use whose card is not enough, and never a check's source. Open no other film's scene files or test fixtures: write this scene new. Change no file outside `{{film}}`.

# The kit lines for this scene (input 6)
{{kit}}

# Output contract
Write `{{out}}`:
```js
import { sky, peaks, field, man, PAL, P, shot, cam, truck, whip, fog, kw, title, r2 } from '../kit.mjs';

export default function ({ open, sfx, scenes, RIVERS }) {
  const [S, w] = open('{{scene}}');                    // w('शब्द', nth) = the scene time at which that word of the line starts
  const tB = r2(w('कौन') - 0.14);                      // shot times come from words, never from typed numbers
  const A = shot(S, 'A', 0, tB, { cam: [1.2, 540, 1500], layers: [
    [0, `${sky('{{scene}}-skyA', ['#16243e', '#5a7aa4', '#f6dcae'])}`],   // [depth, svg]: 0 sky, 0.3 far, 0.7 middle, 1 action, >1 front
    [0.3, `${peaks(11, 1420, {})}`],
    [1, `${man('{{scene}}-z', PAL.zorawar, 'hero', 1.5, { X: 540, Y: 1810, arms: P.swordDown() })}`],
  ] });
  cam(A, 0, tB, [1.34, 540, 1490], 'none');            // every shot has a camera move
  const B = shot(S, 'B', tB, S.dur, { layers: [[1, '…']] });
  truck(B, tB, r2(S.dur - tB), 60, 0);
  whip(S, tB, A, B, 'x', 1);                            // only where scene.json asks for an effect; a plain cut needs no call
  title(S, 't1', 0.04, 1.8, 'शीर्षक', { top: 300, size: 100 });
  sfx(S, 'impact', tB, 0.4);
  S.J(`blink('#{{scene}}-z', 1.2);`);                   // GSAP lines; t is the scene time
  scenes.push(S);
}
```
- Shot names, order and times are those of `scene.json`; a time within 0.05 s is the same.
- Every element id starts with `{{scene}}-` (ids are shared by the whole page).
- Transitions: `whip(S, t, fromShot, toShot, 'x'|'y', 1|-1)`, `gust(S, t)`, `flagWipe(S, t, from, to)`, `fog(S, t, x, y, colour)`. A plain cut (`"kind": "cut"`, the default) needs no call: the next shot starts at its time. Between scenes the build adds the haze.
- Text: `title(S, id, t, d, text, {top, size, hold})` (big gold), `kw(S, id, t, d, text, {dark, top, size})` (keyword). A text holds at least 0.7 s, starts and ends inside the scene, and two texts never share the same space at the same time.
- Sound: `sfx(S, name, t, vol, {len, from, fin, fout})`; names are in input 6.
- Motion in `S.J(...)`: `wave blink nod swing swingL elbow jog jogT gallop bob flutter flick cloak cheer arms fire move rot show hide face brow`. Walking is only `jog`/`jogT`.
- Battle on a board: `clash`/`loss`/`pushBack` as the examples; a shot with a ground fight has `{ kind: 'fight' }` and uses `groundFight`; a battle fought on the map uses `mapFight` and the map shot stays up.
- A new drawing the kit lacks goes in `{{film}}/new/{{scene}}.mjs` (import it from `../new/{{scene}}.mjs`), with a test `{{film}}/new/{{scene}}.test.mjs` (feet or base on the ground line, sizes against `FIG()`).

# Steps
1. Read inputs 1, 2 and 6 (and 4, 5 and the cast when given). Done when you can say for each shot which worked example it is closest to.
2. Note from input 6 each block's call. Done when you know every call you will make; a card or a kit source only for a call input 6 leaves unclear.
3. Write the scene. Done when every shot of the plan is drawn, with its texts and sounds.
4. Reply. Do not build, render or open still images: after you reply the pipeline builds the scene and a local vision model looks at every frame; what they find goes to a fix session.

# The bar
- Depth: 3 or more layers at different distances in every ground shot, and something alive (birds, smoke, glints, flags, people). Flat pictures were rejected.
- People: drawn with faces and clothes, standing on the ground with a contact shadow; sizes from `FIG()`; armies in dense ranks.
- Nothing cut by the frame edge: flags, poles, named people and props are inside 1080x1920 at the start and end of each camera move.
- Nothing floats: forts and buildings meet their ground at every point of the base.
- Text stays in the safe zone (y 170 to 1330, the `safe-zone` check) and never covers a face.
- Show what the line says while it says it.
- A Sikh Guru is drawn as a full figure (his own robes, dastar and signs, such as Guru Gobind Singh's kalgi and hawk) whose face is one bright round white light, the same for every Guru (the kit's `glowFace`, as on the Chamkaur ride in Panj Pyare): no eyes, nose, mouth or beard, never dark or in shadow: draw him with `man()` or `heroRide()` and `beard: null, stache: null`, then `glowFace(svg, id)`.
- The Sahibzade and the Panj Pyare are never drawn (no figure, face, silhouette or statue), even when the line names them: draw what the plan says stands for them.

# Self-check before replying
- [ ] Every block you call is in the kit lines, `cast.mjs` or `new/{{scene}}.mjs`, and imported by name.
- [ ] Every shot of `scene.json` is there, with a camera move and its transition.
- [ ] No file outside `{{film}}` changed.

# Reply
`DONE` and one line: what you could not do as planned, or "as planned".
