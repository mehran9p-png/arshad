'use strict';
function restoreData(input,strict=false){
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const check=(ok)=>{if(!ok)throw Error('ساختار پشتیبان معتبر نیست.')};
 check(obj(input)&&[undefined,1,2].includes(input.version));
 const quiz=id=>typeof id==='string'&&Object.hasOwn(byId,id);
 const chapter=(s,b)=>Number.isInteger(s)&&Number.isInteger(b)&&!!L[s]?.[b];
 const day=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const card=id=>/^\d+-\d+-[01]$/.test(id)&&chapter(...id.split('-').map(Number));
 const note=id=>quiz(id)||(/^l\d+-\d+$/.test(id)&&chapter(...id.slice(1).split('-').map(Number)));
 const yes=v=>typeof v==='boolean', choice=v=>[1,2,3,4].includes(v),sure=v=>['sure','guess'].includes(v);
 const stamp=v=>Number.isSafeInteger(v)&&v>0&&v<8640000000000000;
 function clean(data,ids,ok){
  if(strict)check(obj(data));
  const result={};
  if(obj(data))for(const [k,v] of Object.entries(data)){
   if(ids(k)&&ok(v))result[k]=v;
   else if(strict)check(false);
  }
  return result;
 }
 const v2=input.version===2;
 if(strict){
  check(Array.isArray(input.history)&&('exam'in input)&&Array.isArray(input.last)&&yes(input.dark));
  if(!v2)check(!['confidence','reviews'].some(k=>k in input));
  if(v2)check(obj(input.confidence)&&obj(input.reviews)&&Number.isInteger(input.goal)&&input.goal>0&&input.goal<=500&&(day(input.target)||input.target===''));
 }
 const last=Array.isArray(input.last)&&input.last.length===2&&chapter(...input.last);
 if(strict)check(last);
 const state={
  version:2,focus:Array.isArray(input.focus)?[...new Set(input.focus.filter(s=>Number.isInteger(s)&&s>=0&&s<L.length))]:[],
  resume:quiz(input.resume)?input.resume:null,unit:Number.isInteger(input.unit)&&Q.some(q=>q.lessonId===input.unit)?input.unit:null,read:clean(input.read,card,yes),ans:clean(input.ans,quiz,choice),
  stars:clean(input.stars,quiz,yes),notes:clean(input.notes,note,t=>typeof t==='string'&&t.length<=4000),
  cards:clean(input.cards,card,c=>obj(c)&&stamp(c.date)&&[0,1,2,3].includes(c.level)),
  confidence:clean(v2?input.confidence:{},quiz,sure),
  reviews:clean(v2?input.reviews:{},quiz,x=>obj(x)&&day(x.due)&&[0,1,2,3].includes(x.stage)),
  days:clean(input.days,day,d=>obj(d)&&Object.entries(d).every(([id,v])=>/^(?:flash|sample|r)?\d+(?:-\d+){1,2}$/.test(id)&&Number.isInteger(v)&&v>0&&v<=100)),
  history:[],last:last?input.last:[5,0],dark:input.dark===true,
  goal:Number.isInteger(input.goal)&&input.goal>0&&input.goal<=500?input.goal:10,target:day(input.target)?input.target:''
 };
 if(strict){
  if('focus' in input)check(Array.isArray(input.focus)&&state.focus.length===input.focus.length);
  if('resume' in input)check(state.resume===input.resume);
  if('unit' in input)check(state.unit===input.unit);
 }
 // Optional, additive v2 fields. An untouched v2 export round-trips exactly.
 const attemptKey=k=>/^p\d{1,16}_[a-z0-9]{1,12}$/.test(k)||k[0]==='b'&&quiz(k.slice(1));
 const reasonKey=k=>attemptKey(k)||/^x\d{1,16}_/.test(k)&&quiz(k.split('_')[1]);
 if('attempts' in input)state.attempts=clean(input.attempts,attemptKey,a=>Array.isArray(a)&&a.length===3&&quiz(a[0])&&choice(a[1])&&(a[2]===0||stamp(a[2])));
 if('reasons' in input)state.reasons=clean(input.reasons,reasonKey,n=>Number.isInteger(n)&&n>0&&n<=5);
 if('deferred' in input)state.deferred=clean(input.deferred,quiz,day);
 function examRecord(e,finished){
  if(e===null&&!finished)return null;
  try{
   check(obj(e)&&typeof e.id==='string'&&/^\d{1,16}$/.test(e.id)&&typeof e.title==='string'&&e.title.length<=120);
   check(Array.isArray(e.ids)&&e.ids.length>0&&e.ids.length===new Set(e.ids).size&&e.ids.every(quiz));
   check(stamp(e.end)&&Number.isInteger(e.t)&&e.t>0&&e.t<=360&&obj(e.ans)&&(!finished||stamp(e.finished)));
   // In older exports the id and end came from consecutive Date.now() calls.
   check(stamp(+e.id)&&String(+e.id)===e.id&&Math.abs(e.end-(+e.id+e.t*60000))<=1000);
   if(strict&&'helpers' in e)check(yes(e.helpers));
   const valid=id=>e.ids.includes(id);
   const pos=Number.isInteger(e.i)&&e.i>=0&&e.i<e.ids.length;
   if(strict)check(pos);
   const timing={};
   if('spent' in e)timing.spent=clean(e.spent,valid,n=>Number.isSafeInteger(n)&&n>=0&&n<=e.t*60000);
   if('partialTiming' in e){
    if(strict)check(yes(e.partialTiming));
    timing.partialTiming=e.partialTiming===true;
   }
   return {...timing,id:e.id,ids:e.ids,title:e.title,t:e.t,end:e.end,finished:finished?e.finished:undefined,i:pos?e.i:0,
    ans:clean(e.ans,valid,choice),confidence:clean(v2?e.confidence:{},valid,sure),flags:clean(v2?e.flags:{},valid,yes),helpers:e.helpers===true};
  }catch(err){if(strict)throw err;return null}
 }
 state.exam=examRecord(input.exam,false);
 const seen=new Set(state.exam?[state.exam.id]:[]);
 if(Array.isArray(input.history))for(const row of input.history){
  const e=examRecord(row,true);
  if(!e)continue;
  if(seen.has(e.id)){if(strict)check(false);continue}
  seen.add(e.id);state.history.push(e);
 }
 if(!v2)for(const q of Q){
  if(state.stars[q.id]||(state.ans[q.id]&&state.ans[q.id]!==q.keyOption))state.reviews[q.id]={stage:0,due:today()};
 }
 return state;
}
async function importBackup(file){
 if(!file)return;
 try{
  const state=restoreData(JSON.parse((await file.text()).replace(/^\uFEFF/,'')),true);
  if(!confirm('پیشرفت فعلی با اطلاعات این فایل جایگزین شود؟'))return;
  replaceProgress(state);
  render();toast('پیشرفت بازیابی شد.');
 }catch{toast('فایل ناقص یا ناسازگار است یا جا برای ذخیره نیست. اطلاعات فعلی حفظ شد.')}
}

