"""Compare an untouched original ZIP with the final project. Never execute JavaScript from the input."""
from pathlib import Path
from zipfile import ZipFile
from collections import Counter
import hashlib, json, sys
root=Path(__file__).resolve().parents[1]
def read(name):
 return json.loads((root/'data'/name).read_text(encoding='utf8'))
new=read('bank.json')
audit=read('audit.json')
with ZipFile(sys.argv[1]) as z:
 assert z.testzip() is None
 original=json.loads(z.read('Taraz/bank.js').decode('utf-8-sig').split('=',1)[1].strip().rstrip(';'))
 for name in z.namelist():
  if name.startswith('Taraz/pages/') and not name.endswith('/'):
   if name in {f'Taraz/pages/{n}.jpg' for n in (14010,14011,14020,14021)}:
    assert not (root/name[6:]).exists() and all(q['keyFile']!=name[6:] for q in new['Q'])
    continue
   assert (root/name[6:]).read_bytes()==z.read(name),name
assert original['L']==new['L'] and original['SRC']==new['SRC']
Q=original['Q']
freq=Counter(q['topic'] for q in Q if q['topic'])
stats=(len(Q),sum(bool(q['solution'].strip()) for q in Q),sum(not q['solution'].strip() for q in Q),sum(q['s']==0 and not q['topic'] for q in Q),len(freq),sum(n==1 for n in freq.values()),sum(q['hold'] for q in Q))
assert stats==(1720,355,1365,150,901,584,1288),stats
print('PASS input: total, solved, empty, English unassigned, topics, singletons, held:',*stats)
sha=hashlib.sha256(''.join(f"{q['id']}={q['keyOption']}\n" for q in Q).encode()).hexdigest()
assert sha==(root/'data/key.sha256').read_text().strip()
assert len(new['Q'])==len(Q)
cuts=edits=0
for before,after in zip(Q,new['Q']):
 for k in ('id','n','y','s','p','keyOption','keyFile','booklet'):
  assert before[k]==after[k],(k,before['id'])
 assert before['a']==after['keyOption']
 assert before['hold']==after['wasHeld'] and before['topic']==after['originalTopic']
 assert bool(before['solution'])==after['hadSolution']
 changed=bool(before['solution']) and after['solution']!=before['solution']
 assert changed==after['revised']
 if changed:assert audit[before['id']]['oldSolution']==before['solution']
 edits+=changed
 cuts+=any(before[k]!=after[k] for k in ('l','h'))
print('PASS unchanged keys, lesson data, question and referenced key files. Prior solutions edited:',edits,'crop ranges adjusted:',cuts)
