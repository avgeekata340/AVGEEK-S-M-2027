// Airport layout in the same metre coordinates as the terrain mesh.
// Analytic paint remains coplanar with the asphalt through every camera zoom.
import {paint} from './geo.js'
export function numbers(n){
 return paint(2048,1024,c=>{
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
  for(const [i,str] of [n+'L',n+'R',(+n+18)+'R',(+n+18)+'L'].entries()){
   c.save();c.translate(i*512+256,0);c.scale(1,1.82)
   c.font='bold 318px sans-serif';c.fillText(str.slice(0,2),0,178,416)
   c.font='bold 242px sans-serif';c.fillText(str.slice(-1),0,440,210);c.restore()
  }
 })
}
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
