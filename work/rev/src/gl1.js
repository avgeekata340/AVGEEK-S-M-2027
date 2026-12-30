// WebGL 1 fallback. The game is written for WebGL 2. Where a browser has none,
// a WebGL 1 context is dressed up as one here: missing calls are rebuilt from
// extensions, pictures are converted, and every shader is translated. With
// WebGL 2 nothing in this file touches the picture.
export const gl1={on:false,mrt:true}
const C={UNPACK_ROW_LENGTH:3314,UNPACK_SKIP_ROWS:3315,UNPACK_SKIP_PIXELS:3316,COLOR:6144,DEPTH:6145,STENCIL:6146,RED:6403,RGB8:32849,RGBA8:32856,UNPACK_SKIP_IMAGES:32877,UNPACK_IMAGE_HEIGHT:32878,TEXTURE_3D:32879,TEXTURE_WRAP_R:32882,MIN:32775,MAX:32776,DEPTH_COMPONENT24:33190,TEXTURE_COMPARE_MODE:34892,TEXTURE_COMPARE_FUNC:34893,STREAM_READ:35041,SAMPLER_2D_SHADOW:35682,PIXEL_PACK_BUFFER:35051,SRGB8:35905,SRGB8_ALPHA8:35907,COMPARE_REF_TO_TEXTURE:34894,RGBA32F:34836,RGB32F:34837,RGBA16F:34842,RGB16F:34843,TEXTURE_2D_ARRAY:35866,R11F_G11F_B10F:35898,UNSIGNED_INT_10F_11F_11F_REV:35899,RGB9_E5:35901,UNSIGNED_INT_5_9_9_9_REV:35902,RED_INTEGER:36244,RGB_INTEGER:36248,RGBA_INTEGER:36249,DEPTH_COMPONENT32F:36012,DEPTH32F_STENCIL8:36013,UNSIGNED_INT_24_8:34042,DEPTH24_STENCIL8:35056,READ_FRAMEBUFFER:36008,DRAW_FRAMEBUFFER:36009,MAX_SAMPLES:36183,HALF_FLOAT:5131,RG:33319,RG_INTEGER:33320,R8:33321,RG8:33323,R16F:33325,R32F:33326,RG16F:33327,RG32F:33328,UNIFORM_BUFFER:35345,MAX_UNIFORM_BUFFER_BINDINGS:35375,SYNC_GPU_COMMANDS_COMPLETE:37143,COLOR_ATTACHMENT1:36065,COLOR_ATTACHMENT2:36066,COLOR_ATTACHMENT3:36067}
const pot=n=>(n&n-1)===0,up=n=>{let p=1;while(p<n)p*=2;return p}
const forced=()=>{try{return new URLSearchParams(location.search).get('webgl')==='1'}catch{return false}}
const wants=o=>({alpha:true,depth:true,stencil:false,antialias:!!o.antialias,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:o.powerPreference||'default',failIfMajorPerformanceCaveat:false})

/** Options for a renderer on this canvas: WebGL 2 where it opens, else WebGL 1. */
export function opened(options){
 const canvas=options.canvas||(options.canvas=document.createElement('canvas')),own=canvas.getContext.bind(canvas)
 const ask=(name,a)=>{try{return own(name,a)}catch{return null}}
 if(!forced()&&(ask('webgl2',wants(options))||ask('webgl2')))return options
 const a=wants(options),gl=ask('webgl',a)||ask('webgl',{alpha:true})||ask('experimental-webgl',a)
 if(!gl)throw Error('WebGL yok')
 const dressed=gl.g1||dress(gl)
 canvas.getContext=(name,...rest)=>name==='webgl2'?dressed:own(name,...rest)
 gl1.on=true
 return options
}

