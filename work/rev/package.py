from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import os, json
out=Path('../../output')
with ZipFile(out/'AVGEEK-kaynak.zip','w',ZIP_DEFLATED,compresslevel=6) as z:
 for f in ['model.py','uv_bake.py','render.py','export.py','audit.py','website.mjs','offline.mjs','testing.py','inspection.py','menu.mjs','src/hangar.html','menu-camera.py','menuqa.py','menuflow.py','menuzip.py','package.py','src/show.js','src/nozzle.js','src/apron.js','src/surfaces.js','src/plume.js','src/index.html','src/compare.html','compareqa.py']:
  z.write(f,'work/rev/'+f)
 for f in Path('texture').glob('*.png'):
  if f.stem not in ('govde_arka','uzanti'):z.write(f,'work/rev/'+str(f))
 for f in ['rf0d.jpg','rf51.jpg','rf5f.jpg','ref1.jpg','ref2.jpg','package-lock.json','package.json']:
  z.write('../'+f,'work/'+f)
 for f in ['studio.exr','kaynaklar.txt','inceleme/ucak.jpg','inceleme/f110.jpg','inceleme/f16-nellis.jpg']:
  z.write(out/f,'output/'+f)
 for material in (out/'apron').glob('*'):z.write(material,'output/apron/'+material.name)
 for asset in ['14-kumanda','hangar','hangarFront','22-profil','fairford-88-0021','alt-kanat-foto','12-flaperon','yuva-foto','23-yuva','imza','25-imza','amblem','26-amblem','soloturk-parasut','17-fren-parasutu','20-mor']:
  z.write(out/'inceleme'/(asset+'.jpg'),'output/inceleme/'+asset+'.jpg')
 for font in ['barlow','barlow-condensed','ibm-plex-mono','montserrat']:
  z.write('../node_modules/@fontsource/'+font+'/LICENSE','Lisanslar/'+font+'.txt')
 z.write('../node_modules/three/LICENSE','Lisanslar/three.txt')
 z.write(out/'kaynaklar.txt','KAYNAKLAR.txt')
 z.writestr('OKU.txt',"""AVGEEK   /   SOLOTÜRK F-16C 88-0021

HANGAR
Ana menü index.html üzerinden açılır. Fotoğraflar, kumandalar ve
3B inceleme ayrı ayrı erişilebilir. Sağ ve sol oklar görselleri değiştirir.

UÇAK İNCELEMESİ
Tarayıcıda açılan bağımsız HTML dosyası ayrı bir indirmedir.
Bu arşiv kaynakları ve fotoğraf temelli PNG haritalarını içerir.
Blender projesi ayrıca mevcuttur. Tuşlar 1–6 ile kamera seçilir.
A ile art yakıcı, boşluk ile otomatik dönüş açılır. Art yakıcının
gücü ekranda ayarlanabilir. P fren paraşütünü açar ve sıfırlar.
G ile apron ve stüdyo arasında geçiş yapılır. V kumanda panelini açar. B hava frenini, F flaperonları hareket ettirir.
Kumanda panelindeki İniş düğmesi örnek bir konum seçer. Dene düğmesi
tüm kumanda yüzeylerini sırayla hareket ettirir. Blender zaman çizgisinde
1. kare nötr, 75. kare hava frenleri açık, 97. kare paraşüt açık haldedir.
Paraşüt 91-0011 fotoğrafından uyarlanmıştır. Konumlar ve süreler temsilidir.
Simülatör uçuşu bu incelemeye dahil değildir.

TEKRAR ÜRETME
Blender 4.3.2, Node.js 22 veya 24 ve Three.js 0.180 kullanıldı.
Komutları arşivi açtığın konumda bir POSIX kabuğunda çalıştır.
Üretim hazır PNG dokularını kullanır. Blender'ın varsayılan stüdyo
görseli için output/studio.exr arşive dahildir.

cd work
npm ci
cd rev
SAVE=1 RENDER=0 SHOT=ucak WIDTH=2048 SAMPLES=72 blender -b --factory-startup --python-exit-code 1 -P render.py
blender -b --factory-startup --python-exit-code 1 -P export.py
cp plane.glb ../../output/88-0021.glb
blender -b ../../output/AVGEEK-88-0021.blend --python-exit-code 1 -P audit.py
node website.mjs
node offline.mjs
python3 -m http.server 3000 --bind 127.0.0.1 --directory ../../output

PNG EŞLEME
Kaynak fotoğraflar bir üst dizindedir. uv_bake.py doku adalarını
fotoğraflardaki karşılıklarına göre örnekler. UV haritalarını baştan
üretmek için NumPy ve OpenCV kurulu Python ile work/rev içinden
python3 uv_bake.py komutunu kullan. Yeni bir fotoğrafın eşleme
noktaları aynı olmayacağı için görüntüyü değiştirirken kalibrasyonu da
yenile. Doku sınırlarının dışında kalan uzatılmış kenarlar UV taşma payıdır.

GÖRSELLER
Renderlar Blender Cycles ile alındı. Önizlemelerde Intel Open Image
Denoise kullanıldı. Alev, WebGL içinde hacimsel bir görüntü efektidir.
Blender ve GLB dosyaları 11 hareketli kumanda yüzeyi ve paraşüt animasyonu içerir.
Kaynak fotoğraflar ve ayrıntılı lisans bilgileri KAYNAKLAR.txt dosyasındadır.
""")
print('Source archive ready', (out/'AVGEEK-kaynak.zip').stat().st_size)

