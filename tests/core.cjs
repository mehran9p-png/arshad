const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const crypto=require('node:crypto');
process.chdir(__dirname+'/..');
const load=file=>fs.readFileSync(file,'utf8');
const data=JSON.parse(load('data/bank.json'));
const ctx=vm.createContext({console,document:{querySelector(){return{};}},window:{},localStorage:{getItem(){return null}},setInterval:()=>{}});
for(const path of ['config','bank','lib/finance','lib/study','lib/progress','features','app']){
 const src=load(path+'.js');
 vm.runInContext(path==='app'?src.slice(0,src.indexOf('const views=')):src,ctx,{filename:path});
}
const evaluate=src=>vm.runInContext(src,ctx);
const {Q,L}=data, runtime=evaluate('Q');
assert.equal(Q.length,1720);
assert.equal(crypto.createHash('sha256').update(Q.map(q=>q.id+'='+q.keyOption+'\n').join('')).digest('hex'),load('data/key.sha256').trim());
assert.equal(runtime.length,Q.length);
ctx.faText=evaluate("fa");
const shown=evaluate(`(q)=>{
 page='practice';pool=[q];idx=0;revealed=true;chosen=0;reviewing=null;
 return player();
}`);
for(const [i,q] of Q.entries()){
 const r=runtime[i];
 assert.equal(r.id,q.id);assert.equal(r.keyOption,q.keyOption);
 assert.equal(r.hold,undefined);
 const html=shown(r);
 const buttons=[...html.matchAll(/class="option ([^"]*)"/g)].map(m=>m[1]);
 assert.equal(buttons.length,4);
 assert.equal(buttons.indexOf('ok')+1,q.keyOption);
 assert.equal(buttons.filter(c=>c==='ok').length,1);
 assert.ok(html.includes('کلید '+ctx.faText(q.y)+' · گزینهٔ '+ctx.faText(q.keyOption)));
 for(const choice of [0,1,2,3,4]){
  const score=ctx.score([r],{[q.id]:choice});
  assert.equal(score.eligible,1);assert.equal(score.p,choice===q.keyOption?100:choice===0?0:-100/3);
  assert.equal(score.skip,Number(!choice));
 }
}
console.log('PASS actual player labels, highlighted options, original key digest and 8600 score cases for',Q.length,'questions');
assert.equal(evaluate('cards.length'),2*L.flat().length);
assert.equal(ctx.score(runtime,{}).skip,1720);
assert.equal(ctx.score(runtime,Object.fromEntries(Q.map(q=>[q.id,q.keyOption]))).p,100);
const st=ctx.TarazStudy;
for(const [keywords,query] of [['مسئله','مساله'],['مساله','مسئله'],['حل مسئله','مسأله'],['مسئله‌ها','مساله']]){
 assert.ok(st.matches({keywords},query),query);
}
assert.equal(runtime.filter(q=>q.s===2&&st.matches({subject:evaluate('S[2]')},'امار')).length,220);
console.log('PASS bidirectional مساله / مسئله and امار, all 220 math questions');
assert.ok(st.matches({year:1401,number:23,keywords:'سرمایه گذاری کلان'},'۱۴۰۱ 23 سرمايه گذاري كلان'));
assert.equal(st.secondsLeft(1001,1000),1);assert.equal(st.secondsLeft(10,11),0);
let now='2026-12-31',stage=-1;
for(const days of [1,5,14,30]){
 const r=st.nextReview(now,stage,true);
 assert.equal((Date.parse(r.due)-Date.parse(now))/86400000,days);
 now=r.due;stage=r.stage;
}
assert.equal(st.nextReview(now,stage,true),null);assert.equal(st.nextReview(now,stage,false).stage,0);
const subs=evaluate('config.subjects'),plan=st.studyPlan([{count:10,subject:subs[0].title,accuracy:.25},{count:10,subject:subs[5].title,accuracy:.25}],subs,3,10);
assert.equal(plan[0].suggested,20);assert.equal(plan[1].suggested,10);
const good=JSON.parse(evaluate('JSON.stringify(u)'));
const old={...good,ans:{'1400-1':1}};delete old.version;delete old.confidence;delete old.reviews;
assert.equal(ctx.restoreData(old,true).version,2);
assert.equal(ctx.restoreData(old,true).ans['1400-1'],1);
for(const invalid of [null,[],{}, {...good,last:[999,0]}, {...good,version:5},{...good,ans:{'bad':4}},{...good,exam:{ids:['bad']}}])assert.throws(()=>ctx.restoreData(invalid,true));
assert.deepEqual([...ctx.restoreData({...good,last:[8,7]}).last],[5,0]);
assert.equal(ctx.restoreData({...good,exam:{ids:['bad']}}).exam,null);
console.log('PASS search, intervals, clock, goal allocation, all-year grading, backup validation and v1 migration');
const f=ctx.TarazFinance;
function near(x,y){assert.ok(Math.abs(x-y)<1e-7, x+' != '+y)}
near(f.number('−۱٫۲'),-1.2);near(f.pv([-100,110],.1),0);near(f.irr([-100,110]),.1);near(f.irr([-100,90]),-.1);
assert.throws(()=>f.irr([-100,210,-105]));assert.throws(()=>f.number(''));assert.throws(()=>f.pv([1],-1));
near(f.weighted(subs.map(()=>40),subs),40);near(f.weighted(subs.map((s,i)=>i===5?60:0),subs),10);
const values=(i,args)=>Object.values(f.run(i,args));
near(values(0,[1000,10,2])[0],1210);near(values(1,['-۱۰۰، ۱۱۰',10])[0],0);
near(values(2,['-100,121'])[0],21);
const b=values(3,[1000,0,2,1,10]);near(b[0],1000/1.21);near(b[1],2);near(b[2],2/1.1);near(b[3],6/1.21);
near(values(4,[1000,10,3,2,1000])[0],10);
near(values(5,[8,18,1.2])[1],20);near(values(6,[500,200,50,50])[1],2);near(values(7,[30,100,200,150])[2],20);
console.log('PASS financial calculators, zero-coupon duration/convexity, IRR domain, scenario weights');

