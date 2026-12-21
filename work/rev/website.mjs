import {build} from 'esbuild'
import fs from 'node:fs'
const out=fs.existsSync('../../konya/jet.glb')?'../../':'../../output/'
await build({entryPoints:['src/show.js'],bundle:true,minify:true,target:'es2021',outfile:out+'model.js'})
await import('./menu.mjs')
