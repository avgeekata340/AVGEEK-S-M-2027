"""People for the airfield and the ship: one body, many outfits.

The figure is modelled as distance fields (metres, y up, facing -z), meshed per
piece of clothing and thinned out; every piece keeps smooth normals from the
field itself. Output: konya/insan.bin (see src/insan.js for the reader).
"""
import json, struct, sys, gzip, os
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs

H = .0085
A = lambda *v: np.array(v, float)

def cone(p, a, b, r1, r2):
    a, b = A(*a), A(*b); d = b - a; h = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - h[..., None] * d, axis=-1) - (r1 + (r2 - r1) * h)
def ell(p, c, r, tilt=0):
    q = p - A(*c)
    if tilt:
        s, k = np.sin(tilt), np.cos(tilt); q = np.stack([q[..., 0], q[..., 1] * k - q[..., 2] * s, q[..., 1] * s + q[..., 2] * k], -1)
    r = A(*r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def box(p, c, b, r, rot=None):
    q = p - A(*c)
    if rot is not None: q = q @ rot
    q = np.abs(q) - (A(*b) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def join(k, *d):
    m = d[0]
    for e in d[1:]:
        h = np.maximum(k - np.abs(m - e), 0) / k; m = np.minimum(m, e) - h * h * k / 4
    return m
def cut(a, b, k=.01):
    h = np.maximum(k - np.abs(-a - b), 0) / k; return np.maximum(a, -b) + h * h * k / 4
def noise(p, f, seed):
    r = np.random.RandomState(seed); s = 0
    for i in range(7):
        w = r.normal(size=3); w = w / np.linalg.norm(w) * f * (.6 + .9 * r.rand()); s = s + np.sin(p @ w + r.rand() * 6.3)
    return s / 7

J = dict(hip=(.095, .94, .0), knee=(.108, .505, -.012), ankle=(.115, .095, .018), sh=(.178, 1.425, .012), el=(.302, 1.165, .03), wr=(.392, .935, -.012))
S = lambda j, s: (J[j][0] * s, J[j][1], J[j][2])
mix = lambda a, b, t: tuple(np.array(a) * (1 - t) + np.array(b) * t)

def torso(p, g=0.):
    return join(.07, ell(p, (0, 1.30, .004), (.168 + g, .2 + g, .112 + g)), ell(p, (0, 1.10, -.006), (.146 + g, .16 + g, .108 + g)), ell(p, (0, .97, .008), (.166 + g, .115 + g, .118 + g)),
                cone(p, (-.135, 1.425, .012), (.135, 1.425, .012), .062 + g, .062 + g), ell(p, (0, 1.45, .018), (.1 + g, .07 + g, .07 + g)))
def folds(p, at, r, amp, seed, f=95):
    d = np.linalg.norm((p - A(*at)) / A(*r), axis=-1); return amp * np.exp(-d * d) * noise(p * A(.5, 1.5, .5), f, seed)
def suit(p):
    d = torso(p)
    for s in (-1, 1):
        sh, el, wr, hi, kn, an = (S(j, s) for j in ('sh', 'el', 'wr', 'hip', 'knee', 'ankle'))
        arm = join(.03, cone(p, sh, el, .066, .054), cone(p, el, mix(el, wr, .93), .053, .041))
        cuff = cone(p, mix(el, wr, .86), mix(el, wr, .95), .043, .043)
        leg = join(.04, cone(p, (hi[0], .93, .004), kn, .095, .069), cone(p, kn, mix(kn, an, .72), .068, .064), cone(p, mix(kn, an, .5), mix(kn, an, .8), .066, .069))
        pocket = box(p, (s * .192, .70, .005), (.016, .085, .062), .012); chest = box(p, (s * .083, 1.315, -.097), (.045, .048, .009), .008)
        d = join(.045, d, leg); d = join(.05, d, join(.008, arm, cuff)); d = join(.012, d, pocket); d = join(.01, d, chest)
        d = d + folds(p, el, (.09, .1, .09), .0085, 3 + s) + folds(p, kn, (.11, .13, .11), .009, 8 + s) + folds(p, (s * .1, .27, 0), (.1, .1, .1), .009, 12 + s, 80) + folds(p, (s * .14, 1.36, 0), (.08, .1, .12), .006, 15 + s) + folds(p, (s * .08, .9, -.05), (.12, .1, .1), .006, 25 + s)
    belt = np.abs(p[..., 1] - 1.035) - .021
    d = d + folds(p, (0, 1.12, 0), (.2, .09, .2), .006, 21) + .0018 * noise(p, 60, 5)
    collar = np.maximum(np.abs(np.linalg.norm((p[..., [0, 2]] - A(0, .012)) / A(1, 1.04), axis=-1) - .071) - .007, np.abs(p[..., 1] - 1.512 + .25 * (p[..., 2] - .01)) - .024)
    d = join(.012, d, collar); d = np.where(belt < 0, d - .005 * np.clip(-belt / .006, 0, 1), d)
    return cut(d, np.maximum(np.linalg.norm(p[..., [0, 2]] - A(0, .012), axis=-1) - .062, 1.44 - p[..., 1]))
def vest(p):
    d = torso(p, .019) + .0025 * noise(p, 42, 31); shell = np.abs(d) - .005
    shell = np.maximum(shell, np.maximum(.985 - p[..., 1], p[..., 1] - 1.52))
    for s in (-1, 1): shell = cut(shell, cone(p, (s * .215, 1.40, .012), (s * .32, 1.36, .012), .092, .12), .008)
    neck = np.maximum(np.abs(p[..., 0]) - .055 - np.clip((p[..., 1] - 1.33) * .28, 0, .06), 1.33 - p[..., 1] + np.abs(p[..., 0]) * 1.2)
    shell = cut(shell, np.maximum(neck, p[..., 2] - .0), .006); shell = cut(shell, np.linalg.norm(p[..., [0, 2]] - A(0, .015), axis=-1) - .095 + np.clip(1.47 - p[..., 1], 0, 1) * 5, .006)
    return cut(shell, np.maximum(np.abs(p[..., 0]) - .0035, p[..., 2]), .003)
def head(p):
    c = (0, 1.668, .012)
    d = join(.045, ell(p, c, (.077, .1, .097)), ell(p, (0, 1.612, -.028), (.056, .072, .062)), ell(p, (0, 1.573, -.062), (.03, .023, .025)))
    d = join(.03, d, cone(p, (0, 1.44, .025), (0, 1.58, .02), .058, .055))
    d = join(.018, d, cone(p, (-.036, 1.683, -.074), (.036, 1.683, -.074), .0135, .0135))  # brow
    for s in (-1, 1):
        d = cut(d, ell(p, (s * .0315, 1.660, -.096), (.021, .0135, .022)), .022)
        d = join(.02, d, ell(p, (s * .046, 1.626, -.062), (.021, .022, .022)))  # cheek
        ear = cut(ell(p, (s * .079, 1.652, .016), (.0085, .031, .0185), .25), ell(p, (s * .088, 1.654, .012), (.006, .019, .01), .25), .006); d = join(.008, d, ear)
        d = join(.007, d, ell(p, (s * .0095, 1.619, -.104), (.0075, .0065, .009)))  # wings of the nose
        lid = ell(p, (s * .0315, 1.6675, -.083), (.0175, .0045, .012)); d = join(.007, d, lid)
    d = join(.012, d, cone(p, (0, 1.668, -.087), (0, 1.624, -.111), .0075, .0095)); d = join(.007, d, ell(p, (0, 1.6195, -.111), (.0095, .0085, .0095)))
    d = join(.008, d, ell(p, (0, 1.5985, -.0885), (.022, .0055, .009))); d = join(.008, d, ell(p, (0, 1.5885, -.0865), (.019, .0062, .009)))
    d = cut(d, ell(p, (0, 1.5935, -.0985), (.0225, .0016, .012)), .004)
    return d
def hand(p, s):
    el, wr = A(*S('el', s)), A(*S('wr', s)); u = (wr - el) / np.linalg.norm(wr - el)  # towards the fingers
    f = A(0, 0, -1.); n = np.cross(u, f); n /= np.linalg.norm(n); f = np.cross(n, u); R = np.stack([f, u, n], 1)
    at = lambda a, b, c: tuple(wr + f * a + u * b + n * c)
    d = join(.02, cone(p, tuple(wr - u * .03), at(0, .03, 0), .0275, .028), box(p, at(.0, .055, 0), (.040, .040, .0165), .0155, R))
    for i, (o, l) in enumerate(((.031, .068), (.0105, .078), (-.0105, .073), (-.031, .058))):
        q = [at(o, .086, 0), at(o * 1.04, .086 + l * .52, -.006 * s), at(o * 1.05, .086 + l, -.022 * s)]
        d = join(.007, d, join(.004, cone(p, q[0], q[1], .0103, .0096), cone(p, q[1], q[2], .0096, .008)))
    return join(.014, d, join(.006, cone(p, at(.03, .025, 0), at(.058, .058, -.012 * s), .0145, .0125), cone(p, at(.058, .058, -.012 * s), at(.064, .092, -.016 * s), .0118, .0095)))
hands = lambda p: np.minimum(hand(p, 1), hand(p, -1))
def boots(p):
    m = None
    for s in (-1, 1):
        x = s * .12
        d = join(.035, cone(p, (s * .114, .27, .018), (s * .115, .09, .022), .058, .049), ell(p, (x, .062, -.045), (.045, .046, .115)), ell(p, (x, .055, -.1), (.049, .04, .072)), ell(p, (x, .055, .05), (.039, .05, .042)))
        d = np.maximum(d, .012 - p[..., 1]); sole = np.maximum(join(.03, ell(p, (x, .016, -.085), (.053, .09, .098)), ell(p, (x, .016, .035), (.043, .09, .063))), np.abs(p[..., 1] - .015) - .015)
        d = join(.006, d, sole) + .0016 * np.sin(p[..., 1] * 260) * np.exp(-((p[..., 1] - .14) / .05) ** 2) * (p[..., 2] < -.02)
        m = d if m is None else np.minimum(m, d)
    return m
def eyes(p): return np.minimum(ell(p, (.0315, 1.660, -.0725), (.0128,) * 3), ell(p, (-.0315, 1.660, -.0725), (.0128,) * 3))
def hair(p):
    d = ell(p, (0, 1.671, .017), (.0815, .103, .1)) + .0012 * noise(p, 260, 4); face = np.maximum(p[..., 2] - .002 + (p[..., 1] - 1.70) * -.9, 0)
    low = 1.605 - p[..., 1] + 0 * face; line = np.maximum(-p[..., 2] - .012 + np.clip(1.728 - p[..., 1], -.02, 1) * .85 - .045, -1)
    d = np.maximum(d, low); d = np.maximum(d, np.where(p[..., 1] < 1.728, -(p[..., 2] - .012 + np.clip((p[..., 1] - 1.66) * -.2, -.02, .02)), -1))
    return cut(d, ell(p, (0, 1.65, .012), (.0755, .095, .094)), .004)
def cap(p):
    d = np.maximum(np.abs(ell(p, (0, 1.692, .014), (.0885, .087, .108))) - .004, 1.692 - p[..., 1] + .12 * (p[..., 2]))
    brim = np.maximum(np.abs(p[..., 1] - 1.699 + (np.abs(p[..., 0]) ** 2) * 2.6 - (p[..., 2] + .09) * .22) - .0032, np.linalg.norm((p[..., [0, 2]] - A(0, -.085)) / A(.078, .088), axis=-1) * .08 - .08)
    brim = np.maximum(brim, p[..., 2] + .078); button = ell(p, (0, 1.781, .014), (.008, .005, .008)); band = np.maximum(np.abs(ell(p, (0, 1.692, .014), (.0895, .088, .109))) - .005, np.abs(p[..., 1] - 1.702 - .12 * p[..., 2]) - .010)
    return join(.006, d, brim, button, band)
def muffs(p):
    m = None
    for s in (-1, 1):
        d = join(.008, ell(p, (s * .098, 1.652, .014), (.022, .041, .033)), ell(p, (s * .084, 1.652, .014), (.013, .046, .038))); m = d if m is None else np.minimum(m, d)
    q = p - A(0, 1.68, .018); r = np.sqrt((q[..., 0] / 1.0) ** 2 + (q[..., 1] / 1.10) ** 2); band = np.maximum(np.maximum(np.abs(r - .1035) - .0045, np.abs(q[..., 2]) - .012), -q[..., 1] - .01)
    mic = join(.004, cone(p, (-.098, 1.632, -.01), (-.07, 1.585, -.085), .0032, .0032), cone(p, (-.07, 1.585, -.085), (-.03, 1.583, -.112), .0032, .0032), ell(p, (-.026, 1.584, -.113), (.013, .009, .009)))
    return np.minimum(np.minimum(m, band), mic)
def helmet(p):  # the padded deck helmet with its hard shells
    d = np.abs(ell(p, (0, 1.682, .017), (.099, .108, .119))) - .008
    d = np.maximum(d, np.where(p[..., 2] < -.012, 1.703 - p[..., 1], 1.59 - p[..., 1])); d = join(.012, d, box(p, (0, 1.788, .02), (.045, .012, .078), .012))
    for s in (-1, 1): d = join(.01, d, ell(p, (s * .103, 1.647, .012), (.024, .046, .039)))
    strap = np.maximum(np.abs(np.linalg.norm((p[..., [0, 1]] - A(0, 1.655)) / A(1, 1.22), axis=-1) - .079) - .004, np.maximum(np.abs(p[..., 2] + .012) - .009, p[..., 1] - 1.64))
    return np.minimum(d, strap)
def goggles(p):
    d = join(.012, ell(p, (.031, 1.662, -.092), (.039, .027, .026)), ell(p, (-.031, 1.662, -.092), (.039, .027, .026))); d = cut(d, ell(p, (0, 1.665, .012), (.073, .11, .096)), .004)
    return d
def frame(p):  # goggle frame and elastic
    g = join(.012, ell(p, (.031, 1.662, -.089), (.044, .032, .024)), ell(p, (-.031, 1.662, -.089), (.044, .032, .024))); g = np.maximum(g, -p[..., 2] - .099)
    strap = np.maximum(np.abs(ell(p, (0, 1.664, .014), (.102, .125, .125))) - .0025, np.maximum(np.abs(p[..., 1] - 1.668) - .012, -p[..., 2] - .075))
    return cut(g, ell(p, (0, 1.665, .012), (.073, .11, .096)), .004)
def wand(p):
    m = None
    for s in (-1, 1):
        el, wr = A(*S('el', s)), A(*S('wr', s)); u = (wr - el) / np.linalg.norm(wr - el); f = A(0, 0, -1.); f = f - u * (f @ u); f /= np.linalg.norm(f); c = wr + u * .075 - A(s, 0, 0) * .006
        d = join(.004, cone(p, tuple(c - f * .06), tuple(c + f * .06), .0165, .0165), cone(p, tuple(c + f * .07), tuple(c + f * .075), .023, .024)); m = d if m is None else np.minimum(m, d)
    return m
def glowtip(p):
    m = None
    for s in (-1, 1):
        el, wr = A(*S('el', s)), A(*S('wr', s)); u = (wr - el) / np.linalg.norm(wr - el); f = A(0, 0, -1.); f = f - u * (f @ u); f /= np.linalg.norm(f); c = wr + u * .075 - A(s, 0, 0) * .006
        d = cone(p, tuple(c + f * .08), tuple(c + f * .34), .0205, .0165); m = d if m is None else np.minimum(m, d)
    return m

# name, field, box, finest step, triangles near, triangles far
B = ((-.52, 0, -.24), (.52, 1.84, .22)); Hd = ((-.14, 1.42, -.2), (.14, 1.82, .17))
PIECES = [('suit', suit, ((-.45, .13, -.2), (.45, 1.57, .2)), .008, 3400, 620), ('vest', vest, ((-.25, .95, -.18), (.25, 1.56, .19)), .0045, 1300, 200), ('head', head, ((-.1, 1.42, -.14), (.1, 1.79, .13)), .0036, 2300, 170),
          ('hands', hands, ((-.55, .7, -.13), (.55, .98, .1)), .0052, 1700, 90), ('boots', boots, ((-.2, -.01, -.21), (.2, .35, .13)), .006, 1000, 150), ('eyes', eyes, ((-.05, 1.64, -.1), (.05, 1.68, -.05)), .0022, 200, 0),
          ('hair', hair, Hd, .0042, 520, 60), ('cap', cap, Hd, .0042, 620, 110), ('muffs', muffs, Hd, .0042, 760, 70), ('helmet', helmet, Hd, .0048, 1000, 130), ('goggles', goggles, Hd, .0036, 240, 40), ('frame', frame, Hd, .004, 300, 0),
          ('wand', wand, ((-.6, .7, -.6), (.6, 1.0, .1)), .0055, 260, 0), ('glow', glowtip, ((-.6, .7, -.6), (.6, 1.0, .1)), .0065, 200, 60)]

BONES = [('hips', -1, (0, .95, 0)), ('spine', 0, (0, 1.06, 0)), ('chest', 1, (0, 1.22, 0)), ('neck', 2, (0, 1.485, .02)), ('head', 3, (0, 1.565, .015)),
         ('armR', 2, S('sh', 1)), ('foreR', 5, S('el', 1)), ('handR', 6, S('wr', 1)), ('armL', 2, S('sh', -1)), ('foreL', 8, S('el', -1)), ('handL', 9, S('wr', -1)),
         ('legR', 0, S('hip', 1)), ('shinR', 11, S('knee', 1)), ('footR', 12, S('ankle', 1)), ('legL', 0, S('hip', -1)), ('shinL', 14, S('knee', -1)), ('footL', 15, S('ankle', -1))]
def weigh(p, name):
    n = len(p); w = np.zeros((n, len(BONES))); x, y = p[:, 0], p[:, 1]
    sm = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    if name in ('head', 'eyes', 'hair', 'cap', 'muffs', 'helmet', 'goggles', 'frame'):
        t = sm(y, 1.5, 1.585) if name == 'head' else np.ones(n); w[:, 4] = t; w[:, 3] = 1 - t; return w
    if name == 'boots':
        for s, k in ((1, 11), (-1, 14)):
            m = x * s > 0; t = sm(y, .075, .15); w[m, k + 1] = t[m]; w[m, k + 2] = 1 - t[m]
        return w
    if name in ('hands', 'wand', 'glow'):
        for s, k in ((1, 5), (-1, 8)):
            el, wr = A(*S('el', s)), A(*S('wr', s)); u = (wr - el) / np.linalg.norm(wr - el); m = x * s > 0; t = sm((p - wr) @ u, -.03, .02) if name == 'hands' else np.ones(n); w[m, k + 2] = t[m]; w[m, k + 1] = 1 - t[m]
        return w
    # trunk
    c = sm(y, 1.10, 1.32); a = sm(y, .97, 1.12); w[:, 2] = c; w[:, 1] = a * (1 - c); w[:, 0] = (1 - a) * (1 - c)
    if name == 'vest': return w
    for s, k in ((1, 5), (-1, 8)):
        sh, el, wr = (A(*S(j, s)) for j in ('sh', 'el', 'wr')); side = x * s > 0
        u = (el - sh) / np.linalg.norm(el - sh); v = (wr - el) / np.linalg.norm(wr - el); h = u + v; h /= np.linalg.norm(h)
        near = np.minimum(cone(p, tuple(sh), tuple(el), 0, 0), cone(p, tuple(el), tuple(wr), 0, 0)); trunk = np.where(y < 1.38, ell(p, (0, 1.2, 0), (.165, .4, .13)), 9)
        out = A(s * .94, -.3, 0); t = sm((p - sh) @ out, -.045, .06) * (near < .105) * sm(trunk - (near - .062), -.012, .012) * side * (y > .86); low = sm((p - el) @ h, -.05, .05)
        w *= (1 - t)[:, None]; w[:, k] += t * (1 - low); w[:, k + 1] += t * low
    for s, k in ((1, 11), (-1, 14)):
        m = sm(x * s, -.018, .018); up = 1 - sm(y - abs(x) * .55, .83, .96); t = m * up * (1 - (w[:, 5:11].sum(1))); low = 1 - sm(y, .455, .555); foot = 1 - sm(y, .08, .16)
        w[:, :5] *= (1 - m * up)[:, None]; w[:, k] += t * (1 - low); w[:, k + 1] += t * low
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)

def whole(p): return np.minimum.reduce([suit(p), head(p), boots(p)])
def mesh(f, b, h):
    lo, hi = A(*b[0]), A(*b[1]); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]
    out = np.empty(n)
    for i in range(0, n[0], 24):
        g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1); out[i:i + 24] = f(g)
    v, t, _, _ = marching_cubes(out, 0, spacing=(h,) * 3); return v + lo, t[:, ::-1]
