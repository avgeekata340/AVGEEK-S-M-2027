import * as T from 'three'
import {rng} from './geo.js'

// One linear, tileable texture per finish, shared across buildings and instances.
// R: relief, G: roughness, B: reflectance variation. Alpha stays opaque.
const tiles=new Map()
function surface(kind){
 if(tiles.has(kind))return tiles.get(kind)
 const n=256,rand=rng(835),data=new Uint8ClampedArray(n*n*4)
 const layers=[4,16,64].map(k=>{
  const grid=Float32Array.from({length:k*k},()=>rand()-.5)
  const get=(x,y)=>grid[(y%k)*k+x%k]
  return (x,y)=>{
   const u=x*k/n,v=y*k/n,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
   return (1-b)*((1-a)*get(i,j)+a*get(i+1,j))+b*((1-a)*get(i,j+1)+a*get(i+1,j+1))
  }
 })
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(y*n+x),grain=rand()-.5,cloud=layers[0](x,y)+layers[1](x,y)*.52,fine=layers[2](x,y)
  let h=grain*.34+fine*.27+cloud*.12,shade=cloud*.28+grain*.18
  if(kind==='cladding'){
   const seam=Math.max(0,1-Math.abs(x%32-16)/3)
   h=.74*seam+.04*grain;shade=.13*cloud-.42*seam
  }else if(kind==='masonry'){
   const joint=Math.min(x%128,y%64)<1?1:0
   h+=-.28*joint;shade-=.42*joint
  }else if(kind==='alloy'){
   h=grain*.13+fine*.08;shade=.23*cloud+.06*Math.sin(y*2.7)
  }
  data[i]=128+150*h;data[i+1]=128+140*(cloud*.6+fine*.5+grain*.35)
  data[i+2]=128+160*shade;data[i+3]=255
 }
 const tex=new T.DataTexture(new Uint8Array(data.buffer),n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=2
 tex.needsUpdate=true;tiles.set(kind,tex);return tex
}
// Length per repeat, relief (metres), roughness range, albedo range.
const presets={
 masonry:[5,.008,.26,.55],cladding:[3,.029,.33,.62],alloy:[1.4,.001,.28,.32],
 plaster:[2,.003,.18,.41],enamel:[.48,.00016,.105,.09],rubber:[.34,.0006,.12,.26]
}
const applied=new WeakSet()
export function finish(m,kind){
 if(!m?.isMeshStandardMaterial||applied.has(m))return m
 applied.add(m)
 if(kind==='glass'){m.metalness=0;m.roughness=.145;return m}
 const original=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-surface-v1'
 m.onBeforeCompile=function(s,r){
  original.call(this,s,r)
  s.uniforms.finishTile={value:surface(kind)}
  s.uniforms.finishParams={value:new T.Vector4(...presets[kind])}
  s.vertexShader='varying vec2 finishUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 localMetres=position;
   #ifdef USE_INSTANCING
    localMetres*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   #endif
   vec3 axisWeight=abs(normal);
   finishUV=axisWeight.y>max(axisWeight.x,axisWeight.z)?localMetres.xz:
       (axisWeight.x>axisWeight.z?localMetres.zy:localMetres.xy);`)
  s.fragmentShader='uniform sampler2D finishTile;uniform vec4 finishParams;varying vec2 finishUV;\n'+s.fragmentShader
   .replace('#include <normal_fragment_begin>',`
    vec3 grainPBR=texture2D(finishTile,finishUV/finishParams.x).rgb-.5;
    diffuseColor.rgb*=1.+grainPBR.b*finishParams.w;
    roughnessFactor=clamp(roughnessFactor+grainPBR.g*finishParams.z,.085,1.);
    #include <normal_fragment_begin>`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {
     vec3 du=dFdx(-vViewPosition),dv=dFdy(-vViewPosition);
     vec3 a=cross(dv,normal),b=cross(normal,du);
     float det=dot(du,a);
     vec3 gradient=dFdx(grainPBR.r)*a+dFdy(grainPBR.r)*b;
     normal=normalize(normal-sign(det)*gradient*finishParams.y/max(abs(det),1.e-9));
    }`)
 }
 return m
}
export function surfaces(groups){
 for(const [kind,list] of Object.entries(groups))for(const m of list)finish(m,kind)
}

export function aircraftFinish(materials){
 for(const m of materials){
  if(!m.isMeshStandardMaterial)continue
  const name=m.name||''
  if(/^(88-0021|Gece siyahı|Bayrak|RaptorSkin|TyphoonSkin)/.test(name)){
   finish(m,'enamel')
  }else if(/^(Titanyum|Titanium|Nikel alaşım|Petal|Fren diski|Cast hub|Inox|Rim|Krom|Al$|Isı kalkanı)/.test(name)){
   m.metalness=Math.max(m.metalness,.76)
   finish(m,'alloy')
  }else if(/^(Kauçuk|Lastik sırtı|Tread)/.test(name)){
   m.metalness=0;m.roughness=.91;finish(m,'rubber')
  }else if(/polikarbonat|^Tint$|^Glass$/.test(name)){
   m.metalness=0;m.roughness=.092
   if(m.isMeshPhysicalMaterial)m.ior=1.58
  }
 }
}