// ---- shaders: GLSL ES 3.00 to 1.00 ----
const VOLUME=`vec4 g1_volume(sampler2D s,vec3 p,vec3 n){
 p=fract(p);float t=n.x+2.,z=p.z*n.x-.5,a=floor(z),f=z-a;a=mod(a+n.x,n.x);float b=mod(a+1.,n.x);
 vec2 q=p.xy*n.x+1.,k=1./(n.yz*t);
 vec4 c=mix(texture2D(s,(q+vec2(mod(a,n.y),floor(a/n.y))*t)*k),texture2D(s,(q+vec2(mod(b,n.y),floor(b/n.y))*t)*k),f);
 return vec4(c.r,c.a,0.,1.);}
`
const EXTRA={
 modf:'float modf(float x,out float i){i=sign(x)*floor(abs(x));return x-i;}vec2 modf(vec2 x,out vec2 i){i=sign(x)*floor(abs(x));return x-i;}vec3 modf(vec3 x,out vec3 i){i=sign(x)*floor(abs(x));return x-i;}',
 round:'float round(float x){return floor(x+.5);}vec2 round(vec2 x){return floor(x+.5);}vec3 round(vec3 x){return floor(x+.5);}vec4 round(vec4 x){return floor(x+.5);}',
 trunc:'float trunc(float x){return sign(x)*floor(abs(x));}vec2 trunc(vec2 x){return sign(x)*floor(abs(x));}',
 tanh:'float tanh(float x){float e=exp(2.*clamp(x,-9.,9.));return (e-1.)/(e+1.);}vec3 tanh(vec3 x){vec3 e=exp(2.*clamp(x,-9.,9.));return (e-1.)/(e+1.);}',
 sinh:'float sinh(float x){return .5*(exp(x)-exp(-x));}',cosh:'float cosh(float x){return .5*(exp(x)+exp(-x));}',
 isnan:'bool isnan(float x){return !(x<=0.||x>=0.);}',isinf:'bool isinf(float x){return abs(x)>1e37;}',
 transpose:'mat3 transpose(mat3 m){return mat3(m[0][0],m[1][0],m[2][0],m[0][1],m[1][1],m[2][1],m[0][2],m[1][2],m[2][2]);}mat4 transpose(mat4 m){return mat4(m[0][0],m[1][0],m[2][0],m[3][0],m[0][1],m[1][1],m[2][1],m[3][1],m[0][2],m[1][2],m[2][2],m[3][2],m[0][3],m[1][3],m[2][3],m[3][3]);}',
 inverse:'mat3 inverse(mat3 m){vec3 a=cross(m[1],m[2]),b=cross(m[2],m[0]),c=cross(m[0],m[1]);float d=1./dot(m[0],a);return mat3(a.x*d,b.x*d,c.x*d,a.y*d,b.y*d,c.y*d,a.z*d,b.z*d,c.z*d);}mat2 inverse(mat2 m){return mat2(m[1][1],-m[0][1],-m[1][0],m[0][0])/(m[0][0]*m[1][1]-m[1][0]*m[0][1]);}'
}
export function translate(source,vertex,has){
 let s=source.replace(/^\s*#version.*$/m,'').replace(/^\s*#extension.*$/gm,'')
  .replace(/^\s*#define\s+(attribute|varying|texture2D|textureCube|texture2DProj|texture2DLodEXT|texture2DProjLodEXT|textureCubeLodEXT|texture2DGradEXT|texture2DProjGradEXT|textureCubeGradEXT|gl_FragDepthEXT|gl_FragColor)\s+\w+[ \t]*$/gm,'')
  .replace(/precision\s+\w+\s+(?:sampler3D|\w*sampler2DArray\w*|\w*Shadow|[iu]sampler\w+)\s*;/g,'')
  // Moving metal (the F-16 nozzle) reads its second shape from the vertex itself.
  .replace(/uniform\s+sampler2DArray\s+morphTargetsTexture\s*;[\s\S]*?texelFetch\(\s*morphTargetsTexture[^}]*\}/,'attribute vec3 morphAt,morphUp;\n#define getMorph(v,i,k) vec4((k)==0?morphAt:morphUp,0.)')
 let many=false
 s=s.replace(/layout\s*\(\s*location\s*=\s*(\d)\s*\)\s*out\s+(?:highp\s+|mediump\s+)?vec4\s+(\w+)\s*;/g,(_,n,name)=>{
  if(name==='pc_fragColor')return ''
  if(+n&&!has.many)return '\nvec4 '+name+';\n'
  if(+n)many=true;return '\n#define '+name+' gl_FragData['+n+']\n'})
 // Flat values travel as ordinary ones and are rounded back on both sides.
 const flat=[]
 s=s.replace(/\bflat\s+(?:varying|in|out)\s+((?:highp|mediump|lowp)\s+)?(\w+)\s+([\w\s,]+);/g,(_,p,type,names)=>{
  const list=names.split(',').map(n=>n.trim());flat.push(...list)
  return `varying ${p||''}${type} ${list.map(n=>n+'_f').join(',')};${type} ${list.join(',')};`})
 s=s.replace(/(^|[;{}\n])(\s*)(in|out)\s+(?=(?:highp\s+|mediump\s+|lowp\s+)?(?:float|vec[234]|mat[234])\s)/g,(_,a,b,k)=>a+b+(vertex&&k==='in'?'attribute ':'varying '))
 if(flat.length){
  const snap=(to,from)=>flat.map(n=>`${n+to}=floor(${n+from}*1024.+.5)/1024.;`).join('')
  if(vertex){const i=s.lastIndexOf('}');s=s.slice(0,i)+snap('_f','')+s.slice(i)}
  else s=s.replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/,m=>m+snap('','_f'))
 }
 // Which sampler is what; sizes that WebGL 1 cannot ask for come as uniforms.
 const kind={},sized=new Set()
 for(const m of s.matchAll(/\b(sampler3D|samplerCube)\s+([\w\s,]+?)(?=[;)=]|,\s*(?:in|out|const|highp|float|vec|int|sampler|mat)\b)/g))for(const n of m[2].split(','))kind[n.trim()]=m[1]
 s=s.replace(/\btexelFetch\s*\(\s*(\w+)\s*,\s*((?:[^(),]|\((?:[^()]|\([^()]*\))*\))+),\s*(?:[^()]|\([^()]*\))+?\)/g,(_,n,at)=>{sized.add(n);return `texture2D(${n},(vec2(${at})+.5)/g1z_${n}.xy)`})
 s=s.replace(/\btextureSize\s*\(\s*(\w+)\s*,\s*[^()]+\)/g,(_,n)=>{sized.add(n);return `ivec2(g1z_${n}.xy)`})
 // Whole-number remainders (the bones of the people) go through floor().
 s=s.replace(/int\s+x\s*=\s*j\s*%\s*size\s*;\s*int\s+y\s*=\s*j\s*\/\s*size\s*;/g,'int y=int(floor((float(j)+.5)/float(size)));int x=j-y*size;')
 let volume=false
 s=s.replace(/\btexture(Lod|Grad|Proj|)\s*\(\s*(\w+)\s*,/g,(all,how,n)=>{
  const k=kind[n]
  if(k==='sampler3D'){volume=true;sized.add(n);return `g1_${how||'tex'}3(${n},g1z_${n},`}
  const base=k==='samplerCube'?'textureCube':'texture2D'
  return base+(how==='Lod'?'LodEXT':how==='Grad'?'GradEXT':how)+'('+n+','})
 if(volume)s=s.replace(/\bsampler3D\b/g,'sampler2D')
 else s=s.replace(/uniform\s+(?:highp\s+)?sampler3D\s+\w+\s*;/g,'')
 s=s.replace(/uniform\s+(?:highp\s+|mediump\s+|lowp\s+)?sampler2D\s+([\w\s,]+);/g,(all,names)=>all+names.split(',').map(n=>n.trim()).filter(n=>sized.has(n)).map(n=>` uniform highp vec3 g1z_${n};`).join(''))
 if(!vertex)s=s.replace(/\bgl_FragDepth\b/g,has.depth?'gl_FragDepthEXT':'float g1_depth')
 let head=''
 if(!vertex){
  if(/\b(dFdx|dFdy|fwidth)\b/.test(s))head+='#extension GL_OES_standard_derivatives : enable\n'
  if(has.lod)head+='#extension GL_EXT_shader_texture_lod : enable\n'
  if(many)head+='#extension GL_EXT_draw_buffers : require\n'
  if(/gl_FragDepthEXT/.test(s)&&has.depth)head+='#extension GL_EXT_frag_depth : enable\n'
 }
 let tail='precision highp float;\nprecision highp int;\n'
 if(vertex)tail+='#define texture2DLodEXT texture2DLod\n#define textureCubeLodEXT textureCubeLod\n#define texture2DGradEXT(s,u,a,b) texture2DLod(s,u,0.)\n'
 else if(!has.lod)tail+='#define texture2DLodEXT(s,u,l) texture2D(s,u)\n#define textureCubeLodEXT(s,u,l) textureCube(s,u)\n#define texture2DGradEXT(s,u,a,b) texture2D(s,u)\n#define textureCubeGradEXT(s,u,a,b) textureCube(s,u)\n'
 if(volume)tail+=VOLUME+'#define g1_tex3(s,n,p) g1_volume(s,p,n)\n#define g1_Lod3(s,n,p,l) g1_volume(s,p,n)\n'
 for(const n in EXTRA)if(new RegExp('\\b'+n+'\\s*\\(').test(s)&&!new RegExp('\\b(?:float|vec[234]|mat[234]|bool)\\s+'+n+'\\s*\\(').test(s))tail+=EXTRA[n]+'\n'
 return {code:head+tail+s,sized}
}

