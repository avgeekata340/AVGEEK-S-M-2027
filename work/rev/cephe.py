"""Building fronts, modelled in Blender and baked into two strips of tiles.

Every tile is one storey of a real kind of front, 6.4 m wide and 3.15 m high,
with its recesses, frames, sills, railings, coolers and shop windows in 3D.
  konya/cephe.webp   colour under an open sky (corners darken by themselves)
  konya/cephem.webp  R glass (.35-1 across the window), G window number / 8,
                     B depth of the surface, -.6 m to +.6 m
Run: <python with bpy> cephe.py OUTDIR
"""
import bpy, sys, os, math, random
OUT = sys.argv[-1]; W, H = 6.4, 3.15; PX, PY = 512, 256
random.seed(7)
S = bpy.context.scene

def wipe():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def paint_mat():
    m = bpy.data.materials.new('look'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear()
    out = n.new('ShaderNodeOutputMaterial'); d = n.new('ShaderNodeBsdfDiffuse'); a = n.new('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = 'tone'
    g = n.new('ShaderNodeNewGeometry'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 9; t.inputs['Detail'].default_value = 8
    r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7; r.inputs['To Min'].default_value = .88; r.inputs['To Max'].default_value = 1.05
    mul = n.new('ShaderNodeVectorMath'); mul.operation = 'SCALE'
    l.new(g.outputs['Position'], t.inputs['Vector']); l.new(t.outputs[0], r.inputs['Value']); l.new(a.outputs['Color'], mul.inputs[0]); l.new(r.outputs['Result'], mul.inputs['Scale'])
    l.new(mul.outputs[0], d.inputs['Color']); l.new(d.outputs[0], out.inputs[0]); return m
def mask_mat():
    m = bpy.data.materials.new('mask'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear()
    out = n.new('ShaderNodeOutputMaterial'); e = n.new('ShaderNodeEmission'); a = n.new('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = 'pane'
    s = n.new('ShaderNodeSeparateXYZ'); l.new(a.outputs['Vector'], s.inputs[0]); g = n.new('ShaderNodeNewGeometry'); p = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], p.inputs[0])
    def f(op, x, y):
        q = n.new('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((x, y)):
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: l.new(v, q.inputs[i])
        return q.outputs[0]
    # pane = (left edge, width or 0, number / 8)
    across = f('DIVIDE', f('SUBTRACT', p.outputs[0], s.outputs[0]), f('MAXIMUM', s.outputs[1], .001))
    red = f('MULTIPLY', f('ADD', f('MULTIPLY', across, .65), .35), f('GREATER_THAN', s.outputs[1], .01))
    blue = f('ADD', f('DIVIDE', f('MULTIPLY', p.outputs[1], -1), 1.2), .5)
    c = n.new('ShaderNodeCombineXYZ'); l.new(red, c.inputs[0]); l.new(s.outputs[2], c.inputs[1]); l.new(blue, c.inputs[2]); l.new(c.outputs[0], e.inputs['Color']); l.new(e.outputs[0], out.inputs[0]); return m
LOOK, MASK = paint_mat(), mask_mat()
CUBE = bpy.data.meshes.new('cube'); CUBE.from_pydata([(x, y, z) for x in (0, 1) for y in (0, 1) for z in (0, 1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); CUBE.materials.append(LOOK)
def disc(n=28):
    m = bpy.data.meshes.new('disc'); v = [(math.cos(i / n * 6.2832), y, math.sin(i / n * 6.2832)) for y in (0, 1) for i in range(n)]
    m.from_pydata(v, [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]); m.materials.append(LOOK); return m
DISC = disc()
def lin(c):
    c = c.lstrip('#'); v = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return [x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
def put(mesh, loc, scale, tone, pane=(0, 0, 0), turn=0):
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            o = bpy.data.objects.new('p', mesh); o.location = (loc[0] + i * W, loc[1], loc[2] + j * H); o.scale = scale; o.rotation_euler = (0, 0, turn)
            o['tone'] = lin(tone); o['pane'] = [float(pane[0] + i * W), float(pane[1]), float(pane[2])]; S.collection.objects.link(o)
def box(x0, x1, z0, z1, d0, d1, tone, pane=(0, 0, 0)): put(CUBE, (x0, -d1, z0), (x1 - x0, d1 - d0, z1 - z0), tone, pane)
def round_(x, z, d0, d1, r, tone): put(DISC, (x, -d1, z), (r, d1 - d0, r), tone)
count = 0
def glass(x0, x1, z0, z1, d, no): box(x0, x1, z0, z1, d - .02, d, '#0d1318', (x0, x1 - x0, no / 8))
def wall(holes, tone, d=0, back=-.6, lo=0, hi=H, x0=0, x1=W):
    xs = sorted({x0, x1, *[v for h in holes for v in h[:2]]}); zs = sorted({lo, hi, *[v for h in holes for v in h[2:]]})
    for a, b in zip(xs, xs[1:]):
        for c, e in zip(zs, zs[1:]):
            if not any(h[0] <= a and h[1] >= b and h[2] <= c and h[3] >= e for h in holes): box(a, b, c, e, back, d, tone)
def window(x0, x1, z0, z1, d, no, frame='#f1f0ea', split=(.5,), bars=(), t=.055):
    glass(x0, x1, z0, z1, d, no)
    for a, b, c, e in ((x0, x0 + t, z0, z1), (x1 - t, x1, z0, z1), (x0, x1, z0, z0 + t), (x0, x1, z1 - t, z1)): box(a, b, c, e, d, d + .06, frame)
    for s in split: m = x0 + (x1 - x0) * s; box(m - t * .7, m + t * .7, z0, z1, d, d + .07, frame)
    for s in bars: m = z0 + (z1 - z0) * s; box(x0, x1, m - t * .5, m + t * .5, d, d + .05, frame)
def cooler(x, z, d=0):
    box(x, x + .86, z, z + .58, d + .04, d + .36, '#e9e9e4'); round_(x + .33, z + .29, d + .3, d + .37, .235, '#8b9092'); round_(x + .33, z + .29, d + .3, d + .38, .07, '#4e5356')
    for k in range(5): box(x + .1, x + .56, z + .1 + k * .095, z + .112 + k * .095, d + .37, d + .385, '#c9ccca')
    for q in (.08, .72): box(x + q, x + q + .05, z - .07, z, d, d + .36, '#5a5e60')
    box(x + .8, x + .83, z - .5, z + .1, d, d + .035, '#dcdad2')
def pipe(x, tone='#cfcac0'): box(x, x + .1, 0, H, 0, .1, tone); box(x - .03, x + .13, 1.4, 1.46, 0, .12, '#8e8a82')

def t0():
    o = [(.62, 2.62, .98, 2.5), (3.82, 5.82, .98, 2.5)]; wall(o, '#e4e0d5'); box(0, W, 0, .12, 0, .05, '#cbc5b8')
    for k, (a, b, c, e) in enumerate(o):
        window(a, b, c, e, -.2, k + 1, split=(.36, .68) if k else (.5,), bars=(.74,))
        box(a - .1, b + .1, c - .09, c, -.2, .1, '#f3f0e8'); box(a - .05, b + .05, e, e + .1, 0, .04, '#d3cdc0'); box(a, b, e - .2, e, -.12, -.02, '#e9e7e0')
    cooler(2.78, 1.05); pipe(6.18)
def t1():
    o = [(.28, 5.3, 1.0, 2.62)]; wall(o, '#ebe9e3', x1=5.62); box(5.62, W, 0, H, -.6, .14, '#c19a62')
    for k in range(8): box(5.62, W, k * .394, k * .394 + .03, .1, .155, '#8d6c40')
    for k in range(3): a = .28 + k * 1.673; window(a, a + 1.673, 1.0, 2.62, -.24, k + 1, '#33383b', (.5,), (.76,) if k == 1 else ())
    box(.2, 5.38, .9, 1.0, -.24, .13, '#f6f4ee'); box(.2, 5.38, 2.62, 2.7, -.1, .3, '#e6e4de'); box(0, W, 0, .1, 0, .03, '#b8b3a9')
    for k in range(4): box(.28, 5.3, .22 + k * .15, .235 + k * .15, 0, .015, '#cfccc5')
def t2():
    o = [(.62 + k * 2.07, 1.66 + k * 2.07, .72, 2.72) for k in range(3)]; wall(o, '#eadfcd'); box(0, W, 0, .1, 0, .09, '#c9baa0'); box(0, W, .1, .16, 0, .05, '#d8cab1')
    for k, (a, b, c, e) in enumerate(o):
        wood = ('#3f6b52', '#7b4a32', '#3d5a78')[k]; window(a, b, c, e, -.22, k + 1, '#efe9db', (.5,), (.68,)); box(a - .12, b + .12, e, e + .17, 0, .1, '#d9ccb2'); box(a - .18, b + .18, e + .17, e + .22, 0, .16, '#cdbf a3'.replace(' ', '')); box(a - .1, b + .1, c - .1, c, -.22, .13, '#d9ccb2')
        for q in (a - .42, b + .04):
            box(q, q + .38, c, e, .02, .06, wood)
            for j in range(16): box(q + .05, q + .33, c + .07 + j * .12, c + .12 + j * .12, .05, .1, wood)
        if k == 1:
            box(a - .1, b + .1, c - .06, c - .02, 0, .34, '#3a3d40'); box(a - .1, b + .1, c + .78, c + .82, .3, .35, '#2f3335')
            for j in range(11): box(a - .08 + j * .12, a - .06 + j * .12, c - .04, c + .8, .31, .34, '#2f3335')
def t3():
    o = [(.2, 3.72, .16, 2.86), (4.4, 5.82, 1.0, 2.5)]; wall(o, '#e6e0d3'); box(.2, 3.72, .16, 2.86, -.6, -.52, '#cfc7b8')
    window(.42, 1.96, .16, 2.42, -.5, 1, split=(.5,), bars=()); window(2.3, 3.4, .95, 2.42, -.5, 2, split=(.5,)); window(4.4, 5.82, 1.0, 2.5, -.2, 3, split=(.5,), bars=(.75,)); box(4.3, 5.92, .91, 1.0, -.2, .1, '#f3f0e8')
    box(.08, 3.84, 0, .16, -.5, .42, '#efeae0')
    for z in (.32, 1.1): box(.1, 3.82, z, z + .045, .33, .38, '#565b5e')
    for k in range(27): box(.13 + k * .14, .152 + k * .14, .16, 1.1, .34, .37, '#565b5e')
    for x in (.1, 3.79): box(x, x + .03, 1.08, 1.12, -.5, .36, '#565b5e')
    box(.3, 3.6, 2.2, 2.21, -.05, -.035, '#dddddd')
    for x, w, h, t in ((.5, .36, .62, '#b8564a'), (.9, .3, .5, '#efeadd'), (1.28, .42, .7, '#4d6f94'), (2.62, .3, .55, '#d8c06a'), (2.98, .34, .66, '#e9e9ea')): box(x, x + w, 2.2 - h, 2.2, -.06, -.03, t)
    for x in (.35, 2.2, 3.3): box(x, x + .24, .16, .4, .05, .28, '#9a5a3c'); box(x - .04, x + .28, .4, .66, .02, .3, '#45693a')
    cooler(4.6, .2); pipe(6.18)
def t4():
    wall([(.32, 2.2, .75, 2.62)], '#5b6166', x1=2.55); wall([], '#eeece6', x0=2.55)
    window(.32, 2.2, .75, 2.62, -.2, 1, '#23282c', (.36, .68)); box(.25, 2.27, .67, .75, -.2, .06, '#23282c')
    for k in range(6): box(0, 2.55, .1 + k * .53, .115 + k * .53, 0, .012, '#474d52')
    box(2.7, 6.2, 0, .2, 0, .5, '#f7f6f2'); box(2.7, 6.2, 2.86, H, 0, .5, '#f7f6f2')
    glass(2.76, 6.14, 1.0, 2.84, .4, 2); box(2.76, 6.14, .2, 1.0, 0, .4, '#a9b8c1')
    for k in range(6): x = 2.72 + k * .677; box(x, x + .06, .2, 2.86, .4, .48, '#fbfbf8')
    box(2.7, 6.2, .97, 1.03, .4, .5, '#fbfbf8'); box(2.7, 6.2, 2.4, 2.43, .4, .47, '#fbfbf8'); box(2.7, 6.2, .55, .58, .4, .45, '#dfe5e8')
    pipe(2.58, '#8d9296')
def t5():
    box(0, W, 0, H, -.6, 0, '#c4c9ca')
    for k in range(32): box(k * .2, k * .2 + .1, 0, H, 0, .05, '#ccd1d2')
    box(0, W, 0, .06, 0, .08, '#8d9496')
    for k in range(16): round_(k * .4 + .15, 1.6, .02, .065, .018, '#7d8487')
def t6():
    # Unitised curtain wall: a spandrel over the slab, then one tall pane.
    for k in range(4):
        x = k * 1.6; glass(x, x + 1.6, .82, H, -.02, k + 1); box(x, x + 1.6, 0, .82, -.05, -.03, '#2b3a46')
        box(x - .035, x + .035, 0, H, -.05, .13, '#c3cbd0'); box(x + .035, x + 1.565, .8, .85, -.05, .05, '#aeb7bd'); box(x + .035, x + 1.565, -.025, .025, -.05, .05, '#aeb7bd'); box(x + .035, x + 1.565, 2.42, 2.44, -.03, .01, '#7f8a92')
    box(0, W, .76, .8, 0, .22, '#d2d8db')
def t7():
    # A shop: plinth, two display windows, a door between, sign and awning box.
    wall([(.2, 6.2, .08, 2.38)], '#d6d0c4'); box(0, W, 0, .1, 0, .06, '#6f6a62')
    glass(.26, 2.56, .5, 2.34, -.16, 1); glass(2.66, 3.74, .1, 2.34, -.34, 2); glass(3.84, 6.14, .5, 2.34, -.16, 3); box(.2, 2.6, .08, .5, -.5, -.08, '#4c4a47'); box(3.8, 6.2, .08, .5, -.5, -.08, '#4c4a47')
    for x in (.2, 1.38, 2.56, 3.74, 4.97, 6.14): box(x, x + .07, .08, 2.38, -.3, -.06, '#30343a')
    box(3.18, 3.22, .1, 2.34, -.34, -.28, '#30343a'); box(3.05, 3.08, .95, 1.35, -.3, -.24, '#d9dcde'); box(.2, 6.2, 2.32, 2.4, -.3, -.02, '#30343a')
    box(.12, 6.28, 2.44, 3.02, 0, .16, '#ffffff', (0, 0, 1)); box(.08, 6.32, 3.02, 3.09, 0, .3, '#b9bcbd')
    for x in (1.1, 3.2, 5.3): box(x, x + .03, 3.03, 3.06, .2, .52, '#3c4043'); box(x - .09, x + .12, 2.96, 3.04, .44, .56, '#3c4043')

S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.use_denoising = False; S.render.resolution_x = PX; S.render.resolution_y = PY; S.render.resolution_percentage = 100
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGB'; S.view_settings.look = 'None'; S.render.film_transparent = False
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; BG = w.node_tree.nodes['Background']
for i, make in enumerate((t0, t1, t2, t3, t4, t5, t6, t7)):
    wipe(); make()
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.type = 'ORTHO'; cam.location = (W / 2, -5, H / 2); cam.rotation_euler = (math.pi / 2, 0, 0)
    cam.data.ortho_scale = W; S.render.pixel_aspect_x = 1; S.render.pixel_aspect_y = (H / PY) / (W / PX)
    for name, mat, spp, vt, bg in (('look', LOOK, 96, 'Standard', 1), ('mask', MASK, 24, 'Raw', 0)):
        CUBE.materials[0] = mat; DISC.materials[0] = mat; S.view_settings.view_transform = vt; S.cycles.samples = spp; BG.inputs[0].default_value = (bg, bg, bg, 1); BG.inputs[1].default_value = 1.15
        S.render.filepath = os.path.join(OUT, f'{name}{i}.png'); bpy.ops.render.render(write_still=True)
# Side by side: colour lightly packed, the mask without any loss.
from PIL import Image
for name, file, how in (('look', 'cephe.webp', dict(quality=90, method=6)), ('mask', 'cephem.webp', dict(lossless=True, method=6))):
    strip = Image.new('RGB', (PX * 8, PY))
    for i in range(8): strip.paste(Image.open(os.path.join(OUT, f'{name}{i}.png')).convert('RGB'), (i * PX, 0))
    strip.save(os.path.join(OUT, file), **how)
