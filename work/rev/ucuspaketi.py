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
html = re.sub(r'<a id="photos" [^>]*>Fotoğraflar</a>', '', html)
js = (out/'fly.js').read_text(encoding='utf-8')
assert 'packedFlight' in js and '</script' not in js.lower()
names = ['cami.bin','cephe.webp','cephem.webp','tanker.bin','tankerpit.bin','kartal.bin','hornet.bin','kaan.bin','a350.bin','a350pit.bin','a350pitA.webp','a350pitB.webp','b777.bin','b777pit.bin','b777pitA.webp','b777pitB.webp','yerli.bin','donanma.bin','kartalpit.bin','kartalpitA.webp','kartalpitB.webp','tankerpitA.webp','tankerpitB.webp','koltuk.bin','insan.bin','gemi.bin','tersane.bin','phantom.bin','chute.bin','teker.bin','hangar.bin','arsenal.bin','floor-jet.jpg','floor-phantom.jpg','jet.bin','aerial_asphalt_01.webp','asphalt_02.webp','cracked_concrete_02.webp','grass_ground.webp','land.png','telsiz.bin','mobile.bin','ground.bin','town.bin','atlas.jpg','relief.bin','cover.bin','homes.bin','ways.bin','mosques.bin','bolge.webp','tr-relief.bin','tr-cover.bin','tr-ports.bin','tr-city.bin','turkiye.webp']
data = {name:as64(out/'konya'/name) for name in names}
data['studio.exr']=as64(out/'studio.exr')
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
  const type=name.endsWith('.wav')?'audio/wav':name.endsWith('.png')?'image/png':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.webp')?'image/webp':name.endsWith('.glb')?'model/gltf-binary':'application/octet-stream'
  packedFlight[name]=URL.createObjectURL(new Blob(chunks,{type}))
  delete files[name]
 }
})("""+json.dumps(data,separators=(',',':'))+""");
document.currentScript.remove()
</script>"""
html = html.replace('inceleme/hangar.jpg','data:image/jpeg;base64,'+as64(out/'inceleme/hangar.jpg'))
html = html.replace('href="hangar.html"','href=""').replace('← HANGAR','↻ BAŞA DÖN').replace('Hangara dön','Yeniden dene')
html,n = re.subn(r'<script defer src="fly\.js[^"]*"></script>',lambda m:loader+'<script>'+js+'\n</script>',html)
assert n==1 and 'src="fly.js' not in html and 'href="hangar.html"' not in html
guide = """AVGEEK • F-16C SOLOTÜRK / F-4E Phantom II / F-22A Raptor / Eurofighter Typhoon
Hangarda oklarla uçak seç. Uç ile haritayı aç.
Adana, Gazipaşa Alanya ve Konya • 5 meydan

ZIP dosyasını bir klasöre çıkar. AVGEEK-Ucus.html dosyasını güncel Chrome
veya Edge ile aç. WebGL 2 ve donanım hızlandırması gerekir. Sunucu, hesap,
kurulum veya internet gerekmez. Bu dosya Serbest Uçuş içindir.
Story Mode takım savaşı ve çok oyunculu için hesap servisi açık web sürümünü kullan.

İncirlik LTAG       05 / 23        3.048 × 45 m
Şakirpaşa LTAF      05 / 23        2.750 × 45 m
Çukurova LTDB       03L / 21R      3.500 × 45 m
                    03R / 21L      3.500 × 60 m
Gazipaşa LTFG       08 / 26        haritada seçilir
Konya LTAN          01 / 19        askerî ve sivil pist

Haritada meydan adına dokun. Pist yönünü seç, ardından Kalkış düğmesine
bas. İstersen başka bir pist seçip Varış ile hedef ekle.
• Direkt kalkış ile motor açık ve pist başında başlarsın.
• Apron + taksi ile motor kapalı, park freni çekili başlarsın.
• Yalnızca varış seçersen son yaklaşmada, pistten 4,5 km önce başlarsın.

Aprondan başlarken paneldeki adımları izle. Akü ve yakıtı aç, marşa bas.
Motor devri %20'ye ulaşınca rölantiye al. Devir sabitlenince park frenini
bırak. Bunlar basitleştirilmiş oyun adımlarıdır. Turkuaz okları izle veya
Otomatik taksi düğmesine bas. Otomatik taksi piste hizalanınca durur.
Q/E veya sol çubukla yön ver, W/S ile gazı ayarla, boşlukla fren yap.
Manuel takside 10–20 kt aralığında kal. Pistte oklar kaybolduğunda kalk.
V veya N ile haritayı aç. Uçuş durur, yeni bir varış seçebilirsin.
Apron + taksi seçiliyken Taksi rotası ile pisti ve apronu yakından gör.
Haritayı sürükle, tekerlek veya + / − düğmeleri ile ölçeği değiştir.

