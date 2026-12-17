"""Check this maintenance release against the previous polished ZIP."""
from pathlib import Path
import json, csv, sys, hashlib
from zipfile import ZipFile
root=Path(__file__).resolve().parents[1]
def data(name):return json.loads((root/'data'/name).read_text(encoding='utf8'))
def rows(name):
 with (root/name).open(encoding='utf-8-sig') as f:return list(csv.reader(f))
notes=data('notes.json')
qs=data('bank.json')['Q']
historical={r[0] for r in rows('remaining.csv')[1:]}
new_notes={'1405-158','1405-162'}
assert len(historical)==27 and len(notes)==29 and set(notes)==historical|new_notes
assert all('کلید مشکوک' in notes[k] for k in new_notes)
assert '۳۶٪' in notes['1405-158'] and '۴۱٫۴٪' in notes['1405-158']
assert 'ln(7500/10000)' in notes['1405-162']
assert '−0.288' in next(q for q in qs if q['id']=='1405-162')['solution']
assert len(rows('key-pending.csv'))==1
header,*annual=rows('key-summary.csv')
assert len(header)==len(set(header))==10
assert all(len(row)==len(header) for row in annual)
assert next(r for r in annual if r[0]=='1400')[header.index('کد دفترچه')]=='716C'
assert all(q['keyCode']=='C' for q in qs if q['y']==1400)
print('PASS unique key-summary columns, 716C, 0 pending keys, 27 historical notes match remaining.csv plus two flagged return questions')
if len(sys.argv)>1:
 with ZipFile(sys.argv[1]) as z:
  assert z.testzip() is None
  base=json.loads(z.read('Taraz/data/bank.json'))['Q']
  assert json.loads(z.read('Taraz/data/notes.json'))=={k:v for k,v in notes.items() if k in historical}
  for f in ('key.sha256','options.sha256','lessons.json'):
   assert z.read('Taraz/data/'+f)==(root/'data'/f).read_bytes()
  changed=[];codes=[]
  assert len(base)==len(qs)==1720
  for a,b in zip(base,qs):
   for k in a.keys()|b.keys():
    if a[k]==b[k]:continue
    if k=='solution':changed.append(a['id'])
    elif k=='keyCode' and b['y']==1400 and a[k] is None and b[k]=='C':codes.append(b['id'])
    else:raise AssertionError((a['id'],k))
  round_one='Taraz/figures/finance-0.webp' in z.namelist()
  if round_one:
   assert changed==['1405-162'] and not codes
  else:
   assert set(changed)=={'1403-16','1403-39','1398-15','1405-162'} and len(codes)==160
  assert set(changed)&notes.keys()=={'1405-162'}
  excluded={f'pages/{i}.jpg' for i in [14010,14011,14020,14021]}
  pages={f[6:] for f in z.namelist() if f.startswith('Taraz/pages/') and not f.endswith('/')}
  assert not excluded.intersection(q['keyFile'] for q in qs)
  if round_one:assert not pages&excluded
  assert pages-excluded=={p.relative_to(root).as_posix() for p in (root/'pages').iterdir()}
  for name in pages-excluded:assert z.read('Taraz/'+name)==(root/name).read_bytes()
  print('PASS previous release SHA256',hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest())
  print('PASS 1720/1720 ID, number, booklet, crop and option identical. Expected changes only. All referenced page files byte-identical.')