def grad(f, p, e=.0016):
    g = np.stack([f(p + A(*d)) - f(p - A(*d)) for d in ((e, 0, 0), (0, e, 0), (0, 0, e))], -1); return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)

def build(out):
    head_, blobs = {'bones': [[n, q, [round(float(x), 5) for x in c]] for n, q, c in BONES], 'pieces': []}, []; at = 0
    for name, f, b, h, near, far in PIECES:
        v, t = mesh(f, b, h); lod = []
        for want in (near, far):
            if not want: lod.append(None); continue
            v2, t2 = fs.simplify(v.astype('f4'), t.astype('i4'), target_count=want, agg=3) if len(t) > want else (v, t)
            v2 = v2.astype(float); n = grad(f, v2); w = weigh(v2, name); k = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, k, 1); q /= q.sum(1, keepdims=True); q8 = np.round(q * 255).astype(int); q8[:, 0] += 255 - q8.sum(1)
            # Winding must agree with the outward normal.
            c = np.cross(v2[t2[:, 1]] - v2[t2[:, 0]], v2[t2[:, 2]] - v2[t2[:, 0]]); bad = (c * n[t2].sum(1)).sum(1) < 0
            if bad.mean() > .5: t2 = t2[:, ::-1]
            ao = np.ones(len(v2))
            for r in (.02, .05, .11): ao -= .3 * np.clip((r - whole(v2 + n * r)) / r, 0, 1)
            data = [np.round(v2 * 17000).astype('<i2').tobytes(), np.round(n * 127).astype('i1').tobytes(), np.round(np.clip(ao, 0, 1) * 255).astype('u1').tobytes(), k.astype('u1').tobytes(), q8.astype('u1').tobytes(), t2.astype('<u2').tobytes()]
            raw = b''.join(data); lod.append([at, len(v2), len(t2)]); blobs.append(raw); at += len(raw)
        head_['pieces'].append([name, *lod]); print(name, len(t), lod, flush=True)
    j = json.dumps(head_, separators=(',', ':')).encode(); raw = struct.pack('<I', len(j)) + j + b''.join(blobs)
    open(out, 'wb').write(gzip.compress(raw, 9, mtime=0)); print(os.path.getsize(out), 'bytes')
if __name__ == '__main__': build(sys.argv[1] if len(sys.argv) > 1 else '../../konya/insan.bin')
