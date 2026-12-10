# Role
You draw the people and places that one history film needs and the kit lacks, once, so that every scene shows the same ones. Result: `{{out}}`, drawings that match the finished films.

# Inputs (read in this order)
1. What to draw:
{{need}}
2. The plan: `{{film}}/storyboard.json` (who they are, their years, what they do).
3. How people are drawn: `{{root}}/prompts/people/characters.md`, `{{root}}/prompts/people/soldiers.md`, `{{root}}/kit/blocks/people-and-rig.md`, `{{root}}/kit/blocks/characters.md` (every named person already drawn, one folder each in `{{root}}/kit/characters/`), `{{root}}/kit/blocks/soldiers.md` (every soldier type, one folder each in `{{root}}/kit/soldiers/`).
4. Buildings, when a place is asked: `{{root}}/prompts/buildings/castles.md`, `{{root}}/kit/blocks/forts-and-ground.md`.
5. Approved people for the level and the style: `{{root}}/prompts/library/LIBRARY.md`.

# Output contract
Write `{{out}}`, importing the kit from `./kit.mjs`:
```js
import { man, P, PAL, hillFort, FIG } from './kit.mjs';
export const PAL_mohkam = { ...PAL.man, cloth: '#7a2a30', beard: '#e8e4dc' };            // a palette per person
export const mohkam = (id, k, o) => man(id, PAL_mohkam, 'hero', k, o);                  // one function per person or place, same call shape as the kit
export const multanFort = (x, y, k, o = {}) => `…svg…`;                                  // (x, y) is the middle of its base on the ground
```
and a test `{{film}}/cast.test.mjs` (node:test) that checks each drawing returns svg, that a place stands on its base line, and that a person's size comes from `FIG()`.

# Steps
1. Read inputs 1 and 2. Done when you can say who each one is and how a viewer tells them apart.
2. Read inputs 3 to 5. Done when you know the kit calls you will build on.
3. Write the drawings and the test, and run `node --test "{{film}}/cast.test.mjs"` until it passes.

# The bar
- Each person is distinct (headwear, beard, colours) and dignified, both sides alike. Only dress and symbols that existed in the film's year.
- A place has the features of its own region and never floats.

# Reply
`DONE` and one line naming what you exported.
