import requests,math,os,concurrent.futures as cf
os.makedirs('raw/dem',exist_ok=True)
W,E,S,N=31.40,35.95,35.85,38.60;z=10;n=1<<z
fx=lambda l:int((l+180)/360*n);fy=lambda b:int((1-math.asinh(math.tan(math.radians(b)))/math.pi)/2*n)
J=[(x,y) for x in range(fx(W),fx(E)+1) for y in range(fy(N),fy(S)+1)]
def g(a):
 p='raw/dem/%d_%d.png'%a
 if os.path.exists(p):return
 r=requests.get('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'%(z,*a),timeout=30);r.raise_for_status();open(p,'wb').write(r.content)
with cf.ThreadPoolExecutor(8) as p:list(p.map(g,J))
print(len(J),J[0],J[-1])
