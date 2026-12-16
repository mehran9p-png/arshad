"""Build the offline site and all exports from data/bank.json without network access."""
import csv,json,hashlib,html,os
from collections import Counter
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
def load(name):return json.loads(Path('data/'+name+'.json').read_text(encoding='utf-8'))
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def table(name,header,rows):
 with Path(name+'.csv').open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(header.split('|'));w.writerows(rows)
def digest(qs):
 return hashlib.sha256(''.join(f"{q['id']}={q['keyOption']}\n" for q in qs).encode()).hexdigest()
def fa(x):return str(x).translate(str.maketrans('0123456789','۰۱۲۳۴۵۶۷۸۹'))
def link(url,label):return f'<a href="{html.escape(url)}">{html.escape(str(label))}</a>'
data=load('bank');cfg=load('sources');audit=load('audit');notes=load('notes')
Q=data['Q'];L=data['L'];S=[s['title'] for s in cfg['subjects']]
assert len(Q)==len(set(q['id'] for q in Q))==1720 and digest(Q)==Path('data/key.sha256').read_text().strip()
old=Counter(q['originalTopic'] for q in Q if q['originalTopic'])
assert len(old)==901 and sum(c==1 for c in old.values())==584 and sum(old.values())==1570
assert sum(q['hadSolution'] for q in Q)==355 and sum(not q['hadSolution'] for q in Q)==1365
assert sum(not q['originalTopic'] and q['s']==0 for q in Q)==150
assert len(S)==len(L)==8
info={x['year']:x for x in cfg['years']}
expected={(y,k,s) for y,r in info.items() for s,(lo,hi) in enumerate(cfg['ranges'][r['layout']]) for k in range(lo,hi+1)}
assert expected=={(q['y'],q['n'],q['s']) for q in Q}
levels={l:l for l in 'ABC'}
for q in Q:
 assert q['keyOption'] in range(1,5) and q['id']==str(q['y'])+'-'+str(q['n']) and q['booklet']==info[q['y']]['code']
 assert q['keywords'].strip() and q['topic'] and L[q['s']][q['b']][0]
 assert Path(q['keyFile']).is_file() and Path("pages/%d-%d.webp"%(q['y'],q['p'])).is_file()
 assert not q['s'] or 0<=q['l']<q['h']<=1715
 assert bool(q['solution'])==bool(q['level']) and q['level'] in levels
 assert q['solution'].strip() and q['solution'].count('~')%2==0
 assert q['targetLevel'] in ('A','B','C') and q['level'] in ('method',q['targetLevel'])
 q['solutionStatus']=levels[q['level']]
lessons=load('lessons')
changes=load('changes')
assert set(lessons)==set(q['topic'] for q in Q) and all(list(lessons)[q['lessonId']]==q['topic'] for q in Q)
assert all(len(t['cards'])==3 for t in lessons.values())
assert all(not q.get('hold') and q['level']==q['targetLevel'] for q in Q)
assert set(notes)=={k for k,v in changes.items() if v['kind']=='limit'}
Path('lessons.js').write_text('const Lessons='+dump(lessons)+';\n',encoding='utf8')
images=sorted(Path('art').glob('*.webp'))
weight=sum(f.stat().st_size for f in images)
assert len(images)==13 and weight<1500000
assets=' · '.join(link(str(f),f.name)+' '+fa(f.stat().st_size) for f in images)
edits=Counter(v['level'] for v in changes.values())
expanded=' · '.join(k+' '+fa(edits[k]) for k in 'ABC')
def history(q):
 v=changes[q['id']]
 return f"<tr><td>{q['id']}</td><td>{html.escape(v['old'])}</td><td>{html.escape(q['solution'])}</td></tr>"
fixes=''.join(history(q) for q in Q if q['id'] in changes and changes[q['id']]['kind']!='teaching')
table('revisions','شناسه|سطح|نوع تغییر|قبل|بعد',([q['id'],q['level'],changes[q['id']]['kind'],changes[q['id']]['old'],q['solution']] for q in Q if q['id'] in changes))
freq=Counter((q['s'],q['topic']) for q in Q)
counts=Counter(q['s'] for q in Q)
assert sum(freq.values())==len(Q)
assert all(sum(n for (s,t),n in freq.items() if s==i)==counts[i] for i in range(len(S)))
assert len(freq)==len(set(t for s,t in freq))
table('frequencies','درس|مبحث برنامه‌ریزی|تعداد|کل درس|درصد درس',([S[s],t,n,counts[s],round(100*n/counts[s],3)] for (s,t),n in sorted(freq.items())))
table('mapping','شناسه|درس|فصل|مبحث اولیه|مبحث برنامه‌ریزی',([q['id'],S[q['s']],L[q['s']][q['b']][0],q['originalTopic'],q['topic']] for q in Q))
header='شناسه|سال|شماره|دفترچه|درس|مبحث|کلید ثبت‌شده|فایل کلید|نوع درج‌شده|نمره‌دهی|حل قبلی|سطح فعلی|وضعیت مبحث|واژگان|سطح هدف|محدودیت استدلال'
def row(q):return [q['id'],q['y'],q['n'],q['booklet'],S[q['s']],q['topic'],q['keyOption'],q['keyFile'],q['keyCode'],'فعال',int(q['hadSolution']),q['solutionStatus'],q['topicStatus'],q['keywords'],q['targetLevel'],notes.get(q['id'],'')]
def todo(q):return q['id'] in notes
for name,pred in [('question-status',lambda q:True),('on-hold',lambda q:False),('remaining',todo),('key-pending',lambda q:not q['keyCode'])]:
 table(name,header,(row(q) for q in Q if pred(q)))
