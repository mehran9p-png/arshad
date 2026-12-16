'use strict';
// All calculations use individual submitted answers. Exams already have a
// durable history, so only independent practice needs a separate journal.
const reasonLabels=['ثبت‌نشده','مفهومی','محاسباتی','بی‌دقتی / خواندن سؤال','زمان','بین دو گزینه'];
const reasonColors=['#829497','#8662db','#df9344','#dc6677','#3886c2','#139982'];
const examToken=(exam,id)=>'x'+exam.id+'_'+id;
let practiceToken='';
function legacyRows(state){
 const latest=new Map();
 for(const e of state.history)for(const [id,v] of Object.entries(e.ans)){
  if(!latest.has(id)||latest.get(id).at<e.finished)latest.set(id,{v,at:e.finished});
 }
 for(const [id,v,at] of Object.values(state.attempts||{})){
  if(!latest.has(id)||latest.get(id).at<=at)latest.set(id,{v,at});
 }
 const rows={};
 for(const [id,v] of Object.entries(state.ans))if(latest.get(id)?.v!==v)rows['b'+id]=[id,v,0];
 return rows;
}
function rememberPractice(q,v){
 const journal=u.attempts??={};
 const old=legacyRows(u);
 if(old['b'+q.id])journal['b'+q.id]=old['b'+q.id];
 practiceToken='p'+Date.now()+'_'+Math.random().toString(36).slice(2,10);
 journal[practiceToken]=[q.id,v,Date.now()];
}
function answerLog(state=u){
 const rows=[];
 function add(token,id,value,at){
  const q=byId[id],ok=q.keyOption===value;
  rows.push({token,q,at,ok,why:ok?0:state.reasons?.[token]||0});
 }
 for(const e of state.history)for(const [id,v] of Object.entries(e.ans))add(examToken(e,id),id,v,e.finished);
 for(const [k,v] of Object.entries({...legacyRows(state),...state.attempts}))add(k,...v);
 return rows.sort((a,b)=>b.at-a.at);
}
function keepLegacyBeforeExam(e){
 const old=legacyRows(u);
 for(const id of Object.keys(e.ans))if(old['b'+id])(u.attempts??={})['b'+id]=old['b'+id];
}
function localDay(t){
 const d=new Date(t);
 return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
}
function mistakesReport(rows,now=Date.now()){
 const wrong=rows.filter(r=>!r.ok),counts=reasonLabels.map(()=>0);
 const weeks=Array.from({length:4},()=>counts.slice()),topics=new Map(),repeat=new Map();
 for(const r of wrong){
  counts[r.why]++;
  const age=localDay(now)-localDay(r.at);
  if(r.at&&age>=0&&age<28)weeks[3-Math.floor(age/7)][r.why]++;
  const t=r.q.topic;
  if(!topics.has(t))topics.set(t,{q:r.q,n:0,causes:reasonLabels.map(()=>0)});
  const g=topics.get(t);g.n++;g.causes[r.why]++;
  repeat.set(r.q.id,(repeat.get(r.q.id)||0)+1);
 }
 const total=wrong.length,tagged=total-counts[0],max=Math.max(...counts.slice(1));
 const leading=counts.map((n,i)=>i&&n===max?i:0).filter(Boolean);
 const enough=tagged>=5&&tagged*2>=total;
 const conclusion=!enough?'داده کافی نیست. برای تشخیص علت پرتکرار، دست‌کم ۵ غلط و حداقل نیمی از غلط‌ها را علت‌گذاری کن.':
  leading.length>1?'چند علت با تعداد برابر در صدرند. '+leading.map(i=>reasonLabels[i]).join('، '):
  'بیشترین علت ثبت‌شده «'+reasonLabels[leading[0]]+'» است. '+fa(max)+' مورد از '+fa(tagged)+' غلط علت‌دار.';
 return {wrong,total,tagged,counts,shares:counts.map(n=>total>=5?n/total:null),weeks,repeat,top:[...topics.values()].sort((a,b)=>b.n-a.n),conclusion};
}
function prioritizeReview(list){
 const {repeat}=mistakesReport(answerLog());
 const rank=q=>Math.max(0,(repeat.get(q.id)||0)-1);
 return list.sort((a,b)=>rank(b)-rank(a));
}
function reasonPicker(q,token){
 const picked=u.reasons?.[token]||0;
 return `<div class="whyBox" role="group" aria-label="علت اشتباه"><div class="row wraps"><b>کجا اشتباه شد؟</b><small>اختیاری · ${reasonLabels[picked]}</small></div>
 <div class="flex wraps">${reasonLabels.map((label,i)=>i?`<button type="button" aria-pressed="${i===picked}" class="chip ${i===picked?'active':''}" onclick="labelMistake(this,'${token}',${i})">${label}</button>`:'').join('')}
 ${picked?link('پاک کردن',`labelMistake(this,'${token}',0)`):''}</div>
 ${picked?coachAction(q,picked):'<small>مفهومی یعنی مطلب را بلد نبودی. اگر عجله داشتی، «زمان» را بزن.</small>'}</div>`;
}
function labelMistake(el,token,n){
 if(page==='test')return;
 const row=answerLog().find(r=>r.token===token&&!r.ok);
 if(!row)return;
 if(n)(u.reasons??={})[token]=n;else if(u.reasons)delete u.reasons[token];
 save();
 if(page==='mistakes'){
  const y=scrollY;
  const open=[...root.querySelectorAll('details[open]')].map(d=>d.id);
  render();for(const id of open)if(document.getElementById(id))document.getElementById(id).open=true;
  window.scrollTo(0,y);
 }else el.closest('.whyBox').outerHTML=reasonPicker(row.q,token);
}
function coachAction(q,n){
 const message=['','قاعده و مثال را بخوان، بعد از خودت بپرس چرا گزینه‌های دیگر رد می‌شوند.','اول واحدها را یکسان کن و در پایان جواب را تخمین بزن.','پیش از محاسبه، واژه‌های منفی و خواستهٔ آخر سؤال را جدا کن.','یک دور کوتاه با یک دقیقه برای هر سؤال تمرین کن.','دو گزینهٔ نزدیک را مقایسه کن و برای رد یکی دلیل بنویس.'];
 const count=Math.min(5,Q.filter(z=>z.lessonId===q.lessonId).length);
 const action=n===1?link('درس همین مبحث',`go('unit',${q.lessonId})`):n===4?
  (u.exam?link('ادامهٔ آزمون فعال',"go('test')"):link('آزمون '+fa(count)+' دقیقه‌ای',`timedDrill(${q.lessonId})`)):
  link('تمرین همین مبحث',`openTopic('${q.id}')`);
 return `<div class="coachAction"><span>${message[n]}</span> ${action}</div>`;
}
function timedDrill(id){
 const items=shuffle(Q.filter(q=>q.lessonId===id)).slice(0,5);
 start(items.map(q=>q.id),items.length,'تمرین سرعت · '+items[0].topic);
}
function coachNav(){
 return `<div class="coachNav flex wraps">${[['mistakes','تحلیل اشتباهات'],['mastery','نقشهٔ تسلط'],['planner','برنامهٔ مطالعه']].map(([k,t])=>ch(t,`go('${k}')`,'chip '+(page===k?'active':''))).join('')}</div>`;
}
function weekChart(weeks){
 return weeks.map((values,i)=>{
  const n=sum(values);
  return `<div class="week"><div class="row"><span>${['۲۲ تا ۲۸ روز اخیر','۱۵ تا ۲۱ روز اخیر','۸ تا ۱۴ روز اخیر','۷ روز اخیر'][i]}</span><b>${fa(n)} غلط</b></div>
  <div class="weekBar">${values.map((v,j)=>v?`<i style="flex:${v};background:${reasonColors[j]}"></i>`:'').join('')}</div>
  <small>${values.map((v,j)=>v?reasonLabels[j]+' '+fa(v):'').filter(Boolean).join(' · ')||'غلط تاریخ‌دار ثبت نشده'}</small></div>`;
 }).join('');
}
let mistakeLimit=12;
function mistakes(){
 const r=mistakesReport(answerLog());
 const repeats=[...r.repeat].filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1]);
 const top=r.top.slice(0,5);
 const peak=Math.max(...r.counts.slice(1)),leader=r.counts.indexOf(peak,1);
 const focus=r.tagged>=5&&2*r.tagged>=r.total?top.filter(t=>t.causes[leader]).sort((a,b)=>b.causes[leader]-a.causes[leader])[0]:null;
 return head('تحلیل اشتباهات','هر پاسخ غلط در تمرین یا آزمون پایان‌یافته یک بار شمرده می‌شود.')+coachNav()+
 `<section class="coachLead"><small>${fa(r.total)} غلط · ${fa(r.tagged)} علت ثبت‌شده</small><h2>${r.conclusion}</h2>
 <p>علت هر پاسخ را می‌توانی همین‌جا تغییر بدهی. از پاسخ‌های قدیمی فقط سابقهٔ قابل بازیابی را می‌شماریم.</p></section>
 ${focus?`<section class="coachLine focusAction"><b>قدم بعدی · ${esc(focus.q.topic)}</b>${coachAction(focus.q,leader)}</section>`:''}
 <div class="grid two coachGrid"><section class="card pad stack"><h2>سهم از همهٔ غلط‌ها</h2>
 ${r.total<5?'<small>داده کافی نیست. درصدها از ۵ غلط به بعد نمایش داده می‌شوند.</small>':''}
 ${[1,2,3,4,5,0].map(j=>`<div style="--c:${reasonColors[j]}"><div class="row wraps"><span class="legend">${reasonLabels[j]}</span><b>${fa(r.counts[j])}${r.total>=5?' · '+pct(r.counts[j],r.total):''}</b></div>${bar(r.counts[j],r.total||1)}</div>`).join('')}</section>
 <section class="card pad stack"><h2>روند چهار هفتهٔ اخیر</h2>${weekChart(r.weeks)}<small>خطاهای بدون تاریخ در روند نیامده‌اند. طول هر رنگ سهم آن علت در همان هفته است.</small></section></div>
 <div class="grid two coachGrid"><section class="card pad stack"><h2>مبحث‌های پرتکرار</h2>
 ${top.map(({q,n,causes})=>{
 const peak=Math.max(...causes.slice(1)),why=peak?causes.indexOf(peak,1):0;
 return `<div class="coachLine"><div class="row wraps">${link(esc(q.topic),`openTopic('${q.id}')`)}<b>${fa(n)} غلط</b></div><small>${S[q.s]} · ${reasonLabels[why]}</small>${why?coachAction(q,why):''}</div>`
 }).join('')||'<p>داده کافی نیست. دست‌کم یک پاسخ غلط لازم است.</p>'}</section>
 <section class="card pad stack"><h2>اشتباه تکرارشونده</h2><small>حداقل دو بار غلط در یک سؤال. در صف مرور، این موارد جلوترند و تاریخ مرور عوض نمی‌شود.</small>
 ${repeats.map(([id,n])=>`<div class="row wraps">${link(fa(id)+' · '+byId[id].topic,`go('practice','${id}')`)}<b>${fa(n)} بار</b></div>`).join('')||'<p>هنوز سؤال تکراری نداری.</p>'}</section></div>
 <section class="card pad stack"><h2>ثبت یا اصلاح علت</h2>${r.wrong.slice(0,mistakeLimit).map(({q,token,why,at})=>`<details class="recall" id="entry-${token}"><summary>${fa(q.id)} · ${esc(q.topic)} · ${reasonLabels[why]} <small>${at?new Date(at).toLocaleDateString('fa-IR'):'بدون تاریخ'}</small></summary>${reasonPicker(q,token)}${link('تمرین دوباره',`go('practice','${q.id}')`)}</details>`).join('')}
 ${r.total>mistakeLimit?ch('نمایش بیشتر','mistakeLimit+=20;render()'):''}${!r.total?btn('شروع تمرین','filterBank()'):''}</section>`;
}