// Keep a snapshot of what this tab last saw. Only this tab's changes should
// be applied if another tab saved before its storage event was delivered.
let lastRaw=null, baseline=null;
const cloneState=x=>JSON.parse(JSON.stringify(x));
function warnStorage(message){
 const box=$('#storageWarning');
 box.textContent=message;box.hidden=false;
}
function decodeProgress(raw){
 if(raw===null)return restoreData({});
 let data;
 try{
  data=JSON.parse(raw);
  return restoreData(data,true);
 }catch{
  let backup='taraz-corrupt-backup',n=1;
  try{
   while(localStorage.getItem(backup)!==null&&localStorage.getItem(backup)!==raw)
    backup='taraz-corrupt-backup-'+(++n);
   if(localStorage.getItem(backup)===null)localStorage.setItem(backup,raw);
   if(localStorage.getItem(backup)!==raw)throw Error();
  }catch{
   storageOK=false;
   warnStorage('بخشی از پیشرفت خوانده نشد. برای نگهداری نسخهٔ خراب جا نیست. ذخیره متوقف شد تا دادهٔ اصلی پاک نشود. از کارنامه پشتیبان بگیر.');
   return salvage(data);
  }
  warnStorage('اطلاعات ذخیره‌شده ناقص یا خراب بود. بخش‌های معتبر بازیابی شدند و ورودی‌های نامعتبر کنار گذاشته شدند. نسخهٔ خام در حافظهٔ مرورگر با نام '+backup+' نگه داشته شد.');
  return salvage(data);
 }
}
function salvage(data){
 try{return restoreData(data)}catch{return restoreData({})}
}
function loadProgress(){
 let state;
 try{lastRaw=localStorage.getItem(key);state=decodeProgress(lastRaw)}
 catch{storageOK=false;state=restoreData({});warnStorage('خواندن حافظهٔ مرورگر ممکن نیست. از کارنامه پشتیبان بگیر.')}
 baseline=cloneState(state);return state;
}
function mergeProgress(base,local,remote){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function applyChanges(old,current,latest){
  for(const k of new Set([...Object.keys(old),...Object.keys(current)])){
   if(same(old[k],current[k]))continue;
   if(current[k]===undefined)delete latest[k];else latest[k]=current[k];
  }
 }
 for(const k of ['dark','focus','resume','unit','last','goal','target'])
  if(!same(base[k],local[k]))remote[k]=local[k];
 for(const k of ['ans','confidence','reviews','notes','read','cards','stars'])
  applyChanges(base[k],local[k],remote[k]);
 for(const k of ['attempts','reasons','deferred']){
  if(local[k]||base[k])applyChanges(base[k]||{},local[k]||{},remote[k]??={});
 }
 for(const day of Object.keys(local.days))if(!same(local.days[day],base.days[day]))
  applyChanges(base.days[day]||{},local.days[day],remote.days[day]??={});
 const kept=new Set(local.history.map(h=>h.id)),known=new Set(base.history.map(h=>h.id));
 remote.history=remote.history.filter(h=>!known.has(h.id)||kept.has(h.id));
 const existing=new Set(remote.history.map(h=>h.id));
 for(const row of local.history.slice().reverse())if(!known.has(row.id)&&!existing.has(row.id))
  remote.history.unshift(row);
 const a=base.exam,b=local.exam,c=remote.exam;
 if(!a&&b&&!c&&!existing.has(b.id))remote.exam=b;
 if(a&&c&&a.id===c.id){
  if(!b)remote.exam=null;
  else if(b.id===a.id){
   for(const k of ['flags','ans','confidence'])applyChanges(a[k],b[k],c[k]);
   if(b.spent){
    c.spent??={};
    for(const [id,ms] of Object.entries(b.spent))c.spent[id]=Math.max(c.spent[id]||0,ms);
    if(b.partialTiming)c.partialTiming=true;
   }
   if(b.i!==a.i)c.i=b.i;
  }
 }
 return remote;
}
function commitProgress(state,replace=false){
 const raw=localStorage.getItem(key);
 if(raw!==lastRaw||!storageOK){
  storageOK=true;
  const fresh=decodeProgress(raw);
  if(!storageOK)throw Error('archive');
  if(!replace)state=mergeProgress(baseline,state,fresh);
 }
 const text=JSON.stringify(state);
 localStorage.setItem(key,text);
 u=state;lastRaw=text;baseline=JSON.parse(text);storageOK=true;
}
function persistProgress(){
 try{commitProgress(u)}
 catch{storageOK=false;toast('ذخیره انجام نشد. از پیشرفتت پشتیبان بگیر.')}
}
function syncProgress(event){
 if(event.key!==key&&event.key!==null)return;
 try{if(localStorage.getItem(key)===lastRaw)return}catch{return}
 storageOK=true;
 const oldExam=u.exam?.id;
 u=loadProgress();tools();
 if(oldExam!==u.exam?.id)viewed=null;
 if(oldExam!==u.exam?.id&&page==='test'&&modal.open)modal.close();
 if(!modal.open&&['home','stats','test','exam','result','answers','review','mastery','mistakes'].includes(page))render();
}
function replaceProgress(state){
 commitProgress(state,true);viewed=null;
 pending=null;queue=[];retry=[];done=0;reviewing=null;intent='';revealed=false;chosen=0;
}
function removeExam(id){
 if(!u.history.some(e=>e.id===id)||!confirm('سابقهٔ این آزمون حذف شود؟ پاسخ‌ها و روند مرور حفظ می‌شوند.'))return;
 try{
  const state={...u,history:u.history.filter(e=>e.id!==id)};
  if(state.reasons)state.reasons=Object.fromEntries(Object.entries(state.reasons).filter(([k])=>!k.startsWith('x'+id+'_')));
  commitProgress(state);render();toast('سابقهٔ آزمون حذف شد.')}
 catch{toast('حذف ذخیره نشد.')}
}
function resetProgress(){
 if(!confirm('همهٔ پاسخ‌ها، نشان‌ها، یادداشت‌ها، مرورها، هدف‌ها و آزمون‌ها، از جمله آزمون جاری، پاک شوند؟ این کار بازگشت‌پذیر نیست.'))return;
 try{replaceProgress({...restoreData({}),dark:u.dark});render();toast('پیشرفت بازنشانی شد.')}
 catch{toast('بازنشانی انجام نشد.')}
}