table('key-audit','شناسه|گزینه ثبت‌شده|سابقه تعلیق|حاصل حل قبلی|متن قبلی ویرایش‌شده|وضعیت فعلی',([q['id'],q['keyOption'],int(q['wasHeld']),audit[q['id']]['solutionResult'],audit[q['id']].get('oldSolution',''),q['solutionStatus']] for q in Q))
annual=[];sources=[];rows=[]
for y,r in info.items():
 qs=[q for q in Q if q['y']==y];n=len(qs)
 if y in (1400,1401,1402):table(str(y)+'-'+r['code'],header,map(row,qs))
 annual.append([y,n,sum(q['hadSolution'] for q in qs),sum(bool(q["solution"]) for q in qs),sum(todo(q) for q in qs),sum(bool(q['topic']) for q in qs),0])
 files=sorted(set(q['keyFile'] for q in qs))
 sources.append([y,r['code'],n,r['minutes'],r['note'],', '.join(files),r['book']['url'],r['key']['url'],r['book']['sha256'],r['key']['sha256']])
 rows.append(f"<tr><td>{fa(y)}</td><td>{link(r['book']['url'],r['code'])}</td><td>{fa(n)}</td><td>{fa(r['minutes'])}</td><td>{'، '.join(link(f,'داخلی '+str(j+1)) for j,f in enumerate(files))} · {link(r['key']['url'],'بایگانی')} · {r['note']}</td></tr>")
table('by-year','سال|کل|متن حل قبلی|حل سطح‌دار|محدودیت علمی ثبت‌شده|مبحث‌دار|تعلیق',annual)
table('key-summary','سال|کد دفترچه|تعداد|دقیقه|شواهد|کلید داخلی|پیوند دفترچه|کلید بازنشرشده|SHA256 دفترچه|SHA256 کلید',sources)
def summary(qs):
 c=Counter(q['level'] for q in qs)
 return ' · '.join((levels[k]+' '+fa(c[k])) for k in levels)
def targets(qs):
 return ' · '.join(k+' '+fa(sum(q['targetLevel']==k for q in qs)) for k in 'ABC')
