"""Cut the 3x2 ghost sheets (white background) into transparent per-ghost PNGs.

usage: split_ghosts.py <sheet.png> <out_dir> <prefix>
"""
import sys
import cv2
import numpy as np

src, out_dir, prefix = sys.argv[1], sys.argv[2], sys.argv[3]
raw = cv2.imread(src, cv2.IMREAD_UNCHANGED)
h, w = raw.shape[:2]
has_alpha = raw.ndim == 3 and raw.shape[2] == 4 and (raw[..., 3] < 10).mean() > 0.05
img = raw[..., :3].copy()

# Background = near-white pixels connected to the border.
near_white = (raw[..., 3] < 10).astype(np.uint8) if has_alpha else (img.min(axis=2) > 244).astype(np.uint8)
flood = near_white.copy()
mask = np.zeros((h + 2, w + 2), np.uint8)
bg = np.zeros((h, w), np.uint8)
for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
    m = np.zeros((h + 2, w + 2), np.uint8)
    f = flood.copy()
    cv2.floodFill(f, m, seed, 2)
    bg |= (f == 2).astype(np.uint8)
# also remove white gaps between sheet cells that are not reachable from corners
bg |= near_white & (cv2.morphologyEx(near_white, cv2.MORPH_OPEN, np.ones((25, 25), np.uint8)))

fg = (1 - bg).astype(np.uint8) * 255
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, labels, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
comps = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 4000]
# merge components by 3x2 grid cell (flower stem, lantern etc. stay with their ghost)
cells = {}
for i in comps:
    cx = stats[i, 0] + stats[i, 2] / 2
    cy = stats[i, 1] + stats[i, 3] / 2
    key = (int(cy / (h / 2)), int(cx / (w / 3)))
    cells.setdefault(key, []).append(i)

# soft alpha: feather the hard mask a little
for idx, key in enumerate(sorted(cells), start=1):
    sel = np.isin(labels, cells[key]).astype(np.uint8)
    if has_alpha:
        # the sheet is already transparent: keep its own soft edge
        m = raw[..., 3] * cv2.dilate(sel, np.ones((5, 5), np.uint8))
    else:
        m = cv2.GaussianBlur(sel * 255, (0, 0), 1.0)
        # pull the edge in a hair so no white fringe remains
        m = cv2.erode(m, np.ones((2, 2), np.uint8))
    rgba = np.dstack([img, m])
    ys, xs = np.where(m > 8)
    pad = 6
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad, h)
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad, w)
    cv2.imwrite(f"{out_dir}/{prefix}-{idx}.png", rgba[y0:y1, x0:x1])
    print(prefix, idx, key, (x1 - x0, y1 - y0))
