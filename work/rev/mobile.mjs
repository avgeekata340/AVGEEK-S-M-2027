// Bake alternate triangle lists, preserving the positions and UVs of the GLB.
// No runtime simplifier or second copy of the model is needed on phones.
import fs from 'node:fs'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
await simplify.ready
const root=new URL('../../konya/',import.meta.url)
const file=fs.readFileSync(new URL('jet.glb',root))
const len=file.readUInt32LE(12)
const gltf=JSON.parse(file.subarray(20,20+len))
function raw(id){
 const a=gltf.accessors[id],v=gltf.bufferViews[a.bufferView]
 const Typed={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
 if(v.byteStride)throw Error('Interleaved GLB')
 return new Typed(file.buffer,file.byteOffset+28+len+(v.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC2:2,VEC3:3}[a.type]))
}
const header={},chunks=[]
let offset=0,before=0
for(const n of gltf.nodes){
 if(n.mesh==null||n.name.includes('Panel ')||n.name.includes('omurga'))continue
 const g=gltf.meshes[n.mesh].primitives[0]
 const pos=raw(g.attributes.POSITION),idx=new Uint32Array(raw(g.indices))
 if(idx.length<450||pos.length/3>=65536)continue
 const eps=n.name.startsWith('01')?.004:.012
 const [result]=simplify.simplify(idx,pos,3,3*Math.floor(idx.length*.084),eps,['LockBorder','ErrorAbsolute'])
 if(result.length>=idx.length*.93)continue
 header[n.name]=[offset,result.length,idx.length]
 chunks.push(Buffer.from(Uint16Array.from(result).buffer))
 offset+=result.length;before+=idx.length
}
const data=Buffer.from(JSON.stringify(header)),size=Buffer.alloc(4)
size.writeUInt32LE(data.length)
fs.writeFileSync(new URL('mobile.bin',root),Buffer.concat([size,data,Buffer.alloc(data.length%2),...chunks]))
console.log(Object.keys(header).length,'meshes',before/3,'→',offset/3,'triangles')
