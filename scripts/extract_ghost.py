"""Cut the Guide Ghost (with its lantern) out of the reference painting.

Usage: python scripts/extract_ghost.py <reference-scene.png> <out.png>
Needs: opencv-python-headless, numpy.

Steps: threshold a rough mask, refine it with GrabCut, then repaint the edge pixels
with colors from inside the ghost so no dark sky color bleeds into the fringe.
"""
import sys
import cv2
import numpy as np

src, out = sys.argv[1], sys.argv[2]
img = cv2.imread(src)
h, w = img.shape[:2]
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
H, S, V = [hsv[:, :, i].astype(int) for i in range(3)]
b, g, r = [img[:, :, i].astype(int) for i in range(3)]
X = np.arange(w)[None, :]
Y = np.arange(h)[:, None]

RX0, RX1, RY0, RY1 = 1030, 1400, 245, 590  # region around the ghost
roi = (X >= RX0) & (X < RX1) & (Y >= RY0) & (Y < RY1)

# 1. rough body mask: pale, low-saturation pixels right of the lantern
body = ((V > 125) & (S < 110) & roi & (X > 1078)).astype(np.uint8) * 255
body = cv2.morphologyEx(body, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
n, lab, st, _ = cv2.connectedComponentsWithStats(body)
body = ((lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])) * 255).astype(np.uint8)

# 2. lantern: thresholds cannot tell it from its own glow, so its silhouette is outlined by hand
#    (measured on a 3x zoom of the reference, origin (1040, 405)): a polygon for the lantern
#    body plus a ring that hangs from the ghost's nub.
lant = np.zeros((h, w), np.uint8)
body_pts = [(158, 108), (185, 122), (215, 140), (228, 175), (236, 200), (234, 300), (226, 325),
            (236, 340), (232, 365), (160, 372), (88, 365), (84, 340), (94, 325), (86, 300),
            (84, 200), (92, 175), (105, 140), (133, 122)]
poly = np.array([(1040 + px / 3.0, 405 + py / 3.0) for px, py in body_pts], np.float32)
cv2.fillPoly(lant, [np.round(poly).astype(np.int32)], 255)
cv2.ellipse(lant, (1093, 433), (12, 13), 0, 0, 360, 255, 4)
lant = cv2.dilate(lant, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))  # a hair of the lantern's own glow

rough = cv2.bitwise_or(body, lant)

# 3. GrabCut inside the region
gc = np.full((h, w), cv2.GC_BGD, np.uint8)
k = lambda n_: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n_, n_))
sure_fg = cv2.erode(rough, k(13))
near = cv2.dilate(rough, k(21))
gc[roi & (near > 0)] = cv2.GC_PR_BGD
gc[roi & (rough > 0)] = cv2.GC_PR_FGD
gc[sure_fg > 0] = cv2.GC_FGD
gc[(lant > 0)] = cv2.GC_FGD  # lantern is sure foreground
bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
x, y, ww, hh = RX0, RY0, RX1 - RX0, RY1 - RY0
cv2.grabCut(img[y:y + hh, x:x + ww], gc[y:y + hh, x:x + ww], None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
mask = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

# 4. tidy: keep the main blob plus the lantern, fill holes (eyes), smooth the outline
mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, k(5))
n, lab, st, _ = cv2.connectedComponentsWithStats(mask)
big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
mask = ((lab == big) * 255).astype(np.uint8)
mask = cv2.bitwise_or(mask, lant)
# Around the lantern, GrabCut also grabs the lantern's glow haze. Keep only the lantern
# itself (slightly grown, for its ring and handle) and the pale body there.
lbox_big = (X < 1180) & (Y > 415) & (Y < 612)
keep = cv2.bitwise_or(body, lant)
mask[lbox_big] = keep[lbox_big]
# The lit grass below and left of the lantern is bright too. Cut it away geometrically:
# everything left of the lantern, and everything below it that lies left of the ghost's
# lower-left edge (the edge runs from about (1136, 447) down to (1190, 610)).
cut = np.zeros((h, w), np.uint8)
cv2.fillPoly(cut, [np.array([(1040, 529), (1167, 529), (1182, 560), (1192, 612), (1040, 612)], np.int32)], 255)
cut[(Y > 415) & (X < 1057)] = 255
mask[cut > 0] = 0
# Beside the lantern, keep only the lantern itself.
side = (X < 1108) & (Y >= 445) & (Y < 529)
mask[side] = lant[side]
# Between the lantern and the ghost's lower-left edge there is lit haze. For each row, find
# where the pale body really starts (a run of bright pixels) and clear everything before it.
pale = (V > 150) & (S < 110)
for yy in range(446, 530):
    row = pale[yy, 1122:1230]
    run = 0
    start = None
    for i, v in enumerate(row):
        run = run + 1 if v else 0
        if run >= 6:
            start = i - 5
            break
    if start is not None:
        mask[yy, 1122:1122 + max(start - 1, 0)] = 0
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, k(7))
n, lab, st, _ = cv2.connectedComponentsWithStats(mask)
big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
mask = ((lab == big) * 255).astype(np.uint8)
ff = mask.copy()
cv2.floodFill(ff, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 255)
holes = cv2.bitwise_not(ff)
holes[(Y > 416) & (Y < 450) & (X > 1076) & (X < 1110)] = 0  # keep the lantern ring open
mask = mask | holes
mask = cv2.erode(mask, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(mask)  # drop stray specks
mask = ((lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])) * 255).astype(np.uint8)

# 5. de-fringe: outside a 4px-eroded core, repaint colors from inside the ghost
core = cv2.erode(mask, k(9))
clean = cv2.inpaint(img, cv2.bitwise_not(core), 4, cv2.INPAINT_TELEA)
alpha = cv2.GaussianBlur(mask, (0, 0), 1.1)

ys, xs = np.where(alpha > 8)
y0, y1, x0, x1 = ys.min() - 4, ys.max() + 4, xs.min() - 4, xs.max() + 4
rgba = np.dstack([clean, alpha])[y0:y1, x0:x1]
cv2.imwrite(out, rgba)
print(rgba.shape)
