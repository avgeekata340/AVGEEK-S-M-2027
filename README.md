# AvGeek Sim 2027 · V18

## Tüm Türkiye

80 havalimanı, 198 pist yönü ve her biri için Türkçe telsiz. Arazi ve orman/tarla/şehir dağılımı ülke genelindedir; Adana–Konya–Gazipaşa bölgesi eski ayrıntısıyla durur. Haritada meydana dokun veya "Havalimanı seç" listesini kullan. Veriler `work/maps/turkiye.py` ve `work/maps/meydan.py` ile üretilir (OurAirports, Overture Maps, ESA WorldCover 2021 CC BY 4.0, Terrarium). Sunucuya `konya/` klasörünün yeni dosyalarını da yükle: `tr-relief.bin`, `tr-cover.bin`, `tr-ports.bin`, `tr-city.bin`, `turkiye.webp`, `telsiz.bin`. Her meydanın haritadaki gerçek taksi yollarından geçen kendi güzergâhları `work/maps/taksi.py` ile hesaplanır (`meydan.py` sonrasında çalıştır); telsiz frekansları `work/maps/frekans.py` içindedir (OurAirports ve açık kaynaklar; resmî AIP değildir). Şehirlerin gerçek gökdelen, stadyum, büyük cami, AVM ve Boğaz köprüleri `work/maps/sehir.py` ile `tr-city.bin` dosyasına yazılır (Overture Maps).

## V18 · Büyük harita, gece ve gündüz, çok oyunculu

- **Harita:** Adana'dan Gazipaşa Alanya Havalimanı'na, Konya 3. Ana Jet Üssü'ne ve Konya Havalimanı'na kadar kesintisiz. Yükseklik, arazi örtüsü, yol ve binalar açık veriden işlenir, uydu fotoğrafı kullanılmaz. Güneyde deniz, diğer yönlerde arazi devam eder.
- **Telsiz:** Kule, yaklaşma ve kontrol arasında frekans değişimi ve radar devri. Sayılar doğal okunur. Adana Yaklaşma, Konya Yaklaşma, Antalya Yaklaşma ve bazı kule frekansları oyuna özel değerlerdir. Gerçek seyrüseferde kullanılmaz.
- **Gece ve gündüz:** 1 gerçek saniye 1 oyun dakikasıdır. Haritanın üstündeki saatten istediğin saati seç, uçarken de haritayı açıp değiştir. “Gerçek zaman” ve “Sabit saat” seçenekleri de var.
- **Çok oyunculu:** Haritada **Çok oyunculu** düğmesi. AVGEEK Games hesabı şarttır. Herkesle veya yalnız grubunla uç. Arkadaşının nickini yaz, oyundaysa istek gider. Bomba ve füze aktif değilken kimse seni vuramaz, sen de ateş edemezsin. Füze havadaki uçağı, bomba yerdeki uçağı vurur.
- **Bomba:** Her irtifadan bırakılır. Hedefi kilitleyince düğmede kalan süre uçağın o anki yerine göre sayılır, ışık yeşil olunca bırak.
- **Klavye:** W yukarı, S aşağı, A ve D dönüş, Q ve E ruder, yukarı ok gaz artırır, aşağı ok gaz azaltır.

### Hostinge yükleme (www.avgeek.com.tr/Game)

1. Depodaki şu dosya ve klasörleri `Game` klasörüne yükle: `index.html`, `ucus.html`, `fly.js`, `galeri.html`, `studio.exr`, `konya/`, `inceleme/`, `apron/`, `api/`.
2. PHP 7.2 veya üstü ve SQLite yeterlidir, ayar gerekmez. Hesaplar mümkünse web klasörünün dışındaki `avgeek-veri` klasöründe saklanır.
3. Hostingde SQLite kapalıysa `api/ayar.ornek.php` dosyasını `api/ayar.php` adıyla kopyala ve MySQL bilgilerini yaz.
4. Güncelleme yüklerken `avgeek-veri` klasörünü ve `api/veri` klasörünü silme. Hesaplar oradadır.
5. Kontrol: tarayıcıda `Game/api/oyun.php?op=durum` adresini iki kez aç. `surum` 3 olmalı, `kutu` değişmemeli, `kayitli_oyuncu` azalmamalı.
6. Cihaz testi (PS5 gibi): `test.html` dosyasını da yükle ve o cihazda `Game/test.html` adresini aç.
5. Site HTTPS ile açılmalı. Node.js hosting için `node story-server.mjs` aynı adresleri sunar.

