// Airport layout in the same metre coordinates as the terrain mesh.
// Analytic paint remains coplanar with the asphalt through every camera zoom.
import {paint} from './geo.js'
export function numbers(){
 return paint(2048,1024,c=>{
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
  for(const [i,str] of ['36L','36R','18R','18L'].entries()){
   c.save();c.translate(i*512+256,0);c.scale(1,1.82)
   c.font='bold 318px sans-serif';c.fillText(str.slice(0,2),0,178,416)
   c.font='bold 242px sans-serif';c.fillText(str.slice(-1),0,440,210);c.restore()
  }
 })
}
export const valley=`
  // Irregular windbreaks and harvested strips over the existing grass material.
  vec2 crop=mat2(.959,.283,-.283,.959)*xy+vec2(290.,90.);
  crop.x+=167.*hashPad(vec2(7.,floor(crop.y/225.)))+27.*sin(y*.0018);
  vec2 block=floor(crop/vec2(424.,225.));
  vec2 border=abs(fract(crop/vec2(424.,225.))-.5)*vec2(424.,225.);
  float id=hashPad(block);
  float band=1.-smoothstep(215.,740.,abs(x-270.)-1960.+212.*sin(y*.0022));
  float growing=band*smoothstep(3750.,4780.,y)*(1.-smoothstep(15400.,17200.,y));
  float region=smoothstep(700.,1140.,abs(x+520.))+smoothstep(1880.,2390.,abs(y-12500.));
  if(abs(y-12600.)<400.&&abs(x-530.)<179.)region=0.;
  growing*=min(1.,region)*(1.-smoothstep(110.,290.,heightM));
  float furrow=sin(mix(crop.x,crop.y,step(.5,id))*.51)*(1.-smoothstep(2.,11.,max(df.x,df.y)));
  vec3 seedling=mix(vec3(.49,.73,.51),vec3(1.25,1.08,.82),smoothstep(.05,.82,id));
  float hedge=smoothstep(1.,5.,min(212.-border.x,112.5-border.y));
  ground*=mix(vec3(1.),seedling*(.86+.04*furrow+.14*hedge),growing*.91);
  // Service loop south of the terminal, crossing the airport fence past both approaches.
  float service=min(max(abs(x+520.)-6.4,abs(y-11160.)-1150.),max(abs(y-10014.)-6.2,abs(x-211.)-731.));
  float village=max(abs(x-530.)-181.,abs(y-12600.)-385.);
  if(village<0.){
   vec2 edge=abs(mod(xy-vec2(350.,12216.),vec2(90.,96.))-vec2(45.,48.));
   ground=mix(ground,vec3(.175,.157,.115)*(.8+seed),.57);
   service=min(service,min(41.5-edge.x,44.5-edge.y));
  }
  service=min(service,max(abs(y-12600.)-6.,abs(x-757.)-235.));
  ground=mix(ground,vec3(.085,.079,.071)*(.84+gritFine*2.),1.-smoothstep(-.2,1.7,service));
`
export const localFrame=`
  float northing=y-12500.;
  bool north=abs(northing)<2050.&&abs(x+520.)<675.;
  bool west=x< -520.;
  float halfLength=north?(west?1700.:1500.):1600.;
  if(north){
   x=west?-(x+1040.):x;
   y=northing+halfLength;
   X=abs(x);Y=halfLength-abs(northing);
   float mowing=smoothstep(32.,52.,X)*(1.-smoothstep(160.,545.,X));
   ground=mix(ground,hay*vec3(.82,1.02,.84)*(.99+.042*mowing*sin(northing*.174)),(1.-smoothstep(570.,674.,abs(xy.x+520.)))*(1.-smoothstep(1810.,2049.,abs(northing))));
  }
`
export const taxiNetwork=`
  if(north){
    float axis=abs(northing);
    off=min(abs(axis-halfLength+55.),min(abs(axis-890.),abs(axis-425.)));
    taxi=max(abs(x+170.)-13.5,axis-halfLength+43.);
    ext=max(abs(x+96.)-74.,off-12.);
    // Fillets at the taxiway intersections.
    if(x< -128.&&x> -170.&&off<41.){
     float fillet=length(max(vec2(0.),vec2(41.-abs(x+170.),41.-off)));
     taxi=min(taxi,27.-fillet);
    }
    apron=max(axis-480.,abs(x+320.)-160.);
    sub=max(abs(northing-888.)-172.,abs(x+307.)-143.);
    road=min(max(abs(x+471.)-6.,abs(northing-272.)-826.),max(abs(x+520.)-56.,abs(northing+347.)-207.));
    road=min(road,max(abs(northing-880.)-7.,abs(x+461.)-59.));
    road=min(road,max(abs(x+520.)-6.4,northing+409.));
    road=min(road,max(abs(northing+696.)-114.,abs(x+449.)-67.));
    if(axis<472.)road=min(road,max(abs(x+520.)-52.,axis-473.));
  }
`
export const gateLines=`
    if(north&&road<0.&&northing< -458.){
      white=dash(x+520.,.12,hx)*dash(mod(y,12.)-6.,3.2,hz);
      white=max(white,dash(abs(x+520.)-5.7,.14,hx));
      if(abs(northing+696.)<109.&&abs(x+449.)<63.){
        asphaltCol*=.75;
        white=max(white,dash(mod(northing+696.,2.7)-1.35,.086,hz)*step(4.,abs(mod(x+449.,15.)-7.5)));
      }
    }
    if(north&&apron<0.&&x< -208.){
      float lane=mod(northing+33.,66.)-33.;
      yellow=dash(x+276.,.23,hx);
      if(x< -275.&&x> -428.){
       yellow=max(yellow,dash(lane,.17,hz));
       yellow=max(yellow,dash(abs(x+423.)-3.2,.15,hx)*step(abs(lane),3.5));
       white=max(white,dash(abs(lane)-26.8,.16,hz));
      }
      red=dash(x+439.,.36,hx);
      if(x< -298.&&x> -436.)red=max(red,dash(abs(lane)-20.,.15,hz)*smoothstep(0.,1.,-x-350.));
    }
`
