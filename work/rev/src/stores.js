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
 ['F-4 · ABD / Hava-hava','air','AIM-4 Falcon'],
 ['F-4 · ABD / Hava-yer','dart','AGM-12 Bullpup|AGM-45 Shrike|AGM-78 Standard'],
 ['F-4 · ABD / Güdümlü','glide','AGM-62 Walleye'],
 ['F-4 · Türkiye','dart','AGM-142 Popeye'],
 ['F-4 · Maverick','dart','AGM-65A Maverick|AGM-65B Maverick|AGM-65D Maverick|AGM-65G Maverick'],
 ['Typhoon · Hava-hava','air','Meteor|ASRAAM'],
 ['Typhoon · Güdümlü','glide','Paveway IV|Enhanced Paveway II'],
 ['Typhoon · Hava-yer','dart','Brimstone|Storm Shadow'],
 ['Türkiye · Yeni nesil hava-hava','air','GÖKHAN|GÖKBORA'],
 ['Türkiye · Yeni nesil hava-yer','dart','ÇAKIR|KUZGUN|AKBABA'],
 ['Türkiye · Yeni nesil bomba','glide','LAÇİN|TOLUN'],
 ['Türkiye · Delici bomba','drop','SARB-83'],
 ['Dahili · Sabit','gun','20 mm M61A1 Vulcan']
]
// Rounded game masses, including the mounting hardware.
const masses={
 tank:[150],ir:[150],air:[150],dart:[450],
 drop:[150,300,450,600,300,300,450,300,450],
 glide:[450,300,600,450,300,300,150,600],gun:[0]
}
const own={'ÇAKIR':300,KUZGUN:150,AKBABA:300,TOLUN:150,'LAÇİN':300,'SARB-83':450,'Paveway IV':300,'Enhanced Paveway II':600,Brimstone:150,'Storm Shadow':1300}
export const items=groups.flatMap(([category,type,labels])=>labels.split('|').map((name,i)=>({
 category,type,name,kg:own[name]??masses[type][i]??masses[type][0],cost:({tank:1,ir:1,air:1,dart:3,glide:2,drop:2,gun:0})[type],
 scale:[.86,1.04,1.25][i%3],usable:['dart','glide','drop','gun'].includes(type)
})))
export const gun=items.length-1
// What air defence fires. Not in any catalogue: no aircraft carries it. Ours first, then theirs.
export const SAM=['SİPER füzesi','48N6 füzesi'].map(name=>items.push({category:'Hava savunma',type:'air',name,kg:1800,cost:99,scale:1,usable:false,sam:true})-1)
export const slots=[-3,-2,-1,0,1,2,3]
export function inspect(plan){
 let total=0,balance=0,kg=0
 for(const [i,id] of plan.entries()){
  if(id===-1)continue
  const item=items[id]
  if(!item||id===gun||item.sam)return {error:'Geçersiz yük'}
  total+=item.cost;kg+=item.kg;balance+=slots[i]*(item.kg/150)
 }
 const error=Math.abs(balance)>5?'Denge bozuldu':plan.filter(id=>id===1).length>1?'Tek kamera seçilebilir':total>14?'14 puan sınırı aşıldı':''
 return {total,balance,kg,error}
}
export function valid(plan,legacy=false){
 return Array.isArray(plan)&&plan.length===7&&plan.every(Number.isInteger)&&
  (!inspect(plan).error||legacy&&plan.every(id=>id===-1||id>=0&&id<gun)&&
   plan.filter(id=>id===1).length<=1&&plan.reduce((sum,id)=>sum+(items[id]?.cost||0),0)<=14&&
   Math.abs(plan.reduce((sum,id,i)=>sum+slots[i]*(items[id]?.cost||0),0))<=5)
}
