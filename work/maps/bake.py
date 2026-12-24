from geo import *
dem=np.zeros((7*256,8*256),dtype='float32')
for i in range(8):
 for j in range(7):
  t=np.array(Image.open('scratch/%s_%s.png'%(608+i,395+j))).astype('float32')
  dem[j*256:j*256+256,i*256:i*256+256]=np.maximum(0,t[:,:,0]*256+t[:,:,1]+t[:,:,2]/256-32768)
def elev(w,h,scale):
 x=(np.arange(w)-w/2)*scale/89040+L;y=B-(np.arange(h)-h/2)*scale/110970
 a=((x+180)/360*1024-608)*256-.5;b=((1-np.arcsinh(np.tan(y*np.pi/180))/np.pi)*512-395)*256-.5
 def interp(a,table):return np.array([np.interp(a,np.arange(len(row)),row) for row in table],np.float32)
 return interp(b,interp(a,dem).T).T
el=elev(1201,1001,100)
np.rint(el).astype('<u2').tofile('konya/ground.bin')
def px(pt):return (round(W/2+pt[0]/15),round(H/2+pt[1]/15))
im=Image.new('RGB',(W,H),'#858751')
d=ImageDraw.Draw(im)
colors=['#7a823e','#657639','#68713a','#505f30','#7d704a','#8a7046','#a09463','#82934c','#526936','#ae9556','#807442','#576e40','#4f6735','#918442','#a49e67','#bcaa75','#758545','#857341']
for i in range(-1,18):
 for j in range(-1,17):
  base=i*474+rnd(-95,95),j*440+rnd(-75,75)
  t=rnd(-.8,.8);cs,sn=math.cos(t),math.sin(t)
  def p(x,y):return int(base[0]+cs*x-sn*y),int(base[1]+cs*y+sn*x)
  x=-360
  while x<360:
   w=rng.randint(12,53)
   y=-360
   while y<360:
    h=rng.randint(10,68)
    d.polygon([p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)],rng.choice(colors),rng.choice(['#999559','#635e38','#a99b66']))
    if rng.random()<.27:
     for a in range(x+2,x+w,3):d.line([p(a,y+1),p(a,y+h-1)],'#696f38')
    y+=h
   x+=w
mask=Image.new('L',im.size);md=ImageDraw.Draw(mask)
for c,l,_,ref in layers['landcover']:
 if c=='wood':d.polygon(list(map(px,l)),rng.choice(['#405431','#465a32','#485c35']))
for c,l,_,ref in layers['landuse']:
 color={'industrial':'#99958b','residential':'#887c65','university':'#778256','school':'#b39066','quarry':'#b6a277','commercial':'#a59a89'}.get(c)
 if color:
  poly=list(map(px,l));d.polygon(poly,color);md.polygon(poly,2 if c=='industrial' else 1)
for u,v,n,c in places.values():
 x,y=px((u,v))
 r={'suburb':34,'town':66,'city':120,'hamlet':8}.get(c,rng.randint(9,25))
 md.ellipse((x-r,y-r*.72,x+r,y+r*.72),1)
for c,l,poly,ref in layers['aeroway']:
 if c=='aerodrome' and poly:
  pts=list(map(px,l));d.polygon(pts,'#86854e');md.polygon(pts,0)
for k in ['water','waterway']:
 for c,l,poly,ref in layers[k]:
  pts=list(map(px,l))
  if poly:d.polygon(pts,'#246c70');md.polygon(pts,0)
  else:
   w=4 if c=='river' else 2
   d.line(pts,'#285f5b',w);md.line(pts,0,w+2)
cloud=np.array(mask)
ys,xs=np.where(cloud>0)
for i in np.random.choice(len(xs),len(xs)//7,replace=False):
 x,y=int(xs[i]),int(ys[i]);w=2 if cloud[y,x]==1 else 4
 d.rectangle((x-w,y-1,x+w,y+1),rng.choice(['#96826e','#d1bcaa','#b3ac99','#a19685','#bb9c87','#877f74']))
roads=sorted(layers['transportation'],key=lambda a:a[0]!='minor')
for major in [0,1]:
 for c,l,poly,ref in roads:
  w={'trunk':3,'motorway':4,'primary':2,'secondary':2,'tertiary':1,'minor':1,'rail':1}.get(c,0)
  if not w or major and w<2:continue
  pts=list(map(px,l))
  d.line(pts,('#dec597' if w>2 else '#c6bfa9') if major else ('#655f50' if c=='rail' or w>1 else '#afa383'),w if major else w+int(w>1)*2)
  md.line(pts,0,w+2)
for c,l,poly,ref in layers['aeroway']:
 pts=list(map(px,l))
 if c=='apron' and poly:d.polygon(pts,'#a9a492')
 if c=='taxiway':d.line(pts,'#a39f8b',3)
 if c=='runway':d.line(pts,'#585a53',5)
# Independent model samples, in metres. Avoid water, roads and the airfields.
water=np.array(im)[:,:,2]>np.array(im)[:,:,0]
shadeX,shadeY=np.gradient(el)
shade=np.clip((shadeX+shadeY)*1.6,-45,37)
shade=np.array(Image.fromarray(shade).resize((8000,6667),Image.Resampling.BILINEAR))
shade=np.pad(shade,((59,58),(32,32)),mode="edge")
for y in range(0,H,128):
 a=np.asarray(im.crop((0,y,W,y+128))).astype('float32')
 val=shade[y:y+128]+np.random.normal(0,7,(128,W))
 val[water[y:y+128]]*=.3
 im.paste(Image.fromarray(np.clip(a+val[:,:,None],0,255).astype('uint8')),(0,y))
im.resize((3024,2544),Image.Resampling.LANCZOS).save('konya/atlas.jpg',quality=91)
json.dump(list(places.values()),open('work/rev/src/towns.json','w'),ensure_ascii=False)
json.dump([(c,[(round(x),round(y)) for x,y in l],ref) for c,l,p,ref in layers['aeroway'] if c in ('taxiway','apron')],open('work/rev/src/air.json','w'))

json.dump([list(map(round,np.mean(l,axis=0))) for c,l,p,r in layers['landuse'] if c=='school'],open('work/rev/src/schools.json','w'))
