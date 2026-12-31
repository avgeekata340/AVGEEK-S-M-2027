"""A350 kokpiti, gerçek kokpit fotoğraflarından kuruldu (ortası kabarık siperlik, dışa dönük
altı ekran, açık bacak boşluğu, körüklü yan kol, ızgaralı cam altı). Yardımcı şekiller, dokuya
pişirme ve kayıt tankerpit.py ile ortaktır; eksenler de aynıdır (x sağ, y yukarı, z geri).
Kullanım: <blender python> airbuspit.py [örnek sayısı] [prova klasörü]; python3 paketle.py a350pit
Klasör verilirse pişirmez, oraya deneme resimleri çeker."""
import sys
from pathlib import Path
SHOW=sys.argv[2] if len(sys.argv)>2 else None;sys.argv=[sys.argv[0],sys.argv[1] if len(sys.argv)>1 else '64','airbus']
_src=(Path(__file__).resolve().parent/'tankerpit.py').read_text();_a=_src.index('# --- 1. the shell');_b=_src.index('# --- join, unwrap')
exec(compile(_src[:_a],'tankerpit.py','exec'))
TRIM=mat('Trim',0x58616a,.8);HEAD=mat('Head',0x565a5e,.9);ROOF=mat('Roof',0x8b9093,.9);RIB=mat('Rib',0xb4b7b6,.8);WALL=mat('Wall',0x77828a,.85);SOFT=mat('Soft',0x5d6871,.85)
PANEL=mat('Panel',0x687985,.6);DARKP=mat('DarkP',0x4a555e,.65);WELL=mat('Well',0x15181a,.95);KNOB=mat('Knob',0xb9bdbb,.55);SHEEP=mat('Sheep',0x3d3f44,1,bump=.5,scale=30);CLOTH=mat('Cloth',0x4b5a72,1);BELT=mat('Belt',0x34393e,.9);AMBER=mat('Amber',0x5a2414,.5);KEY=mat('Key',0x24282b,.6);BACK=1.3
def sheet(mt,rows,smooth=40):
 "as in tankerpit.py, but turned so that its front looks at the pilot (the game draws one side only)"
 e=V((-SEAT,0,0));t=0
 for a,b in zip(rows,rows[1:]):
  for i in range(len(a)-1):
   p,q,u,w=[TF@V(k) for k in(a[i],a[i+1],b[i+1],b[i])];t+=(u-p).cross(w-q).dot((e-(p+q+u+w)/4).normalized())
 bm=bmesh.new();v=[[bm.verts.new(p) for p in(r if t>=0 else r[::-1])] for r in rows]
 for a,b in zip(v,v[1:]):
  for i in range(len(a)-1):bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
 return emitmesh(bm,mt,smooth)
mix=lambda a,b,t:a+(b-a)*t
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
RX=lambda a:M.Rotation(a,4,'X');RY=lambda a:M.Rotation(a,4,'Y');RZ=lambda a:M.Rotation(a,4,'Z');AT=lambda *p:M.Translation(p)

# --- 1. the shell: the panes stand where they do on the aircraft; moulded trim, no frames
S0,S1,S2,S3=(0,-.21,-1.56),(.95,-.2,-1.34),(1.27,-.175,-.72),(1.33,-.185,.2);H0,H1,H2,H3=[0,.345,-1.16],[.79,.335,0],[1.12,.285,0],[0,.285,.2]
def onplane(a,b,c,q):
 n=(V(b)-V(a)).cross(V(c)-V(a));q[2]=a[2]-(n.x*(q[0]-a[0])+n.y*(q[1]-a[1]))/n.z
onplane(S0,S1,H0,H1);onplane(S1,S2,H1,H2)
n_=(V(S3)-V(S2)).cross(V(H2)-V(S2));H3[0]=S2[0]-(n_.y*(H3[1]-S2[1])+n_.z*(H3[2]-S2[2]))/n_.x
R0,R1,R2,R3=(0,.55,-.74),(.5,.55,-.62),(.74,.55,-.3),(.8,.55,.2)
bm=bmesh.new();vv={}
def vert(p):
 k=tuple(round(c,4) for c in p)
 if k not in vv:vv[k]=bm.verts.new(p)
 return vv[k]
def F(*p):
 for s in(1,-1):
  q=[vert((s*c[0],c[1],c[2])) for c in p];q=[a for i,a in enumerate(q) if a not in q[:i]]
  if len(q)>2 and not bm.faces.get(q):bm.faces.new(q if s>0 else q[::-1])
low=lambda p:(p[0]*1.02,-1.25,p[2]);b_=lambda p:(p[0],p[1],BACK)
F(S0,S1,H1,H0);F(S1,S2,H2,H1);F(S2,S3,H3,H2);F(H0,H1,R1,R0);F(H1,H2,R2,R1);F(H2,H3,R3,R2)
for a,b in((S0,S1),(S1,S2),(S2,S3)):F(low(a),low(b),b,a)
F(low(S3),(low(S3)[0],-1.25,BACK),b_(S3),S3);F(S3,b_(S3),b_(H3),H3);F(H3,b_(H3),b_(R3),R3);F((0,.55,.12),R3,b_(R3),(0,.55,BACK));F(R0,R1,(0,.55,-.3));F(R1,R2,(0,.55,-.3));F(R2,R3,(0,.55,.12),(0,.55,-.3))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
frame('Shell',weight=1);shell=emitmesh(bm,WALL,24)
for q in(TRIM,HEAD,ROOF):shell.data.materials.append(q)
for p in shell.data.polygons: # dark mouldings round the windows and along the front, light roof
 c=p.center;y,z=c.z,-c.y
 p.material_index=3 if y>.36 or z>.4 and y>.3 else 2 if y>.31 else 1 if y>-.2 else 0
