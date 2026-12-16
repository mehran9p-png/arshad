"""Run with Playwright and a Chromium executable, from any working directory."""
import json,os,threading,shutil
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
errors=[]
class Quiet(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(root),**kwargs)
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/index.html'%srv.server_port
snap=os.environ.get('TARAZ_SHOTS')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
 context=b.new_context(viewport={'width':340,'height':780},locale='fa-IR',timezone_id='Asia/Tehran')
 context.set_default_timeout(8000)
 def tab(route):
  p=context.new_page()
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
  p.goto(url+'#'+route);return p
 p=tab('mastery');run=p.evaluate
 def route(name):
  p.goto(url+'#'+name)
  p.wait_for_function('name=>page===name',arg=name.split('/')[0])
  assert 'این صفحه در دسترس نیست' not in p.inner_text('main'),errors
 def layout():
  p.wait_for_timeout(410)
  assert run("document.documentElement.scrollWidth<=innerWidth+1"),run('[page,innerWidth,document.documentElement.scrollWidth]')
 assert p.locator('.heat.neutral').count()==49 and 'برنامهٔ شروع' in p.inner_text('main'),errors
 layout()
 route('mistakes');layout()
 assert 'داده کافی نیست' in p.inner_text('main')
 route('planner');layout()
 top=run("$('.nextStep').dataset.topic")
 p.locator('#dailyCard .link').click()
 assert run("$('.nextStep').dataset.topic")!=top
 route('home');assert run("$('.nextStep').dataset.topic")!=top
 route('bank')
 run("pick(answer(pool[0])%4+1)")
 p.locator('.whyBox .chip').first.click()
 assert run("answerLog()[0].why===1")
 p.locator('.whyBox .chip').nth(2).click()
 assert run("answerLog()[0].why===3")
 run("move(idx);pick(answer(pool[0])%4+1)")
 p.locator('.whyBox .chip').nth(3).click()
 assert run('mistakesReport(answerLog()).repeat.get(pool[0].id)===2')
 p.locator('.coachAction button').click()
 assert run('pending.ids.length<=5&&pending.ids.every(k=>byId[k].topic===pool[0].topic)')
 run('begin()');p.wait_for_selector('#timer')
 assert not p.locator('.whyBox').count()
 p.wait_for_timeout(420)
 run("pick(answer(pool[0])%4+1);move(1)")
 end=run('u.exam.end')
 assert run("u.exam.spent[pool[0].id]>=300"),run('[u.exam,viewed,document.hasFocus()]')
 p.wait_for_timeout(350)
 p.reload();p.wait_for_selector('#timer')
 assert run('u.exam.end')==end
 assert run('u.exam.spent[pool[1].id]>0')
 p.wait_for_timeout(200)
 p.close()
 p=tab('test');run=p.evaluate
 p.wait_for_selector('#timer')
 assert run("u.exam.i===1&&u.exam.spent[pool[0].id]>0") and run('u.exam.end')==end
 run('finish()');p.wait_for_function("page==='result'")
 assert p.locator('.timeTable').count()==1
 run("go('answers',u.history[0].id)");p.wait_for_function("page==='answers'")
 p.locator('.whyBox .chip').nth(1).click()
 assert run("u.reasons[examToken(reviewing,pool[0].id)]===2")
 run("note(pool[0].id)");p.fill('#memo','حفظ یادداشت');p.locator('dialog .btn').click()
 other=tab('stats')
 other.locator('[aria-label="تغییر پوسته"]').click()
 p.wait_for_function('u.dark')
 assert run("Object.keys(u.reasons).length===3&&Object.keys(u.attempts).length===2")
 other.close()
 route('stats')
 with p.expect_download() as out:run('backup()')
 raw=out.value.path().read_bytes()
 assert json.loads(raw)['version']==2
 p.once('dialog',lambda d:d.accept());p.locator('.resetProgress').click()
 assert run("!u.attempts&&!u.reasons&&!u.deferred")
 p.once('dialog',lambda d:d.accept())
 p.locator('input[type=file]').set_input_files(dict(name='test.json',mimeType='application/json',buffer=raw))
 p.wait_for_function("u.history.length===1")
 assert run('JSON.parse(JSON.stringify(u))')==json.loads(raw)
 print('PASS cold start and skips, one-touch practice and exam reasons, two tabs, timer across reload and tab close, optional v2 fields, reset and reimport')
 # Deterministic synthetic data for visual checks only, never written to the project.
 run("""()=>{
 u=restoreData({});u.attempts={};u.reasons={};u.goal=10;
 const now=Date.now();
 let i=0;
 for(let s=0;s<8;s++){
 const subset=Q.filter(q=>q.s===s).slice(0,s===1?0:55);
 for(const q of subset){
  const bad=(i%10)<[2,3,5,2,1,4,2,3][s],key='p'+(now-i)+'_demo';
  const val=bad?answer(q)%4+1:answer(q);
  u.attempts[key]=[q.id,val,now-(i%28)*D];u.ans[q.id]=val;
  if(bad&&i%11)u.reasons[key]=[3,3,3,3,4,5,2,1,2][i%9];
  i++;
 }
 }
 const qs=Q.filter(q=>q.s===5).slice(0,9),ids=qs.map(q=>q.id);
 const e={id:String(now-600000),title:'تمرین مدیریت مالی',ids,t:10,i:6,end:now,finished:now,ans:{},flags:{},confidence:{},helpers:false,spent:{}};
 [19000,37000,210000,39000,46000,32000,78000].forEach((n,i)=>{
  const q=qs[i];e.spent[q.id]=n;
  e.ans[q.id]=[0,2,6].includes(i)?q.keyOption%4+1:q.keyOption;
  u.ans[q.id]=e.ans[q.id];
 });
 u.history=[e];save();
 }""")
 for width,height in [(340,780),(390,880),(1440,1000)]:
  p.set_viewport_size({'width':width,'height':height})
  p.emulate_media(reduced_motion='reduce' if width==340 else 'no-preference')
  for theme in ['light','dark']:
   if run('u.dark')!=(theme=='dark'):p.locator('[aria-label="تغییر پوسته"]').click()
   for name in ['home','mistakes','mastery','planner','result','answers']:
    route(name+('/'+run('u.history[0].id') if name in ['result','answers'] else ''))
    if name=='result':run("window.scrollTo(0,$('.timeTable').getBoundingClientRect().top+scrollY-90)")
    elif name=='answers':run("window.scrollTo(0,$('.whyBox').getBoundingClientRect().top+scrollY-190)")
    else:run('scrollTo(0,0)')
    layout()
    if name=='mastery':assert p.locator('.heat').count()==49
    if width==340:assert run("!document.getAnimations().length")
    if snap and width!=340:
     p.screenshot(path=str(Path(snap)/(name+'-'+str(width)+'-'+theme+'.png')))
 assert not errors,errors
 print('PASS six routes, 340/390/1440, light and dark, reduced motion, 49 topics, no overflow or page errors')
 b.close()
srv.shutdown()
