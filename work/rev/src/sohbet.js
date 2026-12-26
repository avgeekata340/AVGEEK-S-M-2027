// Text chat between pilots in the same sky or group. Messages are only ever
// written as text, never as markup.
export function chat(el,{send,ready,notify,clear}){
 const box=el('chat'),log=el('chatLog'),form=el('chatForm'),input=el('chatText'),feed=el('chatFeed'),quick=el('chatQuick')
 let last=0
 const line=(name,text,mine)=>{
  const row=document.createElement('p'),who=document.createElement('b'),what=document.createElement('span')
  who.textContent=name;what.textContent=text;row.append(who,what);row.classList.toggle('mine',mine);return row
 }
 function add(name,text,mine=false){
  log.append(line(name,text,mine));while(log.children.length>40)log.firstChild.remove();log.scrollTop=log.scrollHeight
  if(!box.hidden)return
  const row=line(name,text,mine);feed.append(row);while(feed.children.length>4)feed.firstChild.remove()
  setTimeout(()=>row.remove(),9000)
 }
 function say(text){
  text=text.replace(/\s+/g,' ').trim().slice(0,120)
  if(!text)return false
  const now=performance.now()
  if(now-last<1200){notify('Biraz yavaş yaz');return false}
  if(!ready()){notify('Sohbet için Çok oyunculu menüsünden giriş yap ve gökyüzünü aç');return false}
  last=now;send(text);add('Sen',text,true);return true
 }
 function open(){
  if(!ready()){notify('Sohbet için Çok oyunculu menüsünden giriş yap ve gökyüzünü aç');return}
  clear();box.hidden=false;feed.replaceChildren();log.scrollTop=log.scrollHeight
  if(!matchMedia('(pointer:coarse)').matches)input.focus()
 }
 function close(){box.hidden=true;input.blur()}
 form.onsubmit=e=>{e.preventDefault();if(say(input.value)){input.value=''}if(!matchMedia('(pointer:coarse)').matches)close()}
 input.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')close()}
 input.onkeyup=e=>e.stopPropagation()
 for(const text of ['Selam!','Kalkıyorum','Yanındayım','Kola geç','İniyorum','İyi uçuşlar']){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>{say(text);close()};quick.append(b)
 }
 el('chatClose').onclick=close
 return {open,close,add,toggle(){box.hidden?open():close()}}
}
