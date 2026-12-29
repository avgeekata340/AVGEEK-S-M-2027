// The career flown alone: fifty orders, each opens the next one. What is asked
// grows with the rank, as in a real squadron.
export const CAREER=['Üsteğmen','Yüzbaşı','Binbaşı','Yarbay','Albay','Tuğgeneral']
export const UPTO=[9,20,31,43,50] // the last order of each rank
export const rankAt=n=>UPTO.filter(v=>n>=v).length // rank after n orders flown
// Corners between which open ground is looked for.
export const PLACES={
 konya:[[37.62,33.05],[37.98,33.72],'Konya Ovası'],polatli:[[39.35,31.75],[39.7,32.35],'Polatlı'],cukurova:[[36.72,35.1],[37.12,35.75],'Çukurova'],harran:[[36.75,38.8],[37.15,39.4],'Harran'],
 trakya:[[41.2,26.8],[41.5,27.4],'Trakya'],erzurum:[[39.85,41],[40.05,41.6],'Erzurum'],igdir:[[39.85,43.8],[40.05,44.3],'Iğdır'],mus:[[38.65,41.4],[38.9,42],'Muş'],kayseri:[[38.6,35.2],[38.85,35.8],'Kayseri'],diyarbakir:[[37.7,40.1],[38,40.7],'Diyarbakır'],eskisehir:[[39.6,30.3],[39.85,30.9],'Eskişehir'],van:[[38.6,43.2],[38.95,43.7],'Van'],aksaray:[[38.2,33.6],[38.55,34.1],'Aksaray'],malatya:[[38.25,38.1],[38.5,38.6],'Malatya'],
 izmir:[[38.53,26.96],[38.66,27.1],'İzmir (Menemen)']}