mod=shell.modifiers.new('s','SOLIDIFY');mod.thickness=.05;mod.offset=1;mod.use_even_offset=True
dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(shell.evaluated_get(dg))
if max(v.co.x for v in me.vertices)<1.36:mod.offset=-1
mod=shell.modifiers.new('b','BEVEL');mod.width=.045;mod.segments=4;mod.limit_method='ANGLE';mod.angle_limit=m.radians(12)
def inset(q,e,r,k=7):
 "quad (2D, ccw) moved in by e per edge; r is the radius of each corner"
 L=[];n=len(q)
 for i in range(n):
  a,b=np.array(q[i]),np.array(q[(i+1)%n]);d=(b-a)/np.linalg.norm(b-a);L.append((a+np.array([-d[1],d[0]])*e[i],d))
 c=[]
 for i in range(n):
  (p,d),(s,f)=L[i-1],L[i];t=np.linalg.solve(np.array([d,-f]).T,s-p);c.append(p+d*t[0])
 out=[]
 for i in range(n):
  a,b,g=c[i-1],c[i],c[(i+1)%n];R=r[i];u=(a-b)/np.linalg.norm(a-b);v=(g-b)/np.linalg.norm(g-b);h=m.acos(np.clip(u@v,-1,1))/2;t=R/m.tan(h);o=b+(u+v)/np.linalg.norm(u+v)*R/m.sin(h);s=b+u*t-o;f=b+v*t-o;w=pi-2*h
  for j in range(k+1):
   z=j/k;out.append(o+(s*m.sin((1-z)*w)+f*m.sin(z*w))/m.sin(w))
 return out
cut=bmesh.new()
for s in(-1,1):
 for i,P4 in enumerate(((S0,S1,H1,H0),(S1,S2,H2,H1),(S2,S3,H3,H2))):
  # corner order: front low, back low, back high, front high
  rad_=((.05,.05,.045,.05),(.05,.045,.05,.05),(.05,.07,.15,.05))[i];gap=(.022,.036 if i<2 else .06,.026,(.075,.032,.032)[i])
  p4=[V((s*p[0],p[1],p[2])) for p in P4];a,b,c,d=p4;X=(b-a).normalized();N=X.cross(d-a).normalized()
  if N.dot(-(a+c)/2)<0:N=-N
  Y=N.cross(X)
  if Y.y<0:Y=-Y
  X=Y.cross(N);q=[((p-a).dot(X),(p-a).dot(Y)) for p in p4];r=list(rad_);e=list(gap) # edge i runs from corner i to i+1
  if sum(q[j][0]*q[(j+1)%4][1]-q[(j+1)%4][0]*q[j][1] for j in range(4))<0:q=q[::-1];r=r[::-1];e=[e[2],e[1],e[0],e[3]]
  loop=lambda more,z,g=0:[a+X*float(p[0])+Y*float(p[1])+N*z for p in inset(q,[k+more for k in e],[max(.01,k-more+g) for k in r])]
  lo,hi=[[cut.verts.new(p) for p in loop(0,z)] for z in(-.2,.12)];n=len(lo);cut.faces.new(lo);cut.faces.new(hi[::-1])
  for j in range(n):cut.faces.new((lo[j],hi[j],hi[(j+1)%n],lo[(j+1)%n]))
  bridge(TRIM,[loop(-.026,-.001),loop(-.019,.0014),loop(-.01,.003),loop(-.002,.0015),loop(.004,-.006),loop(.009,-.03),loop(.012,-.052)],smooth=60)
  bridge(RUBBER,[loop(.0115,-.044),loop(.019,-.046),loop(.02,-.056)])
bmesh.ops.recalc_face_normals(cut,faces=cut.faces[:]);NODE='cut';knife=emitmesh(cut,TRIM);NODE='Shell';parts.pop(('cut',1.0))
mod=shell.modifiers.new('c','BOOLEAN');mod.operation='DIFFERENCE';mod.object=knife;mod.solver='EXACT'
dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(shell.evaluated_get(dg));shell.modifiers.clear();shell.data=me;bpy.data.objects.remove(knife)
for p in me.polygons:p.use_smooth=True
me.set_sharp_from_angle(angle=m.radians(40))
sheet(FLOOR,[[(-1.4,-1.2,-1.5),(1.4,-1.2,-1.5)],[(-1.4,-1.2,BACK),(1.4,-1.2,BACK)]])
# back wall: door between two lockers
box(WALL,0,-.35,BACK,2.8,1.9,.03);box(TRIM,0,-.36,BACK-.02,.72,1.72,.025,.012,3);box(WALL,0,-.38,BACK-.035,.62,1.62,.025,.012,3);rod(STEEL,(.23,-.42,BACK-.05),(.23,-.42,BACK-.09),.016,.022);box(TRIM,0,.2,BACK-.05,.3,.12,.01,.004)
for s in(-1,1):
 box(SOFT,s*.86,-.32,BACK-.1,.8,1.7,.18,.02,3)
 for y,h in((.2,.44),(-.3,.5),(-.84,.48)):
  box(WALL,s*.86,y,BACK-.195,.72,h,.02,.012,3);box(KEY,s*.6,y,BACK-.208,.035,.09,.012,.004)
