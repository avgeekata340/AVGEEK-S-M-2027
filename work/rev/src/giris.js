// The parts both sign-in forms share: the security question asked while signing up,
// the way back in with it, and a reminder for accounts that never answered it.
import {request,lastNick,opened} from './account.js'
export function access(form,enter,error){
 const ask=form.querySelector('.soru'),answer=ask.querySelector('input'),pass=form.elements.pass,word=form.querySelector('.sifre'),forgot=form.querySelector('.forgot'),[main,other]=form.querySelectorAll('.pair button')
 let reset=false
 function mode(on){
  reset=on;ask.hidden=!on;answer.required=on;word.textContent=on?'Yeni şifre':'Şifre';pass.autocomplete=on?'new-password':'current-password';pass.value=answer.value=''
  main.value=on?'reset':'login';main.textContent=on?'Şifreyi yenile':'Giriş yap';other.textContent=on?'Vazgeç':'Kaydol';other.type=on?'button':'submit';forgot.hidden=on;error('')
 }
 // The nick used last on this device is already filled in.
 opened.then(()=>{if(!form.elements.name.value)form.elements.name.value=lastNick()})
 forgot.onclick=()=>{mode(true);(form.elements.name.value?answer:form.elements.name).focus()}
 other.onclick=e=>{
  if(reset){e.preventDefault();mode(false);return}
  if(ask.hidden){e.preventDefault();ask.hidden=false;pass.autocomplete='new-password';other.textContent='Kaydı tamamla';answer.focus();error('Güvenlik sorusunu yanıtlayıp kaydı tamamla.')}
 }
 answer.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&!reset&&!ask.hidden){e.preventDefault();form.requestSubmit(other)}
 }
 form.onsubmit=async e=>{
  e.preventDefault();const op=e.submitter?.value||(reset?'reset':'login'),data={name:form.elements.name.value,pass:pass.value}
  if(op==='register'&&!answer.value.trim()){ask.hidden=false;answer.focus();error('Güvenlik sorusunu da cevapla. Şifreni unutursan onunla yenilersin.');return}
  if(op!=='login')data.answer=answer.value
  if(form.dataset.busy)return
  form.dataset.busy='1'
  // A slow server may need several seconds: say so, and take no second press meanwhile.
  const buttons=[...form.querySelectorAll('button')];for(const b of buttons)b.disabled=true
  error(op==='register'?'Hesabın açılıyor…':op==='reset'?'Şifren yenileniyor…':'Giriş yapılıyor…')
  try{if(!await enter(op,data)){mode(false);form.elements.name.value=data.name.trim()}}
  finally{delete form.dataset.busy;for(const b of buttons)b.disabled=false}
 }
}
export function reminder(form,me,said){
 form.onsubmit=async e=>{e.preventDefault();try{await request('guard',{answer:form.elements.answer.value});me().guard=true;form.reset();form.hidden=true;said('Güvenlik cevabın kaydedildi')}catch(x){said(x.message)}}
 return ()=>{form.hidden=!me()||me().guard!==false}
}
