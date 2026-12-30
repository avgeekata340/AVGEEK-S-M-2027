// Turkish weapons, modelled one by one: yerli.py -> konya/yerli.bin.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const ART={'BOZDOĞAN':['BOZDOGAN',3.3],'GÖKDOĞAN':['GOKDOGAN',3.75],'GÖKHAN':['GOKHAN',3.9],'GÖKBORA':['GOKBORA',3.8],SOM:['SOM',4],'SOM-J':['SOM-J',3.9],'ÇAKIR':['CAKIR',3.3],KUZGUN:['KUZGUN',1.95],AKBABA:['AKBABA',3.9],
 HGK:['HGK',3.95],KGK:['KGK',3.1],LGK:['LGK',4.3],TEBER:['TEBER',2.75],'GÖKÇE':['GOKCE',3.05],'GÖZDE':['GOZDE',3.3],'LAÇİN':['LACIN',2.9],TOLUN:['TOLUN',1.8],NEB:['NEB',3.6],'SARB-83':['SARB',3.1]}
export const YERLI=Object.keys(ART)
let shelf=null,stock=null
const rack=()=>shelf||=import('./models.js').then(m=>m.model('yerli')).then(d=>new GLTFLoader().parseAsync(d,'')).then(g=>stock=g.scene).catch(()=>{shelf=null;return null})
/** The store under its Turkish name, nose to -z, axis at the origin; null for anything else. The model follows when it has loaded. */
export function yerli(name){
 const art=ART[name];if(!art)return null
 const g=new T.Group();g.name=name;g.userData.tail=art[1]/2
 const put=s=>{const o=s?.getObjectByName(art[0]);if(!o)return;const c=o.clone();c.position.set(0,0,0);c.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});g.add(c)}
 g.userData.done=stock?put(stock):rack().then(put);return g
}
export const ready=()=>rack()
