"""Ottoman mosques (Blender): konya/cami.glb. Metres, z up, courtyard towards +x.
Meshes: ulu (great imperial mosque, 50 m hall, four minarets), uluk (its far version),
semt (neighbourhood mosque, 20 m hall), semtk (far version). Run: python cami.py, then paketle.py cami"""
import bpy, math, sys
from gemi import Kit, emit, clear, save, COL
pi = math.pi
COL.update(stone=(.77, .71, .6, .82, 0), marble=(.8, .79, .75, .6, 0), lead=(.11, .155, .17, .55, .35), gold=(.58, .37, .07, .35, .6), pane=(.03, .045, .06, .25, 0), wood=(.12, .06, .03, .7, 0), paving=(.5, .47, .42, .9, 0))

def dome(k, x, y, z, r, sq=.8, n=24, rows=7, a0=0, a1=2 * pi, rib=0, m='lead'):
    v, f = [], []; full = abs(a1 - a0 - 2 * pi) < 1e-6; c = n if full else n + 1
    for i in range(rows + 1):
        t = pi / 2 * i / rows
        for j in range(c):
            q = a0 + (a1 - a0) * j / n; R = r * math.cos(t) * (1 - (rib if j % 2 else 0)); v.append((x + R * math.cos(q), y + R * math.sin(q), z + r * sq * math.sin(t)))
    for i in range(rows):
        for j in range(n): b = (j + 1) % c; f.append((i * c + j, i * c + b, (i + 1) * c + b, (i + 1) * c + j))
    k.add(m, v, f)
def drum(k, m, x, y, z0, z1, r, n=24, r2=None, cap=True): k.rod(m, (x, y, z0), (x, y, z1), r, r2, n, cap)
def alem(k, x, y, z, s, fine):
    k.rod('gold', (x, y, z - .2 * s), (x, y, z + 2.6 * s), .09 * s, .05 * s, 6)
    if not fine: return
    for h, r in ((.35, .34), (.95, .25), (1.4, .17)): k.ball('gold', x, y, z + h * s, r * s, .85, 10)
    N = 10; v = []
    for i in range(N + 1):  # crescent, open towards the top
        t = math.radians(-240 + 300 * i / N); w = .13 * math.sin(pi * i / N) + .01
        for q in (-w, w): v.append((x, y + (.42 + q) * s * math.cos(t), z + (2.75 + (.42 + q) * math.sin(t)) * s))
    k.add('gold', v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(N)])
def arch(w, h, n=6):  # pointed Ottoman arch, foot at 0
    pts = [(w / 2, 0), (w / 2, h - w * .58)]
    for i in range(1, n): t = pi * i / n; pts.append((w / 2 * math.cos(t), h - w * .58 + w * .58 * math.sin(t) ** .85))
    return pts + [(-w / 2, h - w * .58), (-w / 2, 0)]
def window(k, x, y, z, a, w, h, fine=True, rim=.28, m='marble', pane='pane'):
    n = (math.cos(a), math.sin(a)); t = (-n[1], n[0]); at = lambda u, v, d: (x + t[0] * u + n[0] * d, y + t[1] * u + n[1] * d, z + v)
    p = arch(w, h, 6 if fine else 2); k.add(pane, [at(u, v, .05) for u, v in p], [tuple(range(len(p)))])
    if not fine: return
    o = arch(w + rim * 2, h + rim * 1.3, 6); L = len(p); v = [at(*q, .2) for q in p] + [at(*q, .2) for q in o] + [at(*q, .03) for q in p] + [at(*q, 0) for q in o]; f = []
    for i in range(L - 1): f += [(i, i + 1, L + i + 1, L + i), (i, i + 1, 2 * L + i + 1, 2 * L + i), (L + i, L + i + 1, 3 * L + i + 1, 3 * L + i)]
    k.add(m, v, f)
    # Stone lattice of the glazing.
    k.add(m, [at(u, v, .09) for u, v in ((-.05, 0), (.05, 0), (.05, h * .97), (-.05, h * .97))], [(0, 1, 2, 3)])
    for q in (.33, .62): k.add(m, [at(u, v, .09) for u, v in ((-w / 2, h * q), (w / 2, h * q), (w / 2, h * q + .1), (-w / 2, h * q + .1))], [(0, 1, 2, 3)])
