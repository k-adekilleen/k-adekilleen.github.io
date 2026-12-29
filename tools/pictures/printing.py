"""Print a tone map in the site's two inks: silver dots under navy dots, with clean edges.
tone: 0 = bare paper, 1 = solid navy. mask: 0..1 coverage. fade: 0..1, how much ink survives (the soft base)."""
import numpy as np
from PIL import Image
from scipy import ndimage as N
NAVY, SILVER = (20, 28, 69), (156, 157, 160)

def screen(tone, cell, degrees, gain):
    S = 2; H, W = tone.shape; a = np.deg2rad(degrees); c, s = np.float32(np.cos(a)), np.float32(np.sin(a))
    y, x = np.mgrid[0:H * S, 0:W * S].astype(np.float32) / S
    u, v = (x * c + y * s) / cell, (-x * s + y * c) / cell
    r = np.hypot(u - np.round(u), v - np.round(v)); t = np.repeat(np.repeat(tone, S, 0), S, 1)
    d = np.clip((np.sqrt(t / np.pi) * gain - r) * cell * S + .5, 0, 1); d[t > .95] = 1; d[t < .015] = 0
    return d.reshape(H, S, W, S).mean((1, 3))

def two_inks(tone, mask, fade, out, cell=6.0, edge=True):
    tone = np.clip(tone, 0, 1).astype(np.float32); mask = mask.astype(np.float32); fade = fade.astype(np.float32)
    navy = screen(tone * fade, cell, 15, 1.14) * mask
    silver = screen(np.clip((tone * 1.9 + .06), 0, .97) * fade, cell * 1.05, 45, 1.2) * mask
    if edge:
        rim = np.clip(mask - N.minimum_filter(mask, size=3), 0, 1)
        navy = np.maximum(navy, rim * .8 * np.clip(fade * 1.6 - .6, 0, 1) * np.clip(tone * 2 + .35, 0, 1))
    k, a = np.round(navy * 7).astype(int), np.round(silver * 7).astype(int)
    pal, tr = [], []
    for K in range(8):
        for A in range(8):
            n, s = K / 7, A / 7 * (1 - K / 7); al = n + s
            pal += [round((i * n + j * s) / al) if al else 0 for i, j in zip(NAVY, SILVER)]; tr.append(round(al * 255))
    im = Image.fromarray((k * 8 + a).astype(np.uint8), 'P'); im.putpalette(pal)
    im.save(out, transparency=bytes(tr), optimize=True)
    Image.open(out).convert('RGBA').save(out.replace('.png', '.webp'), lossless=True, method=6)
