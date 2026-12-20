"""Çalışan web sürümünü tek HTML dosyasına paketle. Yerel sunucu gerekmez."""
from pathlib import Path
from base64 import b64encode
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib, re, json, os
here = Path(__file__).resolve().parent
root = here.parents[1]
out = root if (root/'konya/jet.glb').is_file() else root/'output'
modules = here.parent/'node_modules'
def as64(file):
    return b64encode(file.read_bytes()).decode('ascii')
html = (out/'ucus.html').read_text(encoding='utf-8')
js = (out/'fly.js').read_text(encoding='utf-8')
assert 'packedFlight' in js and '</script' not in js.lower()
names = ['jet.glb','sky.hdr','sky.webp','aerial_asphalt_01.webp','asphalt_02.webp','cracked_concrete_02.webp','grass_ground.webp']
data = {name:as64(out/'konya'/name) for name in names}
loader = """<script>
globalThis.packedFlight = {};
(function (files) {
 for(const name in files) {
  const b64=files[name], chunks=[]
  for(let n=0;n<b64.length;n+=262144){
   const s=atob(b64.slice(n,n+262144)), a=new Uint8Array(s.length)
   for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i)
   chunks.push(a)
  }
  const type=name.endsWith('.webp')?'image/webp':name.endsWith('.glb')?'model/gltf-binary':'application/octet-stream'
  packedFlight[name]=URL.createObjectURL(new Blob(chunks,{type}))
  delete files[name]
 }
})("""+json.dumps(data,separators=(',',':'))+""");
document.currentScript.remove()
</script>"""
html = html.replace('inceleme/hangar.jpg','data:image/jpeg;base64,'+as64(out/'inceleme/hangar.jpg'))
html = html.replace('href="./"','href=""').replace('← HANGAR','↻ BAŞA DÖN').replace('Hangara dön','Yeniden dene')
html,n = re.subn(r'<script defer src="fly\.js[^"]*"></script>',lambda m:loader+'<script>'+js+'\n</script>',html)
assert n==1 and 'src="fly.js' not in html and 'href="./"' not in html
guide = """AVGEEK • F-16C SOLOTÜRK 88-0021
Bozkır ve Gölova uçuş denemesi

ZIP dosyasını bir klasöre çıkar. AVGEEK-Ucus.html dosyasını güncel Chrome
veya Edge ile aç. WebGL 2 ve donanım hızlandırması gerekir. Sunucu, hesap,
kurulum veya internet gerekmez. Uçuşun tüm varlıkları HTML dosyasının içinde.

İlk deneme için Havada seçeneğini seçip Uçuşa başla düğmesine bas.
Bozkır 36/18 pisti 3.200 m, Gölova 36L/18R 3.400 m, 36R/18L 3.000 m.
Bozkır 36'dan kalkıp kuzeye uçarak Gölova 36R'ye ulaşabilirsin.
Pist başı seçimi kalkış, havada başlangıç ve yaklaşma için geçerlidir.
Uçuş sırasında N veya soldaki hedef düğmesi yön gösterilen pisti değiştirir.
Yaklaşmada soldaki dört ışıktan ikisi beyaz ve ikisi kırmızıysa yaklaşık
üç derecelik süzülüş hattındasın. Daha çok kırmızı hattın altında,
daha çok beyaz hattın üstünde olduğunu gösterir.

Başlangıçta veya Esc ile duraklatınca Ayarlar düğmesinden PC tuşlarını
değiştirebilirsin. Bir işlev seçip yeni tuşa bas, ardından Kaydet'i seç.
Çakışan tuşlar yer değiştirir. Varsayılanlar ve Kaydet ile geri alabilirsin.
Depolama izni olmayan tarayıcılarda değişiklikler yalnızca o sekmede kalır.
Görüntü ayarları Akıcı, Dengeli ve Net. Takılma olursa Akıcı'yı seç.

Varsayılan tuşlar
Yön tuşlarıyla uç. Aşağı ok burnu kaldırır, yukarı ok indirir.
W ve S gazı ayarlar. Shift tam gaz, X rölanti. Q ve E yön dümenidir.
1 takip, 2 HUD, 3 pist kenarı, 4 sinematik. H arayüzü, M sesi değiştirir.
Esc ile duraklat. R geçerli başlangıca döner.

Pistten kalkışta Shift ile tam gaz ver. 140 kt'de aşağı oka bas.
Havalanınca oku bırak ve G ile iniş takımını topla.
Yaklaşmada ilk denemede kumandayı ortada tut. Tekerlekler piste değince
X ile gazı kes, P ile paraşütü aç ve durana kadar boşluk tuşuna bas.
B hava frenini açar veya kapatır. Simülasyon eğitim amaçlı değildir.

Telefon için web sürümünü yatay kullan. Sol kol kumanda, sağ sürgü gaz.
Bazı telefonların dosya görüntüleyicileri yerel HTML oyunu çalıştırmaz.
"""
archive=out/'AVGEEK-Ucus.zip'
tmp=here/'ucus-yeni.zip'
with ZipFile(tmp,'w',ZIP_DEFLATED,compresslevel=5) as z:
    z.writestr('AVGEEK-Ucus.html',html)
    z.writestr('BASLA.txt',guide)
    z.write(out/'kaynaklar.txt','kaynaklar.txt')
    for package in ['three','@fontsource/montserrat','@fontsource/ibm-plex-mono']:
        z.write(modules/package/'LICENSE','lisanslar/'+package.split('/')[-1]+'.txt')
with ZipFile(tmp) as z:
    assert z.testzip() is None and z.read('AVGEEK-Ucus.html')==html.encode('utf-8')
os.replace(tmp,archive)
print(archive, archive.stat().st_size, hashlib.sha256(archive.read_bytes()).hexdigest())
