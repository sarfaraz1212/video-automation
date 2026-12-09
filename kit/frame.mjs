// The picture shapes the kit builds. Every scene is DRAWN in the portrait world (1080 x 1920 frame coordinates, see settings.mjs and
// rig.mjs); that does not change. A portrait film shows that world as it is. A landscape film (1920 x 1080: YouTube, desktop, TV) shows
// the same world through a window: one similarity transform per shot (engine.mjs shot()), chosen so the people and props of that shot
// stay in view, plus the screen-space effects and titles laid out again for the wider frame. The scene code is not written twice.
export const FRAMES = {
  portrait: { name: 'portrait', w: 1080, h: 1920 },
  landscape: { name: 'landscape', w: 1920, h: 1080 },
};
export const PORTRAIT = FRAMES.portrait;
const WORLD = { w: 1080, h: 1920 };

/** A frame by name ('portrait', 'landscape') or by ratio ('9:16', '16:9'). Throws for a shape the kit cannot build. */
export function frameOf(name = 'portrait') {
  if (typeof name === 'object' && name) return name;
  const key = { '9:16': 'portrait', '16:9': 'landscape' }[name] || name;
  if (!FRAMES[key]) throw new Error(`the kit builds ${Object.keys(FRAMES).join(' and ')} frames, not "${name}"`);
  return FRAMES[key];
}

/** What a landscape shot looks at when nothing is known about it (no probe of the portrait build): the lower middle, where people stand. */
export const DEFAULT_FOCUS = { px: 540, py: 1150, s: 1 };

/** The window onto the portrait screen for one shot: its centre (px, py) in portrait screen pixels and the scale s (1 = same size as
 *  the portrait film). The window is kept inside the portrait picture top and bottom. */
export function viewWindow(frame, focus = DEFAULT_FOCUS) {
  const s = Math.min(1, Math.max(0.5, focus.s ?? 1));
  const half = frame.h / (2 * s);
  const py = Math.min(WORLD.h - half, Math.max(half, focus.py ?? DEFAULT_FOCUS.py));
  const px = Math.min(540 + 500, Math.max(540 - 500, focus.px ?? DEFAULT_FOCUS.px));
  return { px: Math.round(px * 10) / 10, py: Math.round(py * 10) / 10, s: Math.round(s * 1000) / 1000 };
}

/** The svg transform that puts that window in the middle of the frame. */
export const viewTransform = (frame, v) => `translate(${frame.w / 2},${frame.h / 2}) scale(${v.s}) translate(${-v.px},${-v.py})`;
