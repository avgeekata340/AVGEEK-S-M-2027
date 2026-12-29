"""TCG Anadolu and the naval yard at Alaybey (Blender): konya/gemi.glb, konya/tersane.glb
Metres. s runs forward, x to starboard, z up from the waterline. Real figures: 232 m
overall, 32 m beam, flight deck 202 x 32 m, 12 degree ramp, two lifts, six spots.
Run: python gemi.py, then paketle.py gemi tersane"""
import bpy, math, sys
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
root = Path(__file__).resolve().parents[2]; pi = math.pi
DECK, AFT, FORE, RAMP = 19.0, -113.0, 89.0, 41.0
R = 48 / math.sin(math.radians(12))
ramp = lambda s: 0 if s < RAMP else R - math.sqrt(R * R - (s - RAMP) ** 2)

class Kit:
    def __init__(k): k.m = {}; k.o = [0, 0, 0, 0]
    def add(k, mat, vs, fs, uv=None):
        l = k.m.setdefault(mat, ([], [], [])); n = len(l[0]); x0, s0, z0, a = k.o; c, q = math.cos(a), math.sin(a)
        l[0].extend((x0 + x * c - s * q, s0 + x * q + s * c, z0 + z) for x, s, z in vs); l[1].extend([i + n for i in f] for f in fs)
        l[2].extend(uv or [(0, 0)] * len(vs))
    def at(k, x=0, s=0, z=0, a=0): k.o = [x, s, z, a]; return k
    def box(k, m, x, s, z, w, l, h, top=1.0, topl=None, turn=0):  # centre x,s ; z is the foot
        topl = top if topl is None else topl; c, q = math.cos(turn), math.sin(turn); v = []
        for zz, u, t in ((z, 1, 1), (z + h, top, topl)):
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)): a, b = i * w / 2 * u, j * l / 2 * t; v.append((x + a * c - b * q, s + a * q + b * c, zz))
        k.add(m, v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    def rod(k, m, a, b, r, r2=None, n=8, cap=True):
        a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); r2 = r if r2 is None else r2
        v = [tuple(p + rr * (u * math.cos(t) + w * math.sin(t))) for p, rr in ((a, r), (b, r2)) for t in np.arange(n) * 2 * pi / n]
        f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        if cap: f += [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
        k.add(m, v, f)
    def ball(k, m, x, s, z, r, sq=1, n=14, half=False):
        v, f = [], []; rows = n // 2
        for i in range(rows + 1):
            t = (pi / 2 if half else pi) * i / rows
            for j in range(n): p = 2 * pi * j / n; v.append((x + r * math.sin(t) * math.cos(p), s + r * math.sin(t) * math.sin(p), z + r * sq * math.cos(t)))
        for i in range(rows):
            for j in range(n): f.append((i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n))
        k.add(m, v, f)
    def prism(k, m, pts, z0, z1, uv=None, cap=True):  # outline in x,s counter-clockwise
        n = len(pts); v = [(x, s, z0) for x, s in pts] + [(x, s, z1) for x, s in pts]
        f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + ([tuple(range(n, 2 * n)), tuple(range(n))[::-1]] if cap else []); k.add(m, v, f)
    def rail(k, m, pts, h=1.05, step=2.4):
        for a, b in zip(pts, pts[1:]):
            a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); n = max(1, int(L / step))
            for hh in (h, h * .55): k.rod(m, a + (0, 0, hh), b + (0, 0, hh), .022, n=4, cap=False)
            for i in range(n + 1): p = a + (b - a) * i / n; k.rod(m, p, p + (0, 0, h), .025, n=4, cap=False)
    def lattice(k, m, x, s, z0, z1, w0, w1, r=.07):
        N = max(2, int((z1 - z0) / (w0 * .9))); c = lambda t, i: (x + (w0 + (w1 - w0) * t) / 2 * (1, 1, -1, -1)[i], s + (w0 + (w1 - w0) * t) / 2 * (-1, 1, 1, -1)[i], z0 + (z1 - z0) * t)
        for i in range(4):
            k.rod(m, c(0, i), c(1, i), r * 1.3, r, 6)
            for j in range(N): a, b = j / N, (j + 1) / N; k.rod(m, c(a, i), c(b, (i + 1) % 4), r * .6, n=4, cap=False); k.rod(m, c(b, i), c(b, (i + 1) % 4), r * .6, n=4, cap=False)

COL = dict(hull=(.36, .395, .425, .62, .1), red=(.23, .045, .04, .8, 0), boot=(.018, .02, .022, .7, 0), house=(.42, .455, .485, .58, .08), dark=(.05, .055, .06, .7, .1), hole=(.012, .013, .015, .95, 0), glass=(.015, .025, .035, .12, .5), steel=(.42, .44, .46, .4, .6),
           white=(.75, .76, .75, .45, 0), orange=(.75, .16, .02, .55, 0), yellow=(.72, .5, .03, .55, 0), rubber=(.02, .02, .02, .9, 0), net=(.13, .14, .15, .8, .2), flag=(.62, .012, .02, .7, 0), fore=(.10, .115, .125, .9, 0), concrete=(.36, .355, .34, .95, 0), brick=(.33, .16, .10, .9, 0), roof=(.33, .36, .38, .6, .3), tile=(.32, .11, .06, .85, 0), wall=(.62, .60, .54, .85, 0), rust=(.2, .08, .04, .9, .1), blue=(.03, .12, .27, .6, .1), lamp=(1, .85, .55, .4, 0), green=(.0, .55, .25, .4, 0), wood=(.25, .17, .1, .9, 0))
def material(name, image=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; base = name.split('.')[0]; c = COL.get(base, (.5, .5, .5, .6, 0))
    b.inputs['Base Color'].default_value = (*c[:3], 1); b.inputs['Roughness'].default_value = c[3]; b.inputs['Metallic'].default_value = c[4]
    if base in ('lamp', 'green'): b.inputs['Emission Color'].default_value = (*c[:3], 1); b.inputs['Emission Strength'].default_value = 1
    if image: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image; m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m
def emit(kit, name, images={}):
    for mat, (v, f, uv) in kit.m.items():
        me = bpy.data.meshes.new(name + '_' + mat); me.from_pydata([(float(a), float(b), float(c)) for a, b, c in v], [], [tuple(int(i) for i in q) for q in f]); me.materials.append(bpy.data.materials.get(mat) or material(mat, images.get(mat)))
        if mat in images:
            l = me.uv_layers.new(); 
            for lo in me.loops: l.data[lo.index].uv = uv[lo.vertex_index]
        for p in me.polygons: p.use_smooth = True
        me.validate(); o = bpy.data.objects.new(name + '_' + mat, me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(32)); o.select_set(False)
def picture(im, name):
    p = root / 'work' / ('_' + name + '.png'); im.save(p); i = bpy.data.images.load(str(p)); i.pack(); p.unlink(); return i
def font(n, b=True): return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), n)

