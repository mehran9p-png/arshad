"""Exercise a real local service worker, staged update, offline activity and file fallback."""
import json,shutil,threading,os,hashlib,time
from pathlib import Path
from tempfile import TemporaryDirectory
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
file_blocked=False
with TemporaryDirectory() as d,sync_playwright() as pw:
 site=Path(d)/'app'
 shutil.copytree(root,site)
 manifest=json.loads((site/'offline-list.json').read_text())
 for f,h in manifest['files'].items():assert hashlib.sha256((site/f).read_bytes()).hexdigest()==h,f
 assert all('pages/'+p.name in manifest['files'] for p in (site/'pages').iterdir())
 class Handler(SimpleHTTPRequestHandler):
  def __init__(self,*args,**kwargs):super().__init__(*args,directory=d,**kwargs)
  def log_message(self,*args):pass
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/app/'%server.server_port
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
 ctx=browser.new_context()
 p=ctx.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 run=p.evaluate
 p.goto(url)
 p.set_default_timeout(8000)
 p.locator('dialog .link').click()
 p.wait_for_function("navigator.serviceWorker.controller&&document.querySelector('#offlineInfo').dataset.ready",timeout=120000)
 check="""async()=>{const keys=await caches.keys();const c=await caches.open(keys.find(x=>x.endsWith(':status')));const state=await (await c.match((await c.keys())[0])).json();
 const stored=await caches.open(keys.find(x=>x.endsWith(state.active)));
 return [state.ms,state.size,(await stored.keys()).length,state.active]}"""
 ms,size,count,v=run(check)
 assert v==manifest['version'] and size==manifest['size'] and count==len(manifest['files'])
 print('PASS install',v,count,'assets',size,'bytes',ms,'ms local Chromium')
 ctx.set_offline(True)
 p.reload()
 assert run('Q.length===1720')
 p.goto(url+'index.html#practice/1395-64')
 p.wait_for_function("document.querySelector('#paper img')?.naturalWidth===1200")
 run("pick(answer(pool[0])%4+1)")
 p.locator('.whyBox .chip').first.click()
 run("startYear(1401);begin()");p.wait_for_selector('#timer')
 run('pick(1);move(1)');p.reload();p.wait_for_selector('#timer')
 assert run('u.exam.ans[pool[0].id]===1&&idx===1')
 run("finish()");p.wait_for_function("page==='result'")
 run("openTools()");p.frame_locator('iframe').locator('#formulaSearch').fill('CAPM')
 run("modal.close()")
 before=run('localStorage.getItem(key)')
 print('PASS offline reload, unseen page, practice and cause, timed test, recovery, result and tools iframe')
 ctx.set_offline(False)
 new='123456abcdef'
 path=site/'coach.css'
 path.write_text(path.read_text()+'\n/* verified update */')
 manifest['files']['coach.css']=hashlib.sha256(path.read_bytes()).hexdigest()
 manifest['version']=new
 manifest['size']=sum((site/f).stat().st_size for f in manifest['files'])
 (site/'offline-list.json').write_text(json.dumps(manifest))
 run("navigator.serviceWorker.controller.postMessage({type:'taraz-check'})")
 p.wait_for_selector('#releaseNotice',timeout=60000)
 assert run(check)[3]==v and not run("async()=>(await (await fetch('coach.css')).text()).includes('verified update')")
 p.reload()
 p.wait_for_selector('#releaseNotice')
 assert run(check)[3]==v
 p.once("dialog",lambda dialog:dialog.accept())
 with p.expect_navigation():p.locator('#applyRelease').click()
 assert run(check)[3]==new and run("async()=>(await (await fetch('coach.css')).text()).includes('verified update')")
 assert run('localStorage.getItem(key)')==before
 assert not errors,errors
 print('PASS version notification, no silent change on reload, explicit switch and identical localStorage')
 ctx.close()
 for path in [(site/'index.html').as_uri(),url]:
  tab=browser.new_page()
  tab.on('pageerror',lambda e:errors.append(str(e)))
  if path==url:tab.add_init_script("delete Navigator.prototype.serviceWorker")
  try:tab.goto(path+'#bank')
  except Exception as err:
   if not (path.startswith('file:') and 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(err)):raise
   file_blocked=True
   print('BLOCKED file:// navigation by managed Chromium (ERR_BLOCKED_BY_ADMINISTRATOR)')
   tab.close();continue
  tab.wait_for_selector('#type')
  tab.evaluate('pick(1)')
  assert tab.evaluate("!!$('.solution')&&Object.keys(u.ans).length===1")
  tab.close()
 assert not errors,errors
 print('PASS browser without service worker')
 if not file_blocked:print('PASS direct file:// navigation')
 browser.close();server.shutdown()
