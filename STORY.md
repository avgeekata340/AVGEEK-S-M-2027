# AvGeek Sim 2027 · Story Mode

## Oyun

Haritadaki **Story Mode** düğmesi takım savaşını açar. Çok oyunculu hesabınla girilir, ayrı hesap yoktur. Giriş yapmadan savaşa katılamazsın.

- **Takımlar.** Bizim takımda 1–4, rakip takımda 1–4 pilot olur. Tek başına, arkadaşlarınla veya boş yerlere bot koyarak oynarsın. Sayılar eşit olmak zorunda değil.
- **Rakip rütbesi zorluktur.** Üsteğmen geç fark eder ve seyrek ateş eder. Rütbe yükseldikçe pilot daha erken kilitler, daha sert döner, flare ve chaff'ı daha iyi kullanır.
- **Uçak ve füze.** Her pilotun uçağını (F-16C, F-4E, F-22A, Eurofighter, F-35B), ısı güdümlü ve radar güdümlü füzesini ve sayısını sen seçersin. Uçak başına en çok 6 füze takılır. F-35B dışındakilere yer silahı da takılır.
- **Kara birlikleri.** Her takıma 0–6 tank ve 0–2 hava savunma rampası eklenir, rampanın radarı kendiliğinden gelir. Tanklar yalnız birbirine ve yer hedeflerine gerçek top mermisi atar, uçaklara dokunmaz. Uçaklara füzeyi yalnız hava savunma atar: chaff at ve dön.
- **Havalimanı.** Her takım kendi havalimanından kalkar. **Havada başla** seçilirse kalkış atlanır.
- **Hazır 1–8** dokunup başlatmak içindir: bire bir, kol uçuşu, Raptor baskını, arkadaşına karşı, kara savaşı, hava savunmayı sustur, hattı koru, büyük cephe. Üzerlerinde yaptığın değişiklik bu cihazda kalır. **Hazır hâline döndür** ilk hâlini getirir.
- **Arkadaşlar.** Nickini yaz, **Takımıma al** ya da **Rakibim olsun** de. Savaşı başlatınca ekranına çağrı gider ve kendi uçağıyla katılır. Oyunu açık, girişi yapılmış olsun. İstersen uçağını sen de seçersin; farklıysa oyun o uçakla kendiliğinden yeniden açılır.
- **Kazanan** son pilotu hayatta kalan takımdır. Kara birliği olan savaşta bütün kara birliği biten takım da kaybeder. Takım arkadaşına kilit atılmaz. Düşen pilot **Takımım** ve **Rakip** düğmeleriyle kalanları izler.
- Füzen biterse 20 atımlık topun var. Bir piste inip durunca **İkmal** düğmesi füzeleri geri getirir.

## Puan ve rütbe

Düşürdüğün rakip 10 puan ve rütbe başına 10 puan daha verir. Kazanan takımdaki herkes 20 puan ile rakiplerin toplam değerinin yarısını alır, hayatta kalan 10 puan daha alır. Puan hiç azalmaz.

Üsteğmen 0 · Yüzbaşı 150 · Binbaşı 400 · Yarbay 800 · Albay 1.400 · Tuğgeneral 2.200 · Tümgeneral 3.200 · Korgeneral 4.500 · Orgeneral 6.000

Hesabın bu tarayıcıda da saklanır: girişin açık kalır, sunucuya ulaşılamasa bile nick ve parolanla giriş yaparsın.

Rütben hesabında saklanır ve herkesin ekranında nickinin altında uçağınla birlikte yazar.

## Sunucu

PHP hostingde `api/oyun.php`, Node hostingde `story-server.mjs` aynı işi yapar. Güncellemede `api` klasörünü de yeniden yükle. Yeni tablolar kendiliğinden eklenir, eski hesaplar kalır. Kurulum adımları README dosyasındadır. PHP ve Node hesapları ayrı veritabanlarındadır, birini seç. Veritabanını Git deposuna ekleme.

Yerelde denemek için Node.js 24 ile depo kökünde `node story-server.mjs` çalıştır, adres `http://localhost:3000/` olur. PORT ve HOST dinleme adresini, STORY_DB veritabanı dosyasını seçer.

Botları oyunculardan birinin oyunu uçurur. O oyuncu duraklatır veya çıkarsa görev kendiliğinden başka bir oyuncuya geçer. Kimin düştüğünü, puanı ve rütbeyi sunucu tutar. Vuruş sonucunu oyun istemcisi bildirir.

Şifreler rastgele tuzla tek yönlü saklanır (PHP bcrypt, Node scrypt). E-posta ve şifre kurtarma yoktur.

Testler: `node work/rev/savas-test.mjs` botları, `node work/rev/games-test.mjs` iki sunucuyu dener.
