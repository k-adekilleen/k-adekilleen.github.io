#!/usr/bin/env python3
"""Print a photo as navy halftone dots on a transparent background, to match the site.

    python3 tools/halftone.py photo.jpg out.png [--cutout] [--width 1400] [--gamma .7] [--lift .08]

Lower gamma or higher lift makes the picture lighter. Needs numpy and Pillow, plus rembg for --cutout.
"""
import argparse

import numpy as np
from PIL import Image, ImageOps

INK, CELL, ANGLE = (28, 40, 104), 6.2, 15


def halftone(gray, mask, width, gamma, lift):
    height, s = round(gray.height * width / gray.width), 2
    light = np.asarray(gray.resize((width, height), Image.LANCZOS), float) / 255
    alpha = np.asarray(mask.resize((width, height), Image.LANCZOS), float) / 255
    lo, hi = np.percentile(light[alpha > .5], [2, 98])
    light = lift + (1 - lift) * np.clip((light - lo) / (hi - lo), 0, 1) ** gamma
    ink = (1 - light) * alpha
    c, d = np.cos(np.deg2rad(ANGLE)), np.sin(np.deg2rad(ANGLE))
    y, x = np.mgrid[0:height * s, 0:width * s] / s
    u, v = (x * c + y * d) / CELL, (-x * d + y * c) / CELL
    cu, cv = np.round(u), np.round(v)  # nearest dot center
    col = np.clip(np.round((cu * c - cv * d) * CELL).astype(int), 0, width - 1)
    row = np.clip(np.round((cu * d + cv * c) * CELL).astype(int), 0, height - 1)
    tone = ink[row, col]
    dots = np.clip((np.sqrt(tone / np.pi) * 1.08 - np.hypot(u - cu, v - cv)) * CELL * s + .5, 0, 1)
    dots[tone < .035] = 0
    return np.round(dots.reshape(height, s, width, s).mean((1, 3)) * 15).astype(np.uint8)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('photo')
    ap.add_argument('out')
    ap.add_argument('--cutout', action='store_true')
    ap.add_argument('--width', type=int, default=1400)
    ap.add_argument('--gamma', type=float, default=.7)
    ap.add_argument('--lift', type=float, default=.08)
    a = ap.parse_args()
    photo = Image.open(a.photo).convert('RGB')
    mask = Image.new('L', photo.size, 255)
    if a.cutout:
        from rembg import new_session, remove
        mask = remove(photo, session=new_session('isnet-general-use'), only_mask=True)
        mask = mask.point(lambda v: 0 if v < 80 else min(255, int((v - 80) * 1.6)))
    box = mask.getbbox()
    levels = halftone(ImageOps.autocontrast(photo.convert('L').crop(box)), mask.crop(box), a.width, a.gamma, a.lift)
    out = Image.fromarray(levels, 'P')
    out.putpalette(list(INK) * 16)
    out.save(a.out, transparency=bytes(i * 17 for i in range(16)), bits=4, optimize=True)
