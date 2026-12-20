"""Photo reprojection into flat UV islands.
No insignia or stripe artwork is generated. Coordinates are correspondences
measured on the actual source photographs and the side/top model elevations.
Run with PYTHONPATH=../deps python3 uv_bake.py.
"""
from pathlib import Path
import numpy as np, cv2
cv2.setNumThreads(2)
img=lambda path:cv2.imread('../'+path+'.jpg')
left=img('rf0d')
right=img('rf51')
up=img('ref1')
dn=img('ref2')
def warp(src,u,v,width,offset=(0,0)):
 s=src.shape[1]/width
 return cv2.remap(src, np.float32((u+offset[0])*s),np.float32((v+offset[1])*s),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def save(name,im):
 # Modest toe lift retains shadow detail in photographed black paint.
 im=cv2.LUT(im,np.uint8(np.interp(np.arange(256),[0,10,32,84,150,222,255],[11,17,31,78,154,233,246])))
 cv2.imwrite('texture/'+name+'.png',im)
def coords(x,x1,y,y1,w,h):
 return np.meshgrid(np.linspace(x,x1,w),np.linspace(y,y1,h))
def interp(x,p):
 a,b=zip(*p)
 return np.interp(x,a,b)
def panel(src,quad,uv,w,h):
 M=cv2.getPerspectiveTransform(np.float32(quad),np.float32(uv))
 return cv2.warpPerspective(src,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
x,z=coords(990,1580,20,320,1180,600)
# project both fins separately to preserve the direction of the serial number
U=np.maximum(36,z)
U=np.minimum(U,309)
X=np.minimum(np.maximum(x,interp(U,[(32,1447),(135,1341),(252,1219),(273,1148),(305,1029)])),interp(U,[(32,1561),(254,1455),(259,1529),(307,1529)]))
save('kuyruk_L',warp(left,X,U,1680,(0,75)))
save('kuyruk_R',warp(right,1678.4-.955*X,108.1+.964*U,1680,(0,133)))
# Fuselage sides, with canopy outline, glare, and wing occlusions excluded
x,z=coords(210,1430,260,490,2440,460)
low=interp(x,[(210,354),(279,341),(330,332),(409,327),(512,314),(627,294),(702,302),(787,311),(902,315),(1200,316),(1342,319),(1415,324)])
high=interp(x,[(210,418),(428,410),(650,396),(718,386),(823,374),(991,369),(1142,368),(1238,374),(1363,365),(1409,369)])
v=z.clip(low,high)
l=warp(left,np.minimum(x,1403),v,1680,(0,75))
r=warp(right,interp(x,[(210,1522),(280,1459),(345,1393),(538,1180),(650,1074),(823,889),(1035,690),(1224,493),(1407,314)]),interp(v,[(283,385),(305,408),(324,421),(340,439),(379,478),(425,529)]),1680,(0,133))
# A second exposure of the same airframe covers reflections on the port side.
# Both longitudinal coordinate systems use corresponding rib stations.
port=r.copy()
# Matched exposure below the left cockpit, preserving the local rescue stencil.
t=((x-376)/15).clip(0,1)*((1036-x)/39).clip(0,1)
l=np.uint8(l*(1-t[...,None])+port*t[...,None])
# Fill the wing occlusion using clean portions of the same paint immediately
# below the stencils. The gold demarcation follows the measured diagonal.
for im in [l,r]:
 patch=warp(left,837+x*.095,337+np.sin(x*.011)*3.5+z*.02,1680,(0,75))
 gold=warp(left,1341+((x-1090)*.125).clip(0,41),325+((z-345)*.37).clip(0,24),1680,(0,75))
 border=interp(z,[(305,1254),(324,1225),(338,1194),(350,1163),(359,1124),(383,1119),(420,1221)])
 t=((x-border+1.9)/3.8).clip(0,1)
 paint=patch*(1-t[...,None])+gold*t[...,None]
 f=((z-348.7)/11).clip(0,1)*((x-727)/75).clip(0,1)
 f=np.maximum(f,((z-382)/17).clip(0,1)*((x-462)/80).clip(0,1))
 im[:]=im*(1-f[...,None])+paint*f[...,None]
 # No background colours below the forward bulkhead
 front=warp(left,x.clip(218,447),np.minimum(z,409),1680,(0,75))
 mask=(z>399)&(x<461)
 im[mask]=front[mask]
 t=((z-391)/17).clip(0,1)*((x-1180)/35).clip(0,1)
 b=warp(left,x.clip(1206,1332),z.clip(405,444),1680,(0,75))
 im[:]=im*(1-t[...,None])+b*t[...,None]
save('iskele',l)
save('sancak',r)
# Rectify the dark wing and cockade and project the underside's photographed arc
x,y=coords(700,1160,520,90,920,860)
s=((y-144)/362).clip(0,1)
c=((x-766-.739*(y-144))/(1147-766-.739*(y-144))).clip(.01,.99)
u=(1-s)*(583-300*c)+s*(187-105*c)
v=(1-s)*(79+100*c)+s*(494+18*c)
# Correct the foreshortened wing tip with the roundel centre as an
# additional measured registration point, leaving the flap seam clear.
weight=np.exp(-((s-.691)/.246)**2-((c-.53)/.36)**2)
u-=24.6*weight
v+=12.5*weight
save('ust_kanat',warp(up,u,v,2200,(563,747)))
u=(1-s)*(83+361*c)+s*(340+102*c)
v=(1-s)*(403+70*c)+s*(135+23*c)
save('alt_kanat',warp(dn,u,v,1748,(690,18)))
# Opposite wing measured independently, since the slashes continue across
# the whole crescent in a common direction.
u=(1-s)*(124+360*c)+s*(379+98*c)
v=(1-s)*(22+38*c)+s*(373+20*c)
save('alt_sancak',warp(dn,u,v,1748,(660,674)))
x,y=coords(1220,1530,318,84,660,500)
s=((y-96)/210).clip(0,1)
c=((x-1236-.874*(y-90))/(1510-1236-.874*(y-90))).clip(.01,.99)
u=(1-s)*(296-162*c)+s*(132-49*c)
v=(1-s)*(364+62*c)+s*(566+12*c)
tex=warp(up,u,v,2000,(306,484))
save('stabilize',tex)
# belly and inlet have separate span projection. Keep star and crescent in
# one continuous island at the belly centreline.
def bottom(x,y):
 u=interp(x,[(213,176),(279,227),(457,393),(635,526),(776,676),(934,817),(1147,954),(1232,1033),(1406,1201)])
 v=interp(x,[(213,107),(279,115),(457,134),(635,166),(776,184),(934,205),(1147,223),(1232,238),(1406,263)])
 q=np.minimum(1,(x-190)/540).clip(.32,1)
 return warp(dn,u+.066*y,v+y*q*.845,1600,(95,326))
x,y=coords(210,1420,-165,165,2320,660)
base=bottom(x,y)
a=warp(left,x.clip(215,360),395+y*.08,1680,(0,75))
base[x<295]=a[x<295]
save('karin',base)
x,y=coords(450,1150,-83,83,1650,384)
a=bottom(x,y)
patch=warp(dn,748+x*.077,221+y*.24,1600,(95,326))
fade=((x-767)/45).clip(0,1)*((abs(y)-8)/48).clip(0,1)
raw=a*(1-fade[...,None])+patch*fade[...,None]
# Port and starboard side walls use side elevations to keep the gold
# star on the bottom of the intake rather than stretching it upwards.
v=((abs(y)-41)/24).clip(0,1)
v=v*v*(3-2*v)
rw=warp(right,(1217-.939*(x-457)).clip(922,1210),696-26*v,1680)
lw=warp(left,x.clip(474,637),interp(x,[(450,534),(515,527),(597,514),(721,510)])-7*v,1680)
side=np.where(y[...,None]<0,lw,rw)
s=v*((810-x)/108).clip(0,1)
save('alici',np.uint8(raw*(1-s[...,None])+side*s[...,None]))
# The two ventral fins do not carry the same artwork. Rectify each
# independently. The same sheet carries the exterior nose gear door.
u,v=coords(-.08,1.08,-.08,1.08,516,272)
u=u.clip(0,1);v=v.clip(0,1)
def quad(src,top0,top1,bot0,bot1):
 def q(i):
  return (1-v)*((1-u)*top0[i]+u*top1[i])+v*((1-u)*bot0[i]+u*bot1[i])
 return warp(src,q(0),q(1),1680)
leftfin=quad(left,(1099,533),(1225,531),(1119,597),(1225,578))
rightfin=quad(right,(603,683),(484,681),(577,747),(482,725))
door=quad(right,(1152,710),(1009,709),(1154,760),(1016,759))
save('omurga',np.concatenate((leftfin,rightfin,door),axis=0))
# Annular braking parachute. Photographic samples from unobstructed
# fabric between two suspension cords, in order from lip to apex.
cloth=img('rf5f')
ix,iy=coords(0,1,0,1,256,64)
cuts=[(415,400,218,226),(373,347,218,231),(320,289,217,229),
      (261,229,227,240),(202,171,231,241),(160,134,227,241),
      (126,118,232,241),(106,94,232,240),(148,134,228,239)]
patches=[warp(cloth,a+(b-a)*ix,c+(d-c)*iy,2788,(43,695)) for a,b,c,d in cuts]
save('parasut',np.concatenate(patches,axis=0))