// ---- pictures ----
const toLinear=new Uint8Array(256);for(let i=0;i<256;i++){const c=i/255;toLinear[i]=Math.round(255*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4))}
function stretch(d,w,h,W,H){ // bilinear, any channel count
 const n=d.length/(w*h),o=new d.constructor(W*H*n),whole=!(d instanceof Float32Array)
 for(let y=0,k=0;y<H;y++){const v=Math.max(0,(y+.5)*h/H-.5),j=Math.min(h-1,v|0),J=Math.min(h-1,j+1),b=v-j
  for(let x=0;x<W;x++){const u=Math.max(0,(x+.5)*w/W-.5),i=Math.min(w-1,u|0),I=Math.min(w-1,i+1),a=u-i
   for(let c=0;c<n;c++,k++){const q=(d[(j*w+i)*n+c]*(1-a)+d[(j*w+I)*n+c]*a)*(1-b)+(d[(J*w+i)*n+c]*(1-a)+d[(J*w+I)*n+c]*a)*b;o[k]=whole?q+.5:q}}}
 return o
}
// Half the size, averaged as light and not as stored numbers: far walls would
// come out too dark otherwise.
const LIGHT=Float32Array.from({length:256},(_,i)=>{const c=i/255;return 4095*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)}),BEND=Uint8Array.from({length:4096},(_,i)=>{const c=i/4095;return Math.round(255*(c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055))})
function halve(d,w,h){
 const n=d.length/(w*h),W=Math.max(1,w>>1),H=Math.max(1,h>>1),o=new Uint8Array(W*H*n),r=w>1?n:0,s=h>1?w*n:0
 for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++){let p=((y*(h>1?2:1))*w+x*(w>1?2:1))*n;for(let c=0;c<n;c++,k++,p++)o[k]=c===3?(d[p]+d[p+r]+d[p+s]+d[p+r+s]+2)>>2:BEND[(LIGHT[d[p]]+LIGHT[d[p+r]]+LIGHT[d[p+s]]+LIGHT[d[p+r+s]])/4+.5|0]}
 return o
}
function drawn(image,W,H){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(image,0,0,W,H);return c}

