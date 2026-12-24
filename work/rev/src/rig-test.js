import {airframe} from './airframe.js'
import * as T from 'three'
import {textures,world} from './world.js'
import {Flight} from './flight.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const scene=new T.Scene,cam=new T.PerspectiveCamera(34,innerWidth/innerHeight,.4,70000)
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
r.setSize(innerWidth,innerHeight);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02
document.body.append(r.domElement)
async function start(){
 const t=await textures(r)
 const env=world(scene,r,t),f=new Flight(t.ground)
 const jet=(await new GLTFLoader().loadAsync('konya/jet.glb')).scene
 const ac=airframe(scene,jet)
 window.regional=(id,distance,height,side,angle,mode,key='runway')=>{
 f.reset(key,id)
 let r0=f.origin
 const world=(s,l,h)=>new T.Vector3(r0.x-r0.dz*s+r0.dx*l,r0.h+h,r0.z+r0.dx*s+r0.dz*l)
 const center=mode==='jet'||mode==='brake'?f.pos.clone().add(new T.Vector3(0,2,0)):world(-r0.offset*r0.sign,0,10)
 if(mode==='brake'){f.speedBrakeAngle=43;center.addScaledVector(new T.Vector3(r0.dx,0,r0.dz),-6)}
 if(mode==='city')center.set(11200,15,-1800)
 const eye=center.clone().add(world(side,-distance,height).sub(world(0,0,0)))
 cam.position.copy(eye);cam.lookAt(center);cam.fov=angle;cam.updateProjectionMatrix()
 ac.update(f,.3,false,cam,innerHeight);env(f,0,cam);r.render(scene,cam)
 }
 window.photo=(x,y,z,u,v,w,a,mode)=>{
 f.reset(mode||'runway')
 if(mode==='air'){f.pos.set(-30,179,-631);f.agl=179;f.burner=.88;f.frame.setFromAxisAngle(new T.Vector3(0,0,1),.39);f.orient()}
 ac.update(f,1/60)
 cam.position.set(x,y,z);cam.lookAt(u,v,w);cam.fov=a;cam.updateProjectionMatrix()
 env(f,0,cam);r.render(scene,cam)}
 window.ready=true
}
start().catch(e=>console.error(e.stack))
