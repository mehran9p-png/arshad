'use strict';
const $=s=>document.querySelector(s), root=$('#root'),modal=$('#modal'),fa=n=>String(n).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[+x]),pct=(n,d)=>fa(d?Math.round(100*n/d):0)+'٪',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),norm=s=>String(s).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replaceAll('ي','ی').replaceAll('ك','ک').replace(/[‌ ]/g,'').toLowerCase();
const S=config.subjects.map(s=>s.title),order=[5,6,7,4,2,3,1,0],coef=config.subjects.map(s=>s.weight),colors=['#a24dbe','#36846d','#3466cd','#d15f83','#da8129','#7253e2','#058c86','#4072d5'],years=config.years.map(x=>x.year).reverse(),byId=Object.fromEntries(Q.map(q=>[q.id,q])),key='taraz-finance-v1',today=()=>new Date().toLocaleDateString('sv-SE'),D=86400000;
const paths={home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',bank:'M3 5Q12 1 21 5V8Q12 12 3 8ZM3 8V13Q12 17 21 13V8M3 13V18Q12 23 21 18V13',exam:'M8 5H5V22H19V5H16M8 3H16V7H8ZM8 14L11 17L16 11',review:'M4 10A8.5 8.5 0 1 1 5 17M4 4V10H10M12 8V13L15 15',chart:'M4 19V12M10 19V6M16 19V10M22 19V3',moon:'M20 15A9 9 0 0 1 9 3A9.1 9.1 0 1 0 20 15Z',sun:'M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12M12 2V4M2 12H4M20 12H22M12 20V22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5',arrow:'M20 12H4M11 5L4 12L11 19',back:'M4 12H20M13 5L20 12L13 19',mark:'M6 3H18V21L12 17L6 21Z',check:'M4 13L9 18L20 6',note:'M5 20L9 19L21 7L17 3L5 15ZM14 6L18 10',zoom:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21M7 10H13M10 7V13',close:'M5 5L19 19M5 19L19 5',star:'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',target:'M21 12A9 9 0 1 1 12 3M17 12A5 5 0 1 1 12 7M12 12L21 3M17 3V7H21',0:'M2 5H13M8 2V5M11 5Q10 13 3 16M5 9Q7 13 11 15M12 21L17 9L22 21M14 17H20',1:'M3 21H21M5 21V12Q5 9 12 4Q19 9 19 12V21M12 4V2M10 21V16Q12 12 14 16V21M3 12H21',2:'M3 18V5M3 18H22M6 14L10 8L14 12L21 4M16 4H21V9',3:'M9 3H15V8H9ZM12 8V12M5 16V12H19V16M2 16H8V21H2ZM16 16H22V21H16Z',4:'M2 9L12 3L22 9ZM5 12V18M12 12V18M19 12V18M2 21H22',5:'M3 21H21M5 17V12M11 17V9M17 17V6M3 8L10 5L19 2',6:'M10 3A9 9 0 1 0 21 14H10ZM14 2V10H22Q21 3 14 2Z',7:'M5 2H19V22H5ZM8 6H16M8 11H9M12 11H13M16 11H16.1M8 15H9M12 15H13M16 15V19M8 19H9M12 19H13'};
function ic(k,n=19,fill=false){return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`}
let u,storageOK=true;

let toastId;
function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';clearTimeout(toastId);toastId=setTimeout(()=>$('#toast').style.display='none',2600)}
function save(){persistProgress();tools()}
function earn(id,x){
 const day=u.days[today()]??={};if(day[id])return;day[id]=x;
 if(Object.keys(day).length===u.goal)setTimeout(()=>toast('هدف امروز کامل شد. آفرین!'),350);
 else if(Object.keys(day).length===1&&streakDays()%7===0)toast(fa(streakDays())+' روز مطالعهٔ پیوسته!');
}
function tools(){
 const active=$('#tools').contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;
 document.documentElement.classList.toggle('dark',u.dark);
 $('meta[name="theme-color"]').content=u.dark?'#101220':'#6041d8';
 $('#tools').innerHTML=`<button class="chip" onclick="go('stats')">${ic('chart',16)} کارنامه</button><button class="icon" title="نشان‌شده‌ها" aria-label="نشان‌شده‌ها" onclick="filterBank(-1,-1,0,'star')">${ic('mark')}</button><button class="icon" title="تغییر پوسته" aria-label="تغییر پوسته" onclick="u.dark=!u.dark;save()">${ic(u.dark?'sun':'moon')}</button>`
 if(active)$('#tools [aria-label="'+active+'"]')?.focus({preventScroll:true});
}
const ch=(txt,fn,cl='ghost')=>`<button class="${cl}" onclick="${fn}">${txt}</button>`, btn=(txt,fn)=>ch(txt,fn,'btn'),link=(txt,fn)=>ch(txt,fn,'link'),tag=t=>`<span class="tag">${t}</span>`,head=(title,desc='',extra='')=>`<div class="row heading wraps"><div><h1>${title}</h1><div class="sub">${desc}</div></div>${extra}</div>`,bar=(x,y)=>`<div class="bar"><i style="width:${y?100*x/y:0}%"></i></div>`,sym=s=>`<span class="sym" style="--c:${colors[s]}">${ic(s,25)}</span>`,empty=t=>`<div class="empty card">${t}</div>`,sum=a=>a.reduce((x,y)=>x+y,0),shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const cards=L.flatMap((ls,s)=>ls.flatMap((a,b)=>[0,1].map(i=>({s,b,i,id:[s,b,i].join('-'),title:a[1+2*i],body:a[2+2*i]})))),topics=(s,b=-1)=>Q.filter(q=>q.s==s&&(b<0||q.b==b)),countRead=(s,b=-1)=>cards.filter(c=>c.s==s&&(b<0||c.b==b)&&u.read[c.id]).length,due=()=>cards.filter(c=>u.cards[c.id]?.date<calendarStart(1));
u=loadProgress()

const navs=[['home','خانه'],['book','درسنامه'],['bank','بانک سؤال'],['exam','آزمون'],['review','مرور']];
let page='';
function go(name,...args){const h=[name,...args].join('/');if(location.hash==='#'+h){render();window.scrollTo(0,0)}else location.hash=h}
function render(){
 if(modal.open)modal.close();let [name,...a]=location.hash.slice(1).split('/');if(!Object.hasOwn(views,name))name='home';if((name==='lesson'&&(!/^\d+$/.test(a[0])||!/^\d+$/.test(a[1])||!L[+a[0]]?.[+a[1]]))||
(name==='book'&&a[1]!==undefined&&(!/^\d+$/.test(a[1])||!L[+a[1]]))||
(name==='practice'&&!Object.hasOwn(byId,a[0]))||
(name==='test'&&!u.exam)){name='home';a=[]}
if(u.exam&&Date.now()>=u.exam.end){finish();return}
if(name==='bank'&&page!=='bank'&&page==='test')idx=0;
if(page==='test'&&name!=='test')pauseViewing();
page=name;
 tools();$('#nav').innerHTML=navs.map(([k,t])=>ch(ic(k)+t,`go('${k}')`,k===({lesson:'book',test:'exam',result:'exam',practice:'bank',flash:'review'}[name]||name)?'on':'')).join('');
 try{root.innerHTML=views[name](...a);enhance();if(name==='test'&&u.exam){clock();watchQuestion()}if(name==='exam'&&$('#ey'))available()}catch(e){console.error(e);root.innerHTML=empty('این صفحه در دسترس نیست. '+link('خانه',"go('home')"))}
 if(u.exam&&name!=='test')root.insertAdjacentHTML('afterbegin',`<div class="row flat" style="margin-bottom:14px">آزمونت هنوز در جریان است. ${link('ادامهٔ آزمون',"go('test')")}</div>`)
}
window.onhashchange=()=>{render();window.scrollTo(0,0)};
function pop(html,cls=''){modal.className=cls;modal.innerHTML=html;if(!modal.open)modal.showModal();modal.querySelectorAll('.icon').forEach(el=>el.setAttribute('aria-label',({'＋':'بزرگ‌نمایی','−':'کوچک‌نمایی'}[el.textContent]||'بستن')))}
modal.onclick=e=>{if(e.target===modal)modal.classList.contains('intro')?dismissIntro():modal.close()};
const closeBtn=ch(ic('close'),"modal.close()",'icon');
function subjects(){return `<div class="grid">${order.map(s=>{let r=countRead(s),n=cards.filter(c=>c.s===s).length;return `<button class="card subject" style="--c:${colors[s]}" onclick="go('lesson',${s},0)"><div class="row">${picture(s)}<span class="sub">ضریب ${fa(coef[s])}</span></div><h3>${S[s]}</h3><div class="row sub"><span>${fa(L[s].length)} فصل · ${fa(topics(s).length)} سؤال</span>${ic('arrow',17)}</div>${bar(r,n)}<div class="row sub" style="margin-top:7px">${r?fa(r)+' از '+fa(n)+' مفهوم':'شروع مطالعه'} <span>${pct(r,n)}</span></div></button>`}).join('')}</div>`}
function home(){return dashboard()}
function book(mode,s=5){s=+s;if(mode!=='summary')return head('درسنامه',fa(lessonNames.length)+' مبحث و '+fa(lessonNames.length*3)+' کارت خودآزمایی · '+fa(L.length)+' درس، '+fa(L.flat().length)+' فصل و '+fa(cards.length)+' مفهوم',link('خلاصهٔ مباحث',"go('book','summary')"))+subjects()+`<div class="card pad stack space"><h2>درس‌های مبحثی</h2>${order.map(s=>`<h3>${S[s]}</h3><div class="flex wraps">${unitLinks(topics(s))}</div>`).join('')}</div>`;
return head('خلاصهٔ مباحث','برای دیدن توضیح و تست‌های هر مبحث روی نام آن بزن.')+chips(s,"go('book','summary',@)")+`<div class="gap sec">${L[s].map((a,b)=>`<div class="card pad stack"><div class="row">${link(a[0],`go('lesson',${s},${b})`)}${tag(fa(topics(s,b).length)+' سؤال')}</div><p>${a[2]}</p><p>${a[4]}</p><div class="tip">${a[5]}</div></div>`).join('')}</div>`}
function chips(s,fn){return `<div class="flex wraps">${order.map(i=>ch(S[i],fn.replace('@',i),'chip '+(i==s?'active':''))).join('')}</div>`}
function breakdown(qs) {
 const groups=new Map();
 for(const q of qs){const k=q.topic;groups.set(k,(groups.get(k)||0)+1)}
 return '<details><summary style="cursor:pointer">فراوانی مباحث این فصل</summary>'+[...groups].sort((a,b)=>b[1]-a[1]).map(([t,n])=>'<div class="row"><span>'+esc(t)+'</span><small>'+fa(n)+' سؤال</small></div>').join('')+'</details>'
}
function lesson(s=5,b=0){
 s=+s;b=+b;let a=L[s][b],qs=topics(s,b),all=topics(s);u.resume=null;u.unit=null;u.last=[s,b];save();
 return head(S[s],fa(all.length)+' سؤال در '+fa(years.length)+' آزمون',link('همهٔ درس‌ها '+ic('back'),"go('book')"))+`<div class="split" style="grid-template-columns:var(--lesson-grid, minmax(0,1fr) 315px)"><article class="card lesson stack unitBody" style="--c:${colors[s]}"><div class="row wraps">${picture(s)}<b>درس مبحثی و خودآزمایی</b></div><div class="flex wraps">${unitLinks(qs)}</div><div class="row wraps">${tag('مبحث '+fa(b+1)+' از '+fa(L[s].length))}<small>${fa(qs.length)} سؤال · ${pct(qs.length,all.length)} از درس</small></div><h2>${a[0]}</h2>${breakdown(qs)}${[0,1].map(i=>{let id=[s,b,i].join('-');return `<hr><div class="row"><h3>${a[1+2*i]}</h3>${ch(ic('check',16)+(u.read[id]?'خوانده شد':'خواندم'),`readCard('${id}')`,'chip '+(u.read[id]?'active':''))}</div><p dir="auto">${a[2+i*2]}</p>`}).join('')}<div class="tip"><b>نکتهٔ آزمون</b><p>${a[5]}</p></div><div class="flex wraps">${btn('تست‌های این مبحث '+ic('arrow'),`filterBank(${s},${b})`)}${ch('یادداشت '+ic('note',16),`note('l${s}-${b}')`)}${link('فلش‌کارت',`flashStart(${s},${b})`)}</div><hr><h3>خودآزمایی تألیفی</h3><p dir="auto">${a[6]}</p><div class="gap grid two compact" id="sample">${shuffle([7,8,9,10]).map((v,i)=>`<button class="option" data-correct="${v==7}" onclick="sample(this,${s},${b})"><b>${fa(i+1)}</b><span dir="auto">${a[v]}</span></button>`).join('')}</div><div id="why"></div><hr><div class="row wraps">${b?link('مبحث قبلی',`go('lesson',${s},${b-1})`):''}${b<L[s].length-1?btn('مبحث بعدی '+ic('arrow'),`go('lesson',${s},${b+1})`):btn('انتخاب درس',"go('book')")}</div></article><aside class="gap"><div class="card pad stack"><h3>فهرست مباحث</h3><div class="list">${L[s].map((t,i)=>ch(t[0]+`<small>${pct(topics(s,i).length,all.length)}</small>`,`go('lesson',${s},${i})`,b===i?'on':'')).join('')}</div></div><div class="card pad stack"><h3>تعداد سؤال در هر سال</h3><small>تعداد سؤال به تفکیک سال · از ${fa(years.at(-1))} تا ${fa(years[0])}</small><div class="bars" style="--c:${colors[s]}">${years.slice().reverse().map(y=>{const n=qs.filter(q=>q.y===y).length;return ch(fa(n)+`<i style="height:${2+66*n/Math.max(...years.map(y=>qs.filter(q=>q.y===y).length))}px"></i>`+fa(String(y).slice(-2)),`filterBank(${s},${b},${y})`,'')}).join('')}</div><small>با انتخاب هر ستون، سؤال‌های آن سال را ببین.</small></div></aside></div>`
}
function calendarStart(offset){
 const day=new Date();day.setHours(0,0,0,0);day.setDate(day.getDate()+offset);return day.getTime();
}
function readCard(id){u.read[id]=!u.read[id];if(u.read[id]){u.cards[id]??={date:calendarStart(1),level:0};earn('r'+id,10)}else if(u.cards[id]?.level===0)delete u.cards[id];save();let y=scrollY;render();scrollTo(0,y)}
function sample(el,s,b){if($('#why').innerHTML)return;for(let e of $('#sample').children)if(e.dataset.correct==='true')e.classList.add('ok');if(el.dataset.correct==='false')el.classList.add('no');$('#why').innerHTML=`<div class="flat">${L[s][b][11]}</div>`;earn('sample'+s+'-'+b,5);save()}
function note(id){pop(`<div class="row"><h3>یادداشت من</h3>${closeBtn}</div><textarea rows="7" maxlength="4000" id="memo" placeholder="نکته یا روش حل را بنویس…">${esc(u.notes[id])}</textarea>${btn('ذخیره',`storeNote('${id}')`)}`)}
function storeNote(id){let t=$('#memo').value.trim();if(t)u.notes[id]=t;else delete u.notes[id];save();modal.close();toast('یادداشت ذخیره شد');if(page==='stats')render()}
function formatSolution(s){return esc(s).replace(/~([^~]+)~/g,'<bdi dir="ltr">$1</bdi>')}
function disputeWarning(q){
 return Object.hasOwn(NOTES,q.id)?`<aside class="caution dispute" role="note"><strong>⚠ سؤال محل اختلاف</strong><div>روش درست ممکن است به گزینهٔ کلید نرسد. ${esc(NOTES[q.id])}</div></aside>`:'';
}
function solutionText(q){
 return `<details open class="solution"><summary>حل تشریحی · ${esc(q.topic)}</summary>${disputeWarning(q)}<div class="tip reading">${formatSolution(q.solution)}</div></details>
 <small>دفترچهٔ <bdi>${q.booklet}</bdi> · ${esc(q.originalTopic||q.topic)}</small>
 <div class="flex wraps">${link('درس مبحث و خودآزمایی',`go('unit',${q.lessonId})`)}${link('مرور فصل',`go('lesson',${q.s},${q.b})`)}</div>`;
}
let f={s:-1,b:-1,y:0,mode:'all',search:''},pool=[],idx=0,revealed=false,chosen=0,reviewing=null,pg=0;
function filterBank(s=-1,b=-1,y=0,mode='all'){f={s,b,y,mode,search:''};idx=0;go('bank')}
const options=(a,v)=>a.map(([i,t])=>`<option value="${i}" ${i==v?'selected':''}>${t}</option>`).join(''),select=(id,label,a,v,change='')=>`<label>${label}<select id="${id}" onchange="${change}">${options(a,v)}</select></label>`,yearOpts=years.map(y=>[y,fa(y)]),subOpts=order.map(s=>[s,S[s]]);
function bank(){
 let bs=f.s<0?[]:L[f.s].map((t,b)=>[b,t[0]]);
 return head('بانک سؤال','سؤال‌های اصلی دفترچه، با امکان تمرین و مرور پاسخ‌ها',link('دفترچه و کلیدها',"go('sources')"))+`<section class="card mini stack">${f.exact?ch(esc(f.exact)+" ×","f.exact=null;idx=0;render()","chip active"):""}<div class="form">${select('sub','درس',[[-1,'همهٔ درس‌ها'],...subOpts],f.s,"f.exact=null;f.s=+this.value;f.b=-1;idx=0;render()")}${select('topic','مبحث',[[-1,'همهٔ مباحث'],...bs],f.b,"f.exact=null;f.b=+this.value;idx=0;render()")}${select('year','سال',[[0,'همهٔ سال‌ها'],...yearOpts],f.y,"f.y=+this.value;idx=0;render()")}${select('type','وضعیت',[['all','همهٔ سؤال‌ها'],['star','نشان‌شده'],['wrong','اشتباه'],['new','بی‌پاسخ'],['note','یادداشت‌دار'],['done','دارای توضیح'],['disputed','سؤال‌های محل اختلاف'],['guess','حدسی'],['due','مرور امروز'],['notebook','دفتر اشتباهات']],f.mode,"f.mode=this.value;idx=0;render()")}<label>جست‌وجو<input id="search" value="${esc(f.search)}" placeholder="شماره یا کلیدواژه…" oninput="f.search=this.value;idx=0;refreshBank()"></label></div></section><div id="play" class="sec">${bankBody()}</div>`
}
const searchIndex=new Map();
function bankBody(){
 const query=f.search.trim();
 pool=Q.filter(q=>(!f.exact||q.topic===f.exact)&&(f.s==-1||q.s==f.s)&&(f.b==-1||q.b==f.b)&&(!f.y||q.y==f.y)&&({
 all:1,disputed:Object.hasOwn(NOTES,q.id),star:u.stars[q.id],wrong:isWrong(q),new:!u.ans[q.id],note:u.notes[q.id],done:!!q.solution,
 guess:u.confidence[q.id]==='guess',due:isDue(q),notebook:reviewSet(q)})[f.mode]&&
 (!query||TarazStudy.matches({year:q.y,number:q.n,code:q.booklet,subject:S[q.s],chapter:L[q.s][q.b][0],topic:q.topic,keywords:[q.keywords,q.originalTopic,q.id]},query,searchIndex,q.id)));
 if(['notebook','due','wrong'].includes(f.mode))prioritizeReview(pool);
 idx=Math.min(idx,Math.max(0,pool.length-1));intent='';chosen=0;revealed=false;pg=0;reviewing=null;
 if(pool.length){u.resume=pool[idx].id;save()}return pool.length?player():empty('سؤالی با این فیلترها پیدا نشد. '+link('نمایش همه',"filterBank()"))}
function refreshBank(){$('#play').innerHTML=bankBody()}
function practice(id){if(Object.hasOwn(byId,id)){u.resume=id;save()}pool=[byId[id]].filter(Boolean);idx=0;intent='';chosen=0;revealed=false;pg=0;reviewing=null;return pool.length?`<div id="play">${player()}</div>`:bank()}
function mark(id){
 if(page==='test'&&(!u.exam||Date.now()>=u.exam.end))return finish();
 const flags=page==='test'?u.exam.flags:u.stars;
 flags[id]=!flags[id];
 if(page!=='test'){
  if(flags[id])u.reviews[id]??=TarazStudy.nextReview(today());
  else if(!isWrong(byId[id])&&u.confidence[id]!=='guess')delete u.reviews[id];
 }
 save();updatePlayer();toast(flags[id]?'نشان شد':'از نشان‌ها برداشته شد');
}
function paper(q){
 const p=pg||q.p,src='pages/'+q.y+'-'+p+'.webp',clip=q.s!==0&&p===q.p;
 return `<div class="row wraps"><div class="flex wraps"><small>صفحهٔ ${fa(p)}</small>${p>2&&poolPage(q.y,p-1)?link('صفحهٔ قبل',`switchPg(${p-1})`):''}${p!==q.p?link('بازگشت به سؤال',`switchPg(0)`):''}${poolPage(q.y,p+1)&&p<q.p+1?link('صفحهٔ بعد',`switchPg(${p+1})`):''}</div>${link(ic('zoom',17)+' صفحهٔ کامل',`zoom('${src}')`)}</div>${clip?cropImage(q,src):`<button class="paper english" onclick="zoom('${src}',0,false)"><img decoding="async" src="${src}" onload="this.parentElement.classList.add('ready')" alt="${S[q.s]} سؤال ${fa(q.n)}، صفحهٔ ${fa(p)} سال ${fa(q.y)}"></button>`}`
}
const poolPage=(y,p)=>Q.some(q=>q.y===y&&q.p===p);
function switchPg(p){pg=p;$('#paper').innerHTML=paper(pool[idx])}
function zoom(src,top=null,rtl=true){pop(`<div class="row"><div class="flex">${ch('＋',"zoomBy(1.3)",'icon')}${ch('−',"zoomBy(1/1.3)",'icon')}${link('اندازهٔ اصلی',"$('#bigpage').style.width='100%'")}</div>${closeBtn}</div><div class="zoom"><img id="bigpage" src="${src}" alt="تصویر کامل"></div>`,'viewer');
 if(top===null)return;
 const z=$('#bigpage'),v=$('.zoom');
 z.style.width=Math.max(100,Math.min(360,98000/v.clientWidth))+'%';
 z.decode().then(()=>{
  v.scrollTop=top*z.clientWidth/1200;
  v.scrollLeft=rtl?Math.max(0,z.clientWidth*.96-v.clientWidth):0;
 }).catch(()=>{});
}
function zoomBy(x){
 const z=$('#bigpage'),v=$('.zoom'),w=z.clientWidth||1,y=v.scrollTop,c=v.scrollLeft+v.clientWidth/2;
 z.style.width=Math.max(100,Math.min(400,(parseFloat(z.style.width)||100)*x))+'%';
 const k=z.clientWidth/w;
 v.scrollTop=y*k;v.scrollLeft=c*k-v.clientWidth/2;
}
function player(){
 const size=180,first=Math.floor(idx/size)*size;

 const q=pool[idx],ex=page==='test'?u.exam:null,solved=reviewing||revealed,sel=ex?ex.ans[q.id]:reviewing?reviewing.ans[q.id]:chosen,a=L[q.s][q.b];
 return ` ${ex?`<div class="live"><div class="row"><b>سؤال ${fa(idx+1)} از ${fa(pool.length)}</b><span class="clock" id="timer" aria-label="زمان باقی‌مانده"></span></div>${bar(idx+1,pool.length)}</div>`:''}<div class="split test"><div class="gap"><section class="card pad stack"><div class="row wraps"><div class="flex wraps">${tag('کنکور '+fa(q.y))}<h3>سؤال ${fa(q.n)}</h3><span class="sub">${S[q.s]}</span></div><div class="flex">${!ex?ch(ic('note',18),`note('${q.id}')`,'icon').replace('<button','<button aria-label="یادداشت" title="یادداشت"'):''}<button class="icon" aria-label="نشان‌گذاری" title="نشان‌گذاری" id="star" onclick="mark('${q.id}')">${ic('mark',20,(ex?.flags??u.stars)[q.id])}</button></div></div><div id="paper" class="stack">${paper(q)}</div>${q.s===0?`<small>شمارهٔ ${fa(q.n)} را در تصویر پیدا کن. برای متن مشترک، صفحهٔ قبل را هم می‌توانی ببینی.</small>`:''}${confidenceUI(q,ex)}<div class="choices">${[1,2,3,4].map(v=>ch(`<span>گزینه</span><b>${fa(v)}</b>`,solved?'':`pick(${v})`,'option '+(solved?(answer(q)===v?'ok':sel===v?'no':''):sel===v?'sel':''))).join('')}</div>
 ${solved?`<div class="flat stack"><div class="row wraps"><b class="good">${ic('check')} کلید ${fa(q.y)} · ${'گزینهٔ '+fa(answer(q))}</b><span class="${!sel?'muted':sel===answer(q)?'good':'bad'}">${!sel?'بدون پاسخ':sel===answer(q)?'پاسخ درست':'انتخاب شما، گزینهٔ '+fa(sel)}</span></div>${sel&&sel!==answer(q)?reasonPicker(q,reviewing?examToken(reviewing,q.id):practiceToken):""}${solutionText(q)}<p class="tiny"><b>نکتهٔ فصل · </b>${a[5]}</p><div class="flex wraps">${sourceKey(q.y,q.n)}${q.ref?`<a href="${q.ref}" target="_blank" rel="noopener">حل در کنکور استادی ↗</a>`:''}${!reviewing?link('تلاش دوباره','move(idx)'):''}</div></div>`:''}
 <div class="row wraps">${ch(ic('back')+'قبلی','move(idx-1)','ghost').replace('<button',idx===0?'<button disabled':'<button')}${ex?link('پاک کردن پاسخ','pick(0)'):solved?'':link('نمایش کلید','pick(0)')}${idx<pool.length-1?btn('بعدی '+ic('arrow'),'move(idx+1)'):ex?btn('پایان آزمون','confirmFinish()'):reviewing?btn('کارنامه',"go('stats')"):btn('از ابتدا','move(0)')}</div></section></div>
 <aside class="card pad sticky stack">${ex?`<small>پاسخ با ۱ تا ۴ · بعدی ← و قبلی → · نشان با F</small>`:''}<div class="row"><h3>${reviewing?'مرور پاسخ‌ها':'پاسخ‌برگ'}</h3>${tag(fa(idx+1)+' از '+fa(pool.length))}</div>${bar(idx+1,pool.length)}<div class="questions">${pool.slice(first,first+size).map((z,j)=>{let i=first+j,v=(ex||reviewing||u).ans[z.id];return ch(fa(z.n),`move(${i})`,'num '+((ex?.flags??u.stars)[z.id]?'flagged ':'')+(idx===i?'current':v?(ex?'filled':v===answer(z)?'filled':'wrong'):'')).replace('<button',`<button title="کنکور ${fa(z.y)} · ${S[z.s]}"`)}).join('')}</div>${pool.length>size?`<div class="row">${first?link('بخش قبل',`move(${first-size})`):''}<small>${fa(first+1)} تا ${fa(Math.min(pool.length,first+size))}</small>${first+size<pool.length?link('بخش بعد',`move(${first+size})`):''}</div>`:''}<small>${ex?fa(Object.keys(ex.ans).length)+' پاسخ ثبت شده · نوار نارنجی نشانهٔ مرور است.':'اعداد، شمارهٔ سؤال در دفترچهٔ اصلی هستند.'}</small>${ex?ch('پایان و تصحیح','confirmFinish()','ghost full'):reviewing?ch('بازگشت به نتیجه',`go('result','${reviewing.id}')`,'ghost full'):ch('آزمون از این سؤال‌ها',"go('exam','filtered')",'ghost soft full')}${(!u.exam||u.exam.helpers)?ch('فرمول و ماشین‌حساب','openTools()'):''}</aside></div>`
}
function updatePlayer(){
 const focused=$('#play').contains(document.activeElement)?document.activeElement:null;
 const action=focused?.getAttribute('onclick'),option=focused?.closest('.option');
 const position=option?[...$('.choices').children].indexOf(option):-1;
 let top=$('.questions')?.scrollTop||0;$('#play').innerHTML=player();if(page==='test')clock();let list=$('.questions'),cur=$('.current');list.scrollTop=top;let y=cur.getBoundingClientRect().top-list.getBoundingClientRect().top;if(y<0||y>list.clientHeight-44)list.scrollTop+=y-list.clientHeight/2;if(page==='test')clock();
 if(focused){
  const next=position>=0?$('.choices').children[position]:[...$('#play').querySelectorAll('button')].find(b=>b.getAttribute('onclick')===action);
  (next&&!next.disabled?next:$('.num.current'))?.focus({preventScroll:true});
 }
}
function move(i){if(i<0||i>=pool.length)return;idx=i;if(page==='bank'){u.resume=pool[idx].id;save()}pg=0;revealed=false;intent='';chosen=0;if(page==='test'){if(!u.exam||Date.now()>=u.exam.end)return finish();collectTime(true);u.exam.i=i;save();watchQuestion()}updatePlayer();window.scrollTo(0,Math.max(0,$('#play').getBoundingClientRect().top+scrollY-90))}
function pick(v){
 const q=pool[idx];
 if(page==='test'){
  const e=u.exam;if(!e||Date.now()>=e.end)return finish();
  collectTime();if(v)e.ans[q.id]=v;else{delete e.ans[q.id];delete e.confidence[q.id]}
 }else{
  chosen=v;revealed=true;
  if(v){rememberPractice(q,v);saveAnswer(q,v,intent||undefined)}
 }
 save();updatePlayer();if(page!=='test'&&v===answer(q))toast('آفرین، درست پاسخ دادی.');
}
let examIds=[];
function exam(mode){
 let pre=mode==='filtered'&&pool.length>0;
 if(pre)examIds=pool.map(q=>q.id);
 return head('آزمون','نمرهٔ منفی یک‌سوم · امکان بازگشت و تغییر پاسخ',link('کارنامه‌های قبلی',"go('stats')"))+`<div class="split"><div class="gap"><div class="card pad stack"><h2>آزمون سالانه</h2><p class="sub">سؤال‌های همهٔ درس‌های مدیریت مالی به ترتیب شمارهٔ دفترچه</p><div class="grid two">${years.map(y=>ch(`<span>کنکور ${fa(y)}</span><small>${fa(countYear(y))} سؤال · ${fa(yearInfo[y].minutes)} دقیقه</small>${ic('arrow',16)}`,`startYear(${y})`,'ghost row lift')).join('')}</div></div></div><aside class="card pad stack ${pre?'phoneFirst':''}"><h2>آزمون سفارشی</h2><div class="stack" id="builder">${pre?tag(fa(examIds.length)+' سؤال از فیلتر بانک'):select('ey','سال',[[0,'تمام سال‌ها'],...yearOpts],0,'available()')+`<div class="list">${order.map(s=>`<label class="flex"><input type="checkbox" value="${s}" checked onchange="available()" style="width:18px;height:18px;accent-color:#6747e2">${S[s]}</label>`).join('')}</div>`+link('انتخاب همه / هیچ‌کدام','toggleAll()')}<label>تعداد سؤال<input type="number" id="size" min="1" value="${pre?Math.min(examIds.length,20):20}"></label><label>زمان به دقیقه<input type="number" id="mins" value="25" min="1" max="360"></label><div id="available" class="sub"></div>${btn('شروع آزمون',`custom(${!!pre})`)}</div></aside></div>`
}
function toggleAll(){let box=[...document.querySelectorAll('#builder input[type=checkbox]')],v=!box.every(e=>e.checked);box.forEach(e=>e.checked=v);available()}
function available(){let ss=[...document.querySelectorAll('#builder input[type=checkbox]:checked')].map(e=>+e.value);let a=Q.filter(q=>ss.includes(q.s)&&(!+$('#ey').value||q.y==$('#ey').value));$('#available').textContent=fa(a.length)+' سؤال در دسترس';return a.map(q=>q.id)}
function custom(pre){let ids=pre?examIds:available(),n=+$('#size').value,t=+$('#mins').value;if(!(n>0&&n<=ids.length&&Number.isInteger(n)&&t>=1&&t<=360&&Number.isInteger(t)))return toast('تعداد سؤال و زمان را بررسی کن.');start(shuffle(ids).slice(0,n),t,'آزمون سفارشی')}
function startYear(y){start(Q.filter(q=>q.y===y).map(q=>q.id),yearInfo[y].minutes,'کنکور '+fa(y))}
let pending;
function start(ids,t,title){if(u.exam)return go('test');pending={ids,t,title};pop(`<div class="stack"><div class="row"><h2>${title}</h2>${closeBtn}</div><p>${fa(ids.length)} سؤال در ${fa(t)} دقیقه. هر پاسخ غلط یک‌سوم امتیاز پاسخ درست را کم می‌کند. بی‌پاسخ نمره ندارد.</p><label class="flex"><input id="helpers" type="checkbox" style="width:20px"> استفاده از برگه‌فرمول و ماشین‌حساب</label><div class="tip">بعد از شروع، حتی با بستن صفحه زمان ادامه دارد.</div>${btn('شروع و فعال‌کردن زمان‌سنج','begin()')}</div>`)}
function begin(){if(!pending||u.exam)return;const started=Date.now();u.exam={...pending,spent:{},id:String(started),end:started+pending.t*60000,ans:{},flags:{},confidence:{},helpers:$('#helpers').checked,i:0};pending=null;save();modal.close();go('test')}
function test(){let e=u.exam;if(!e)return exam();idx=e.i;pool=e.ids.map(id=>byId[id]);reviewing=null;pg=0;revealed=false;return `<div id="play">${player()}</div>`}
function clock(){let e=u.exam;if(!e)return;let el=$('#timer');if(!el)return;let t=TarazStudy.secondsLeft(e.end);el.textContent=fa(Math.floor(t/60)+':'+String(t%60).padStart(2,'0'));el.classList.toggle('bad',t<60)}
setInterval(()=>{if(u.exam){if(Date.now()>=u.exam.end)finish();else if(page==='test')clock()}},500);
function confirmFinish(){pop(`<div class="stack"><div class="row"><h3>آزمون را تمام می‌کنی؟</h3>${closeBtn}</div><p>${fa(u.exam.ids.length-Object.keys(u.exam.ans).length)} سؤال بدون پاسخ مانده است.</p>${btn('تصحیح و نمایش نتیجه','finish()')} ${ch('ادامهٔ آزمون','modal.close()')}</div>`)}
function finish(){
 const id=u.exam?.id;if(!id)return;
 collectTime(true);
 // A second tab may have saved an answer before its storage event arrived.
 try{if(localStorage.getItem(key)!==lastRaw)persistProgress()}catch{}
 if(u.exam?.id!==id){render();return}
 const e=u.exam;keepLegacyBeforeExam(e);
 e.finished=Date.now();u.history.unshift(e);u.exam=null;
 for(const id of e.ids){
  if(e.flags[id]){u.stars[id]=true;u.reviews[id]??=TarazStudy.nextReview(today())}
  if(e.ans[id])saveAnswer(byId[id],e.ans[id],e.confidence[id]);
 }
 save();modal.close();go('result',e.id);
}
function score(list,answers){
 let ok=0,bad=0;
 for(const q of list)if(answers[q.id])answers[q.id]===answer(q)?ok++:bad++;
 return {ok,bad,eligible:list.length,skip:list.length-ok-bad,p:list.length?100*(3*ok-bad)/(3*list.length):null};
}
const percent=x=>x==null?"بدون نمره":`<bdi dir="ltr">${fa(+x.toFixed(2)).replace('-','−').replace('.','٫')}٪</bdi>`,tiles=a=>`<div class="grid">${a.map(([n,v])=>`<div class="card stat"><span class="sub">${n}</span><b>${v}</b></div>`).join('')}</div>`;
function result(id){let e=u.history.find(z=>z.id===id);if(!e)return stats();let qs=e.ids.map(i=>byId[i]),r=score(qs,e.ans);
 return picture(10,'finished')+head(esc(e.title),'درصد خام بدون ضریب · ۱۰۰ × (۳ × درست − غلط) ÷ (۳ × کل سؤال‌ها)',link('همهٔ کارنامه‌ها',"go('stats')"))+tiles([['درصد خام',percent(r.p)],['درست',fa(r.ok)],['غلط',fa(r.bad)],['نزده',fa(r.skip)]])+`<div class="card pad stack space"><div class="row wraps"><h2>عملکرد درس به درس</h2>${btn('مرور پاسخ‌ها',`go('answers','${id}')`)}</div>${order.map(s=>{let a=qs.filter(q=>q.s===s),z=score(a,e.ans);return a.length?`<div class="flat edge" style="--c:${colors[s]}"><div class="row"><b>${S[s]}</b>${percent(z.p)}</div><small>${fa(z.ok)} درست · ${fa(z.bad)} غلط · ${fa(z.skip)} نزده</small>${bar(z.ok,z.eligible)}</div>`:''}).join('')}<small>درصد خام با نمرهٔ منفی محاسبه شده است. نوارها سهم پاسخ درست از سؤال‌های قابل تصحیح هر درس را نشان می‌دهند.</small>${r.bad?ch('فقط پاسخ‌های غلط',`go('answers','${id}','wrong')`):''}<div class="flex wraps">${ch('چاپ آزمون',`printExam('${id}',false)`)}${ch('چاپ پاسخ‌نامه',`printExam('${id}',true)`)}</div></div>${timingView(e)}${showPerformance(qs,e.ans,e.confidence)}`
}
function answers(id,mode,position){reviewing=u.history.find(e=>e.id===id);if(!reviewing)return stats();pool=reviewing.ids.map(i=>byId[i]).filter(q=>!mode||mode==='all'||reviewing.ans[q.id]&&reviewing.ans[q.id]!==q.keyOption);pg=idx=0;if(mode==='all'&&Number.isInteger(+position)&&pool[+position])idx=+position;return pool.length?`<div id="play">${player()}</div>`:stats()}
function review(){return head('مرور و فلش‌کارت','بعد از زدن «خواندم»، مفهوم برای فردا برنامه‌ریزی می‌شود.')+notebook()+`<div class="card pad stack"><div class="row wraps"><div><h2>${fa(due().length)} کارت برای امروز</h2><p class="sub">مرور در فاصله‌های ۱، ۵، ۱۴ و ۳۰ روزه · هر نوبت تا ۱۵ کارت</p></div>${btn(due().length?'شروع مرور امروز':'تمرین کارت‌های تازه',due().length?'flashStart(-1,-1,true)':'flashStart(-1)')}</div>${bar(Object.keys(u.cards).length,cards.length)}<small>${fa(Object.keys(u.cards).length)} از ${fa(cards.length)} کارت وارد چرخهٔ مرور شده‌اند.</small></div><div class="row space"><h2>مرور آزاد درس‌ها</h2>${link('اشتباهات من',"filterBank(-1,-1,0,'wrong')")}</div><div class="grid two compact">${order.map(s=>ch(`<span class="flex">${sym(s)} ${S[s]}</span><small>${fa(cards.filter(c=>c.s===s).length)} کارت</small>`,`flashStart(${s})`,'card row lift mini')).join('')}</div>`}
let queue=[],retry=[],round=1,flipped=false,done=0;
function flashStart(s,b=-1,d=false){queue=shuffle((d?due():cards).filter(c=>(s<0||c.s==s)&&(b<0||c.b==b)));if(!d)queue.sort((a,b)=>Number(!!u.cards[a.id])-Number(!!u.cards[b.id]));queue=queue.slice(0,15);round=1;retry=[];done=0;flipped=false;go('flash')}
function flash(){if(!queue.length)return `<div class="card pad center stack"><h2>${done?'پایان مرور':'مرور کارت‌ها'}</h2><p>${fa(done)} پاسخ ثبت شد.</p>${btn('بازگشت به مرور',"go('review')")}</div>`;
 let c=queue[0];return `<div class="front stack"><div class="row">${tag('دور '+fa(round)+' · '+fa(queue.length)+' کارت مانده')}${link('خروج',"go('review')")}</div><article class="card pad flash"><small>ورق بزن · پس از نمایش پاسخ، راست یعنی بلدم و چپ یعنی نمی‌دانم.</small><small>${S[c.s]} / ${L[c.s][c.b][0]}</small><h2>${c.title}</h2>${flipped?`<p class="reading">${c.body}</p><div class="tip">${L[c.s][c.b][5]}</div>`:'<p class="muted">مفهوم را با کلمات خودت توضیح بده.</p>'}</article><div class="flex wraps" style="justify-content:center">${flipped?ch('نمی‌دانم','rate(0)')+ch('با تردید','rate(1)')+btn('بلدم','rate(2)'):btn('نمایش پاسخ','flipped=true;render()')}</div></div>`}
function rate(v){let c=queue.shift(),o=u.cards[c.id],k=v===2?Math.min(3,(o?.level??-1)+1):0;if(!v&&round===1)retry.push(c);u.cards[c.id]={date:calendarStart([1,5,14,30][k]),level:k};earn('flash'+c.id,5);save();done++;flipped=false;if(!queue.length&&retry.length){round=2;queue=retry;retry=[]}render()}
function stats(){
 let r=score(Q,u.ans),learned=Object.values(u.read).filter(Boolean).length,days=Object.keys(u.days),streak=0;let date=new Date();if(!u.days[today()])date.setDate(date.getDate()-1);while(u.days[date.toLocaleDateString('sv-SE')]){streak++;date.setDate(date.getDate()-1)}
 return head('کارنامهٔ من','اطلاعات روی همین مرورگر ذخیره می‌شود.',`<div class='flex wraps'>${ch('پشتیبان پیشرفت','backup()')}<label class='ghost restore'>بازیابی فایل<input type='file' accept='.json' onchange='importBackup(this.files[0]);this.value=""'></label>${ch("بازنشانی پیشرفت","resetProgress()","ghost resetProgress")}</div>`)+tiles([['پاسخ ثبت‌شده',fa(r.ok+r.bad)],['دقت پاسخ‌ها',pct(r.ok,r.ok+r.bad)],['روز پیاپی',fa(streak)],['امتیاز کل',fa(sum(days.map(d=>sum(Object.values(u.days[d])))))]])+`<div class="grid two compact space"><div class="card pad stack"><h3>تسلط بر درس‌ها</h3>${coachNav()}<small>پشتیبان نسخهٔ ۲ · سوابق تحلیل و زمان‌های موجود هم ذخیره می‌شوند.</small><div class="sub">${fa(learned)} مفهوم خوانده شده · نوارها دقت آخرین پاسخ‌ها را نشان می‌دهند.</div>${order.map(s=>{let z=score(topics(s),u.ans);return `<section style="--c:${colors[s]}"><div class="row">${link(S[s],`filterBank(${s})`)}<small>${fa(z.ok)} درست از ${fa(z.ok+z.bad)}</small></div>${bar(z.ok,z.ok+z.bad)}</section>`}).join('')}</div><div class="gap" style="align-content:start"><div class="card pad stack"><h3>آزمون‌ها</h3>${u.history.map(e=>'<div class="historyEntry">'+ch(esc(e.title)+' · '+new Date(e.finished).toLocaleDateString('fa-IR')+percent(score(e.ids.map(id=>byId[id]),e.ans).p),`go('result','${e.id}')`,'line full')+ch('حذف سابقه',`removeExam('${e.id}')`,'link removeExam')+'</div>').join('')||'<p class="sub">هنوز آزمونی تمام نکرده‌ای.</p>'}${btn('ساخت آزمون',"go('exam')")}</div><div class="card pad stack"><h3>تمرین دوباره</h3>${ch(fa(r.bad)+' پاسخ اشتباه',"filterBank(-1,-1,0,'wrong')")} ${ch('نشان‌شده‌ها',"filterBank(-1,-1,0,'star')")}</div></div></div>${showPerformance(Q.filter(q=>u.ans[q.id]),u.ans,u.confidence)}<div class="card pad stack"><h3>یادداشت‌ها</h3>${Object.entries(u.notes).map(([id,t])=>{let q=byId[id],[s,b]=id.slice(1).split('-');return `<div class="flat"><div class="row">${link(q?S[q.s]+' · '+fa(q.y)+' · سؤال '+fa(q.n):L[s][b][0],q?`go('practice','${id}')`:`go('lesson',${s},${b})`)}${ch(ic('note'),`note('${id}')`,'icon')}</div><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(t)}</p></div>`}).join('')||'<p class="sub">کنار هر تست و مبحث، با دکمهٔ مداد یادداشت بگذار.</p>'}</div>`
}
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(u)],{type:'application/json'}));a.download='taraz-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function sourceKey(y,n=1){
 const file=byId[y+'-'+n].keyFile;
 return file.endsWith('.jpg')?link('تصویر کلید',`zoom('${file}')`):`<a href="${file}" target="_blank" rel="noopener">کلید پاسخ ↗</a>`
}
function sources(){
 return head('دفترچه‌ها و کلیدها','مجموعهٔ مدیریت '+fa(config.collection)+' · کد ضریب '+fa(config.track))+
 `<section class="card pad stack"><p>${fa(Q.length)} سؤال در ${fa(S.length)} درس. مبنای تصحیح و نمایش، کلید ثبت‌شدهٔ هر سؤال است. درصد خام بدون ضریب برابر صد برابر (درست منهای یک‌سوم غلط) تقسیم بر کل سؤال‌هاست. نزده در مخرج حساب می‌شود.</p>
 <div class="flex wraps"><a href="${config.registration.url}">ضرایب · صفحهٔ ${fa(config.printedPage)} دفترچهٔ ثبت‌نام</a><a href="question-status.csv" download>وضعیت سؤال‌ها</a><a href="frequencies.csv" download>فراوانی مباحث</a><a href="OFL.txt">مجوز فونت</a></div></section>
 <div class="grid two compact space">${years.map(y=>`<div class="card pad stack"><div class="row"><h3>${fa(y)} · <bdi>${yearInfo[y].code}</bdi></h3>${tag(fa(yearInfo[y].minutes)+' دقیقه')}</div><div class="flex wraps"><a href="${esc(SRC[y])}" target="_blank" rel="noopener">اصل دفترچه</a><a href="${esc(yearInfo[y].book.url)}">نسخهٔ بررسی‌شده</a>${sourceKey(y)}${[...new Set(Q.filter(q=>q.y===y).map(q=>q.keyFile))].slice(1).map(file=>link('ادامهٔ کلید',`zoom('${file}')`)).join('')}${ch('تمرین',`filterBank(-1,-1,${y})`,'chip')}</div></div>`).join('')}</div>`;
}
$('#collection').textContent=fa(config.collection);
const views={home,mistakes,mastery,unit,planner,book,lesson,bank,practice,exam,test,answers,result,review,flash,stats,sources};render();if(!storageOK)toast('خواندن اطلاعات ذخیره‌شده ممکن نشد. برای حفظ پیشرفت از پشتیبان استفاده کن.')