function dress(gl){
 const own={},keep=n=>own[n]=gl[n].bind(gl),ext=n=>gl.getExtension(n)
 for(const k in C)if(!(k in gl))gl[k]=C[k]
 for(const n of ['getExtension','getParameter','texParameteri','texParameterf','texImage2D','texSubImage2D','generateMipmap','bindTexture','activeTexture','bindFramebuffer','framebufferTexture2D','framebufferRenderbuffer','checkFramebufferStatus','renderbufferStorage','bindRenderbuffer','deleteRenderbuffer','shaderSource','createShader','linkProgram','attachShader','getUniformLocation','uniform1i','useProgram','drawArrays','drawElements','bufferData','bufferSubData','pixelStorei','copyTexSubImage2D','vertexAttribPointer','createTexture','deleteTexture','createFramebuffer','readPixels'])keep(n)
 const vao=ext('OES_vertex_array_object'),inst=ext('ANGLE_instanced_arrays')
 if(!vao||!inst||!ext('OES_element_index_uint')||!ext('OES_standard_derivatives'))throw Error('WebGL 1 eksik')
 for(const n of ['OES_texture_float','OES_texture_half_float','OES_texture_float_linear','OES_texture_half_float_linear','EXT_color_buffer_half_float','WEBGL_color_buffer_float','WEBGL_depth_texture','EXT_blend_minmax','EXT_float_blend'])ext(n)
 const srgb=ext('EXT_sRGB'),bufs=ext('WEBGL_draw_buffers'),has={many:!!bufs,lod:!!ext('EXT_shader_texture_lod'),depth:!!ext('EXT_frag_depth')}
 const HALF=ext('OES_texture_half_float')?.HALF_FLOAT_OES||0x8D61
 gl1.mrt=!!bufs
 const T2=gl.TEXTURE_2D,CUBE=gl.TEXTURE_CUBE_MAP,flatTarget=t=>t===C.TEXTURE_3D||t===C.TEXTURE_2D_ARRAY?T2:t
 gl.createVertexArray=()=>vao.createVertexArrayOES();gl.bindVertexArray=v=>vao.bindVertexArrayOES(v);gl.deleteVertexArray=v=>vao.deleteVertexArrayOES(v);gl.isVertexArray=v=>vao.isVertexArrayOES(v)
 gl.vertexAttribDivisor=(i,d)=>inst.vertexAttribDivisorANGLE(i,d)
 gl.vertexAttribIPointer=(i,n,type,stride,at)=>own.vertexAttribPointer(i,n,type,false,stride,at)
 gl.getExtension=n=>n==='EXT_color_buffer_float'?own.getExtension('WEBGL_color_buffer_float'):n==='WEBGL_multisampled_render_to_texture'||n==='OCULUS_multiview'||n==='OVR_multiview2'?null:own.getExtension(n)
 const store={}
 gl.getParameter=p=>p===C.MAX_SAMPLES||p===C.MAX_UNIFORM_BUFFER_BINDINGS?0:p>=3314&&p<=3316||p===C.UNPACK_IMAGE_HEIGHT||p===C.UNPACK_SKIP_IMAGES?store[p]||0:own.getParameter(p)
 gl.pixelStorei=(p,v)=>{store[p]=v;if(p>=3314&&p<=3316||p===C.UNPACK_IMAGE_HEIGHT||p===C.UNPACK_SKIP_IMAGES)return;own.pixelStorei(p,v)}

 // Buffers: the forms with a part of an array.
 gl.bufferData=(t,d,u,from,n)=>own.bufferData(t,from===undefined?d:d.subarray(from,n?from+n:undefined),u)
 gl.bufferSubData=(t,at,d,from,n)=>own.bufferSubData(t,at,from===undefined?d:d.subarray(from,n?from+n:undefined))

 // Frame buffers.
 const frame=t=>t===C.READ_FRAMEBUFFER||t===C.DRAW_FRAMEBUFFER?gl.FRAMEBUFFER:t
 let bound=null
 gl.bindFramebuffer=(t,f)=>{bound=f;own.bindFramebuffer(frame(t),f)}
// Depth buffers have only 16 bits here, too few for a mirror or
 // for far land. A depth picture has more, so it takes their place.
 const deep=own.getExtension('WEBGL_depth_texture');let plate=null
 function sink(rb){
  const {fb,at,w,h}=rb.g1;if(!fb||!w||fb!==bound)return false
  const old=units[unit]||null
  if(!rb.g1.tex){rb.g1.tex=gl.createTexture();own.bindTexture(T2,rb.g1.tex);own.texParameteri(T2,gl.TEXTURE_MIN_FILTER,gl.NEAREST);own.texParameteri(T2,gl.TEXTURE_MAG_FILTER,gl.NEAREST);own.texParameteri(T2,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);own.texParameteri(T2,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
  else own.bindTexture(T2,rb.g1.tex)
  if(rb.g1.W!==w||rb.g1.H!==h){own.texImage2D(T2,0,gl.DEPTH_COMPONENT,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);rb.g1.W=w;rb.g1.H=h}
  own.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,null);own.framebufferTexture2D(gl.FRAMEBUFFER,at,T2,rb.g1.tex,0)
  if(old&&old.g1?.cube)own.bindTexture(CUBE,old);else own.bindTexture(T2,old)
  return true
 }
 gl.bindRenderbuffer=(t,r)=>{plate=r;own.bindRenderbuffer(t,r)}
 gl.deleteRenderbuffer=r=>{if(r?.g1?.tex)gl.deleteTexture(r.g1.tex);own.deleteRenderbuffer(r)}
 gl.framebufferRenderbuffer=(t,a,k,r)=>{own.framebufferRenderbuffer(frame(t),a,k,r);if(deep&&r&&a===gl.DEPTH_ATTACHMENT){r.g1=Object.assign(r.g1||{},{fb:bound,at:a});sink(r)}}
 gl.checkFramebufferStatus=t=>own.checkFramebufferStatus(frame(t))
 gl.framebufferTexture2D=(t,a,target,x,level)=>{if(!bufs&&a>gl.COLOR_ATTACHMENT0&&a<gl.COLOR_ATTACHMENT0+16)return;if(x?.g1&&!x.g1.made&&x.g1.W){const u=units[unit];own.bindTexture(T2,x);make(T2,x.g1);own.bindTexture(T2,u||null)}own.framebufferTexture2D(frame(t),a,target,x,level)}
 gl.renderbufferStorage=(t,f,w,h)=>{const d=f===C.DEPTH_COMPONENT24||f===C.DEPTH_COMPONENT32F||f===gl.DEPTH_COMPONENT||f===gl.DEPTH_COMPONENT16
  if(deep&&d&&plate){plate.g1=Object.assign(plate.g1||{},{w,h});if(sink(plate))return}
  own.renderbufferStorage(t,f===C.DEPTH24_STENCIL8||f===C.DEPTH32F_STENCIL8?gl.DEPTH_STENCIL:f===C.DEPTH_COMPONENT24||f===C.DEPTH_COMPONENT32F||f===gl.DEPTH_COMPONENT?gl.DEPTH_COMPONENT16:f===C.RGBA8?gl.RGBA4:f,w,h)}
 gl.renderbufferStorageMultisample=(t,_,f,w,h)=>gl.renderbufferStorage(t,f,w,h)
 gl.drawBuffers=l=>{if(bufs&&bound&&l.length)bufs.drawBuffersWEBGL(l)}
 gl.readBuffer=gl.invalidateFramebuffer=gl.blitFramebuffer=gl.bindBufferBase=gl.uniformBlockBinding=()=>{}
 gl.fenceSync=()=>({});gl.deleteSync=()=>{};gl.clientWaitSync=()=>37146 // finished at once

 // Textures. Each one carries what WebGL 2 would have remembered.
 const units=[],info=t=>t.g1||(t.g1={W:0,H:0,w:0,h:0,levels:1,made:false,internal:0,n:0,want:{}})
 let unit=0
 gl.activeTexture=u=>{unit=u-gl.TEXTURE0;own.activeTexture(u)}
 gl.bindTexture=(target,t)=>{units[unit]=t;if(t&&target===CUBE)info(t).cube=true;own.bindTexture(flatTarget(target),t)}
 const REPEAT=gl.REPEAT,MIRROR=gl.MIRRORED_REPEAT
 const shape=v=>{switch(v){case C.RED:return gl.LUMINANCE;case C.RG:return gl.LUMINANCE_ALPHA;default:return v}}
 const depthy=f=>f===gl.DEPTH_COMPONENT||f===gl.DEPTH_STENCIL
 const typed=(type,f)=>type===C.HALF_FLOAT?HALF:f===gl.DEPTH_COMPONENT&&type===gl.FLOAT?gl.UNSIGNED_INT:type
 // Repeating and small copies need sides that are powers of two.
 function settle(target,t){
  const ok=pot(t.w)&&pot(t.h)&&!t.volume
  for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])if(t.want[p])own.texParameteri(target,p,ok?t.want[p]:gl.CLAMP_TO_EDGE)
  const f=t.want[gl.TEXTURE_MIN_FILTER];if(f)own.texParameteri(target,gl.TEXTURE_MIN_FILTER,ok&&t.levels>1||f===gl.NEAREST||f===gl.LINEAR?f:f===gl.NEAREST_MIPMAP_NEAREST?gl.NEAREST:gl.LINEAR)
 }
 gl.texParameteri=(target,p,v)=>{
  if(p===C.TEXTURE_WRAP_R||p===C.TEXTURE_COMPARE_MODE||p===C.TEXTURE_COMPARE_FUNC||p>=33082&&p<=33085)return
  const real=flatTarget(target),b=units[unit]
  if(b){const t=info(b);t.want[p]=v;if(t.w&&(p===gl.TEXTURE_WRAP_S||p===gl.TEXTURE_WRAP_T||p===gl.TEXTURE_MIN_FILTER)){settle(real,t);return}}
  own.texParameteri(real,p,v)
 }
 const holder=target=>target===T2||target>=gl.TEXTURE_CUBE_MAP_POSITIVE_X&&target<gl.TEXTURE_CUBE_MAP_POSITIVE_X+6?units[unit]:null
 const main=target=>target===T2?T2:CUBE
 function formats(internal,format,type){
  const s=internal===C.SRGB8_ALPHA8||internal===C.SRGB8
  let f=shape(format);if(s&&srgb)f=format===gl.RGB?srgb.SRGB_EXT:srgb.SRGB_ALPHA_EXT
  return [f,typed(type,f),s]
 }
 // The WebGL 1 pair for a sized format, for memory that starts out empty.
 function empty(i){switch(i){
  case C.RGBA16F:return [gl.RGBA,HALF];case C.RGB16F:return [gl.RGB,HALF];case C.RGBA32F:return [gl.RGBA,gl.FLOAT];case C.R8:return [gl.LUMINANCE,gl.UNSIGNED_BYTE];case C.RG8:return [gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE]
  case C.R16F:return [gl.LUMINANCE,HALF];case C.R32F:return [gl.LUMINANCE,gl.FLOAT];case C.RG16F:return [gl.LUMINANCE_ALPHA,HALF];case C.RG32F:return [gl.LUMINANCE_ALPHA,gl.FLOAT]
  case C.RGB8:return [gl.RGB,gl.UNSIGNED_BYTE];case C.SRGB8_ALPHA8:return [srgb?srgb.SRGB_ALPHA_EXT:gl.RGBA,gl.UNSIGNED_BYTE]
  case C.DEPTH_COMPONENT24:case C.DEPTH_COMPONENT32F:return [gl.DEPTH_COMPONENT,gl.UNSIGNED_INT];case gl.DEPTH_COMPONENT16:return [gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT];case C.DEPTH24_STENCIL8:return [gl.DEPTH_STENCIL,C.UNSIGNED_INT_24_8]
  default:return [gl.RGBA,gl.UNSIGNED_BYTE]}}
 function make(target,t){
  const [f,type]=empty(t.internal);t.w=t.W;t.h=t.H;t.made=true
  for(const at of target===CUBE?[0,1,2,3,4,5].map(i=>gl.TEXTURE_CUBE_MAP_POSITIVE_X+i):[T2])for(let l=0;l<t.levels;l++)own.texImage2D(at,l,f,Math.max(1,t.w>>l),Math.max(1,t.h>>l),0,f,type,null)
  settle(target,t)
 }
 gl.texStorage2D=(target,levels,internal,w,h)=>{const b=units[unit];if(!b)return;Object.assign(info(b),{W:w,H:h,w:0,h:0,levels,internal,made:false,volume:0})}
