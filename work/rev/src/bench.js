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
 jet.rotation.y=-Math.PI/2;jet.position.copy(f.pos)
 jet.getObjectByName('DRAG_CHUTE').visible=false
 jet.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;if(o.material.name.includes('polikarbonat')){o.material.transmission=0;o.material.opacity=.42}}})
 for(let o of jet.children)if(o.isMesh&&o.name.startsWith('05'))console.log(o.name)
 scene.add(jet)
 window.photo=(x,y,z,u,v,w,a)=>{
 cam.position.set(x,y,z);cam.lookAt(u,v,w);cam.fov=a;cam.updateProjectionMatrix()
 env(f,0,cam);r.render(scene,cam)}
 window.ready=true
}
start().catch(e=>console.error(e.stack))
