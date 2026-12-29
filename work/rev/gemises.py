"""Radio of TCG Anadolu, added behind the other phrases. usage: gemises.py voices-dir"""
import sys,json
from telsiz import record,encode
n='Anadolu Kule'
P={'tower.tcga':n+',','to.tcga':n+',','sea.ready':'yakıt tamam, motor çalıştırma için hazırız.','sea.taxi':'güvertede taksi için hazırız.','sea.line':'kalkış çizgisindeyiz.','sea.final':'gemi görüldü, takımlar ve kanca aşağıda.','sea.touch':'halatı yakaladık, duruyoruz.'}
K={'tower.tcga':n+',','to.tcga':n+' ile temas kurun,','sea.start':'günaydın. Yakıt ikmali tamam, motor çalıştırma serbest.','sea.taxi':'sarı yelekli görevliyi takip edin, kalkış çizgisine ilerleyin.','sea.line':'çizgide bekleyin, güverte hazırlanıyor.','sea.go':'güverte temiz. Tam güç, kalkış serbest.','sea.cont':'sizi görüyoruz, güverte hazır. Yaklaşmaya devam edin.','sea.land':'güverte yeşil, halatlar hazır. İniş serbest.','sea.wire':'halat yakalandı, gemiye hoş geldiniz.','sea.vert':'dikey iniş tamam, gemiye hoş geldiniz.'}
R={'to.tcga':n+' ile temas kurun,','for.tcga':n+' için,'};C={'hook':'Kanca aşağıda.'}
new={a+':'+k for a,d in (('p',P),('k',K),('r',R),('c',C)) for k in d}
table=json.load(open('src/telsiz.json'));old=[k for k in table if k in new];data=open('../../konya/telsiz.bin','rb').read()
if old:data=data[:min(table[k][0] for k in old)]
for k in old:del table[k]
for role,d in (('p',P),('k',K),('r',R),('c',C)):
 for key,shown,x in record((role,[(k,(v,v)) for k,v in d.items()],sys.argv[1])):
  table[key]=[len(data),len(x),shown];data+=encode(x)
open('../../konya/telsiz.bin','wb').write(data);json.dump(table,open('src/telsiz.json','w'),ensure_ascii=False,separators=(',',':'));print(len(new),len(data))
