// Display meshes only. The local origin stays at the existing attachment point.
// All silhouettes are artistic approximations in game space, nose towards -Z.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const pi=Math.PI,cache=new Map()
const white=0xd9dcd9,grey=0xa3acad,slate=0x707c82,iron=0x545b5e,steel=0xa6a7a0,
 rubber=0x1b2124,black=0x0d1215,olive=0x616344,green=0x454c36,sand=0xaca58e,
 yellow=0xe5af35,brown=0x865338,glass=0x23424a
const variants={
 amraam:['AIM-120C AMRAAM','air'],sidewinder:['AIM-9X Sidewinder','air'],
 bomb:['GBU-32 JDAM','glide'],sdb:['GBU-39 SDB','glide'],meteor:['Meteor','air'],
 asraam:['ASRAAM','air'],storm:['Storm Shadow','dart'],brimstone:['Brimstone','dart'],
 paveway:['Paveway IV','glide']
}
export function exhibit(kind){
 const [name,type]=variants[kind]
 return display({name,type})
}

// The two rows are read from opposite sides of the curved hull. Mipmaps keep
// the small identification marks from shimmering on the distant wing.
function markings(name,light){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=256
 const c=canvas.getContext('2d')
 c.fillStyle='#fff';c.fillRect(0,0,1024,256)
 for(const y of [64,192]){
  c.save();c.translate(512,y);c.scale(1,-1)
  if(y===192)c.rotate(pi)
  c.fillStyle=light?'#384147':'#21221c'
  const gok=name==='GÖKDOĞAN',anchor=gok?(y===192?20:-166):-145
  c.font=gok?'bold 32px sans-serif':'bold 19px monospace';c.fillText(name,anchor,5,gok?144:163)
  c.font='bold 9px monospace';c.fillText(name==='GÖKDOĞAN'?'TÜBİTAK SAGE   /   TÜRKİYE':'AVGEEK   /   DISPLAY',anchor,17,150)
  c.fillRect(-181,-10,5,26);c.fillRect(-190,-10,3,26)
  const code=gok&&y===192?-104:153
  for(let i=0;i<22;i++)c.fillRect(code+i*3,-7,1+(i%3===0),12+(i%2)*4)
  c.fillText('AV  •  07',code,18)
  c.strokeStyle=c.fillStyle;c.lineWidth=1.6;c.strokeRect(234,-13,54,26)
  for(let i=0;i<3;i++)c.fillRect(242,i*6-7,35-i*5,2)
  c.restore()
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 return tex
}

function build(name,type){
 const air=type==='air',bomb=type==='drop'||type==='glide'
 const kit=/Paveway|LGK|TEBER|GÖZDE/.test(name),cluster=/CBU/.test(name)
 const small=/SDB/.test(name),short=/AIM-9|BOZDOĞAN|ASRAAM|Falcon/.test(name)
 const radar=/AMRAAM|GÖKDOĞAN|Meteor/.test(name),wide=/Sparrow|HARM|AARGM|Standard|Shrike/.test(name)
 const flat=/SOM|Storm|JASSM|JSOW|MALD/.test(name)
 const triple=name==='Brimstone',eye=/Maverick|Popeye|Walleye|SLAM/.test(name)
 const pack=/JDAM|HGK|KGK|GÖKÇE/.test(name)
 const long=/Storm|JASSM|SOM$/.test(name),tube=/Harpoon|Bullpup|SLAM/.test(name)
 const darkBody=bomb||eye||triple,sam=/48N6|SİPER/.test(name)
 const body=darkBody?(cluster?0x777c62:olive):flat?0x889397:air?0xc1c8ca:white
 const length=sam?7.4:triple?1.83:long?5.1:flat?3.56:small?1.82:kit?3.1:cluster?2.26:
  bomb?(/81|38/.test(name)?2.05:/84|31|109|NEB/.test(name)?2.69:2.4):
  short?2.85:air?3.65:wide?3.88:eye?2.48:tube?3.45:2.91
 const radius=sam?.25:triple?.089:flat?(long?.29:.215):small?.11:kit?.137:cluster?.185:
  bomb?(/81|38/.test(name)?.121:/84|31|109|NEB/.test(name)?.201:.155):
  short?(name==='ASRAAM'?.083:.064):air?(wide?.104:.089):wide?.127:eye?.152:.16
 const parts=[],start=-length/2,z=t=>start+t*length,r=radius
 const add=(g,col,metal=.09,rough=.54,wrap=false)=>{
  const p=g.attributes.position,n=p.count,c=new T.Color(col)
  const colors=new Float32Array(n*3),finish=new Float32Array(n*2),uv=new Float32Array(n*2)
  for(let i=0;i<n;i++){
   c.toArray(colors,i*3);finish[2*i]=metal;finish[2*i+1]=rough
   if(wrap){uv[2*i]=(p.getZ(i)-start)/length;uv[2*i+1]=g.attributes.uv.getX(i)}
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.setAttribute('surfaceMR',new T.BufferAttribute(finish,2));g.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i))
  parts.push(g)
 }
 const spin=(profile,col,metal,rough,wrap=false,steps=40)=>{
  const g=new T.LatheGeometry(profile.map(([t,q])=>new T.Vector2(q*r,z(t))),steps).rotateX(pi/2)
  if(flat)g.scale(1,.78,1)
  add(g,col,metal,rough,wrap)
 }
 const band=(t,q,width,col,metal=.25)=>{
  const h=width/2
  spin([[t-h,q-.025],[t-h*.8,q+.012],[t+h*.8,q+.012],[t+h,q-.025]],col,metal,metal>.5?.32:.51)
 }
 const edge=(t,q)=>{band(t,q,.006,iron,.62);band(t+.004,q,.0027,steel,.8)}
 const fairing=(x,y,t,w,h,l,col,round=.01)=>{
  const g=new RoundedBoxGeometry(w,h,l,1,round).translate(x,y,z(t))
  add(g,col,.27,.43)
 }
 // Chamfered leading edges and a narrow hinge stripe, with no coplanar faces.
 function fins(a,b,c,d,base,span,col,phase=pi/4,count=4){
  const inner=base*r,outer=inner+span
  const pts=[[inner,z(a)],[outer,z(c)],[outer,z(d)],[inner,z(b)]]
  const thick=Math.min(.009,r*.067)
  const foil=new T.ExtrudeGeometry(new T.Shape(pts.map(v=>new T.Vector2(...v))),{
   depth:thick,bevelSize:thick*.36,bevelThickness:thick*.36,bevelSegments:1})
   .translate(0,0,-thick/2).rotateX(pi/2)
  for(let i=0;i<count;i++){
   const ang=phase+2*pi*i/count
   add(foil.clone().rotateZ(ang),col,.18,.47)
   const rail=new T.CylinderGeometry(thick,thick,length*(b-a)*.88,8)
    .rotateX(pi/2).translate(inner+thick*1.4,0,z((a+b)/2)).rotateZ(ang)
   add(rail,iron,.6,.38)
  }
 }
 const dome=(a,b,q,col,shiny)=>{
  const prof=Array.from({length:13},(_,i)=>{
   const u=i/12
   return [a+(b-a)*(shiny?1-Math.cos(u*pi/2):u),q*(shiny?Math.sin(u*pi/2):Math.sin(u*pi/2)**.8)]
  })
  spin(prof,col,shiny?.68:.06,shiny?.13:.47)
 }
 if(bomb){
  if(kit){
   dome(0,.022,.26,glass,true)
   spin([[.022,.26],[.03,.32],[.052,.32],[.059,.2],[.069,.2],[.072,.49],[.087,.5],[.096,.54],[.2,.54],[.235,.69]],sand,.29,.49)
   band(.053,.33,.008,steel,.85);edge(.107,.54)
   fins(.115,.189,.15,.18,.52,.126,sand)
  }else if(cluster)dome(0,.124,1,body,false)
  else{
   dome(0,.018,.17,steel,true)
   spin([[.018,.17],[.025,.23],[.05,.29]],iron,.65,.33)
  }
  const belly=kit?[[.23,.665],[.26,.8],[.3,.935],[.34,.99]]:
   cluster?[[.124,1]]:[[.047,.28],[.076,.46],[.114,.64],[.159,.8],[.205,.917],[.25,.974],[.3,1]]
  spin([...belly,[.39,1],[.58,1],[.63,.99],[.69,.955],[.75,.88],[.82,.68]],body,.07,.67,true)
  band(kit?.34:cluster?.22:.253,kit||cluster?1:.981,.029,yellow)
  edge(.553,1);edge(.608,1)
  spin([[.712,.89],[.723,.928],[.76,.91],[.87,.72],[.97,.54],[.99,.5],[1,.48],[1,0]],kit?sand:pack||small?grey:green,.22,.49)
  edge(.758,.92);band(.982,.53,.014,iron,.68)
  fins(.771,.982,.86,.979,.51,small?.119:kit?.19:.168,pack?grey:kit?sand:body)
  if(pack)fins(.35,.67,.405,.61,.98,.05,grey,pi/4)
  if(cluster){
   for(const side of [-1,1])fairing(side*r*.83,r*.54,.49,.014,.022,length*.41,green)
  }
  if(small||/KGK/.test(name))fairing(0,r,.5,.11,.05,length*.5,grey,.019)
 }else{
  const optic=short||eye||triple,t=optic?.107:flat?.193:.168
  if(optic){
   dome(0,.05,.817,glass,true)
   spin([[.05,.817],[.055,.87],[.068,.872],[.086,.95],[t,1]],iron,.64,.37)
   band(.059,.885,.009,steel,.87)
  }else dome(0,t,1,flat?slate:white,false)
  spin([[t,1],[.33,1],[.72,1],[.9,flat?.95:1],[.965,flat?.75:.985],[.985,flat?.59:.904]],body,.13,.48,true)
  edge(t+.004,1);edge(.553,1);edge(.695,1);edge(.84,flat?.975:1)
  band(.274,1,.018,yellow);band(.624,1,.014,brown)
  if(name==='GÖKDOĞAN'){
   band(.235,1,.004,slate);band(.252,1,.006,iron)
   band(.742,1,.016,grey);band(.755,1,.003,steel)
   for(const side of [-1,1]){
    fairing(side*r,.006,.795,.006,.037,.128,grey,.003)
    for(let j=0;j<4;j++)fairing(side*r*1.035,.006,.783+j*.008,.004,.021,.008,iron,.001)
   }
  }
  const q=flat?.59:.91
  spin([[.983,q],[.993,q],[1,q*.93],[1,q*.79],[.99,q*.76]],steel,.82,.31)
  spin([[.992,q*.78],[.977,q*.57],[.976,0]],black,.24,.83)
  if(short&&!/ASRAAM/.test(name))fins(.126,.207,.185,.207,.97,/9X/.test(name)?.068:.101,iron)
  if(/Falcon|Popeye/.test(name))fins(.35,.66,.585,.65,.96,.135,grey)
  if(/AIM-9[LM]/.test(name))fins(.91,.976,.939,.974,3.07,.053,steel)
  if((radar&&!/Meteor/.test(name))||wide||tube||eye)fins(eye?.365:.411,.586,.537,.581,.975,wide?.274:eye?.19:.144,body)
  if(flat){
   fins(.39,.54,.538,.608,.8,long?.62:.44,grey,0,2)
   fairing(0,-.78*r,.655,r*.88,r*.34,.23*length,iron,.032)
  }
  if(name==='Meteor'){
   for(const s of [-1,1]){
    fairing(.096*s,-.055,.7,.077,.087,1.75,grey,.025)
    fairing(.096*s,-.055,.461,.061,.055,.028,black)
   }
  }
  fins(.814,.975,.913,.977,flat?.54:.939,sam?.36:triple?.067:flat?.252:wide?.225:short?.146:.163,short||flat||triple?iron:body)
  if(!triple)fairing(0,r*(flat?.77:.99),.57,r*.36,r*.15,.41*length,slate)
 }
 const geom=mergeGeometries(parts)
 const mat=new T.MeshStandardMaterial({map:markings(name,!darkBody),vertexColors:true})
 mat.customProgramCacheKey=()=>darkBody?'store-olive':'store-light'
 mat.onBeforeCompile=s=>{
  if(darkBody)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   diffuseColor.rgb=mix(vec3(.61,.56,.32),vColor.rgb,diffuseColor.r);`)
  s.vertexShader='attribute vec2 surfaceMR;varying vec2 vMR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMR=surfaceMR;')
  s.fragmentShader='varying vec2 vMR;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vMR.y;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMR.x;')
 }
 const o=new T.Mesh(geom,mat);o.castShadow=o.receiveShadow=true;o.name=name;o.userData.tail=length/2
 return o
}

import {yerli} from './yerli.js'
export function display(item){
 const own=yerli(item.name);if(own)return own
 const {name,type}=item
 if(!cache.has(name)){
  // Bound retained texture memory after many loadout swaps. Active meshes
  // still own their shared resources until removed from the scene.
  if(cache.size>=18)cache.delete(cache.keys().next().value)
  cache.set(name,build(name,type))
 }
 return cache.get(name).clone()
}

// Preserve the Blender display models and their original carriage transforms.
// Wrap stencils only on the existing painted cylindrical sections.
const carts={
 aim7:['AIM-7 SPARROW',3.66],aim9:['AIM-9',3],aim120:['AIM-120',3.66],
 agm65:['AGM-65',2.48],agm88:['AGM-88',4.16],mk82:['MK-82',2.15],
 gbu12:['GBU-12',3.26],gbu38:['GBU-38',2.36]
}
export function dressCarts(root){
 const skins=new Map()
 root.traverse(o=>{
  const spec=carts[o.name.split(/[._]/)[0]]
  if(!spec)return
  const [name,len]=spec
  o.traverse(part=>{
   if(!part.isMesh)return
   const m=part.material
   if(!/Zeytin|Füze grisi/.test(m.name))return
   const id=name+m.name
   if(!skins.has(id)){
    const skin=m.clone(),light=!m.name.includes('Zeytin')
    skin.map=markings(name,light)
    skin.customProgramCacheKey=()=>light?'cart-grey':'cart-olive'
    skin.onBeforeCompile=s=>{
     s.uniforms.bodyLength={value:len}
     s.vertexShader='varying vec3 cartPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncartPoint=position;')
     s.fragmentShader='varying vec3 cartPoint;uniform float bodyLength;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 st=vec2(.5+cartPoint.x/bodyLength,fract(atan(-cartPoint.z,-cartPoint.y)/6.2831853+1.));
      float ink=texture2D(map,st).r;
      diffuseColor.rgb=mix(${light?'vec3(.036,.046,.053)':'vec3(.62,.56,.32)'},diffuseColor.rgb,ink);`)
    }
    skins.set(id,skin)
   }
   part.material=skins.get(id)
  })
 })
}