Test: `node work/rev/games-test.mjs` iki sunucuyu da `/Game/` altında dener.

## V17 · Canlı hangar ve yenilenen Phantom

- **Hangar gerçek zamanlı 3B.** Uçağı sürükleyerek döndür. Tekerlek veya iki parmakla işaret ettiğin yere yakınlaş. Çift tıkla başlangıç açısına dön. Klavyede sağ ve sol oklar uçağı değiştirir, yukarı ve aşağı oklar yakınlaşıp uzaklaşır.
- **Mühimmat uçağın çevresinde**, her parça kendi arabasında durur. F-16 çevresinde AIM-120, AIM-9, AGM-88, AGM-65, GBU-12, GBU-38, Mk-82 ve yakıt deposu vardır. Phantom çevresinde AIM-7, AIM-9, AGM-65, GBU-12, Mk-82 ve yakıt deposu vardır. Phantom'un altında üç siyah depo asılıdır, dıştaki ikisinde 50. YIL yazar. Hangar düzeni görseldir, uçuştaki Yük menüsünü değiştirmez.
- **Phantom boyası fotoğraftan.** Sağ kuyruktaki Atatürk portresi, “K. Atatürk” imzası ve 50. YIL yazısı ile sol kuyruktaki panter gerçek uçağın fotoğraflarından çıkarıldı. Boya, 4096 piksellik tek dokuda metre ölçüsüyle yerleşir. 
- Dikey kuyruk, kanopi ve hava alığı gerçek F-4E fotoğraflarına göre yeniden orantılandı. Dikey kuyruğun ön ve arka kenarları pürüzsüz profilden oluşur. Yatay kuyruklar büyüdü. Art yakıcı alevi yatay kuyrukların altından geçer.

## V15 · Dış kanopi

F-4E dış görünümünde saydam cam, açık çerçeve kemerleri ve iki koltuk bulunur. Kokpit kamerasının görünümü aynı kaldı.

## V14 · Phantom ayrıntıları

Sağ kuyrukta stilize Atatürk portresi ve “İstikbal Göklerdedir”, sol kuyrukta panter ve “Phantom Phorever” bulunur. Kokpitte dört analog uçuş göstergesi, çift devir saati, orta lövye, iki gaz kolu ve yenilenen konsollar bulunur. Kumanda etiketleri ve portreler görsel yorumdur. Blender modelini yeniden üretmek için DejaVu Sans Condensed Bold gerekir.

## V13 · İki uçaklı hangar

Hangarda oklara dokun veya klavyenin sağ ve sol ok tuşlarını kullan. **Uç** ile haritaya geç. Uçak seçimin ve Serbest Uçuş kayıtların bu tarayıcıda tutulur. İki uçağın kayıtları ayrıdır. Story Mode'da çok oyunculu hesabın kullanılır.

- **F-16C SOLOTÜRK** 88-0021 ve **F-4E Phantom II** 77-0303 seçilebilir. Haritada veya duraklatma menüsünde **Hangar** ile geri dön.
- **Test uçuşu** Phantom ile İncirlik 05 yaklaşmasını başlatır. Başka bir meydan için haritadan kalkış ya da varış seç.
- **Apron + taksi** seçilince ekrandaki başlatma sırasının son adımı park frenini bırakır. Phantom durduğunda **Park freni** düğmesi tekrar görünür. **Fren** veya boşluk tekerlek frenini, **Hava freni** veya B hava frenini çalıştırır. Yerde hareket halindeyken ve gaz düşükken **Paraşüt** veya P fren paraşütünü açar. Bir daha basarsan ayrılır.
- **Yük seç** menüsünde iki uçağın ayrı katalogları vardır. Phantom kataloğu farklı dönem ve varyantların adlarını oyun içinde bir araya getirir. Kütle, denge ve uyumluluk kurgu oyun değerleridir. Gerçek bir uçağın kullanım kılavuzu değildir.
- Hangar ve uçuş gerçek zamanlı 3B çizilir. F-4E özgün bir görsel yorumdur. Kokpit, çift motor sesi ve uçuş davranışı oyun için uyarlanmıştır. Telsiz 77-0303 için kayıtlı rakam kliplerini birleştirir.

