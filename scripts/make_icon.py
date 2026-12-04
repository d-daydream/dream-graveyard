"""Build the site icon from a painted square-ish image (ghost on the night scene).

usage: make_icon.py <source.png> <out_dir>
"""
import sys
from PIL import Image, ImageDraw

SRC, OUT_DIR = sys.argv[1], sys.argv[2]
S = 512

img = Image.open(SRC).convert("RGBA")
side = min(img.size)
left, top = (img.width - side) // 2, (img.height - side) // 2
img = img.crop((left, top, left + side, top + side)).resize((S, S), Image.LANCZOS)

mask = Image.new("L", (S * 4, S * 4), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, S * 4 - 1, S * 4 - 1), radius=112 * 4, fill=255)
img.putalpha(mask.resize((S, S), Image.LANCZOS))

for name, size in [("favicon.png", 64), ("apple-touch-icon.png", 180), ("icon-512.png", 512)]:
    img.resize((size, size), Image.LANCZOS).save(f"{OUT_DIR}/{name}")
