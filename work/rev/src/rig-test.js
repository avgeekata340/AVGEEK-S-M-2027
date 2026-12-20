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
 window.photo=(x,y,z,u,v,w,a,mode)=>{
 f.reset(mode||'runway')
 if(mode==='air'){f.pos.set(-30,179,-631);f.agl=179;f.burner=.88;f.frame.setFromAxisAngle(new T.Vector3(0,0,1),.39);f.orient()}
 ac.update(f,1/60)
 cam.position.set(x,y,z);cam.lookAt(u,v,w);cam.fov=a;cam.updateProjectionMatrix()
 env(f,0,cam);r.render(scene,cam)}
 window.ready=true
}
start().catch(e=>console.error(e.stack))
