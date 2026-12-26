# Overture parquet: footers first, then only the row groups whose bbox touches the region.
import sys,time,io,re,concurrent.futures as cf,threading
import pyarrow as pa,pyarrow.parquet as pq,pyarrow.compute as pc,requests
B='https://overturemaps-us-west-2.s3.amazonaws.com/';REL='release/2026-12-16.0/'
W,E,S,N=31.48,35.90,35.90,38.52
loc=threading.local()
def ses():
 if not hasattr(loc,'s'):loc.s=requests.Session()
 return loc.s
class Far(io.RawIOBase):
 def __init__(s,key,size):s.k,s.n,s.p,s.c=key,size,0,{}
 def readable(s):return True
 def seekable(s):return True
 def tell(s):return s.p
 def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
 def read(s,n=-1):
  if n<0:n=s.n-s.p
  n=min(n,s.n-s.p)
  if n<=0:return b''
  for t in range(5):
   try:
    r=ses().get(B+s.k,headers={'Range':'bytes=%d-%d'%(s.p,s.p+n-1)},timeout=60);r.raise_for_status();b=r.content
    if len(b)==n:break
   except Exception as e:
    if t==4:raise
    time.sleep(1+t)
  s.p+=n;return b
def files(theme,typ):
 out=[];tok=''
 while True:
  r=requests.get(B,params={'list-type':'2','prefix':REL+'theme=%s/type=%s/'%(theme,typ),**({'continuation-token':tok} if tok else {})},timeout=60).text
  out+=[(k,int(z)) for k,z in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>',r)]
  m=re.search('<NextContinuationToken>([^<]*)',r)
  if not m:return out
  tok=m[1]
def run(name,theme,typ,cols,keep=None):
 t=time.time();fs=files(theme,typ);parts=[]
 def one(kz):
  f=pq.ParquetFile(Far(*kz),pre_buffer=False,buffer_size=0);md=f.metadata;hit=[]
  idx={md.schema.column(i).path:i for i in range(md.num_columns)}
  for g in range(md.num_row_groups):
   rg=md.row_group(g);st={k:rg.column(idx['bbox.'+k]).statistics for k in('xmin','xmax','ymin','ymax')}
   if st['xmin'].min<E and st['xmax'].max>W and st['ymin'].min<N and st['ymax'].max>S:hit.append(g)
  return kz,hit
 with cf.ThreadPoolExecutor(24) as p:sel=[(k,g) for k,h in p.map(one,fs) for g in h]
 print(name,'files',len(fs),'groups',len(sel),round(time.time()-t),flush=True)
 def two(kg):
  k,g=kg;f=pq.ParquetFile(Far(*k),pre_buffer=True)
  a=f.read_row_group(g,columns=cols+['bbox'],use_threads=False);b=a['bbox'].combine_chunks()
  q=lambda n:pc.struct_field(b,n)
  m=pc.and_(pc.and_(pc.less(q('xmin'),E),pc.greater(q('xmax'),W)),pc.and_(pc.less(q('ymin'),N),pc.greater(q('ymax'),S)))
  a=a.filter(m);return keep(a) if keep and a.num_rows else a
 with cf.ThreadPoolExecutor(8) as p:parts=list(p.map(two,sel))
 a=pa.concat_tables(parts);pq.write_table(a,'raw/%s.parquet'%name,compression='zstd');print(name,a.num_rows,round(time.time()-t),'s',flush=True)
J={'infra':('base','infrastructure',['subtype','class','names','geometry']),
'water':('base','water',['subtype','class','names','is_salt','geometry']),
'use':('base','land_use',['subtype','class','names','geometry']),
'cover':('base','land_cover',['subtype','cartography','geometry']),
'roads':('transportation','segment',['subtype','class','names','routes','geometry']),
'places':('divisions','division',['subtype','class','names','population','geometry']),
'poi':('places','place',['names','categories','confidence','geometry']),
'buildings':('buildings','building',['subtype','class','height','num_floors'])}
if __name__=='__main__':
 for n in sys.argv[1:]:run(n,*J[n])
