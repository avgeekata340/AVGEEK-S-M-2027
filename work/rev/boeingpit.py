"""777-300ER kokpiti, gerçek kokpit fotoğrafından kuruldu: kahverengi paneller, siperlikte
otopilot paneli, yan yana beş kare ekran, ortada alt ekran ile iki kumanda ekranı, boynuz
biçimli lövyeler, gaz kollarının solunda hız freni, sağında flap. Kabuk ve koltuklar
airbuspit.py ile, yardımcı şekiller ve pişirme tankerpit.py ile ortaktır.
Kullanım: <blender python> boeingpit.py [örnek sayısı] [prova klasörü]; python3 paketle.py b777pit"""
import sys
from pathlib import Path
SHOW=sys.argv[2] if len(sys.argv)>2 else None;sys.argv=[sys.argv[0],sys.argv[1] if len(sys.argv)>1 else '64','airbus','boeing']
_dir=Path(__file__).resolve().parent;_src=(_dir/'tankerpit.py').read_text();_air=(_dir/'airbuspit.py').read_text();_b=_src.index('# --- join, unwrap')
exec(compile(_src[:_src.index('# --- 1. the shell')],'tankerpit.py','exec'))
def piece(a,b,*swap,src=None):
 t=src or _air;t=t[t.index(a):t.index(b)]
 for u,v in swap:
  assert u in t,u;t=t.replace(u,v)
 return compile(t,'ortak','exec')
SHIELD=mat('Shield7',0x35342f,.92);YOKE=mat('Yoke7',0x2c241d,.5,wear=.15);BONE=mat('Bone',0xcfc6b0,.55);POST=mat('Post',0xb49f7e,.75);CLEAR=mat('Clear',0x9a9c98,.3)
exec(piece('TRIM=mat','# --- 2. glare shield',('0x58616a','0x7b684c'),('0x34393e','0x37312a'),('0x24282b','0x262522'),('0x565a5e','0x5c4d38'),('0x8b9093','0x9b8b70'),('0xb4b7b6','0x857154'),('0x77828a','0x857154'),('0x5d6871','0x65533c'),('0x687985','0x6d5a41'),('0x4a555e','0x524430'),('0xb9bdbb','0xd2cbb8'),('0x3d3f44','0x4a3a2b'),('0x4b5a72','0x483a2d'),
 ('for q in(TRIM,HEAD,ROOF)','for q in(TRIM,HEAD,ROOF,POST)'),('p.material_index=3 if y>.36','p.material_index=4 if abs(c.x)<.3 and -.2<y<.31 else 3 if y>.36'),('box(SOFT,s*(x-.115),y-.16,.36,.03,.14,.2,.012,3,rot=(0,0,-s*.3))','box(SOFT,s*(x-.135),y-.33,.6,.03,.16,.2,.012,3)'),('(.05,.07,.15,.05)','(.05,.06,.07,.05)'),
 ('S0,S1,S2,S3=(0,-.21,-1.56),(.95,-.2,-1.34),(1.27,-.175,-.72)','S0,S1,S2,S3=(0,-.2,-1.5),(1.0,-.2,-1.24),(1.29,-.18,-.62)'),('H0,H1,H2,H3=[0,.345,-1.16],[.79,.335,0],[1.12,.285,0]','H0,H1,H2,H3=[0,.335,-1.18],[.86,.33,0],[1.13,.3,0]')))
exec(piece('def label(','# autopilot panel in the middle',('(104,121,133)','(109,90,65)'),('(226,231,233)','(233,229,216)')))
BR=(109,90,65);BK=(84,70,49)

