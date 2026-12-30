# Undercarriage and weapon-bay doors of the KAAN; run by kaan.py. One wheel on every leg.
G=(here/'tanker_gear.py').read_text();exec(G[:G.index('# ---- main gear')].replace('GROUND=-2.9','GROUND=0'))
HG=(here/'hornet_gear.py').read_text();exec(HG[HG.index('RIM=mat'):HG.index('# ---- nose')])
def slice_(names,planes):
 """Cuts the mesh along straight lines, so that a door taken out of it has straight edges. planes: ('d'|'x', value)"""
 for n in names:
  for o in parts[n]:
   b=bmesh.new();b.from_mesh(o.data)
   for ax,v in planes:
    co=B(v,0,0) if ax=='d' else B(0,v,0);no=(B(1,0,0)-B(0,0,0)) if ax=='d' else (B(0,1,0)-B(0,0,0))
    low=[f for f in b.faces if max(q.co.z for q in f.verts)<2.05];g=list({e for f in low for e in f.edges})+list({q for f in low for q in f.verts})+low
    bmesh.ops.bisect_plane(b,geom=g,plane_co=co,plane_no=no,dist=1e-5)
   b.to_mesh(o.data);b.free()
box=lambda d0,d1,x0,x1,h0,h1:[face(add('Well',v,[(0,1,2,3)],WELL,smooth=False),n) for v,n in(([(d0,x0,h0),(d1,x0,h0),(d1,x0,h1),(d0,x0,h1)],Vector((1,0,0))),([(d0,x1,h0),(d1,x1,h0),(d1,x1,h1),(d0,x1,h1)],Vector((-1,0,0))),([(d0,x0,h1),(d1,x0,h1),(d1,x1,h1),(d0,x1,h1)],Vector((0,0,-1))),([(d0,x0,h0),(d0,x1,h0),(d0,x1,h1),(d0,x0,h1)],Vector((0,-1,0))),([(d1,x0,h0),(d1,x1,h0),(d1,x1,h1),(d1,x0,h1)],Vector((0,1,0))))]
# ---- nose: folds forward, one wheel on a half fork, two long doors
WN=(4.25,5.8);slice_(['Under'],[('d',4.25),('d',5.8),('x',-.33),('x',.33),('x',0)]);ND,NR=5.5,.28;NH=1.86;ax=NR
for s,k in((-1,'L'),(1,'R')):
 carve(['Under'],lambda d,x,h:WN[0]<d<WN[1] and h<1.62 and abs(x)<.33 and x*s>0,'NoseDoor'+k,WELL);hinge('NoseDoor'+k,(WN[0],s*.31,1.56),(WN[1],s*.31,1.53))
