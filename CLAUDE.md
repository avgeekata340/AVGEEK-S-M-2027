# AvGeek Sim 2027: çalışma hafızası

Bu dosya her oturumun başında okunur. Kullanıcının söylediği kalıcı kurallar buraya yazılır; yeni bir kural söylediğinde hemen eklenir.

## Nasıl çalışılır
- Türkçe, kısa ve sade konuş. Kullanıcı sesle yazıyor; tuhaf kelimeleri bağlamdan anla.
- **Her adımda fotoğraf gönder.** Sormasını bekleme: her görünür değişiklikten sonra bir kare (2x çözünürlük).
- İlerlemeyi hep üstü çizilen görev listesiyle göster: işi dört adıma böl (1/4 … 4/4), başlıklar Türkçe, biten adımı hemen çiz ve o adımın fotoğrafını at.
- Bu dosyadaki kuralları her adımdan önce uygula; kullanıcıya tekrar ettirme.
- Hızlı ve tutumlu çalış; kredi sınırlı. Kod her adımda GitHub'a yüklenir.
- Bitene kadar ya da "dur" denene kadar devam et. Görünen hataları söylenmeden bul ve düzelt.
- Dala kullanıcının kendi yüklediği kayıtlar da gelebilir: yüklemeden önce `git fetch`, ezmeden birleştir.
- İstenmeyen hiçbir şeyi değiştirme. Siyah beyaz arayüz aynı kalır.
- Her şey gerçek hayattan: önce gerçek fotoğrafa bak, sonra yap, sonra yan yana karşılaştır.

## Geliştirme kuralları (kullanıcının el yazısı notu, "Geliştirme Promptu 1")
- Gelişmelerden atılabildiği kadar fotoğraf at; her işlem bitince GitHub'a yükle.
- **3. kural**: her şeyi şu mantıkla kusursuz olana kadar sorgula: gerçeklik = gerçek hâlinin fotoğrafı = kullanıcının isteği = kendi düşüncen.
- Bütün ağaç, cami, ev, stadyum, market, gökdelen ve benzeri yapıları 3. kuralla sorgula; gerçek fotoğrafla kıyaslamayı unutma.
- **Yerli yerinde**: çim ve beton asla rastgele kare kare serpiştirilmez. Ana yol asfalt, yanı kaldırım; bahçe evin çevresinde, beton apartmanın önünde ve meydanda olur. Stadyum, cami gibi yapıların içinden arazi, ağaç, park yeri çıkmaz; hepsi tek tek kontrol edilir.
- **Yazılar ve parçalar**: hiçbir tabelanın önüne parça gelmez, yazı kesilmez, tam okunur. Hiçbir yapıda havada duran, binadan taşan ya da iç içe geçen parça olmaz; bir hata bulununca aynı türden bütün yapılar kontrol edilir.
- **Kopyalama yöntemi**: bir yol, bir sokak lambası kusursuz yapılır, sonra bütün Türkiye'ye aynısı uygulanır. Yolları gece sokak lambaları aydınlatır.
- Şehir yapısı gerçekçi dağılsın: bir şehir ne tam beton ne tam çim olur, ikisi gerçekteki oranda karışır (örneğin yarı yarıya).
- Kalan kararlar için: oyuncunun kullanımı = sahibi ne düşünürdü = kendi düşüncen = gerçeklik.