arc=lambda z:(S1[0]+(z-S1[2])*(S2[0]-S1[0])/(S2[2]-S1[2]),mix(S1[1],S2[1],(z-S1[2])/(S2[2]-S1[2]))) if z<S2[2] else (S2[0]+(z-S2[2])*(S3[0]-S2[0])/(S3[2]-S2[2]),mix(S2[1],S3[1],min(1,(z-S2[2])/(S3[2]-S2[2]))))
for s in(-1,1):
 # moulding under the side windows, sloping in to the console, with the demist grille along its top
 prof=[(.02,-.006),(-.035,-.012),(-.055,-.03),(-.085,-.1),(-.094,-.135),(-.112,-.152),(-.15,-.16),(-.166,-.172),(-.168,-.19),(-.155,-.21),(-.128,-.225),(-.122,-.25),(-.126,-.36),(-.13,-.53)]
 rows=[]
 for z in np.linspace(-.74,.62,18):
  x,y=arc(z);rows.append([(s*(x+u),y+v,z) for u,v in prof])
 sheet(WALL,rows if s>0 else [r[::-1] for r in rows],60)
 for z in np.linspace(-.62,.16,44):
  x,y=arc(z);q=AT(s*(x-.071),y-.064,z)@RZ(s*-.42);frame(tf=q)
  for k in(-1,0,1):box(WELL,0,k*.0155,0,.004,.0115,.0115,.0015,1)
 frame(tf=AT(0,0,0))
 for z,w in((-.02,.26),(.3,.3)): # oxygen mask box and a stowage door below the armrest
  x,y=arc(z);frame(tf=AT(s*(x-.125),y-.33,z)@RZ(-s*.036));box(SOFT,0,0,0,.012,.15,w,.005,3);box(KEY,-s*.007,.045,0,.004,.018,.07,.002);box(CREAM,-s*.0065,-.03,0,.001,.022,.09,0) if z<0 else None
 frame(tf=AT(0,0,0))
 x,y=arc(.33);box(SOFT,s*(x-.115),y-.16,.36,.03,.14,.2,.012,3,rot=(0,0,-s*.3)) # chart pocket
 # grab handle on the post, lamp and hook above it
 pt=lambda t:(lambda p:V((s*(p.x+.012),p.y,p.z))+V((-s*.1,-.02,.2))*.12)(V(S1).lerp(V(H1),t));up=(pt(.8)-pt(.2)).normalized();out=V((-s*.35,0,.94)).normalized();a,b=pt(.8),pt(.24)
 tube(SOFT,[a+up*.012-out*.03,a+up*.006+out*.02,a-up*.03+out*.04,(a+b)/2+out*.046,b+up*.03+out*.04,b-up*.006+out*.02,b-up*.012-out*.03],.013,14,6)
 rod(KEY,(s*.86,.35,-.96),(s*.845,.315,-.94),.03,.026,20);rod(KNOB,(s*.845,.315,-.94),(s*.8435,.312,-.939),.019,n=18)
 # reading light and air outlet in the roof
 rod(SOFT,(s*.6,.553,.1),(s*.6,.535,.1),.062,.056,28);rod(KEY,(s*.6,.535,.1),(s*.6,.525,.1),.034,.026,24)
 tube(TRIM,[(s*.98,.4,.02),(s*.955,.385,.02),(s*.95,.383,.05),(s*.95,.383,.22),(s*.955,.385,.25),(s*.98,.4,.25)],.011,12)
 # seats: blue-grey cushion, dark sheepskin back and head rest, armrests, harness
 z=.36 if s<0 else .24;x=s*SEAT;Q=AT(x,-.68,z+.06)@RX(-.14);frame(tf=AT(x,0,z))
 box(CLOTH,0,-.735,-.2,.44,.12,.5,.05,5);box(CLOTH,-.215,-.72,-.18,.07,.13,.46,.032,4);box(CLOTH,.215,-.72,-.18,.07,.13,.46,.032,4);box(SOFT,0,-.82,-.18,.5,.08,.52,.03,3);box(TRIM,0,-1.0,-.13,.36,.32,.4,.03,3)
 for u in(-1,1):box(STEEL,u*.17,-1.17,-.1,.03,.03,.8)
 box(BELT,0,-.671,-.24,.05,.006,.34,.002);box(KEY,0,-.664,-.2,.07,.02,.07,.008,3)
 frame(tf=Q);box(SHEEP,0,.36,.05,.42,.76,.12,.055,6)
 for u in(-1,1):
  box(SHEEP,u*.205,.3,.025,.085,.56,.13,.04,5);box(BELT,u*.085,.47,-.0125,.046,.5,.005,.002);box(BELT,u*.15,.045,-.0125,.12,.04,.005,.002,rot=(0,0,u*.3))
  box(KEY,u*.3,.2,-.14,.058,.05,.36,.022,4);box(TRIM,u*.292,.17,.05,.03,.12,.06,.012,3)
 box(SHEEP,0,.86,.05,.32,.21,.13,.06,6);box(SOFT,0,.4,.125,.46,.82,.045,.022,3);box(TRIM,0,.75,.12,.12,.12,.03,.01)
 frame(tf=AT(0,0,0))

# --- 2. glare shield: raised in the middle for the autopilot panels, sweeping down to both sides
frame('Desk',(0,0,0),weight=.6)
END=1.235;BOT=-.272;FZ=lambda x:-.765+.07*max(0,x*x-.096);TOP=lambda x:mix(-.152,-.214,step(.31,.45,abs(x)))
xs=sorted(set([round(v,4) for v in np.linspace(-END,END,45)]+[s*v for s in(-1,1) for v in np.linspace(.3,.46,13)]))
rows=[]
for a in np.linspace(0,1,12):
 rows.append([(x*mix(1,.985,a),mix(TOP(x)+.004,-.226,step(.25,.8,a)),mix(FZ(x)-.004,min(FZ(x)-.05,-1.6+.225*abs(x) if abs(x)<.93 else -1.39+(abs(x)-.93)*1.95),a)) for x in xs])
sheet(SHIELD,rows)
tube(SHIELD,[(x,TOP(x)+.0015,FZ(x)+.002) for x in xs],.0085,10,0)
frame('Desk',weight=1.4)
sheet(PANEL,[[(x,TOP(x)-.001,FZ(x)) for x in xs],[(x,BOT+.006,FZ(x)) for x in xs],[(x,BOT,FZ(x)-.006) for x in xs]])
frame('Desk',weight=.4);sheet(SHIELD,[[(x,BOT,FZ(x)-.006) for x in xs],[(x,-.292,-.9+.13*max(0,abs(x)-.6)) for x in xs]])
def strip(x):
 "frame on the face of the side strip at x"
 return AT(x,(TOP(x)+BOT)/2,FZ(x))@RY(-m.atan(.14*x))