Tarayıcı izin verirse her 5 simülasyon saniyesinde ve duraklatırken son
uçuş bu tarayıcıya kaydedilir. Yeniden açtığında “Kayda dön” düğmesini
kullan. Yeni uçuş eski kaydın üzerine yazılır. Önizleme ile çevrimdışı
dosyanın kayıtları ayrıdır. Gizli oturum, tarayıcı verilerinin silinmesi
veya HTML dosyasının taşınması kayıt erişimini etkileyebilir.

Yaklaşmada soldaki dört ışıktan ikisi beyaz ve ikisi kırmızıysa yaklaşık
üç derecelik süzülüş hattındasın. Daha çok kırmızı hattın altında,
daha çok beyaz hattın üstünde olduğunu gösterir.

Başlangıçta Ayarlar → Tuş düzeni veya duraklatınca Tuşlar ile PC tuşlarını
değiştirebilirsin. Bir işlev seçip yeni tuşa bas, ardından Kaydet'i seç.
Çakışan tuşlar yer değiştirir. Varsayılanlar ve Kaydet ile geri alabilirsin.
Depolama izni olmayan tarayıcılarda değişiklikler yalnızca o sekmede kalır.
Renk düzenleme, uçuş ve hangar görüntüsüne uygulanır. Eski renkler için %0 seç.
Ortam gölgesi (AO) ayarını sıfıra indirerek ek gölgelendirmeyi kapatabilirsin.
Ayarlar menüsünde çözünürlük, gölge, yansıma, görüş mesafesi, ses, titreşim ve kumanda hassasiyeti bulunur.
Görüntü ayarları Akıcı, Dengeli ve Net. Takılma olursa Akıcı'yı seç.

Varsayılan tuşlar
Yön tuşlarıyla uç. Aşağı ok burnu kaldırır, yukarı ok indirir.
W ve S gazı ayarlar. Shift tam gaz, X rölanti. Q ve E yön dümenidir.
1 takip, 2 kokpit, 3 pist kenarı, 4 sinematik. H arayüzü, M sesi değiştirir.
Kokpitte etrafa bakmak için görüntüyü sürükle. Tekerlekle veya iki parmakla yakınlaştır.
Bakışı sıfırlamak için tekrar 2 tuşuna bas veya Kokpit düğmesine dokun.
Lövye sağda ve gaz kolu solda. Panel anahtarları görsel amaçlıdır.
Telefonlarda kayıtlı tercihin yoksa Akıcı açılır. Bu mod yük altında çözünürlüğü kendisi ayarlar.\nEsc ile duraklat. R geçerli başlangıca döner.

Pistten kalkışta Shift ile tam gaz ver. 140 kt'de aşağı oka bas.
Havalanınca oku bırak ve G ile iniş takımını topla.
Yaklaşmada ilk denemede kumandayı ortada tut. Tekerlekler piste değince
X ile gazı kes, P ile paraşütü aç ve durana kadar boşluk tuşuna bas.
Haritada Yük menüsünü açıp Örnek yük ve Eğitim uçuşu seç. Kamera yüklediysen havada Kızılötesi kamera ile görüntüyü aç. Kamera uçakla ilerler. İstersen Kilitle ile nokta takibini aç. Yükü menüden seç. IR ile rengi değiştir. Hasar kalmaz. Normal uçuşta ikmal için apronda dur.
T veya Duman düğmesi iki kanat ucundaki gösteri dumanını açar ve kapatır.
Telsiz mesajları uçuşa göre otomatik oynar. Ayarlarda Telsiz sesi seviyesini değiştir.
M tüm sesi kapatır. Telsiz ve izinler tek uçaklı oyun için temsili konuşmalardır.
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
    for name in ['chartlines','air','towns','schools','traffic','bridges','groves','lanes']:
        z.write(here/'src'/(name+'.json'),'veri/'+name+'.json')
    z.write(out/'konya'/'land.png','veri/land.png')
    z.write(out/'konya'/'town.bin','veri/town.bin')
    for package in ['three','@fontsource/montserrat','@fontsource/ibm-plex-mono']:
        z.write(modules/package/'LICENSE','lisanslar/'+package.split('/')[-1]+'.txt')
with ZipFile(tmp) as z:
    assert z.testzip() is None and z.read('AVGEEK-Ucus.html')==html.encode('utf-8')
os.replace(tmp,archive)
print(archive, archive.stat().st_size, hashlib.sha256(archive.read_bytes()).hexdigest())