Model kaynağı `work/rev/F4E.blend`. Boya için `python3 work/rev/phantom_paint.py` (numpy, Pillow), model için `blender -b -P work/rev/phantom.py` çalıştır. Mühimmat `work/rev/arsenal.py`, hangar ve zemin ışığı `work/rev/hangar.py` ile üretilir. Sıra budur, Blender 4.3 gerekir. Ardından `work` dizininde `npm test`, `npm run build` ve `npm run offline` çalıştır.

## V12 · Kamera göstergesi

İki modda da bomba seçiliyken ışık ve düğme aynı kontrolü kullanır. Uzakta, yanda veya arkada kalan bir noktaya kamerayı çevirmek tek başına yeterli değildir. Kırmızı ışıkta yük tüketilmez. Kamera kilitliyken uçak ilerledikçe ışık değişir. Ortadaki iki kısa çizgi uçağın yatışını, dıştaki çentikler yatay referansı gösterir. Kurallar oyuna özeldir ve gerçek mühimmat davranışını modellemez.

## Story Mode · Takım savaşı

Bire birden dörde dört savaşa kadar kendi senaryonu kur: pilotlar, rakip rütbesi, uçaklar, füzeler ve havalimanları. Sekiz hazır senaryo hiç uğraşmadan başlar, istersen değiştirirsin. İki takıma da tank ve hava savunma eklenir, arkadaşın nickiyle kendi uçağında katılır. Çok oyunculu hesabınla girilir, puan ve rütbe hesapta kalır. [Oyun ve sunucu kılavuzu](STORY.md).

## Kamera ve yük menüsü

- Ortala yanındaki nokta seçili bomba bırakılabiliyorsa yeşil, diğer durumlarda kırmızıdır.
- Takip görünümü uçağın önüne ve aşağı bakar. Uçak ilerlerken arazi akar. Sürükleme bakış açısını değiştirir. Kilitle ile nokta takibi açılır. Kilidi aç, yakınlaştırmayı koruyarak ileri takibe döner. Ortala, yakınlaştırmayı da sıfırlar.
- Kartlardaki kg değerleri oyuna özeldir. Seçili yuvaya takılacak yükün denge sonucu kart üzerinde önceden gösterilir. Her 150 kg, yuvanın merkezden uzaklığı kadar denge puanı getirir.

Haritadan Yük menüsünü aç. Yuva seçip katalogdan ekle veya Örnek yük düğmesini kullan. Yedi yuvada toplam 14 puan ve ±5 denge sınırı var. Yükü kaydet normal haritaya döner. Eğitim uçuşu ise ayrı bir sahada havada başlar: bomba daireleri, sahte havaalanı, konteyner köyü, çarpışan tanklar, konvoy ve hava savunma. Vurulan hedef yenilenir, sana gelen füze hasar vermez, yükün bitince yenisi takılır. Haritadaki **Eğitim ve görevler** ekranından da açılır.

- Uçuşta mühimmat menüsünden türü seç. Seçilen yükün adıyla görünen düğme bir adet tüketir. Sabit top altı seriyle sınırlı. Görsel efekt kalıcı hasar bırakmaz. Eğitimde tekrar başlatmak stoğu yeniler.
- Normal uçuşta ve eğitimde Kızılötesi kamera yükü ön gövdeye hareketli bir sensör ekler. Havada Kızılötesi kamera düğmesiyle görüntüyü aç. Görüntüye dokunarak veya sürükleyerek bir nokta seç. Ortala yeni bir bakış noktası belirler. IR ile filtreli ve renkli görüntü arasında geçiş yap. İki parmak, tekerlek veya +/− düğmeleriyle 1–160× yakınlaştır.
- Yük kullanımı kameradan ayrıdır. Kamera seçilen modda kalır. Bomba efektleri yaklaşık 10 saniye sürer. İlk alevin ardından duman yükselip dağılır. Şehir ve arazi değişmez. Apronda durunca ikmal açılır.
- Serbest Uçuşta hava-hava seçenekleri pasif. Tank yakıtı değiştirmez. Modeller temsili, puanlar ve efektler oyuna özeldir. Katalog gerçek envanter veya teknik uyumluluk kaynağı değildir.

## V3 güncellemesi

