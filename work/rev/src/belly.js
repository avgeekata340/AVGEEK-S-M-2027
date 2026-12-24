import * as T from 'three'
import {paint,rng,grid,mesh,rod,mat,pipe} from './geo.js'

// Move all overlapping skins and their fasteners through the same deformation.
export function fair(geo,skin=false){
 const p=geo.attributes.position,S=T.MathUtils.smoothstep
 let moved=false
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  if(x<=-1.55||x>=-.17||y>1.53||Math.abs(z)>.78)continue
  const k=S(x,-1.55,-1.32)*(1-S(x,-.35,-.17))*(1-S(y,1.385,1.52))
  const rho=Math.hypot(z/.661,(y-1.425)/.708)
  if(rho<.45)continue
  const scale=1+k*(1/rho-1)
  p.setY(i,1.425+(y-1.425)*scale)
  p.setZ(i,z*scale)
  moved=true
 }
 if(!moved)return
 geo.computeVertexNormals();geo.computeBoundingSphere()
 if(!skin)return
 // The exported panels meet at duplicated vertices. Give their common
 // cross-section a continuous normal to prevent a crease in reflections.
 const n=geo.attributes.normal,v=new T.Vector3(),normal=new T.Vector3()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  if(x<=-1.77||x>=.15||y>1.47)continue
  const k=S(x,-1.77,-1.36)*(1-S(x,-.29,.15))*(1-S(y,1.16,1.47))
  v.set(0,(y-1.425)/.708**2,z/.661**2).normalize()
  normal.fromBufferAttribute(n,i).lerp(v,k).normalize()
  n.setXYZ(i,normal.x,normal.y,normal.z)
 }
}

export function enamel(){
 const map=paint(2048,1024,c=>{
  const rnd=rng(881)
  c.scale(256,256);c.translate(4,2)
  c.fillStyle='#131923';c.fillRect(-4,-2,8,4)
  function plate(x,y,w,h,r=.025){
   c.beginPath();c.roundRect(x,y,w,h,r)
   c.fillStyle=rnd()<.5?'#99afcf0b':'#0104121c';c.fill()
   c.strokeStyle='#050a12';c.lineWidth=.006;c.stroke()
   c.strokeStyle='#54627588';c.lineWidth=.002;c.stroke()
   c.fillStyle='#76828f99'
   for(let i=.037;i<w-.02;i+=.073)for(const a of [y+.016,y+h-.016]){
    c.beginPath();c.arc(x+i,a,.0045,0,7);c.fill()
   }
  }
  for(const s of [-1,1]){
   c.save();c.scale(1,s)
   for(const [a,b] of [[-3.52,-2.82],[-2.82,-1.34],[-1.34,-.37],[-.37,1],[1,1.81],[1.81,2.55],[2.55,3.65]]){
    plate(a,.008,b-a,.686,.018)
    plate(a,.696,b-a,.29)
   }
   plate(-.36,.11,1.35,.578,.08)
   for(const x of [-2.69,-2.29,-1.85,1.12,1.5,1.98,2.31]){
    plate(x,.32,.21,.159)
    for(let i=0;i<6;i++){
     c.fillStyle='#01050b';c.fillRect(x+.04+i*.023,.353,.012,.09)
    }
    c.font='bold .032px monospace';c.fillStyle='#a4a392';c.fillText('NO STEP',x+.02,.53)
   }
   c.restore()
  }
  plate(-2.82,-.214,1.476,.428,.038)
  c.save();c.translate(-.815,0)
  c.beginPath()
  for(let i=0;i<10;i++){
   const a=Math.PI*i/5,r=i%2?.258:.645
   c.lineTo(r*Math.cos(a),r*Math.sin(a))
  }
  c.closePath();c.clip()
  const gold=c.createLinearGradient(0,-.6,.1,.6)
  gold.addColorStop(0,'#b38438');gold.addColorStop(.57,'#ffe094');gold.addColorStop(1,'#cf9a45')
  c.fillStyle=gold;c.rotate(-.76)
  for(let i=-7;i<=7;i++)c.fillRect(i*.095-.024,-1,.049,2)
  c.restore()
  for(let i=0;i<20000;i++){
   c.fillStyle=rnd()<.5?'#d8e4e912':'#03040530'
   c.fillRect(rnd()*8-4,rnd()*3-1.5,rnd()*.019,.004)
  }
 })
 return map
}
export function intake(parent){
 // One continuous, rounded duct. Taper and darken the lining with depth.
 const liner=mat(0xffffff,.18,.6,{side:T.DoubleSide,vertexColors:true})
 function section(u,v){
  const a=v*2*Math.PI,t=Math.cos(a),r=Math.sin(a)
  const lower=Math.max(0,-t)
  return [-3.575+.086*lower+u*.77,1.387+(t>0?.072*Math.pow(t,.62):.388*t)*(1-.44*u)+.009*u,(.51-.12*u)*r]
 }
 const shell=grid(18,84,section)
 const colors=[]
 for(let i=0;i<=18;i++)for(let j=0;j<=84;j++){
  const h=.005+.25*Math.exp(-i*.31)*(.79-.19*Math.cos(j*Math.PI/42))
  colors.push(h*.78,h*.86,h)
 }
 shell.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 mesh(parent,shell,liner)
 const trim=mat(0x858a8f,.54,.41),joint=mat(0x252832,.38,.54)
 pipe(parent,trim,Array.from({length:85},(_,j)=>section(0,j/84)),.011,96,7)
 for(const u of [.18,.53])pipe(parent,joint,Array.from({length:85},(_,j)=>section(u,j/84)),.005,84,5)
 rod(parent,trim,[-3.396,.993,0],[-3.445,1.47,0],.017,.014)
 for(const h of [1.034,1.436])rod(parent,joint,[-3.418,h-.013,0],[-3.418,h+.013,0],.033)
 const cap=mat(0x05070c,0,1,{side:T.DoubleSide})
 mesh(parent,grid(1,84,(u,v)=>{const [x,y,z]=section(1,v);return [x+.025*u,y+u*(1.35-y),z*(1-u)]}),cap)
}