def label(w,h,items,name,bg=(104,121,133),lines=()):
 "a painted plate: items are (x, y, text, size, colour), metres from its middle"
 k=2600 if w<.5 else 1500;im=Image.new('RGB',(int(w*k),int(h*k)),bg);d=ImageDraw.Draw(im);f=lambda x,y:((x/w+.5)*w*k,(.5-y/h)*h*k)
 for p,c,t in lines:d.line([f(*q) for q in p],c,max(1,int(t*k)))
 for x,y,t,s_,c in items:d.text(f(x,y),t,c,font(max(6,int(s_*k))),'mm')
 p=tmp/(name+'.png');im.save(p);return p
W_=(226,231,233);G_=(96,214,120);A_=(240,170,60)
def push(x,y,lit=None,w=.0165,mt=None):
 box(mt or KEY,x,y,.002,w,.0125,.009,.0016,1)
 if lit:box(lit,x,y,.0068,w*.55,.0022,.0006,0)
def turn(x,y,r=.0115,h=.018,mt=None):
 rod(KEY,(x,y,0),(x,y,.003),r*1.25,n=20);rod(mt or KNOB,(x,y,.003),(x,y,h),r,r*.86,22);box(KEY,x,y+r*.45,h+.0002,.0016,r*.8,.0008,0)
# autopilot panel in the middle, one display control panel on either side of it
frame('Desk',weight=2,tf=AT(0,-.2125,-.7635))
it=[(-.112,.05,'SPD    HDG',.0075,W_),(.112,.05,'ALT    V/S',.0075,W_)]+[((i-2.5)*.036,-.0545,t,.0058,W_) for i,t in enumerate(('LOC','AP1','AP2','A/THR','ALT','APPR'))]
for s in(-1,1):it+=[(s*.232-.045,.05,'QNH',.0066,W_),(s*.232+.02,.05,'CSTR WPT VOR NDB ARPT',.0052,W_),(s*.232-.03,-.0525,'MOD',.0062,W_),(s*.232+.03,-.0525,'MESAFE',.0062,W_)]
decal(label(.6,.118,it,'fcu',lines=[(((s*.1585,-.06),(s*.1585,.06)),(40,48,54),.0014) for s in(-1,1)]),0,0,.6,.1175,.0006)
for x in(-.119,-.045,.045,.119):bezel(KEY,x,.0265,.066,.0205,.0028,.004,.002)
for x in(-.119,-.045,.045,.119):turn(x,-.0115,.0128,.021)
for i in range(6):box(KEY,(i-2.5)*.036,-.0405,.002,.026,.0145,.008,.0016,1)
push(0,.0265,CREAM,.014);push(0,-.004,None,.014)
for s in(-1,1):
 frame(tf=AT(0,-.2125,-.7635));c=s*.232;bezel(KEY,c-.045,.0265,.036,.0185,.0028,.004,.002)
 for j in(0,1):
  for i in range(5):push(c-.012+i*.0168,.0345-.0185*j,CREAM if (i+j)%3==0 else None,.0142)
 turn(c-.045,-.006,.0092,.016);turn(c-.03,-.034,.0112,.018);turn(c+.03,-.034,.0112,.018)
 for i in range(3):push(c-.005+i*.019,-.008,None,.0142)
 for u in(-1,1):
  for v in(-1,1):screw((c+u*.067,v*.0535,.0006),(0,0,1),.0026)
 # side strips: clock and warning keys, then light and visor knobs
 for x,kind in((.405,'w'),(.445,'w'),(.49,'r'),(.6,'t'),(.66,'k'),(.76,'t'),(.82,'k'),(.88,'k'),(1.0,'t'),(1.08,'r')):
  frame(tf=strip(s*x))
  if kind=='w':box(KEY,0,.0,.002,.027,.027,.008,.0025,2)
  elif kind=='r':rod(KEY,(0,0,0),(0,0,.007),.0115,.0105,20)
  elif kind=='t':turn(0,0,.0105,.02)
  else:box(KEY,0,0,.002,.02,.02,.007,.002,1)
  if kind!='w':box(CREAM,0,.0195,.0004,.024,.0032,.0008,0)
 for x in(.53,.7,.94,1.16):frame(tf=strip(s*x));box(DARKP,0,0,.0,.0014,.05,.0012,0);screw((s*.012,.019,0),(0,0,1),.0028);screw((s*.012,-.019,0),(0,0,1),.0028)

# --- 3. six displays edge to edge, the outer ones turned towards the pilots
PT=AT(0,-.268,-.865)@RX(-.15);DW,DH=.345,.2226;DY=-.165;IN=.44
side=lambda s:AT(s*.628,-.268,-.865)@RY(-s*.244)@RX(-.15);OX=.188
def display(x,y):
 bezel(KEY,x,y,DW,DH,.012,.014,.008)
 for u in(-1,1):
  for i in range(3):box(TRIM,x+u*(.05+.028*i),y+DH/2+.0062,.0142,.018,.0045,.0012,0)
