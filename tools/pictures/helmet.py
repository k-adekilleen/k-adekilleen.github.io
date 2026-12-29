"""The warrior helmet, printed again from the original picture at the place and size it has today."""
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as N, optimize as O
from printing import two_inks
src = Image.open(sys.argv[1]).convert('RGB'); old = Image.open(sys.argv[2]).convert('RGBA')
rgb = np.asarray(src, np.float32) / 255; a = np.clip((1 - rgb.min(2) - .03) / .12, 0, 1)
a[N.binary_fill_holes(a > .5)] = 1
A = np.asarray(old.getchannel('A'), np.float32) / 255; S = N.binary_closing(np.pad(A > .3, 20), iterations=6)[20:-20, 20:-20]; S = N.binary_fill_holes(S)
F = 4; small = N.zoom(S.astype(np.float32), 1 / F, order=1)
yy, xx = np.mgrid[0:small.shape[0], 0:small.shape[1]] * float(F)
def score(p):
    s, tx, ty = p; m = N.map_coordinates(a, [(yy - ty) / s, (xx - tx) / s], order=1)
    lim = small.shape[1] * .74                # leave the tail out of the fit
    k = np.arange(small.shape[1]) < lim
    return np.abs(m - small)[:, k].mean()
ys, xs = np.where(S); hy, hx = np.where(a > .5); best = None
for s0 in np.linspace(3.0, 4.0, 9):
    r = O.minimize(score, [s0, xs.min() - hx.min() * s0, ys.min() - hy.min() * s0], method='Nelder-Mead', options=dict(xatol=.01, fatol=1e-5, initial_simplex=None))
    if best is None or r.fun < best.fun: best = r
print('fit', best.x, best.fun); s, tx, ty = best.x
W, H = 1400, 2100; k = 1.4
y, x = np.mgrid[0:H, 0:W] / k; co = [(y - ty) / s, (x - tx) / s]
lum = rgb @ np.array([.42, .48, .10], np.float32)
g = np.clip(N.map_coordinates(lum, co, order=3, mode='nearest'), 0, 1); m = np.clip(N.map_coordinates(a, co, order=3), 0, 1)
m = np.clip((N.gaussian_filter(m, 1.5) - .5) * 1.6 + .5, 0, 1)
keep = N.zoom(N.gaussian_filter(N.binary_dilation(S, iterations=5).astype(np.float32), 3), 1.4, order=1)[:H, :W]
m = m * np.clip((keep - .35) * 4, 0, 1)
red = np.clip(N.map_coordinates(rgb[..., 0] - rgb[..., 1] * 1.55, co, order=1) * 4, 0, 1) * N.gaussian_filter(m, 1)
for amt, sig in ((1.1, 3), (.7, 9), (.35, 30)): g = g + amt * (g - N.gaussian_filter(g, sig))
g = g + red * .55 * np.clip(g, 0, .5)
lo, hi = np.percentile(g[m > .5], [13, 96.5]); g = np.clip((g - lo) / (hi - lo), 0, 1)
tone = 1.02 - 1.04 * g ** .68
two_inks(np.clip(tone, .015, 1), m, np.ones_like(m), sys.argv[3])
