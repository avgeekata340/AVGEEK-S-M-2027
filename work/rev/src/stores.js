// Display catalogue. Points and effects are arcade values, independent of
// the mass, compatibility and performance of actual aircraft stores.
export const groups=[
 ['Donanım','tank','Drop tank'],
 ['Donanım','ir','Kızılötesi kamera'],
 ['Ortak · Hava-hava','air','AIM-9L Sidewinder|AIM-9M Sidewinder|AIM-9X Sidewinder|AIM-120B AMRAAM|AIM-120C AMRAAM|AIM-7 Sparrow'],
 ['Ortak · Hava-yer','dart','AGM-65 Maverick|AGM-88 HARM|AGM-154 JSOW|AGM-84 Harpoon|AGM-84 SLAM-ER'],
 ['Ortak · Serbest düşüş','drop','Mk-81|Mk-82|Mk-83|Mk-84|CBU-87|CBU-89|CBU-97|CBU-103|CBU-105'],
 ['Ortak · Güdümlü','glide','GBU-10 Paveway|GBU-12 Paveway|GBU-24 Paveway|GBU-31 JDAM|GBU-32 JDAM|GBU-38 JDAM|GBU-39 SDB|BLU-109'],
 ['Türkiye · Hava-hava','air','BOZDOĞAN|GÖKDOĞAN'],
 ['Türkiye · Seyir','dart','SOM|SOM-J'],
 ['Türkiye · Kitler','glide','HGK|KGK|LGK|TEBER|GÖKÇE|GÖZDE'],
 ['Türkiye · Bomba','drop','NEB'],
 ['ABD · Seyir ve yem','dart','AGM-158 JASSM|AGM-158 JASSM-ER|AGM-88E AARGM|ADM-160 MALD'],
 ['Dahili · Sabit','gun','20 mm M61A1 Vulcan']
]
export const items=groups.flatMap(([category,type,labels])=>labels.split('|').map((name,i)=>({
 category,type,name,cost:({tank:1,ir:1,air:1,dart:3,glide:2,drop:2,gun:0})[type],
 scale:[.86,1.04,1.25][i%3],usable:['dart','glide','drop','gun'].includes(type)
})))
export const gun=items.length-1
export const slots=[-3,-2,-1,0,1,2,3]
export function inspect(plan){
 let total=0,balance=0
 for(const [i,id] of plan.entries()){
  if(id===-1)continue
  const item=items[id]
  if(!item||id===gun)return {error:'Geçersiz yük'}
  total+=item.cost;balance+=slots[i]*item.cost
 }
 const error=plan.filter(id=>id===1).length>1?'Tek kamera seçilebilir':total>14?'14 puan sınırı aşıldı':Math.abs(balance)>5?'Diğer kanadı dengele':''
 return {total,balance,error}
}
export function valid(plan){
 return Array.isArray(plan)&&plan.length===7&&plan.every(Number.isInteger)&&!inspect(plan).error
}