def cornice(k, w, l, z, x=0, y=0, s=1, m='marble'):
    k.box(m, x, y, z, w + .5 * s, l + .5 * s, .35 * s); k.box(m, x, y, z + .35 * s, w + 1.1 * s, l + 1.1 * s, .4 * s)
def minaret(k, x, y, s, H, balconies, fine):
    n = 16 if fine else 7; r = 1.75 * s
    k.box('stone', x, y, -1, 2.5 * r, 2.5 * r, 1 + H * .2); k.rod('stone', (x, y, H * .2), (x, y, H * .265), r * 1.32, r, n, False)
    if fine: k.box('marble', x, y, H * .2 - .3, 2.62 * r, 2.62 * r, .4)
    if fine:  # fluted shaft
        N = 24; v = [(x + rr * (1 - (.055 if j % 2 else 0)) * math.cos(j * 2 * pi / N), y + rr * (1 - (.055 if j % 2 else 0)) * math.sin(j * 2 * pi / N), z) for z, rr in ((H * .255, r), (H * .8, r * .8)) for j in range(N)]
        k.add('stone', v, [(j, (j + 1) % N, N + (j + 1) % N, N + j) for j in range(N)])
    else: k.rod('stone', (x, y, H * .255), (x, y, H * .8), r, r * .8, n, False)
    for q in balconies:
        z = H * q; R = r * (1.02 - .24 * (q - .25) / .55)
        if fine:
            for i in range(4): k.rod('marble', (x, y, z - 1.5 * s + i * .38 * s), (x, y, z - 1.12 * s + i * .38 * s), R * (1.04 + i * .13), R * (1.13 + i * .14), n)  # muqarnas
            k.rod('marble', (x, y, z), (x, y, z + .18 * s), R * 1.62, R * 1.62, n); k.rod('stone', (x, y, z + .18 * s), (x, y, z + 1.15 * s), R * 1.56, R * 1.56, n, False); k.rod('marble', (x, y, z + 1.1 * s), (x, y, z + 1.25 * s), R * 1.62, R * 1.62, n, False)
            k.box('wood', x + R * .95, y, z + .2 * s, .3, .8 * s, 1.9 * s)
        else: k.rod('stone', (x, y, z - 1.4 * s), (x, y, z), R, R * 1.6, n); k.rod('stone', (x, y, z), (x, y, z + 1.1 * s), R * 1.6, R * 1.6, n, False)
    k.rod('marble', (x, y, H * .8), (x, y, H * .808), r * .92, r * .92, n); k.rod('lead', (x, y, H * .806), (x, y, H * .975), r * .92, .08, n, False); alem(k, x, y, H * .97, .55 * s, fine)
def ring(k, x, y, z, r, count, w, h, fine, m='stone', turn=0):  # windows round a drum with buttresses between
    for i in range(count):
        a = turn + (i + .5) * 2 * pi / count; window(k, x + r * math.cos(a), y + r * math.sin(a), z, a, w, h, fine, .14)
        if fine: b = turn + i * 2 * pi / count; k.box(m, x + (r + .25) * math.cos(b), y + (r + .25) * math.sin(b), z - .5, .9, .55, h + 1.1, .9, .9, b)