frame('Desk',weight=1.4,tf=PT);box(DARKP,0,-.17,-.03,1.27,.275,.02,.003)
for x in(-IN,0,IN):display(x,DY)
im=label(.066,.25,[(0,.1,'HAVA VERİSİ',.006,W_),(0,.03,'UYS',.006,W_),(0,-.05,'EKRAN',.006,W_)],'col1');decal(im,-IN/2,DY,.0655,.25,.0004)
for y in(.07,0,-.08):turn(-IN/2,DY+y,.0125,.02)
im=label(.066,.25,[(0,.108,'FREN',.006,W_),(0,.018,'YUKARI',.0056,W_),(0,-.112,'AŞAĞI',.0056,W_)],'col2');decal(im,IN/2,DY,.0655,.25,.0004)
turn(IN/2,DY+.082,.011,.018);GX=IN/2;GY0=DY-.005;GY1=DY-.09 # gear lever slot
bezel(KEY,GX,DY-.047,.017,.118,.004,.004,.001);box(WELL,GX,DY-.047,.0008,.017,.118,.001,0)
for i in range(3):cup(KEY,GX-.016+.016*i,DY+.045,.0062,.004,.0014,14)
# middle column: the lower display between the standby instruments
box(PANEL,0,-.43,-.012,.575,.27,.024,.008,3);display(0,DY-.253)
bezel(KEY,-.236,DY-.2,.068,.068,.007,.01,.005);bezel(KEY,.236,DY-.2,.068,.068,.007,.01,.005)
for s in(-1,1):
 for i in range(2):box(KEY,s*.236+(i-.5)*.034,DY-.275,.003,.02,.02,.008,.002,1);box(CREAM,s*.236+(i-.5)*.034,DY-.257,.0004,.022,.003,.0008,0)
 for v in(0,-.12,-.235):screw((s*.279,DY-.15+v,0),(0,0,1),.0034)
 # the outer display with the lighting panel beside it
 frame(tf=side(s));box(DARKP,s*.32,-.17,-.03,.66,.275,.02,.003);display(s*OX,DY)
 im=label(.1,.25,[(-.022,.1,'DOKUN',.0055,W_),(.024,.1,'PARLAK',.0055,W_),(.0,.015,'KONSOL',.0055,W_),(0,-.07,'YER IŞIĞI',.0055,W_)],'lamp');decal(im,s*.43,DY,.1,.25,-.0135)
 frame(tf=side(s)@AT(0,0,-.0135))
 for u,v in((-.022,.07),(.024,.07),(.024,-.015),(.024,-.1)):turn(s*.43+u,DY+v,.0112,.018)
 push(s*.43-.022,DY-.015,CREAM,.019);push(s*.43-.022,DY-.1,None,.019)
 for u in(-1,1):
  for v in(-1,1):screw((s*.43+u*.042,DY+v*.117,0),(0,0,1),.003)
 box(WALL,s*.6,-.17,-.006,.24,.275,.02,.006,3);cup(KEY,s*.535,-.23,.024,.006);rod(WELL,(s*.535,-.23,0),(s*.535,-.23,.005),.0235,n=24);box(KEY,s*.6,-.13,.006,.05,.075,.012,.006,3);box(WELL,s*.6,-.125,.0125,.036,.05,.002,.001)
 # --- leg well: dark and open, folding table under the display, pedals on their column
 frame(tf=AT(0,0,0),weight=.7);q=lambda x:s*x
 sheet(WELL,[[(q(.285),-.53,-.86),(q(1.02),-.53,-.74)],[(q(.285),-.62,-1.3),(q(1.02),-.62,-1.3)],[(q(.285),-1.2,-1.36),(q(1.02),-1.2,-1.36)]] if s>0 else [[(q(1.02),-.53,-.74),(q(.285),-.53,-.86)],[(q(1.02),-.62,-1.3),(q(.285),-.62,-1.3)],[(q(1.02),-1.2,-1.36),(q(.285),-1.2,-1.36)]])
 c=s*.5;frame(tf=PT)
 box(KEY,c,-.318,-.03,.44,.05,.1,.008,3);box(WELL,c,-.316,.0205,.4,.007,.002,0);box(WELL,c,-.33,.0205,.4,.005,.002,0)
 for u in(-1,1):box(TRIM,c+u*.15,-.345,.02,.13,.014,.05,.006,3)
 box(KEY,c,-.35,.025,.13,.045,.06,.014,4);box(KEY,c,-.41,.0,.06,.05,.02,.006,3);box(CREAM,c,-.405,.0105,.034,.006,.001,0);box(CREAM,c,-.416,.0105,.044,.005,.001,0)
 frame(tf=AT(0,0,0));box(KEY,c,-.93,-.93,.15,.5,.1,.02,3,rot=(.28,0,0));box(TRIM,c,-.92,-.872,.105,.24,.01,.01,3,rot=(.28,0,0))
 for u in(-1,1):box(KEY,c+u*.135,-.98,-.99,.1,.15,.025,.012,3,rot=(-.35,0,0));box(EDGE,c+u*.135,-.975,-.975,.07,.1,.004,.002,rot=(-.35,0,0));rod(STEEL,(c+u*.135,-1.04,-1.01),(c+u*.135,-1.19,-1.12),.013)
 # --- side console: speaker, heating panel, side stick on its rubber boot, tiller, tray
 frame(weight=1.1);CY_=-.665;rows=[]
 for z in np.linspace(-.8,.5,9):rows.append([(q(p),y,z) for p,y in((1.17,CY_),(.86,CY_),(.838,CY_-.006),(.828,CY_-.03),(.80,-.9),(.80,-1.2))])
 sheet(SOFT,rows if s<0 else [r[::-1] for r in rows],35);box(SOFT,q(1.02),-.88,.5,.44,.6,.03,.012,3)
 # vertical face under the outer display, facing back
 QF=AT(q(1.0),-.617,-.72)@RY(-s*.3)@RX(-.12);frame(tf=QF);box(WALL,0,0,-.012,.4,.1,.024,.01,3)
 for i in range(15):
  for j in range(6):
   u,v=(i-7)*.011+(.0055 if j%2 else 0),(j-2.5)*.0125
   if (u/.085)**2+(v/.038)**2<1:rod(WELL,(-s*.075+u,v,-.001),(-s*.075+u,v,.0006),.0022,n=6,ch=.05)
 box(PANEL,s*.085,0,.001,.1,.078,.006,.003)
 frame(tf=QF@AT(0,0,.004))
 for i,(u,v) in enumerate(((-.022,.016),(.022,.016),(-.022,-.018),(.022,-.018))):(turn(s*.085+u,v,.0088,.014) if u>0 else (rod(KEY,(s*.085+u,v,0),(s*.085+u,v,.002),.0075),rod(STEEL,(s*.085+u,v,0),(s*.085+u,v+.005,.017),.0024,.0036,8)))
 frame(tf=AT(0,0,0));C=V((s*.945,CY_+.03,-.47))
 for i in range(5):t=i/4;w=.15-.075*t;bridge(RUBBER,[[(C.x+a,CY_+.001+.0115*i+h,C.z+b) for a,b in rect(w+g,w*1.05+g,.02)[::-1]] for h,g in((0,.0),(.007,.004),(.0105,-.002),(.0115,-.016))],cap=i==4)
 rod(TRIM,(q(.97),CY_,-.2),(q(.97),CY_+.012,-.2),.05,.047,28);box(KEY,q(.97),CY_+.028,-.2,.03,.026,.084,.011,4);rod(CREAM,(q(.97),CY_+.041,-.17),(q(.97),CY_+.0425,-.17),.004,n=10)
 box(KEY,q(1.0),CY_+.001,.12,.2,.006,.3,.004,2);box(WELL,q(1.0),CY_+.0045,.12,.17,.002,.27,.001)
 rod(KEY,(q(1.09),CY_,-.06),(q(1.09),CY_+.008,-.06),.036,.034,24);rod(WELL,(q(1.09),CY_+.008,-.06),(q(1.09),CY_+.009,-.06),.029,n=24)
 tube(KEY,[(q(1.13),-.42,-.72),(q(1.1),-.4,-.68),(q(1.06),-.44,-.65),(q(1.08),-.5,-.66)],.004,8);rod(KEY,(q(1.135),-.4,-.735),(q(1.125),-.42,-.7),.012,.017,16)
 C=C+V((0,.028,0));frame('Stick'+('L' if s<0 else 'R'),C,weight=1.6,tf=AT(*C)@RY(s*-.15))
 rod(KEY,(0,-.02,0),(0,.012,0),.03,.022,20);tube(BLACK,[(0,0,.004),(0,.03,.006),(0,.062,.004),(0,.094,-.002),(0,.12,-.012),(0,.138,-.022)],lambda t:.0125+.0095*m.sin(min(1,t*1.1)*pi)**.8+.0085*t,20,8,flat=.84)
 box(BLACK,0,.14,-.024,.044,.03,.052,.013,5,rot=(-.4,0,0));rod(RED,(-s*.0205,.137,-.018),(-s*.0265,.138,-.017),.0072,.006,16);rod(EDGE,(s*.004,.154,-.03),(s*.004,.159,-.032),.007,.006,14);box(BLACK,0,.105,-.034,.014,.03,.014,.005,3)
 frame('Desk',weight=1,tf=AT(0,0,0))

