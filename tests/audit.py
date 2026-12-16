"""Additional maintenance checks. Run from the extracted project with Playwright."""
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from collections import Counter
import json,os,shutil,hashlib,datetime
root=Path(__file__).resolve().parents[1]
hits=Counter()
with TemporaryDirectory() as tmp,sync_playwright() as pw:
    site=Path(tmp)/'taraz'
    shutil.copytree(root,site)
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self,*a,**k):super().__init__(*a,directory=tmp,**k)
        def log_message(self,*args):pass
        def copyfile(self,source,out):
            hits[self.path]+=1
            super().copyfile(source,out)
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:%d/taraz/'%server.server_port
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
    errors=[]
    def tab(ctx,route):
        p=ctx.new_page()
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
        p.set_default_timeout(15000)
        p.goto(url+'#'+route)
        return p
    c=b.new_context(timezone_id='Asia/Tehran',locale='fa-IR',service_workers='block',reduced_motion='reduce')
    p=tab(c,'exam');r=p.evaluate
    p.clock.install(time=datetime.datetime.fromisoformat('2028-02-28T23:59:30+03:30'))
    r("start(['1401-1','1401-2','1401-3'],1,'تست');begin()")
    p.wait_for_selector('#timer')
    deadline=r('u.exam.end')
    r("pick(3);setConfidence('guess');mark(pool[0].id)")
    p.clock.fast_forward(35000)
    assert r("today()==='2028-02-29'&&u.exam.end")==deadline
    p.clock.fast_forward(30000)
    p.wait_for_function("page==='result'")
    assert r("u.history.length===1&&u.history[0].end===%d&&u.history[0].confidence['1401-1']==='guess'&&u.stars['1401-1']&&score(u.history[0].ids.map(i=>byId[i]),u.history[0].ans).skip===2"%deadline)
    assert r("TarazStudy.nextReview('2028-02-29').due==='2028-03-01'")
    print('PASS midnight, leap day, unchanged deadline, automatic submission, 2 blanks, confidence after answering in exam')
    c.close()
    c=b.new_context(service_workers='block',reduced_motion='reduce')
    p=tab(c,'exam');r=p.evaluate
    r('startYear(1401);begin()');p.wait_for_selector('#timer')
    other=tab(c,'test');other.wait_for_selector('#timer')
    # Delay delivery like the stale-tab regression in fixes.py.
    other.evaluate('window.removeEventListener("storage",syncProgress)')
    r("pick(3);setConfidence('sure');mark('1401-1')")
    other.evaluate('finish()')
    other.wait_for_function("page==='result'")
    assert other.evaluate("u.history[0].ans['1401-1']===3&&u.history[0].confidence['1401-1']==='sure'&&u.history[0].flags['1401-1']&&u.ans['1401-1']===3")
    other.close()
    p.wait_for_function("!u.exam")
    print('PASS finish from stale tab keeps latest answer, flag and confidence')
    def route(name):
        r("v=>{history.replaceState(null,'','#'+v);render()}",name)
        assert 'این صفحه در دسترس نیست' not in p.inner_text('main')
    route('planner')
    r("$('#target').value='2028-02-29';saveGoal();$('#target').value='10000-01-01';saveGoal()")
    assert r("restoreData(u,true).target==='2028-02-29'")
    r('setup()')
    assert r("()=>{$('#when').value='10000-01-01';return !$('#when').checkValidity()}")
    r('modal.close()')
    route('stats')
    p.bring_to_front();p.reload()
    p.locator('input[type=file]').focus()
    assert r("document.activeElement.type==='file'&&getComputedStyle($('.restore')).outlineStyle==='solid'")
    with p.expect_file_chooser() as chooser:p.keyboard.press('Enter')
    chooser.value.set_files([])
    theme='[aria-label="تغییر پوسته"]'
    for color in ['#101220','#6041d8']:
        p.locator(theme).focus();p.keyboard.press('Enter')
        assert r("""document.activeElement.getAttribute('aria-label')==='تغییر پوسته'&&document.querySelector('meta[name="theme-color"]').content""")==color
        assert r("getComputedStyle(document.activeElement).outlineStyle==='solid'")
    route('practice/1395-64')
    p.locator('.certainty button').first.focus();p.keyboard.press('Enter')
    assert r("document.activeElement.matches('.certainty .active')")
    p.locator('.option').first.focus();p.keyboard.press('Enter')
    assert r("document.activeElement.matches('.option')&&u.confidence['1395-64']==='sure'&&!$('.certainty button')")
    print('PASS valid leap target, 5-digit year rejected in both forms, keyboard file chooser and focus, manual theme and practice confidence')
    route('bank')
    for text in ['۱۳۹۵ ۶۴','١٣٩٥ ٦٤','1395 64']:
        p.fill('#search',text)
        assert r("pool.length===1&&pool[0].id==='1395-64'")
    qid=r("Q.find(q=>!q.s&&q.p>2&&poolPage(q.y,q.p-1)).id")
    route('practice/'+qid)
    src=r("$('#paper img').src")
    p.get_by_text('صفحهٔ قبل',exact=True).click()
    p.wait_for_function("$('#paper img').naturalWidth===1200")
    assert r("$('#paper img').src")!=src
    p.get_by_text('بازگشت به سؤال',exact=True).click()
    assert r("$('#paper img').src")==src
    print('PASS three digit sets, English previous page and return',qid)
    contrast=r"""()=>{let issues={};
    const parse=x=>x.match(/[.\d]+/g)?.map(Number),lum=a=>a.slice(0,3).map(v=>v/255).reduce((t,v,i)=>t+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0)
for(const el of document.querySelectorAll('body *')){
if(!el.offsetWidth||!el.offsetHeight||!Array.from(el.childNodes).some(n=>n.nodeType===3&&n.textContent.trim())||el.disabled)continue
let e=el,b=[255,255,255],stack=[],s=getComputedStyle(e),color=parse(s.color)
while(e){const st=getComputedStyle(e);
    stack.unshift(parse(st.backgroundColor));
    if(st.backgroundImage.includes('gradient')&&e.matches('.coachLead'))stack.unshift([9,100,89]);
    e=e.parentElement}
for(let [r,g,bl,a=1] of stack)b=b.map((v,i)=>Math.round(v*(1-a)+[r,g,bl][i]*a))
let c=lum(color),bg=lum(b),ratio=(Math.max(c,bg)+.05)/(Math.min(c,bg)+.05)
if(ratio<(parseFloat(s.fontSize)>=(+s.fontWeight>=700?18.66:24)?3:4.5))issues[color.join(',')+' / '+b.join(',')]=[el.tagName+'.'+el.className,el.innerText.slice(0,22),ratio.toFixed(2)]
}return issues}"""
    routes=['home','book','book/summary','unit/3','lesson/5/0','bank','practice/1395-64','exam','review','planner','stats','mastery','mistakes','sources','result/'+r('u.history[0].id')]
    r('const w=byId["1405-1"];saveAnswer(w,answer(w)%4+1);save()')
    for dark in [False,True]:
        r('d=>{u.dark=d;save()}',dark)
        for width in [340,390,640,320,195,170]:
            p.set_viewport_size({'width':width,'height':780})
            for name in routes:
                route(name)
                if name.startswith('practice'):r("pick(answer(pool[0])%4+1)")
                if name=='bank':r('move(1)')
                assert r("document.documentElement.scrollWidth<=innerWidth+1"),(name,width)
                if width==340:
                    assert not r(contrast),(name,dark,r(contrast))
                    assert r("""[...document.querySelectorAll('button.icon')].every(e=>/[آ-ی]/.test(e.getAttribute('aria-label')))""")
                    assert r("!document.getAnimations().length")
    print('PASS 15 routes, 2 themes, reflow at 340/390/640/320/195/170 CSS px, text contrast sample, icon labels, reduced motion')
    r("document.documentElement.style.zoom='2'")
    for width in [1280,390,340]:
        p.set_viewport_size(dict(width=width,height=820))
        for name in routes:
            route(name)
            assert r("document.documentElement.scrollWidth<=innerWidth+1"),('200%',width,name)
    r("document.documentElement.style.zoom=''")
    print('PASS 200% CSS zoom, 15 routes at 1280, 390 and 340')
    p.set_viewport_size({'width':390,'height':780})
    r("""()=>{const now=Date.now()-100000000;u.attempts={};u.history=[];
      for(let i=0;i<4000;i++){
        const q=Q[i%Q.length],value=answer(q),at=now+i;
        u.attempts['p'+at+'_a']=[q.id,value,at];u.ans[q.id]=value;
        if(i<2000)u.history.push({id:String(at),ids:[q.id],i:0,t:1,end:at+60000,finished:at+20000,ans:{[q.id]:value},flags:{},confidence:{},title:'تست',helpers:false})
      }
      u.goal=500;u.target='9999-12-31';save()
    }""")
    p.reload()
    assert r("storageOK&&$('#storageWarning').hidden&&answerLog().length===6000&&Object.keys(u.ans).length===1720&&u.history.length===2000")
    for name in ['stats','mastery','mistakes','planner','home']:route(name)
    assert r("JSON.stringify(restoreData(JSON.parse(JSON.stringify(u)),true))===JSON.stringify(u)")
    assert r("getPlan(daysLeft()).reduce((s,t)=>s+t.suggested,0)===daysLeft()*500")
    print('PASS 4000 practice + 2000 exam records, all 1720 answers, strict restore, goal 500 to year 9999')
    c.close()
    hits.clear()
    c=b.new_context()
    p=tab(c,'bank');r=p.evaluate
    p.wait_for_function("navigator.serviceWorker.controller&&$('#offlineInfo').dataset.ready",timeout=120000)
    manifest=json.loads((site/'manifest.webmanifest').read_text())
    release=json.loads((site/'offline-list.json').read_text())
    assert manifest['theme_color']=='#6041d8' and manifest['background_color']=='#f6f7fc'
    assert r("async()=> (await navigator.serviceWorker.ready).scope")==url
    assert r("document.querySelector('link[rel=manifest]').href")==url+'manifest.webmanifest'
    from urllib.parse import urljoin
    assert urljoin(url,manifest['start_url'])==url+'index.html' and urljoin(url,manifest['scope'])==url
    assert hits['/taraz/bank.js']==1,hits['/taraz/bank.js']
    c.set_offline(True)
    p.goto(url+'index.html#practice/1395-64')
    p.wait_for_function("$('#paper img')?.naturalWidth===1200")
    assert r("Q.length===1720")
    c.set_offline(False)
    r("startYear(1401);begin()");p.wait_for_selector('#timer')
    old=release['version']
    release['version']='0123456789ab'
    asset=site/'coach.css';asset.write_bytes(asset.read_bytes()+b'/* test */')
    release['files']['coach.css']=hashlib.sha256(asset.read_bytes()).hexdigest()
    release['size']+=10
    (site/'offline-list.json').write_text(json.dumps(release))
    r("navigator.serviceWorker.controller.postMessage({type:'taraz-check'})")
    p.wait_for_function("!$('#releaseNotice').hidden",timeout=60000)
    assert not p.locator('#applyRelease').is_visible()
    r("$('#applyRelease').click()")
    assert r("u.exam&&$('#offlineInfo').dataset.ready") == old
    r("go('home')");p.wait_for_function("page==='home'")
    p.locator('#applyRelease').click()
    assert r("u.exam&&$('#offlineInfo').dataset.ready") == old
    r("finish()");p.wait_for_function("page==='result'")
    p.once('dialog',lambda d:d.dismiss());p.locator('#applyRelease').click()
    assert r("$('#offlineInfo').dataset.ready")==old
    p.once('dialog',lambda d:d.accept())
    with p.expect_navigation():p.locator('#applyRelease').click()
    p.wait_for_function("$('#offlineInfo').dataset.ready==='0123456789ab'")
    print('PASS /taraz/ manifest, scope, one bank transfer, offline launch, update blocked in exam and home, cancel then accept')
    c.close()
    assert not errors,errors
    b.close();server.shutdown()
