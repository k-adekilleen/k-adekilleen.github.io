"""The Doric column, drawn from geometry so its edges and flutes stay sharp."""
import sys, numpy as np
from scipy import ndimage as N
from printing import two_inks
K = 1.4 * 2                                   # print pixels per unit (units: the old 1000 x 1500 picture), drawn at double size
W, H = 2800, 4200
y, x = np.mgrid[0:H, 0:W].astype(np.float32); x = (x + .5) / K; y = (y + .5) / K
cx = 501.
tone = np.zeros((H, W), np.float32); mask = np.zeros((H, W), bool)
def light(nx, ny, nz):
    l = np.array([-.62, -.42, .66]); l /= np.linalg.norm(l)
    return np.clip(nx * l[0] + ny * l[1] + nz * l[2], 0, 1)
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
# shaft
top, bottom = 318, 1500
half = 204 + 33 * np.clip((y - top) / (bottom - top), 0, 1) ** 1.15
u = (x - cx) / half; m = (np.abs(u) < 1) & (y >= top)
th = np.arcsin(np.clip(u, -1, 1)); n = 20; q = th * n / (2 * np.pi) + .5; p = (q - np.floor(q)) * 2 - 1       # -1..1 across a flute
end = smooth(top + 2, top + 30, y + 10 * p * p)                    # flutes close in a round arch under the neck
na = th - p * .95 * end
lit = light(np.sin(na), 0 * na, np.cos(na))
shade = np.clip(1 - np.abs(p), 0, 1)
shadow = smooth(-.55, .75, p * -1) * end * .0
t = 1.02 - 1.22 * lit ** 1.05
t += .16 * smooth(.1, 1.1, u) + .10 * end * (1 - p * p) - .22 * end * np.exp(-((np.abs(p) - 1) / .07) ** 2) * (u < .55)
t += .35 * np.exp(-((y - top) / 14) ** 2)                         # shadow under the capital
tone[m] = t[m]; mask |= m
# necking rings
for y0, y1, w, d in [(296, 303, 210, .75), (303, 310, 213, .28), (310, 318, 208, .8)]:
    uu = (x - cx) / w; mm = (np.abs(uu) < 1) & (y >= y0) & (y < y1); a = np.arcsin(np.clip(uu, -1, 1))
    tone[mm] = (d * .55 + .55 * (1 - light(np.sin(a), 0 * a, np.cos(a))))[mm]; mask |= mm
# echinus: a rounded cushion
v = np.clip((y - 206) / (296 - 206), 0, 1); r = 210 + 64 * (1 - v ** 1.15) ** .92
uu = (x - cx) / r; mm = (np.abs(uu) < 1) & (y >= 206) & (y < 296); a = np.arcsin(np.clip(uu, -1, 1)); ny = .25 + .5 * (1 - v)
nl = np.sqrt(1 + ny ** 2); e = 1.08 - 1.3 * light(np.sin(a) / nl, -.1 / nl, np.cos(a) / nl)
e = e + .55 * np.exp(-((y - 206) / 11) ** 2) + .14 * smooth(.2, 1, uu)
tone[mm] = e[mm]; mask |= mm
# abacus: a square slab
mm = (np.abs(x - cx) < 299) & (y >= 152) & (y < 206)
s = .50 + .34 * smooth(-1, 1, (x - cx) / 299) + .06 * np.sin(x * .05) * np.sin(x * .021 + 1)
s = np.where(y < 159, .16 + .25 * smooth(-1, 1, (x - cx) / 299), s); s = np.where(y > 199, .95, s)
tone[mm] = s[mm]; mask |= mm
rng = np.random.default_rng(4); grain = N.zoom(rng.normal(size=(H // 14, W // 14)), 14.3, order=1)[:H, :W]
vein = N.gaussian_filter(rng.normal(size=(H // 4, W // 4)), (14, 2)); vein = N.zoom(vein / vein.std(), 4, order=1)[:H, :W]
tone = np.clip(tone + .015 * grain + .02 * vein, .015, 1)
fade = 1 - smooth(860, 1452, y)
half2 = lambda a: a.reshape(H // 2, 2, W // 2, 2).mean((1, 3))
two_inks(half2(tone), half2(mask.astype(np.float32)), half2(fade), sys.argv[1])
