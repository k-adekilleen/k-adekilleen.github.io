"""The Lighthouse of Alexandria, drawn from geometry at the place and size of the first print.
Units are the old 1000 x 1500 picture. Two faces: the left one lit, the right one in shade."""
import sys, numpy as np
from scipy import ndimage as N
from printing import two_inks
K = 2.8; W, H = 2800, 4200
y, x = np.mgrid[0:H, 0:W].astype(np.float32); x = (x + .5) / K; y = (y + .5) / K
tone = np.zeros((H, W), np.float32); mask = np.zeros((H, W), bool)
rng = np.random.default_rng(7)
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
noise = lambda s: N.zoom(rng.normal(size=(H // s + 2, W // s + 2)), s, order=1)[:H, :W].astype(np.float32)
rough = .5 * noise(12) + .5 * noise(36)
hsh = lambda a, b: (np.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1
def paint(m, t): tone[m] = np.broadcast_to(t, tone.shape)[m]; mask[m] = True

def masonry(u, v, wide, high):
    """0..1 block coordinates to a stone texture: each block its own tone, dark joints."""
    row = np.floor(v / high); c = u / wide + .5 * (row % 2); col = np.floor(c)
    fu, fv = (c - col) * wide, v - row * high
    joint = np.maximum(np.exp(-(np.minimum(fu, wide - fu) / .9) ** 2), np.exp(-(np.minimum(fv, high - fv) / .9) ** 2))
    return (hsh(col, row) - .5) * .15 + .2 * joint

def tier(y0, y1, l0, e0, r0, l1, e1, r1, wide, high, lit=.27, dark=.93, rise=.0):
    """A block with two visible faces; l, e, r are the left side, the near corner and the right side, at top and base."""
    k = (y - y0) / (y1 - y0); L, E, R = l0 + (l1 - l0) * k, e0 + (e1 - e0) * k, r0 + (r1 - r0) * k
    left = (x >= L) & (x < E) & (y >= y0) & (y < y1); right = (x >= E) & (x < R) & (y >= y0) & (y < y1)
    ul, ur = (x - L) / (E - L), (x - E) / (R - E)
    paint(left, lit + .16 * k + .10 * ul + masonry(ul * (e0 - l0), y - y0, wide, high) + .035 * rough + .34 * np.exp(-((y - y0) / 13) ** 2))
    paint(right, dark - .05 * ur + .55 * masonry(ur * (r0 - e0) * 1.5, y - y0, wide, high) - .04 + .03 * rough)
    return ul, ur, left, right

def window(ul, ur, left, right, cl, cy, w, h, onright=False):
    u = ur if onright else ul; face = right if onright else left
    span = 1.0; du = np.abs(u - cl) / w; dy = y - cy
    arch = (du < 1) & (dy < h) & (dy > -h * .45 - np.sqrt(np.clip(1 - du * du, 0, 1)) * h * .5)
    frame = (du < 1.38) & (dy < h * 1.16) & (dy > -h * .5 - np.sqrt(np.clip(1.9 - du * du, 0, 2)) * h * .5)
    paint(face & frame & ~arch, .74 if onright else .10)
    paint(face & arch, 1.0)

def cornice(y0, y1, l, e, r, teeth):
    d = y1 - y0
    for a, b, grow, tl, tr in [(0, .30, 1.0, .08, .80), (.30, .58, .88, .42, .97), (.58, 1, .72, .26, .9)]:
        g = 1 - grow; ll, rr = l + g * 40, r - g * 34
        m = (y >= y0 + a * d) & (y < y0 + b * d)
        t = np.where(x < e, tl, tr) + .02 * rough
        if a > .5: t = np.where((np.floor((x - e) / teeth) % 2 == 0), t, np.where(x < e, .85, 1))      # dentils
        paint(m & (x >= ll) & (x < rr), t)

# steps at the base
for y0, y1, l, e, r in [(1264, 1296, 242, 589, 770), (1290, 1345, 214, 588, 790), (1340, 1420, 184, 587, 818)]:
    m = (y >= y0) & (y < y1) & (x >= l) & (x < r)
    paint(m, np.where(x < e, .20, .80) + masonry(x - l, y - y0, 46, 27) * .8 + np.where(y < y0 + 5, -.16, 0) + .03 * rough)
# lower tower
A = tier(622, 1266, 291, 582, 712, 262, 589, 754, 34, 17.5, lit=.2)
for cy in (742, 868, 1002, 1130):
    for c in (.42, .70): window(*A, c, cy, .040, 25)
    for c in (.52,): window(*A, c, cy, .085, 25, True)
cornice(596, 648, 252, 584, 750, 10)
# middle tower
B = tier(378, 598, 384, 516, 624, 368, 514, 638, 25, 14, lit=.1)
for cy in (452, 530):
    for c in (.24, .70): window(*B, c, cy, .085, 21)
    window(*B, .5, cy, .11, 21, True)
cornice(352, 388, 350, 517, 648, 7)
# round lantern: columns around a dark room
def drum(y0, y1, cx, r0, r1, f):
    k = (y - y0) / (y1 - y0); r = r0 + (r1 - r0) * k; u = (x - cx) / r; m = (np.abs(u) < 1) & (y >= y0) & (y < y1)
    th = np.arcsin(np.clip(u, -1, 1)); paint(m, f(th, u, k))
sun = lambda th: 1.0 - 1.02 * np.clip(np.cos(th + .62), 0, 1)
drum(244, 354, 502, 72, 74, lambda th, u, k: np.where(np.abs(((th / .52 + .5) % 1) - .5) < .27, sun(th) + .12 + .55 * np.abs(((th / .52 + .5) % 1) - .5) * 2, .96) + .02 * rough)
drum(334, 354, 502, 80, 82, lambda th, u, k: sun(th) + .08 + np.where(k < .2, -.1, .1))
drum(228, 248, 503, 84, 80, lambda th, u, k: sun(th) + np.where(k > .6, .4, .02))
# dome
yy = np.clip((230 - y) / 80, 0, 1); r = 78 * (1 - yy ** 1.7) ** .62 + 5
u = (x - 503) / r; m = (np.abs(u) < 1) & (y >= 150) & (y < 230); th = np.arcsin(np.clip(u, -1, 1))
rib = np.exp(-((np.abs(((th / .39) % 1) - .5) - .5) / .07) ** 2)
paint(m, sun(th) * (.92) + .05 - .06 * yy + .22 * rib + .12 * smooth(.2, 1, u))
# finial and the figure on top: a draped figure holding a staff
dist = lambda ax, ay, bx, by: (lambda t: np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))(np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1))
fig = np.zeros_like(mask)
for ax, ay, bx, by, wa, wb in [(503, 154, 503, 144, 13, 11), (503, 144, 503, 139, 8, 8), (497, 138, 500, 98, 9, 8), (508, 138, 505, 98, 7, 9), (502, 100, 503, 74, 10.5, 10), (512, 78, 526, 58, 4, 3.2), (493, 78, 486, 100, 4.2, 3.6), (503, 72, 503, 66, 4, 4)]:
    t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
    fig |= dist(ax, ay, bx, by) < wa + (wb - wa) * t
fig |= np.hypot((x - 503) / .88, y - 58) < 9.2
staff = dist(526, 30, 526, 140) < 1.7
paint(fig, .34 + .62 * smooth(490, 514, x) + .16 * np.sin(x * 1.1 + y * .05)); paint(staff, .95)
paint(np.hypot(x - 526, y - 32) < 4.2, .9)

tone = np.clip(tone, .015, 1); fade = 1 - smooth(1170, 1408, y)
half2 = lambda a: a.reshape(H // 2, 2, W // 2, 2).mean((1, 3))
two_inks(half2(tone), half2(mask.astype(np.float32)), half2(fade), sys.argv[1])
