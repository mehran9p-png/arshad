"""Release invariants. Optional argument is the ZIP immediately before the polish pass."""
from collections import Counter
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import sys,json,csv,os,re
from PIL import Image
os.chdir(Path(__file__).resolve().parents[1])
def data(name):return json.loads(Path('data/'+name+'.json').read_text(encoding='utf-8'))
Q=data('bank')['Q']
lessons=data('lessons')
changes=data('changes')
assert len(Q)==1720 and all(not q.get('hold') and q['keyOption'] in [1,2,3,4] for q in Q)
keys=bytes(q['keyOption'] for q in Q)
digest=sha256(keys).hexdigest()
assert digest==Path('data/options.sha256').read_text().strip()
assert len(lessons)==49
assert all(len(a['cards'])==3 and all(len(c)==2 and all(c) for c in a['cards']) and all(a[v] for v in ('core','example','rule','trap')) for a in lessons.values())
for q in Q:
 assert list(lessons)[q['lessonId']]==q['topic']
 assert q['level']==q['targetLevel']
 assert len(q['solution'].strip())>={'A':90,'B':65,'C':40}[q['level']],q['id']
 assert not re.search('[يك]',q['keywords'])
counts=Counter(q['topic'] for q in Q)
with open('frequencies.csv',encoding='utf-8-sig') as f:
 rows=list(csv.reader(f))[1:]
assert len(rows)==49 and {r[1]:int(r[2]) for r in rows}==counts
assert all(int(r[3])==sum(int(o[2]) for o in rows if o[0]==r[0]) for r in rows)
pictures=list(Path('art').glob('*.webp'))
size=sum(p.stat().st_size for p in pictures)
assert size<1500000 and len(pictures)==13
for p in pictures:
 with Image.open(p) as im:
  im.load()
  assert im.size==((1800,1200) if p.stem=='hero' else (1024,1024)),p
  assert im.format=='WEBP' and p.stat().st_size<=(300000 if p.stem=='hero' else 100000),p
assert {p.stem for p in pictures}=={'hero',*map(str,range(12))}
if len(sys.argv)>1:
 with ZipFile(sys.argv[1]) as z:
  old=json.loads(z.read('Taraz/data/bank.json'))
  assert old['L']==data('bank')['L']
  assert bytes(q['keyOption'] for q in old['Q'])==keys
  assert [q['id'] for q in old['Q'] if q['level']=='A']==data('arithmetic_ids')
  for o,q in zip(old['Q'],Q):
   assert all(o[k]==q[k] for k in ('id','keyOption','s','b','p','l','h','topic'))
   assert (q['id'] in set(changes)|{'1403-39','1403-16','1398-15'})==(o['solution']!=q['solution'])
   if q['id'] in changes:assert changes[q['id']]['old']==o['solution']
   if o['level']=='method' or (o['level']=='A' and len(o['solution'])<90):assert q['id'] in changes
 print('PASS direct byte comparison with previous ZIP, stable IDs, old lessons, 27 replacements and short A coverage')
print('PASS raw keyOption SHA256',digest,'held 0')
print('PASS solution floors A90 B65 C40, topics and CSV, 49 lessons, 147 cards,',size,'art bytes')
from arithmetic import values,ids
expected=Path('tests/arithmetic.txt').read_text().splitlines()
assert [f'{i} {ids[i]} {round(x,7)}' for i,x in enumerate(values)]==expected
assert abs(values[372]-620)<1e-8 and abs(values[89]-15542.36)<.01 and abs(values[53]-17.015625)<1e-8
print('PASS 530 arithmetic and symbolic probes against recorded run. Not a proof of full solution correctness.')
