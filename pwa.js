'use strict';
if(window.isSecureContext&&/^https?:$/.test(location.protocol)&&'serviceWorker' in navigator){
 const sw=navigator.serviceWorker,info=document.getElementById('offlineInfo'),notice=document.getElementById('releaseNotice');
 let registration,waiting=false,pending=false,requested=false;
 function displayNotice(){notice.hidden=!(waiting||pending)}
 function checkWorker(){
  if(registration?.waiting&&sw.controller){waiting=true;displayNotice()}
 }
 function poll(){sw.controller?.postMessage({type:'taraz-check'})}
 sw.addEventListener('message',({data})=>{
  if(data?.type==='taraz-reload'&&requested){location.reload();return}
  if(data?.type!=='taraz-status')return;
  pending=!!data.pending;displayNotice();
  info.textContent=data.active?'آمادهٔ استفادهٔ آفلاین · '+fa((data.size/1000000).toFixed(1))+' مگابایت · '+data.active:'دانلود آفلاین کامل نشد. پس از اتصال دوباره صفحه را باز کن.';
  info.dataset.ready=data.active||'';
 });
 document.getElementById('applyRelease').onclick=()=>{
  if(u.exam){toast('پس از پایان آزمون به‌روزرسانی کن.');return}
  if(!confirm('صفحه دوباره بارگذاری می‌شود. نسخهٔ جدید را اجرا می‌کنی؟'))return;
  requested=true;
  if(registration?.waiting)registration.waiting.postMessage({type:'taraz-activate-worker'});
  else sw.controller?.postMessage({type:'taraz-accept'});
 };
 sw.addEventListener('controllerchange',()=>{
  waiting=false;displayNotice();
  if(requested)sw.controller?.postMessage({type:'taraz-accept'});else poll();
 });
 window.addEventListener('online',poll);
 // Check the same-origin version list on long sessions, outside timed work.
 setInterval(()=>{if(!document.hidden&&!u.exam&&navigator.onLine)poll()},3600000);
 window.addEventListener('load',async()=>{
  info.textContent='در حال آماده‌سازی آفلاین · تا پایان دریافت، اتصال را حفظ کن.';
  try{
   registration=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
   const observe=()=>{
    const installing=registration.installing;
    installing?.addEventListener('statechange',()=>{
     if(installing.state==='redundant'&&!sw.controller)info.textContent='دانلود آفلاین کامل نشد. اتصال و فضای آزاد را بررسی کن و صفحه را دوباره باز کن.';
     checkWorker();
    });
   };
   observe();registration.addEventListener('updatefound',observe);
   checkWorker();poll();
  }catch{info.textContent='ذخیرهٔ آفلاین در این مرورگر در دسترس نیست.'}
 });
}
