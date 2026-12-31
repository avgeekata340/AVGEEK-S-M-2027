# AVGEEK oyun sunucusu için düzeltme isteği

Yalnızca oyun API'sini ve oyun istemcisini ele al. Ana siteye, üyeliklerine ve diğer oyunlara dokunma. Veri silme veya hesapları yeniden oluşturma. Gizli anahtarları, ham oturumları ve kişisel verileri paylaşma.

## Tekrar edilen canlı hata

Yayımdaki oyun dosyası `fly.js?v=d163302eec69`. Aynı iki test hesabı, aynı oturum anahtarlarıyla `/games/avgeek-sim-2027/api/oyun.php?op=sync` adresine 120 saniye boyunca üç saniye aralıkla istek gönderdi. Her iki kayıt 200 döndü. 82 konum isteğinin 47'si 401 döndü. İki oyuncu da 15. saniyede birbirini gördü, 18. saniyede bir istek reddedildi. Maç kurma isteği de 401 döndü. Boş oturumla me isteğinin 200 dönmesi bu sorunu test etmez.

## Site projesinde yapılacaklar

1. Production için aktif dağıtımın gerçekten `app/games/avgeek-sim-2027/api/oyun.php/route.ts` içindeki güncel işleyiciyi kullandığını kontrol et. `lib/avgeek-story-http.ts` ve `lib/avgeek-story.ts` içinde aynı oturumun farklı isteklerde neden doğrulanamadığını incele. Dağıtım ve istek kimliğini, depo türünü ve hata sınıfını karşılaştır.
2. Bütün çalışanlar aynı kalıcı Supabase projesini kullanmalı. Production değişkenlerinin mevcut ve tutarlı olduğunu değerlerini göstermeden doğrula. SQL tabloları kullanıcı tarafından oluşturuldu. Kayıt ve oturumların gerçekten oraya yazıldığını kontrol et. Geçici dosya veya bellek yedeğine düşme. Veritabanı arızasında 503, gerçekten geçersiz oturumda 401 döndür. Her istek için sunucu tarafında geçerlilik ve iptal kontrolünü koru.
3. Serbest uçuş konumları, grup ve maç durumu için de paylaşılan depoyu kullan. Eşzamanlı güncellemelerde diğer oyuncunun koltuğunu veya durumunu ezme. Tek bir eksik yanıtta oyuncuyu oyundan çıkarma.
4. İstemci düzeltmesini aynı derlemenin üç dosyasıyla birlikte al. Oyun deposu `avgeekata340/AVGEEK-S-M-2027`, dal `claude/nifty-davinci-7ge4lz`, kayıt `ff4d8a7`, dosyalar `index.html`, `ucus.html`, `fly.js`. Sitenin oyun dizinine yerleştir. Sunucu düzeltmesini ayrıca yayımla.
5. İki istemciden yeni kayıt, yeniden giriş, sayfa yenileme, 120 saniye karşılıklı hareketli konum, 60 saniye iki kişilik Story Mode, maçtan çıkış ve tekrar giriş testlerini çalıştır. İptal edilen oturumun reddedildiğini doğrula. Canlı test yapılamadıysa bunu açıkça belirt.