# --- 2. glare shield: a raised box for the autopilot panel, padded wings falling away to the sides
frame('Desk',(0,0,0),weight=.6)
END=1.235;BOT=-.276;FZ=lambda x:-.765+.07*max(0,x*x-.15);TOP=lambda x:mix(-.146,-.2,step(.385,.5,abs(x)))-.03*max(0,abs(x)-.5)
xs=sorted(set([round(v,4) for v in np.linspace(-END,END,45)]+[s*v for s in(-1,1) for v in np.linspace(.375,.51,13)]));rows=[]
for a in np.linspace(0,1,12):
 rows.append([(x*mix(1,.985,a),mix(TOP(x)+.004,-.23,step(.2,.85,a)),mix(FZ(x)-.004,min(FZ(x)-.05,-1.52+.26*abs(x) if abs(x)<.97 else -1.27+(abs(x)-.97)*1.9),a)) for x in xs])
sheet(SHIELD,rows);tube(SHIELD,[(x,TOP(x)+.0015,FZ(x)+.002) for x in xs],.011,10,0)
frame('Desk',weight=1.4);sheet(SHIELD,[[(x,TOP(x)-.001,FZ(x)) for x in xs],[(x,BOT+.006,FZ(x)) for x in xs],[(x,BOT,FZ(x)-.006) for x in xs]])
frame('Desk',weight=.4);sheet(SHIELD,[[(x,BOT,FZ(x)-.006) for x in xs],[(x,-.296,-.9+.13*max(0,abs(x)-.6)) for x in xs]])
strip=lambda x:AT(x,(TOP(x)+BOT)/2,FZ(x))@RY(-m.atan(.14*x))
MCP=AT(0,-.2125,-.7625);frame('Desk',weight=2,tf=MCP);WX=[-.145,0,.078,.165]
it=[(x,.0435,t,.0072,W_) for x,t in zip(WX,('IAS  MACH','HDG  TRK','V/S  FPA','ALTITUDE'))]+[(-.213,.036,'A/T ARM',.0056,W_),(-.075,.036,'F/D',.0056,W_),(-.145,-.0515,'HIZ',.006,W_),(0,-.0515,'HOLD',.006,W_),(.165,-.0515,'HOLD',.006,W_),(.078,-.0515,'UP',.0052,W_),(0,.012,'SEL',.005,W_),(-.075,-.0515,'A/P AYIR',.0056,W_),(.225,.036,'A/P',.0062,W_)]
for s in(-1,1):it+=[(s*.302-.036,.0475,'RADYO',.0056,W_),(s*.302+.034,.0475,'BARO',.0056,W_),(s*.302-.036,.002,'KİP',.0056,W_),(s*.302+.034,.002,'MENZİL',.0056,W_)]+[(s*.302+(i-3)*.0178,-.0545,t,.0044,W_) for i,t in enumerate(('WXR','STA','WPT','ARPT','DATA','POS','TERR'))]
box(PANEL,0,0,-.012,.752,.119,.024,.004,3);decal(label(.744,.113,it,'mcp',BR,[(((s*.238,-.056),(s*.238,.056)),(44,38,30),.0016) for s in(-1,1)]),0,0,.744,.113,.0006)
for x in WX:bezel(KEY,x,.0265,.052,.0195,.0028,.004,.002)
turn(-.145,-.012,.0145,.022);turn(0,-.014,.0125,.021);turn(.165,-.012,.0135,.022)
box(WELL,.078,-.018,.001,.014,.046,.002,0);rod(KNOB,(.0735,-.018,.001),(.0825,-.018,.001),.0195,n=24) # vertical speed wheel
for x,y in((-.095,.012),(-.095,-.012),(-.095,-.036),(-.19,-.03),(-.19,-.008),(.04,-.036),(.118,-.036),(.118,-.012),(-.042,-.036)):box(KEY,x,y,.002,.021,.0165,.009,.0016,1);box(CREAM,x,y-.0045,.0068,.011,.002,.0005,0)
for x in(-.222,.222):box(KEY,x,.016,.002,.024,.019,.009,.0016,1);box(CREAM,x,.0125,.0068,.013,.0022,.0005,0)
for x in(-.222,-.205):rod(STEEL,(x,-.022,0),(x,-.017,.018),.0026,.0042,8)
box(BONE,-.03,-.0405,.003,.045,.0145,.009,.002,2)
for s in(-1,1):
 c=s*.302
 for u,v,r in((-.036,.0275,.0125),(.034,.0275,.0125),(-.036,-.0185,.0118),(.034,-.0185,.0118)):turn(c+u,v,r,.019);rod(KNOB,(c+u,v,.019),(c+u,v,.027),r*.55,n=18)
 for i in range(7):box(KEY,c+(i-3)*.0178,-.0435,.002,.0148,.0105,.007,.0014,1)
 for u in(-1,1):
  for v in(-1,1):screw((c+u*.064,v*.0515,.0006),(0,0,1),.0024)
 frame(tf=strip(s*.445)@AT(0,.0,0));box(KEY,0,.008,.002,.046,.034,.01,.003,2)
 for x in(.52,.56,.6):frame(tf=strip(s*x));box(KEY,0,-.012,.002,.026,.014,.008,.002,1)
 for x in(.7,.78,1.0):frame(tf=strip(s*x));turn(0,-.004,.0105,.02)
 frame(tf=strip(s*.88));cup(KEY,0,-.002,.021,.005);rod(WELL,(0,-.002,0),(0,-.002,.003),.0205,n=20)
 frame(tf=MCP)

