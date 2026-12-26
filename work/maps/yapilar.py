"""Buildings, roads, mosques and place names for the region, in 5 km cells.
Counts and footprints come from open data. Heights are estimated."""
import sys,gzip,json,struct,collections,numpy as np,pyarrow.parquet as pq,pyarrow.compute as pc,shapely
from shapely.geometry import LineString,box
from shapely.ops import linemerge
from scipy.spatial import cKDTree
from pathlib import Path
raw=Path(sys.argv[1]);out=Path(sys.argv[2]);src=Path(sys.argv[3])
L,B=35.2,36.97;W,E,N,S=-330000,60000,-170000,120000;C=5000;NX,NZ=(E-W)//C,(S-N)//C
rng=np.random.default_rng(27)
X=lambda a:(a-L)*89040;Z=lambda b:(B-b)*110970
adana=lambda x,z:(abs(x)<60000)&(abs(z)<50000)
def pack(name,cells):
 """u32 offsets for NX*NZ cells followed by the cell bodies."""
 head=np.zeros(NX*NZ+1,'<u4');body=[]
 for i in range(NX*NZ):b=cells.get(i,b'');body.append(b);head[i+1]=head[i]+len(b)
 a=gzip.compress(head.tobytes()+b''.join(body),9,mtime=0);(out/name).write_bytes(a);print(name,len(a),int(head[-1]))
