'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(__dirname+'/..');
const ctx=vm.createContext({console,document:{querySelector(){return{};}},window:{},localStorage:{getItem(){return null}},setInterval:()=>{}});
for(const path of ['config','bank','lib/study','lib/progress','lib/coach','lib/timing','features','lessons','experience','app']){
 const src=fs.readFileSync(path+'.js','utf8');
 vm.runInContext(path==='app'?src.slice(0,src.indexOf('const views=')):src,ctx,{filename:path});
}
ctx.check=assert;
vm.runInContext(`
const now=Date.parse('2026-11-30T12:00:00Z'), qs=Q.filter(q=>q.s===5);
const candidates=qs.filter(q=>q.lessonId===qs[0].lessonId);
const diff=qs.filter(q=>q.lessonId!==qs[0].lessonId);
const blank=restoreData({});
check.equal(masteryGroups([],now).length,49);
check.ok(masteryGroups([],now).every(t=>t.n===0&&t.accuracy===null&&t.age===null));
check.equal(subjectStats(5,[],now).ready,null);
check.equal(getPlan(10).reduce((n,t)=>n+t.suggested,0),100);
const synthetic={...blank,attempts:{},reasons:{}};
for(let i=0;i<20;i++){
 const q=i<14?candidates[i%5]:diff[i-14],token='p'+(now+i)+'_case';
 synthetic.attempts[token]=[q.id,q.keyOption%4+1,now-Math.floor(i/5)*7*D];
 synthetic.reasons[token]=i<10?3:i<15?1:i<18?2:i===18?4:5;
}
const errs=mistakesReport(answerLog(synthetic),now);
check.equal(errs.total,20);check.equal(errs.shares[3],.5);check.equal(errs.counts[1],5);
check.equal(errs.top[0].q.topic,qs[0].topic);check.equal(errs.top[0].n,14);
check.equal(errs.repeat.get(candidates[0].id),3);
check.ok(errs.conclusion.includes('بی‌دقتی'));
check.equal(errs.weeks[3][3],5);check.equal(errs.weeks[0][2],3);
const legacy={...blank,ans:{[qs[0].id]:qs[0].keyOption%4+1}};
const before=mistakesReport(answerLog(legacy),now);
check.equal(before.counts[0],1);check.equal(before.shares[0],null);
u=legacy;rememberPractice(qs[0],qs[0].keyOption);u.ans[qs[0].id]=qs[0].keyOption;
check.equal(answerLog().length,2);
check.equal(mistakesReport(answerLog(),now).total,1);
check.equal(prioritizeReview([diff[0],qs[0]])[0].id,diff[0].id);
u=synthetic;
check.equal(prioritizeReview([diff[0],qs[0]])[0].id,qs[0].id);
check.deepEqual(restoreData(synthetic,true).attempts,synthetic.attempts);
check.throws(()=>restoreData({...blank,reasons:{bad:9}},true));
console.log('PASS 20 wrong, top cause 10/20, topic 14/20, weekly counts, repeats, legacy unknown and retry');
const trialRows=candidates.slice(0,5).map((q,i)=>({q,at:now-12*D,ok:i<2}));
const a=masteryGroups(trialRows,now).find(t=>t.lesson===qs[0].lessonId);
check.equal(a.coverage,5/candidates.length);check.equal(a.accuracy,.4);check.equal(a.age,12);
check.ok(Math.abs(a.factor-.8*40/28)<1e-10);
const example=[{subject:'A',factor:a.factor,count:20},{subject:'B',factor:.7,count:30}];
const plan=TarazStudy.studyPlan(example,[{title:'A',weight:4},{title:'B',weight:3}],1,10);
check.equal(plan[0].subject,'A');check.ok(Math.abs(plan[0].score-91.42857142857143)<1e-9);
check.ok(Math.abs(plan[1].score-63)<1e-9);check.equal(plan[0].suggested,6);
const many=qs.slice(0,45).map((q,i)=>({q,at:now-(i%5)*D,ok:i%3!==0}));
check.equal(subjectStats(5,many.slice(0,29),now).forecast,null);
check.equal(subjectStats(5,many.map(r=>({...r,at:now})),now).forecast,null);
const stats5=subjectStats(5,many,now);
check.ok(Math.abs(stats5.ready-400*30/165)<1e-8);
check.ok(stats5.forecast&&stats5.forecast.low<=56&&stats5.forecast.high>=56);
console.log('PASS 49 neutral topics, coverage 5/N, accuracy 2/5, 12 days, priorities 91.43 vs 63, quotas 6/4, readiness and forecast guards');
const ids=qs.slice(0,7).map(q=>q.id),e={id:String(now),ids,t:10,title:'test',end:now+600000,finished:now+600002,i:1,flags:{[ids[0]]:true},confidence:{[ids[0]]:"sure"},helpers:true,ans:{},spent:{}};
[20000,30000,30000,30000,190000].forEach((m,i)=>{e.spent[ids[i]]=m;e.ans[ids[i]]=i===4?qs[i].keyOption%4+1:qs[i].keyOption});
const report=timeReport(e),g=report.groups[0];
check.equal(g.average,60000);check.equal(g.fast.length,4);check.equal(g.slow.length,1);
check.deepEqual(g.costly,[ids[4]]);check.deepEqual(report.tail,ids.slice(-2));
check.equal(timeReport({...e,spent:undefined}),null);
check.equal(timeReport({...e,finished:e.end-10}).tail.length,0);
check.throws(()=>restoreData({...blank,history:[{...e,spent:{[ids[0]]:-1}}]},true));
check.deepEqual(restoreData({...blank,history:[e]},true).history[0].spent,e.spent);
u=restoreData({});u.exam={...e,spent:{}};viewed={id:ids[0],exam:e.id,since:e.end-3000};
collectTime(true,e.end+5000);check.equal(u.exam.spent[ids[0]],3000);check.equal(u.exam.end,e.end);
console.log('PASS 60s average, >2x 190s, fast correct 4, slow wrong 1, timeout tail 2, old records and deadline cap');
`,ctx);

