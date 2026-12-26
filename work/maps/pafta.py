# Drawn chart of the whole region: relief shading, land cover, fields and roads.
# usage: pafta.py raw konya src   (raw holds grids.npz and major.npz from anadolu.py and yapilar.py)
import sys,json
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import zoom,gaussian_filter,map_coordinates
raw,out,src=sys.argv[1:4]
W,H,res=4334,3223,90.
x0,z0=-330000.,-170000.
g=dict(np.load(raw+'/grids.npz'))
X,Z=np.meshgrid(x0+(np.arange(W)+.5)*res,z0+(np.arange(H)+.5)*res)
X=X.astype('f4');Z=Z.astype('f4')
def at(a,step,order=1):
 return map_coordinates(a.astype('f4'),[(Z-z0)/step-(.5 if step==60 else 0),(X-x0)/step-(.5 if step==60 else 0)],order=order,mode='nearest')
h=at(g['h'],200);sea=at(g['sea'],60)>.5
wood,water,town,dry=[at(gaussian_filter(g[k].astype('f4'),.7),60)/255 for k in('wood','water','town','dry')]
rs=np.random.RandomState(4)
def rnd(*k):
 v=0
 for i,a in enumerate(k):v=v+np.asarray(a,'f8')*(12.9898,78.233,37.719,93.989)[i]
 s=np.sin(v)*43758.5453;return (s-np.floor(s)).astype('f4')
def noise(step):
 a=rs.rand(int(H*res/step)+3,int(W*res/step)+3).astype('f4')
 return map_coordinates(a,[(Z-z0)/step,(X-x0)/step],order=1,mode='nearest')
n1=noise(5200)*.5+noise(1700)*.3+noise(520)*.2;n2=noise(260)*.6+noise(140)*.4
c=lambda *v:np.array(v,'f4')
mix=lambda a,b,t:a+(b-a)*np.clip(t,0,1)[...,None]
step=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
# fields
sx,sz=np.floor(X/4130),np.floor(Z/4130);th=.21+np.floor(rnd(sx,sz)*6)*.19
u=np.cos(th)*X+np.sin(th)*Z;v=-np.sin(th)*X+np.cos(th)*Z
row=np.floor(v/480);size=300+rnd(row,sx,sz)*500;col=np.floor(u/size+rnd(row,3.)*50)
k,b=rnd(row,col,sx),rnd(col,row,sz)
pal=c([86,98,44],[116,120,58],[140,128,70],[168,146,88],[122,96,60],[74,88,40]);farm=pal[(k*5.999).astype(int)]*(.86+.28*b[...,None])
steppe=mix(c(150,133,88),c(188,167,117),n1*1.2-.1)*(.9+.2*n2[...,None])
land=mix(farm,steppe,np.clip(dry*.75+step(650,1100,h)*.45*(.4+n1),0,.93))
gz,gx=np.gradient(h,res);slope=np.hypot(gx,gz)
land=mix(land,mix(c(112,108,66),c(138,126,82),n1),step(.09,.28,slope))
land=mix(land,mix(c(44,62,32),c(62,80,42),n2)*(.85+.3*n1[...,None]),step(.2,.7,wood))
stone=step(.30,.55,slope+.12*(n1-.5))*(1-.6*step(.2,.7,wood))+step(1750,2450,h+700*(n1-.5))*.8
land=mix(land,mix(c(142,134,113),c(182,174,153),n2),np.clip(stone,0,.9))
land=mix(land,mix(c(172,155,131),c(192,174,148),n2),step(.25,.6,town))
smooth=gaussian_filter(h,.8);gz,gx=np.gradient(smooth,res);nx,nz=-gx*2.1,-gz*2.1
light=(nx*-.55+nz*-.55+.63)/np.sqrt(nx*nx+nz*nz+1)/.63
land*=np.clip(.34+.66*light,.36,1.42)[...,None]
teal=c(36,107,112);deep=mix(teal,c(66,142,140),dry*.8)
land=mix(land,teal,step(.35,.65,water)*(~sea));land[sea]=deep[sea]
im=Image.fromarray(np.clip(land,0,255).astype('u1'));del land,farm,steppe
# roads at double width so the thin ones stay soft
d=dict(np.load(raw+'/major.npz'));over=Image.new('L',(W,H),0);dr=ImageDraw.Draw(over);pos=0;keep=[[],[],[]]
def thin(p,tol):
 if len(p)<3:return p
 a,b=p[0],p[-1];ab=b-a;l=np.hypot(*ab)
 q=np.abs((p[:,0]-a[0])*ab[1]-(p[:,1]-a[1])*ab[0])/l if l>1 else np.hypot(*(p-a).T)
 i=int(q.argmax())
 return p[[0,-1]] if q[i]<tol else np.vstack([thin(p[:i+1],tol)[:-1],thin(p[i:],tol)])
for kind,n in zip(d['k'],d['n']):
 p=d['p'][pos:pos+n];pos+=n
 if kind>3 or n<2:continue
 q=[((a-x0)/res,(b-z0)/res) for a,b in p];dr.line(q,fill=[255,200,170,90][kind],width=[2,2,1,1][kind],joint='curve')
 if kind<3:keep[kind].append(p)
im.paste(Image.new('RGB',(W,H),(222,205,164)),(0,0),over.point(lambda v:int(v*.8)))
# The Adana sheet keeps its own drawing and fades into this one over 6 km.
a=Image.open(out+'/atlas.jpg').convert('RGB');w,e=round(120960/res),round(101760/res)
a=a.resize((w,e),Image.LANCZOS);ox,oz=round((-60480-x0)/res),round((-50880-z0)/res)
yy,xx=np.mgrid[:e,:w];f=np.clip(np.minimum(60000-abs(xx*res-60480),50000-abs(yy*res-50880))/6000,0,1);f=f*f*(3-2*f)
im.paste(a,(ox,oz),Image.fromarray((f*255).astype('u1')))
im.save(out+'/bolge.webp',quality=74,method=6)
def joined(paths,tol):
 # chain segments that share an end point, then thin them
 ends={};s=[]
 for p in paths:
  key=lambda q:(round(float(q[0])/15),round(float(q[1])/15))
  t=ends.pop(key(p[0]),None)
  if t is not None and s[t] is not None:s[t]=np.vstack([s[t],p[1:]])
  else:t=len(s);s.append(p)
  ends[key(p[-1])]=t
 t=''
 for p in s:
  if np.hypot(*(p[-1]-p[0]))<700 and len(p)<9:continue
  q=np.round(thin(p,tol)).astype(int)
  if np.all((abs(q[:,0])<60000)&(abs(q[:,1])<50000)):continue
  t+='M%d %d'%tuple(q[0])+'l'+' '.join('%d %d'%tuple(v) for v in np.diff(q,axis=0))
 return t
lines=dict(zip(['motorway','trunk','primary'],[joined(keep[0],45),joined(keep[1],60),joined(keep[2],80)]))
json.dump(lines,open(src+'/anayollar.json','w'),separators=(',',':'))
print({k:len(v) for k,v in lines.items()})