// Coverage counts distinct questions. Accuracy uses all attempts, including retries.
function summarize(qs,rows,now){
 const distinct=new Set(rows.map(r=>r.q.id)).size,correct=rows.filter(r=>r.ok).length;
 const last=rows.reduce((a,b)=>Math.max(a,b.at),0);
 return {count:qs.length,distinct,coverage:distinct/qs.length,n:rows.length,correct,
  accuracy:distinct>=5?correct/rows.length:null,age:last?Math.max(0,localDay(now)-localDay(last)):null};
}
function masteryGroups(rows=answerLog(),now=Date.now()){
 const groups=new Map();
 for(const q of Q){
  if(!groups.has(q.lessonId))groups.set(q.lessonId,{qs:[],rows:[]});
  groups.get(q.lessonId).qs.push(q);
 }
 for(const row of rows)groups.get(row.q.lessonId).rows.push(row);
 return [...groups.values()].map(({qs,rows})=>{
  const q=qs[0],g=summarize(qs,rows,now);
  const freshness=1+Math.min(g.age??0,28)/28;
  return {...g,id:q.id,s:q.s,lesson:q.lessonId,topic:q.topic,subject:S[q.s],factor:(1.2-(g.accuracy??.5))*freshness};
 });
}
function scoreBand(rows,topicCount,now){
 // Last attempt per question in the past 56 days; compare two chronological halves.
 const recent=rows.filter(r=>r.at&&now>=r.at&&localDay(now)-localDay(r.at)<56).sort((a,b)=>a.at-b.at);
 const parts=[...new Map(recent.map(r=>[r.q.id,r])).values()].sort((a,b)=>a.at-b.at);
 if(parts.length<30||new Set(parts.map(r=>localDay(r.at))).size<3||new Set(parts.map(r=>r.q.lessonId)).size<Math.ceil(topicCount/2))return null;
 function bounds(sample){
  const n=sample.length,p=sample.filter(r=>r.ok).length/n,z=1.96;
  const mid=(p+z*z/(2*n))/(1+z*z/n);
  const d=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/(1+z*z/n);
  return [mid-d,mid+d].map(x=>Math.round(100*(4*x-1)/3));
 }
 const i=Math.floor(parts.length/2),a=bounds(parts.slice(0,i)),b=bounds(parts.slice(i));
 return {low:Math.min(a[0],b[0]),high:Math.max(a[1],b[1]),n:parts.length};
}
function subjectStats(s,rows,now=Date.now()){
 const qs=Q.filter(q=>q.s===s),own=rows.filter(r=>r.q.s===s),g=summarize(qs,own,now);
 return {...g,ready:g.distinct>=10?100*coef[s]*g.accuracy*g.coverage:null,
   forecast:scoreBand(own,new Set(qs.map(q=>q.lessonId)).size,now)};
}
function ageText(t){
 return !t.n?'شروع نشده':t.age===null?'تاریخ نامعلوم':!t.age?'امروز':fa(t.age)+' روز پیش';
}
function precision(t){
 return t.accuracy==null?(t.n?fa(t.correct)+' درست از '+fa(t.n):'—'):pct(t.accuracy,1);
}
function explainPlan(t){
 const info=t.accuracy==null?(t.n?'داده کافی نیست. برای دقت، ۵ سؤال متفاوت لازم است.':'هنوز شروع نکرده‌ای.'):
  'دقت '+precision(t)+' در '+fa(t.n)+' پاسخ.';
 return (t.count<5?'تعداد سؤال این مبحث برای سنجش دقت کافی نیست.':info)+(t.n?' آخرین تمرین '+ageText(t)+'.':'')+' ضریب '+fa(coef[t.s])+'، '+fa(t.count)+' سؤال در بانک'+(u.focus?.includes(t.s)?'، درس منتخب':'')+'.';
}
function dailyCard(plan=getPlan(1)){
 const t=plan.find(g=>u.deferred?.[g.id]!==today());
 if(!t)return `<div class="coachLine">همهٔ پیشنهادهای امروز را دیده‌ای. ${link('نمایش دوباره','deferToday()')}</div>`;
 const starter=!plan.some(g=>g.n);
 return `<div class="coachLine nextStep" style="--c:${colors[t.s]}" data-topic="${t.id}">
 <small>${starter?'برنامهٔ شروع':'پیشنهاد امروز'} · ${t.subject}</small>
 <h3>${esc(t.topic)}</h3><p>${explainPlan(t)}</p>
 <div class="flex wraps">${btn('تمرین مبحث',`openTopic('${t.id}')`)}${link('پیشنهاد بعدی',`deferToday('${t.id}')`)}</div></div>`;
}
function deferToday(id){
 if(id)(u.deferred??={})[id]=today();else u.deferred={};
 save();
 const box=$('#dailyCard');if(box)box.innerHTML=dailyCard();
}
function mastery(){
 const rows=answerLog(),groups=masteryGroups(rows);
 return head('نقشهٔ تسلط','۴۹ مبحث در ۸ درس · هر مبحث را برای تمرین انتخاب کن.')+coachNav()+
 `<section class="card pad stack coachInfo"><div id="dailyCard" aria-live="polite">${dailyCard(getPlan(1))}</div>
 <details><summary>امتیاز آمادگی و برآورد چگونه حساب می‌شوند؟</summary>
 <p>پوشش یعنی تعداد سؤال‌های متفاوتی که پاسخ داده‌ای تقسیم بر کل سؤال‌های آن درس یا مبحث. دقت یعنی تعداد پاسخ درست تقسیم بر همهٔ پاسخ‌ها، با احتساب تلاش دوباره. رنگ‌ها از ۵ سؤال متفاوت به بعد، دقت کمتر از ۵۰، ۵۰ تا زیر ۸۰ و دست‌کم ۸۰ درصد را نشان می‌دهند.</p>
 <p>امتیاز آمادگی = ۱۰۰ × ضریب درس × پوشش × دقت. دو نسبت در فرمول بین صفر و یک‌اند. سقف هر درس ۱۰۰ برابر ضریب آن است. مثلاً ضریب ۴، پوشش نصف و دقت ۸۰٪ یعنی ۱۶۰ از ۴۰۰. این امتیاز از ۱۰ سؤال متفاوت به بعد نمایش داده می‌شود.</p>
 <p>برای برآورد، آخرین پاسخ هر سؤال در ۵۶ روز اخیر را در دو نیمهٔ زمانی مقایسه می‌کنیم. از پایین‌ترین و بالاترین کران ویلسون با ضریب ۱٫۹۶ استفاده می‌کنیم و هر غلط را یک‌سوم نمرهٔ منفی می‌گیریم. نزده‌ها در این برآورد نیستند. انتخاب سؤال و تکرار آن می‌تواند بازه را خوش‌بینانه کند.</p></details>
 <small>داده کافی نیست؟ برای دقت ۵ و برای آمادگی ۱۰ سؤال متفاوت لازم است. هرجا تاریخ قدیمی در دسترس نیست، تازگی نامعلوم است.</small></section>
 ${order.map(s=>{
  const g=subjectStats(s,rows),band=g.forecast,items=groups.filter(t=>t.s===s);
  return `<section class="card pad stack space subjectMap" style="--c:${colors[s]}">
   <div class="row wraps"><div><small>ضریب ${fa(coef[s])} · ${fa(g.distinct)} از ${fa(g.count)} سؤال</small><h2>${S[s]}</h2></div>
   <div class="readiness">آمادگی · ${g.ready===null?'داده کافی نیست (۱۰ سؤال متفاوت)':fa(+g.ready.toFixed(1))+' از '+fa(100*coef[s])}</div></div>
   <div class="heatGrid">${items.map(t=>`<button class="heat ${t.accuracy===null?'neutral':t.accuracy<.5?'low':t.accuracy<.8?'mid':'high'}" onclick="openTopic('${t.id}')">
    <strong>${esc(t.topic)}</strong><small>${t.n?'آخرین تمرین · ':''}${ageText(t)}</small>
    <span class="row wraps"><span>پوشش ${t.n?pct(t.distinct,t.count):'—'}</span><span>دقت ${precision(t)}</span></span>
    ${bar(t.distinct,t.count)}<small>${fa(t.distinct)} از ${fa(t.count)} سؤال متفاوت</small></button>`).join('')}</div>
   <div class="forecast"><strong>برآورد بر اساس تمرین‌هایت، نه پیش‌گویی</strong><p>${band?`درصد خام تقریبی بین ${percent(band.low)} و ${percent(band.high)} با ${fa(band.n)} سؤال متفاوت`:`داده کافی نیست. حداقل ۳۰ سؤال متفاوت در ۳ روز و ${fa(Math.ceil(items.length/2))} مبحث طی ۵۶ روز گذشته لازم است.`}</p></div>
  </section>`;
 }).join('')}`;
}
