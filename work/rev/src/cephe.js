import * as T from 'three'
import {asset} from './world.js'
import {day} from './daylight.js'

// Fronts of all houses, offices and shops. The tiles are modelled and baked in
// Blender (cephe.py); here they get what changes with the hour: glass that
// mirrors sky, clouds, sun and the houses opposite, rooms with real depth
// behind it, shadows of sills and balconies, and light at night.
const loader=new T.TextureLoader(),tile=(name,srgb)=>{
 const m=loader.load(asset(name));m.wrapS=T.ClampToEdgeWrapping;m.wrapT=T.RepeatWrapping;m.anisotropy=8
 if(srgb)m.colorSpace=T.SRGBColorSpace
 return m
}
let maps
export const fronts=()=>maps||={frontLook:{value:tile('cephe.webp',true)},frontMask:{value:tile('cephem.webp')}}
export const frontUniforms=s=>Object.assign(s.uniforms,day.uniforms,fronts())

// `rich` is off on phones: no cast shadows and no depth in the rooms.
export const frontCode=(rich,steps=4)=>`
uniform sampler2D frontLook,frontMask;uniform float night;uniform vec3 sunDir,sunLight,skyLight,landLight;
float lotA(float a){return fract(sin(a*12.9898+4.1)*43758.5453);}
float lotB(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}
float softB(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lotB(i),lotB(i+vec2(1.,0.)),f.x),mix(lotB(i+vec2(0.,1.)),lotB(i+1.),f.x),f.y);}
vec4 tileAt(sampler2D m,vec2 q,float s,vec2 a,vec2 b){return textureGrad(m,vec2((fract(q.x)*.99+.005+s)/8.,fract(q.y)),a,b);}
// What a pane sees in the direction R.
vec3 mirrored(vec3 R,float sharp){
 float y=R.y;vec3 zenith=skyLight*vec3(.2,.27,.4),low=skyLight*vec3(.52,.55,.58);
 vec3 c=mix(low,zenith,smoothstep(0.,.55,y));
 vec2 q=R.xz/max(y+.12,.1);float cloud=softB(q*1.3+3.)*.62+softB(q*3.1)*.38;
 c=mix(c,skyLight*.8+sunLight*.05,smoothstep(.5,.78,cloud)*smoothstep(.02,.2,y)*.8);
 // Houses opposite stand up to a ragged line.
 float turn=atan(R.z,R.x)*9.,line=.03+.13*lotB(vec2(floor(turn),1.))*(.6+.4*lotB(vec2(floor(turn*2.7),4.)));
 vec3 town=mix(landLight,skyLight*.3,.5)*(.32+.3*lotB(vec2(floor(turn),8.)))*(.7+.3*step(.45,fract(y*34.))*sharp);
 c=mix(town,c,smoothstep(line-.004,line+.012,y));
 return c+sunLight*(1.-night)*(6.*pow(max(dot(R,sunDir),0.),900.)+.22*pow(max(dot(R,sunDir),0.),24.));
}
// Light found by a look into a room 'size' wide, 2.75 m high and 4 m deep.
vec3 roomSeen(vec2 at,vec3 eye,float size,float seed){
${rich?`
 vec3 d=normalize(vec3(-eye.xy,max(eye.z,.05)));float y=at.y*3.15;
 float tx=d.x>0.?(size-at.x*size)/d.x:at.x*size/max(-d.x,1e-3),ty=d.y>0.?max(2.85-y,.01)/d.y:max(y-.1,.01)/max(-d.y,1e-3),tz=4./d.z,t=min(tx,min(ty,tz));
 vec3 p=vec3(at.x*size,y,0.)+d*t;
 vec3 wall=mix(vec3(.72,.62,.5),vec3(.6,.66,.68),lotA(seed+3.)),c=t==ty?(d.y>0.?vec3(.9):vec3(.3,.2,.13)):wall;
 // Furniture along the back, a picture on the wall.
 if(t==tz){float u=p.x/size;if(p.y<.95&&lotA(floor(u*4.)+seed)>.35)c*=.38;if(p.y>1.4&&p.y<2.&&abs(u-.3-.4*lotA(seed))<.12)c*=vec3(.5,.42,.55);}
 vec3 l=p-vec3(size*.5,2.45,1.7);return c*(.2+1.25/(1.+1.1*dot(l,l)));`
:` return vec3(.62,.55,.46)*(.35+.75*smoothstep(.2,.9,at.y));`}
}
struct Front{vec3 wall,glow;float glass,lit;};
// q: tiles across and storeys up; eye and sun: x along the wall, y up, z out.
Front frontAt(vec2 q,vec2 a,vec2 b,float kind,float seed,float up,vec3 N,vec3 eyeW,vec3 eye,vec3 sun,float coat,float share){
 Front f;vec4 look=tileAt(frontLook,q,kind,a,b),m=tileAt(frontMask,q,kind,a,b);
 float far1=smoothstep(.05,.22,max(length(a),length(b))),gate=mix(smoothstep(.16,.3,m.r),clamp(m.r/.67,0.,1.),far1);
 vec2 cell=floor(q),in1=fract(q);float no=floor(m.g*8.+.5),across=clamp((m.r-.35)/.65,0.,1.);
 float d1=lotA(no*3.7+cell.x*11.3+cell.y*17.3+seed),d2=lotA(no*9.1+cell.x*5.9+cell.y*3.3+seed*2.),d3=lotA(d1*91.+d2*37.);
 f.wall=look.rgb;f.glass=gate;f.lit=1.;f.glow=vec3(0.);
${steps?` // Sills, balconies and frames throw their shadows across the front.
 if(sun.z>.02&&far1<.9){
  float own=(m.b-.5)*1.2,dark=0.;
  for(int i=1;i<=${steps};i++){float s=float(i)*${(.72/steps).toFixed(3)};vec3 p=sun*s/max(sun.z,.35);float h=(tileAt(frontMask,q+p.xy/vec2(6.4,3.15),kind,a,b).b-.5)*1.2;dark=max(dark,smoothstep(.02,.07,h-own-p.z));}
  f.lit=1.-dark*(1.-far1);
 }`:''}
 if(gate<.01)return f;
 // Curtains to the sides, blinds from the top, some windows bare or ajar.
 float home=step(kind,4.5),side=abs(across-.5),drawn=home*(d1<.34?step(.5-.4*d2,side):d1<.6?step(.86-.5*d2,in1.y):d1<.7?1.:0.);
 vec3 cloth=(d3<.4?vec3(.66,.63,.57):d3<.62?vec3(.55,.42,.3):d3<.8?vec3(.38,.44,.5):vec3(.56,.3,.26))*(.82+.18*sin(across*70.));
 vec3 room=roomSeen(vec2(mix(.1,.9,across),in1.y),eye,kind>5.5?6.4:3.2,seed+no);
 room=mix(room,vec3(.5,.45,.38),far1);
 float amb=dot(skyLight,vec3(.33));
 // By day: a dim room or a lit curtain under the mirror of the sky.
 float slant=clamp(eye.z,0.,1.),fres=mix(coat,1.,pow(1.-slant,4.));
 vec3 tilt=normalize(N+vec3(d1-.5,(d2-.5)*.6,d3-.5)*.022*(1.-far1)),R=reflect(-eyeW,tilt);
 vec3 seen=mirrored(R,1.-far1);
 f.wall=mix(f.wall,mix(vec3(.02,.025,.03),cloth*.62,drawn*mix(1.,.6,far1)),gate);
 f.glow+=gate*((1.-drawn)*room*amb*.07*(1.-coat)*(1.-night)+seen*fres*(kind>5.5&&kind<6.5?vec3(.8,.93,1.):vec3(1.)));
 // By night: who is still up, and which lamp.
 float zone=lotA(cell.y*3.1+floor(q.x*.5)*7.7+seed),on=home>.5?step(1.-share,d2):step(1.-share,d2*.35+zone*.65);
 vec3 lamp=d3<.62?vec3(1.,.62,.29):d3<.86?vec3(1.,.8,.56):d3<.93?vec3(.42,.6,1.)*.6:vec3(.86,.94,1.);if(home<.5)lamp=d3<.5?vec3(1.,.84,.62):vec3(.86,.94,1.);
 vec3 inside=mix(room,cloth*.8,drawn);
 f.glow+=night*gate*mix(on*lamp*inside*(.75+.7*lotA(d3*51.)),share*vec3(1.,.72,.42)*.42,far1);
 return f;
}
// Street lamps wash the lower storeys, the glow of the town the rest.
vec3 streetWash(float up,float along){return night*vec3(1.,.6,.28)*(.3*exp(-max(up,0.)/5.5)*(.55+.45*sin(along*.22))+.016);}
`
// The shade computed above dims only direct sunlight.
export const shadeFront=s=>s.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.directDiffuse*=front.lit;reflectedLight.directSpecular*=front.lit;')