# ---------------------------------------------------------------- deck paint
def paint():
    K = 18; W, H = int(202 * K), 39 * K; rnd = np.random.RandomState(4)
    X = lambda s: (s - AFT) * K; Y = lambda x: (x + 16) * K  # image: right = forward, down = starboard
    g = rnd.normal(0, 1, (H, W)); g = np.asarray(Image.fromarray((g * 20 + 128).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(.8)), float) - 128
    big = np.asarray(Image.fromarray((rnd.rand(H // 60 + 2, W // 60 + 2) * 255).astype('u1')).resize((W, H), Image.BICUBIC), float) / 255 - .5
    base = np.stack([c + g * .55 + big * 12 for c in (70, 75, 78)], -1); im = Image.fromarray(base.clip(0, 255).astype('u1')); d = ImageDraw.Draw(im)
    def line(a, b, w, c): d.line([(X(a[1]), Y(a[0])), (X(b[1]), Y(b[0]))], fill=c, width=max(1, int(w * K)))
    white, yel, dk = (222, 224, 220), (222, 178, 40), (52, 56, 58)
    for s in np.arange(AFT + 6, FORE, 6): line((-16, s), (23, s), .035, dk)  # plate seams
    for x in (-11, -1, 5, 11, 17): line((x, AFT), (x, FORE), .035, dk)
    for s in np.arange(AFT + 3, FORE, 3):  # tie-down points
        for x in np.arange(-14.5, 23, 3): d.ellipse([X(s) - 2, Y(x) - 2, X(s) + 2, Y(x) + 2], fill=(38, 41, 43))
    T = -6.5
    line((T, AFT + 2), (T, FORE), .45, white)
    for s in np.arange(AFT + 2, FORE, 4): line((T - 6.2, s), (T - 6.2, s + 2.2), .18, white); line((T + 6.2, s), (T + 6.2, s + 2.2), .18, white)
    line((4.6, AFT + 16), (4.6, RAMP - 3), .22, yel); line((4.6, AFT + 16), (4.6, RAMP - 3), .08, (190, 30, 24))
    for i, s in enumerate((-92, -66, -40, -14, 12, 36)):  # six spots
        for r, w, c in ((4.6, .28, white), (1.0, .2, white)): d.ellipse([X(s) - r * K, Y(T) - r * K, X(s) + r * K, Y(T) + r * K], outline=c, width=int(w * K))
        line((T - 4.6, s), (T + 4.6, s), .2, white); f = font(int(2.6 * K)); t = Image.new('L', (3 * K, 3 * K)); ImageDraw.Draw(t).text((K * .5, 0), str(6 - i), 255, f); im.paste(Image.new('RGB', t.size, white), (int(X(s) + 5.2 * K), int(Y(T) - 4.6 * K)), t.rotate(-90))
    def lift(x0, x1, s0, s1):
        d.rectangle([X(s0), Y(x0), X(s1), Y(x1)], outline=yel, width=int(.3 * K)); d.rectangle([X(s0) + 6, Y(x0) + 6, X(s1) - 6, Y(x1) - 6], outline=(30, 32, 34), width=3)
    lift(-6.8, 6.8, AFT + .8, AFT + 14); d.rectangle([X(40.5), Y(5.6), X(57.5), Y(15.6)], outline=(34, 36, 38), width=4)
    for i in range(12): line((-15.8, RAMP - 1.6 + i * 0), (.5, RAMP - 1.6), .22, yel)
    for k in range(8): s = RAMP - 1.2; x = -15.6 + k * 1.95; d.polygon([(X(s), Y(x)), (X(s + .8), Y(x + .9)), (X(s + .8), Y(x + 1.8)), (X(s), Y(x + .9))], fill=yel)
# Three wide stands, each aircraft between two lines and well inside the edge.
    for s in (45, 61, 77):
        P = lambda lat, fwd: (11.6 - .5 * lat - .866 * fwd, s + .866 * lat - .5 * fwd)
        line(P(0, 7.5), P(0, -9), .2, yel); line(P(-1.6, -1.2), P(1.6, -1.2), .2, yel); line(P(-1.2, 7.5), P(1.2, 7.5), .2, yel)
        for q in (-6.93, 6.93): line(P(q, 6.2), P(q, -9.6), .2, white)
    line((6.8, 74), (6.8, 47), .2, yel); line((6.8, 47), (.8, 34), .2, yel); line((1.3, 88), (1.3, 41), .2, (190, 30, 24))
    f = font(int(7.1 * K)); t = Image.new('L', (int(15.2 * K), int(9 * K))); ImageDraw.Draw(t).text((K * .3, 0), '400', 255, f); t = t.rotate(-90, expand=True); im.paste(Image.new('RGB', t.size, white), (int(X(62)), int(Y(-15.3))), t)
    line((-15.7, AFT + .3), (15.7, AFT + .3), .5, white); line((-15.75, AFT), (-15.75, FORE), .25, white); line((15.75, AFT), (15.75, 35), .25, white); line((15.75, 35.5), (22.75, 42), .25, white); line((22.75, 42), (22.75, 85.4), .3, white); line((22.75, 85.4), (20.8, 88), .3, white); line((20.8, 88.1), (.5, 88.1), .3, white)
    a = np.asarray(im, float); y = np.abs((np.arange(H) / K - 16) - T); sk = np.exp(-(np.abs(y - 1.3) / .5) ** 2) + np.exp(-(y / .35) ** 2); xx = np.arange(W) / K; a *= (1 - .3 * sk[:, None] * (np.exp(-((xx - 50) / 34) ** 2) + .35)[None])[..., None]
    a += rnd.normal(0, 2.2, a.shape); return Image.fromarray(a.clip(0, 255).astype('u1'))
def flag():
    w, h = 384, 256; S = 4; im = Image.new('RGB', (w * S, h * S), (227, 10, 23)); d = ImageDraw.Draw(im); g = h * S; c = lambda x, y, r, f: d.ellipse([x - r, y - r, x + r, y + r], fill=f)
    c(.5 * g, .5 * g, .25 * g, 'white'); c(.5625 * g, .5 * g, .2 * g, (227, 10, 23)); X = (.5625 - .2 + 1 / 3 + .125 - .0) * g; d.polygon([(X - (.125 if i % 2 == 0 else .0477) * g * math.cos(i * pi / 5), .5 * g + (.125 if i % 2 == 0 else .0477) * g * math.sin(i * pi / 5)) for i in range(10)], fill='white'); return im.resize((w, h), Image.LANCZOS)
def label(text, w, h, col=(226, 228, 226), back=None, size=.8):
    im = Image.new('RGB', (w, h), back or tuple(int(255 * (1.055 * c ** (1 / 2.4) - .055)) for c in COL['hull'][:3])); f = font(int(h * size)); d = ImageDraw.Draw(im); b = d.textbbox((0, 0), text, f); d.text(((w - b[2] - b[0]) / 2, (h - b[3] - b[1]) / 2), text, col, f); return im

# ---------------------------------------------------------------- hull
def hull(k):
    zs = [-3, -.6, .55, 4, 8, 12.6]; S = np.concatenate([np.linspace(AFT, 20, 20), np.linspace(24, 121, 34)])
    def half(s, z):
        t = max(0, min(1, z / 12.6)); full = 14.6 + 1.25 * t ** .8 if z > 0 else 14.6 - .7 * abs(z)
        stem = 97 + 21.5 * t ** 1.25 - max(0, -z) * .6; begin = 8 + 34 * t
        if s < begin: b = full * (1 - .02 * max(0, (-90 - s) / 23) ** 2)
        else: u = min(1, (s - begin) / (stem - begin)); b = full * (1 - u ** (1.75 + .75 * t)) ** (1.0 - .1 * t)
        return max(0, b), min(s, stem)
    for side in (-1, 1):
        for j in range(len(zs) - 1):
            m = 'red' if j == 0 else 'boot' if j == 1 else 'hull'; v = []; n = len(S)
            for z in (zs[j], zs[j + 1]):
                for s in S: b, q = half(s, z); v.append((side * b, q, z))
            f = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; k.add(m, v, f if side > 0 else [q[::-1] for q in f])
    for j in range(len(zs) - 1):
        b0, b1 = half(AFT, zs[j])[0], half(AFT, zs[j + 1])[0]; k.add('red' if j == 0 else 'boot' if j == 1 else 'hull', [(-b0, AFT, zs[j]), (b0, AFT, zs[j]), (b1, AFT, zs[j + 1]), (-b1, AFT, zs[j + 1])], [(0, 1, 2, 3)])
    # Forecastle ahead of the flight deck.
    pts = [half(s, 12.6) for s in S if s > 78]; o = [(b, s) for b, s in pts] + [(-b, s) for b, s in pts[::-1]]; k.prism('fore', o, 12.4, 12.62)
    for side in (-1, 1):
        l = [(side * b, s) for b, s in pts]
        for a, b in zip(l, l[1:]): q = [(a[0], a[1], 12.5), (b[0], b[1], 12.5), (b[0] * 1.01, b[1] + .15, 13.75), (a[0] * 1.01, a[1] + .15, 13.75)]; k.add('hull', q + [(x * .985, s - .12, z) for x, s, z in q], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7)] if side > 0 else [(3, 2, 1, 0), (4, 5, 6, 7), (7, 6, 2, 3)])
    # Upper works up to the flight deck; the front is rounded and leans forward.
    lo = [(15.85, AFT), (15.85, 32), (15.85, 45), (15.2, 72), (12.6, 80), (6, 85), (-6, 87), (-12.6, 85.5), (-15.4, 78), (-15.85, 66), (-15.85, AFT)]; hi = [(16, AFT), (16, 35), (23, 42), (23, 85.5), (21, 88.4), (.55, 88.6), (.5, FORE), (-15.6, FORE), (-16, 80), (-16, 66), (-16, AFT)]
    n = len(lo); k.add('hull', [(x, s, 12.6) for x, s in lo] + [(x, s, DECK - .35 + (ramp(s) - .3 if x < .52 and s > RAMP else 0)) for x, s in hi], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    # Ramp side walls.
    q = [RAMP + 48 * i / 16 for i in range(17)]
    for x, flip in ((-16, 1), (.5, 0)):
        v = [(x, s, DECK - .5) for s in q] + [(x, s, DECK + ramp(s) - .02) for s in q]; f = [(i, i + 1, 18 + i, 17 + i) for i in range(16)]; k.add('hull', v, [t[::-1] for t in f] if flip else f)
    k.add('hull', [(-16, FORE, DECK - .8), (.5, FORE, DECK - .8), (.5, FORE, DECK + ramp(FORE)), (-16, FORE, DECK + ramp(FORE))], [(3, 2, 1, 0), (0, 1, 2, 3)])
    # Flight deck.
    U = lambda x, s: ((s - AFT) / 202, 1 - (x + 16) / 39)
    def sheet(x0, x1, ss, h): v = [(x, s, DECK + h(s)) for s in ss for x in (x0, x1)]; k.add('deck', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(ss) - 1)], [U(x, s) for x, s, _ in v])
    sheet(-16, .5, [AFT, -60, -10, RAMP] + q[1:], ramp); sheet(.5, 16, [AFT, -60, -10, 35], lambda s: 0)
    v = [(x, s, DECK) for s, e in ((35, 16), (42, 23), (60, 23), (85.5, 23), (88.4, 21)) for x in (.5, e)]; k.add('deck', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(4)], [U(x, s) for x, s, _ in v])
    k.box('hull', 23.05, 63.75, DECK - .5, .25, 43.5, .52); k.box('hull', 10.8, 88.5, DECK - .5, 20.4, .25, .52)
    for a, b in (((16.1, 34.9), (23.1, 41.9)), ((23.1, 85.4), (21, 88.5))): k.add('hull', [(a[0], a[1], DECK - .8), (b[0], b[1], DECK - .8), (b[0], b[1], DECK + .02), (a[0], a[1], DECK + .02)], [(0, 1, 2, 3), (3, 2, 1, 0)])
    for s in np.arange(44, 86, 3): k.box('net', 23.8, s + 1.5, DECK - .62, 1.35, 2.9, .05, turn=0); k.rod('steel', (23.05, s, DECK - .75), (24.45, s, DECK - .45), .045, n=4)
    for s in np.arange(44, 86, 8): k.box('lamp', 22.95, s, DECK, .16, .3, .09)
    for x in (-16.05, 16.05): k.box('hull', x, (AFT + (RAMP if x < 0 else 35)) / 2, DECK - .5, .25, (RAMP if x < 0 else 35) - AFT, .52)
