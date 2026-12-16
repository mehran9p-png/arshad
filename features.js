'use strict';
const yearInfo=Object.fromEntries(config.years.map(r=>[r.year,r]));
const countYear=y=>Q.filter(q=>q.y===y).length;
const answer=q=>q.keyOption;
const isWrong=q=>!!u.ans[q.id]&&u.ans[q.id]!==answer(q);
const isDue=q=>!!u.reviews[q.id]&&u.reviews[q.id].due<=today();
const reviewSet=q=>isWrong(q)||u.stars[q.id]||u.confidence[q.id]==='guess'||u.reviews[q.id];
const daysLeft=()=>u.target?Math.round((Date.parse(u.target)-Date.parse(today()))/D):null;

function schedule(q,correct,confidence){
 const id=q.id,prev=u.reviews[id];
 if(!correct||confidence==='guess')u.reviews[id]=TarazStudy.nextReview(today());
 else if(confidence==='sure'&&prev&&isDue(q)){
  const next=TarazStudy.nextReview(today(),prev.stage,true);
  if(next)u.reviews[id]=next;else delete u.reviews[id];
 }else if(u.stars[id]&&!prev)u.reviews[id]=TarazStudy.nextReview(today());
}
function saveAnswer(q,value,confidence){
 const id=q.id,correct=value===answer(q);
 u.ans[id]=value;if(confidence)u.confidence[id]=confidence;else delete u.confidence[id];earn(id,correct?5:2);schedule(q,correct,confidence);
}
let intent='';
function setConfidence(v){
 if(reviewing||(page!=='test'&&revealed))return;
 if(page==='test'){
  const e=u.exam;if(!e||Date.now()>=e.end)return finish();
  e.confidence[pool[idx].id]=v;
 }else{
  intent=v;
 }
 save();updatePlayer();
}
function confidenceUI(q,ex){
 if(reviewing||(!ex&&revealed&&!intent))return '';
 if(!ex&&revealed&&intent)return '<small>اطمینان ثبت‌شده · '+(intent==='sure'?'مطمئنم':'حدس می‌زنم')+'</small>';
 const c=ex?ex.confidence[q.id]:intent;
 return `<div class="flex wraps certainty"><small>اطمینان به پاسخ</small>${[['sure','مطمئنم'],['guess','حدس می‌زنم']].map(([v,t])=>ch(t,`setConfidence('${v}')`,'chip '+(c===v?'active':''))).join('')}</div>`;
}
function confidenceStats(rows,ans,conf){
 return ['sure','guess',''].map((k,i)=>{
  const list=rows.filter(q=>ans[q.id]&&(conf[q.id]||'')===k);
  const z=score(list,ans);
  return `<div class="row"><span>${['مطمئنم','حدس می‌زنم','ثبت نشده'][i]}</span><span>${fa(z.ok)} از ${fa(list.length)} · ${list.length?pct(z.ok,list.length):'—'}</span></div>`;
 }).join('');
}
const freq=new Map();
for(const q of Q)freq.set(q.topic,(freq.get(q.topic)||0)+1);
function showPerformance(rows,ans,conf){
 const groups=new Map();
 for(const q of rows){
  if(!groups.has(q.topic))groups.set(q.topic,[]);
  groups.get(q.topic).push(q);
 }
 const table=[...groups].map(([topic,qs])=>{
  const r=score(qs,ans),n=r.ok+r.bad,accuracy=n?r.ok/n:null;
  return {q:qs[0],topic,subject:S[qs[0].s],count:freq.get(topic),accuracy,r,n};
 });
 table.sort((a,b)=>b.count*(1-(b.accuracy??1))-a.count*(1-(a.accuracy??1)));
 const weak=table.filter(x=>x.accuracy!=null&&x.accuracy<1);
 const lines=items=>items.map(({q,r,n,count,topic})=>`<div class="flat edge" style="--c:${colors[q.s]}"><div class="row wraps">${link(esc(topic),`openTopic('${q.id}')`)}${percent(r.p)}</div><small>${S[q.s]} · ${fa(count)} بار در بانک · ${fa(r.ok)} درست، ${fa(r.bad)} غلط، ${fa(r.skip)} نزده · دقت ${n?pct(r.ok,n):'—'}</small></div>`).join('');
 return `<section class="card pad stack space"><h2>دقت به تفکیک اطمینان</h2>${confidenceStats(rows,ans,conf)}
 <h3>قدم بعدی</h3>${weak.length?'<small>اولویت با حاصل‌ضرب فراوانی در سهم خطا از پاسخ‌هاست. روی مبحث بزن و تمرین کن.</small>'+lines(weak.slice(0,3)):'<p>هنوز پاسخ غلطی ثبت نشده است. یک آزمون از مباحث تمرین‌نشده بساز.</p>'}
 <details><summary>همهٔ مباحث و درصد خام</summary>${lines(table)}</details></section>`;
}
function openTopic(id){
 const q=byId[id];f={s:q.s,b:-1,y:0,mode:'all',search:'',exact:q.topic};idx=0;go('bank');
}
function planner(){
 const left=daysLeft();
 const plan=getPlan(Math.max(left||1,1));
 return head('برنامهٔ مطالعه','تاریخ در تقویم دستگاه انتخاب می‌شود. شمارش معکوس بر اساس روز محلی است.')+
 `${coachNav()}<section class="card pad stack"><div id="dailyCard" aria-live="polite">${dailyCard()}</div><div class="form"><label>تاریخ هدف<input type="date" max="9999-12-31" id="target" value="${u.target}"></label><label>هدف روزانه<input id="goal" type="number" min="1" max="500" value="${u.goal}"></label>${btn('ذخیره','saveGoal()')}</div>
 <div class="row wraps">${left===null?picture(9):''}${ch('تغییر تمرکز درس‌ها','setup()')}<small>${u.focus.length?'وزن ۱٫۵ برابر برای '+u.focus.map(i=>S[i]).join('، '):'همهٔ درس‌ها با وزن عادی'}</small></div><h2>${left===null?'برای ساخت برنامه تاریخ هدف را وارد کن.':left>0?fa(left)+' روز تا هدف · '+new Date(u.target+'T12:00:00').toLocaleDateString('fa-IR'):left===0?'امروز روز هدف است.':'تاریخ هدف گذشته است.'}</h2>
 <details><summary>دلیل ترتیب برنامه</summary><p>ضریب درس را در فراوانی مبحث و در مجموع سهم خطا و ۰٫۲ ضرب می‌کنیم تا مرور مباحث قوی هم سهمی داشته باشد. تا ۵ سؤال متفاوت، سهم خطا برای تقسیم وقت ۰٫۵ فرض می‌شود. وزن با هر روز فاصله از آخرین تمرین یک بیست‌وهشتم بیشتر می‌شود و در ۲۸ روز به دو برابر می‌رسد. برای مبحث بدون تاریخ افزایش نداریم. وزن درس منتخب ۱٫۵ برابر است. تعداد تمرین‌ها با تقسیم هدف روزانه ضرب‌در روزهای باقی‌مانده متناسب با این وزن‌ها به دست می‌آید.</p></details>
 ${left>0?plan.filter(t=>t.suggested).map(t=>`<div class="flat edge" style="--c:${colors[t.s]}"><div class="row wraps">${link(esc(t.topic),`openTopic('${t.id}')`)}<b>${fa(t.suggested)} تمرین تا هدف</b></div><small>${t.subject} · ${explainPlan(t)}</small></div>`).join('')||'همهٔ پاسخ‌های ثبت‌شده درست‌اند. مرورهای موعددار را انجام بده.':''}</section>`;
}
function saveGoal(){
 if(!$('#target').reportValidity())return;
 const n=+$('#goal').value;
 if(!Number.isInteger(n)||n<1||n>500)return toast('هدف روزانه را بین ۱ و ۵۰۰ انتخاب کن.');
 u.goal=n;u.target=$('#target').value;save();render();
}
function notebook(){
 const list=Q.filter(reviewSet),dueCount=list.filter(isDue).length;
 return `<section class="card pad stack space"><h2>دفتر اشتباهات و مرور سؤال</h2>${coachNav()}${!list.length?picture(8):''}<p>غلط، نشان‌شده و حدسی · مرور پس از ۱، ۵، ۱۴ و ۳۰ روز. پاسخ درست و مطمئن در موعد مرور، نوبت را جلو می‌برد. غلط یا حدس از ابتدا شروع می‌شود.</p>
 <div class="flex wraps">${btn(fa(dueCount)+' مرور امروز',"filterBank(-1,-1,0,'due')")}${ch('همهٔ موارد '+fa(list.length),"filterBank(-1,-1,0,'notebook')")}${ch('حدسی‌ها',"filterBank(-1,-1,0,'guess')")}${ch('دریافت برای Anki','anki()')}</div>
 <details><summary>نوبت‌های بعدی</summary>${list.filter(q=>u.reviews[q.id]).sort((a,b)=>u.reviews[a.id].due.localeCompare(u.reviews[b.id].due)).map(q=>`<div class="row wraps">${link(fa(q.id)+' · '+q.topic,`go('practice','${q.id}')`)}<small>${new Date(u.reviews[q.id].due+'T12:00:00').toLocaleDateString('fa-IR')}</small></div>`).join('')}</details></section>`;
}
function anki(){
 const lines=Q.filter(reviewSet).map(q=>{
  const reason=[isWrong(q)&&'غلط',u.stars[q.id]&&'نشان',u.confidence[q.id]==='guess'&&'حدسی'].filter(Boolean).join(' ');
  return [q.id+' · '+S[q.s]+' · '+q.topic+' · صفحه '+q.p+' · '+q.keywords,
   'گزینه '+answer(q)+' · '+(q.solution||L[q.s][q.b][5]),reason||'مرور'].map(v=>v.replace(/[\t\r\n]+/g,' ').replaceAll('~','')).join('\t');
 });
 if(!lines.length)return toast('فعلاً سؤالی برای خروجی نیست.');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['#separator:tab\n#html:false\n#tags column:3\n'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));
 a.download='taraz-anki.tsv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function printExam(id,solutions){
 const e=u.history.find(t=>t.id===id);if(!e||$('#printArea'))return;
 const target=document.createElement('div');target.id='printArea';
 const seen=new Set();
 target.innerHTML=`<h1>${esc(e.title)} · ${solutions?'پاسخ‌نامه':'آزمون'}</h1>`+e.ids.map((k,i)=>{
  const q=byId[k],url=`pages/${q.y}-${q.p}.webp`;
  const label=`<b>${fa(i+1)}. سال ${fa(q.y)}، سؤال ${fa(q.n)}</b>`;
  if(solutions)return `<section>${label} · گزینهٔ ${fa(answer(q))}${disputeWarning(q)}<div>${formatSolution(q.solution)}</div></section>`;
  if(q.s===0){
   if(seen.has(q.y))return '';
   seen.add(q.y);
   const pages=[...new Set(Q.filter(x=>x.s===0&&x.y===q.y).map(x=>x.p))];
   return `<h2>زبان ${fa(q.y)} · فقط سؤال‌های ${e.ids.map(id=>byId[id]).filter(x=>x.s===0&&x.y===q.y).map(x=>fa(x.n)).join('، ')}</h2>`+pages.map(p=>`<img class="printedPage" src="pages/${q.y}-${p}.webp">`).join('');
  }
  return `<section>${label}${cropImage(q,url)}</section>`;
 }).join('')+(solutions?'':'<h2>پاسخ‌برگ</h2>'+e.ids.map((id,i)=>`<div class="blank">${fa(i+1)} · ${fa(id)}　①　②　③　④</div>`).join(''));
 document.body.append(target);
 Promise.all([...target.querySelectorAll('img')].map(img=>img.decode())).then(()=>window.print()).catch(()=>toast('بارگذاری تصویر کامل نشد.')).finally(()=>target.remove());
}
function shortcuts(){
 const d=daysLeft();
 return `<div class="flex wraps space">${ch(ic('target')+(d==null?'تنظیم هدف و برنامه':d>0?fa(d)+' روز تا هدف · برنامه':d===0?'امروز روز هدف است':'به‌روزرسانی تاریخ هدف'),"go('planner')") }
 ${(!u.exam||u.exam.helpers)?ch('فرمول، محاسبه و شبیه‌ساز','openTools()'):''}
 ${ch('دفتر اشتباهات',"go('review')")}</div>`;
}
function openTools(){
 if(u.exam&&!u.exam.helpers)return;
 pop(`<div class="row"><h3>ابزارهای مالی</h3>${closeBtn}</div><iframe title="ابزارهای مالی" src="tools.html?theme=${u.dark?'dark':'light'}"></iframe>`,'finance');
}
function cropImage(q,src){
 const top=q.l,height=q.h-top;
 return `<button class="paper crop" title="بزرگ‌نمایی سؤال" onclick="zoom('${src}',${top})" style="aspect-ratio:1200 / ${height}"><img decoding="async" src="${src}" onload="this.parentElement.classList.add('ready')" alt="${S[q.s]} سال ${fa(q.y)} سؤال ${fa(q.n)}" style="margin-top:-${100*top/1200}%"></button>`;
}
