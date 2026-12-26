"""Region between Adana, Alanya Gazipaşa and Konya. Elevation and coverage grids.
Reads the parquet extracts written by overture.py and Terrarium tiles. No imagery."""
import sys,math,gzip,json,numpy as np,pyarrow.parquet as pq,shapely
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
from pathlib import Path
raw=Path(sys.argv[1]);out=Path(sys.argv[2])
L,B=35.2,36.97
W,E,N,S=-330000,60000,-170000,120000
def put(name,a):(out/name).write_bytes(gzip.compress(a.tobytes(),9,mtime=0));print(name,a.shape,(out/name).stat().st_size)
def relief():
 xs=[int(p.stem.split('_')[0]) for p in (raw/'dem').iterdir()];ys=[int(p.stem.split('_')[1]) for p in (raw/'dem').iterdir()]
 x0,y0=min(xs),min(ys);D=np.zeros(((max(ys)-y0+1)*256,(max(xs)-x0+1)*256),'f4')
 for p in (raw/'dem').iterdir():
  i,j=map(int,p.stem.split('_'));t=np.asarray(Image.open(p).convert('RGB'),'f4')
  D[(j-y0)*256:(j-y0+1)*256,(i-x0)*256:(i-x0+1)*256]=np.maximum(0,t[...,0]*256+t[...,1]+t[...,2]/256-32768)
 lon=np.arange(W,E+1,200)/89040+L;lat=B-np.arange(N,S+1,200)/110970
 a=((lon+180)/360*1024-x0)*256-.5;b=((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)*512-y0)*256-.5
 h=nd.map_coordinates(nd.uniform_filter(D,2),np.meshgrid(b,a,indexing='ij'),order=1,mode='nearest')
 return np.rint(h).astype('<i4')
R=60;CW,CH=(E-W)//R,(S-N)//R+1
def px(a):return np.c_[((a[:,0]-L)*89040-W)/R,((B-a[:,1])*110970-N)/R]
def rows(n,cols=None):return pq.read_table(raw/(n+'.parquet'),columns=cols).to_pylist()
class Layer:
 def __init__(s):s.im=Image.new('L',(CW,CH));s.d=ImageDraw.Draw(s.im)
 def add(s,wkb,v,w=1):
  g=shapely.from_wkb(wkb)
  for q in getattr(g,'geoms',[g]):
   if q.geom_type=='Polygon':
    ring=px(shapely.get_coordinates(q.exterior))
    if len(ring)<3:continue
    if not q.interiors:s.d.polygon([tuple(p) for p in ring],v);continue
    lo=np.maximum(np.floor(ring.min(0))-1,0).astype(int);hi=np.minimum(np.ceil(ring.max(0))+2,(CW,CH)).astype(int)
    if (hi<=lo).any():continue
    m=Image.new('L',tuple(int(v) for v in hi-lo));e=ImageDraw.Draw(m);e.polygon([tuple(p) for p in ring-lo],255)
    for r in q.interiors:
     r=px(shapely.get_coordinates(r))-lo
     if len(r)>2:e.polygon([tuple(p) for p in r],0)
    s.im.paste(v,tuple(int(v) for v in lo),m)
   elif q.geom_type=='LineString':s.d.line([tuple(p) for p in px(shapely.get_coordinates(q))],v,w)
 def a(s,b=.7):return nd.gaussian_filter(np.asarray(s.im,'f4'),b)
def cover():
 land=rows('cover');lay={k:Layer() for k in('forest','shrub','barren','grass','crop','urban','wetland')}
 # The detailed level of each class only. Lower zooms repeat the same ground.
 for r in land:
  k=r['subtype'];c=r['cartography'] or {}
  if k in lay and (c.get('max_zoom') or 15)>=12:lay[k].add(r['geometry'],255)
 use=rows('use')
 for r in use:
  c=r['class']
  if c in('residential','commercial','retail','university','school'):lay['urban'].add(r['geometry'],200)
  elif c in('industrial','quarry','military'):lay['urban'].add(r['geometry'],110 if c=='military' else 255)
  elif c in('orchard','vineyard','park','cemetery'):lay['forest'].add(r['geometry'],150)
 sea,wet=Layer(),Layer()
 for r in rows('water'):
  c=r['class'];s=r['subtype']
  if s in('ocean',) or c in('ocean','sea','bay'):
   if s=='ocean':sea.add(r['geometry'],255)
  elif c in('swimming_pool','spring','waterfall','cape','wastewater','fountain'):continue
  else:wet.add(r['geometry'],{'stream':90,'ditch':70,'drain':70,'canal':150}.get(c,255),1)
 S0=np.asarray(sea.im)>127;return lay,S0,wet
if __name__=='__main__':
 h=relief();lay,sea,wet=cover()
 # Sea stays exactly level so the coastline is clean.
 X=np.clip(((np.arange(h.shape[1])*200)/R).astype(int),0,CW-1);Z=np.clip(((np.arange(h.shape[0])*200)/R).astype(int),0,CH-1)
 s2=sea[np.ix_(Z,X)];deep=nd.binary_erosion(s2,iterations=1);h[deep]=0;h[~s2&(h<1)]=1
 d=h.copy();d[:,1:]-=h[:,:-1];put('relief.bin',d.astype('<i2'))
 water=np.maximum(wet.a(.6),sea*255.);coast=nd.binary_dilation(sea,iterations=2)&~sea
 wood=np.clip(lay['forest'].a()*1.+lay['shrub'].a()*.42,0,255);town=lay['urban'].a(.9)
 dry=np.clip(lay['barren'].a(1)*1.+lay['grass'].a(1)*.55+coast*200.,0,255)
 # Over the sea the dry channel is unused, so it carries the shallow turquoise shelf.
 off=nd.distance_transform_edt(sea)*R;dry=np.where(sea,255*np.exp(-off/260),dry)
 q=lambda a,n:np.clip(np.rint(a/255*n),0,n).astype('u1')
 put('cover.bin',(q(town,3)|q(wood,3)<<2|q(water,3)<<4|q(dry,3)<<6))
 np.savez_compressed(raw/'grids.npz',h=h,sea=sea,water=water.astype('u1'),wood=wood.astype('u1'),town=town.astype('u1'),dry=dry.astype('u1'))