box(WN[0],WN[1],-.29,.29,1.5,2.2)
for i in range(5):rod('Well',WHITE,(WN[0]+.15+.32*i,-.28,2.17),(WN[0]+.15+.32*i,.28,2.17),.018,n=6)
for x in(-.22,-.17,.2):rod('Well',HOSE,(WN[0]+.05,x,2.14),(WN[1]-.05,x,2.14),.011,n=6)
rod('g_s',WHITE,(ND,-.22,NH),(ND,.22,NH),.05,n=14);rod('g_s',WHITE,(ND,0,NH+.03),(ND,0,.98),.08,.072,n=20);rod('g_s',STEEL,(ND,0,.99),(ND,0,.93),.088,n=20)
for q in(-1,1):rod('g_s',WHITE,(ND,q*.2,NH),(ND,q*.03,1.42),.03,.026)
rod('g_s',WHITE,(ND,-.17,1.16),(ND,.17,1.16),.045,n=14) # steering jacks
rod('g_s',BLACK,(ND-.05,.13,1.36),(ND-.15,.13,1.36),.062,.075,18);rod('g_s',BEAM,(ND-.15,.13,1.36),(ND-.158,.13,1.36),.068,.062,18)
rod('g_s',HOSE,(ND+.07,.06,1.7),(ND+.09,.07,1.05),.01,n=6)
leg=pop('Nose',(ND,0,NH),holder)
rod('g_s',CHROME,(ND,0,.98),(ND,0,.74),.05,n=18);rod('g_s',WHITE,(ND,0,.78),(ND,-.05,.69),.066,n=14);rod('g_s',WHITE,(ND,-.03,.72),(ND,-.17,.64),.06,.05,14);rod('g_s',WHITE,(ND,-.17,.66),(ND,-.17,ax-.02),.05,.055,14);rod('g_s',STEEL,(ND,-.2,ax),(ND,.1,ax),.036,n=12)
rod('g_s',WHITE,(ND+.07,.03,.95),(ND+.26,0,.84),.02,n=8);rod('g_s',WHITE,(ND+.26,0,.84),(ND+.06,0,.73),.02,n=8)
fork=pop('Steer',(ND,0,ax),leg);wheel((ND,0,ax),NR,.19,1);pop('AxleN',(ND,0,ax),fork);fork.location=B(ND,0,ax)-B(ND,0,NH);bpy.data.objects['AxleN'].location=Vector()
for q in(-1,1):rod('g_b',WHITE,(ND+.24,q*.2,1.9),(ND+.03,q*.05,1.1),.028,.026,10)
pop('BraceN',(ND+.24,0,1.9),holder)
# ---- main: an upright leg inboard of one tall wheel; it folds aft and lies flat
MD,MX,MR=11.7,1.42,.48;MH=(11.55,1.02,1.78);MB=(11.2,13.3);slice_(['Duct'],[('d',11.2),('d',13.3)]+[('x',e*x) for e in(-1,1) for x in(.6,1.62)])
for s,k in((-1,'L'),(1,'R')):
 t=lambda d,x,h:(d,s*x,h)
 carve(['Duct'],lambda d,x,h:MB[0]<d<MB[1] and h<1.62 and .6<x*s<1.62,'MainDoor'+k,WELL);hinge('MainDoor'+k,(MB[0],s*.6,1.38),(MB[1],s*.6,1.38))
 a,b=sorted((s*.62,s*1.56));box(MB[0]+.01,MB[1]-.01,a,b,1.42,1.98)
 for i in range(6):rod('Well',WHITE,t(MB[0]+.2+.33*i,.63,1.95),t(MB[0]+.2+.33*i,1.55,1.95),.02,n=6)
 for x in(.7,.78,1.45):rod('Well',HOSE,t(MB[0]+.05,x,1.92),t(MB[1]-.05,x,1.92),.012,n=6)
 rod('g_s',WHITE,t(MH[0]-.24,MH[1],MH[2]),t(MH[0]+.24,MH[1],MH[2]),.075,n=16);rod('g_s',WHITE,t(*MH),t(MD,1.08,.86),.105,.092,22);rod('g_s',STEEL,t(MD,1.08,.88),t(MD,1.08,.83),.1,n=22);rod('g_s',CHROME,t(MD,1.08,.85),t(MD,1.08,MR+.1),.062,n=18)
 rod('g_s',WHITE,t(MD,1.08,MR+.17),t(MD,1.08,MR-.1),.085,.08,18);rod('g_s',WHITE,t(MD,1.06,MR),t(MD,1.3,MR),.06,n=14);rod('g_s',DISC,t(MD,1.26,MR),t(MD,1.36,MR),.2,n=26)
 rod('g_s',WHITE,t(MH[0]-.2,MH[1],MH[2]-.03),t(MD-.06,1.07,1.1),.034,n=8);rod('g_s',WHITE,t(MH[0]+.05,.76,1.66),t(MD,1.02,1.12),.04,.034,10)
 for q in(-1,1):rod('g_s',WHITE,t(MD+.09,1.08+q*.05,.95),t(MD+.3,1.08,.76),.022,n=8);rod('g_s',WHITE,t(MD+.3,1.08,.76),t(MD+.08,1.08+q*.05,MR+.1),.022,n=8)
 rod('g_s',HOSE,t(MD-.1,1.12,1.4),t(MD-.11,1.14,.75),.011,n=6);rod('g_s',HOSE,t(MD-.11,1.14,.75),t(MD-.06,1.24,MR+.15),.011,n=6)
 # side stay on the leg, and the long diagonal drag stay behind it with its joint and jack
 rod('g_s',WHITE,t(MD-.02,1.05,.98),t(MD-.04,.7,1.52),.032,.038,12);rod('g_s',STEEL,t(MD-.06,1.05,.98),t(MD+.03,1.05,.98),.052,n=14)
 rod('g_s',WHITE,t(MD+.02,1.08,.93),t(MD+.12,1.08,.93),.05,n=14)
 leg=pop('Main'+k,t(*MH),holder);wheel(t(MD,MX,MR),MR,.26,s);pop('Axle'+k,t(MD,MX,MR),leg)
 A,P=(12.78,.96),(MD+.1,1.08);HA,HP=1.72,.93;q=lambda f,o=0:t(A[0]+(P[0]-A[0])*f,A[1]+(P[1]-A[1])*f+o,HA+(HP-HA)*f)
 for e in(-.045,.045):rod('g_b',WHITE,q(0,e),q(.54,e),.026,n=10)
 rod('g_b',WHITE,q(.5,-.07),q(.5,.07),.05,n=14);rod('g_b',WHITE,q(.5),q(1),.042,.034,14);rod('g_b',STEEL,q(.97,-.06),q(.97,.06),.036,n=12);rod('g_b',CHROME,q(.12),q(.47),.02,n=10)
 rod('g_b',WHITE,q(0,-.1),q(0,.1),.045,n=12);pop('Brace'+k,t(A[0],A[1],HA),holder)
