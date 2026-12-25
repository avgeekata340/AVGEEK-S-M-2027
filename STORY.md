# AvGeek Sim 2027 · Story Mode

## Oyunu açma

Web sürümünde harita Serbest Uçuş ile açılır. Story Mode düğmesi kullanıcı adı ve şifreyle çalışır. Hesap oluşturduktan sonra ilk görev açılır. Pilot adının önünde mevcut rütben görünür. Aynı sunucuda Taha ve TAHA tek isim sayılır.

Her rütbede beş görev var. Üsteğmen olarak başlarsın. 5 görevden sonra Yüzbaşı, 10 görevden sonra Binbaşı, 15 görevden sonra Yarbay, 20 görevden sonra Albay olursun. Son beş görevi bitirdiğinde 25/25 görünür. Yaş ve bekleme koşulu yok. Eski görevleri tekrar oynayabilirsin. Aynı görevden ikinci kez terfi puanı kazanamazsın.

Görev kartında aşamalar ve gerekli yükler görünür. Yükü kontrol et düğmesi dengeli bir düzen önerir. Örnek yük, görev düzenini geri getirir. Her görev Adana haritasında havada başlar. Sınır sektörleri, hedefler ve telsiz olayları kurgusaldır.

- Devriye halkalarından geç. Refakat sırasında nakliye uçağından uzaklaşma.
- İki çağrı görevinde telsizdeki uçuş kodunu eşleştir. Kurtarma ve keşif görevlerinde işareti seç ve kaydın tamamlanmasını bekle.
- Kızılötesi kamera içinden Yükler veya Füzeler menüsünü aç. Seçim kendiliğinden yapılmaz. Temas kartı görev nesnesini gösterir. Uyarılar otomatiktir. Ayrılan uçaklara müdahale edilemez.
- Gelen oyun saldırılarında Kaçın düğmesi veya yatış hareketi kullanılabilir. Üç isabette görev kaybedilir. Hasarsız savunma aşamasında ilk isabet görevi bitirir.
- Menü ile duraklat, Görevler ile listeye dön. Hesapta son tamamlanan görev saklanır. Yarım kalan görev baştan başlar. Serbest Uçuş kaydı aynı tarayıcıda ayrı tutulur.

## Sunucu

Hazır web dosyaları için Node.js 24 ile depo kökünde `node story-server.mjs` çalıştır. Ek npm paketi gerekmez. Yerel adres `http://localhost:3000/` olur. Sunucu paketindeki baslat.cmd, Windows üzerinde Node.js 24 kuruluysa aynı işlemi yapar.

Canlı sitede uygulamayı HTTPS arkasında çalıştır. Oyunu sunan alan adının `/api/story/` yolunu bu Node servisine yönlendir. Statik dosyaları tek başına kopyalamak hesap hizmeti sağlamaz. PORT ve HOST dinleme adresini seçer. STORY_DB, web klasörünün dışındaki kalıcı SQLite dosyasının yoludur. Öntanımlı konum kullanıcı ana klasöründeki .avgeek/story.sqlite dosyasıdır. Kullanıcı adlarının ortak olması için tüm oyuncular aynı hesap servisine bağlanmalıdır. Yedek alırken SQLite yedekleme yöntemini kullan. Veritabanını Git deposuna ekleme.

Şifreler kullanıcıya özgü rastgele tuz ve scrypt ile saklanır. Oturum çerezi yedi gün geçerlidir. Tamamlanma sırasını sunucu kontrol eder, uçuşun başarı sonucunu oyun istemcisi bildirir. Bu sürümde e-posta ve şifre kurtarma yoktur. Sunucu testi için `node work/rev/story-test.mjs` komutunu kullan. Serbest Uçuş için AVGEEK-Ucus.html tek başına yeterlidir.
