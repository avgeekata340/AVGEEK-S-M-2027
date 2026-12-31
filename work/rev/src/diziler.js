// Orders written for one aircraft each: what that machine is really used for. The
// first is open, each one opens the next. `scramble`: starts on the runway.
// `back`: after the work is done the aircraft has to be landed as well.
const S='Solotürk, ',F='Pençe, ',R='Raptor, ',E='Tayfun, ',J='Şimşek, ',H='Hornet, ',T='Asena 01, ',K='Barış 01, ',M='MMU Kaan, ',A='Turkish 1923, '
const u=(kind,line,fuel,at,drain)=>({kind,name:['Solotürk ','Pençe ','Raptor ','Tayfun ','Şimşek ',,,'Hornet ','Kaan '][kind]+(11+(at*3+kind*7)%80),line,fuel,at,drain})
const rows={
 0:['F-16 SOLOTÜRK görevleri',[
  ['rota',[[37.98,32.6],[38.2,32.85],[37.85,33.05],[37.98,32.6]],'Gösteri provası',S+'gösteri hattını tanı. Dört noktadan 400 metrenin altında geç.',{low:400}],
  ['gosteri',null,'İlk gösteri',S+'Konya’da seyirciler seni bekliyor. Jüriden en az 35 puan al.',{mark:35,hour:11}],
  ['yer','harran','HARM avı',S+'iki radar ve bir rampa. HARM’ı yayına kilitle, erken at.',{kit:'sead',radar:2,sam:1}],
  ['onleme','ankara','Alarm kalkışı',S+'alarm! Kimliksiz bir uçak Ankara’ya geliyor. Pistten hemen kalk ve durdur.',{bombers:1,foes:[1,1],scramble:'LTAC'}],
  ['hava','konya','İki usta',S+'iki usta pilot seni sınayacak. Düşür, sonra eve dön ve in.',{foes:[2,4],back:50}],
  ['gosteri',null,'Büyük gösteri',S+'bugün komutan da tribünde. Jüriden en az 65 puan istiyorum.',{mark:65,hour:17}]]],
 1:['F-4E Phantom görevleri',[
  ['rota',[[38.55,43.05],[38.35,43.25],[38.2,42.95],[38.4,42.6]],'Alçak ve hızlı',F+'vadilerin arasından dört nokta, 350 metrenin altında.',{low:350}],
  ['foto','van','Keşif Phantom’u',F+'mevzinin fotoğrafını al. 900 metrenin altından geç, bekleme.',{radar:1,sam:1,ceiling:900}],
  ['inis','TCGA-28','Gemiye dönüş',F+'TCG Anadolu seni bekliyor. Kancayla in, en az 55 puan al.',{mark:55}],
  ['konvoy','konya','Yol kesme',F+'konvoy hızlandı. Maverick’lerle yakıt tankerlerini durdur.',{speed:13}],
  ['yer','kayseri','Ağır yük',F+'radar, iki yakıt tankeri ve üç tank. Hepsini tek sortide bitir.',{radar:1,fuel:2,tank:3,sam:1}],
  ['yer','erzurum','Son uçuş',F+'gece, iki radar, iki rampa. İşini bitir, sonra eve dön ve in.',{radar:2,sam:2,hour:22,back:45}]]],
 2:['F-22 Raptor görevleri',[
  ['hiz','konya','Ses duvarının ötesi',R+'yirmi saniye 1,2 Mach’ın üstünde kal.'],
  ['hava','trakya','Görünmeden vur',R+'iki uçak. Onlar seni görmeden AMRAAM ile bitir.',{foes:[2,2]}],
  ['onleme','ankara','Hızlı önleme',R+'iki ağır uçak ve iki koruma. Hız senin silahın.',{bombers:2,foes:[2,2]}],
  ['yer','malatya','GİZLİ · Kapalı yuva',R+'gece gir, radarı ve iki konteyneri vur, kimse seni görmesin.',{radar:1,store:2,sam:1,hour:1}],
  ['hava','cukurova','Dörde bir',R+'dört uçak, sen teksin. Raptor bunun için yapıldı.',{foes:[4,3]}],
  ['hava','diyarbakir','Gökyüzünün sahibi',R+'beş uçak. Bitince eve dön ve in.',{foes:[5,4],back:50}]]],
 3:['Eurofighter Typhoon görevleri',[
  ['rota',[[41.2,26.9],[41.45,27.2],[41.3,27.6],[41.1,27.3]],'Trakya devriyesi',E+'sınır boyunca dört nokta. Bölgeyi tanı.',{hour:8}],
  ['onleme','ankara','Alarm nöbeti',E+'alarm! Pistten kalk, kimliksiz uçağı şehirden önce yakala.',{bombers:1,foes:[1,2],scramble:'LTAC'}],
  ['hava','trakya','Meteor menzili',E+'üç uçak. Meteor uzaktan yetişir, erken at.',{foes:[3,2]}],
  ['yer','igdir','Storm Shadow',E+'iki radar ve iki rampa. Uzaktan at, yaklaşma.',{kit:'sead',radar:2,sam:2}],
  ['tank','polatli','Brimstone yağmuru',E+'yedi T-72, dört Leopard. Her Brimstone bir tank.',{ours:4,tank:7}],
  ['eskort','aksaray','Son nöbet',E+'Kartal 2’yi dört uçaktan koru, sonra eve dön ve in.',{foes:[4,3],back:50}]]],
 4:['F-35B görevleri',[
  ['asili',null,'Havada dur',J+'dikey moda geç ve 20 saniye havada asılı kal.'],
  ['inis','TCGA-28','Gemiye iniş',J+'TCG Anadolu’ya in. Kancayla ya da dikey, en az 55 puan.',{mark:55}],
  ['hava','izmir','Geminin kalkanı',J+'gemiye yaklaşan iki uçak var. Durdur.',{foes:[2,2]}],
  ['foto','van','Görünmez göz',J+'iki rampanın üstünden geç, fotoğrafla, çık.',{radar:1,sam:2,ceiling:1100}],
  ['onleme','ankara','Gece önlemesi',J+'karanlıkta iki uçak Ankara’ya geliyor. İkisini de durdur.',{bombers:2,foes:[1,3],hour:22}],
  ['hava','izmir','Deniz üssü',J+'üç uçak gemiye geliyor. Bitir, sonra gemiye ya da meydana in.',{foes:[3,3],back:50}]]],
 5:['KC-135R Asena görevleri',[
  ['rota',[[37.2,35.9],[37.45,36.4],[37.75,35.9],[37.5,35.3]],'İkmal hattı',T+'yarış pisti hattını uç. Dört noktadan sırayla geç.'],
  ['ver','konya','İlk müşteri',T+'bir F-16 yakıt istiyor. Hızını 345 knotun altında tut, kolu indir.',{units:[u(0,0,.3,6)]}],
  ['ver','konya','Üç uçak birden',T+'kol ve iki hortum aynı anda çalışacak. Düz ve yumuşak uç.',{units:[u(0,0,.3,5),u(3,-1,.25,12),u(4,1,.28,20)]}],
  ['inis','LTAG-05','Ağır iniş',T+'İncirlik’e in. En az 55 puan istiyorum.',{mark:55}],
  ['ver','aksaray','ACİL · Son damla',T+'acil. Bir Phantom’un yakıtı bitmek üzere. Kol hemen insin, onu kaybetmeyelim.',{units:[u(1,0,.16,4,1/1500)]}],
  ['ver','cukurova','Gece ikmali',T+'karanlıkta dört uçak. Işıklar açık, hareketler yavaş.',{hour:22.5,units:[u(0,0,.3,5),u(3,-1,.3,14),u(4,1,.3,24),u(2,0,.4,40)]}],
  ['koru','konya','Tanker avcıları',T+'iki düşman uçağı seni arıyor. İki Kartal yanında. Flare’i hazır tut, hayatta kal.',{foes:[2,1],guard:2}],
  ['ver','konya','Savaşın ortası',T+'bir düşman uçağı yolda ama iki uçak yakıt bekliyor. Kolun altındakini bırakma.',{foes:[1,1],guard:2,units:[u(0,0,.3,5),u(3,-1,.3,12)]}],
  ['ver','kayseri','ACİL · Büyük filo',T+'altı uçak, ikisinin yakıtı kritik. Kimse yakıtsız dönmeyecek.',{units:[u(1,0,.18,4,1/1700),u(3,-1,.3,8),u(4,1,.2,12,1/2100),u(0,0,.35,30),u(3,-1,.35,45),u(4,1,.35,55)],back:45}]]],
 6:['E-7T Barış Kartalı görevleri',[
  ['rota',[[38.2,32.8],[38.6,33.4],[38.2,34],[37.8,33.4]],'Gözetleme hattı',K+'gözetleme hattını uç. Dört noktadan sırayla geç.'],
  ['gozcu','konya','Kim o?',K+'beş temasın kimliğini sor. Yolcu uçağına füze attırma.',{goal:{named:5},sky:{first:['civil','foe','civil'],every:22,mix:['civil','civil','foe'],near:70000}}],
  ['gozcu','konya','İlk önleme',K+'iki düşman uçağını önlet. Kimlik sor, hedefi ver, gerisini Kartallar yapar.',{goal:{kills:2},leaks:2,sky:{first:['foe','civil'],every:40,mix:['foe','civil'],near:85000}}],
  ['inis','LTAN-01L','Yuvaya dönüş',K+'Konya’ya in. En az 55 puan istiyorum.',{mark:55}],
  ['gozcu','aksaray','ACİL · Kayıp pilot',K+'acil. İki pilotumuz pusulasız kaldı, yakıtları az. Onları bul ve eve yönlendir.',{hour:21,goal:{saved:2},lost:2,sky:{first:['civil'],every:70,mix:['civil'],fuel:560}}],
  ['gozcu','kayseri','Alçaktan gelenler',K+'alçaktan uçuyorlar, radar onları geç görür. Üç düşman uçağını düşürt.',{goal:{kills:3},leaks:2,sky:{first:[['foe',true]],every:38,mix:['foe','foe','civil'],low:.7,near:90000}}],
  ['koru','konya','Göz hedefte',K+'iki uçak doğrudan sana geliyor. Sen düşersen bütün filo kör kalır.',{foes:[2,2],guard:2}],
  ['gozcu','diyarbakir','GİZLİ · Gece gözü',K+'gece, dört düşman uçağı. İkisi kaçarsa görev biter. Sana güveniyoruz.',{hour:1,goal:{kills:4},leaks:2,sky:{first:['foe','civil'],every:34,mix:['foe','foe','civil'],low:.4,near:90000}}],
  ['gozcu','konya','Bütün gökyüzü',K+'altı düşman uçağı, bir kayıp pilot, onlarca yolcu uçağı. Hepsi senin elinde. Sonra eve dön.',{goal:{kills:6,saved:1},leaks:3,lost:1,sky:{first:['foe','civil','foe'],every:28,mix:['foe','foe','civil'],near:90000,squad:4,fuel:700},back:45}]]],
 7:['F/A-18E Super Hornet görevleri',[
  ['rota',[[38.35,26.55],[38.6,26.3],[38.9,26.55],[38.6,26.85]],'Körfez devriyesi',H+'gemiden önce denizi tanı. Dört noktadan 500 metrenin altında geç.',{low:500}],
  ['inis','TCGA-28','Kancayla dönüş',H+'güverte hazır. Kancan ilk halatı tutsun, en az 55 puan istiyorum.',{mark:55}],
  ['yer','harran','Radar susturma',H+'iki radar ve bir rampa. HARM’ları erken at, yaklaşma.',{kit:'sead',radar:2,sam:1}],
  ['hava','izmir','Filonun kalkanı',H+'gemiye üç uçak geliyor. AMRAAM’larla uzaktan karşıla.',{foes:[3,2]}],
  ['tank','polatli','Zırh avı',H+'altı tank ilerliyor. Maverick’lerle durdur, bizim dört tank arkanda.',{ours:4,tank:6}],
  ['hava','izmir','Gece dönüşü',H+'karanlıkta dört uçak. Hepsini durdur, sonra gemiye ya da meydana in. Sana güveniyoruz.',{foes:[4,3],hour:22,back:50}]]],
 8:['TUSAŞ KAAN görevleri',[
  ['rota',[[40.08,32.57],[40.3,32.9],[40.05,33.2],[39.85,32.9]],'İlk uçuş',M+'Mürted’in çevresinde dört nokta. Türkiye seni izliyor, sakin uç.',{low:1500}],
  ['hiz','konya','Ses üstü denemesi',M+'yirmi saniye 1,2 Mach’ın üstünde kal. Mühendisler verileri bekliyor.'],
  ['hava','trakya','Gökdoğan’ın ilk atışı',M+'iki hedef. Gökdoğan’ı görünmeden, uzaktan ateşle.',{foes:[2,2]}],
  ['yer','igdir','SOM-J denemesi',M+'iki radar ve bir rampa. SOM-J’yi yuvadan bırak, menzile girmeden dön.',{kit:'sead',radar:2,sam:1}],
  ['yer','malatya','GİZLİ · Yuva kapalı',M+'gece gir, radarı ve iki konteyneri vur. Kimse geldiğini bilmeyecek.',{radar:1,store:2,sam:1,hour:1}],
  ['hava','diyarbakir','Milli Muharip',M+'dört uçak hava sahamızda. Durdur, sonra eve dön ve in. Sana güveniyoruz.',{foes:[4,4],back:50}]]],
 9:['THY A350-900 seferleri',[
  ['rota',[[41.24,29.12],[41.08,29.05],[40.99,28.97],[41.0,28.6]],'Boğaz turu',A+'yolcular pencerede. Karadeniz’den Marmara’ya Boğaz’ın üstünden geç.',{calm:70}],
  ['inis','LTFM-35R','İstanbul’a iniş',A+'İstanbul Havalimanı’na in. En az 55 puan istiyorum.',{mark:55}],
  ['sefer',['LTFM-35R','LTFJ-06L'],'İlk sefer',A+'İstanbul’dan Sabiha Gökçen’e. Yolcular çay içiyor, sert dönme.',{mark:50,calm:70}],
  ['inis','LTCG-29','Denizin kıyısı',A+'Trabzon pisti denizin hemen kenarında. Ters itkiyi hazır tut, en az 60 puan.',{mark:60}],
  ['sefer',['LTAZ-11','LTAU-07'],'Kapadokya seferi',A+'sabahın ilk uçuşu, balonlar havada. Kapadokya’dan Kayseri’ye.',{mark:55,calm:75,hour:7}],
  ['inis','LTAI-36R','Gece Antalya',A+'gece, pist ışıkları önünde. Antalya’ya yumuşak in, en az 65 puan.',{mark:65,hour:22}],
  ['sefer',['LTFE-10L','LTBS-01'],'ACİL · Hasta yolcu',A+'acil. Yolculardan biri rahatsızlandı, Dalaman’da ambulans bekliyor. On bir dakikan var.',{mark:40,calm:50,limit:660}],
  ['inis','LTBJ-34R','Yakıt az',A+'yakıtın az, ikinci deneme yok. İzmir’e ilk seferde in.',{mark:55,fuel:.02}],
  ['sefer',['LTFJ-06L','LTFM-17L'],'Son sefer',A+'gece, uçak dolu. Bu iniş seninle anılacak. En az 70 puan ve 80 konfor. Sana güveniyoruz.',{mark:70,calm:80,hour:21.5}]]],
 10:['THY 777-300ER seferleri',[
  ['rota',[[41.33,28.95],[41.2,29.35],[40.95,29.3],[41.0,28.75]],'İlk kalkış',A+'uzun ve ağır bir uçak. İstanbul’un çevresinde dört nokta, burnu yavaş kaldır.',{calm:70}],
  ['inis','LTFM-17L','Altı teker',A+'İstanbul’a in. İki yanda altışar teker var, hepsini aynı anda yumuşak koy. En az 55 puan.',{mark:55}],
  ['sefer',['LTFM-35R','LTBJ-34R'],'İzmir seferi',A+'uçak dolu. İstanbul’dan İzmir’e, dönüşleri geniş al.',{mark:50,calm:70}],
  ['inis','LTAI-36L','Kısa duruş',A+'Antalya’ya in. Yere değince spoiler, ters itki ve fren; en az 60 puan.',{mark:60}],
  ['sefer',['LTAC-03R','LTCE-08L'],'Doğuya sabah seferi',A+'gün doğarken Ankara’dan Erzurum’a. Dağların üstünde sakin uç.',{mark:55,calm:75,hour:7}],
  ['inis','LTFM-35L','Gece dönüşü',A+'uzun yoldan dönüyorsun, gece. İstanbul’a en az 65 puanla in.',{mark:65,hour:23}],
  ['sefer',['LTAI-36R','LTAC-03R'],'ACİL · Kalp nakli',A+'acil. Uçakta nakil bekleyen bir organ var. Ankara’da ekip hazır, on iki dakikan var.',{mark:40,calm:50,limit:720}],
  ['inis','LTCG-29','Yakıt az',A+'yakıtın az, pist denizin yanında. Trabzon’a ilk seferde in.',{mark:55,fuel:.02}],
  ['sefer',['LTBS-01','LTFM-17L'],'Kaptanın son seferi',A+'gece, kabin dolu. Dalaman’dan eve. En az 70 puan ve 80 konfor. Sana güveniyoruz.',{mark:70,calm:80,hour:21.5}]]]
}
const KIT={yer:'ground',konvoy:'armour',tank:'armour'}
export const SERIES=Object.fromEntries(Object.entries(rows).map(([kind,[title,list]])=>[kind,{title,list:list.map(([k,where,name,text,more={}],i)=>({id:'u'+kind+'-'+(i+1),plane:+kind,step:i+1,kind:k,where,title:name,text,kit:KIT[k],...more}))}]))
export const seriesOf=id=>{const m=/^u(\d+)-/.exec(id||'');return m&&SERIES[m[1]].list.find(o=>o.id===id)||null}