// The true numbers of a picture. A canvas would lose the colour under
 // transparent places, and the facades keep other things in that channel.
 let desk=null
 function raw(src,w,h){
  const old=units[unit]||null,t=own.createTexture(),o=new Uint8Array(w*h*4);desk??=own.createFramebuffer()
  own.bindTexture(T2,t);own.texImage2D(T2,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);own.bindFramebuffer(gl.FRAMEBUFFER,desk);own.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T2,t,0)
  own.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,o);own.bindFramebuffer(gl.FRAMEBUFFER,bound);own.deleteTexture(t);own.bindTexture(old?.g1?.cube?CUBE:T2,old)
  return o
 }
 // One complete picture for one level. Colours that are stored bent (sRGB) get
 // their small copies here, because WebGL 1 does not make them.
 function put(at,t,level,format,type,src,w,h,array){
  const [f,ty,bent]=formats(t.internal,format,type),pow=t.levels>1||[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].some(p=>t.want[p]===REPEAT||t.want[p]===MIRROR)
  const flip=!array&&typeof ImageBitmap!=='undefined'&&src instanceof ImageBitmap&&store[gl.UNPACK_FLIP_Y_WEBGL]
  let shut=false,flat=false
  if(!array&&level===0&&!(src instanceof HTMLCanvasElement)&&!(typeof HTMLVideoElement!=='undefined'&&src instanceof HTMLVideoElement)&&(bent&&(t.levels>1||!srgb)||pow&&(!pot(w)||!pot(h)))&&w<=4096&&h<=4096){src=raw(src,w,h);array=flat=true;if(format!==gl.RGBA){const n=new Uint8Array(w*h*3);for(let i=0,k=0;i<src.length;i+=4){n[k++]=src[i];n[k++]=src[i+1];n[k++]=src[i+2]}src=n}}
  const turned=store[gl.UNPACK_FLIP_Y_WEBGL],mixed=store[gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL]
  if(flat){own.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);own.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)}
  if(level===0){
   let W=w,H=h
   if(pow&&(!pot(w)||!pot(h))&&!depthy(f)&&!(array&&!src)){
    const most=own.getParameter(gl.MAX_TEXTURE_SIZE);W=Math.min(most,up(w));H=Math.min(most,up(h))
    if(array)src=type===C.HALF_FLOAT?null:stretch(src,w,h,W,H);else{src=drawn(src,W,H);shut=true}
   }
   t.w=W;t.h=H;w=W;h=H
  }
  if(bent&&!srgb&&src){
   if(!array){const c=src instanceof HTMLCanvasElement?src:drawn(src,w,h);src=new Uint8Array(c.getContext('2d').getImageData(0,0,w,h).data.buffer);array=true;format=gl.RGBA}
   const n=src.length/(w*h),o=new Uint8Array(src.length);for(let i=0;i<o.length;i++)o[i]=n===4&&i%4===3?src[i]:toLinear[src[i]];src=o
  }
  if(shut&&flip)own.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
  const align=own.getParameter(gl.UNPACK_ALIGNMENT);if(flat||array&&t.levels>1&&bent)own.pixelStorei(gl.UNPACK_ALIGNMENT,1)
  const send=(l,s,W,H)=>array?own.texImage2D(at,l,f,W,H,0,f,ty,s):own.texImage2D(at,l,f,f,ty,s)
  send(level,src,w,h)
  if(bent&&srgb&&level===0&&t.levels>1&&src){
   if(!array&&flip&&!shut)own.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
   for(let l=1,W=w,H=h,s=src;W>1||H>1;l++){
    if(array)s=halve(s,W,H);const a=Math.max(1,W>>1),b=Math.max(1,H>>1);if(!array)s=drawn(s,a,b);W=a;H=b;send(l,s,W,H)
   }
  }
  own.pixelStorei(gl.UNPACK_ALIGNMENT,align);if(flip||flat)own.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!turned);if(flat)own.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!mixed)
  t.made=true;if(level===0)settle(main(at),t)
 }
 const sizeOf=s=>[s.naturalWidth||s.videoWidth||s.displayWidth||s.width,s.naturalHeight||s.videoHeight||s.displayHeight||s.height]
 gl.texImage2D=(...a)=>{
  const b=holder(a[0]),source=a.length<9
  const [at,level,internal]=a,format=source?a[3]:a[6],type=source?a[4]:a[7],[w,h]=source?sizeOf(a[5]):[a[3],a[4]],data=source?a[5]:a[8]
  if(!b){const [f,ty]=formats(internal,format,type);return source?own.texImage2D(at,level,f,f,ty,data):own.texImage2D(at,level,f,w,h,0,f,ty,data)}
  const t=info(b);if(level===0)Object.assign(t,{W:w,H:h,internal,volume:0,levels:(t.want[gl.TEXTURE_MIN_FILTER]||0)>=9984?2:1})
  if(data)return put(at,t,level,format,type,data,w,h,!source)
  const [f,ty]=formats(internal,format,type);t.w=w;t.h=h;t.made=true
  own.texImage2D(at,level,f,w,h,0,f,ty,null);settle(main(at),t)
 }
 gl.texSubImage2D=(...a)=>{
  const b=holder(a[0]);if(!b)return
  const t=info(b),[at,level,x,y]=a,source=a.length<9,format=source?a[4]:a[6],type=source?a[5]:a[7];let data=source?a[6]:a[8]
  let [w,h]=source?sizeOf(data):[a[4],a[5]]
  if(!source&&data&&typeof data==='object'){ // a window cut out of a larger array
   const row=store[C.UNPACK_ROW_LENGTH]||w,sx=store[C.UNPACK_SKIP_PIXELS]||0,sy=store[C.UNPACK_SKIP_ROWS]||0
   if(row!==w||sx||sy){const f=shape(format),n=f===gl.RGBA||f===C.RGBA_INTEGER?4:f===gl.RGB?3:f===gl.LUMINANCE_ALPHA?2:1,o=new data.constructor(w*h*n);for(let j=0;j<h;j++)o.set(data.subarray(((sy+j)*row+sx)*n,((sy+j)*row+sx+w)*n),j*w*n);data=o}
  }
  if(x===0&&y===0&&w===Math.max(1,t.W>>level)&&h===Math.max(1,t.H>>level)&&(level===0||t.w===t.W))return put(at,t,level,format,type,data,w,h,!source)
  if(!t.made)make(main(at),t)
  if(t.w!==t.W||t.h!==t.H)return
  const [f,ty]=formats(t.internal,format,type)
  if(source)own.texSubImage2D(at,level,x,y,f,ty,data);else own.texSubImage2D(at,level,x,y,w,h,f,ty,data)
 }
 gl.copyTexSubImage2D=(target,...a)=>{const b=holder(target);if(b?.g1&&!b.g1.made&&b.g1.W)make(main(target),b.g1);own.copyTexSubImage2D(target,...a)}
 gl.generateMipmap=target=>{
  const b=units[unit],t=b&&info(b);if(target!==T2&&target!==CUBE||!t)return
  if((t.internal===C.SRGB8_ALPHA8||t.internal===C.SRGB8)&&srgb||!pot(t.w)||!pot(t.h)||t.volume)return
  own.generateMipmap(target)
 }
 // A block of noise becomes one flat sheet of its slices, each with a rim of
 // its neighbours so that reading between the points stays seamless.
 const COLS=8
 gl.texStorage3D=(target,_,internal,w,h,d)=>{const b=units[unit];if(b)Object.assign(info(b),{W:w,H:h,D:d,levels:1,internal,volume:d,made:false})}
 gl.texImage3D=(target,level,internal,w,h,d,_,format,type,data)=>{if(level)return;gl.texStorage3D(target,1,internal,w,h,d);gl.texSubImage3D(target,0,0,0,0,w,h,d,format,type,data)}
 gl.texSubImage3D=(target,level,x0,y0,z0,w,h,d,format,type,data)=>{
  const b=units[unit];if(level||!b)return
  const t=info(b),f=shape(format),n=f===gl.LUMINANCE?1:f===gl.LUMINANCE_ALPHA?2:4,rows=Math.ceil(d/COLS),e=w+2,W=COLS*e,H=rows*e
  if(!data||d<2){own.texImage2D(T2,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);t.w=t.h=1;return}
  const o=new data.constructor(W*H*n)
  for(let z=0;z<d;z++){const X=z%COLS*e,Y=Math.floor(z/COLS)*e
   for(let j=0;j<e;j++)for(let i=0,k=((Y+j)*W+X)*n;i<e;i++){const p=((z*h+(j-1+h)%h)*w+(i-1+w)%w)*n;for(let c=0;c<n;c++)o[k++]=data[p+c]}}
  own.pixelStorei(gl.UNPACK_ALIGNMENT,1);own.texImage2D(T2,0,f,W,H,0,f,typed(type,f),o)
  t.w=W;t.h=H;t.volume=d;t.rows=rows;t.made=true;settle(T2,t)
 }

 // Programs.
 let program=null
 gl.createShader=type=>{const s=own.createShader(type);s.g1v=type===gl.VERTEX_SHADER;return s}
 gl.shaderSource=(s,code)=>{const r=translate(code,s.g1v,has);s.g1s=r.sized;own.shaderSource(s,r.code)}
 gl.attachShader=(p,s)=>{p.g1??=new Map();for(const n of s.g1s||[])p.g1.set(n,null);own.attachShader(p,s)}
 gl.useProgram=p=>{program=p;own.useProgram(p)}
 gl.getUniformLocation=(p,name)=>{
  const loc=own.getUniformLocation(p,name)
  if(loc&&p.g1?.has(name)){const at=own.getUniformLocation(p,'g1z_'+name);if(at){const e=p.g1.get(name)||{unit:0,x:-1,y:-1,z:-1};e.at=at;p.g1.set(name,e);loc.g1=e}}
  return loc
 }
 gl.uniform1i=(loc,v)=>{if(loc?.g1)loc.g1.unit=v;own.uniform1i(loc,v)}
 function sizes(){
  if(!program?.g1?.size)return
  for(const e of program.g1.values()){
   const t=e&&units[e.unit]?.g1;if(!t)continue
   const x=t.volume?t.volume:t.w,y=t.volume?COLS:t.h,z=t.volume?t.rows:0
   if(e.x!==x||e.y!==y||e.z!==z){e.x=x;e.y=y;e.z=z;gl.uniform3f(e.at,x,y,z)}
  }
 }
 gl.drawArrays=(m,a,n)=>{sizes();own.drawArrays(m,a,n)}
 gl.drawElements=(m,n,t,a)=>{sizes();own.drawElements(m,n,t,a)}
 gl.drawArraysInstanced=(m,a,n,k)=>{sizes();inst.drawArraysInstancedANGLE(m,a,n,k)}
 gl.drawElementsInstanced=(m,n,t,a,k)=>{sizes();inst.drawElementsInstancedANGLE(m,n,t,a,k)}
 return gl.g1=gl
}
