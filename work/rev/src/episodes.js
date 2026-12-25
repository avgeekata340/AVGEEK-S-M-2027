import {items} from './stores.js'
export const ranks=['Üsteğmen','Yüzbaşı','Binbaşı','Yarbay','Albay']
export const rank=n=>ranks[Math.min(4,Math.floor(n/5))]
export const tasks={
 I:'Yardım çağrısındaki uçuş kodunu seç',B:'Gösteri dumanını beş saniye açık tut',H:'İrtifa bandında sekiz saniye kal',
 M:'IR görünümünde ısı işaretini kaydet',D:'İki saldırı dalgasından hasarsız kaçın',
 W:'İki uyarı yap ve ayrılışı doğrula',P:'Devriye kapısından geç',R:'Kamerayla röleyi kaydet',
 E:'Nakliye uçağına refakat et',S:'Kayıp ekibin işaretini bul',A:'Emir gelince saldırı dronunu durdur',
 G:'İşaretli robot istasyonunu devre dışı bırak'
}
export const missions=[
 ['İlk çağrı','İncirlik','W','Kimliği belirsiz bir uçak üs sahasına yaklaşıyor. Yanıt verirse ayrılmasına izin ver.'],
 ['Seyhan hattı','Seyhan','PP','İki kontrol kapısı arasındaki devriye rotasını tamamla.'],
 ['Kayıp sinyal','Yüreğir','S','Bir kurtarma ekibinin turuncu işaretini bul ve merkeze görüntü gönder.'],
 ['Eve dönüş','Çukurova','WE','Yanlış koridora giren uçağı uyar. Ardından nakliye uçağıyla birlikte uç.'],
 ['İki çağrı','Adana','IE','İki nakliye uçağı var. Telsizdeki uçuş kodunu dinle ve yardım isteyen uçağa eşlik et.'],
 ['Sessiz kule','Doğu sınır hattı','PR','Devriye noktasından geç ve izinsiz yayın yapan röleyi görüntüle.'],
 ['Gölge','İncirlik','A','Bir saldırı dronu üsse yöneldi. İki uyarının ardından kule kararını bekle.'],
 ['Kesik yayın','Güney sınır hattı','RG','Korsan yayın kaynağını doğrula ve insansız istasyonu kapat.'],
 ['Yardım koridoru','Ceyhan','SE','İşareti bul ve yardım uçağına güvenli bölgeye kadar eşlik et.'],
 ['Görsel işaret','Ceyhan','PSB','Kapıyı geç ve kurtarma ekibini bul. Ekibe yerini göstermek için beş saniye duman aç.'],
 ['Çifte iz','Doğu sınır hattı','WA','İki farklı teması ayırt et. Sadece kulenin izin verdiği dronu durdur.'],
 ['Gece nöbeti','Sınır sektörü 3','PRG','Sınır kapısından geç. Robot istasyonunu görüntüle ve devre dışı bırak.'],
 ['Kırık kanat','Adana','SAE','Kayıp ekibi bul, yaklaşan dronu durdur ve nakliye uçağını koru.'],
 ['İkinci dalga','Güney sınır hattı','AA','İki saldırı dronu art arda geliyor. Her temas için ayrı emir bekle.'],
 ['Bulut altı','Güney sınır hattı','HMS','İrtifayı koru. Isı işaretini kızılötesinde tara, ardından kayıp ekibin konumunu doğrula.'],
 ['Kuzey rüzgârı','Sınır sektörü 5','PWRA','Rotayı denetle, sivil teması uzaklaştır ve dronun gelişini doğrula.'],
 ['İkiz röle','Doğu sınır hattı','RGG','Biri yedek olmak üzere iki otomatik istasyon yayın yapıyor.'],
 ['Son konvoy','Ceyhan','EASE','İki nakliye uçuşu arasında kayıp ekibi bul ve hava tehdidini durdur.'],
 ['Dar geçit','Güney sınır hattı','PARG','Devriyeyi tamamla. Hava ve yer temaslarını sırayla çöz.'],
 ['Koruma kalkanı','Doğu sınır hattı','IDHE','Doğru çağrı kodunu seç. İki dalgadan hasar almadan kaçın ve irtifayı koruyarak refakati tamamla.'],
 ['Kalkan','İncirlik','WAAE','Kuleye yanıt veren uçağı ayır. İki drondan sonra kargo uçuşunu koru.'],
 ['Sınırın sesi','Sınır sektörü 7','PRGAG','İki istasyon ve bir dron yayın hattını kesiyor. Tüm aşamaları tamamla.'],
 ['Şafak hattı','Doğu sınır hattı','SAGAE','Kurtarma işaretini bul ve ekibin dönüş yolunu açık tut.'],
 ['Karanlık geçit','Sınır sektörü 8','MIBDE','IR taramasıyla yardım işaretini bul. Çağrı kodunu doğrula, dumanla işaret ver ve iki dalgayı savuştur.'],
 ['Son nöbet','Adana sınır hattı','PWRAGAE','Son devriyede iki hava teması, bir istasyon ve dönüş uçuşu seni bekliyor.']
].map(([name,zone,steps,brief],id)=>{
 const air=[4,5,30,31][id%4],bomb=[13,14,15,16][id%4]
 const a=steps.includes('A')?air:-1,b=steps.includes('G')?bomb:-1
 return {id,name,zone,steps,brief,air,bomb,plan:[a,b,-1,1,-1,b,a]}
})
export function requirement(m,load){
 if(!load.includes(1))return 'Kızılötesi kamera gerekli'
 for(const [key,id] of [['A',m.air],['G',m.bomb]]){
  const n=[...m.steps].filter(c=>c===key).length
  if(load.filter(i=>i===id).length<n)return n+' × '+items[id].name+' gerekli'
 }
 return ''
}