# --- 3. main panel: five equal square displays in one row
PT=AT(0,-.268,-.865)@RX(-.15);DU=.192;DY=-.15;XS=[-.555,-.335,0,.335,.555]
frame('Desk',weight=1.3,tf=PT);box(PANEL,0,-.165,-.012,1.42,.33,.022,.004,3)
def display(x,y):
 bezel(DARKP,x,y,DU,DU,.0125,.012,.009)
 for u in(-1,1):
  for v in(-1,1):screw((x+u*.0985,y+v*.0985,.0118),(0,0,1),.0024)
for x in XS:display(x,DY)
for x in(-.222,-.112,.112,.222):box(WELL,x,-.165,-.0008,.0016,.32,.001,0)
bezel(KEY,-.168,-.13,.07,.07,.0075,.011,.005)
for i in range(3):box(KEY,-.168+(i-1)*.024,-.185,.003,.0165,.0125,.008,.0016,1)
decal(label(.1,.07,[(0,.018,'YEDEK GÖSTERGE',.0062,W_),(0,-.012,'777-300ER',.0115,W_)],'isfd',BR),-.168,-.232,.1,.07,.0002)
decal(label(.17,.03,[(0,0,'BOEING 777',.0155,(48,42,34))],'marka',BR),0,-.281,.17,.03,.0002)
GX=.168;GY0=-.17;GY1=-.255;bezel(KEY,GX,-.212,.017,.118,.004,.004,.001);box(WELL,GX,-.212,.0008,.017,.118,.001,0)
decal(label(.1,.05,[(0,.012,'İNİŞ TAKIMI',.0066,W_)],'takim',BR),GX,-.075,.1,.05,.0002)
for i in range(3):cup(KEY,GX-.016+.016*i,-.12,.0062,.004,.0014,14)
decal(label(.1,.05,[(-.036,.012,'RTO',.0062,W_),(.036,.012,'1',.0062,W_),(.036,-.012,'MAX',.0062,W_),(0,-.021,'OTO FREN',.0058,W_)],'oto',BR),GX,-.301,.1,.05,.0002);turn(GX,-.297,.0135,.02)
for s in(-1,1):
 frame('Desk',weight=1.3,tf=PT);x=s*.335;box(DARKP,x,-.292,-.001,.206,.058,.004,.003,2);decal(label(.08,.036,[(0,.006,'TC-JJR',.0125,W_),(0,-.009,'THY',.0085,W_)],'plaka%d'%s,(28,28,27)),x-s*.045,-.292,.08,.036,.0014)
 turn(x+s*.055,-.294,.013,.02);decal(label(.07,.014,[(0,0,'İÇ EKRAN',.0066,W_)],'ice%d'%s,BK),x+s*.055,-.2715,.06,.012,.0014)
 box(DARKP,s*.555,-.292,-.001,.206,.058,.004,.003,2)
 for i in range(4):turn(s*.555+(i-1.5)*.044,-.293,.0098,.017)
 # panel beside the outer display, turned towards the pilot: clock, light knobs, map lamp
 frame(tf=PT@AT(s*.71,0,0)@RY(-s*.3));box(PANEL,s*.15,-.165,-.011,.31,.33,.022,.004,3)
 cup(KEY,s*.062,-.105,.034,.007);rod(WELL,(s*.062,-.105,0),(s*.062,-.105,.002),.0335,n=26)
 for i in range(3):turn(s*(.15+.05*i),-.08,.0112,.019);turn(s*(.15+.05*i),-.14,.0112,.019)
 for i in range(3):push(s*(.04+.024*i),-.17,CREAM if i==1 else None,.018)
 box(KEY,s*.17,-.235,.004,.15,.08,.012,.006,3)
 for i in range(6):box(WELL,s*.17,-.207-.011*i,.0105,.13,.0045,.001,0)
 box(DARKP,s*.4,-.165,-.04,.26,.4,.02,.004,3) # closed right up to the wall
 # --- leg well, rudder pedals
 frame(tf=AT(0,0,0),weight=.7);q=lambda x:s*x
 rows=[[(q(.27),-.56,-.86),(q(1.02),-.56,-.74)],[(q(.27),-.64,-1.3),(q(1.02),-.64,-1.3)],[(q(.27),-1.2,-1.36),(q(1.02),-1.2,-1.36)]];sheet(WELL,rows)
 c=s*SEAT
 for u in(-1,1):box(KEY,c+u*.125,-.98,-1.02,.11,.16,.025,.012,3,rot=(-.35,0,0));box(EDGE,c+u*.125,-.975,-1.005,.08,.11,.004,.002,rot=(-.35,0,0));rod(STEEL,(c+u*.125,-1.04,-1.04),(c+u*.125,-1.19,-1.15),.013)
 # --- side console: speaker, oxygen panel, steering tiller, cup holder, window crank
 frame(weight=1.1);CY_=-.665;rows=[]
 for z in np.linspace(-.8,.5,9):rows.append([(q(p),y,z) for p,y in((1.17,CY_),(.86,CY_),(.838,CY_-.006),(.828,CY_-.03),(.80,-.9),(.80,-1.2))])
 sheet(SOFT,rows,35);box(SOFT,q(1.02),-.88,.5,.44,.6,.03,.012,3)
 QF=AT(q(1.0),-.617,-.72)@RY(-s*.3)@RX(-.12);frame(tf=QF);box(WALL,0,0,-.012,.4,.1,.024,.01,3)
 for i in range(13):
  for j in range(6):
   u,v=(i-6)*.011+(.0055 if j%2 else 0),(j-2.5)*.0125
   if (u/.075)**2+(v/.038)**2<1:rod(WELL,(-s*.09+u,v,-.001),(-s*.09+u,v,.0006),.0022,n=6,ch=.05)
 box(PANEL,s*.08,0,.001,.12,.078,.006,.003);frame(tf=QF@AT(0,0,.004))
 for i in range(3):turn(s*.08+(i-1)*.035,.014,.009,.015);push(s*.08+(i-1)*.035,-.02,CREAM if i==1 else None,.018)
 frame(tf=AT(0,0,0));T_=V((q(.93),CY_,-.42)) # tiller: a short crank with an upright grip
 rod(DARKP,T_,T_+V((0,.014,0)),.052,.049,30);rod(KEY,T_+V((0,.014,0)),T_+V((0,.04,0)),.02,.018,20);box(YOKE,T_.x,T_.y+.047,T_.z-.022,.03,.016,.085,.007,4);tube(YOKE,[T_+V((0,.05,-.055)),T_+V((0,.075,-.057)),T_+V((0,.1,-.056))],lambda t:.0125+.003*m.sin(t*pi),18,6)
 box(PANEL,q(.99),CY_+.002,-.14,.25,.008,.26,.004,2)
 for i in range(6):
  x_,z_=q(.92+.07*(i%3)),-.2+.1*(i//3);(turn if 0 else rod)(KEY,(x_,CY_+.006,z_),(x_,CY_+.024,z_),.0115,.01,20);box(CREAM,x_,CY_+.0245,z_-.004,.0018,.001,.009,0)
 rod(KEY,(q(1.09),CY_,.09),(q(1.09),CY_+.008,.09),.036,.034,24);rod(WELL,(q(1.09),CY_+.008,.09),(q(1.09),CY_+.009,.09),.029,n=24)
 box(KEY,q(.96),CY_+.001,.24,.2,.006,.26,.004,2);box(WELL,q(.96),CY_+.0045,.24,.17,.002,.23,.001)
 x_,y_=arc(-.3);rod(DARKP,(s*(x_-.1),y_-.3,-.3),(s*(x_-.135),y_-.3,-.3),.032,.03,24);box(KEY,s*(x_-.15),y_-.27,-.3,.014,.09,.02,.006,3);rod(KNOB,(s*(x_-.15),y_-.235,-.3),(s*(x_-.19),y_-.235,-.3),.013,.015,18)
 tube(KEY,[(q(1.13),-.42,-.72),(q(1.1),-.4,-.68),(q(1.06),-.44,-.65),(q(1.08),-.5,-.66)],.004,8);rod(KEY,(q(1.135),-.4,-.735),(q(1.125),-.42,-.7),.012,.017,16)

# --- 4. centre stand: sloping front with the lower display between two control units
frame('Desk',weight=1.1,tf=AT(0,0,0));DK=-.79;QT=-.752
box(DARKP,0,-1.0,-.21,.53,.42,1.08,.02,4);box(PANEL,0,DK-.012,.1,.53,.03,.47,.008,3)
CT=AT(0,-.6875,-.69)@RX(-.939);frame('Desk',weight=1.6,tf=CT);box(PANEL,0,0,-.03,.54,.37,.058,.008,3)
display(0,.05);decal(label(.2,.05,[(0,.006,'ALT EKRAN · DÜMEN TRİMİ',.0068,W_)],'alt',BR),0,-.088,.2,.05,.0002)
for i in range(4):push((i-1.5)*.03,-.118,None,.019)
def cdu(x,y):
 "control display unit: screen between its line keys, function keys and the letter board"
 box(DARKP,x,y,.004,.149,.262,.012,.005,3);bezel(KEY,x,y+.066,.108,.084,.004,.0125,.004,.001)
 for v in range(6):
  for u in(-1,1):box(KEY,x+u*.0655,y+.098-.0128*v,.0115,.011,.0075,.005,.001,1)
 for j in range(2):
  for i in range(6):box(KEY,x+(i-2.5)*.0208,y+.0085-.0145*j,.0115,.0172,.0112,.005,.0014,1)
 for j in range(6):
  for i in range(7):
   if j==0 and i<3:continue
   rod(KNOB if i<3 and j<5 else KEY,(x+(i-3)*.0182,y-.0255-.0165*j,.009),(x+(i-3)*.0182,y-.0255-.0165*j,.0152),.0066,.006,10) if i<3 else box(KEY,x+(i-3)*.0182,y-.0255-.0165*j,.0125,.0145,.0125,.0055,.0014,1)
 for u in(-1,1):
  for v in(-1,1):screw((x+u*.069,y+v*.1255,.0098),(0,0,1),.0028)
for s in(-1,1):
 cdu(s*.187,.03);bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=14,radius=1);bm.transform(AT(s*.187,-.142,.0)@M.Diagonal((.066,.035,.03,1)));emitmesh(bm,YOKE,60)
