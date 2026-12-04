import { describe, it, expect } from 'vitest';
import {
  POSITIONS,
  MOBILE_POSITIONS,
  MOBILE_MAX_WIDTH,
  stoneArtWidth,
  STONE_ASPECT,
  PLOT_CANVAS,
} from './positions';

/**
 * Geometry check (jsdom has no layout). The stage fills the viewport. Each button
 * wraps the stone art (width = stoneArtWidth * scale) but is never smaller than
 * 44x44 (see .grave-plot in index.css). Small tilts (<= 3deg) are ignored.
 */
const VIEWPORTS = [
  { w: 360, h: 640 },
  { w: 390, h: 844 },
  { w: 480, h: 800 },
  { w: 599, h: 900 },
  { w: 600, h: 900 },
  { w: 768, h: 1024 },
  { w: 1024, h: 768 },
  { w: 1280, h: 720 },
  { w: 1920, h: 1080 },
];

function boxes(w: number, h: number) {
  const phone = w <= MOBILE_MAX_WIDTH;
  const set = phone ? MOBILE_POSITIONS : POSITIONS;
  return set.map((p, i) => {
    const artW = stoneArtWidth(w) * p.scale * PLOT_CANVAS;
    const bw = Math.max(44, artW);
    const bh = Math.max(44, artW * STONE_ASPECT);
    const cx = (p.x / 100) * w;
    const cy = (p.y / 100) * h;
    return { i, l: cx - bw / 2, r: cx + bw / 2, t: cy - bh / 2, b: cy + bh / 2, bw, bh };
  });
}

describe('eight-slot reachability', () => {
  for (const { w, h } of VIEWPORTS) {
    describe(`${w}x${h}`, () => {
      const bs = boxes(w, h);
      it('every button is inside the viewport', () => {
        for (const b of bs) {
          expect(b.l, `slot ${b.i} left`).toBeGreaterThanOrEqual(0);
          expect(b.t, `slot ${b.i} top`).toBeGreaterThanOrEqual(0);
          expect(b.r, `slot ${b.i} right`).toBeLessThanOrEqual(w);
          expect(b.b, `slot ${b.i} bottom`).toBeLessThanOrEqual(h);
        }
      });
      it('every button is at least 44x44', () => {
        for (const b of bs) {
          expect(b.bw).toBeGreaterThanOrEqual(44);
          expect(b.bh).toBeGreaterThanOrEqual(44);
        }
      });
      it('no two buttons overlap', () => {
        for (const a of bs) {
          for (const b of bs) {
            if (a.i >= b.i) continue;
            const overlap = a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
            expect(overlap, `slots ${a.i} and ${b.i}`).toBe(false);
          }
        }
      });
      it('stays clear of the greeting/recorder column and the lit path', () => {
        for (const b of bs) {
          if (w <= MOBILE_MAX_WIDTH) {
            // phone: below the greeting, above the recorder
            expect(b.t, `slot ${b.i} top`).toBeGreaterThanOrEqual(0.28 * h);
            expect(b.b, `slot ${b.i} bottom`).toBeLessThanOrEqual(0.8 * h);
          } else {
            // wide: below the recorder column, left of the path
            expect(b.t, `slot ${b.i} top`).toBeGreaterThanOrEqual(0.38 * h);
            expect(b.r, `slot ${b.i} right`).toBeLessThanOrEqual(0.56 * w);
          }
        }
      });
      // The letter box now docks at the bottom center of the stage (desktop only).
      if (w > MOBILE_MAX_WIDTH) {
        it('stays clear of the bottom-docked letter box', () => {
          const boxTop = h - 0.18 * h; // roughly where .scene-left > .dream-recorder starts
          const boxLeft = 0.18 * w;
          const boxRight = 0.82 * w;
          for (const b of bs) {
            const clearsVertically = b.b <= boxTop;
            const clearsHorizontally = b.r <= boxLeft || b.l >= boxRight;
            expect(clearsVertically || clearsHorizontally, `slot ${b.i} vs letter box`).toBe(true);
          }
        });
      }
    });
  }
});