// kind, place or way points, title, order. Then: tanks, radars, sam, fuel trucks, stores,
// foes [how many, rank], ours (our tanks), limit in seconds, hour of the day.
const U='Üsteğmen, ',Y='Yüzbaşı, ',B='Binbaşı, ',L='Yarbay, ',A='Albay, '
const rows=[
 ['rota',[[37.98,32.6],[38.35,32.95],[38.05,33.45]],'İlk uçuş',U+'filoya hoş geldin. Üç noktadan sırayla geç, bölgeyi tanı.'],
 ['rota',[[37.9,33.1],[37.72,33.6],[37.5,33.95],[37.75,34.3]],'Alçak geçiş',U+'dört noktanın üstünden 300 metrenin altında geç. Yüksekten geçersen sayılmaz.',{low:300}],
 ['inis','LTAN-01L','Temiz iniş',U+'Konya’ya in. En az 60 puanlık bir iniş istiyorum.',{mark:60}],
 ['hiz','konya','Ses duvarı',U+'uçağı 1,2 Mach’ın üstünde 20 saniye tut. Önce tırman, hava yukarıda incedir.'],
 ['foto','aksaray','Yol keşfi',U+'yolda duran bir konvoy var. Üstünden 1.200 metrenin altında geç, fotoğrafını al. Ateş yok.',{fuel:3,tank:0}],
 ['ikmal','konya','Havada yakıt',U+'Asena 01 seni bekliyor. Yanaş ve depoyu doldur.'],
 ['rota',[[36.95,36.1],[36.6,36.45],[36.35,36.2],[36.15,36.05]],'Sınır devriyesi',U+'Hatay boyunca devriye uç. Dört noktayı da kontrol et.',{hour:7.5}],
 ['yer','cukurova','Terk edilmiş depo',U+'ilk gerçek atışın. Boş depoları vur, karşılık veren yok.',{store:3}],
 ['eskort','aksaray','Kartal 2’ye eşlik',U+'silahsız F-4’ü Aksaray’a götür. Yolda tek bir uçak çıkabilir.',{foes:[1,0]}],
 ['onleme','ankara','Kimliksiz uçak',Y+'Ankara’ya yaklaşan, cevap vermeyen bir uçak var. Şehre varmadan durdur.',{bombers:1,foes:[0,0]}],
 ['hava','konya','Teke tek',Y+'bölgede bir düşman uçağı var. Git ve düşür.',{foes:[1,1]}],
 ['foto','polatli','Sıcak keşif',Y+'zırhlı birliğin fotoğrafı lazım. Başında hava savunma var, füze gelirse chaff at.',{tank:3,sam:1}],
 ['yer','polatli','Yakıtsız bırak',Y+'iki yakıt tankerini ve tankı vur. Hava savunma görmedik.',{fuel:2,tank:1}],
 ['onleme','ankara','Korumalı hedef',Y+'aynı yönden bir uçak daha geliyor, bu sefer koruması var.',{bombers:1,foes:[1,1]}],
 ['ikmal','konya','Son damla',Y+'uzun devriyeden dönüyorsun, yakıtın az. Tankeri bul.',{left:.14}],
 ['tank','konya','Tank savaşı',Y+'dört Leopard, dört T-72 ile çarpışıyor. Bizimkiler bitmeden yetiş.',{ours:4,tank:4}],
 ['eskort','aksaray','Eskort',Y+'Kartal 2 yine yolda. İki uçak saldıracak, onu yalnız bırakma.',{foes:[2,1]}],
 ['hava','cukurova','İki rakip',Y+'iki uçak birlikte uçuyor. Birine bakarken öbürünü unutma.',{foes:[2,1]}],
 ['konvoy','konya','Konvoyu durdur',Y+'üç yakıt tankeri cepheye gidiyor. Varmadan durdur.',{}],
 ['inis','LTAG-05','Gece inişi',Y+'İncirlik’e gece in. 70 puanın altını kabul etmem.',{mark:70,hour:21.5}],
 ['yer','harran','Radarı patlat',B+'bir radar istasyonu bizi izliyor. Git, patlat.',{radar:1,tank:1}],
 ['yer','erzurum','Gözlerini kapat',B+'radarın başına hava savunma koymuşlar. Önce radarı vur, sonrası kolay.',{radar:1,sam:1}],
 ['hss','konya','Rampayı sustur',B+'bir S-300 rampası bölgeyi kapattı. Aç.',{radar:1,sam:1,tank:1}],
 ['tank','polatli','Hat tutulacak',B+'altı T-72’ye karşı dört Leopard. Havadan dengeyi sen kur.',{ours:4,tank:6}],
 ['hava','trakya','Üçlü kol',B+'üç uçak batıdan giriyor. Hiçbiri geri dönmesin.',{foes:[3,2]}],
 ['yer','kayseri','Yer hedefi',B+'radar, yakıt tankeri ve iki tank. Hava savunma uyanık.',{radar:1,fuel:1,tank:2,sam:1}],
 ['foto','van','Göl kıyısı',B+'Van yakınında yeni bir mevzi var. Alçaktan gir, fotoğrafla, çık.',{radar:1,sam:2,ceiling:900}],
 ['yer','diyarbakir','Gece radarı',B+'radar gece çalışıyor. Karanlıkta git, sustur.',{radar:1,sam:1,hour:23}],
 ['eskort','aksaray','Ağır koruma',B+'Kartal 2’nin yükü önemli. Üç uçak peşinde.',{foes:[3,2]}],
 ['hss','konya','Hava savunmayı sustur',B+'iki S-300 rampası büyük füzeler atıyor. Önce radarı vurursan uzağı göremezler.',{radar:1,sam:2,tank:2}],
 ['yer','igdir','İki radar',B+'iki radar birbirini koruyor. İkisi de susacak.',{radar:2,sam:2}],
 ['tank','harran','ACİL · Kasaba yolu',L+'acil görev. Tanklar kasabaya ilerliyor, altı dakikan var. Hemen git, durdur.',{ours:2,tank:5,limit:360}],
 ['yer','malatya','GİZLİ · Kara kutu',L+'bu konuşma aramızda. Gece gir, üç konteyneri yok et. Sana güveniyoruz.',{store:3,sam:1,hour:1}],
 ['onleme','ankara','ACİL · Çift hedef',L+'acil. İki uçak birden Ankara’ya geliyor. İkisi de varmayacak.',{bombers:2,foes:[1,3]}],
 ['hss','mus','Üç rampa',L+'üç rampalık bir halka kurdular. Halkayı kır.',{radar:1,sam:3}],
 ['rota',[[38.55,43.05],[38.35,43.25],[38.2,42.95],[38.4,42.6],[38.62,42.45]],'GİZLİ · Vadi',L+'kimse seni görmeyecek. Beş noktayı 250 metrenin altında geç. Sana güveniyoruz.',{low:250,hour:6}],
 ['hava','cukurova','Dört uçak',L+'dört düşman uçağı bölgeye girdi. Hava üstünlüğü bizde kalacak.',{foes:[4,3]}],
 ['konvoy','konya','ACİL · Son konvoy',L+'acil. Konvoy hızlandı, hava savunma da yanlarında. Cepheye varırlarsa hat düşer.',{speed:15,sam:1}],
 ['ikmal','konya','Gece ikmali',L+'uzun bir gece olacak. Karanlıkta yanaş, depoyu doldur.',{left:.2,hour:22.5}],
 ['tank','polatli','ACİL · Kuşatma',L+'üç Leopard sekiz T-72’nin ortasında kaldı. Dokuz dakika dayanabilirler.',{ours:3,tank:8,limit:540}],
 ['yer','erzurum','GİZLİ · Göz ve kulak',L+'iki radar, iki rampa, gece. Bu görev kayıtlara geçmeyecek. Sana güveniyoruz.',{radar:2,sam:2,hour:2}],
 ['eskort','aksaray','ACİL · Kartal 2',L+'Kartal 2 yaralı taşıyor, dört uçak peşinde. Onu eve getir.',{foes:[4,2]}],
 ['yer','harran','Örtülü taarruz',L+'hedefin üstünde iki uçak devriye geziyor. Önce gök, sonra yer.',{radar:1,sam:1,tank:2,foes:[2,3]}],
 ['hava','trakya','Usta pilotlar',A+'karşında en iyi iki pilotları var. Onları ancak sen durdurursun.',{foes:[2,7]}],
 ['hss','igdir','Dört rampa',A+'dört rampa, iki radar. Yolu sen açacaksın.',{radar:2,sam:4}],
 ['tank','konya','Büyük zırhlı savaş',A+'on T-72 geliyor, dört Leopard’ımız var. Ova bizim kalacak.',{ours:4,tank:10}],
 ['yer','van','GİZLİ · Gece yarısı',A+'yalnız ikimiz biliyoruz. Radar, üç rampa, iki depo; sabaha kalmasın. Sana güveniyoruz.',{radar:1,sam:3,store:2,hour:0.3}],
 ['onleme','ankara','ACİL · Başkent',A+'acil. Üç ağır uçak ve bir koruma Ankara’ya geliyor. Hiçbiri varmayacak.',{bombers:3,foes:[1,5]}],
 ['hava','diyarbakir','Son pilotlar',A+'dört usta pilot. Bu iş bugün bitecek.',{foes:[4,6]}],
 ['yer','konya','Son görev',A+'elimizdeki her şeyi sana emanet ediyoruz. Radar, üç rampa, dört tank ve üstlerinde iki uçak. Sana güveniyoruz.',{radar:1,sam:3,tank:4,foes:[2,6]}]
]
const KIT={yer:'ground',konvoy:'armour',tank:'armour',hss:'sead'}
export const ORDERS=rows.map(([kind,where,title,text,more={}],i)=>({id:'s'+(i+1),n:i+1,rank:UPTO.filter(v=>i>=v).length,kind,where,title,text,...more,kit:KIT[kind]}))