frame(tf=AT(0,0,0),weight=1.5) # throttle stand
box(PANEL,0,QT-.09,-.325,.292,.18,.39,.014,4)
def slot(x,w,z,r=.05,l=.13,g=.008):
 a_=np.linspace(-1.5,1.5,18);sheet(DARKP,[[(x+u,QT-.012+r*m.cos(a),z+l*m.sin(a)) for u in(-w/2,w/2)] for a in a_])
 for u in(-w/2,w/2):sheet(DARKP,[[(x+u,QT-.02,z+l*m.sin(a)),(x+u,QT-.012+r*m.cos(a),z+l*m.sin(a))] for a in a_])
TH=[-.032,.032];TZ=-.385;slot(0,.112,TZ);slot(-.088,.036,TZ,.034);slot(.101,.036,TZ,.034)
for x,r in((-.032,.05),(.032,.05),(-.088,.034),(.101,.034)):sheet(WELL,[[(x+u,QT-.0112+r*m.cos(a),TZ+.1304*m.sin(a)) for u in(-.004,.004)] for a in np.linspace(-1.1,1.1,10)])
FT=AT(0,QT+.0004,0)@RX(-pi/2);frame(tf=FT) # x right, y forward, z up
decal(label(.022,.2,[(0,.088-.029*i,t,.0088,W_) for i,t in enumerate(('0','1','5','15','20','25','30'))],'flapy',BR),.134,-TZ,.022,.2,.0002)
decal(label(.024,.2,[(0,.085,'KAP',.0072,W_),(0,.045,'HAZIR',.0052,W_),(0,-.02,'UÇUŞ',.0056,W_),(0,-.085,'AÇIK',.0066,W_)],'frenyaz',BR),-.133,-TZ,.024,.2,.0002)
for i,x in enumerate((-.121,-.107)):frame(tf=AT(x,QT,-.27));box(STEEL,0,.02,0,.004,.05,.01,.001);box(BONE,0,.055,0,.0115,.05,.022,.004,3)
frame(tf=FT);decal(label(.27,.075,[(-.09,.029,'STAB',.007,W_),(-.09,-.03,'KES',.007,W_),(.035,.029,'YAKIT KUMANDASI',.0075,W_),(0,-.03,'1',.009,W_),(.075,-.03,'2',.009,W_)],'yakit',BR),0,.178,.27,.075,.0002)
for x in(-.102,-.078):box(RED,x,.178,.012,.017,.036,.022,.004,3)
for x in(0,.075):rod(KEY,(x,.178,0),(x,.178,.006),.015,n=20);rod(STEEL,(x,.178,.004),(x,.186,.028),.0045);rod(KEY,(x,.186,.026),(x,.188,.04),.0095,.011,16)
FT=AT(0,DK+.0032,0)@RX(-pi/2);frame(tf=FT)
for s in(-1,1):box(DARKP,s*.206,.32,.001,.116,.37,.006,.003,2)
decal(label(.1,.05,[(0,.012,'PARK FRENİ',.0085,W_),(0,-.006,'ÇEK',.0075,W_)],'park',BK),-.206,.46,.1,.05,.0046);rod(STEEL,(-.206,.4,0),(-.206,.4,.035),.006);box(KEY,-.206,.4,.042,.046,.02,.018,.006,3)
decal(label(.1,.05,[(0,.006,'YEDEK FLAP',.0085,W_)],'yflap',BK),.206,.46,.1,.05,.0046);turn(.206,.405,.016,.026);box(KEY,.206,.35,.004,.03,.03,.014,.003,2)
for i in range(3):turn(-.206+(i-1)*.032,.29,.0095,.017);turn(.206+(i-1)*.032,.29,.0095,.017)
# engine fire handles, then the third control unit between the radio panels
box(DARKP,0,.075,.001,.15,.09,.006,.003,2)
for x in(-.036,.036):box(WELL,x,.075,.006,.046,.06,.008,.004,2);box(RED,x,.077,.022,.024,.03,.034,.006,3)
frame(tf=FT@AT(0,-.115,-.004));cdu(0,0);frame(tf=FT)
for s in(-1,1):
 x=s*.172
 for y0,k in((.055,0),(-.09,1),(-.24,0)): # audio panels and radio tuning panel
  box(DARKP,x,y0,.001,.18,.138,.006,.003,2)
  if k:
   for u in(-1,1):bezel(KEY,x+u*.043,y0+.035,.066,.024,.004,.0075,.002);turn(x+u*.055,y0-.035,.0155,.02);rod(KNOB,(x+u*.055,y0-.035,.02),(x+u*.055,y0-.035,.03),.009,n=18)
   for i in range(3):push(x+(i-1)*.026,y0-.002,CREAM if i==0 else None,.018)
   push(x,y0-.035,None,.022)
  else:
   for i in range(5):push(x+(i-2)*.033,y0+.05,CREAM if i%2==0 else None,.02)
   for j in range(2):
    for i in range(6):turn(x+(i-2.5)*.0285,y0+.018-.036*j,.0088,.016,KNOB)
   turn(x,y0-.05,.011,.018);box(KEY,x+.05,y0-.05,.008,.03,.012,.01,.002,1)
  for u in(-1,1):
   for v in(-1,1):screw((x+u*.084,y0+v*.063,.004),(0,0,1),.0028)
