import {build} from 'esbuild'
import fs from 'fs'
const base=fs.existsSync('../../88-0021.glb')?'../../':'../../output/'
const single='AVGEEK-88-0021.html'
const data=(p,mime)=>'data:'+mime+';base64,'+fs.readFileSync(base+p).toString('base64')
let js=fs.readFileSync('src/show.js','utf8').replace("'88-0021.glb'",'packedAirframe').replace("'studio.exr'",'packedEnvironment')
js+='\ndocument.querySelector("a[download]").href=packedAirframe; document.querySelector("a[download]").download="88-0021.glb";'
let b=await build({stdin:{contents:js,resolveDir:process.cwd()+'/src'},bundle:true,write:false,minify:true,target:'es2021'})
const files=Object.fromEntries(fs.readdirSync(base+'apron').map(n=>[n,data('apron/'+n,n.endsWith('.hdr')?'application/octet-stream':n.endsWith('.jpg')?'image/jpeg':'image/webp')]))
let code='const packedApron='+JSON.stringify(files)+';const packedAirframe="'+data('88-0021.glb','model/gltf-binary')+'",packedEnvironment="'+data('studio.exr','application/octet-stream')+'";'+b.outputFiles[0].text
let doc=fs.readFileSync('src/index.html','utf8').replace(/FONT\(([\w-]+)\/(.*?)\)/g,(_,name,b)=>'url(data:font/woff2;base64,'+fs.readFileSync('../node_modules/@fontsource/'+name+'/files/'+name+'-'+b+'.woff2').toString('base64')+')').replace(/<a href="karsilastirma.html".*?<\/a>/,'').replace('inceleme/ucak.jpg',data('inceleme/ucak.jpg','image/jpeg')).replace(/<a href="AVGEEK.*?download>.*?<\/a>/g,'').replace(/<a href="kaynaklar.txt".*?<\/a>/,'<details><summary>Kaynaklar ve lisanslar</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 Mono">'+fs.readFileSync(base+'kaynaklar.txt','utf8')+'\n'+fs.readFileSync('../node_modules/three/LICENSE','utf8')+'\n'+['barlow','barlow-condensed','ibm-plex-mono'].map(n=>fs.readFileSync('../node_modules/@fontsource/'+n+'/LICENSE','utf8')).join('\n')+'</pre></details>')
fs.writeFileSync(base+single,doc.replace('<script defer src="model.js"></script>',()=>'<script>'+code.replaceAll('</script','<\\/script')+'</script>'))

