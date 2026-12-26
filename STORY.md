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

Story Mode ve çok oyunculu aynı AVGEEK Games hesabını kullanır. PHP hostingde `api/oyun.php`, Node hostingde `story-server.mjs` aynı adresleri sunar. Kurulum adımları README dosyasındadır. Canlı sitede HTTPS kullan. PORT ve HOST dinleme adresini seçer. STORY_DB, Node için web klasörünün dışındaki SQLite dosyasının yoludur. PHP ve Node hesapları ayrı veritabanlarındadır, birini seç. Veritabanını Git deposuna ekleme.

Şifreler kullanıcıya özgü rastgele tuz ile tek yönlü saklanır (PHP bcrypt, Node scrypt). Oturum çerezi otuz gün geçerlidir. Tamamlanma sırasını sunucu kontrol eder, uçuşun başarı sonucunu oyun istemcisi bildirir. Bu sürümde e-posta ve şifre kurtarma yoktur. Sunucu testi için `node work/rev/story-test.mjs` komutunu kullan. Serbest Uçuş için AVGEEK-Ucus.html tek başına yeterlidir.
