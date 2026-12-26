"""All of Turkey: elevation at 500 m, land cover at 250 m, airport ground plans and towns.
Terrarium elevation tiles, ESA WorldCover 2021 (CC BY 4.0), Overture Maps, OurAirports.
usage: turkiye.py raw-dir out-dir [dem cover airports places]"""
import sys,io,math,gzip,json,csv,time,collections,concurrent.futures as cf,numpy as np,requests
from pathlib import Path
from PIL import Image
raw=Path(sys.argv[1]);out=Path(sys.argv[2]);raw.mkdir(parents=True,exist_ok=True);out.mkdir(parents=True,exist_ok=True)
L,B=35.2,36.97;W,E,N,S=-875000,875000,-605000,155000
X=lambda lon:(lon-L)*89040;Z=lambda lat:(B-lat)*110970
def put(name,a):(out/name).write_bytes(gzip.compress(a.tobytes(),9,mtime=0));print(name,a.shape,(out/name).stat().st_size,flush=True)
def dem():
 z=8;n=1<<z;fx=lambda l:(l+180)/360*n;fy=lambda b:(1-math.asinh(math.tan(math.radians(b)))/math.pi)/2*n
 lon=np.arange(W,E+1,500)/89040+L;lat=B-np.arange(N,S+1,500)/110970
 xs=range(int(fx(lon[0])),int(fx(lon[-1]))+1);ys=range(int(fy(lat[0])),int(fy(lat[-1]))+1)
 D=np.zeros((len(ys)*256,len(xs)*256),'f4')
 def get(a):
  r=requests.get('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'%(z,*a),timeout=60);r.raise_for_status()
  p=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB'),'f4');return a,p[...,0]*256+p[...,1]+p[...,2]/256-32768
 with cf.ThreadPoolExecutor(12) as ex:
  for (i,j),t in ex.map(get,[(i,j) for i in xs for j in ys]):D[(j-ys[0])*256:(j-ys[0]+1)*256,(i-xs[0])*256:(i-xs[0]+1)*256]=t
 from scipy.ndimage import map_coordinates
 a=(fx(lon)-xs[0])*256-.5;b=((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)*n/2-ys[0])*256-.5
 h=map_coordinates(np.maximum(D,0),np.meshgrid(b,a,indexing='ij'),order=1,mode='nearest')
 h=np.rint(h).astype('<i2');d=h.copy();d[:,1:]-=h[:,:-1];put('relief.bin',d);np.save(raw/'h.npy',h)