# --- 4. centre stand: keyboards with palm rests, thrust levers, radios, flap and brake levers
frame('Desk',weight=1.1,tf=AT(0,0,0));DK=-.79
box(SOFT,0,DK-.215,-.235,.56,.43,1.13,.025,4);box(PANEL,0,DK-.012,-.235,.535,.03,1.1,.008,3)
FT=AT(0,DK+.0032,0)@RX(-pi/2) # x right, y forward, z up
for s in(-1,1):
 frame(weight=1.6,tf=FT);x=s*.163;box(DARKP,x,.655,.001,.185,.2,.006,.003,2)
 for j in range(6):
  for i in range(8):
   if j==5 and 1<i<6:continue
   box(KEY if (i+j)%7 else TRIM,x+(i-3.5)*.0212,.738-.0205*j,.0062,.0176,.0165,.0065,.0016,1)
  if j==5:box(KEY,x,.738-.0205*j,.0062,.08,.0165,.0065,.0016,1)
 box(DARKP,x,.485,.001,.185,.12,.006,.003,2);bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=16,radius=1);bm.transform(AT(x-s*.03,.478,-.004)@M.Diagonal((.055,.05,.05,1)));emitmesh(bm,SOFT,60)
 bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=.021);bm.transform(AT(x+s*.055,.5,.004));emitmesh(bm,RUBBER,60)
 for i in range(3):push(x+s*.035+i*s*.02,.443,None,.016)
 # radio panel
 box(DARKP,x,.29,.001,.185,.235,.006,.003,2);bezel(KEY,x,.345,.12,.072,.006,.0085,.003)
 for j in range(3):
  for u in(-1,1):push(x+u*.0785,.368-.0225*j,None,.015)
 for j in range(4):
  for i in range(3):push(x-.014+i*.0195,.282-.0175*j,None,.016)
 for i in range(6):turn(x-.075+.03*i,.198,.0082,.016,KNOB if i%2 else KEY)
 turn(x-.067,.262,.0112,.018);turn(x+.067,.262,.0112,.018)
 for u in(-1,1):
  for v in(-1,1):screw((x+u*.087,.29+v*.111,.004),(0,0,1),.003)
 # slots of the brake lever (left) and the flap lever (right)
 L=s*.163;box(DARKP,L,.03,.001,.185,.25,.006,.003,2)
 decal(label(.16,.23,[(-.045 if s<0 else -.05,.1-.05*i,t,.0095,W_) for i,t in enumerate(('KAPALI','','1/2','','TAM') if s<0 else ('0','1','2','3','TAM'))]+[(.012,-.107,'HAVA FRENİ' if s<0 else 'FLAP',.0085,W_)],'lev%d'%s,(74,85,94)),L,.03,.16,.23,.0046)
 bezel(KEY,L,.035,.016,.19,.004,.0065,.001);box(WELL,L,.035,.0048,.016,.19,.001,0)
