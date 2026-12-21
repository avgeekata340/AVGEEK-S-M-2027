"""Hangar bağlantılarını yerel dosyalara bağla. Uçak ve motor kodunu değiştirme."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import re
out=Path('../..') if Path('../../hangar.html').exists() else Path('../../output')
model=(out/'model.html').read_text()
offline=(out/'AVGEEK-88-0021.html').read_text()
nav=model.split('<header>',1)[1].split('<div class="row">',1)[0].replace('href="hangar.html"','href="index.html"')
hook=model.split('<script defer src="model.js"></script>',1)[-1].split('</body>')[0]
offline=offline[:offline.index('<header>')+8]+nav+offline[offline.index('<div class="row">'):]
offline=offline.replace('</body></html>',hook+'</body></html>')
index=(out/'hangar.html').read_text()
index=re.sub(r'<a [^>]*href="(?:ucus.html|AVGEEK-Ucus.zip)".*?</a>','',index)
index=re.sub('<a href="AVGEEK-88-0021.html".*?</a>','',index)
compare=(out/'karsilastirma.html').read_text().replace('href="hangar.html"','href="index.html"')
with ZipFile(out/'Hangar.zip','w',ZIP_DEFLATED,compresslevel=3) as z:
 z.writestr('index.html',index)
 z.writestr('model.html',offline)
 z.writestr('karsilastirma.html',compare)
 for file in ['kaynaklar.txt','88-0021.glb','AVGEEK-kaynak.zip','AVGEEK-88-0021.blend']:
  z.write(out/file,file)
 for name in ['14-kumanda','ucak','hangar','hangarFront','22-profil','fairford-88-0021','alt-kanat-foto','12-flaperon','yuva-foto','23-yuva','imza','25-imza','amblem','26-amblem','soloturk-parasut','17-fren-parasutu','f16-nellis','20-mor']:
  file='inceleme/'+name+'.jpg'
  z.write(out/file,file)
 z.writestr('BASLA.txt','Klasörün tamamını çıkart. Ardından index.html dosyasını tarayıcıda aç. 3B inceleme için WebGL 2 gerekir.\n')
print('Hangar.zip', (out/'Hangar.zip').stat().st_size)
