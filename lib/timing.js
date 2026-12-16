'use strict';
// This clock only accounts for viewing time. The exam's absolute deadline
// remains the only source used to display time left or finish the exam.
let viewed=null;
function collectTime(stop=false,now=Date.now()){
 const e=u.exam,a=viewed;
 if(stop)viewed=null;
 if(!a||e?.id!==a.exam||!e.spent)return false;
 const until=Math.min(now,e.end),dt=Math.max(0,until-a.since);
 if(!dt)return false;
 a.since=until;
 e.spent[a.id]=Math.min(e.t*60000,(e.spent[a.id]||0)+dt);
 return true;
}
function watchQuestion(){
 const e=u.exam;
 if(page!=='test'||!e||document.hidden||!document.hasFocus())return;
 if(!e.spent){e.spent={};e.partialTiming=true}
 const id=e.ids[e.i];
 if(viewed?.exam===e.id&&viewed.id===id)return;
 viewed={exam:e.id,id,since:Date.now()};
}
function pauseViewing(){
 if(collectTime(true))persistProgress();
}
function setupTiming(){
 window.addEventListener('pagehide',pauseViewing);
 window.addEventListener('pageshow',watchQuestion);
 window.addEventListener('blur',pauseViewing);
 window.addEventListener('focus',watchQuestion);
 document.addEventListener('visibilitychange',()=>document.hidden?pauseViewing():watchQuestion());
 setInterval(()=>{if(viewed&&collectTime())persistProgress()},15000);
}
function timeReport(e){
 if(!e.spent||!Object.values(e.spent).some(Boolean))return null;
 const expired=e.finished>=e.end,tail=[];
 if(expired&&!e.partialTiming)for(let i=e.ids.length-1;i>=0&&!e.ans[e.ids[i]];i--)tail.unshift(e.ids[i]);
 const measured=e.ids.filter(id=>e.spent[id]>0);
 const groups=order.map(s=>{
  const ids=measured.filter(id=>byId[id].s===s),n=ids.length;
  if(!n)return null;
  const average=ids.reduce((t,id)=>t+e.spent[id],0)/n;
  const correct=id=>e.ans[id]===byId[id].keyOption;
  const wrong=id=>e.ans[id]&&!correct(id);
  return {s,n,average,costly:ids.filter(id=>e.spent[id]>2*average),
   fast:ids.filter(id=>correct(id)&&e.spent[id]<average),
   slow:ids.filter(id=>wrong(id)&&e.spent[id]>average),
   long:ids.filter(id=>e.spent[id]>180000),longWrong:ids.filter(id=>wrong(id)&&e.spent[id]>180000)};
 }).filter(Boolean);
 return {groups,tail,expired};
}
function secondsLabel(ms){return fa(Math.round(ms/100)/10).replace('.','٫')+' ثانیه'}
function timedAnswers(examId,id){
 const e=u.history.find(h=>h.id===examId);
 if(e){const i=e.ids.indexOf(id);go('answers',examId,'all',i)}
}
function timingView(e){
 const report=timeReport(e);if(!report)return '';
 const items=ids=>`<div class="timingLinks">${ids.map(id=>ch(fa(id)+' · '+(e.spent[id]?secondsLabel(e.spent[id]):'بدون زمان ثبت‌شده'),`timedAnswers('${e.id}','${id}')`,'chip')).join('')}</div>`;
 const timed=report.groups.filter(g=>g.n>=5);
 const heavy=timed.slice().sort((a,b)=>b.longWrong.length-a.longWrong.length)[0];
 const action=!timed.length?'داده کافی نیست. برای پیشنهاد راهبردی، زمان دست‌کم ۵ سؤال از یک درس لازم است.':
  heavy.longWrong.length?`در ${S[heavy.s]} برای ${fa(heavy.long.length)} سؤال بیش از ۳ دقیقه وقت گذاشتی. ${fa(heavy.longWrong.length)} پاسخ اشتباه بود. دفعهٔ بعد سؤال دشوار را نشان بزن و در دور دوم به آن برگرد.`:
  timed.some(g=>g.slow.length)?'ابتدا غلط‌های کند را مرور کن. برای هر کدام مشخص کن در کدام مرحله وقت از دست دادی.':'در این نمونه، غلطی کندتر از میانگین درس ثبت نشده است.';
 return `<section class="card pad stack space timeTable"><h2>زمان آزمون</h2>
 <p class="coachLine">${action}</p><small>فقط زمان حضور در سؤال تا پایان مهلت ثبت می‌شود. زمان بازگشت‌ها جمع می‌شود. درستِ سریع زیر میانگین درس و غلطِ کند بالای آن است. سؤال‌های بدون زمان در میانگین نیستند.${e.partialTiming?' این آزمون از نسخهٔ قدیمی ادامه یافته و زمان‌ها ناقص‌اند.':''}</small>
 ${report.groups.map(g=>`<div class="coachLine"><div class="row wraps"><b>${S[g.s]}</b><small>${fa(g.n)} سؤال زمان‌دار</small></div>
 <p>میانگین ${secondsLabel(g.average)} ${g.n<5?'· داده کافی نیست (حداقل ۵ سؤال برای نتیجه‌گیری)':''}</p>
 <div class="flex wraps"><span class="good">درستِ سریع · ${fa(g.fast.length)}</span><span class="bad">غلطِ کند · ${fa(g.slow.length)}</span></div>
 ${g.slow.length?`<details><summary>مرور غلط‌های کند</summary>${items(g.slow)}</details>`:''}
 <strong>بیش از دو برابر میانگین · ${fa(g.costly.length)}</strong>${items(g.costly)}</div>`).join('')}
 <div><h3>نزده‌های انتهای آزمون</h3><p>${e.partialTiming?'داده کافی نیست. ثبت از ابتدای آزمون لازم است.':!report.expired?'پیش از پایان مهلت، آزمون را تحویل دادی.':report.tail.length?fa(report.tail.length)+' سؤال پیاپی در پایان مهلت بی‌پاسخ ماند. کمبود وقت یکی از علت‌های احتمالی است.':'هنگام اتمام مهلت، سؤال نزده‌ای در انتهای دفترچه نبود.'}</p>${items(report.tail)}</div>
 <details><summary>زمان تک‌تک سؤال‌ها</summary>${items(e.ids)}</details></section>`;
}