def great(fine):
    k = Kit(); N = 40 if fine else 14; W = 50; H = 17.5; e = W / 2
    if fine:
        k.box('paving', 25, 0, -.6, 120, 70, .74)
        for q in range(3): k.box('marble', 86.2 + q * .45, 0, .1 + .18 * (2 - q), 1.2, 14, .2)
    k.box('stone', 0, 0, -3, W, W, H + 3)
    if fine: k.box('marble', 0, 0, .1, W + .9, W + .9, 1.1); cornice(k, W, W, H); cornice(k, W, W, 8.6, s=.45)
    for sd in range(4):
        a = sd * pi / 2; c, s = math.cos(a), math.sin(a); P = lambda d, u: (d * c - u * s, d * s + u * c)
        for i in range(8 if fine else 5):
            u = (i - 3.5) * 5.6 if fine else (i - 2) * 9
            if sd == 0 and abs(u) < 3: continue
            window(k, *P(e, u), 2.2, a, 1.9, 4.6, fine); window(k, *P(e, u), 10.2, a, 1.9, 5, fine)
        if fine and sd != 0:
            for i in range(5): k.box('stone', *P(e + .7, (i - 2) * 11.2), 0, 1.5 if sd % 2 == 0 else 1.7, 1.7 if sd % 2 == 0 else 1.5, H - 1.6, .82)
        # Tympanum, half dome and its two exedrae.
        k.box('stone', *P(11, 0), H, *((18, 31) if sd % 2 == 0 else (31, 18)), 3.4); dome(k, *P(13.2, 0), H + 6.2, 12.2, .72, 32 if fine else 12, 6 if fine else 3, a - pi / 2, a + pi / 2, .012 if fine else 0)
        v = 24 if fine else 9; vs = [(P(13.2 + 12.0 * math.cos(t), 12.0 * math.sin(t)), z) for z in (H + 3, H + 6.4) for t in [pi * i / v - pi / 2 for i in range(v + 1)]]
        k.add('stone', [(*p, z) for p, z in vs], [(i, i + 1, v + 2 + i, v + 1 + i) for i in range(v)])
        for i in range(9 if fine else 0): t = (i - 4) * pi / 10.4; p = P(13.2 + 12.05 * math.cos(t), 12.05 * math.sin(t)); window(k, *p, H + 3.7, a + t, 1.25, 2.1, True, .13)
        for q in (-1, 1):
            if fine: drum(k, 'stone', *P(20.2, q * 11.6), H, H + 2.6, 4.7, 20)
            dome(k, *P(20.2, q * 11.6), H + (2.6 if fine else 0), 4.75, .72, 20 if fine else 8, 5 if fine else 2)
    # Pier towers round the main dome, corner domes.
    for q in (-1, 1):
        for r in (-1, 1):
            k.box('stone', q * 12.6, r * 12.6, H, 6.4, 6.4, 9.4); k.rod('stone', (q * 12.6, r * 12.6, H + 9.4), (q * 12.6, r * 12.6, H + 14.4), 2.7, 2.6, 8); dome(k, q * 12.6, r * 12.6, H + 14.4, 2.85, 1.1, 16 if fine else 8, 5 if fine else 2)
            if fine: cornice(k, 6.4, 6.4, H + 9.4, q * 12.6, r * 12.6, .5); k.rod('marble', (q * 12.6, r * 12.6, H + 14.2), (q * 12.6, r * 12.6, H + 14.6), 3, 3, 8); alem(k, q * 12.6, r * 12.6, H + 17.4, .4, True); ring(k, q * 19.8, r * 19.8, H + .7, 4.3, 10, .8, 1.5, True)
            drum(k, 'stone', q * 19.8, r * 19.8, H, H + 2.9, 4.3, 20 if fine else 8); dome(k, q * 19.8, r * 19.8, H + 2.9, 4.6, .82, 24 if fine else 8, 6 if fine else 2, rib=.01 if fine else 0)
    k.box('stone', 0, 0, H, 27, 27, 11.2); drum(k, 'stone', 0, 0, H + 11, H + 15.4, 13.2, N)
    ring(k, 0, 0, H + 11.7, 13.2, 28 if fine else 14, 1.35, 2.9, fine)
    if fine: drum(k, 'marble', 0, 0, H + 15.2, H + 15.75, 13.9, N)
    dome(k, 0, 0, H + 15.6, 13.6, .8, 72 if fine else 18, 14 if fine else 5, rib=.018 if fine else 0); alem(k, 0, 0, H + 26.3, 1.7, fine)
    # Courtyard: walls, arcade with a dome over every bay, fountain, three gates.
    x0, x1, h, d = e, 80.0, 8.6, 6.2; cx = (x0 + x1) / 2; L = x1 - x0
    for q in (-1, 1): k.box('stone', cx, q * (e - .5), -2, L, 1, h + 2)
    k.box('stone', x1 - .5, 0, -2, 1, W, h + 2)
    for q in (-1, 1): k.box('stone', cx, q * (e - d / 2), h - 1.1, L, d, 1.3)
    k.box('stone', x1 - d / 2, 0, h - 1.1, d, W - 2 * d, 1.3); k.box('stone', x0 + d / 2, 0, h + .6, d, W - 2 * d, 1.5)
    if fine: k.box('marble', cx + 0, 0, .1, L - 2 * d, W - 2 * d, .16)
    bays = [(x0 + d * .5 + i * (L - d) / 8, q * (e - d / 2), h) for i in range(9) for q in (-1, 1)] + [(x1 - d / 2, (i - 2.5) * 6.2, h) for i in range(6)] + [(x0 + d / 2, (i - 2.5) * 6.2, h + 2) for i in range(6)]
    for x, y, z in bays:
        if fine: drum(k, 'stone', x, y, z, z + .7, 2.75, 12)
        dome(k, x, y, z + (.6 if fine else 0), 2.75, .78, 14 if fine else 6, 4 if fine else 2)
    if fine:
        def arcade(a, b, n, top):
            t = ((b[0] - a[0]) / n, (b[1] - a[1]) / n); l = math.hypot(*t); u = (t[0] / l, t[1] / l)
            for i in range(n + 1):
                x, y = a[0] + t[0] * i, a[1] + t[1] * i; k.rod('marble', (x, y, .2), (x, y, .7), .52, .42, 8); k.rod('marble', (x, y, .7), (x, y, top - 3.1), .34, .3, 10, False); k.rod('marble', (x, y, top - 3.1), (x, y, top - 2.4), .32, .6, 8)
                if i == n: continue
                p = [(q + l / 2, v) for q, v in arch(l - 1.1, 2.3, 8)][::-1]; v = []
                for q, zz in p:
                    for th in (-.35, .35):
                        for zc in (zz, 2.75): v.append((x + u[0] * q - u[1] * th, y + u[1] * q + u[0] * th, top - 2.5 + zc))
                f = []
                for j in range(len(p) - 1): m = j * 4; f += [(m, m + 4, m + 5, m + 1), (m + 2, m + 6, m + 7, m + 3), (m, m + 4, m + 6, m + 2)]
                k.add('stone', v, f)
        i0, i1, y1 = x0 + d, x1 - d, e - d
        arcade((i0, -y1), (i1, -y1), 7, h); arcade((i0, y1), (i1, y1), 7, h); arcade((i1, -y1), (i1, y1), 6, h); arcade((i0, -y1), (i0, y1), 6, h + 1.7)
        for i in range(9):
            for q in (-1, 1):
                x = x0 + 3 + i * 6; 
                if i == 4: continue
                window(k, x, q * e, 1.3, q * pi / 2, 1.5, 2.6); window(k, x, q * e, 5, q * pi / 2, 1.3, 2.3)
        for i in range(8): y = (i - 3.5) * 6; abs(y) > 4 and (window(k, x1, y, 1.3, 0, 1.5, 2.6), window(k, x1, y, 5, 0, 1.3, 2.3))
        for q in (-1, 1): k.box('marble', cx, q * e, h + .1, L, .7, .4)
        k.box('marble', x1, 0, h + .1, .7, W, .4)
        for x, y, a in ((x1, 0, 0), (x0 + 27, e, pi / 2), (x0 + 27, -e, -pi / 2)):
            g = (2.4, 8) if a == 0 else (8, 2.4); k.box('marble', x, y, -.5, *g, 13); cornice(k, *g, 12.4, x, y, .6); p = (x + math.cos(a) * 1.2, y + math.sin(a) * 1.2); window(k, *p, .2, a, 3.6, 7.6, True, .5, 'stone', 'wood')
        window(k, e, 0, .2, 0, 4.2, 9, True, .6, 'marble', 'wood')
    f = (x0 + 27.5, 0); drum(k, 'marble', *f, 0, 2.4, 2.5, 12 if fine else 8); drum(k, 'lead', *f, 5, 5.5, 4.7, 12 if fine else 8, 3.4); dome(k, *f, 5.4, 3.4, .6, 16 if fine else 8, 4 if fine else 2)
    if fine:
        for i in range(12): a = i * pi / 6; k.rod('marble', (f[0] + 4 * math.cos(a), f[1] + 4 * math.sin(a), .2), (f[0] + 4 * math.cos(a), f[1] + 4 * math.sin(a), 5.1), .16, .16, 6, False)
        alem(k, *f, 7.4, .35, True)
    for q in (-1, 1): minaret(k, e + 1.2, q * (e + .2), 1.05, 71, (.44, .57, .7), fine); minaret(k, x1 - .5, q * (e - .2), .95, 60, (.5, .67), fine)
    return k