- T tuşu veya Duman düğmesi iki kanat ucundaki gösteri dumanını açar ve kapatır. Motor çalışırken kullanılır. Kapatınca önceki iz rüzgârla dağılır.
- Pilot ve kule konuşmaları uçuş aşamasına göre otomatik çalınır. Altyazılar seçilen meydanı, pist yönünü ve tescili gösterir. M tüm sesleri, Ayarlar menüsündeki Telsiz sesi yalnızca konuşmaları kontrol eder.
- Motor izni, taksi, hizalanma, kalkış, yaklaşma, iniş, pas geçiş ve pistten çıkış konuşmaları tek uçaklı gösteri simülasyonu için sadeleştirilmiştir. Oyuncu kumandaları ve gazı yönetir. Oyun gerçek hava trafik kontrolü sağlamaz.
- Köy ve şehir zeminlerindeki düzenli beton kareler kaldırıldı. Açık harita verisinden yeni yollar ve temsili bahçe alanları eklendi. Havadaki yatış tepkisi hızlandırıldı. Tekerlekler yerdeyken ve iniş takımı açıkken kontrol hassasiyeti korundu.

## Oyna

PC için AVGEEK-Ucus.zip içindeki AVGEEK-Ucus.html dosyasını çıkar ve WebGL 2 destekleyen, donanım hızlandırması açık Chrome veya Edge ile aç. Ayrıntılı kontroller BASLA.txt dosyasında. Bu bağımsız sürüm uçuşu içerir. Hangar ve galeri web sürümündedir.

Web sürümünü çalıştırmak için proje kökünde `python3 -m http.server 3000 --bind 127.0.0.1` çalıştır ve http://127.0.0.1:3000/ adresini aç. Telefonda yatay kullan. İlk yüklemede model ve arazi indirilir. Düşük güçlü cihazlarda Ayarlar menüsünden Akıcı seç.

## Kokpit ve telefon

2 tuşuna bas veya Kokpit düğmesine dokun. Görüntüyü sürükleyerek başını çevir, tekerlek veya iki parmakla yakınlaştır. Aynı kamerayı tekrar seçmek bakışı ortalar. Sağ konsoldaki lövye ve soldaki gaz kolu komutları izler. Paneldeki anahtarlar görsel amaçlıdır. Uçuş göstergeleri ve HUD uçuş verilerini izler.

Dokunmatik cihazda ilk açılışta Akıcı seçilir. Kalite tercihin kaydedilir. Bu modda birkaç saniye süren yük artışında çizim çözünürlüğü en fazla yüzde 20 düşer. Yakınlaştırma ile uçak ayrıntısı yükselir. Dış görünümde uzak uçak için alternatif üçgen dizileri kullanılır. İndirilmiş kayıtlar ve tarayıcı depolaması cihazdan cihaza otomatik olarak aktarılmaz.

## Uçuş planı

Haritayı sürükle, tekerlek veya + ve − ile yakınlaştır. Bir meydan seç ve pist yönüne dokun. Kalkış ve istersen Varış seç. Direkt kalkış motor çalışır durumda pist başında başlatır. Apron + taksi seçersen akü, yakıt, marş, rölanti ve park freni adımlarını izle. Yalnızca varış seçilirse uçak 4,5 km son yaklaşmada başlar.

| Meydan | Pist | Boyutlar |
|---|---|---|
| LTAG İncirlik | 05/23 | 3048 × 45 m |
| LTAF Şakirpaşa | 05/23 | 2750 × 45 m |
| LTDB Çukurova | 03L/21R | 3500 × 45 m |
| LTDB Çukurova | 03R/21L | 3500 × 60 m |

Taksi oklarını Q/E ve yukarı/aşağı ok ile takip et veya otomatik taksiyi seç. Fren ile devral. Pistte Shift ile tam gaz, 140 kt civarında W, havalanınca G. İnişte X, P ve boşluk. V veya N haritayı açar. 1–4 kameralar, Esc duraklatma, R yeniden başlatma. Tuşlar Ayarlar menüsünde değiştirilebilir.

Son uçuş beş simülasyon saniyesinde bir ve duraklatırken tarayıcının yerel alanına kaydedilir. Aynı tarayıcıda aynı adresten açıp Kayda dön düğmesine bas. Aynı anda bir kayıt tutulur. Özel mod, depolama kısıtları ve adres değişiklikleri kaydı etkileyebilir.

## Coğrafya ve sınırlar

