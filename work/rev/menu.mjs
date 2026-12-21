import fs from 'node:fs'
const out=fs.existsSync('../../konya/jet.glb')?'../../':'../../output/'
const styled=name=>fs.readFileSync('src/'+name+'.html','utf8').replace(/FONT\(([\w-]+)\/(.*?)\)/g,(_,name,b)=>'url(data:font/woff2;base64,'+fs.readFileSync('../node_modules/@fontsource/'+name+'/files/'+name+'-'+b+'.woff2').toString('base64')+')')
let model=styled('index').replace(/<div class="brand">.*?<\/div>/,'<a href="hangar.html" style="padding:0 12px;color:white;font:12px Mono;letter-spacing:1px;border-radius:1px">← HANGAR</a>').replace('</body>',`<script>if(location.hash==='#kumandalar'){const openPanel=()=>{if(window.ready)document.getElementById('surfaces').click();else if(document.getElementById('loading').textContent.indexOf('yüklenemedi')<0)setTimeout(openPanel,120)};openPanel()}</script></body>`)
fs.writeFileSync(out+'model.html',model)
fs.writeFileSync(out+'karsilastirma.html',styled('compare').replace('href="./"','href="hangar.html"').replace('3B incelemeye dön','← Hangara dön'))
fs.writeFileSync(out+'hangar.html',styled('hangar'))