limits=''.join(f'<tr><td dir="ltr">{html.escape(q["id"])}</td><td>{q["targetLevel"]}</td><td>{fa(q["keyOption"])}</td><td>{html.escape(notes[q["id"]])}</td></tr>' for q in Q if q['id'] in notes)
subjects=''.join(f'<tr><td>{html.escape(title)}</td><td>{fa(counts[i])}</td><td>{fa(sum(k==i for k,t in freq))}</td></tr>' for i,title in enumerate(S))
report=f'''<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>گزارش داخلی تراز</title><link rel="stylesheet" href="style.css"><style>article{{margin-bottom:3em;overflow-wrap:anywhere}}table{{width:100%;border-collapse:collapse;text-align:right}}th,td{{padding:.65em;border-bottom:1px solid var(--line);vertical-align:top}}th{{background:var(--soft)}}td:first-child{{white-space:nowrap}}h2{{padding-top:1em}}a{{text-decoration:underline}}</style><main class="wrap"><article class="card pad stack"><h1>گزارش داخلی تراز</h1>
<p>مجموعهٔ {fa(cfg['collection'])}، کد ضریب {fa(cfg['track'])}. پیش از تغییر، {fa(len(Q))} سؤال، {fa(sum(q['hadSolution'] for q in Q))} متن حل، {fa(sum(not q['hadSolution'] for q in Q))} بدون حل، {fa(len(Q)-sum(old.values()))} زبان بدون مبحث و {fa(sum(q['wasHeld'] for q in Q))} تعلیق وجود داشت. شمارش از متن غیرخالی حل انجام شد. برچسب قدیمی «کامل» فقط {fa(sum(x['state']=='کامل' for x in audit.values()))} مورد بود.</p>
<h2>اصلاحیهٔ جاری</h2><p>هشدار برای {fa(len(notes))} سؤال محل اختلاف، اصلاح حل‌های ۱۴۰۳ شمارهٔ ۳۹ و ۱۶ و ۱۳۹۸ شمارهٔ ۱۵ و ثبت نوع C برای ۱۴۰۰ انجام شد. {link('CHANGELOG.md','فهرست تغییرات و فایل‌ها')}</p><h2>اصلاحیهٔ پیشین</h2><p>تمام {fa(len(Q))} پرسش فعال‌اند. کلید تغییر نکرده و هیچ سؤال معلق نیست. تعداد پاسخ‌ها بر حسب سطح <bdi>{summary(Q)}</bdi> است. از نسخهٔ پیشین {fa(len(changes))} توضیح گسترش یا اصلاح شد، شامل {fa(len(notes))} نکتهٔ روش پیشین و {fa(sum(x['kind']=='arithmetic' for x in changes.values()))} اصلاح عدد، دقت یا واحد. تغییرات با احتساب جایگزینی نکته‌های روش به تفکیک سطح <bdi>{expanded}</bdi>. {link('revisions.csv','مقایسهٔ همهٔ تغییرات')}</p>
<p>{fa(len(lessons))} درس مبحثی با {fa(sum(len(t['cards']) for t in lessons.values()))} کارت مستقل افزوده شد. فهرست واژه‌های فارسی از موضوع و واژه‌های درس و حل بازسازی شد. برنامه از فراوانی همان بانک استفاده می‌کند. {link('docs/DECISIONS.md','تصمیم‌های اجرایی')}</p>
<h2>تصویرهای تولیدشده</h2><p>{fa(len(images))} تصویر، جمعاً {fa(weight)} بایت. اندازه‌ها بر حسب بایت‌اند.</p><p dir="ltr">{assets}</p>
<h2>ممیزی محاسبات</h2><p>از ویرایش‌های آموزشی، {fa(sum(v['kind']=='teaching' and v['level']=='A' for v in changes.values()))} مورد A، {fa(sum(v['kind']=='teaching' and v['level']=='B' for v in changes.values()))} مورد B و {fa(sum(v['kind']=='teaching' and v['level']=='C' for v in changes.values()))} مورد C بودند. برای ۵۳۰ ردیف سطح A پیشین، محاسبهٔ جداگانه یا آزمون نمونهٔ رابطه در tests/arithmetic.py ثبت شد. {link('tests/arithmetic.txt','نتایج به ترتیب شناسه')} شامل خروجی عددی آزمون است که گاهی مقدار میانی یا نمونه است. [UNVERIFIED] تطبیق مستقل تک‌تک اعداد میانی با تصویر گزینه‌ها و اثبات همهٔ روابط نمادین کامل نیست. [UNVERIFIED] در ۱۳۹۷ سؤال ۵۷ حالت دو جفت، شش ترتیب افزوده دارد. در ۱۴۰۴ سؤال ۵۷ مقدار تجمعی داده‌شده در صورت به کار رفته است و با جدول استاندارد برای ۲٫۵ فرق دارد. در ۱۳۹۷ سؤال ۵۰ نیز از تقریب صورت استفاده شد.</p><details><summary>قبل و بعد اصلاحات عددی و موارد محدود</summary><table><tr><th>شناسه</th><th>پیشین</th><th>جدید</th></tr>{fixes}</table></details>
<h2>مبحث‌ها</h2><p>از {fa(len(old))} عنوان اولیه که {fa(sum(v==1 for v in old.values()))} تک‌سؤالی بود، به {fa(len(freq))} گروه برنامه‌ریزی برای {fa(len(Q))} سؤال رسیدیم. برای درس‌های فارسی، فصل همان درس مبنای تجمیع است. در زبان، واژگان و کلوز از بخش دفترچه و مهارت خواندن از نوع پرسش استخراج شدند. عنوان قبلی در جست‌وجو حفظ شده است. {link('mapping.csv','نگاشت تک‌تک سؤال‌ها')} · {link('frequencies.csv','فراوانی')} · {link('by-year.csv','سال‌ها')}</p>
<div style="overflow:auto"><table><tr><th>درس</th><th>سؤال</th><th>مبحث</th></tr>{subjects}</table></div><h2>ضرایب و زمان</h2><p>{link(cfg['registration']['url'],'دفترچهٔ ثبت‌نام ۱۴۰۵ بازنشر هیوا')}، صفحهٔ چاپی {fa(cfg['printedPage'])} و صفحهٔ {fa(cfg['pdfPage'])} فایل، جدول مجموعهٔ مدیریت، ردیف مدیریت مالی. {'، '.join(s['title']+' '+fa(s['weight']) for s in cfg['subjects'])}. وزن‌ها برای برنامه و شبیه‌سازند. کارنامه درصد خام بدون ضریب با جریمهٔ یک‌سوم است. زمان کل جلد دفترچه استفاده شد. جلد ۱۴۰۲ زمان قبلی را تأیید کرد. ۱۴۰۳ به ۱۴۵ دقیقه اصلاح شد.</p>
<div style="overflow:auto"><table style="text-align:right"><tr><th>سال</th><th>دفترچه</th><th>تعداد</th><th>دقیقه</th><th>کلید و شاهد</th></tr>{''.join(rows)}</table></div>
<p>لینک‌های بایگانی از بازنشر کنکوراین هستند. دو سال نخست RAR با رمز www.konkur.in اند. برای انواع A و C بدون کد کامل، تطبیق از عنوان مدیریت، سال و حرف منطبق با جلد انجام شد. در سال ۱۴۰۰ نوع C طبق سربرگ صفحهٔ ۲ دفترچهٔ 716C و گزارش ممیزی مالک از صفحهٔ کلید اولیهٔ سازمان سنجش. اختلاف سطح شواهد روی نمره اثری ندارد. تمام کلیدهای داخلی طبق دستور مالک حفظ شدند. در نسخه‌های بررسی‌شده، سند رسمی نهایی مبنی بر اصلاح یا حذف احراز نشد. [UNVERIFIED] دسترسی مستقیم به سنجش محدود بود. نهایی بودن کلیدهای اولیه نامشخص است. {link('key-summary.csv','منابع و اثر انگشت')}.</p>
<h2>موارد نیازمند بررسی علمی</h2><p>[UNVERIFIED] اثبات انتخاب کلید برای همهٔ این ردیف‌ها ممکن نشد. جدول زیر محدودیت توضیح را ثبت می‌کند. مبنای نمره همیشه ستون کلید است. برای سؤال ۲۱۳ سال ۱۴۰۱، نتیجه با تفسیر واریانس بر حسب مربع واحد درصد و فرض منع فروش استقراضی به دست می‌آید. این دو فرض در حل ذکر شده‌اند.</p><div style="overflow:auto"><table><tr><th>سال و سؤال</th><th>سطح</th><th>کلید</th><th>محدودیت استدلال</th></tr>{limits}</table></div>
<h2>تغییرات نسخه</h2><p>آزمون سالانه و سفارشی، پاسخ‌برگ و علامت، اطمینان، کارنامهٔ درس و مبحث، دفتر اشتباهات، مرور فاصله‌دار، خروجی Anki، چاپ، برنامه و شمارش معکوس، شبیه‌ساز درصد موزون، فرمول‌ها و ابزارهای مالی در دسترس‌اند. تخمین رتبه، حساب کاربری و همگام‌سازی ابری وجود ندارد. برای پرهیز از ذخیرهٔ خودکار تصاویر، PWA فعال نشد.</p>
<p>ورودی برنامه، ظاهر و اجرا در index.html، style.css، app.js و features.js، منطق مستقل در lib، ابزارها در tools.html و tools.js و tools.css، داده‌ها در data و سازنده و آزمون‌ها در scripts و tests هستند. bank.js، config.js، فایل‌های CSV و همین گزارش تولید می‌شوند. تصاویر اصلی، پرونده‌های کلید، فونت، درسنامه و خودآزمایی‌ها حفظ شدند.</p>
<h2>ساخت و سنجش</h2><p>تست خودکار تطابق کلید و نمره و پوشش داده را می‌سنجد. اعتبار علمی همهٔ حل‌ها بازبینی مستقل نشده است. بررسی دیداری برش‌ها نمونه‌ای بوده است. آزمون موبایل با شبیه‌سازی عرض در Chromium و بررسی چاپ در ساختار صفحه انجام شده است. برای جزئیات اجرا و تعداد برش‌های اصلاح‌شده به نتایج زیر مراجعه کنید.</p><p>{link('README.md','راهنمای نسخه و تغییرات')} · {link('tests/results.txt','نتایج اجرای آزمون‌ها')} · {link('index.html','ورود به سایت')}</p></article></main></html>'''
Path('next-steps.html').write_text(report,encoding='utf-8')
runtime=[{k:v for k,v in q.items() if k not in ('wasHeld','hadSolution','revised','evidence','keyEvidence')} for q in Q]
Path('config.js').write_text('const config='+dump(cfg)+';\n',encoding='utf-8')
Path('bank.js').write_text('const {Q,L,SRC,NOTES}='+dump(dict(data,Q=runtime,NOTES=notes))+';\n',encoding='utf-8')
print('OK',len(Q),'questions',len(freq),'groups',summary(Q),'digest',digest(Q))

