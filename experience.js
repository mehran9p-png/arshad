'use strict';
const artwork=['کرهٔ زمین روی کتاب زبان','کتاب باز در ایوان فیروزه‌ای','حجم‌های هندسی و خط‌کش','ساختار شاخه‌ای سازمان','ترازوی بازار و سکه‌ها','ماشین حساب و سکه','سپر ریسک و نمودار صعودی','دفتر ثبت حساب و مداد','سینی خالی مرور با نشان تأیید','تقویم مطالعه و جوانه','برگهٔ آزمون تکمیل‌شده','جام طلایی رسیدن به هدف'];
function picture(i,cls='stamp'){
 const large=i==='hero';
 return `<img class="${cls}" onload="this.classList.add('artReady')" loading="lazy" decoding="async" src="art/${i}.webp" width="${large?1800:1024}" height="${large?1200:1024}" alt="${large?'کتاب باز در کنار سکه‌ها و نمودار رشد':artwork[i]}">`;
}
function streakDays(){
 const d=new Date();let n=0;
 if(!u.days[today()])d.setDate(d.getDate()-1);
 while(u.days[d.toLocaleDateString('sv-SE')]){n++;d.setDate(d.getDate()-1)}
 return n;
}
function getPlan(days){
 const groups=masteryGroups();
 const weights=config.subjects.map((s,i)=>({...s,weight:s.weight*(u.focus?.includes(i)?1.5:1)}));
 return TarazStudy.studyPlan(groups,weights,days,u.goal);
}
function unitRow(t,label){
 return `<button class="unit" style="--c:${colors[t.s]}" onclick="openTopic('${t.id}')"><span>${t.topic}<small>${t.subject}</small></span><strong>${label}${ic('arrow',16)}</strong></button>`
}
function dashboard(){
 const d=Object.keys(u.days[today()]||{}).length,streak=streakDays(),reviews=Q.filter(isDue).length,flashDue=due().length,last=u.history[0],days=daysLeft();
 const plan=getPlan(1),weak=plan.filter(x=>x.accuracy!==null&&x.accuracy<1).slice(0,3);
 const resume=u.exam?"go('test')":u.resume?`go('practice','${u.resume}')`:u.unit!=null?`go('unit',${u.unit})`:`go('lesson',${u.last.join(',')})`;
 const milestone=d>=u.goal||streak>=7;
 return `<section class="dash"><div class="welcome">${picture('hero','cover')}<div><small>ارشد مدیریت مالی　 /　 کد ضریب ${fa(config.track)}</small>
 <h1>سلام، خوش آمدی</h1><p>${u.exam?'آزمونت هنوز ادامه دارد.':d>=u.goal?'به هدف امروز رسیدی. آفرین!':days>0?fa(days)+' روز تا آزمون، '+fa(u.goal-d)+' فعالیت تا هدف امروز':fa(Q.length)+' سؤال از '+fa(years.at(-1))+' تا '+fa(years[0])+' برای تمرین داری.'}</p>
 ${btn((u.exam?'ادامهٔ آزمون':u.resume||u.unit!=null||u.history.length||Object.keys(u.read).length?'ادامهٔ مطالعه':'شروع مطالعه')+ic('arrow'),resume)}</div></div>
 <div class="card pad stack progressBox"><div class="row"><h2>هدف امروز</h2>${link('تنظیم هدف',"go('planner')")}</div>
 <div class="row"><div class="ring" style="--val:${Math.min(100,d*100/u.goal)}%" title="فعالیت‌های امروز از هدف روزانه"><b><span data-num="${d}">${fa(d)}</span> / ${fa(u.goal)}</b></div>
 <div>${milestone?picture(11,'trophy'):''}<b><span data-num="${streak}">${fa(streak)}</span> روز پیاپی</b><small>زنجیرهٔ مطالعه</small></div></div>
 <div class="row wraps">${link(fa(reviews)+' سؤال مرور',"filterBank(-1,-1,0,'due')")}${link(fa(flashDue)+' فلش‌کارت',flashDue?'flashStart(-1,-1,true)':"go('review')")}</div></div></section>
 <div class="quick">${ch(ic('exam')+' آزمون جدید',"go('exam')") }${ch(ic('review')+' دفتر اشتباهات',"go('review')") }${!u.exam||u.exam.helpers?ch(ic('chart')+' فرمول و محاسبه','openTools()'):''}</div>
 ${coachNav()}
 <section class="dash panels"><div class="card pad"><div class="row wraps"><h2>برنامهٔ امروز</h2>${link('برنامهٔ کامل',"go('planner')")}</div>
 <div id="dailyCard" aria-live="polite">${dailyCard(plan)}</div>
 ${days>0?'<details><summary>سهم تمرین‌های امروز</summary>'+plan.filter(t=>t.suggested).map(t=>unitRow(t,fa(t.suggested)+' تمرین')).join('')+'</details>':link('ساخت برنامه','setup()')}</div>
 <div class="card pad"><h2>نیاز به تمرین بیشتر</h2>${weak.map(t=>unitRow(t,'دقت '+pct(t.accuracy,1))).join('')||`<div class="blankState">${picture(8)}<p>${plan.some(t=>t.n>t.correct)?'داده کافی نیست. برای مقایسهٔ دقت، از هر مبحث دست‌کم ۵ سؤال متفاوت پاسخ بده.':'هنوز پاسخ غلطی در آخرین پاسخ‌ها نیست.'}</p></div>`}
 <hr><div class="row wraps"><b>آخرین آزمون</b>${last?link(esc(last.title)+' · '+percent(score(last.ids.map(id=>byId[id]),last.ans).p),`go('result','${last.id}')`):link('اولین آزمون را بساز',"go('exam')")}</div></div></section>
 <div class="row space"><h2>درس‌های من</h2>${link('همهٔ مباحث',"go('book')")}</div>${subjects()}
 <div class="row space"><h2>دفترچه‌های کنکور</h2>${link('همهٔ سال‌ها',"go('sources')")}</div><div class="grid">${years.slice(0,4).map(y=>ch('کنکور '+fa(y)+tag(fa(countYear(y))+' سؤال'),`filterBank(-1,-1,${y})`,'card lift pad')).join('')}</div>`;
}
const lessonNames=Object.keys(Lessons);
function unit(id){
 if(!/^\d+$/.test(id)||!lessonNames[+id])return book();
 const t=lessonNames[id],a=Lessons[t],qs=Q.filter(q=>q.topic===t),q=qs[0];
 u.last=[q.s,q.b];u.unit=+id;u.resume=null;save();
 return head(t,S[q.s]+' · '+fa(qs.length)+' سؤال',link('فصل و یادداشت‌ها',`go('lesson',${q.s},${q.b})`))+
 `<section class="split" style="--c:${colors[q.s]}"><article class="card pad stack unitBody"><div class="row">${picture(q.s)}${btn('تمرین این مبحث',`openTopic('${q.id}')`)}</div>
 <h2>مفهوم</h2><p>${a.core}</p><h3>قاعدهٔ حل</h3><p>${formatSolution(a.rule)}</p>
 <div class="flat stack"><h3>مثال حل‌شده</h3>${a.example.split(' ← ').map(v=>`<p dir="auto">${v}</p>`).join('')}</div>
 <p class="tip"><b>دام آزمون　</b>${a.trap}</p><h2>خودت را بسنج</h2>
 ${a.cards.map(([front,back],i)=>`<details class="recall"><summary dir="auto">${front}</summary><p dir="auto">${back}</p></details>`).join('')}</article>
 <aside class="card pad stack"><h3>سؤال‌های این مبحث</h3><div class="unitQuestions">${qs.map(z=>ch(fa(z.y)+' · '+fa(z.n),`go('practice','${z.id}')`,'chip')).join('')}</div></aside></section>`;
}
function unitLinks(qs){
 return [...new Set(qs.map(q=>q.lessonId))].map(i=>ch(ic('book',17)+lessonNames[i],`go('unit',${i})`,'ghost soft')).join('');
}
let draft;
function setup(step=1){
 if(step===1)draft={goal:u.goal,target:u.target,focus:u.focus||[]};
 const labels=['تاریخ آزمونت را انتخاب کن','هر روز چند فعالیت انجام می‌دهی؟','روی کدام درس‌ها تمرکز می‌کنی؟'];
 const body=step===1?`<label>تاریخ هدف<input type="date" max="9999-12-31" required min="${today()}" id="when" value="${draft.target}"></label>`:step===2?`<label>تعداد تمرین و مرور روزانه<input type="number" required min="1" max="500" id="daily" value="${draft.goal}"></label>`:
 `<small>درس‌های منتخب یک و نیم برابر وزن می‌گیرند. برای وزن‌های عادی چیزی انتخاب نکن.</small>${order.map(s=>`<label class="focusRow"><input type="checkbox" value="${s}" ${draft.focus.includes(s)?'checked':''}>${S[s]}</label>`).join('')}`;
 pop(`<div class="stack"><div class="row">${tag('گام '+fa(step)+' از ۳')}${link('فعلاً رد شو','dismissIntro()')}</div><h2>${labels[step-1]}</h2>${body}${btn(step===3?'مشاهدهٔ برنامه':'ادامه',`advance(${step})`)}</div>`,'intro');
}
function advance(step){
 if(step===1||step===2){
  const input=$(step===1?'#when':'#daily');if(!input.reportValidity())return;
  if(step===1)draft.target=input.value;else draft.goal=+input.value;
  setup(step+1);return;
 }
 draft.focus=[...modal.querySelectorAll('input:checked')].map(e=>+e.value);
 Object.assign(u,draft);save();dismissIntro();go('planner');
}
function enhance(){
 document.body.dataset.page=page;
 for(const el of document.querySelectorAll('.icon:not([aria-label])'))el.setAttribute('aria-label',el.title||({'＋':'بزرگ‌نمایی','−':'کوچک‌نمایی'}[el.textContent]|| (el.getAttribute('onclick')?.includes('note(')?'یادداشت':'بستن')));
 for(const el of root.querySelectorAll('.bars button')){
  const y=el.getAttribute('onclick').split(',').pop().replace(')','');
  el.title='سال '+fa(y)+'، '+el.firstChild.textContent+' سؤال';el.setAttribute('aria-label',el.title);
 }
 for(const el of root.querySelectorAll('.bar'))el.title=el.parentElement.innerText.split('\n').slice(0,3).join(' · ');
 const motion=matchMedia('(prefers-reduced-motion: reduce), print');
 if(page==='test'||motion.matches)return;
 const ring=root.querySelector('.progressBox .ring');
 if(ring){
  const sweep=parseFloat(ring.style.getPropertyValue('--val'))*3.6;
  ring.style.setProperty('--sweep',sweep+'deg');
  ring.insertAdjacentHTML('afterbegin','<i class="half" aria-hidden="true"></i><i class="half" aria-hidden="true"></i>');
 }
 const start=performance.now();
 for(const el of root.querySelectorAll('[data-num]')){
  const final=el.textContent;
  el.style.minInlineSize=el.getBoundingClientRect().width+'px';
  el.setAttribute('aria-label',final);
  const frame=now=>{
   if(!el.isConnected)return;
   const f=Math.max(0,(now-start)/340);
   if(f>=1||motion.matches){el.textContent=final;return}
   el.textContent=fa(Math.round((1-(1-f)**3)*Number(el.dataset.num)));
   requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
 }
}
function dismissIntro(){
 try{localStorage.setItem('taraz-intro-v1','1')}catch{}
 modal.close();
}
function startExperience(){
 window.addEventListener('storage',syncProgress);
 modal.addEventListener('cancel',e=>{if(modal.classList.contains('intro')){e.preventDefault();dismissIntro()}});
 try{
  if(!localStorage.getItem('taraz-intro-v1')){
   if(page==='home'&&!localStorage.getItem(key)&&!u.exam)setup();
  }
 }catch{}
 document.addEventListener('keydown',e=>{
  if(page!=='test'||!u.exam||modal.open||e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,textarea,select'))return;
  const k=TarazStudy.normalize(e.key);
  if(['1','2','3','4'].includes(k))pick(+k);
  else if(k==='arrowleft')move(idx+1);
  else if(k==='arrowright')move(idx-1);
  else if((k==='f'||k==='ب')&&!e.repeat)mark(pool[idx].id);
  else return;
  e.preventDefault();
 });
 let x,y;
 document.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
 document.addEventListener('touchend',e=>{
  if(modal.open||!e.target.closest('.flash,.recall'))return;
  const dx=e.changedTouches[0].clientX-x;
  if(Math.abs(dx)<60||Math.abs(e.changedTouches[0].clientY-y)>Math.abs(dx)/2)return;
  const card=e.target.closest('.recall');
  if(card)card.open=!card.open;
  else if(page==='flash'){if(flipped)rate(dx>0?2:0);else{flipped=true;render()}}
 },{passive:true});
}