// Floodlights: warm light on a monument that fades upwards, only at night.
export function flood(m,power=.5,tall=60,tint=[1,.74,.42]){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-flood'+power+tall+tint
 m.onBeforeCompile=function(s,r){
  before.call(this,s,r);s.uniforms.night=day.uniforms.night
  s.vertexShader='attribute float foot;varying float floodY,floodU,floodN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   {vec4 q=vec4(position,1.);
   #ifdef USE_INSTANCING
   q=instanceMatrix*q;floodY=q.y-instanceMatrix[3].y;q.xz-=instanceMatrix[3].xz;
   #else
   // Height above the ground it stands on (foot is zero where not given).
   floodY=q.y-foot;
   #endif
   floodU=q.x+q.z;floodN=normal.y;
   }`)
  s.fragmentShader='varying float floodY,floodU,floodN;\n'+(/uniform float night;/.test(s.fragmentShader)?'':'uniform float night;\n')+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {// Lamps every nine metres throw cones up the wall; ledges stay darker.
   float side=abs(dot(normalize(vNormal),normalize(vViewPosition))),d=abs(fract(floodU/9.)-.5)*9.,w=1.3+.2*max(floodY,0.);
   float cone=exp(-d*d/(w*w))/(1.+.03*max(floodY,0.)),high=mix(1.,.3,clamp(floodY/${tall.toFixed(1)},0.,1.));
   totalEmissiveRadiance+=night*diffuseColor.rgb*vec3(${tint.map(v=>v.toFixed(3))})*${power.toFixed(3)}*(.35+.65*side)*high*mix(.34+.95*cone,.42,smoothstep(.3,.7,abs(floodN)));}`)
 }
 return m
}
