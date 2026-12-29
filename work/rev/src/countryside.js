// Coverage only stores settlement, vegetation, water and dry ground.
// All crop colours, irrigation strips, gravel and block edges are procedural.
export const fields=`
    // World position for patterns that must not move with the render origin.
  vec2 wide=xy+anchor;
  float plainHome=smoothstep(0.,2600.,min(60000.-abs(wide.x),50000.-abs(wide.y)));
  // Streams narrower than a cover cell keep a thin core outside the 30 m data.
  float sea=1.-smoothstep(1.5,5.,heightM);
  // Rivers run on between the squares of the survey instead of from bead to bead.
  if(range<16000.&&land.b>.02){
   float k=TEXEL*.62;vec2 at=xy/BIOME+shiftFine;
   float run=(texture2D(biomes,at+vec2(k,k*.4)).b+texture2D(biomes,at+vec2(-k*.4,k)).b+texture2D(biomes,at-vec2(k,k*.4)).b+texture2D(biomes,at+vec2(k*.4,-k)).b)*.25;
   land.b=mix(clamp((mix(land.b,run,.8)-.42)*1.9+.42,0.,1.),land.b,smoothstep(9000.,16000.,range));
  }
  float wet=smoothstep(mix(.42,.21,max(sea,plainHome)),mix(.72,.61,max(sea,plainHome)),land.b);
  // Uneven country at field, hillside and shrub scale, without tiling.
  float wideN=.5,fineN=.5,shrub=.5;
  if(plainHome<1.){
   wideN=patches(wide/1370.)*.6+patches(wide/410.)*.4;
   fineN=patches(wide/118.)*.6+patches(wide/37.)*.4;
   shrub=mix(patches(wide/9.),.5,smoothstep(3.,10.,max(df.x,df.y)));
  }
  float detail=texture2D(grit,xy*.009).r;
  float seed=hashPad(floor(xy*.3));
  float footprint=max(df.x,df.y);
  vec2 warp=vec2(sin(wide.y*.00105),cos(wide.x*.00131));
  vec2 sector=floor((wide+warp*187.)/4130.);
  float code=hashPad(sector+317.);
  float theta=.21+floor(code*6.)*.19;
  vec2 axis=vec2(cos(theta),sin(theta));
  vec2 local=mat2(axis,vec2(-axis.y,axis.x))*wide;
  local+=warp*(49.+code*105.);
  float row=floor(local.y/517.);
  float size=126.+hashPad(vec2(row,code))*347.;
  vec2 span=vec2(size,517.);
  vec2 field=(local+vec2(1387.*hashPad(vec2(row,752.)),0.))/span;
  vec2 district=floor(field);
  vec2 divisions=1.+floor(vec2(hashPad(district+87.),hashPad(district.yx-71.))*vec2(2.,4.));
  field*=divisions;span/=divisions;
  vec2 cell=floor(field);
  vec3 h3=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
  h3+=dot(h3,h3.yzx+33.33);
  float crop=fract((h3.x+h3.y)*h3.z);
  vec2 edges=abs(fract(field)-.5);
  vec2 space=(.5-edges)*span;
  float border=min(space.x,space.y);
  float furrow=dash(border,2.4,footprint);
  float track=dash(border-4.7,1.45,footprint);
  float slope=smoothstep(125.,520.,heightM)*plainHome;
  float woodland=max(smoothstep(.14,.77,land.g),slope*.69);
  float till=mix(local.x,local.y,step(.45,crop));
  float bands=.5+.5*sin(till*(.44+crop*.41));
  float rows=(bands-.5)*(1.-smoothstep(3.,14.,footprint));
  vec3 farm=mix(vec3(.062,.103,.027),vec3(.237,.252,.081),min(1.,crop*1.7));
  farm=mix(farm,mix(vec3(.189,.106,.045),vec3(.411,.319,.141),crop),smoothstep(.54,.94,crop));
  float variation=texture2D(rock,xy*.00073).r;
  farm*=.49+detail*.38+broad.g*.65+mottle*.41+rows*.26+variation*.96;
  farm=mix(farm,vec3(.041,.076,.019)*(.72+detail),.56*smoothstep(.22,.43,variation));
  farm=mix(farm,vec3(.169,.106,.047)*(.74+mottle),1.-smoothstep(.06,.15,crop));
  // Each parcel carries its own crop, so the plain reads as a patchwork.
  float sown=floor(fract(crop*7.31+h3.x*.613)*6.);
  float fineGrain=1.-smoothstep(2.,9.,footprint);
  float tramline=dash(mod(till,18.)-9.,.55,footprint);
  if(sown<1.){
    // Ripe wheat with the sprayer's tramlines.
    farm=mix(farm,vec3(.44,.305,.078)*(.7+detail*.45+mottle*.45+rows*.35),.86)*(1.-.3*tramline);
  }else if(sown<2.){
    // Young cereal and maize.
    farm=mix(farm,vec3(.072,.175,.026)*(.68+detail*.6+mottle*.45+rows*.5),.84)*(1.-.24*tramline);
  }else if(sown<3.){
    // Freshly ploughed, deep furrows.
    farm=mix(farm,vec3(.182,.088,.041)*(.72+mottle*.6+detail*.3),.88)*(1.+rows*.9);
  }else if(sown<4.){
    // Sunflowers in the north west, cotton in the south east, clover elsewhere.
    float head=1.-smoothstep(.16,.36,length(fract(local/2.7)-.5));
    head=mix(head,.34,smoothstep(.45,1.9,footprint));
    vec3 bloom=wide.x<-380000.?vec3(.82,.55,.015):wide.x>230000.?vec3(.72,.72,.66):vec3(.16,.27,.05);
    farm=mix(vec3(.052,.11,.022)*(.75+detail*.5),bloom,head*.92);
  }else if(sown<5.){
    // Orchards, olive groves and vineyards on bare earth.
    vec2 q=local/vec2(7.4,h3.y>.5?7.4:2.9);
    float bush=1.-smoothstep(.2,.38,length(fract(q)-.5));
    bush=mix(bush,.33,smoothstep(1.2,4.5,footprint));
    farm=mix(vec3(.245,.172,.086)*(.75+mottle*.5),vec3(.03,.082,.022)*(.8+detail*.6),bush);
  }
  // Parcels narrower than a few pixels melt into the colour of the plain, or
  // the distance turns into a chequerboard with stepped edges. Haze and mixed
  // stands take the hard contrast out of the nearer ones too.
  float small1=smoothstep(.10,.62,footprint/min(span.x,span.y)),away1=smoothstep(2500.,26000.,range);
  vec3 plain1=mix(vec3(.118,.128,.05),vec3(.205,.172,.092),smoothstep(.3,.7,patches(wide/2300.+9.)*.65+patches(wide/760.)*.35))*(.72+mottle*.5+variation*.25);
  farm=mix(farm,plain1,max(small1*.86,.16+.42*away1));
  farm=mix(farm,vec3(.058,.088,.017),furrow*.83);
  farm=mix(farm,vec3(.41,.319,.189),track*.86);
  float hedge=dash(border-1.8,3.+broad.r*9.,footprint);
  farm=mix(farm,vec3(.038,.067,.02)*(.5+detail*2.),hedge*smoothstep(.44,.8,crop));
  vec3 forest=vec3(.043,.081,.027)*(.39+2.2*broad.r+1.4*mottle+1.2*detail);
  // Maquis and red pine are duller than the irrigated plain.
  forest=mix(forest,vec3(.066,.083,.034)*(.36+2.*broad.r+1.3*mottle+1.1*detail+.8*(fineN-.5)+.5*(shrub-.5)),1.-plainHome);
  // Steppe and stubble of the plateau, then limestone where it is steep or high.
  float upland=smoothstep(650.,1050.,heightM)*(1.-plainHome);
  float parched=clamp(land.a+upland*(.4+.9*(wideN-.5)),0.,1.)*(1.-plainHome)*(1.-wet);
  float rugged=smoothstep(.012,.07,1.-steep)*(1.-plainHome);
  vec3 steppe=mix(vec3(.225,.185,.092),vec3(.345,.288,.165),smoothstep(.25,.75,wideN*.6+fineN*.4))*(.62+1.*detail+1.*mottle+.4*grass.g+.24*(shrub-.5));
  farm=mix(farm,steppe,smoothstep(.12,.8,parched)*(.6+.32*crop));
  // Terraced slopes turn to rough grazing with scattered scrub.
  vec3 scrub=mix(vec3(.205,.178,.088),vec3(.098,.112,.046),smoothstep(.42,.6,fineN*.6+shrub*.25+wideN*.15))*(.6+1.*detail+1.2*mottle+.4*grass.g);
  farm=mix(farm,scrub,rugged);
  forest=mix(forest,vec3(.105,.112,.05)*(.42+1.7*broad.r+.9*mottle+detail),(1.-smoothstep(.35,.8,land.g))*(1.-plainHome));
  vec3 ground=mix(farm,forest,woodland);
  float stone=(smoothstep(.045,.105,1.-steep+.07*(wideN-.5)+.09*(fineN-.5))*(1.-.45*woodland)+smoothstep(1650.,2350.,heightM+900.*(wideN-.5)+500.*(fineN-.5))*.85*smoothstep(.004,.03,1.-steep))*(1.-plainHome*.6);
  vec3 cliff=mix(vec3(.185,.158,.112),vec3(.40,.365,.295),smoothstep(.25,.75,fineN*.6+shrub*.4))*(.64+1.4*detail+1.2*mottle);
  // Hydraulic erosion: water has carved every slope into ribs and gullies.
  float tilt=length(lean),eroded=smoothstep(.035,.26,tilt)*(1.-.6*plainHome)*(1.-wet);vec3 carved=vec3(0.);
  if(eroded>.01){
   vec2 down=lean/max(tilt,1e-4),across=vec2(-down.y,down.x);float scale=390.,part=1.;
   for(int k=0;k<CARVE;k++){
    float fine=1.-smoothstep(scale*.09,scale*.24,footprint);if(fine<.01)break;
    vec3 e=gully(wide/scale+float(k)*17.3,across)*part*fine;carved+=vec3(e.x,e.yz*.62);
    // The next, smaller gullies run into the sides of these.
    across=normalize(across+vec2(-e.z,e.y)*.9);scale*=.41;part*=.62;
   }
   stone+=eroded*.3*carved.x*(1.-.7*woodland);
  }
  ground=mix(ground,cliff,clamp(stone,0.,.94));
  if(stone>.03&&range<30000.){
   // Triplanar rock: steep faces take their texture from the side, not from
   // above, so it never smears; the beds of the rock show as level bands.
   vec3 face=pow(abs(vec3(lean.x,steep,lean.y))*vec3(2.1,1.,2.1),vec3(4.));face/=face.x+face.y+face.z;vec3 P=vec3(xy.x,heightM,xy.y);
   float big=texture2D(rock,P.zy*.0091).r*face.x+texture2D(rock,P.xz*.0091).r*face.y+texture2D(rock,P.xy*.0091).r*face.z;
   float small=texture2D(rock,P.zy*.057).r*face.x+texture2D(rock,P.xz*.057).r*face.y+texture2D(rock,P.xy*.057).r*face.z;
   float beds=.5+.5*sin(heightM*.19+big*11.+wideN*7.);
   ground=mix(ground,cliff*(.42+1.5*big+1.1*small)*(1.-.22*beds*(1.-face.y)),clamp(stone,0.,.94)*(1.-smoothstep(18000.,30000.,range)));
  }
  ground*=1.+.42*eroded*carved.x;
  // Vary grass and compacted earth across the settlement. Roads and
  // individual courtyards are separate geometry laid on this surface.
  float soil=texture2D(rock,xy*.00213+warp*.012).r;
  // The edge of a town frays into yards and lots instead of following the
  // squares of the survey.
  float town=land.r;
  if(range<30000.){
   vec2 fray=vec2(patches(wide/83.+3.7),patches(wide/83.+41.3))*.65+vec2(patches(wide/29.+11.),patches(wide/29.+67.))*.35-.5;
   town=mix(texture2D(biomes,(xy+fray*190.)/BIOME+shiftFine).r,town,smoothstep(18000.,30000.,range));
   town=clamp(town+(patches(wide/19.)-.5)*.42*(1.-smoothstep(12.,40.,footprint))*(1.-smoothstep(.8,1.,town)),0.,1.);
  }
  float cover=smoothstep(.16,.9,town+clamp((soil-.24)*.48,-.12,.18));
  vec3 village=mix(vec3(.081,.105,.034),vec3(.276,.203,.117),
    smoothstep(.06,.35,soil+broad.g*.29));
  village*=.66+detail*.7+grass.g*.49+variation*.52;
  vec3 urban=mix(village,vec3(.191,.168,.141)*(.78+detail*.74),smoothstep(.66,.95,town));
  if(plainHome<1.){
   // Gardens, dusty lots and paving in irregular patches with soft edges.
   float use=fineN*.62+wideN*.23+shrub*.15;
   vec3 garden=mix(vec3(.082,.118,.034),vec3(.178,.176,.072),smoothstep(.3,.7,shrub*.5+wideN*.5))*(.7+broad.g*1.8+detail*1.);
   vec3 dust=vec3(.318,.238,.142)*(.62+detail*1.4+mottle*1.2);
   vec3 paved=vec3(.272,.222,.168)*(.66+detail*1.2+flake*1.);
   vec3 plot=mix(mix(garden,dust,smoothstep(.4,.52,use)),paved,.75*smoothstep(.55,.66,use)*smoothstep(.5,.9,land.r));
   // The middle of a town is paved: dust, slabs and patched asphalt.
   float core=smoothstep(.42,.78,land.r);
   vec3 street=mix(vec3(.150,.143,.131),vec3(.232,.212,.178),smoothstep(.35,.65,fineN*.7+shrub*.3))*(.62+detail*1.1+flake*.9);
   plot=mix(plot,street,core*(.55+.45*smoothstep(.3,.42,use)));
   // Behind the houses: gardens, car parks and side lanes, each a few tens of metres.
   if(core>.01){
    float lot=patches(wide/17.+5.3),lot2=patches(wide/7.+31.7),seen=1.-smoothstep(9.,34.,footprint);
    float yard=mix(.42,smoothstep(.47,.56,lot*.72+lot2*.28),seen),park2=smoothstep(.6,.66,patches(wide/23.+71.))*(1.-yard)*seen;
    plot=mix(plot,mix(garden*vec3(.72,.8,.7),dust*.62,.3+.25*wideN)*(.8+.4*lot2),core*yard*.72);
    plot=mix(plot,vec3(.083,.084,.088)*(.8+detail*.9),core*park2*.45);
   }
   // Close by the ground is parcelled out: lawns with a path, slabbed yards,
   // marked car parks and vegetable beds, each behind its own low wall.
   float lots=smoothstep(.3,.5,town)*(1.-smoothstep(900.,2300.,range));
   if(lots>.01){
    vec2 block=floor(wide/430.);float turn1=speck(block+3.)*1.57,cs=cos(turn1),sn=sin(turn1);
    vec2 q=vec2(cs*wide.x+sn*wide.y,cs*wide.y-sn*wide.x)/vec2(23.,31.);q.x+=.37*floor(q.y);
    vec2 id=floor(q),m=(fract(q)-.5)*vec2(23.,31.),e=vec2(11.5,15.5)-abs(m);
    float kind1=speck(id+block*7.),tone=speck(id+19.),px=max(.05,footprint),edge1=min(e.x,e.y),sharp=1.-smoothstep(.25,1.3,px);
    vec3 soil1;
    if(kind1<.36){
     float path=1.-smoothstep(.7,.7+px,abs(m.x-3.*(tone-.5))),bush=smoothstep(.58,.7,patches(wide*.43+7.))*(1.-smoothstep(1.2,3.6,edge1)*.7);
     soil1=mix(vec3(.088,.125,.036),vec3(.15,.158,.055),tone)*(.75+detail*.9+.5*grass.g);
     soil1=mix(soil1,vec3(.034,.06,.02),bush*.8);soil1=mix(soil1,vec3(.27,.245,.21),path*.85);
    }else if(kind1<.62){
     vec2 slab=abs(fract(m/2.)-.5)*2.;float gap=smoothstep(.93-px*.5,.99,max(slab.x,slab.y))*sharp;
     soil1=mix(vec3(.225,.21,.185),vec3(.25,.18,.145),step(.6,tone))*(.78+.55*detail+.12*speck(floor(m/2.)+id))*(1.-.35*gap);
    }else if(kind1<.94){
     float bayLine=(1.-smoothstep(.06,.08+px*.6,abs(fract(m.x/2.6)-.5)*2.6))*step(5.,abs(m.y))*step(abs(m.y),10.);
     soil1=vec3(.088,.088,.09)*(.8+detail*.8)*(1.-.35*smoothstep(.6,.8,patches(wide*.31)))+.3*bayLine*sharp;
    }else{
     float beds=.5+.5*sin(m.x*4.2);
     soil1=mix(vec3(.17,.118,.07),vec3(.07,.105,.03),smoothstep(.35,.75,mix(.55,beds,sharp))*step(.35,tone))*(.75+detail*.8);
    }
    float wall=1.-smoothstep(.16,.2+px*.7,edge1),foot=(1.-smoothstep(.2,1.1+px,edge1))*.4;
    soil1=mix(soil1*(1.-foot),vec3(.33,.31,.275),wall*.7*(1.-smoothstep(.8,3.,px)));
    plot=mix(plot,soil1,lots*.86);
   }
   urban=mix(plot,urban,plainHome);
  }
  ground=mix(ground,urban,cover);
  ground*=.92+nearGround*(.95*grass.g+flake*.51);
  // The bank: reeds in patches between damp earth, not an even green ring.
  vec3 brim=mix(vec3(.071,.105,.043),vec3(.215,.182,.122)*(.7+.6*detail),smoothstep(.36,.6,fineN+.25*(wideN-.5)+.3*(land.a-.3)));
  ground=mix(ground,mix(brim,vec3(.47,.41,.29)*(.75+.5*detail),smoothstep(.35,.75,land.a)*sea),smoothstep(.14,.36,land.b)*mix(.35+.4*fineN,.74,sea));
  vec3 water=mix(vec3(.028,.125,.133),vec3(.012,.066,.105),land.b);
  water=mix(water,vec3(.022,.245,.262),smoothstep(.1,.95,land.a)*.86*sea);
  water*=.9+.34*(texture2D(rock,xy*.00031+flow*.00006).r-.25);
  ground=mix(ground,water*(.87+gritFine*.59+.04*sin(y*.34+detail*23.)*nearGround),wet);
`
