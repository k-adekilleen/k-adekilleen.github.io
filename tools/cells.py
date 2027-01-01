#!/usr/bin/env python3
"""Write each picture's text-character version into the pages that show it.

    python3 tools/cells.py

Every <img data-cells="..."> gets a small grid that main.js draws while the picture downloads.
Run it again after changing a picture. Needs numpy and Pillow.
"""
import glob, os, re
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ROWS = {'column': 76, 'helmet': 70, 'lighthouse': 80, 'ship': 34, 'satellite': 46, 'tank': 50, 'car': 32, 't38': 42}
DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'


def cells(path, rows):
    """'cols rows left top right bottom grid': one digit a cell, 8 steps of navy by 4 of silver."""
    a = np.asarray(Image.open(path).convert('RGBA'), float)
    H, W = a.shape[:2]
    cover = a[..., 3] / 255
    navy = np.clip((156 - a[..., 0]) / 136, 0, 1) * cover
    silver = cover - navy
    ys, xs = np.where(cover.max(1) > .2)[0], np.where(cover.max(0) > .2)[0]
    x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    cols = round((x1 - x0) / ((y1 - y0) / rows / 1.32))
    X, Y = np.linspace(x0, x1, cols + 1).astype(int), np.linspace(y0, y1, rows + 1).astype(int)
    grid = ''
    for j in range(rows):
        for i in range(cols):
            box = np.s_[Y[j]:Y[j + 1], X[i]:X[i + 1]]
            grid += DIGITS[round(navy[box].mean() * 7) * 4 + round(silver[box].mean() * 3)]
    grid = re.sub(r'0{3,}', lambda m: f'({len(m[0])})', grid)  # shorten runs of blank paper
    return f'{cols} {rows} {x0 / W:.4f} {y0 / H:.4f} {x1 / W:.4f} {y1 / H:.4f} {grid}'


for page in glob.glob(os.path.join(ROOT, '*.html')):
    html = open(page, encoding='utf-8').read()

    def fill(m):
        path = re.search(r'src="/([^"?]+)', m[0])[1]
        return re.sub(r'data-cells="[^"]*"', f'data-cells="{cells(os.path.join(ROOT, path), ROWS[os.path.splitext(os.path.basename(path))[0]])}"', m[0])

    new = re.sub(r'<img [^>]*data-cells="[^"]*"[^>]*>', fill, html)
    if new != html:
        open(page, 'w', encoding='utf-8').write(new)
        print(os.path.basename(page))