def cellof(x,z):return ((z-N)//C).astype(int)*NX+((x-W)//C).astype(int)
# places
P=[]
for r in pq.read_table(raw/'places.parquet').to_pylist():
 g=shapely.from_wkb(r['geometry']);x,z=X(g.x),Z(g.y);n=(r['names'] or {}).get('primary')
 if n and r['class'] in('city','town','village','hamlet') and W<x<E and N<z<S:P.append([round(x),round(z),n,r['class'],r['population'] or 0])
json.dump([p[:4] for p in P if not adana(p[0],p[1])],open(src/'yerler.json','w'),ensure_ascii=False,separators=(',',':'))
print('places',collections.Counter(p[3] for p in P),[p[2] for p in P if p[3]=='city'])
# roads
kinds={'motorway':0,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'residential':5,'unclassified':5,'living_street':5}
t=pq.read_table(raw/'roads.parquet',columns=['class','subtype','geometry'])
groups=collections.defaultdict(list)
for c,s,g in zip(t['class'].to_pylist(),t['subtype'].to_pylist(),t['geometry'].to_pylist()):
 k=6 if s=='rail' and c in('standard_gauge','unknown') else kinds.get(c) if s=='road' else None
 if k is None:continue
 a=shapely.get_coordinates(shapely.from_wkb(g));groups[k].append(np.c_[X(a[:,0]),Z(a[:,1])])
cells=collections.defaultdict(list);count=collections.Counter();dirs=[]
major=[]
for k,ls in groups.items():
 m=linemerge([LineString(a) for a in ls]);m=list(getattr(m,'geoms',[m]))
 m=shapely.simplify(np.array(m,object),[7,7,7,8,9,11,9][k])
 for l in m:
  if k==5 and l.length<90:continue
  a=np.asarray(l.coords)
  if k<5:major.append((k,a))
  v=np.diff(a,axis=0);d=np.hypot(*v.T)
  for p,q,n in zip(a,v,d):
   for u in np.arange(.5,max(1,n/60))/max(1,n/60):dirs.append((*(p+q*u),np.arctan2(q[1],q[0])))
  x0,z0,x1,z1=l.bounds
  for i in range(max(0,int((x0-W)//C)),min(NX-1,int((x1-W)//C))+1):
   for j in range(max(0,int((z0-N)//C)),min(NZ-1,int((z1-N)//C))+1):
    ox,oz=W+i*C,N+j*C
    if adana(ox+C/2,oz+C/2):continue
    s=l if ox<=x0 and x1<=ox+C and oz<=z0 and z1<=oz+C else l.intersection(box(ox,oz,ox+C,oz+C))
    for b in getattr(s,'geoms',[s]):
     if b.geom_type!='LineString' or b.length<12:continue
     q=np.clip(np.rint((np.asarray(b.coords)-(ox,oz))*65535/C),0,65535).astype('<u2')
     for o in range(0,len(q)-1,254):
      e=q[o:o+255];cells[j*NX+i].append(bytes([k,len(e)])+e.tobytes());count[k]+=len(e)
print('road points',count);pack('ways.bin',{k:b''.join(v) for k,v in cells.items()})
dirs=np.array(dirs);tree=cKDTree(dirs[:,:2])
np.savez_compressed(raw/'major.npz',k=np.array([k for k,_ in major]),n=np.array([len(a) for _,a in major]),p=np.vstack([a for _,a in major]).astype('f4'))
# buildings
t=pq.read_table(raw/'buildings.parquet');b=t['bbox'].combine_chunks();f=lambda n:pc.struct_field(b,n).to_numpy()
x=X((f('xmin')+f('xmax'))/2);z=Z((f('ymin')+f('ymax'))/2);w=(f('xmax')-f('xmin'))*89040;d=(f('ymax')-f('ymin'))*110970
cl=np.array([v or '' for v in t['class'].to_pylist()]);sub=np.array([v or '' for v in t['subtype'].to_pylist()])
fl=t['num_floors'].to_numpy(zero_copy_only=False).astype('f4');hh=t['height'].to_numpy(zero_copy_only=False).astype('f4')
inside=(x>W)&(x<E)&(z>N)&(z<S)
mosque=inside&(cl=='mosque')
mq=np.c_[x,z,np.maximum(w,d)][mosque]
# Villages without a mapped mosque receive one near the centre.
mt=cKDTree(mq[:,:2]);extra=[]
for px_,pz_,n,c,_ in P:
 if c=='hamlet':continue
 if mt.query((px_,pz_))[0]>1300:extra.append((px_+rng.uniform(-60,60),pz_+rng.uniform(-60,60),17))
print('mosques',len(mq),'estimated',len(extra));mq=np.vstack([mq,extra])
g=collections.defaultdict(bytes)
for (u,v,s),i in zip(mq,cellof(mq[:,0],mq[:,1])):
 ox,oz=W+(i%NX)*C,N+(i//NX)*C;g[i]+=struct.pack('<HHBB',int((u-ox)*65535/C),int((v-oz)*65535/C),int(np.clip(s,9,60)),int(rng.integers(256)))
pack('mosques.bin',g)
house=inside&(cl!='mosque')&(w*d>26)&~np.isin(cl,['roof','storage_tank','silo','bunker','shelter'])
keep=house&(~adana(x,z)|(cl=='greenhouse'))
x,z,w,d,cl,sub,fl,hh=[a[keep] for a in(x,z,w,d,cl,sub,fl,hh)]
area=w*d*.8
# Rural settlements keep every building. City blocks keep the largest footprint
# of each 40 or 54 m square, which is all that can be told apart from the air.
km=((x+400000)//500).astype('i8')*10000+((z+400000)//500).astype('i8');_,inv,cn=np.unique(km,return_inverse=True,return_counts=True);rich=cn[inv]
step=np.where(rich>110,54,np.where(rich>45,40,9));order=np.argsort(-area)
key=step.astype('i8')*10**12+((x+400000)//step).astype('i8')*10**6+((z+400000)//step).astype('i8')
_,first=np.unique(key[order],return_index=True);sel=order[first];print('buildings',len(x),'→',len(sel));rich=rich[sel]
x,z,w,d,cl,sub,fl,hh,area=[a[sel] for a in(x,z,w,d,cl,sub,fl,hh,area)]
dens=rich*.5
big=cKDTree(np.array([p[:2] for p in P if p[3] in('city','town')]));bd,_=big.query(np.c_[x,z])
r=rng.random(len(x))
floors=np.where(area<95,1+(r>.6),np.where(dens>95,2+np.floor(r*r*(3+np.minimum(6,area/110))),1+np.floor(r*2.4)))
hot=(z>40000)&(x<-215000)&(area>170)&(dens>28);floors=np.where(hot,3+np.floor(r*7),floors)
floors=np.where(np.isin(cl,['apartments']),4+np.floor(r*7),floors);floors=np.where(cl=='hotel',5+np.floor(r*6),floors)
floors=np.where(np.nan_to_num(hh)>3,np.nan_to_num(hh)/3.15,floors);floors=np.where(np.nan_to_num(fl)>0,np.nan_to_num(fl),floors)
floors=np.clip(np.rint(floors),1,31).astype(int)
kind=np.where(cl=='greenhouse',3,np.where((cl=='industrial')|(cl=='warehouse')|(area>1500)|np.isin(cl,['cowshed','farm_auxiliary']),2,np.where(cl=='hotel',4,0)));floors[kind>1]=np.where(kind[kind>1]==4,floors[kind>1],2)
_,ni=tree.query(np.c_[x,z]);ang=dirs[ni,2]%np.pi;fold=np.minimum(ang%(np.pi/2),np.pi/2-ang%(np.pi/2))
# Undo the growth of the axis aligned box for a turned rectangle.
sc=1/(np.cos(fold)+np.sin(fold)*.8)
W2,D2=np.clip(w*sc,5,250),np.clip(d*sc,5,250);sw=(ang>np.pi/4)&(ang<3*np.pi/4);W2,D2=np.where(sw,D2,W2),np.where(sw,W2,D2)
ci=cellof(x,z);o=np.lexsort((-area,ci));rec=np.zeros(len(x),dtype=[('x','<u2'),('z','<u2'),('w','u1'),('d','u1'),('f','u1'),('a','u1')])
ox=W+(ci%NX)*C;oz=N+(ci//NX)*C
q5=lambda v:np.floor(v*1024/C).astype(int)*64+32
rec['x']=q5(x-ox);rec['z']=q5(z-oz);rec['w']=np.rint(W2/2)*2;rec['d']=np.rint(D2/2)*2;rec['f']=floors|kind<<5;rec['a']=((ang/np.pi*36).astype(int)%36)*7
rec,ci=rec[o],ci[o];g={}
for i in np.unique(ci):
 s=rec[np.searchsorted(ci,i):np.searchsorted(ci,i,'right')];
 # Struct of arrays, large footprints first so that detail levels take a prefix.
 g[int(i)]=b''.join(s[k].tobytes() for k in('x','z','w','d','f','a'))
print('largest cell',max(len(v)//8 for v in g.values()),collections.Counter(kind.tolist()));pack('homes.bin',g)