def local(fine):
    k = Kit(); W = 20; H = 7.2; e = 10; n = 24 if fine else 9
    k.box('stone', 0, 0, -2, W, W, H + 2)
    if fine:
        k.box('paving', 4, 0, -.5, 36, 30, .62); k.box('marble', 0, 0, .1, 20.5, 20.5, .6); cornice(k, W, W, H, s=.55)
    for sd in range(4):
        a = sd * pi / 2; c, s = math.cos(a), math.sin(a); P = lambda d, u: (d * c - u * s, d * s + u * c)
        for i in range(3):
            u = (i - 1) * 6
            if sd == 0: (window(k, *P(e, u), 4.6, a, 1.1, 2, fine, .15) if i != 1 or not fine else 0); continue
            window(k, *P(e, u), 1, a, 1.3, 2.4, fine, .18); window(k, *P(e, u), 4.3, a, 1.1, 2.3, fine, .15)
        if fine: k.box('stone', *P(6.3, 0), H, *((4.4, 13) if sd % 2 == 0 else (13, 4.4)), 1.3)
        for q in (-1, 1):
            if sd < 2: x, y = P(7.6, 7.6 * q); x, y = (7.6 * q, 7.6 if sd else -7.6); k.rod('stone', (x, y, H), (x, y, H + 1), 2.2, 2.1, 12 if fine else 6); dome(k, x, y, H + 1, 2.3, .85, 14 if fine else 6, 4 if fine else 2)
    k.rod('stone', (0, 0, H), (0, 0, H + 2), 9, 8.3, 8); drum(k, 'stone', 0, 0, H + 1.9, H + 4.2, 7.3, n)
    ring(k, 0, 0, H + 2.3, 7.3, 12 if fine else 8, .85, 1.5, fine)
    if fine: drum(k, 'marble', 0, 0, H + 4.1, H + 4.45, 7.7, n)
    dome(k, 0, 0, H + 4.35, 7.5, .8, 40 if fine else 11, 8 if fine else 4, rib=.012 if fine else 0); alem(k, 0, 0, H + 10.2, .8, fine)
    # Portico of five bays over marble columns, wash place beside it.
    k.box('stone', 12.3, 0, 4.1, 4.6, 19, 1.1)
    for i in range(5 if fine else 3): y = (i - 2) * 3.7 if fine else (i - 1) * 6; dome(k, 12.3, y, 5.2, 1.75 if fine else 2.4, .8, 12 if fine else 6, 3 if fine else 2)
    for i in range(6 if fine else 4):
        y = (i - 2.5) * 3.7 if fine else (i - 1.5) * 6.1; k.rod('marble', (14.2, y, 0), (14.2, y, 4.2), .24, .22, 8 if fine else 4, False)
        if fine: k.rod('marble', (14.2, y, 3.7), (14.2, y, 4.15), .25, .5, 8)
    window(k, e, 0, .15, 0, 2.2, 3.7, fine, .3, 'marble', 'wood')
    if fine:
        k.rod('marble', (17.5, -9, 0), (17.5, -9, 1.1), 1.2, 1.2, 8); dome(k, 17.5, -9, 3.2, 2.3, .5, 12, 3); [k.rod('marble', (17.5 + 1.9 * math.cos(i * pi / 3), -9 + 1.9 * math.sin(i * pi / 3), 0), (17.5 + 1.9 * math.cos(i * pi / 3), -9 + 1.9 * math.sin(i * pi / 3), 3.3), .1, .1, 5, False) for i in range(6)]
    minaret(k, 11.4, 9.6, .62, 36, (.52, .7), fine)
    return k
if __name__ == '__main__':
    clear()
    for name, make, fine in (('ulu', great, 1), ('uluk', great, 0), ('semt', local, 1), ('semtk', local, 0)):
        k = make(fine); emit(k, name); print(name, sum(len(f) - 2 for _, fs, _ in k.m.values() for f in fs), {m: sum(len(f) - 2 for f in v[1]) for m, v in k.m.items()})
    save('cami')