## Görünüş ve hız
- **Üç ayrı ayar**: telefon ayrı, normal bilgisayar ayrı, iyi bilgisayar ayrı. Aralarındaki fark gerçekten görünür; her birinde yapılabilecek en iyi görüntü ve en akıcı hız.
- **Gökyüzü fotoğraf değil**: bulut, güneş, ay, yıldız, gün doğumu, gün batımı ve gece tamamen kodla yapılır, gerçeğe benzer. Gece gerçekten gece gibi olur.
- Fırtına ve şimşek nadiren olur, sabahları hiç olmaz.
- Efektlerden yalnız gerçekçilik için şart olanlar eklenir; FPS düşüren ya da uçarken görülmeyen eklenmez.
- **ND filtre** ayarı (ayarlarda sürgü, `occlusion.js`): pozlamayı güneşe göre kısar, renkleri doyurur, alçakta yer akarken hareket bulanıklığı verir; uçağın kendisi hep net kalır. Bilgisayarda %65, telefonda %50 başlar.
- **Cam ve ışık**: camlar gökyüzünü, bulutu ve güneşi yansıtır, gece içeride gerçek oda ve lamba görünür; cami, stadyum ve köprüler gece aydınlatılır. Bina cepheleri Blender'da modellenir (`cephe.py` → `konya/cephe.webp`, `cephem.webp`; oyundaki kısmı `cephe.js`).
- **Yollar** hiçbir caminin, stadyumun ya da binanın içinden geçmez; kaldırım, şerit ve kavşak detaylı olur.
- **Yağmur** seçilebilir (haritadaki saat bölümü: Kendiliğinden, Açık, Yağmur). Pistte su birikintisi görünür ve gökyüzünü yansıtır, tekerler iz açıp arkaya su püskürtür, denizde damla izleri olur, camda damla akar, ıslak pistte fren zayıflar.
- **Deniz** gerçek gibi: dalgalı, uçağı ve gökyüzünü yansıtır; uçak alçaktan geçince su havaya kalkar.
- Ağaçlar ve binalar bütün Türkiye'de gerçekçi; oyunu yapay gösteren her şey değiştirilir.

## Uçaklar
- **F-16 SOLOTÜRK**: dış görünüşüne ve iniş takımına dokunma.
- **F-4 Phantom**: Türk Hava Kuvvetleri. İniş takımına dokunma.
- **F-22**: altın kanopi, dışarıdan içi görünmez. Mat gri, metalik değil. Köşeli değil. Füzeler yalnız yuvada. Kokpitte analog gösterge yok. Nozulun içinde yalnız mor parlak kısım görünür. Art yakıcı fazla mor, ince ya da uzun olmaz.
- **Eurofighter Typhoon**:
  - Boya, işaret, yazı, kod, bayrak yok; dümdüz mat gri.
  - Oranlar gerçek fotoğrafla birebir (15,96 m boy, 10,95 m açıklık, 5,28 m yükseklik). Gövde ince, köşesiz, oyuncak gibi değil.
  - Dış ölçüler gerçek dört görünüş çizimine (yan, üst, alt, ön) bindirilerek yapıldı ve kullanıcının fotoğrafıyla doğrulandı; kanat, karın, sırt, kuyruk, kanopi ve teker yüksekliğini (`SIT=.72`) değiştirme.
  - Sırt alçak: kanopiden kuyruğa giden yerde kabarıklık yok. Gövde, kullanıcının attığı fotoğrafla üst üste bindirilerek ölçüldü; kalınlaştırma.
  - Burun ne uzun ince ("Concorde gibi") ne de tombul: genişliği gerçek çizimden (radom sonunda 0,95 m en, 0,97 m boy). Yalnız yandan değil önden, üstten ve çaprazdan da kıyasla.
  - Kanopi alçak, bombe yok; ön cam düz eğimle çıkar, ucu üstten yuvarlak. Kokpit dıştan koyu ve dolu görünür, pilot kemerin hemen arkasında. Burundan sırta tek pürüzsüz yüzey.
  - Dikey kuyruk büyük ve ince durmaz: tabanı geniş ve geride, dümen dar, uç yuvarlak, kalınlığı belli.
  - Hava alığı gövdeden geniş olmaz, taşmaz; köşeli ağız ortadan ikiye bölünür, bölme göze batmaz, içinde taşan parça olmaz. Üst levha önde, yan yanaklar geride, gövdeyle arada koyu boşluk var.
  - Kanat resmî ölçüde: 51,2 m² alan, 53° ön kenar. Ön teker arkaya, ana tekerler içe katlanır.
  - Kokpiti kullanıcı beğendi ("birebir olmuş"); düzenini değiştirme.
  - Kanopi koyu, fazla saydam değil.
  - Silahlar: Meteor, AIM-120, ASRAAM; Storm Shadow, Brimstone; Paveway IV, Enhanced Paveway II; Mauser BK-27. Kızılötesi kamera var.
  - Kokpit kuralı (yalnız Eurofighter için, öbür uçakların kokpitine uygulanmaz): tamamen dijital. Tuş YALNIZ HUD'un hemen altında var (otopilot tuşları). Başka hiçbir yerde tuş, düğme, gösterge yok: ekran çevresinde, konsolda, yan panellerde de yok. Geri kalan her yer ekran; yan yana üç kocaman ekran var.
  - Tekerler F-16, F-4 ve F-22'dekilerin aynısı (yalnız teker kısmı). Yuvalar ve kapaklar gerçekçi, sırayla açılır.
  - Hava freni, F-16'nın paraşütü, süpersonik buhar ve art yakıcı var.
  - Kendi telsiz konuşmaları var.
  - Manevrası F-16 ile F-22 arasında, F-22'ye bir tık daha yakın.
  - Flare, chaff ve bütün karşı tedbir sistemleri tam çalışır.