def sides(k):
    # Openings with boats, vents, ladders and doors along both sides.
    for sd in (-1, 1):
        x = sd * 15.9
        for s, l, z, h in ((-86, 13, 13.6, 4), (-55, 10, 13.6, 4), (-20, 16, 13.4, 4.2), (16, 15, 13.4, 4.2), (48, 9, 13.8, 3.6)):
            k.box('hole', x + sd * .06, s, z, .3, l, h); [k.box('hull', x + sd * .14, s + (i - 1.5) * l / 3, z, .24, .3, h) for i in range(4)]; k.rail('steel', [(x + sd * .25, s - l / 2, z), (x + sd * .25, s + l / 2, z)])
            if l > 12:  # rigid boats on their davits
                k.box('orange', x + sd * .5, s, z + .75, 1.9, 7.2, .7, .92, .97); k.box('dark', x + sd * .5, s - .6, z + 1.45, 1.1, 2.2, .75, .8); k.rod('orange', (x + sd * .5, s + 3.4, z + 1.1), (x + sd * .5, s + 4.7, z + 1.35), .8, .12, 10)
                for q in (-2.6, 2.6): k.rod('steel', (x - sd * .1, s + q, z + h - .2), (x + sd * 1.5, s + q, z + h - .3), .14); k.rod('steel', (x + sd * .6, s + q, z + h - .3), (x + sd * .6, s + q, z + 1.6), .03, n=4)
        for s in np.arange(-88, 62, 7.3): k.box('dark', x + sd * .0, s, 10.6, .16, 1.1, .6)
        for s in np.arange(-88, 60, 14.6): k.box('house', x + sd * .02, s + 3, 5.4, .22, 1.7, 2.3); k.box('dark', x + sd * .06, s + 9, 8.1, .2, .5, .5)
        for i, s in enumerate(np.arange(-76, 34, 3.1)):  # life rafts in their racks
            if (i // 4) % 2: continue
            k.rod('white', (x + sd * .75, s - .75, 17.55), (x + sd * .75, s + .75, 17.55), .42, n=12); k.box('steel', x + sd * .5, s, 17.0, 1.3, .12, .12)
        # Catwalk and safety net below the deck edge.
        for s in np.arange(AFT + 2, 33 if sd > 0 else RAMP, 3): k.box('net', sd * 16.75, s + 1.5, DECK - .62, 1.35, 2.9, .05, turn=0); k.rod('steel', (sd * 16.05, s, DECK - .75), (sd * 17.45, s, DECK - .45), .045, n=4)
        k.box('steel', sd * 17.42, (AFT + (33 if sd > 0 else RAMP)) / 2, DECK - .5, .07, (33 if sd > 0 else RAMP) - AFT, .07)
        for s in np.arange(AFT + 4, 34 if sd > 0 else 74, 9.2): k.box('lamp', sd * 15.98, s, DECK, .16, .3, .09)
        for s in (-70, -30, 30): k.rod('white', (sd * 16.6, s, DECK - .4), (sd * 24.5, s, DECK + 1.4), .07, .02, 6)  # whip aerials, laid out
        bx = lambda q, zz: (lambda t: (14.6 + 1.25 * t ** .8) * (1 - ((q - 8 - 34 * t) / (97 + 21.5 * t ** 1.25 - 8 - 34 * t)) ** (1.75 + .75 * t)) ** (1 - .1 * t))(zz / 12.6); k.box('dark', sd * (bx(95, 9) + .02), 95, 8.4, .7, 1.7, 1.5); k.rod('dark', (sd * (bx(95, 8.6) + .3), 95, 9), (sd * (bx(95, 6.4) + .4), 95, 6.2), .24, n=8); k.box('dark', sd * (bx(95, 6) + .35), 95, 5.8, .4, 2.3, .7)
    # Stern: the dock gate, two doors, mooring openings.
    k.box('dark', 0, AFT - .02, 1.2, 17.8, .3, 9.8); k.box('house', 0, AFT - .14, 1.5, 17, .36, 9.2)
    for i in range(5): k.box('hull', 0, AFT - .36, 2.6 + i * 1.8, 16.6, .14, .16)
    for i in range(7): k.box('hull', -7.8 + i * 2.6, AFT - .36, 1.6, .18, .14, 9)
    for x in (-12.4, 12.4): k.box('hole', x, AFT - .02, 13.5, 4.8, .24, 3.2); k.rail('steel', [(x - 2.4, AFT - .16, 13.5), (x + 2.4, AFT - .16, 13.5)])
    k.box('hole', 0, AFT - .02, 13.8, 13, .24, 2.6)
    # Forecastle gear.
    for sd in (-1, 1):
        k.rod('steel', (sd * 3, 96, 12.7), (sd * 3, 96, 13.9), .8, .65, 14); k.box('dark', sd * 3, 93, 12.6, 1.8, 2.6, 1.1)
        for i in range(12): k.box('dark', sd * (3 - i * .06), 97.2 + i * .85, 12.62, .42 if i % 2 else .2, .62, .2)
        for s in (91, 100, 108): k.rod('dark', (sd * (12.6 - (s - 88) * .42), s, 12.6), (sd * (12.6 - (s - 88) * .42), s, 13.35), .28, n=10)
    k.rod('steel', (0, 118.2, 13), (0, 118.8, 17.4), .06, .04, 6)
def ciws(k, x, s, z, a=0):
    k.at(x, s, z, a); k.rod('house', (0, 0, 0), (0, 0, 1), 1.15, 1.05, 16); k.box('white', 0, 0, 1, 1.5, 1.3, 1.5); k.rod('white', (0, -.1, 2.4), (0, -.1, 3.6), .56, .56, 16); k.ball('white', 0, -.1, 3.6, .56, 1, 14, True); k.box('white', .75, 0, 1.3, .35, .9, 1.4); k.box('white', -.75, 0, 1.3, .35, .9, 1.4)
    for i in range(6): t = i * pi / 3; k.rod('dark', (.1 * math.cos(t), .5, 1.75 + .1 * math.sin(t)), (.1 * math.cos(t), 2.3, 1.75 + .1 * math.sin(t)), .035, n=6)
    k.at()
def island(k):
    D = DECK; x0 = 11.7
    foot = [(7.9, -40), (15.9, -40), (15.9, 33), (13.9, 35.5), (9.7, 35.5), (7.9, 33)]; k.prism('house', foot, D, D + 6.2)
    k.prism('house', [(7.7, -37), (16.1, -37), (16.1, 32), (14.1, 34.6), (9.5, 34.6), (7.7, 32)], D + 6.2, D + 9.4)
    # Bridge with its band of windows, leaning outwards; the flight control post looks aft over the deck.
    b0 = [(7.2, 12), (16.4, 12), (16.4, 31), (14.2, 34.2), (9.2, 34.2), (7.2, 31)]; n = 6
    def ring(m, a, b, z0, z1): v = [(x, s, z0) for x, s in a] + [(x, s, z1) for x, s in b]; k.add(m, v, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    grow = lambda p, e: [(11.8 + (x - 11.8) * (1 + e / 5), 22 + (s - 22) * (1 + e / 11)) for x, s in p]
    ring('house', b0, grow(b0, .1), D + 9.4, D + 10.6); ring('glass', grow(b0, .08), grow(b0, .3), D + 10.6, D + 12); ring('house', grow(b0, .33), grow(b0, .33), D + 12, D + 12.9); k.prism('house', grow(b0, .33), D + 12.8, D + 12.95)
    g0, g1 = grow(b0, .1), grow(b0, .33)
    for (a, b), (c, d) in zip(zip(g0, g0[1:] + g0[:1]), zip(g1, g1[1:] + g1[:1])):
        L = math.dist(a, b); m = max(1, int(L / 1.35))
        for i in range(m + 1): t = i / m; k.rod('house', (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, D + 10.6), (c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, D + 12), .06, n=4)
    k.box('house', 7.2, -20, D + 6.6, 3, 7.5, 2.9); k.box('glass', 6.95, -20, D + 7.9, 2.7, 7.7, 1.1); k.box('house', 7.15, -20, D + 9.0, 3.3, 8, .5)
    for z, s0, s1 in ((D + 9.4, -37, 11), (D + 12.95, 13, 33)): k.rail('steel', [(7.8, s0, z), (7.8, s1, z)]); k.rail('steel', [(16, s0, z), (16, s1, z)])
    # Two funnels.
    for s in (-3, -27):
        k.box('house', x0 + .4, s, D + 9.4, 6, 9, 7.2, .86, .86); k.box('dark', x0 + .4, s, D + 16.6, 5.1, 7.6, .9, .97, .97)
        for i in (-1, 0, 1): k.rod('dark', (x0 + .4, s + i * 2.2, D + 17.3), (x0 + .4, s + i * 2.2 - .7, D + 18.9), .72, .68, 14)
        for sd in (-1, 1):
            for i in range(4): k.box('dark', x0 + .4 + sd * 2.86, s, D + 11.2 + i * .95, .22, 5.6, .5)
    # Main mast with the search radar, second mast aft.
    k.box('house', x0, 13.5, D + 12.9, 4.6, 5.4, 4.6, .8, .8); k.prism('house', [(9.4, 9.6), (14, 9.6), (14, 17), (9.4, 17)], D + 17.4, D + 17.65); k.rail('steel', [(9.4, 9.6, D + 17.65), (9.4, 17, D + 17.65), (14, 17, D + 17.65), (14, 9.6, D + 17.65)])
    k.lattice('steel', x0, 11.4, D + 17.5, D + 29, 2.2, .8, .09); k.rod('steel', (x0, 11.4, D + 29), (x0, 11.4, D + 34), .1, .04, 6)
    for z, w in ((22, 6.4), (25.5, 4.4), (28, 3)): k.rod('steel', (x0 - w / 2, 11.4, D + z), (x0 + w / 2, 11.4, D + z), .07, n=6); [k.rod('white', (x0 + q * w / 2, 11.4, D + z), (x0 + q * w / 2, 11.4, D + z + 1.6), .05, .02, 5) for q in (-1, -.5, .5, 1)]
    k.box('house', x0, -15, D + 9.4, 4.4, 5, 7, .8, .8); k.lattice('steel', x0, -15, D + 16.2, D + 25.5, 2, .8, .08); k.rod('steel', (x0, -15, D + 25.5), (x0, -15, D + 30), .08, .03, 6); k.rod('steel', (x0 - 2.6, -15, D + 21), (x0 + 2.6, -15, D + 21), .06, n=6)
    for x, s, z, r in ((9.4, 5, 9.4, 1.35), (14.4, 5, 9.4, 1.35), (x0, -34, 9.4, 1.5), (9.6, 28.5, 12.95, .85), (14.2, 28.5, 12.95, .85), (14.5, -10, 9.4, .8), (9.3, -10, 9.4, .8)):
        k.rod('house', (x, s, D + z), (x, s, D + z + r * .9), r * .5, r * .62, 12); k.ball('white', x, s, D + z + r * 1.55, r, 1, 18)
    # Doors, ladders, pipes, lamps, fire boxes along the deck side.
    for s in (-36, -28, -12, 3, 14, 26): k.box('hull', 7.84, s, D + .25, .16, 1, 2.1); k.box('steel', 7.72, s + .32, D + 1.2, .1, .1, .22)
    for s in (-32, -8, 9, 21, 30): k.box('flag', 7.75, s, D + .9, .32, .8, 1.0); k.box('lamp', 7.7, s, D + 5.3, .2, .5, .16)
    for s in (-24, -2, 18): k.rod('house', (7.75, s, D), (7.75, s, D + 9), .09, n=6); k.rod('house', (7.75, s + .35, D), (7.75, s + .35, D + 9), .06, n=6)
    for s in (-39.9,): [k.rod('steel', (12 + q * .3, s - .12, D), (12 + q * .3, s - .12, D + 9.3), .035, n=5) for q in (-1, 1)]; [k.rod('steel', (11.7, s - .12, D + .4 + i * .35), (12.3, s - .12, D + .4 + i * .35), .025, n=4) for i in range(25)]
    for s in np.arange(-34, 32, 5.5): k.box('dark', 16.06, s, D + 2.4, .14, 1.0, .75); k.box('dark', 16.2, s + 2, D + 7.3, .14, .8, .7)
    # The deck crane aft of the island.
    k.rod('house', (13.6, -46, D - 1), (13.6, -46, D + 4.2), .85, .75, 14); k.box('house', 13.6, -46, D + 4.1, 2, 2.4, 1.7); k.box('glass', 12.55, -45.4, D + 4.6, .12, 1, .9)
    for q in (-.5, .5): k.rod('yellow', (13.6 + q, -47, D + 5.2), (13.6 + q * .3, -61, D + 7.6), .16, .1, 6)
    for i in range(9): k.rod('yellow', (13.1 + i * .035, -47.4 - i * 1.5, D + 5.25 + i * .26), (14.1 - i * .035, -48.1 - i * 1.5, D + 5.4 + i * .26), .05, n=4)
    # Flag at the gaff.
    k.rod('steel', (x0, -16, D + 24), (x0, -20.4, D + 27), .05, n=5); N = 9; v = [(x0 + .22 * math.sin(i * .9) * i / N, -20.2 - i * .4, D + z - i * .03) for i in range(N + 1) for z in (24.2, 26.7)]; uv = [(i / N, j) for i in range(N + 1) for j in (0, 1)]; k.add('ayyildiz', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(N)], uv)
def tb3(k, x, s, a):  # folded wings, twin booms, inverted V tail
    k.at(x, s, DECK, a); n = 14; st = [(3.9, .1, 1.25), (3.5, .42, 1.3), (2.5, .58, 1.36), (.4, .56, 1.34), (-1.4, .46, 1.36), (-2.2, .28, 1.4)]; v = [(r * math.cos(t), q, z + r * .92 * math.sin(t)) for q, r, z in st for t in np.arange(n) * 2 * pi / n]
    k.add('white', v, [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(5) for j in range(n)] + [tuple(range(n)), tuple(range(5 * n, 6 * n))[::-1]])
    for q in (-1, 1):
        k.box('white', q * 1.9, .2, 1.72, 3.6, 1.15, .13); k.rod('white', (q * 1.45, .3, 1.76), (q * 1.45, -5, 1.76), .11, .07, 8); k.add('white', [(q * 3.6, .8, 1.8), (q * 3.6, -.35, 1.8), (q * 3.72, -.2, 5.6), (q * 3.72, .55, 5.6), (q * 3.72, .8, 1.8), (q * 3.72, -.35, 1.8)], [(0, 1, 2, 3), (3, 2, 5, 4)])
        k.add('white', [(q * 1.45, -4.2, 1.8), (q * 1.45, -5.1, 1.8), (0, -5.2, 3.0), (0, -4.5, 3.0)], [(0, 1, 2, 3), (3, 2, 1, 0)]); k.rod('steel', (q * 1.1, -.5, 1.3), (q * 1.25, -.6, .25), .05, n=6); k.rod('rubber', (q * 1.18, -.6, .24), (q * 1.36, -.6, .24), .24, n=14)
    k.rod('steel', (0, 2.6, 1), (0, 2.7, .2), .05, n=6); k.rod('rubber', (-.08, 2.7, .2), (.08, 2.7, .2), .2, n=14); k.ball('dark', 0, 2.9, .78, .26, 1, 12); k.rod('dark', (0, -2.2, 1.4), (0, -2.5, 1.4), .12, .05, 8); k.box('dark', 0, -2.42, 1.33, 1.9, .05, .14); k.at()
def helicopter(k, x, s, a):  # Sea Hawk with folded blades
    k.at(x, s, DECK, a); n = 16
    st = [(6.1, .25, .35, 1.55), (5.3, .86, .8, 1.42), (4.1, 1.15, 1.1, 1.62), (2.5, 1.2, 1.2, 1.72), (-1.6, 1.2, 1.18, 1.75), (-3.2, .85, .85, 2.0), (-6, .42, .48, 2.25), (-9.3, .24, .3, 2.45)]
    v = [(w * np.sign(math.cos(t)) * abs(math.cos(t)) ** .75, q, z + h * np.sign(math.sin(t)) * abs(math.sin(t)) ** .75) for q, w, h, z in st for t in np.arange(n) * 2 * pi / n]
    pane = lambda i, j: i == 1 and 1 <= j <= 6; quad = lambda i, j: (i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n)
    k.add('house', v, [quad(i, j) for i in range(7) for j in range(n) if not pane(i, j)] + [tuple(range(n)), tuple(range(7 * n, 8 * n))[::-1]]); k.add('glass', v, [quad(i, j) for i in range(7) for j in range(n) if pane(i, j)])
    k.box('house', 0, .6, 2.8, 1.7, 5.2, .85, .8, .86); k.rod('steel', (0, .6, 3.5), (0, .6, 4.25), .2, .16, 10); k.add('house', [(0.08, -8.3, 2.5), (.08, -9.6, 2.5), (.08, -10.9, 5), (.08, -10, 5), (-.08, -8.3, 2.5), (-.08, -9.6, 2.5), (-.08, -10.9, 5), (-.08, -10, 5)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2), (2, 6, 7, 3)]); k.box('house', 0, -9.6, 2.5, 3.6, .9, .1)
    for i, t in enumerate((-.12, -.04, .04, .12)): k.rod('dark', (0, .6, 4.2 - abs(t)), (t * 14, -7.4, 3.95), .09, .07, 5)
    for i in range(4): t = i * pi / 2 + .5; k.rod('dark', (.25, -10.6, 4.9), (.3, -10.6 + 1.5 * math.cos(t), 4.9 + 1.5 * math.sin(t)), .07, .05, 5)
    for q in (-1, 1): k.box('dark', q * 1.2, 1.4, 1.2, .08, 1.5, 1.2); k.rod('steel', (q * 1.1, 2.6, 1.1), (q * 1.4, 2.7, .36), .08, n=6); k.rod('rubber', (q * 1.3, 2.7, .34), (q * 1.55, 2.7, .34), .34, n=14); k.box('glass', q * 1.1, 3.9, 1.7, .22, .9, .7)
    k.rod('steel', (0, -5.4, 1.7), (0, -5.6, .3), .06, n=6); k.rod('rubber', (-.1, -5.6, .25), (.1, -5.6, .25), .25, n=12); k.at()