frame(weight=1.6,tf=FT);box(DARKP,0,.585,.001,.125,.32,.006,.003,2)
def quadrant(x,w,z,r=.05,l=.13):
 "curved slot cover the levers rise from"
 a_=np.linspace(-1.5,1.5,18);rows=[[(x+u,DK-.012+r*m.cos(a),z+l*m.sin(a)) for u in(-w/2,w/2)] for a in a_];sheet(KEY,rows)
 for u in(-w/2,w/2):sheet(KEY,[[(x+u,DK-.02,z+l*m.sin(a)),(x+u,DK-.012+r*m.cos(a),z+l*m.sin(a))] for a in a_])
frame(tf=AT(0,0,0));TH=[-.031,.031];TZ=-.585;quadrant(0,.118,TZ)
for x in TH:sheet(WELL,[[(x+u,DK-.0113+.05*m.cos(a),TZ+.1304*m.sin(a)) for u in(-.004,.004)] for a in np.linspace(-1.1,1.1,10)])
frame(tf=FT);box(PANEL,0,.29,.001,.13,.235,.006,.003,2)
decal(label(.12,.22,[(-.034,.098,'1',.012,W_),(.034,.098,'2',.012,W_),(0,.03,'MOTOR',.0085,W_),(0,-.038,'MARŞ',.0085,W_),(0,-.1,'PARK FRENİ',.0075,W_)],'eng'),0,.29,.12,.22,.0046)
for s in(-1,1):box(KEY,s*.034,.35,.008,.028,.03,.014,.004,3);box(KNOB,s*.034,.352,.026,.018,.014,.03,.005,3)
turn(0,.288,.0165,.024);box(RED,0,.216,.01,.05,.017,.014,.004,3)
box(PANEL,0,.03,.001,.13,.25,.006,.003,2);turn(0,-.03,.02,.026);turn(-.034,.11,.0105,.018);turn(.034,.11,.0105,.018)
for i in range(3):push((i-1)*.03,.06,CREAM if i==1 else None,.02)
box(DARKP,0,-.21,.001,.51,.19,.006,.003,2);box(KEY,0,-.21,.006,.3,.13,.006,.004,2)

# --- 5. overhead panel: dark push buttons in rows, guards, light knobs; pale fairings on its sides
OT=AT(0,.415,-.1)@RX(pi/2-.2);frame('Desk',weight=.7,tf=OT)
sheet(DARKP,[[(-.31,-.46,-.004),(.31,-.46,-.004)],[(-.46,.46,-.004),(.46,.46,-.004)]]);box(HEAD,0,-.475,-.03,.64,.03,.08,.014,3);box(HEAD,0,.478,.03,1.3,.03,.14,.012,3)
def overhead(w,h,blocks,name):
 "blocks: (y0, y1, title, rows) from the front edge; each row lists keys: b button, g guard, k knob, t toggle"
 it=[];ln=[];put=[];GL=(70,170,96)
 for y0,y1,t,rows in blocks:
  ln.append((((-w/2+.004,y0),(w/2-.004,y0),(w/2-.004,y1),(-w/2+.004,y1),(-w/2+.004,y0)),(38,46,52),.0016));it.append((0,y1-.012,t,.0085,W_))
  n=len(rows);yy=[y0+(y1-y0-.02)*(j+.5)/n for j in range(n)]
  if n>1 and w>.3:ln.append((((-w*.33,yy[0]),(-w*.33,yy[-1])),GL,.0016));ln.append((((w*.33,yy[0]),(w*.33,yy[-1])),GL,.0016));ln.append((((-w*.33,yy[-1]),(w*.33,yy[-1])),GL,.0016))
  for y,r in zip(yy,rows):
   k=r.split()
   for i,q in enumerate(k):x=(i+.5-len(k)/2)*(w-.02)/len(k);put.append((x,y,q[0],len(put)));it.append((x,y-.0175,q[1:].replace('_',' '),.0056,W_))
 decal(label(w,h,it,name,(78,90,99),ln),0,0,w,h,.0004)
 for x,y,q,i in put:
  if q=='b':box(KEY,x,y,.003,.022,.0155,.009,.002,1);(box(CREAM,x,y-.003,.0078,.012,.0022,.0004,0) if i%4==1 else None)
  elif q=='g':box(RED if i%3 else KEY,x,y+.003,.008,.02,.026,.016,.004,2)
  elif q=='k':turn(x,y,.0112,.02)
  else:rod(KEY,(x,y,0),(x,y,.0025),.0078,n=12);rod(STEEL,(x,y,0),(x,y-.007,.021),.0028,.0046,8)
