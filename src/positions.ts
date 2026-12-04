/**
 * positions.ts — the eight fixed grave slots.
 *
 * x, y are percentages of the scene stage. `scale` multiplies the stone artwork
 * (never the button: buttons stay >= 44x44). `rot` tilts the stone a few degrees
 * so the garden looks lived-in, not gridded.
 *
 * Desktop: slots 0-2 sit on the three stone-edged beds already painted in the
 * background, the rest are scattered on the lawn left of the lit path. Entries
 * fill slots in order, so the first three land on the painted beds.
 * Phone: a loose zigzag in two columns, between the greeting and the recorder.
 */

export interface SlotPosition {
  x: number; // % from left
  y: number; // % from top
  scale: number;
  rot: number; // degrees
}

/** Viewports at or below this width use MOBILE_POSITIONS (keep in sync with index.css). */
export const MOBILE_MAX_WIDTH = 599;

/** Stone artwork width in px for a viewport width (keep in sync with --stone-art-w in index.css). */
export function stoneArtWidth(viewportWidth: number): number {
  return Math.min(96, Math.max(56, 0.065 * viewportWidth));
}
/**
 * Every plot layer (stone, remember, rekindle) is painted on one shared 4:3 canvas.
 * Its displayed width is stoneArtWidth() * scale * PLOT_CANVAS (keep in sync with index.css).
 */
export const PLOT_CANVAS = 1.25;
export const STONE_ASPECT = 3 / 4;

export const MOBILE_POSITIONS: SlotPosition[] = [
  { x: 24, y: 33, scale: 1.05, rot: -3 },
  { x: 70, y: 37, scale: 0.95, rot: 3 },
  { x: 31, y: 46, scale: 1.0,  rot: 2 },
  { x: 76, y: 50, scale: 1.1,  rot: -2 },
  { x: 22, y: 59, scale: 1.1,  rot: 3 },
  { x: 67, y: 63, scale: 1.0,  rot: -3 },
  { x: 29, y: 71, scale: 1.0,  rot: -2 },
  { x: 74, y: 73, scale: 1.05, rot: 2 },
];

/**
 * The letter box now docks at the bottom center of the stage (see .scene-left >
 * .dream-recorder in index.css), roughly the band y >= 80%, x in 18%-82%. Every
 * slot below keeps clear of it, and of the greeting/recorder column on the left.
 */
export const POSITIONS: SlotPosition[] = [
  { x: 22,   y: 68, scale: 1.1,  rot: -2 }, // 0 painted bed, front-left
  { x: 37,   y: 60, scale: 1.0,  rot: 2 },  // 1 painted bed, middle
  { x: 47,   y: 53, scale: 0.8,  rot: -1 }, // 2 painted bed, back
  { x: 9,    y: 70, scale: 0.9,  rot: 3 },  // 3 lawn, far left
  { x: 8,    y: 58, scale: 0.75, rot: -3 }, // 4 lawn, back-left
  { x: 29,   y: 52, scale: 0.7,  rot: 2 },  // 5 lawn, back
  { x: 38,   y: 44, scale: 0.75, rot: -3 }, // 6 lawn, further back, clear of slot 0
  { x: 10,   y: 45, scale: 0.75, rot: 3 },  // 7 lawn, back-left, clear of the letter box
];
