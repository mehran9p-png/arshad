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
assert len(notes)==27 and set(notes)=={r[0] for r in rows('remaining.csv')[1:]}
assert len(rows('key-pending.csv'))==1
header,*annual=rows('key-summary.csv')
assert len(header)==len(set(header))==10
assert all(len(row)==len(header) for row in annual)
assert next(r for r in annual if r[0]=='1400')[header.index('کد دفترچه')]=='716C'
assert all(q['keyCode']=='C' for q in qs if q['y']==1400)
print('PASS unique key-summary columns, 716C, 0 pending keys, 27 notes match remaining.csv')
if len(sys.argv)>1:
 with ZipFile(sys.argv[1]) as z:
  assert z.testzip() is None
  base=json.loads(z.read('Taraz/data/bank.json'))['Q']
  for f in ('key.sha256','notes.json','options.sha256','lessons.json'):
   assert z.read('Taraz/data/'+f)==(root/'data'/f).read_bytes()
  changed=[];codes=[]
  assert len(base)==len(qs)==1720
  for a,b in zip(base,qs):
   for k in a.keys()|b.keys():
    if a[k]==b[k]:continue
    if k=='solution':changed.append(a['id'])
    elif k=='keyCode' and b['y']==1400 and a[k] is None and b[k]=='C':codes.append(b['id'])
    else:raise AssertionError((a['id'],k))
  assert sorted(changed)==sorted(['1403-16','1403-39','1398-15']) and len(codes)==160
  assert not set(changed)&notes.keys()
  excluded={f'pages/{i}.jpg' for i in [14010,14011,14020,14021]}
  pages={f[6:] for f in z.namelist() if f.startswith('Taraz/pages/') and not f.endswith('/')}
  assert not excluded.intersection(q['keyFile'] for q in qs)
  assert pages-excluded=={p.relative_to(root).as_posix() for p in (root/'pages').iterdir()}
  for name in pages-excluded:assert z.read('Taraz/'+name)==(root/name).read_bytes()
  print('PASS previous release SHA256',hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest())
  print('PASS 1720/1720 ID, number, booklet, crop and option identical. Only 3 solution and 160 keyCode fields changed. All referenced page files byte-identical.')

