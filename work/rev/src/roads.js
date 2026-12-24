import * as T from 'three'
import lanes from './lanes.json'
import lines from './chartlines.json'
import {airports} from './airports.js'
import {fieldMargin} from './land.js'

// Static road ribbons follow the same ground triangles as the buildings.
export function roads(scene,t){
 const tiles=new Map(),mobile=matchMedia('(pointer:coarse)').matches
 for(const [type,width] of Object.entries({motorway:17,trunk:14,primary:11,secondary:8,avenue:6,rural:6.5,lane:4.5})){
  for(const path of (lines[type]||lanes[type]).split('M').slice(1)){
   const pts=path.trim().split(/\s+/).map(v=>v.split(',').map(Number))
   for(let k=1;k<pts.length;k++){
    const [x,z]=pts[k-1],dx=pts[k][0]-x,dz=pts[k][1]-z,d=Math.hypot(dx,dz)
    if(d<1||Math.abs(x)>60000||Math.abs(z)>50000)continue
    const n=Math.ceil(d/(mobile?98:68))
    for(let j=0;j<n;j++){
     const X=x+dx*j/n,Z=z+dz*j/n
     if(airports.some(a=>Math.abs(X-a.x)<3800&&Math.abs(Z-a.z)<3800&&fieldMargin(X,Z,a)<-210))continue
     const local=width<8,tx=Math.floor(X/8200),tz=Math.floor(Z/8200),id=(type==='avenue'?'c':local?"v":"m")+tx+':'+tz
     if(!tiles.has(id))tiles.set(id,{local,city:type==='avenue',x:tx*8200+4100,z:tz*8200+4100,p:[],uv:[],idx:[]})
     const {p,uv,idx}=tiles.get(id),i=p.length/3
     for(const u of [-1,d/n+1])for(const s of [-1,1]){
      const a=X+(dx*u-s*dz*width*.5)/d,b=Z+(dz*u+s*dx*width*.5)/d
      p.push(a,t.meshHeight(a,b)+.32,b);uv.push(s,u)
     }
     idx.push(i,i+1,i+2,i+1,i+3,i+2)
    }
   }
  }
 }
 const asphalt=new T.MeshLambertMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,map:t.aerial_asphalt_01})
 asphalt.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    float u=abs(vMapUv.x);
    vec3 base=texture2D(map,vMapUv*vec2(.63,.087)).rgb;
    float aa=fwidth(u);
    float border=1.-smoothstep(.015,.029+aa,abs(u-.84));
    float divider=(1.-smoothstep(.011,.022+aa,u))*step(.64,fract(vMapUv.y*.099));
    diffuseColor.rgb=mix(vec3(.094,.094,.088)+base*.24,vec3(.248,.227,.19),smoothstep(.91,1.,u));
    diffuseColor.rgb+=vec3(.43)*(divider+border)*(1.-smoothstep(.02,.32,aa));`)
 }
 const street=new T.MeshLambertMaterial({color:0x787574,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 const dirt=new T.MeshLambertMaterial({color:0xb59c76,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 for(const zone of tiles.values()){
  const g=new T.BufferGeometry()
  g.setIndex(zone.idx)
  g.setAttribute('position',new T.Float32BufferAttribute(zone.p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(zone.uv,2))
  g.computeVertexNormals()
  zone.mesh=new T.Mesh(g,zone.city?street:zone.local?dirt:asphalt);scene.add(zone.mesh)
  delete zone.p;delete zone.idx;delete zone.uv
 }
 return (cam,prefs)=>{
  const r=6200+(prefs.fast?8200:17700)*prefs.range
  for(const a of tiles.values())a.mesh.visible=(cam.position.x-a.x)**2+(cam.position.z-a.z)**2<(a.local?Math.min(r,9900):r)**2
 }
}
