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
 context=browser.new_context(locale='fa-IR',timezone_id='Asia/Tehran',viewport={'width':390,'height':850})
 context.set_default_timeout(7000)
 def new_tab():
  p=context.new_page()
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  p.goto(url);return p
 p=new_tab();run=p.evaluate
 assert run("modal.open&&!localStorage.getItem('taraz-intro-v1')")
 p.fill('#when','2035-12-01');p.locator('dialog .btn').click()
 assert run("!!$('#daily')&&!localStorage.getItem('taraz-intro-v1')")
 p.reload();assert run("modal.open&&!!$('#when')")
 p.locator('dialog .link').click()
 assert run("localStorage.getItem('taraz-intro-v1')==='1'")
 other=new_tab()
 p.goto(url+'#bank');p.wait_for_selector('#type')
 p.fill('#search','امار')
 assert run("pool.filter(q=>q.s===2).length===220")
 assert run("TarazStudy.normalize('آأإئؤ')==='ااایو'")
 assert '−۳۳٫۳۳٪' in run("percent(-100/3)")
 print('PASS incomplete intro reload and explicit skip, امار 220/220 math items, آأإئؤ, −۳۳٫۳۳٪')
 p.fill('#search','');p.select_option('#type','disputed')
 notes=json.loads((root/'data/notes.json').read_text())
 assert len(notes)==29 and set(run("pool.map(q=>q.id)"))==set(notes)
 assert all('کلید مشکوک' in notes[qid] for qid in ('1405-158','1405-162'))
 assert run('NOTES')==notes
 for i in range(len(notes)):
  qid=run("i=>{move(i);return pool[idx].id}",i)
  assert not p.locator('.dispute,.solution').count()
  assert notes[qid] not in p.inner_text('main')
  run("pick(1)")
  assert notes[qid] in p.inner_text('.solution .dispute')
  assert run("!$('.certainty button')&&document.documentElement.scrollWidth<=innerWidth+1"),qid
  if not i and snap:p.locator('.dispute').screenshot(path=str(Path(snap)/'dispute.png'))
 run('move(0)')
 p.locator('.choices button').first.click()
 p.locator('[aria-label="یادداشت"]').first.click()
 p.fill('#memo','یادداشت تب اول');p.locator('dialog .btn').click()
 other.locator('[aria-label="تغییر پوسته"]').click()
 p.wait_for_function("u.dark")
 assert run("u.ans[pool[0].id]===1&&u.notes[pool[0].id]==='یادداشت تب اول'")
 # Simulate a tab that has missed its storage event.
 other.evaluate("window.removeEventListener('storage',syncProgress)")
 run("start(pool.map(q=>q.id),15,'آزمون محل اختلاف');begin()")
 p.wait_for_selector('#timer')
 assert not p.locator('.dispute').count()
 p.locator('.choices button').nth(1).click()
 state=run('JSON.parse(localStorage.getItem(key))')
 other.locator('[aria-label="تغییر پوسته"]').click()
 p.wait_for_function("!u.dark")
 latest=run('JSON.parse(localStorage.getItem(key))')
 for k in ['exam','ans','notes','days']:assert state[k]==latest[k],k
 p.reload();p.wait_for_selector('#timer')
 assert run("u.exam.ans[pool[0].id]===2&&u.notes[pool[0].id]==='یادداشت تب اول'")
 other.close()
 print('PASS two real tabs, answer and note then theme, active exam and response preserved with storage listener detached on stale tab')
 run("finish()");p.wait_for_function("page==='result'")
 run("go('answers',u.history[0].id)");p.wait_for_function("page==='answers'")
 for i in range(len(notes)):
  qid=run("i=>{move(i);return pool[idx].id}",i)
  assert notes[qid] in p.inner_text('.solution .dispute')
 print('PASS exact dispute filter, 29/29 hidden before reveal, matching text in 29/29 solutions and 29/29 graded exam reviews')
 p.goto(url+'#stats');p.wait_for_selector('.removeExam')
 backup=run("JSON.parse(localStorage.getItem(key))")
 for k in ['focus','resume','unit']:backup.pop(k,None)
 backup['notes']={'1400-1':'پشتیبان قدیمی'}
 def restore(data,confirm=False):
  if confirm:p.once('dialog',lambda d:d.accept())
  p.locator('input[type=file]').set_input_files(dict(name='v2.json',mimeType='application/json',buffer=json.dumps(data).encode()))
  p.wait_for_timeout(150)
 e=backup['history'][0]
 for bad in [{**backup,'history':[e,e]}, {**backup,'history':[],'exam':{**e,'end':e['end']+60000}}]:
  assert run("x=>{try{restoreData(x,true);return false}catch{return true}}",bad)
  restore(bad);assert run("!u.notes['1400-1']")
 restore(backup,True)
 assert run("u.notes['1400-1']==='پشتیبان قدیمی'&&u.history.length===1&&u.version===2")
 for selector,check in [('.removeExam','u.history.length===0'),('.resetProgress','!Object.keys(u.ans).length&&!Object.keys(u.notes).length&&!u.exam')]:
  before=run("localStorage.getItem(key)")
  p.once('dialog',lambda d:d.dismiss());p.locator(selector).first.click()
  assert run("localStorage.getItem(key)")==before
  p.once('dialog',lambda d:d.accept());p.locator(selector).first.click()
  p.reload();assert run(check)
  if selector=='.removeExam':assert run("Object.keys(u.ans).length===29&&!!u.notes['1400-1']")
 print('PASS v2 legacy backup with exam, duplicate IDs and invalid end rejected, cancel/confirm history deletion and progress reset')
 run("localStorage.setItem(key,'{bad')");p.reload()
 assert run("!$('#storageWarning').hidden&&localStorage.getItem('taraz-corrupt-backup')==='{bad'&&localStorage.getItem(key)==='{bad'")
 run("u.dark=true;save()")
 partial=run("JSON.stringify({...u,ans:{'1400-1':3,'1400-2':6}})")
 run("v=>localStorage.setItem(key,v)",partial);p.reload()
 assert run("!!u.ans['1400-1']&&!u.ans['1400-2']&&!$('#storageWarning').hidden")
 run("save()")
 assert run("localStorage.getItem('taraz-corrupt-backup-2')")==partial
 assert run("localStorage.getItem('taraz-corrupt-backup')==='{bad'")
 # If the browser refuses the archive write, do not replace the source.
 run("""()=>{const put=Storage.prototype.setItem;localStorage.setItem(key,'broken');
 Storage.prototype.setItem=function(k,v){if(k.startsWith('taraz-corrupt'))throw Error();return put.call(this,k,v)};
 save();Storage.prototype.setItem=put}""")
 assert run("localStorage.getItem(key)==='broken'&&!storageOK")
 print('PASS malformed and partial data archived byte-for-byte, warnings, valid answers salvaged, failed archive blocks overwrite')
 p.reload()
 run("""()=>{u.cards['5-0-0']={level:0,date:calendarStart(0)+22*3600000};
 u.cards['5-0-1']={level:0,date:calendarStart(1)};save()}""")
 assert run("due().length===1&&due()[0].id==='5-0-0'")
 run("readCard('5-1-0')")
 assert run("u.cards['5-1-0'].date===calendarStart(1)")
 run("flashStart(5,0,true)");p.wait_for_function("page==='flash'")
 run('rate(2)')
 assert run("u.cards['5-0-0'].date===calendarStart(5)")
 assert not errors,errors
 print('PASS legacy late-hour due today, midnight for new flashcard and next 5-day interval, no browser errors')
 old_url=os.getenv('TARAZ_V2_URL')
 if old_url:
  old=browser.new_page()
  old.goto(old_url+'#bank');old.wait_for_selector('#type')
  old.evaluate("()=>{pick(3);note(pool[0].id)}")
  old.fill('#memo','نسخهٔ پیشین');old.locator('dialog .btn').click()
  old.evaluate("startYear(1401);begin()");old.wait_for_selector('#timer')
  old.evaluate("pick(4);finish()");old.wait_for_function("page==='result'")
  old.evaluate("startYear(1405);begin()");old.wait_for_selector('#timer')
  old.evaluate("pick(2);mark(pool[0].id);move(2)")
  with old.expect_download() as download:old.evaluate("backup()")
  original=download.value.path().read_bytes();old.close()
  dest=browser.new_page();dest.goto(url+'#stats')
  dest.once('dialog',lambda d:d.accept())
  dest.locator('input[type=file]').set_input_files(dict(name='old.json',mimeType='application/json',buffer=original))
  dest.wait_for_function("u.exam!==null")
  dest.reload()
  assert dest.evaluate("JSON.parse(JSON.stringify(u))")==json.loads(original)
  dest.close()
  print('PASS real v2 export from preceding release imported in new context including answers, notes, history, active exam, flags, timer and position')

 browser.close()
srv.shutdown()