def tractor(k, x, s, a): k.at(x, s, DECK, a); k.box('yellow', 0, 0, .35, 1.7, 3, .75, .94, .97); k.box('dark', 0, -.6, 1.1, 1.2, .8, .5); [k.rod('rubber', (q * .7, r, .36), (q * .98, r, .36), .36, n=12) for q in (-1, 1) for r in (-1, 1)]; k.rod('yellow', (0, 1.5, .5), (0, 4, .4), .06, n=6); k.at()
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def save(name):
    bpy.ops.export_scene.gltf(filepath=str(root / 'konya' / (name + '.glb')), export_format='GLB', export_image_format='WEBP', export_image_quality=88, export_yup=True, export_apply=True); print(name, (root / 'konya' / (name + '.glb')).stat().st_size, sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
def ship():
    clear(); k = Kit(); hull(k); sides(k); island(k); ciws(k, 7.4, 93.6, 12.6); k.box('house', -17.9, -104, DECK - 3.9, 4.6, 5.2, .9, 1, 1); ciws(k, -18.2, -104, DECK - 3, pi)
    tb3(k, 12.2, -97, .1); tb3(k, 12.2, -107, .1); helicopter(k, 11.6, -62, .16); helicopter(k, 11.4, -82, .16); tractor(k, 6.4, -47, .4); 
    k.box('flag', 14, -52, DECK, 1.8, 3, 1.5, .9)
    # Arresting wires (the game's own addition).
    for s in (-75, -65, -55, -45): [k.box('dark', x, s, DECK, .7, .9, .16, .8, .8) for x in (-15.5, 2.7)]
    # Names and numbers on the sides.
    for sd in (-1, 1):
        for img, s, z, w, h in (('no', 74, 7.4, 13, 4.6), ('no', -99, 6.6, 11, 3.9)):
            nx = 10; v = []
            for i in range(nx + 1):
                q = s - w / 2 + w * i / nx
                for zz in (z, z + h):
                    t = zz / 12.6; begin = 8 + 34 * t; stem = 97 + 21.5 * t ** 1.25; full = 14.6 + 1.25 * t ** .8; b = full if q < begin else full * (1 - ((q - begin) / (stem - begin)) ** (1.75 + .75 * t)) ** (1 - .1 * t); v.append((sd * (b + .12), q, zz))
            uv = [((i / nx if sd > 0 else 1 - i / nx), j) for i in range(nx + 1) for j in (0, 1)]; f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(nx)]; k.add(img, v, f if sd > 0 else [t[::-1] for t in f], uv)
    k.add('name', [(-6, AFT - .2, 16.6), (6, AFT - .2, 16.6), (6, AFT - .2, 18), (-6, AFT - .2, 18)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    im = {'deck': picture(paint(), 'deck'), 'no': picture(label('L 400', 512, 180), 'no'), 'ayyildiz': picture(flag(), 'bayrak'), 'name': picture(label('TCG ANADOLU', 768, 90), 'name')}
    emit(k, 'Gemi', im)
    r = Kit(); r.box('house', 0, 0, 0, .8, .8, .7); r.box('white', 0, 0, .6, 8.2, 1.1, 3.3, .98); [r.box('dark', 0, .57, 1 + i * .55, 7.8, .05, .1) for i in range(5)]; emit(r, 'Radar'); p = bpy.data.objects.new('Radar', None); bpy.context.scene.collection.objects.link(p)
    for o in list(bpy.data.objects):
        if o.name.startswith('Radar_'): o.parent = p
    p.location = (11.7, 15, DECK + 17.7); save('gemi')

# ---------------------------------------------------------------- the yard
def frigate(k, x, s, a, L=110, z=0):
    k.at(x, s, z, a); B = 13; S = np.linspace(-L / 2, L / 2, 26); h = lambda q, t: B / 2 * (1 if q < 0 else (1 - (q / (L / 2 * (.9 + .1 * t))) ** 2.1 if q < L / 2 * (.9 + .1 * t) else 0)) * (.86 + .14 * t) * (1 - .12 * max(0, (-q / (L / 2) - .55)))
    for sd in (-1, 1):
        for z0, z1, m in ((-2, .5, 'red'), (.5, 1, 'boot'), (1, 6, 'hull')):
            top = lambda q: z1 + (2.4 * max(0, q / (L / 2)) ** 2 if z1 == 6 else 0); v = [(sd * h(q, z0 / 6), q, z0) for q in S] + [(sd * h(q, z1 / 6), q, top(q)) for q in S]; n = len(S); f = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; k.add(m, v, f if sd > 0 else [t[::-1] for t in f])
    v = [(sd * h(q, 1), q, 6 + 2.4 * max(0, q / (L / 2)) ** 2) for q in S for sd in (-1, 1)]; k.add('fore', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(S) - 1)]); b = h(-L / 2, .5); k.add('hull', [(-b, -L / 2, -2), (b, -L / 2, -2), (b, -L / 2, 6), (-b, -L / 2, 6)], [(0, 1, 2, 3)])
    u = L / 110; k.box('house', 0, 14 * u, 6, 10.5, 22 * u, 5, .92, .9); k.box('house', 0, 17 * u, 11, 9, 11 * u, 2.6, .9, .85); k.box('glass', 0, 17.2 * u, 12, 8.9, 10.9 * u, 1, .96, .96); k.box('house', 0, -14 * u, 6, 9.5, 18 * u, 4, .92, .92); k.box('house', 0, -30 * u, 6, 10, 15 * u, 5.6, .94, .95); k.box('dark', 0, -37.6 * u, 6.2, 6.4, .3, 4.6)
    k.box('house', 0, -8 * u, 10, 4.6, 6 * u, 5, .8, .8); k.box('dark', 0, -8 * u, 15, 3.4, 4.4 * u, .8); k.lattice('steel', 0, 9 * u, 11, 25, 3, .9, .1); k.box('steel', 0, 9 * u, 21, 5.5, .8, 1.5); k.rod('steel', (0, 9 * u, 25), (0, 9 * u, 30), .08, n=5)
    k.rod('house', (0, 35 * u, 6.8), (0, 35 * u, 8.6), 1.9, 1.5, 14); k.rod('steel', (0, 36 * u, 8), (0, 42 * u, 8.7), .16, .1, 8); k.ball('white', 2.6, 2 * u, 11.2, 1, 1, 12); k.ball('white', -2.6, 2 * u, 11.2, 1, 1, 12)
    for sd in (-1, 1): k.rail('steel', [(sd * h(q, 1) * .97, q, 6 + 2.4 * max(0, q / (L / 2)) ** 2) for q in S[2:24:3]])
    k.at()
