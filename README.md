# AVGEEK-S-M-2027

SOLOTÜRK 88-0021 ile Bozkır ve Gölova arasında tek haritada uçulabilen WebGL 2 denemesi.

![Gölova paralel pistleri](inceleme/golova.jpg)

## Oyunu başlat

**PC için** [AVGEEK-Ucus.zip](AVGEEK-Ucus.zip) dosyasını indir, klasöre çıkar ve `AVGEEK-Ucus.html` dosyasını güncel Chrome veya Edge ile aç. Uçuş için gereken model, ses kodu, yazı tipleri, gökyüzü ve zemin dokuları HTML içindedir. Donanım hızlandırması açık olmalı. `Hangar.zip` eski model inceleme paketidir.

**Telefon için** web sunucusundaki `ucus.html` sayfasını yatay tutarak aç. Sol kol uçağı kumanda eder, sağ sürgü gazı ayarlar. Akıcı seçeneği grafik yükünü azaltır. Dengeli varsayılandır. Net daha fazla piksel çizer.

## Bir uçuş seç

| Meydan | Pist | Uzunluk |
|---|---|---|
| Bozkır | 36 / 18 | 3.200 m |
| Gölova batı | 36L / 18R | 3.400 m |
| Gölova doğu | 36R / 18L | 3.000 m |

Pist başını seçip Pistten kalkış, Havada veya Yaklaşma ile başla. Bozkır 36'dan kuzeye uçarsan Gölova'nın 36R pistine doğru ilerlersin. N tuşu veya ekrandaki hedef düğmesi diğer pist başlarını gösterir. Yön göstergesi otomatik pilot işlevi görmez.

1. Kalkışta Shift ile tam gaz ver. 140 kt'de aşağı okla burnu kaldır. Havalanınca kolu ortala ve G ile takımları topla.
2. Yaklaşma başlangıcında kolu ortada tut. Soldaki dört PAPI ışığında iki beyaz ve iki kırmızı yaklaşık 3° süzülüşü gösterir. Fazla kırmızı alçakta, fazla beyaz yüksekte olduğunu gösterir.
3. Tekerlekler değince X ile gazı kes, P ile paraşütü aç ve durana kadar Boşluk tuşuna bas. Menüde temas hızı, düşey hız ve fren mesafesi görünür.

## PC ayarları

**Menü → Ayarlar** bölümünde bir işlevin tuşuna tıkla, klavyede yeni tuşa bas ve **Kaydet** seç. Başka bir işleve atanmış tuşu seçersen iki tuş yer değiştirir. **Varsayılanlar → Kaydet** ilk düzene döner. Esc duraklatmaya ayrılmıştır. Tarayıcı yerel depolamaya izin verirse tuşlar aynı tarayıcıda korunur.

| Varsayılan | İşlev |
|---|---|
| W / S, Shift / X | Gaz artır / azalt, tam gaz / rölanti |
| ↓ / ↑, ← / →, Q / E | Burnu kaldır / indir, yatış, yön dümeni |
| G, B, P, Boşluk | İniş takımı, hava freni, paraşüt, tekerlek freni |
| 1 / 2 / 3 / 4 | Takip, HUD, Spotter, sinematik |
| R, H, M, Esc | Yeniden başlat, arayüz, ses, duraklat |

## Geliştirme

Hazır sürümü sunmak için depo kökünde `python3 -m http.server 3000 --bind 127.0.0.1` çalıştırıp [hangarı](http://127.0.0.1:3000/) veya [Gölova yaklaşmasını](http://127.0.0.1:3000/ucus.html?pist=W0&mod=landing) aç. Uçuşun kaynakları `work/rev/src`, varlıkları `konya` klasöründe. Klasör adı eski projeden kalmıştır. İki meydan da kurgusaldır. Uydu görüntüsü kullanılmaz.

```sh
cd work
npm ci
npm test
npm run build
npm run offline
```

Tarayıcı kontrolleri için yerel sunucu açıkken `work/rev` klasöründe Playwright ve Chromium ile `python3 keytest.py`, `python3 flightqa.py phone`, `python3 arrivaltest.py` ve `python3 flightqa.py offline` çalıştırılabilir. Bu testler belirli anları inceler. Cihaz FPS ölçümü yapmaz.

Uçuş modeli yaklaşık bir eğlence simülasyonudur. Gerçek uçuş eğitimi için kullanılamaz. [Fotoğraf ve doku lisansları](kaynaklar.txt).