box(PANEL,0,-.285,.001,.15,.07,.006,.003,2)

# --- 5. overhead panel, wide and brown, white rotary knobs
exec(piece('# --- 5. overhead panel','# compass and camera box',('(78,90,99)','(88,74,53)'),('(38,46,52)','(52,45,36)'),('GL=(70,170,96)','GL=(200,192,172)'),
 ("(-.447,-.33,'IŞIKLAR',['tSTROB tBEACON tNAV tLOGO tKANAT','tTAKSİ tİNİŞ tPİST kKABİN kSES'])","(-.447,-.33,'IŞIKLAR',['tİNİŞ_SOL tBURUN tİNİŞ_SAĞ tTAKSİ tPİST','tBEACON tNAV tLOGO tKANAT tSTROB'])"),
 ("'BUZ ÖNLEME   ·   KABİN BASINCI',['bKANAT bMOTOR_1 bMOTOR_2 bCAM','bOTO kİRTİFA bBOŞALT']","'BUZ ÖNLEME   ·   KEMER İKAZI',['kKANAT kMOTOR_1 kMOTOR_2','kKEMER kSİGARA bCAM bCAM']"),
 ("'HAVA   ·   SICAKLIK',['bPAKET_1 kAKIŞ bPAKET_2','kKOKPİT bÇAPRAZ kKABİN','bHAVA_1 bAPU bHAVA_2']","'HİDROLİK',['bSOL bC1 bC2 bSAĞ','kTALEP kTALEP kTALEP kTALEP','bARIZA bARIZA bARIZA bARIZA']"),
 ("'ELEKTRİK',['bAKÜ_1 bAKÜ_2 bACİL bAPU','gJEN_1A bBAĞ bBAĞ gJEN_2A','bJEN_1B bDIŞ_1 bDIŞ_2 bJEN_2B']","'ELEKTRİK',['bAKÜ kAPU bAPU_JEN bYARDIMCI','bBAĞ bDIŞ_1 bDIŞ_2 bBAĞ','bJEN_1 gAYIR_1 gAYIR_2 bJEN_2']"),
 ("'HİDROLİK',['gYEŞİL_1 gSARI_1 gYEŞİL_2 gSARI_2','bPOMPA bPOMPA bPOMPA bPOMPA']","'MOTOR MARŞ',['kMARŞ_1 bEEC_1 bEEC_2 kMARŞ_2','bATEŞLEME bOTO bOTO bATEŞLEME']"),
 ("'YANGIN',['bTÜP_1 gMOTOR_1 bTEST gMOTOR_2 bTÜP_2','bTÜP_1 bTÜP_2 gAPU bTÜP bTEST']","'YANGIN · KARGO',['bÖN gAPU bTEST gBOŞALT bARKA','bTÜP_1 bTÜP_2 kSEÇ bTÜP bTEST']"),("'ADIRS'","'ATALET'"),("['kİR_1 kİR_2'","['kSOL kSAĞ'")))