frame(weight=1.7,tf=OT)
overhead(.36,.9,[(-.447,-.33,'IŞIKLAR',['tSTROB tBEACON tNAV tLOGO tKANAT','tTAKSİ tİNİŞ tPİST kKABİN kSES']),(-.325,-.2,'BUZ ÖNLEME   ·   KABİN BASINCI',['bKANAT bMOTOR_1 bMOTOR_2 bCAM','bOTO kİRTİFA bBOŞALT']),(-.195,-.04,'HAVA   ·   SICAKLIK',['bPAKET_1 kAKIŞ bPAKET_2','kKOKPİT bÇAPRAZ kKABİN','bHAVA_1 bAPU bHAVA_2']),(-.035,.11,'ELEKTRİK',['bAKÜ_1 bAKÜ_2 bACİL bAPU','gJEN_1A bBAĞ bBAĞ gJEN_2A','bJEN_1B bDIŞ_1 bDIŞ_2 bJEN_2B']),(.115,.25,'HİDROLİK',['gYEŞİL_1 gSARI_1 gYEŞİL_2 gSARI_2','bPOMPA bPOMPA bPOMPA bPOMPA']),(.255,.447,'YANGIN',['bTÜP_1 gMOTOR_1 bTEST gMOTOR_2 bTÜP_2','bTÜP_1 bTÜP_2 gAPU bTÜP bTEST'])],'ov0')
for s in(-1,1):
 frame(tf=OT@AT(s*.188,-.455,0)@RZ(-s*.16)@AT(s*.062,.0,0)@AT(0,.45,0))
 overhead(.122,.88,[(-.43,-.3,'SİLECEK',['kHIZ','bYIKA bKES']),(-.295,-.12,'YAKIT' if s>0 else 'ADIRS',['kİR_1 kİR_2','bPOMPA bPOMPA','bPOMPA bPOMPA']),(-.115,.07,'OKSİJEN' if s<0 else 'KARGO',['bMASKE gYOLCU','bHAT bHAT','kSEÇ']),(.075,.25,'KAYIT' if s<0 else 'BAKIM',['bCVR bSİL','bYER bTEST']),(.255,.43,'UÇUŞ KUMANDA',['bPRIM bSEC','bPRIM bSEC','gTÜRBİN'])],'ov%d'%s)
 # pale fairing from the panel edge up into the roof
 rows=[]
 for t in np.linspace(0,1,12):
  e=OT@V((s*mix(.318,.468,t),mix(-.49,.47,t),0));o=V((s*mix(.47,.72,t),.545,e.z+mix(-.02,.02,t)));rows.append([e+V((0,.012,0)),e+V((0,-.012,0)),e+V((s*.02,-.022,0)),e+V((s*.07,-.018,0)),e.lerp(o,.62)+V((0,-.022,0)),o+V((s*.02,.012,0))])
 frame(weight=1,tf=AT(0,0,0));sheet(RIB,rows if s<0 else [r[::-1] for r in rows],70)
 f=rows[0];sheet(RIB,[f,[V((p.x,max(p.y,.5),p.z-.05)) for p in f]],70)
# compass and camera box at the top of the centre post, its placard; stowed sun blind on the right
frame(weight=1.2,tf=AT(0,0,0));box(KEY,0,.262,-1.2,.09,.045,.05,.012,4);rod(KEY,(0,.28,-1.19),(0,.35,-1.17),.008)
for s in(-1,1):rod(RED,(s*.022,.262,-1.176),(s*.022,.262,-1.1735),.008,.007,14)
pn=(V(S1)-V(S0)).cross(V(H0)-V(S0));box(CREAM,0,.13,mix(S0[2],H0[2],(.13-S0[1])/(H0[1]-S0[1]))+.012,.05,.028,.004,.001,rot=(-.62,0,0))

# levers
for i,x in enumerate(TH):
 C=V((x,DK-.03,TZ));frame('Thr%d'%(i+1),C,weight=1.5,tf=AT(*C));box(KEY,0,.105,0,.02,.13,.034,.006,3);tube(BLACK,[(-.0235,.186,0),(.0235,.186,0)],.0195,22,1);s=-1 if i==0 else 1;rod(RED,(s*.0235,.186,0),(s*.0285,.186,0),.0085,.0075,16);box(KEY,0,.166,.014,.036,.03,.018,.006,3)
for n,x in(('FlapLever',.163),('BrakeLever',-.163)):
 C=V((x,DK-.14,-.035));frame(n,C,weight=1.4,tf=AT(*C));box(KEY,0,.16,0,.009,.15,.022,.003);(box(BLACK,0,.245,0,.044,.03,.052,.01,4) if x>0 else tube(BLACK,[(0,.215,0),(0,.235,0),(0,.262,0)],lambda t:.012+.01*t,18,4));box(CREAM,0,.2612 if x>0 else .264,0,.022,.001,.006,0)
C=PT@V((GX,0,.004));frame('GearLever',C,weight=1.5,tf=PT@AT(GX,0,.004));rod(STEEL,(0,0,-.004),(0,0,.03),.0048);rod(CREAM,(-.009,0,.036),(.009,0,.036),.0145,n=26,ch=.3);rod(EDGE,(-.0098,0,.036),(.0098,0,.036),.0065,n=16)
print('GEAR',GY0,GY1)
if SHOW:
 cm=bpy.data.cameras.new('c');cm.lens_unit='FOV';cm.clip_start=.02;co=bpy.data.objects.new('c',cm);sc.collection.objects.link(co);sc.camera=co;C_=M(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
 wd=sc.world=bpy.data.worlds.new('w');wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(.86,.93,1,1);wd.node_tree.nodes['Background'].inputs[1].default_value=2.2
 for loc,rot,size,e in(((0,-.3,.5),(0,0,0),.9,5),((0,.72,-.44),(1.25,0,0),1.5,2.6)):
  L_=bpy.data.lights.new('l','AREA');L_.size=size;L_.energy=e;o=bpy.data.objects.new('l',L_);o.location=loc;o.rotation_euler=rot;sc.collection.objects.link(o)
 for node in list({k[0] for k in parts}):
  if node.startswith('Gear'):
   for k,v in parts.items():
    if k[0]==node:
     for o in v:o.location.z+=GY1
 sc.cycles.samples=SPP;sc.cycles.use_denoising=True;sc.render.resolution_x=880;sc.render.resolution_y=495;sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='JPEG'
 for n,p,yaw,pit,fov in(('on',(-.53,0,0),0,-7.5,81),('sag',(-.53,0,0),-52,-12,81),('sol',(-.53,0,0),58,-14,81),('asagi',(-.53,0,0),-25,-42,81),('arka',(0,.13,.62),0,-10,84),('ust',(-.53,0,.1),-20,42,81),('yak',(.3,-.1,-.1),-75,-30,60)):
  if len(SHOW.split(':'))>1 and n not in SHOW.split(':')[1].split(','):continue
  cm.angle=m.radians(fov);co.matrix_world=C_@AT(*p)@RY(m.radians(yaw))@RX(m.radians(pit));sc.render.filepath=SHOW.split(':')[0]+'/'+n+'.jpg';bpy.ops.render.render(write_still=True)
 sys.exit()
exec(compile(_src[_b:],'tankerpit.py','exec'))
