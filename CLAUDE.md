# AvGeek Sim 2027: çalışma hafızası

Bu dosya her oturumun başında okunur. Kullanıcının söylediği kalıcı kurallar buraya yazılır; yeni bir kural söylediğinde hemen eklenir.

## Nasıl çalışılır
- Türkçe, kısa ve sade konuş. Kullanıcı sesle yazıyor; tuhaf kelimeleri bağlamdan anla.
- **Her adımda fotoğraf gönder.** Sormasını bekleme: her görünür değişiklikten sonra bir kare (2x çözünürlük).
- İlerlemeyi hep üstü çizilen görev listesiyle göster, başlıklar Türkçe.
- Hızlı ve tutumlu çalış; kredi sınırlı. Kod her adımda GitHub'a yüklenir.
- Bitene kadar ya da "dur" denene kadar devam et. Görünen hataları söylenmeden bul ve düzelt.
- İstenmeyen hiçbir şeyi değiştirme. Siyah beyaz arayüz aynı kalır.
- Her şey gerçek hayattan: önce gerçek fotoğrafa bak, sonra yap, sonra yan yana karşılaştır.

## Uçaklar
- **F-16 SOLOTÜRK**: dış görünüşüne ve iniş takımına dokunma.
- **F-4 Phantom**: Türk Hava Kuvvetleri. İniş takımına dokunma.
- **F-22**: altın kanopi, dışarıdan içi görünmez. Mat gri, metalik değil. Köşeli değil. Füzeler yalnız yuvada. Kokpitte analog gösterge yok. Nozulun içinde yalnız mor parlak kısım görünür. Art yakıcı fazla mor, ince ya da uzun olmaz.
- **Eurofighter Typhoon**:
  - Boya, işaret, yazı, kod, bayrak yok; dümdüz mat gri.
  - Oranlar gerçek fotoğrafla birebir (15,96 m boy, 10,95 m açıklık, 5,28 m yükseklik). Gövde ince, köşesiz, oyuncak gibi değil.
  - Kanopi koyu, fazla saydam değil.
  - Silahlar: Meteor, AIM-120, ASRAAM; Storm Shadow, Brimstone; Paveway IV, Enhanced Paveway II; Mauser BK-27. Kızılötesi kamera var.
  - Kokpit tamamen dijital: analog ekran ya da eski tip düğme yok, gerçek kokpitin aynısı.
  - Tekerler F-16, F-4 ve F-22'dekilerin aynısı (yalnız teker kısmı). Yuvalar ve kapaklar gerçekçi, sırayla açılır.
  - Hava freni, F-16'nın paraşütü, süpersonik buhar ve art yakıcı var.
  - Kendi telsiz konuşmaları var.
- Paraşüt **yalnız pistte, tekerler yerdeyken** denenir; havada denenmez.
- Bütün uçaklarda flare, chaff ve paraşüt var.

## Teknik
- Kaynak `work/rev/src`, derleme `work` içinde `npm run -s build`.
- Testler: `fields-test`, `fields-test --phantom`, `country-test`, `savas-test`, `check-v3`, `games-test` (`work/rev`).
- Siteye yüklenecekler: `index.html`, `ucus.html`, `fly.js`, `konya`, `api`. `avgeek-veri` ve `api/veri` silinmez.