frame(weight=1.2,tf=AT(0,0,0));box(HEAD,0,.262,-1.19,.105,.075,.06,.014,4);rod(HEAD,(0,.29,-1.18),(0,.36,-1.16),.012);rod(WELL,(0,.262,-1.162),(0,.262,-1.158),.026,n=24);box(CREAM,0,.262,-1.157,.034,.007,.001,0);box(CREAM,.0,.135,-1.31,.045,.06,.004,.001,rot=(-.5,0,0))

# --- 6. what moves
exec(piece("for s,n in((-1,'L'),(1,'R')):\n C=V((s*SEAT,-1.18,-.76))","for i,x in enumerate(TH):",('-1.18,-.76','-1.215,-.76'),('BLACK','YOKE'),('LEATHER','YOKE'),src=_src))
for i,x in enumerate(TH): # bone coloured grips, the reverser levers in front of them
 C=V((x,QT-.03,TZ));frame('Thr%d'%(i+1),C,weight=1.5,tf=AT(*C));box(KEY,0,.11,0,.02,.15,.034,.006,3)
 tube(BONE,[(-.029,.196,0),(-.015,.196,0),(0,.196,0),(.015,.196,0),(.029,.196,0)],lambda t:.0145+.0065*abs(2*t-1)**1.6,22,5);box(KEY,0,.172,-.034,.012,.05,.012,.003,2,rot=(.5,0,0));tube(BONE,[(-.02,.196,-.044),(0,.196,-.044),(.02,.196,-.044)],lambda t:.0085+.004*abs(2*t-1)**1.6,18,5)
 s=-1 if i==0 else 1;rod(RED,(s*.029,.196,0),(s*.033,.196,0),.0075,.0065,14)