def boat(k, x, s, a, L=33): k.at(x, s, 0, a); k.prism('hull', [(-3.2, -L / 2), (3.2, -L / 2), (3.3, L * .1), (2.2, L * .34), (0, L / 2), (-2.2, L * .34), (-3.3, L * .1)], -.8, 2.6); k.box('house', 0, 0, 2.6, 4.4, L * .36, 2.4, .9, .86); k.box('glass', 0, L * .1, 3.7, 4.2, L * .14, .8, .95); k.lattice('steel', 0, -1, 5, 10, 1.1, .4, .05); k.rod('dark', (0, L * .3, 2.6), (0, L * .3, 3.6), .6, n=10); k.rod('dark', (0, L * .3, 3.4), (0, L * .3 + 2.4, 3.7), .07, n=6); k.at()
def shed(k, x, s, w, l, h, a=0, wall='wall', roof='roof', bays=1):
    k.at(x, s, 0, a); k.box(wall, 0, 0, 0, w, l, h)
    b = w / bays
    for i in range(bays):
        c = -w / 2 + b * (i + .5); r = b * .2
        k.add(roof, [(c - b / 2, -l / 2 - .5, h), (c, -l / 2 - .5, h + r), (c, l / 2 + .5, h + r), (c - b / 2, l / 2 + .5, h), (c + b / 2, -l / 2 - .5, h), (c + b / 2, l / 2 + .5, h)], [(0, 1, 2, 3), (1, 4, 5, 2), (0, 4, 1), (3, 2, 5), (0, 3, 5, 4)])
        k.box('blue', c, l / 2, 0, b * .5, .4, h * .72); k.box('blue', c, -l / 2, 0, b * .5, .4, h * .72); k.box('glass', c, 0, h + r * .62, b * .22, l * .9, r * .42)
    for sd in (-1, 1):
        for q in np.arange(-l / 2 + 3, l / 2 - 2, 5): k.box('glass', sd * w / 2, q, h * .52, .2, 3, h * .24); k.box('concrete', sd * w / 2, q + 2.5, 0, .5, .5, h)
    k.at()