120 × 100 km alanda açık harita ve yükseklik verileri kullanılır. Yerleşim noktaları ve ana hatlar coğrafi veriye dayanır. Tarlalar, binalar, trafik ve meydan yapıları temsilidir. Pistler düzleştirildi. Taksi rotaları tek uçaklı oyun için sadeleştirildi. Çukurova'da karşı paralel pist taksi sırasında kullanılabilir. Görseller uydu fotoğrafı içermez. Kaynaklar ve lisanslar kaynaklar.txt dosyasında.

## Geliştirme

Node 24 ve Python 3 ile work klasöründe sırasıyla `npm ci`, `npm test`, `npm run build`, `npm run offline` çalıştır. Hazır coğrafi veriler konya ve work/rev/src içindedir. Derleme sırasında harita servisi gerekmez. Testler sekiz yön için yaklaşma, iniş, taksi, kalkış ve frenlemenin yanı sıra iki meydan arasındaki uçuşu kapsar. Web sunucusu açıkken work/rev dizininde Playwright ve Chromium ile `python3 charttest.py phone` ve `python3 flightqa.py offline` çalıştırılabilir.

## Harita verisini yeniden üretme

Oyun ve web derlemesi hazır yerel veriyi kullanır. Yalnızca coğrafi verileri yenilemek için Python 3 ortamında `python -m pip install numpy Pillow requests mapbox-vector-tile shapely` ile paketleri kur. Depo kökünde `python work/maps/get.py` ile OpenFreeMap ve AWS verilerini al. Ardından `python work/maps/bake.py`, `python work/maps/lines.py`, `python work/maps/urban.py` ile `python work/maps/biomes.py` ve `python work/maps/lanes.py` ile doku ve geometri verilerini üret. Derleme ve test adımlarını yeniden çalıştır. Veri sağlayıcıların yeni sürümleriyle harita ayrıntıları değişebilir.

konya/ground.bin, 1201 × 1001 yükseklik örneğinden oluşur. Her örnek 100 m aralıklı, little-endian uint16 metredir. konya/town.bin her satırında x, z, yapı türü olacak şekilde little-endian int32 üçlülerinden oluşur. Tür 1 konut, tür 2 sanayi alanıdır. Standart uçuş paketindeki veri klasörü ODbL kapsamındaki türetilmiş verileri içerir. Model kaynakları adlı eski arşiv yalnızca uçak incelemesine aittir. Güncel uçuş kaynakları doğrudan work/rev/src klasöründedir.

## Başka bir uçak için uyarlama

work/rev/src/aircraft.js dosyasındaki solo örneğini çoğalt. fly.js dosyasındaki profile seçimini yeni tanıma bağla. Koltuk konumu uçuş eksenlerinde, motor koordinatları dış modelin yerel eksenlerinde ve metre cinsindedir. Motor listesinde her çıkışın merkezi, boyu, yarıçapı ve radyan cinsinden yatay açısı bulunur. Ortak alev modülü tek değer veya motor başına güç değerleri kabul eder. Bakış sınırları derece, görüş ekseni açısı radyandır. Lövye bağlantısı kabin uzayındadır.

Bu sürüm bir F-16 içerir. Farklı modelde gövde, kokpit yerleşimi, hareketli yüzeyler, iniş takımı ve uçuş dinamikleri için modele uygun uyarlama gerekir. GLB ile Blender dosyaları özgün hâlinde saklandı. Alt gövde ve hava alığı düzeltmeleri belly.js ile airframe.js içinde yükleme sırasında uygulanır. Uçak değiştiğinde work klasöründe `node rev/mobile.mjs` komutuyla mobil dizileri yenile. Hangar incelemesi için `cd rev`, `node website.mjs`, `node offline.mjs` komutlarını kullan. Mobil sürümde sadeleştirme çevrimdışı hazırlanır.


### Telsiz ve duman bağlantıları

Profilin registration alanı tescil yazısını belirler. Mevcut kayıt 88-0021 için tek parça çağrı içerir. Diğer sayısal tesciller rakam rakam okunur. Harfli çağrı kodları için ek ses gerekir. İki smokePorts noktası uçuş eksenlerindedir. Bunlar duman parçalarının uçlarını ve izlerin başlangıcını aynı konumda tutar. Saha ve telsiz testleri için work klasöründe `npm test` çalıştır.
