import fs from 'node:fs'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
const out=fs.existsSync('../../konya/jet.glb')?'../../':'../../output/'
const source=fs.readFileSync('src/fly.html','utf8').replace(/FONT\(([\w-]+)\/(.*?)\)/g,(_,name,b)=>'url(data:font/woff2;base64,'+fs.readFileSync('../node_modules/@fontsource/'+name+'/files/'+name+'-'+b+'.woff2').toString('base64')+')')
const {outputFiles:[js]}=await build({entryPoints:['src/fly.js'],bundle:true,minify:true,target:'es2021',write:false})
const id=createHash('sha256').update(js.contents).update(source).digest('hex').slice(0,12)
fs.writeFileSync(out+'fly.js',js.contents)
fs.writeFileSync(out+'ucus.html',source.replace('src="fly.js"','src="fly.js?v='+id+'"'))
console.log('Uçuş sürümü',id)