def luffer(k, x, s, a, h=26, z=2.2):  # quay crane on rails
    k.at(x, s, z, a)
    for p in (-4, 4):
        for q in (-4, 4): k.rod('yellow', (p, q, .8), (p * .5, q * .5, h * .5), .42, .32, 8); k.box('dark', p, q, 0, 1, 2.4, .9)
        k.rod('yellow', (p, -4, 1.6), (p, 4, 1.6), .25, n=6); k.rod('yellow', (-4, p, 5), (4, p, 5), .2, n=6)
    k.rod('yellow', (0, 0, h * .5), (0, 0, h * .56), 2.6, n=16); k.box('yellow', 0, -1.2, h * .56, 4.4, 8, 3.8); k.box('glass', 1.7, 2.9, h * .57, 1.2, 1.4, 2); k.box('dark', 0, -5.6, h * .56, 4.2, 1.8, 3.4); T = (0, 24, h * 1.32)
    for q in (-1, 1): k.rod('yellow', (q * 1.6, 2, h * .6), (q * .4, 24, h * 1.32), .2, .14, 6); k.rod('yellow', (q * 1.3, -3, h * .7), (q * .6, -1, h * 1.02), .2, n=6); k.rod('dark', (q * .6, -1, h * 1.02), (q * .4, 23, h * 1.32), .05, n=4)
    for i in range(12): t = i / 12; k.rod('yellow', (-1.6 + 1.2 * t, 2 + 22 * t, h * (.6 + .72 * t)), (1.6 - 1.2 * (t + .08), 2 + 22 * (t + .08), h * (.6 + .72 * (t + .08))), .08, n=4)
    k.rod('dark', T, (0, 24, h * .55), .04, n=4); k.box('yellow', 0, 24, h * .5, .8, .8, 1.3); k.at()
