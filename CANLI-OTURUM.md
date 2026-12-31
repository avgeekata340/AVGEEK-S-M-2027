# AVGEEK Games canlı oturum düzeltmesi

## Siteyi yayımlayan projede uygulanacak görev

`/games/avgeek-sim-2027/api/oyun.php?op=...` yolundaki POST isteklerini karşılayan gerçek işlevi veya yönlendirmeyi bul. İstemci başarılı kayıt yanıtından hemen sonra aynı oturumla bazen 401 alıyor. Daha önce giriş yapan iki test hesabı yeni yayından sonra reddedildi. Nedenini sunucu kayıtlarıyla doğrula. Kişisel bilgileri, oturum anahtarlarını, güvenlik yanıtlarını ve parolaları loglama.

1. Üretim verisini ve mevcut yedekleri koru. Eski kullanıcıları, parola özetlerini, kimlikleri ve kariyerleri silmeden önce geri dönüş planı ve yedek hazırla. Otomatik yeniden kayıt açma.
2. Bütün çalışanların ve sonraki yayınların aynı kalıcı veritabanına bağlandığını doğrula. Kayıt ve oturum yazma işlemi tamamlanmadan başarı döndürme. Parolaları güvenli, tuzlu parola özeti olarak sakla. Gizli bağlantı bilgilerini yalnızca sunucu ortamında tut.
3. Sunucusuz işlev kullanılıyorsa kullanıcı, oturum, grup, konum, maç ve olay verisini paylaşımlı depoda tut. Süreç belleğine veya geçici diske güvenme. Oyun API yanıtlarının önbelleğe alınmasını kapat. Mevcut JSON alanlarını, `k` değerini, güvenli oturum çerezini ve `X-Avgeek` başlığını koru. Farklı kullanıcıya ait oturumu kabul etme.
4. Depodaki `story-server.mjs` tek, sürekli çalışan Node 24 süreci ve kalıcı disk ile kullanılabilir. Bu yolda `STORY_DB` web kökü dışında kalıcı bir dosyaya işaret etmeli. API yolunu aynı adresle bu sürece yönlendir. Bu sunucunun uçuş ve maç durumu bellekte olduğundan çoklu kopyalarda ortak durum deposu gerekir. Eski hesapları taşımadan boş bir veritabanına geçme.
5. İstemci için aynı derlemenin `index.html`, `ucus.html`, `fly.js` dosyalarını birlikte kullan. Oyun menüsünü ve görselleri değiştirme.

## Yayın doğrulaması

- İki ayrı tarayıcıda iki test hesabı oluştur. İkisinin de ilk oturum ve konum isteğini doğrula.
- Sayfa yenileme, çıkış ve giriş, sunucu yeniden başlatma ve yeniden yayından sonra aynı hesap kimliğini ve kariyeri kontrol et. Çıkış yapılan oturum geçersiz kalmalı.
- İki istemcinin 120 saniye boyunca karşılıklı güncel konum aldığını ölç. Tek bir 401 ve 16 saniye eksik veri sonrası bağlantının toparlandığını kontrol et.
- Story Mode görevini başlat, en az 60 saniye izle, bir kez çık ve yeniden başlat. Bir çıkış için tek bir quit isteği gönderildiğini kontrol et.
- Değiştirilen dosyaları, hangi kalıcı depoya yazıldığını gizli bilgi vermeden ve gerçek test sonuçlarını raporla.
