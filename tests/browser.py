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
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
 p=browser.new_page(viewport={'width':1366,'height':940},locale='fa-IR')
 p.set_default_timeout(5000)
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
 p.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
 p.on('dialog',lambda d:d.accept())
 run=p.evaluate
 def route(name):
  p.goto(url+'#'+name)
  p.wait_for_function("()=>typeof page!=='undefined'&&page===(location.hash.slice(1).split('/')[0]||'home')")
  assert 'این صفحه در دسترس نیست' not in p.inner_text('main'),errors
 def layout(name,shot=False):
  p.wait_for_timeout(370 if shot else 55)
  assert run("document.documentElement.dir==='rtl' && document.documentElement.scrollWidth<=innerWidth+1"),(name,run('[innerWidth,document.documentElement.scrollWidth]'))
  if shot and snap:p.screenshot(path=str(Path(snap)/(name+'.png')))
 route('home');layout('desktop',True)
 assert p.locator('.subject').count()==8
 run("localStorage.setItem(key,'{oops')");p.reload()
 assert run('u.version===2')
 run("u.last=[500,90];u.exam={ids:['missing']};save()");p.reload()
 assert run("u.exam===null&&u.last[0]===5")
 for bad in ['unknown','constructor','book/summary/99','lesson/-1/0','practice/__proto__','test']:
  p.goto(url+'#'+bad);p.wait_for_function("page==='home'")
 route('lesson/5/0')
 p.locator('#sample button').first.click()
 assert p.locator('#sample .ok').count()==1
 run("readCard('5-0-0');note('l5-0')")
 p.fill('#memo','یادداشت <مهم>');p.locator('dialog .btn').click()
 route('bank')
 assert run("pool.length===Q.length")
 run("move(180)")
 assert run("document.querySelector('.questions .current')!==null")
 p.select_option('#sub','-1');p.fill('#search','۱۳۹۵ ۶۴ رياضي')
 assert run("pool.length===1&&pool[0].id==='1395-64'")
 p.locator('#star').click();p.locator('.certainty button').last.click()
 run("pick(answer(pool[0]))")
 assert run("u.confidence['1395-64']==='guess'&&u.reviews['1395-64'].stage===0")
 layout('math',True)
 run("u.reviews['1395-64'].due=today();move(0);pick(answer(pool[0]))")
 assert run("u.reviews['1395-64'].stage===0")
 assert not p.locator('.certainty button').count()
 run("setConfidence('sure')")
 assert run("u.reviews['1395-64'].stage===0&&!u.confidence['1395-64']")
 run("move(0);setConfidence('sure');pick(answer(pool[0]))")
 assert run("u.reviews['1395-64'].stage===1")
 run("move(0);pick(answer(pool[0])%4+1)")
 assert run("isWrong(pool[0])&&u.reviews['1395-64'].stage===0")
 route('review')
 with p.expect_download() as d:run("anki()")
 assert '1395-64' in d.value.path().read_text() and '\t' in d.value.path().read_text()
 route('stats')
 assert '<مهم>' in p.inner_text('main')
 with p.expect_download() as d:run('backup()')
 backup=json.loads(d.value.path().read_text())
 def restore(raw):
  p.locator('input[type=file]').set_input_files(dict(name='test.json',mimeType='application/json',buffer=raw.encode()))
  p.wait_for_timeout(150)
 for data in ('{bad','{}','{"version":2}'):
  restore(data);assert run("u.notes['l5-0']==='یادداشت <مهم>'")
 old={**backup,'notes':{'l5-0':'قبلی'}}
 for prop in ('version','goal','target','reviews','confidence'):old.pop(prop,None)
 restore(json.dumps(old));assert run("u.notes['l5-0']==='قبلی'&&u.version===2")
 legacy_v2={k:v for k,v in backup.items() if k not in ('resume','unit','focus')}
 restore(json.dumps(legacy_v2))
 assert run("u.focus.length===0&&u.notes['l5-0']==='یادداشت <مهم>'&&u.stars['1395-64']")
 restore(json.dumps(backup));assert run("u.notes['l5-0']==='یادداشت <مهم>'")
 print('PASS routes, localStorage recovery, backup download, corrupt/incomplete/legacy/current imports, notes, Anki, search and review')
 route('exam')
 for year,minutes,count in run('config.years.map(y=>[y.year,y.minutes,countYear(y.year)])'):
  run("year=>{startYear(year);modal.close()}",year)
  assert run('[pending.t,pending.ids.length]')==[minutes,count]
 run('startYear(1402)');p.locator('#modal .btn').click();p.wait_for_selector('#timer')
 assert run("u.exam.t===145&&!u.exam.helpers&&!document.querySelector('iframe')")
 run("openTools();setConfidence('guess');pick(1);pick(0)")
 assert run("!modal.open&&!Object.keys(u.exam.ans).length&&!Object.keys(u.exam.confidence).length")
 run("setConfidence('sure');pick(answer(pool[0]));mark(pool[0].id);move(1);setConfidence('guess');pick(answer(pool[1])%4+1)")
 end=run('u.exam.end')
 p.reload();p.wait_for_selector('#timer')
 assert run('u.exam.end')==end and run("idx===1&&u.exam.flags[pool[0].id]&&u.exam.confidence[pool[1].id]==='guess'")
 assert p.locator('.num.flagged').count()==1
 run('confirmFinish()');p.locator('#modal .btn').click();p.wait_for_function("page==='result'")
 assert run("score(u.history[0].ids.map(id=>byId[id]),u.history[0].ans).skip===u.history[0].ids.length-2")
 assert p.inner_text('main').count('دقت به تفکیک اطمینان')==1
 run("go('answers',u.history[0].id,'wrong')");p.wait_for_function("page==='answers'")
 assert p.locator('.choices .ok').count()==1 and p.locator('.choices .no').count()==1
 p.set_viewport_size({'width':390,'height':844})
 route('exam')
 run("toggleAll()");p.locator('#builder input[value="5"]').check()
 p.fill('#size','3');p.fill('#mins','2');p.locator('#builder .btn').click()
 p.check('#helpers');p.locator('#modal .btn').click();p.wait_for_selector('#timer')
 assert run('pool.length===3&&pool.every(q=>q.s===5)&&u.exam.helpers&&u.exam.t===2')
 layout('mobileTest',True)
 run('openTools()');p.frame_locator('iframe').locator('#formulaSearch').fill('CAPM')
 assert p.frame_locator('iframe').locator('#tools button').count()==1
 p.frame_locator('iframe').locator('[data-page=scenario]').click()
 p.frame_locator('iframe').locator('#inputs input').nth(5).fill('۶۰')
 assert '۱۰' in p.frame_locator('iframe').locator('#average').inner_text()
 run('modal.close();u.exam.end=Date.now()-100;u.exam.id=String(u.exam.end-u.exam.t*60000);save()');p.reload();p.wait_for_function("page==='result'&&!u.exam")
 assert run('u.history.length===2')
 layout('result')
 run("window.print=()=>window.printed=document.querySelector('#printArea').innerText;printExam(u.history[0].id,false)")
 p.wait_for_function("window.printed&&window.printed.includes('پاسخ‌برگ')")
 run("window.printed='';printExam(u.history[0].id,true)")
 p.wait_for_function("window.printed.includes('گزینه')")
 print('PASS annual and custom exams, flags, clearing, persisted deadline, grading, timeout, print DOM and tool settings')
 for name in ('home','book','lesson/2/0','stats','sources','review','bank','planner'):
  route(name);layout(name,name=='home')
 run("$('#target').value='2035-12-01';$('#goal').value=15;saveGoal()")
 assert run('u.goal===15&&daysLeft()>0')
 run('openTopic(Q[0].id)');p.wait_for_function("page==='bank'&&pool.length>0")
 assert run("pool.every(q=>q.topic===Q[0].topic)")
 p.locator('[aria-label="تغییر پوسته"]').click()
 for q in ['1405-1','1400-47','1397-65','1404-45','1404-46','1401-48','1396-249']:
  route('practice/'+q)
  run("pick(0)")
  p.wait_for_function("document.querySelector('#paper img')?.naturalWidth===1200")
  layout('mobile'+q,q in ['1405-1','1400-47','1397-65','1401-48'])
  assert run("document.documentElement.classList.contains('dark')")
  run("document.querySelector('.paper').click()")
  p.wait_for_function("$('#bigpage').clientWidth>800&&$('#bigpage').naturalWidth===1200")
  if q!='1405-1':p.wait_for_function("$('.zoom').scrollTop>0&&$('.zoom').scrollLeft>0")
  run("const src=$('#bigpage').src;modal.close();zoom(src);zoomBy(1.3)")
  assert run("$('#bigpage').style.width==='130%'");run('modal.close()')
 p.set_viewport_size({'width':340,'height':770})
 for name in ['home','exam','bank','lesson/5/0','stats','planner','review']:
  route(name);layout(name)
 assert not errors,errors
 print('PASS Chromium',browser.version,'RTL, desktop 1366 and mobile 390/340, dark mode, goal, formulas, English, crops, zoom, no page errors')
 # Current release tests use fresh browser contexts to exercise first run.
 import csv
 with (root/'frequencies.csv').open(encoding='utf-8-sig') as fp:
  topics={r[1]:int(r[2]) for r in list(csv.reader(fp))[1:]}
 for width in [340,390,1366]:
  p=browser.new_page(viewport={'width':width,'height':850},locale='fa-IR',reduced_motion='reduce' if width==340 else 'no-preference')
  p.set_default_timeout(5000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
  run=p.evaluate
  route('home')
  assert run("modal.open&&!!$('#when')")
  if width==340:
   p.locator('dialog .link').click();p.reload();assert run("!modal.open")
   run("setup()")
  p.fill('#when','2035-12-01');p.locator('dialog .btn').click()
  p.fill('#daily','12');p.locator('dialog .btn').click()
  p.locator('dialog input').first.check();p.locator('dialog .btn').click()
  p.wait_for_function("page==='planner'")
  assert run("localStorage.getItem('taraz-intro-v1')==='1'")
  p.reload();assert run('u.focus[0]===5&&u.goal===12&&!modal.open')
  assert run('Object.fromEntries(getPlan(10).map(t=>[t.topic,t.count]))')==topics
  assert run("getPlan(10).reduce((n,t)=>n+t.suggested,0)===120")
  for name in ['home','planner','lesson/0/2','lesson/6/3','unit/0','unit/48','book','book/summary/5','bank','practice/1405-56','stats','review','sources','exam']:
   route(name);layout('rev'+str(width)+name.replace('/','-'),name in ['home','unit/48'])
   assert run("!document.querySelector('button.icon:not([aria-label])')"),name
   assert run("Array.from(document.querySelectorAll('img[src^=art]')).every(x=>x.alt&&x.loading==='lazy'&&x.hasAttribute('width')&&x.hasAttribute('height'))")
  if width==1366:
   for i in range(len(topics)):
    route('unit/'+str(i))
    p.wait_for_function("i=>u.unit===i",arg=i)
    subject=run("i=>Q.find(q=>q.lessonId===i).s",i)
    expanded=subject in (5,6)
    legacy='.oldDeck .recall' if expanded else '.unitBody .recall'
    assert p.locator(legacy).count()==3
    assert run("""([sel,i])=>[...document.querySelectorAll(sel)].every((el,j)=>{
     const [front,back]=Lessons[lessonNames[i]].cards[j]
     return !el.open && el.querySelector('summary').textContent===front && el.querySelector('p').textContent===back
    })""",[legacy,i])
    if expanded:
     expected=['این مبحث چه می‌گوید','مفاهیم اصلی','فرمول‌ها و روابط','مثال حل‌شده','دام‌های کنکوری','جملات کلیدی','خودت را بسنج','برای مطالعهٔ بیشتر']
     assert p.locator('.financeGuide h2').evaluate_all('els=>els.map(e=>e.lastChild.textContent)')==expected
     assert p.locator('#guide3 h3').count()>=2 and p.locator('#guide2 .relation').count()>0
     assert p.locator('#guide7 li').count()==(4 if subject==6 else 3)
     assert p.locator('#guide4 .snare').count()>=2
     assert p.locator('#guide6 button').count()==1
     quiz=p.locator('#guide6 .recall')
     assert 3<=quiz.count()<=5 and p.locator('.recall').count()==quiz.count()+3
     for j in range(quiz.count()):
      qa=quiz.nth(j)
      answer=qa.locator('p')
      assert not answer.is_visible() and answer.text_content().strip()
      qa.locator('summary').click()
      assert answer.is_visible()
      qa.locator('summary').click()
      assert not answer.is_visible()
     assert run("""async()=>{let im=document.querySelector('#guide0 img');await im.decode();return im.naturalWidth>0&&im.alt.length>10}""")
     assert run("""i=>{const ids=Q.filter(q=>q.lessonId===i).map(q=>q.id)
      return [...document.querySelectorAll('.unitQuestions button')].every((b,j)=>b.getAttribute('onclick')==="go('practice','"+ids[j]+"')")}""",i)
    else:
     assert p.locator('.recall').count()==3 and not p.locator('.financeGuide').count()
    assert run("document.querySelectorAll('.unitQuestions button').length===freq.get(lessonNames["+str(i)+"])")
   print('PASS all 49 units, 147 original cards, 14 extended lessons with separate interactive quizzes and bank links')
  route('unit/48')
  p.locator('.unitQuestions button').first.click();p.wait_for_function("page==='practice'")
  run('pick(0)')
  p.locator('button',has_text='درس مبحث و خودآزمایی').click()
  p.wait_for_function("location.hash==='#unit/48'")
  run('filterBank()');p.wait_for_function("page==='bank'")
  for query in ['۱۳۹۵ ۶۴ رياضي','١٣٩٥ ٦٤ ریاضی','1395 64 ریاضی']:
   p.fill('#search',query);assert run("pool.length===1&&pool[0].id==='1395-64'")
  route('exam');run('startYear(1404)');p.locator('dialog .btn').click();p.wait_for_selector('#timer')
  for key in '1234':
   p.keyboard.press(key);assert run('u.exam.ans[pool[0].id]')==int(key)
  p.keyboard.press('f');p.keyboard.press('ArrowLeft')
  assert run("idx===1&&u.exam.flags[pool[0].id]")
  p.keyboard.press('ArrowRight');assert run('idx===0')
  layout('test'+str(width))
  run('finish()');p.wait_for_function("page==='result'");layout('result'+str(width))
  run("go('answers',u.history[0].id)");p.wait_for_function("page==='answers'");layout('answers')
  run("flashStart(5,0)");p.wait_for_function("page==='flash'");layout('flash')
  p.locator('[aria-label="تغییر پوسته"]').click()
  route('home');p.reload();assert run("u.dark&&document.documentElement.classList.contains('dark')&&!modal.open")
  layout('dark'+str(width),True)
  p.close()
 assert not errors,errors
 print('PASS onboarding, skip, focus, dashboard, units, question links, plan vs CSV, keyboard, themes, three digit sets, three widths')
 browser.close()
srv.shutdown()
