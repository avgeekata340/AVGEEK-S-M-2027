// land.png only stores settlement, vegetation and surface-water coverage.
// All crop colours, irrigation strips, gravel and block edges are procedural.
export const fields=`
  vec3 land=texture2D(biomes,xy/vec2(120960.,101760.)+.5).rgb;
  float wet=smoothstep(.21,.61,land.b);
  float detail=texture2D(grit,xy*.009).r;
  float seed=hashPad(floor(xy*.3));
  float footprint=max(df.x,df.y);
  vec2 warp=vec2(sin(xy.y*.00105),cos(xy.x*.00131));
  vec2 sector=floor((xy+warp*187.)/4130.);
  float code=hashPad(sector+317.);
  float theta=.21+floor(code*6.)*.19;
  vec2 axis=vec2(cos(theta),sin(theta));
  vec2 local=mat2(axis,vec2(-axis.y,axis.x))*xy;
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
  float slope=smoothstep(125.,520.,heightM);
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
  farm=mix(farm,vec3(.058,.088,.017),furrow*.83);
  farm=mix(farm,vec3(.41,.319,.189),track*.86);
  float hedge=dash(border-1.8,3.+broad.r*9.,footprint);
  farm=mix(farm,vec3(.038,.067,.02)*(.5+detail*2.),hedge*smoothstep(.44,.8,crop));
  vec3 forest=vec3(.043,.081,.027)*(.39+2.2*broad.r+1.4*mottle+1.2*detail);
  vec3 ground=mix(farm,forest,woodland);
  // Vary grass and compacted earth across the settlement. Roads and
  // individual courtyards are separate geometry laid on this surface.
  float soil=texture2D(rock,xy*.00213+warp*.012).r;
  float cover=smoothstep(.11,.86,land.r+clamp((soil-.24)*.48,-.12,.18));
  vec3 village=mix(vec3(.081,.105,.034),vec3(.276,.203,.117),
    smoothstep(.06,.35,soil+broad.g*.29));
  village*=.66+detail*.7+grass.g*.49+variation*.52;
  vec3 urban=mix(village,vec3(.191,.168,.141)*(.78+detail*.74),smoothstep(.635,.824,land.r));
  ground=mix(ground,urban,cover);
  ground*=.92+nearGround*(.95*grass.g+flake*.51);
  ground=mix(ground,vec3(.06,.107,.039),.74*smoothstep(.05,.29,land.b));
  vec3 water=mix(vec3(.028,.125,.133),vec3(.012,.073,.098),land.b);
  ground=mix(ground,water*(.87+gritFine*.59+.04*sin(y*.34+detail*23.)),wet);
`