// The training part: always open, chosen with an hour and a difficulty (0-2).
export const HOURS=[['Gündüz',11.5],['Gün batımı',18.6],['Gece',22.5]],LEVELS=['Kolay','Orta','Zor']
export const DRILLS=[
 ['ikmal','konya','Havada yakıt ikmali','Asena 01’e yanaş, bağlan ve depoyu doldur. Otomatik yanaşma ve yakıt kamerası açık.',{left:[.5,.3,.12]}],
 ['inis','LTAN-01L','İniş','Konya’ya son yaklaşmadasın. İnince not alırsın.',{mark:[40,65,85]}],
 ['kac','polatli','Füzeden kaçma','Hava savunmanın üstünde iki dakika hayatta kal. Dön, alçal, flare ve chaff at.',{sam:[1,2,4],radar:1}],
 ['hava','konya','Teke tek','Tek düşman uçağı. Zorlaştıkça pilot ustalaşır.',{foes:[[1,0],[1,3],[1,7]]}],
 ['hava','cukurova','Kalabalık hava savaşı','Birden fazla uçağa karşı.',{foes:[[2,0],[3,2],[4,5]]}],
 ['yer','kayseri','Yer hedefi','Radar, yakıt tankeri ve tanklar. Zorda hava savunma var.',{radar:1,fuel:2,tank:[1,2,3],sam:[0,1,2]}],
 ['hss','mus','Hava savunmayı susturma','Rampaları radarla birlikte vur.',{radar:1,sam:[1,2,4]}],
 ['tank','konya','Tank savaşı','Leopard’lara havadan destek ver.',{ours:[5,4,3],tank:[3,5,8]}],
 ['konvoy','konya','Konvoy','Hareketli hedef: tankerleri cepheye varmadan durdur.',{speed:[8,11,16],sam:[0,0,1]}],
 ['eskort','aksaray','Eskort','Kartal 2’yi Aksaray’a götür.',{foes:[[1,0],[2,2],[4,3]]}],
 ['rota',[[38.55,43.05],[38.35,43.25],[38.2,42.95],[38.4,42.6],[38.62,42.45]],'Alçak uçuş','Van’ın güneyinde vadilerin arasından beş nokta. Yükselirsen sayılmaz.',{low:[500,300,180]}],
 ['foto','van','Keşif','Mevzinin üstünden alçak geç, fotoğrafla, çık.',{radar:1,sam:[0,1,2],ceiling:[1400,1000,700]}]
].map(([kind,where,title,text,more],i)=>({id:'d'+(i+1),kind,where,title,text,more,kit:KIT[kind]}))
export const drillOf=(id,hour,level)=>{const d=DRILLS.find(d=>d.id===id);if(!d)return null;const {more,...o}=d;for(const k in more)o[k]=Array.isArray(more[k])?more[k][level]:more[k];return {...o,hour:HOURS[hour][1]}}