def yard():
    # The quay front runs along s = 0, water ahead (+s); land behind.
    clear(); k = Kit(); Z = 2.2
    k.box('concrete', 0, -60, -6, 560, 122, 6 + Z)
    for x, w, l in ((-150, 16, 363), (10, 14, 120), (120, 14, 125)):  # three finger piers, real lengths
        k.box('concrete', x, l / 2, -1.2, w, l, 1.2 + Z); [k.rod('concrete', (x + q * w * .38, s, -8), (x + q * w * .38, s, Z - .4), .7, n=8) for q in (-1, 1) for s in np.arange(6, l, 14)]
        for s in np.arange(5, l, 11):
            for q in (-1, 1): k.rod('rubber', (x + q * (w / 2 + .1), s, .2), (x + q * (w / 2 + .1), s, 2), .45, n=8); k.rod('dark', (x + q * (w / 2 - .7), s + 4, Z), (x + q * (w / 2 - .7), s + 4, Z + .6), .24, .34, 8)
        for s in np.arange(18, l, 45): k.rod('steel', (x, s, Z), (x, s, Z + 12), .16, .09, 6); k.box('lamp', x, s, Z + 12, 1.8, .5, .2)
    for x in np.arange(-276, 280, 12): k.rod('rubber', (x, .15, .1), (x, .15, 2), .45, n=8); k.rod('dark', (x + 5, -1, Z), (x + 5, -1, Z + .6), .24, .34, 8)
    k.box('steel', 0, -6, Z, 540, .14, .12); k.box('steel', 0, -14, Z, 540, .14, .12)
    # Halls: a main row, smaller workshops, the headquarters.
    k.o = [0, 0, Z, 0]
    def hall(*a, **b): n = len([1]); before = {m: len(v[0]) for m, v in k.m.items()}; shed(k, *a, **b); [v[0].__setitem__(i, (v[0][i][0], v[0][i][1], v[0][i][2] + Z)) for m, v in k.m.items() for i in range(before.get(m, 0), len(v[0]))]
    hall(-222, -52, 58, 62, 17, bays=2); hall(-150, -56, 52, 66, 20, bays=2, wall='concrete'); hall(-84, -54, 46, 58, 15, bays=2, wall='brick', roof='tile'); hall(-24, -52, 44, 54, 14, bays=2); hall(48, -58, 54, 60, 21, bays=2, wall='concrete'); hall(112, -54, 40, 52, 13, bays=1, wall='wall', roof='tile'); hall(168, -56, 44, 56, 15, bays=2); hall(232, -50, 48, 44, 12, bays=2, wall='brick', roof='tile')
    for x, w in ((-200, 40), (-120, 34), (-60, 30), (10, 36), (80, 30), (150, 34), (215, 40)): hall(x, -104, w, 18, 8 + (x % 3), wall='wall', roof='tile')
    # Three slipways.
    for x, l, w in ((190, 66, 17), (222, 52, 14), (250, 32, 11)):
        v = [(x - w / 2, 0, Z - .3), (x + w / 2, 0, Z - .3), (x + w / 2, l, -3), (x - w / 2, l, -3)]; k.add('concrete', v, [(0, 1, 2, 3)]); [k.box('concrete', x + q * w / 2, l / 2, -3, .7, l, 3 + Z) for q in (-1, 1)]; [k.add('steel', [(x + q * 2.4 - .1, 0, Z - .1), (x + q * 2.4 + .1, 0, Z - .1), (x + q * 2.4 + .1, l, -2.8), (x + q * 2.4 - .1, l, -2.8)], [(0, 1, 2, 3)]) for q in (-1, 1)]
    boat(k, 190, -14, 0, 30); 
    # Two floating docks; a frigate is out of the water in the larger one.
    for x, s, L, W, a in ((70, 96, 128, 31, 0), (-60, 84, 96, 25, 0)):
        k.at(x, s, 0, a); k.box('rust', 0, 0, -3, W, L, 4.6)
        for q in (-1, 1):
            k.box('hull', q * (W / 2 - 1.6), 0, 1.6, 3.2, L * .94, 11); k.rail('steel', [(q * (W / 2 - 3), -L * .46, 12.6), (q * (W / 2 - 3), L * .46, 12.6)]); [k.box('dark', q * (W / 2 - 1.6 + 1.62), t, 4, .1, 1.4, 1) for t in np.arange(-L * .42, L * .43, 8)]; [k.box('hull', q * (W / 2 - 1.6), t, 1.6, 3.6, .5, 11) for t in np.arange(-L * .44, L * .45, 12)]; k.box('lamp', q * (W / 2 - 1.6), L * .4, 12.6, 1, .6, .4)
        k.box('house', W / 2 - 1.6, -L * .2, 12.6, 3, 9, 3); k.box('glass', W / 2 - 1.6, -L * .2, 14, 3.1, 9.1, .9); k.at()
        for t in np.arange(-L * .4, L * .4, 5): k.box('wood', x, s + t, 1.6, 2.2, .9, 1.4)
    frigate(k, 70, 98, 0, 100, 5.0); boat(k, -60, 84, 0, 46); k.at()
    frigate(k, -150 + 17, 80, 0, 113); frigate(k, -150 - 17, 190, pi, 118); frigate(k, -150 + 17, 210, 0, 104); boat(k, 22, 40, 0, 44); boat(k, 22, 92, 0, 38); boat(k, -3, 60, pi, 40); boat(k, 132, 30, 0); boat(k, 132, 72, 0); boat(k, 108, 48, pi, 36); boat(k, 108, 96, pi, 30)
    for x, a in ((-190, 0), (-95, .3), (-20, -.4), (150, .2)): luffer(k, x, -10, a)
    luffer(k, -150, 60, 1.5, 22); luffer(k, 120, 60, -1.6, 18)
    # Stores on the quay: containers, plate stacks, vehicles.
    r = np.random.RandomState(5)
    for i in range(46): x, s = r.uniform(-270, 176), r.uniform(-20, -17.5); k.box(('blue', 'rust', 'orange', 'hull', 'white')[i % 5], x, s, Z, 2.44, 6.06, 2.6, turn=pi / 2 * (i % 2)); 
    for i in range(30): x = r.uniform(-270, 176); k.box('steel', x, -3.4 - r.rand(), Z, 2.4, 1.6, .5 + .5 * r.rand())
    for i in range(24): x, s = r.uniform(-270, 270), -89 - 3 * (i % 2); k.box(('white', 'dark', 'blue', 'house')[i % 4], x, s, Z + .3, 4.3, 1.8, .7); k.box('glass', x - .2, s, Z + 1, 2.4, 1.6, .55, .85)
    # Fence, gate and water tower on the land side.
    k.rail('steel', [(-279, -119, Z), (279, -119, Z)], 2.4, 5); [k.rod('concrete', (262 + 3 * math.cos(t), -96 + 3 * math.sin(t), Z), (262 + 2.4 * math.cos(t), -96 + 2.4 * math.sin(t), Z + 20), .3, n=6) for t in np.arange(6) * pi / 3]; k.rod('white', (262, -96, Z + 20), (262, -96, Z + 26), 5, 5, 20); k.ball('white', 262, -96, Z + 26, 5, .4, 20, True)
    for x in (-10, 40): k.rod('steel', (x, -112, Z), (x, -112, Z + 18), .12, .07, 6)
    k.add('ayyildiz', [(-10, -112, Z + 14.6), (-14.6, -112, Z + 14.4), (-14.6, -112, Z + 17.4), (-10, -112, Z + 17.6)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    emit(k, 'Tersane', {'ayyildiz': picture(flag(), 'bayrak')}); save('tersane')
if __name__ == '__main__':
    want = sys.argv[1:] or ['gemi', 'tersane']
    if 'gemi' in want: ship()
    if 'tersane' in want: yard()