- **F-35B**:
  - Kokpit içi beğenildi; dokunma. Kanopi yarı altın, yarı koyu cam: dışarıdan kokpit ayrıntısı görünmez, en fazla pilotun kafası seçilir.
  - Dış ölçüler gerçek üç görünüş çizimiyle birebir (15,6 m boy, 10,7 m açıklık, 4,36 m yükseklik). Üstten görünüş çizimle aynı olmalı.
  - İniş takımı kısa: uçak gerçek yüksekliğinde (`RIDE=1.76`), uzatma.
  - Arka motor kısmı ince, egzoz kısa ve küçük; tombul olmaz. Kanat omuzdan başlar.
  - Art yakıcı kapalıyken motorun içi F-16'daki gibi: ortada koni, halkalar, kanatçıklar, arkası karanlık. Düz gri kapak görünmez.
  - Kontrol yüzeyleri ve dikey iniş kapakları kare durmaz: gerçek şekilde, testere dişli ve kalınlığı belli.
- **F/A-18E Super Hornet** (ABD Donanması, VFA-143, kuyruk AG, numara 105, telsiz adı HORNET 105):
  - Dış ölçüler gerçek çizim ve fotoğrafla birebir (18,38 m boy, 13,62 m açıklık, 4,88 m yükseklik); her açıdan bindirilerek ölçüldü.
  - Boya gerçek düşük görünürlüklü gri; işaretler gerçek uçaktaki yerinde. Cam koyu, pilot yalnız hafif silüet olarak seçilir.
  - Yalnız gerçekte taktığı silahlar ve 480 galonluk yakıt tankı; uçlarda AIM-9X, sol yanakta sabit kızılötesi kamera (ATFLIR).
  - Gemiye kancayla iner; yakıtı hortumdan, sağ burundan çıkan boruyla alır. Fren paraşütü yok (gerçekte de yok).
- **KC-135R Asena** (sürülebilen tanker, telsiz adı ASENA 01):
  - Flap ve iniş takımı var; hava freni, fren paraşütü, art yakıcı ve silah **yok** (gerçekte de yok). Flare ve chaff var.
  - Kolu ve hortumları oyuncu düğmeyle (U) indirir; gelen uçaklar sırayla yakıt alır, operatör kamerası var.
  - Hangara sığmaz: menüde İncirlik'te kendi apronunda, etrafında başka tankerler dururken 3B gösterilir.
  - Kokpiti beğenildi; düzenini değiştirme.
