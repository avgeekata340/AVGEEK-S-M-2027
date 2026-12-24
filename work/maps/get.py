import requests,json,os,math,concurrent.futures,time
from pathlib import Path
Path('scratch').mkdir(exist_ok=True)
metadata=requests.get('https://tiles.openfreemap.org/planet',timeout=30)
metadata.raise_for_status()
Path('scratch/tiles').write_bytes(metadata.content)
jobs=[]
for x in range(2440,2458):
 for y in range(1587,1602):
  jobs.append((json.load(open('scratch/tiles'))['tiles'][0].format(z=12,x=x,y=y),f'scratch/{x}_{y}.pbf'))
for x in range(608,616):
 for y in range(395,402): jobs.append((f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/10/{x}/{y}.png',f'scratch/{x}_{y}.png'))
def get(args):
 url,path=args
 if Path(path).exists():return
 for i in range(3):
  try:
   r=requests.get(url,timeout=18); r.raise_for_status();Path(path).write_bytes(r.content);return
  except Exception as e:
   if i==2: raise
   time.sleep(1)
with concurrent.futures.ThreadPoolExecutor(6) as pool: list(pool.map(get,jobs))
