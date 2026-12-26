# The library of a Scene

A Scene is one module. `k` is made new for each Scene and is all it may use:

```js
import { scene } from '../lib/director.js';
scene('sc-0000000a', (k) => {
  // create everything here, once
  return { update(t, b) { /* t: seconds since the Scene began; b(n): 0 to 1 while sentence n is spoken */ } };
});
```

The frame is 1080x1920 (9:16). Positions and radii are in your own units; make the subject's radius 1. The sky has no up or down but `y` is up and the camera starts at (0, 0, 6). A camera at distance d sees about 0.36 d to each side and 0.63 d in height, so a ball of radius 1 fills about half the width from d = 6.

Motion comes from `t` and `b` alone: assign values, never add to them.

## Basics (values)

`k.THREE` three.js. `k.scene` the THREE.Scene (you rarely need it). `k.camera` a PerspectiveCamera with a 35 degree view: set `k.camera.position` and call `k.camera.lookAt(x, y, z)` in `update`. `k.look` the film's look `{mood, palette, stars, bloom}`. `k.duration` the Scene's length in seconds. `k.sentences` its sentences with their film times.

## Numbers

### `clamp01(x)`
Limits x to 0..1. Returns a number. `k.clamp01(t / 2)`

### `lerp(a, b, x)`
From a (x = 0) to b (x = 1). Returns a number. `k.lerp(8, 6, k.ease(b(0)))`

### `ease(x)`
Soft start and stop for x in 0..1. Returns a number. `k.ease(b(1))`

### `rng(seed)`
Returns a function that gives the same series of numbers 0..1 for the same seed. `const r = k.rng(5); r();`

### `fly(points, x)`
A point on a smooth curve through `points` (arrays `[x, y, z]` or Vector3), x from 0 (first) to 1 (last) at even speed. Returns a new Vector3. For cameras and craft. `k.camera.position.copy(k.fly([[0, 1, 9], [3, 0.5, 5], [0, 0, 4]], k.ease(t / k.duration)))`

## Filming a planet close up

A planet is always shown whole: its complete disc (and for Saturn and Uranus the complete rings) inside the frame with room round it, and below the words, which fill the top 540 pixels. `k.shot` and `k.frame` work out the camera's distance and lens so that this holds, and the sphere is drawn exactly round. In a planet close-up they are the only way to move the camera; the program checks every tenth of a second.