- **E-7T Barış Kartalı** (sürülebilen erken uyarı uçağı, telsiz adı BARIŞ 01):
  - Tanker gibi serbest uçuşta uçurulur; menüde İncirlik apronunda, kardeş uçaklarla 3B gösterilir. Silah, fren paraşütü ve art yakıcı yok; flare ve chaff var.
  - 737 kokpiti: altı ekran çalışır; boş, görünmez ya da hatalı panel olmaz. Türk bayrağı kaymaz.
  - Radar konsolu (U): temasa kimlik sorar, düşmana önleme verir, yönünü kaybeden pilotu eve yönlendirir. Görevlerde öbür uçaklar aynı resmi veri bağıyla görür.
- **MMU KAAN** (TUSAŞ, telsiz adı MMU KAAN):
  - Dış ölçüler gerçek iki fotoğrafın kamerasıyla bindirildi (20,3 m boy, 13,4 m açıklık, 5 m yükseklik). Uydurma numara yazılmaz.
  - Kanopi koyu; içerideki pilot yalnız hafif bir gölge gibi görünür.
  - Ana iniş takımında dikey dikmenin yanında onu destekleyen çapraz çubuk var.
  - Silahlar yalnız yuvada taşınır: F-16'nın füzeleri ve Türkiye'nin bütün yerli füze ve bombaları.
  - İniş takımı kapanırken teker kapağın içinden geçmez: bacak önce geriye katlanır, yuvada yatar.
  - Kokpit: boydan boya tek dokunmatik ekran (tuşları çalışır), yan kol, HUD camı yok, göstergeler kasktan.
- **THY A350-900** (sürülebilen yolcu uçağı): menüde İstanbul Havalimanı'nda, açık havada, yanında hiçbir şey olmadan 3B gösterilir. Telsizde o da aynı kule sesini duyar.
  - Boya yalnız gerçek THY A350 fotoğraflarına göre (A320, A321, A330 fotoğrafı kullanılmaz): kuyrukta gerçek logo (`texture/thy`), burunda Star Alliance, düz TURKISH AIRLINES harfleri, Türk bayrağı, AIRBUS A350-900, gri lale, kanat ucunda logo, karında kırmızı logo ve yazı, burun takım kapağında LGA. **Motorda logo yok**, motorun içi koyu. Yazılar düz durur, kaymaz.
  - Kokpit camları tek düzgün eğridir, gerçek yan fotoğraftan çizildi (`airbus.py` `UPPER`, `LOWER`); basamaklı ya da benekli durmaz. Karın yazısı bölünmez.
  - Flare ve chaff tuşu **yok**. Tuşları: solda trim ve park freni; sağda takım, spoiler, ters itki, flap, fren. Ters itki yalnız tekerler yerdeyken açılır, motorun arka kaportası geriye kayar.
