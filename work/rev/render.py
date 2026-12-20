import os,sys,bpy
from pathlib import Path
here=Path(__file__).resolve().parent
exec(compile((here/'model.py').read_text(),'model.py','exec'))
def point(o,p):
 o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def camera(pos,target,mm):
 data=bpy.data.cameras.new(cfg);cam=bpy.data.objects.new(cfg,data);sc.collection.objects.link(cam);sc.camera=cam
 cam.location=pos;point(cam,target)
 if mm<0:data.type='ORTHO';data.ortho_scale=-mm
 else:data.lens=mm
 return cam
def area(n,x,y,z,p,w,h,color):
 d=bpy.data.lights.new(n,'AREA');d.energy=p;d.shape='RECTANGLE';d.size=w;d.size_y=h;d.color=color
 l=bpy.data.objects.new(n,d);sc.collection.objects.link(l);l.location=(x,y,z);point(l,(0,0,2))
collection('Studio')
sc.world=bpy.data.worlds.new('Photometric');sc.world.use_nodes=True
nt=sc.world.node_tree;tex=nt.nodes.new('ShaderNodeTexEnvironment');tex.image=bpy.data.images.load(str(OUT/'studio.exr'))
nt.links.new(tex.outputs[0],nt.nodes['Background'].inputs[0]);nt.nodes['Background'].inputs[1].default_value=.30
area('Üst ana ışık',-5,-6,11,1720,11,4.4,(1,.94,.86))
area('Sırt ışığı',4,6,8,1450,11,3.8,(.74,.87,1))
area('Ön',-9,4,5,946,6,3,(.87,.94,1))
area('Kenar ışığı',10,-5,5,680,8,2.85,(1,.83,.67))
area('Dolgu',0,-12,3,660,8,5,(.72,.85,1))
views={'profil':((0,-40,2.59),(-.4,0,2.59),-17.22,2.25),'iskelet':((-15,-27,10),(-.4,0,2.1),64,2.02),'ucak':((-15,-27,9),(-.4,0,2.0),66,1.92),'arka':((17,-23,10.4),(.31,0,2.3),62,1.95),'kuyruk':((11,-12,5.3),(5.1,0,3.19),75,1.56),'inis':((-3.6,-6.1,1.03),(-.6,0,.92),45,1.91),'motor':((11.52,-2.52,2.92),(6.43,0,2.11),53,1.72),'ust':((0,0,37),(-.4,0,1),-16.9,1.47),'alt':((0,0,-37),(-.4,0,1),-16.9,1.47),'sag':((8,30,5.08),(-.6,0,2.22),62,2.03),'burun':((-9,-8,4.21),(-3.85,0,2.09),65,1.8)}
# Match the 1680 × 638 photographic plate for silhouette comparison.
views['esleme']=((10/D,-42,259/D),(10/D,0,259/D),-1680/D,1680/638)
views['isaretL']=((2.14,-5.54,.94),(3.36,-.7,.97),69,2.12)
views['isaretR']=((3.21,5.51,.92),(3.18,.7,.97),78,2.12)
views['kapak']=((-5.84,6.23,1.31),(-2.47,.27,.96),58,1.95)
views['kumanda']=((14.1,-12.35,8.44),(3.14,-.6,2.66),54,1.77)
views['fren']=((10.7,-4.76,3.54),(5.71,-.43,2.03),66,1.82)
views['mekanik']=((9.44,-1.8,2.61),(5.85,-.829,2.03),77,1.86)
views['kanat']=((5.64,-10.25,8.9),(1.43,-2.5,1.96),57,1.79)
views['parasut']=((19.1,-49.7,12.55),(7.62,0,2.36),54,2.63)
views['kubbe']=((33,-20,7.3),(15,0,2.54),50,2.27)
if cfg in ('parasut','kubbe') or os.getenv('SAVE'):
 for n,xyz,w,wh,col in [('Kubbe yanal',(22,-7,6.5),1120,(6.7,5),(1,.935,.865)),('Kubbe kenar',(17,4,7),1570,(9,3.5),(.79,.86,1))]:
  area(n,*xyz,w,*wh,col)
  point(bpy.data.objects[n],(20,0,2.58))
if cfg not in ['alt','ust']:pad(mat('Zemin','656c75',.055,.55),(830,0,581),(120000,120000,6),0,'Stüdyo')
else:
 area('Alt',-2,1,-9,2600,12,5,(1,.91,.84))
 area('Alt detay',4,-4,-6,1260,6,2,(.88,.92,1))
 sc.render.film_transparent=True
cam=camera(*views[cfg][:3])
if cfg=='alt':cam.rotation_euler=(pi,0,0)
sc.render.engine='CYCLES';sc.cycles.samples=int(os.getenv('SAMPLES',6));sc.cycles.max_bounces=5
sc.cycles.use_denoising=False
sc.render.resolution_x=int(os.getenv('WIDTH',1360));sc.render.resolution_y=round(sc.render.resolution_x/views[cfg][-1])
sc.render.resolution_percentage=100;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.render.image_settings.file_format='PNG';sc.render.image_settings.quality=96
sc.render.filepath='//'+cfg+'.png' if os.getenv('SAVE') else str(ROOT/(cfg+'.png'))
if os.environ.get('SAVE'):
 # The initial viewport opens at the prepared camera. Packed textures work offline.
 for screen in bpy.data.screens:
  for ar in screen.areas:
   if ar.type=='VIEW_3D':
    sp=ar.spaces.active;sp.overlay.show_overlays=False
    sp.shading.color_type='TEXTURE'
    sp.shading.light='STUDIO'
    sp.shading.show_cavity=True
    sp.region_3d.view_perspective='CAMERA'
    sp.region_3d.view_camera_zoom=4
 sc['Gövde']='F-16C • 88-0021'
 sc['Açıklama']='Fotoğraf projeksiyonlu inceleme modeli. Kaynaklar ve lisanslar için Kaynaklar metnine bakın.'
 if (OUT/'kaynaklar.txt').exists():
  text=bpy.data.texts.new('Kaynaklar');text.write((OUT/'kaynaklar.txt').read_text())
 bpy.ops.file.pack_all()
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'AVGEEK-88-0021.blend'),compress=True)
if os.environ.get('RENDER','1')=='1':bpy.ops.render.render(write_still=True)