### `shot(id, keys, t)`
The camera of a close-up: a smooth path round planet `id` through `keys`, set for time `t` (call it in `update`, after the planet's rotation). Each key is `{t, az, el, size, at, roll}`:
- `t` Scene seconds; the keys cover 0 to `k.duration`.
- `az`, `el` the direction from the planet to the camera in degrees: `az` round the planet (0: from +z, 90: from +x), `el` above its equator plane (-89 to 89). Instead: `from: [x, y, z]`, or `from: k.over(id, lat, lon, 1)` to stand over a place.
- `size` 0.3 to 1: 1 is as large as a whole planet can be (960 pixels across; with rings the whole ring system fills that), 0.6 is small in the sky. A modest approach is 0.7 to 1.
- `at` 0 to 1: where it stands in the free room, 0 just under the words, 1 at the bottom (default 0.5). `side` the same from left to right.
- `roll` the picture turned about the camera's axis, radians (default 0). For ringed planets a roll of 0.9 to 1.3 stands the rings steeply, so that they fill the tall frame and the globe can be larger.
The path runs smoothly through the keys and never jumps. A flight hands some close-ups over: then the key at t = 0 is the program's (where the flight ended), and the path starts from rest there. `k.shot('mars', [{t: 0, az: 10, el: 5, size: 0.7}, {t: k.duration, az: -40, el: -8, size: 1}], t)`

### `frame(id, options)`
One such picture, without a path: `{az, el, from, size, at, side, roll}`. `k.frame('venus', { az: 20, el: 10, size: 0.9 })`

### `over(id, lat, lon, distance)`
The point `distance` from planet `id`'s centre, straight above that latitude and longitude of its picture, as the planet is turned now (set its rotation first). Returns a Vector3. `{t: 3, from: k.over('mars', -10, -72, 1), size: 1}`

### `swing(a, b, x)`
From position a (x = 0) to position b (x = 1) around the origin: the direction turns and the distance changes, so the camera never cuts through the planet. Returns a Vector3.

### `view(position, at, target)`
Puts the camera at `position` (array or Vector3), turned to `target` (default the origin), which then stands at screen height `at` (0 top, 1 bottom; default 0.5). For Scenes that are not planet close-ups.

## A spaceship: the travel flight

The ship is seen only on the way between planets, from behind, in a flight the program writes. A Scene at a planet has no ship. The ship is the library's own detailed model.

### `chase(path, options)`
Makes the ship (the Body `ship`, registered) and returns `drive(x, t, look)`; call it in `update`. `path` is 2 or more points `[x, y, z]` the ship flies through, `x` is 0 (first) to 1 (last) along it, `t` the Scene's seconds (for the floating), `look` an optional `[x, y, z]` to keep ahead in view, usually a planet's centre: it then stands above the ship, about a third of the way down the frame. `{size: 0.25 (the ship's length), distance: 3.5 (ship lengths the camera is behind)}`. The ship banks in curves and the camera follows a little late. Without `look` the camera looks along the path. Keep the path mostly level, and at least 1.6 radii from a planet's centre. Fly forward all the time: `x` grows at an even speed. `const drive = k.chase([[0, 0, 8], [1, 0.2, 4], [3, 0.4, 0]]); update(t) { drive(t / k.duration, t, [0, 0, 0]); }`

### `cruise(id, options)`
A whole travel leg to planet `id`, written by the program: the sky, the ship coming into view from below, stars streaking past, the planet growing from a dot; at the end the ship runs ahead out of sight and the camera settles on the planet. Returns `go(x, t)`. `{from: 90}`. `const go = k.cruise('venus'); update(t) { go(t / k.duration, t); }`

### `ship(options)`
The spaceship alone, for a shot of your own (never in a planet close-up): a Body `ship`, nose along +x. `{size: 0.25 (its length)}`. `const craft = k.ship({ size: 0.4 })`

## Every Scene

### `sunlight(options)`
The one sun: `{from: [5, 2, 4], intensity: 3, color: 0xffffff}`, plus a very faint fill light. `from` is the direction the light comes from; keep it behind the camera and to one side (the angle planet to light and planet to camera about 30 to 80 degrees), so that the side we see is lit with a soft night edge; turn it with the camera when the camera goes round. A night side or a thin crescent only where the words ask for it. Returns the light. Use it or `star`, not both. `k.sunlight({ from: [4, 1.5, 3] })`

### `stars(options)`
The deep sky: a photograph of the Milky Way with its dust lanes, two distant galaxies, and stars at two depths. It keeps the Milky Way in view from any side, and darkens under the words. `{density: the look's stars, 0 to 1}`. Returns a group. `k.stars()`

## Bodies

Every builder below that takes an `id` registers the body under it (so that the checks find it) and returns the object, already in the scene: move it with `.position`, turn it with `.rotation`.

### `planet(id, options)`
A real surface: `mercury`, `venus` (cloud tops), `venus-surface`, `earth`, `moon`, `mars`, `jupiter`, `saturn`, `uranus`, `neptune`. `{radius: 1, spin: 0 (radians a second), clouds: true, night: true, atmosphere: its own colour}`; `atmosphere: false` removes the rim of air, a colour changes it. Tilt and the flattened shape of Jupiter and Saturn are built in; `rotation.y` turns it about its own axis. Earth has moving clouds, a glint on the sea and city lights on the night side only. Returns the mesh. `const earth = k.planet('earth', { radius: 1, spin: 0.2 })`

### `rings(id, options)`
Rings around planet `id` (call `planet` first to set its size), lit, see-through, with the planet's shadow on them and theirs on the planet. `saturn` is its real picture; `uranus` its thin dark ringlets (drawn wider than real so that they show); others a plain faint band. `{inner, outer}` in planet radii, `{color}`, `{bands: [[radius, width, opacity]]}`. Returns the ring mesh. Seen edge-on a ring is only a line: look from above or below its plane. Uranus lies on its side, so look at it from a camera well to one side, for example (6.5, 1.5, 7.5). Saturn: a camera height of about a third of its distance. `k.rings('saturn')`

### `star(id, options)`
A glowing, slowly boiling surface with a corona, and the light of the Scene (it lights the planets from where it stands). `sun` uses its real surface. `{radius: 1, color: 0xffb45e, activity: 0.5 (dark spots)}`. Returns the mesh. `const sun = k.star('sun', { radius: 2 }); sun.position.set(-8, 1, -4)`

### `blackhole(id, options)`
A black sphere with a thin bright ring, a hot turning disc and the far side of the disc bent over the top. An illustration. `{radius: 1, tilt: 0.16}`. The disc reaches 4 radii: a camera about 16 radii away, a little above, shows all of it. Returns a group. `k.blackhole('hole', { radius: 1 })`

### `nebula(id, options)`
Soft glowing clouds of gas with stars in them. An illustration. `{colors: the look's palette, seed: 1, size: 3 (its radius)}`. Returns a group. `k.nebula('cloud', { colors: ['#d0527a', '#4a7fd6'], size: 2 })`

### `galaxy(id, options)`
A spiral of stars, turning slowly, lying flat in x and z: look from above. An illustration. `{arms: 2, seed: 1, size: 3 (its radius)}`. Returns a group. `k.galaxy('milky', { size: 2 })`

### `comet(id, options)`
A small core with a glow and two tails that point away from the sun. An illustration. `{size: 0.2 (the core's radius), tail: 4 (its length)}`. Call `sunlight` or `star` in the Scene. Returns a group. `const c = k.comet('halley', { size: 0.15, tail: 3 })`

### `model(id, options)`
A NASA spacecraft: `voyager`, `cassini`, `hubble`, `webb`, `parker`. `{size: 1 (its longest side)}`. Centred on its position. Give it light from near the camera, or it is a dark shape. Returns a group. `const probe = k.model('voyager', { size: 0.8 })`

### `custom(id, options)`
A Body made for this film. `{size: 1 (its longest side)}`. Returns a group. `const ship = k.custom('ship', { size: 1.2 })`

## Other objects

### `belt(options)`
Thousands of rocks, each on its own circle around the origin in the x-z plane. `{inner: 3, outer: 4.2, count: 1800, seed: 1}`. Returns the mesh. `k.belt({ inner: 2, outer: 3 })`

### `orbit(options)`
A thin circle around the origin in the x-z plane. `{radius: 2, tilt: 0 (degrees), color: 0x8fa8d8}`. Returns the line. `k.orbit({ radius: 4 })`

## For shapes of your own

### `body(id, object, radius)`
Registers a THREE object you built (or one from `belt` or `orbit`, when the plan names it as a body), with its radius in its own units, under the plan's id, and adds it to the scene. Returns it. `k.body('dial', mesh, 1)`

### `onFrame(f)`
Runs `f(t)` before every `update`. `k.onFrame((t) => { mesh.rotation.y = t; })`