R=250;CW,CH=(E-W)//R,(S-N)//R
def cover():
 import rasterio
 from rasterio.enums import Resampling
 # fractions of each class per cell: town, wood, water, dry
 acc=np.zeros((4,CH,CW),'f4');hits=np.zeros((CH,CW),'f4')
 lon0,lon1=W/89040+L,E/89040+L;lat0,lat1=B-S/110970,B-N/110970
 def one(a):
  la,lo=a;url='/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N%02dE%03d_Map.tif'%(la,lo)
  for t in range(4):
   try:
    with rasterio.open(url) as f:return a,f.read(1,out_shape=(3000,3000),resampling=Resampling.nearest)
   except Exception as e:
    if 'does not exist' in str(e) or '404' in str(e) or '403' in str(e):return a,None
    time.sleep(2+t*3);err=e
  raise err
 tiles=[(la,lo) for la in range(int(lat0//3*3),int(lat1)+1,3) for lo in range(int(lon0//3*3),int(lon1)+1,3)]
 with cf.ThreadPoolExecutor(6) as ex:
  for (la,lo),m in ex.map(one,tiles):
   print('tile',la,lo,None if m is None else m.shape,flush=True)
   x=(X(lo+(np.arange(3000)+.5)/1000)-W)//R;z=(Z(la+3-(np.arange(3000)+.5)/1000)-N)//R
   okx=(x>=0)&(x<CW);okz=(z>=0)&(z<CH)
   if not okx.any() or not okz.any():continue
   if m is None:m=np.full((3000,3000),80,'u1')
   m=m[np.ix_(okz,okx)];xi=x[okx].astype(int);zi=z[okz].astype(int)
   key=(zi[:,None]*CW+xi[None,:]).ravel();u,inv=np.unique(key,return_inverse=True);inv=inv.ravel();v=m.ravel()
   hits.ravel()[u]+=np.bincount(inv)
   for k,sel in enumerate((v==50,(v==10)+.45*(v==20),(v==80)+(v==0)+.5*(v==90),(v==60)+.6*(v==30)+.25*(v==20))):
    acc[k].ravel()[u]+=np.bincount(inv,weights=np.asarray(sel,'f4').ravel())
 f=acc/np.maximum(hits,1);f[2][hits==0]=1
 q=lambda a,g:np.clip(np.rint(a*g*3),0,3).astype('u1')
 town=q(f[0],2.2);wood=q(f[1],1.25);water=q(f[2],1);dry=q(f[3],1.1)
 put('cover.bin',town|wood<<2|water<<4|dry<<6);np.savez_compressed(raw/'frac.npz',f=(f*255).astype('u1'))
def fields():
 A={r['ident']:r for r in csv.DictReader(open(raw/'airports.csv')) if r['iso_country']=='TR' and r['type'] in('large_airport','medium_airport','small_airport')}
 rw=collections.defaultdict(list)
 for r in csv.DictReader(open(raw/'runways.csv')):
  if r['closed']!='1' and r['airport_ident'] in A and r['length_ft'] and int(r['length_ft'])>=1600:rw[r['airport_ident']].append(r)
 return A,rw
def over(theme,typ,cols,boxes,keep,name):
 """Row groups of an Overture theme that touch any of the lon/lat boxes."""
 import pyarrow as pa,pyarrow.parquet as pq,pyarrow.compute as pc,overture as pull
 t=time.time();B4=np.array(boxes)
 def touch(a,b,c,d):return ((a<B4[:,2])&(b>B4[:,0])&(c<B4[:,3])&(d>B4[:,1])).any()
 def one(kz):
  f=pq.ParquetFile(pull.Far(*kz),pre_buffer=False);md=f.metadata;idx={md.schema.column(i).path:i for i in range(md.num_columns)};hit=[]
  for g in range(md.num_row_groups):
   rg=md.row_group(g);st=lambda k:rg.column(idx['bbox.'+k]).statistics
   if touch(st('xmin').min,st('xmax').max,st('ymin').min,st('ymax').max):hit.append((kz,g))
  return hit
 with cf.ThreadPoolExecutor(24) as ex:sel=[s for h in ex.map(one,pull.files(theme,typ)) for s in h]
 print(name,'groups',len(sel),round(time.time()-t),flush=True)
 def two(kg):
  kz,g=kg
  for n in range(5):
   try:a=pq.ParquetFile(pull.Far(*kz),pre_buffer=True).read_row_group(g,columns=cols+['bbox'],use_threads=False);break
   except Exception:
    if n==4:raise
    time.sleep(2)
  b=a['bbox'].combine_chunks();v=[pc.struct_field(b,k).to_numpy(zero_copy_only=False) for k in('xmin','xmax','ymin','ymax')]
  m=np.zeros(a.num_rows,bool)
  for w,s,e,n_ in boxes:m|=(v[0]<e)&(v[1]>w)&(v[2]<n_)&(v[3]>s)
  return keep(a.filter(pa.array(m)))
 with cf.ThreadPoolExecutor(8) as ex:parts=list(ex.map(two,sel))
 a=pa.concat_tables(parts);pq.write_table(a,raw/(name+'.parquet'),compression='zstd');print(name,a.num_rows,round(time.time()-t),'s',flush=True)
def airports():
 import pyarrow.compute as pc,pyarrow as pa
 A,rw=fields()
 boxes=[(float(A[k]['longitude_deg'])-.045,float(A[k]['latitude_deg'])-.04,float(A[k]['longitude_deg'])+.045,float(A[k]['latitude_deg'])+.04) for k in rw]
 keep=lambda a:a.filter(pc.is_in(pc.fill_null(a['class'],''),value_set=pa.array(['apron','taxiway','terminal','runway'])))
 over('base','infrastructure',['class','geometry'],boxes,keep,'ports')
def buildings():
 import pyarrow.compute as pc,pyarrow as pa
 A,rw=fields()
 boxes=[(float(A[k]['longitude_deg'])-.04,float(A[k]['latitude_deg'])-.035,float(A[k]['longitude_deg'])+.04,float(A[k]['latitude_deg'])+.035) for k in list(rw)+['LTAG','LTAF']]
 def keep(a):
  b=a['bbox'].combine_chunks();f=lambda k:pc.struct_field(b,k).to_numpy(zero_copy_only=False)
  big=(f('xmax')-f('xmin'))*89000*(f('ymax')-f('ymin'))*111000>900
  return a.filter(pa.array(big|np.isin([v or '' for v in a['class'].to_pylist()],['hangar','terminal'])))
 over('buildings','building',['class','names','height','num_floors','geometry'],boxes,keep,'works')
def places():
 import pyarrow.compute as pc,pyarrow as pa
 keep=lambda a:a.filter(pc.is_in(pc.fill_null(a['class'],''),value_set=pa.array(['city','town'])))
 over('divisions','division',['class','names','population','geometry','country'],[(25.4,35.6,45,42.4)],keep,'towns')
if __name__=='__main__':
 for n in sys.argv[3:]:{'dem':dem,'cover':cover,'airports':airports,'places':places,'buildings':buildings}[n]()