C=V((.101,QT-.03,TZ));frame('FlapLever',C,weight=1.4,tf=AT(*C));box(STEEL,0,.09,0,.007,.13,.016,.002);box(BONE,0,.165,0,.04,.024,.034,.007,4);decal(label(.034,.02,[(0,0,'FLAP',.0088,(40,38,34))],'flk',(207,198,176)),0,.165,.034,.018,.0174)
C=V((-.088,QT-.03,TZ));frame('BrakeLever',C,weight=1.4,tf=AT(*C));box(STEEL,0,.09,0,.007,.13,.016,.002);box(BONE,0,.178,0,.026,.055,.022,.007,4);decal(label(.024,.046,[(0,.009,'HIZ',.0085,(40,38,34)),(0,-.007,'FRENİ',.0066,(40,38,34))],'hfk',(207,198,176)),0,.178,.022,.044,.0114)
C=PT@V((GX,0,.004));frame('GearLever',C,weight=1.5,tf=PT@AT(GX,0,.004));rod(STEEL,(0,0,-.004),(0,0,.036),.0052);rod(BONE,(-.009,0,.044),(.009,0,.044),.0175,n=26,ch=.3);rod(EDGE,(-.0098,0,.044),(.0098,0,.044),.0075,n=16)
exec(compile(_air[_air.index('if SHOW:'):],'airbuspit.py','exec'))