vm.runInNewContext(fs.readFileSync('pwa.js','utf8'),{window:{isSecureContext:true},location:{protocol:'file:'},get navigator(){throw Error('file mode accessed service worker')}});
console.log('PASS file protocol guard in JS VM without service worker access');
vm.runInContext(`
const oldState={...restoreData({}),focus:[5,3],resume:qs[4].id,unit:qs[4].lessonId,dark:true,goal:17,target:'2030-10-20',
 notes:{[qs[0].id]:'متن قدیمی','l5-0':'یادداشت درس'},ans:{[qs[1].id]:1},stars:{[qs[2].id]:true},confidence:{[qs[1].id]:'guess'},
 days:{'2026-11-28':{[qs[1].id]:2}},last:[5,0],reviews:{[qs[1].id]:{stage:2,due:'2030-01-01'}},
 read:{'5-0-0':true},cards:{'5-0-0':{date:now,level:2}},history:[{...e,spent:undefined}],exam:{...e,spent:undefined,finished:undefined,id:String(now+720000),end:now+1320000}};
const oldParsed=cloneState(oldState);
check.deepEqual(cloneState(restoreData(oldParsed,true)),oldParsed);
check.equal(timingView(oldParsed.history[0]),'');
const local=cloneState(oldParsed),remote=cloneState(oldParsed);
local.dark=false;remote.reasons={['b'+qs[2].id]:3};
remote.exam.spent={[ids[0]]:1500};
const merged=mergeProgress(oldParsed,local,remote);
check.equal(merged.dark,false);check.equal(merged.exam.spent[ids[0]],1500);check.equal(merged.reasons['b'+qs[2].id],3);
console.log('PASS old v2 answers, both note types, cards, SRS, days, settings, flags, old results, active exam, additive merge');
`,ctx);