- Kule, yaklaşma, yer ve gemi (bütün hava trafik) sesi resmî, düzgün bir kadın sesidir (`kule.py`); cırtlak ya da "vılı vılı" ses istenmiyor. Pilotun kendi sesi aynı kalır.
- Paraşüt **yalnız pistte, tekerler yerdeyken** denenir; havada denenmez.
- Yolcu uçağı (A350) dışında bütün uçaklarda flare ve chaff var; paraşüt gerçekte olanlarda (F/A-18E, tanker ve E-7T'de yok).
- **Tanklar oyuncuya hiçbir şey yapmaz**: namlu en fazla 20° kalkar, gerçek top mermisiyle yalnız birbirlerine ve yer hedeflerine atarlar. Uçağa füzeyi yalnız **hava savunma sistemi** atar (büyük füze, dik fırlatma).
- Story Mode'da iki takıma da tank ve hava savunma eklenebilir. Arkadaşla maç kolay olur: nick yaz, kendi uçağıyla katılsın.
- Hesap tarayıcıda saklanır; kayıt ve giriş sunucu olmasa da, sunucu silinse de çalışır.

## Oynanış
- G kuvveti etkisi (ekran kararması) **yok**; yalnız sert manevrada pilotun nefes sesi var.
- Kokpit uyarıları gerçek uçaktakiler gibi (sesli kadın uyarısı, "pull up", "bingo fuel", irtifa); gerçek kokpit seslerine bakılarak yapılır.
- Her inişe not verilir. Yavaşlayınca tutunma kaybı olur: önce titreme, sonra burun düşer.
- 50 görev; her görev bir sonrakini açar. Rütbeler gerçek sıraya göre ve yavaş atlanır. Görevler rütbeyle büyür: üsteğmene küçük iş, yüzbaşıya uçak, binbaşıya radar, yarbaya acil ve gizli görev; komutan gerçek gibi konuşur ("sana güveniyoruz").
- Vurulunca koltukla fırlama ve paraşütle iniş. Radar uyarı ekranı. Kol arkadaşına emir (saldır, beni koru, dön).
- Son 1 dakikayı farklı kameralardan izleyip kaydetme.
- Havada yakıt ikmali: hem görevlerde hem serbest uçuşta (oyuncu seçer). Tanker KC-135R, oyuncu uçakları kadar iyi modellenir; kol uçuşu mesafesinden bakınca hiçbir yeri tuhaf durmaz. Uçaklarda ikmal ağzı ya da borusu gerçekteki yerinde olur.
- **Kendi senaryon** (eğitim kısmı, `senaryo.js`): oyuncu her şeyi − ve + ile kendi belirler (yalnız yakıt da olur, büyük savaş da). Kol arkadaşı tankerin bir kanadındaki hortumdan dolarken oyuncu öbür tarafta dolar. Sınırlar geniş tutulur.
- İkmal `ikmal.js` içinde: F-16, F-4, F-22 kolla (sırttaki ağız); Eurofighter, F-35B ve F/A-18E hortumdaki sepetle. Bu üçünün yakıt borusu iniş takımı gibi düğmeyle (U) çıkıp girer; normal uçuşta hiç görünmez.
- **Yakıt kamerası**: takip kamerasında tankere yaklaşınca düğmesi çıkar. Kolun ucunun biraz gerisinden, olabildiğince yukarıdan ve geniş açı; V kanatçıktaki ASENA yazısı ve uçağın tamamı görünür.
- Kopan parça uçağın yanında asılı kalmaz, yere düşer; sonrasında denge yavaş yavaş bozulur.
- **Vurulma yeri önemli**: füze hangi tarafa denk gelirse orası bozulur (sağ kanat vurulursa kanadın ucu kopar, hidrolik arızası olur, uçak o yana çeker). Arızalı uçak indirilebilir.
- **Arkadaşla aynı tankerden yakıt**: çevrimiçi arkadaş aynı tankeri görür, kendi uçağıyla dolar.
- **TCG Anadolu** gemisi: yeri gerçekte olduğu gibi İzmir tarafı, kıyıdan biraz açıkta; haritada her zaman görünür ve havalimanı gibi hem kalkışta hem varışta seçilir (serbest uçuş ve eğitim). İzmir'deki tersane de detaylı.
  - Gemiye yalnız deniz kuvvetleri versiyonu olan uçaklar iner: F-4, F-35 ve F/A-18E. Hepsinde küçük kuyruk kancası var; iniş kesinleşip yaklaşınca kendiliğinden iner ve halatı tutar.
  - Gemide de insanlar yaşar (güverte ekibi); ayrıntısı iyi olur. Geminin apronu adanın önündeki sağ taraftır: uçak orada durur, ekip orada yakıt doldurur. Apron geniştir: aynı anda üç arkadaş park eder, uçaklar kendi çizgisinin içinde kalır, kenardan taşmaz. Geminin kendi telsizi var ("Anadolu Kule").
- **Üste hayat**: yer ekibi, yakıt tankeri, piste yönlendiren görevli; insanlar gerçekçi durur.
- **SOLOTÜRK gösterisi** Konya'da: tribün, seyirciler, üç kişilik jüri, dev ekran; oyuncu yedi figür uçar ya da seyircilerin arasından izler.
- Her uçağın kendine özel, birbirini açan görevleri vardır; tanker ve E-7T'de dokuzar, öbürlerinde altışar.
- Gemide binaya hafif değen uçak kaza yapmaz, durur; görevliler uçağın önünden çekilir, güvertede uçaklar sırayla taksi yapar.
- Yolcu uçağı trafiği ve tekrar videosuna ses istenmiyor.
- İlk giren için tuşları tek tek açan tanıtım istenmiyor.

## Teknik
- Kaynak `work/rev/src`, derleme `work` içinde `npm run -s build`.
- Cihaz ayarları `kademe.js` içinde: telefon, bilgisayar, iyi bilgisayar ayrı tablolar; çözünürlük kare hızına göre kendini ayarlar.
- **WebGL1 desteği**: tarayıcıda WebGL2 açılmazsa oyun kendiliğinden WebGL1 ile açılır (`gl1.js`: eksik komutları kurar, gölgelendiricileri çevirir; `eski.js`: eski tarayıcı eksikleri). `?webgl=1` ile denenir. Yeni gölgelendirici, doku ya da efekt eklenince WebGL1'de de denenir; `gl_VertexID`, tam sayılı `clamp` ve değişken matris sırası kullanılmaz, çoklu örnekleme `gl1.on` iken kapatılır.
- Uçak modelleri `work/rev/paketle.py` ile kayıpsız paketlenir (`.glb` → `.bin`); bir `.glb` değişince yeniden çalıştır.
- Sürülebilen tanker: uçak `asena.js` (model `tanker.py`, iniş takımı `tanker_gear.py`), uçuş `flight.js` (`f.tanker`), kokpit `tankerpit.js` (model ve pişmiş ışık `tankerpit.py` → `konya/tankerpit.bin`, `tankerpitA.webp`, `tankerpitB.webp`), yakıt verme `verici.js`, menüdeki İncirlik apronu `tankerapron.js` (`bay.js` içinde).
- E-7T: model `kartal.py` → `konya/kartal.bin`, kokpit `tankerpit.py 40 kartal` → `konya/kartalpit.bin`, `kartalpitA/B.webp`; `f.heavy` ağır uçaklar, `f.awacs` yalnız E-7T. Radar ve veri bağı `veri.js`, gösteri `gosteri.js`, uçağa özel görevler `diziler.js` (akış `gorev.js`, tankerin görev uçakları `verici.js` `serve`).
- F/A-18E: model `hornet.py` (iniş takımı `hornet_gear.py`, boya `hornet_paint.py` → `texture/hornet.jpg`) → `konya/hornet.bin`; oyundaki kısmı `hornet.js`, kokpit `hornetpit.js`, silahları `donanma.py` → `konya/donanma.bin`. Oyundaki numarası 7 (`f.hornet`), savaş modunda da seçilir.
- Flap ve kanatçıklar (F/A-18E, tanker, E-7T) tek yerden: `tanker.py` `cutsurface` (yuvarlak burunlu flap kanat altından kayar, `carry` mekanizma kapağını flapla taşır). Bu üç model değişince `src/models.js` içindeki sürüm yazısını artır, yoksa tarayıcı eskisini gösterir.
- Kokpit uyarıları ve iniş notu `uyari.js`; kadın sesi `betty.py` ile yapılır (`telsiz.py` → `ikaz.py` → `betty.py` sırası). Nefes sesi `sound.js`, tutunma kaybı `flight.js` (`stall`).
- 50 görevin tablosu `seferler.js` (yer, hedef sayısı, süre, saat, konuşma). Rütbe basamakları dört yerde aynı olmalı: `ranks.js`, `yerel.js`, `api/oyun.php`, `story-server.mjs`.
- KAAN: model `kaan.py` (`kaan_gear.py`, `kaan_bay.py`, boya `kaan_paint.py`) → `konya/kaan.bin`; oyundaki kısmı `kaan.js` (numarası 8, `f.kaan`), kokpit `kaanpit.js`. Basılabilen kokpit tuşları `dugme.js`. Yerli silahlar `yerli.py` → `konya/yerli.bin`, oyunda `yerli.js`.
- A350: model `airbus.py` (iniş takımı `airbus_gear.py`) → `konya/a350.bin`, oyunda `asena.js` içindeki `a350` (numarası 9, `f.airliner`); menü apronu `istanbul.js`; kokpit `tankerpit.py 40 airbus` → `konya/a350pit.bin`, ekranları `airbuspit.js`. Yolcu konforu ve sefer görevleri `gorev.js` (`sefer`, `calm`).
- Hava trafik sesi `kule.py` (Supertonic 3, sherpa-onnx); `telsiz.py`, `ikaz.py`, `betty.py`, `gemises.py`'den sonra çalıştırılır.
- Fırlatma koltuğu ve pilot paraşütü `koltuk.js` (model `koltuk.py`); radar uyarı ekranı ve kol emirleri (O tuşu) `emir.js`.
- Kopan kanat `kanat.js` (parça gerçek kanat ucudur, kopup yere düşer), hasar ve yavaş yavaş artan yana çekme `hasar.js`.
- İnsanlar: model `insan.py` → `konya/insan.bin`, kıyafet ve hareketler `insan.js`, uçağın etrafındaki ekip ve yakıt tankeri `ekip.js`.
- Park yerleri ve öndeki uçağı bekleme `yer.js` (gemide ve havalimanlarında üç yer), taksi yolları `taxi.js`.
- Gemi ve tersane: model `gemi.py`, oyundaki kısmı `gemi.js` (ekip, halat, kanca), yeri ve güverte yüksekliği `airports.js` (`sea`, `deckAt`), fırlatma ve halatla durma `flight.js` (`board`), telsiz sesleri `gemises.py` (`betty.py`'den sonra), test `gemi-test.mjs`.
- Ortak tanker: arkadaşa 'cm' olayının 8 numaralı türüyle bildirilir (`multiplayer.js`), sunucu değişmez.
- Hava ve yağmur `hava.js` (ıslaklık `day.uniforms.soak`, teker izi `tread`; pist kısmı `terrain.js`, püskürtü `vapor.js` `tyreSmoke`). Uçuş defteri ve sanal havayolu `defter.js`. Sahneye konan parçacıkta `matrixWorld` değil `matrix` kullanılır (sahne kayar).
- Deniz `deniz.js`: dalga, köpük ve yansıma kodu (`terrain.js` içinde kullanılır), uçağın sudaki aynası (yalnız su üstünde 190 m altında çizilir), püskürtü ve beyaz iz. Yollar `settle.js` (`carriage`, `kerbed`), yolun girmeyeceği yapılar `city.js` (`bodies`).
- Camiler: model `cami.py` → `konya/cami.bin` (büyük ve mahalle, yakın ve uzak hâli), oyundaki kısmı `cami.js`. Gökdelen, AVM, stadyum `city.js`: düz zemin `levelled`, ağaç girmeyen alan `yard`, yol girmeyen alan `bodies`, AVM önü ve otopark `forecourt`, çatı katı `upper`.
- Son 1 dakika tekrarı ve video kaydı `tekrar.js` (duraklatma ve bitiş ekranındaki düğme).
- Eğitim ve görevler `gorev.js`, eğitim sahası `saha.js`; tank, hava savunma ve radar: davranış `kara.js`, modeller `zirhli.js`; hesabın tarayıcı kaydı `yerel.js`; oyun kolu `kol.js`; yakıt ve rüzgâr `flight.js` + `fly.js` (yalnız serbest uçuşta).
- Testler: `fields-test`, `fields-test --phantom`, `country-test`, `savas-test`, `check-v3`, `games-test` (`work/rev`).
- Siteye yüklenecekler: `index.html`, `ucus.html`, `fly.js`, `konya`, `api`. `avgeek-veri` ve `api/veri` silinmez.
