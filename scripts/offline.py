"""Publisher helper only. The delivered site is directly runnable."""
from pathlib import Path
from hashlib import sha256
import json
root=Path(__file__).resolve().parents[1]
files={}
for p in sorted(root.rglob('*')):
 if not p.is_file():continue
 name=p.relative_to(root).as_posix()
 if name.split('/')[0] in ['scripts','tests','data'] or name in ('offline-list.json','sw.js','CHANGELOG.md'):continue
 if name.startswith('.') or '__pycache__' in name:continue
 files[name]=sha256(p.read_bytes()).hexdigest()
version=sha256(json.dumps(files,sort_keys=True).encode()).hexdigest()[:12]
size=sum((root/f).stat().st_size for f in files)
(root/'offline-list.json').write_text(json.dumps(dict(version=version,size=size,files=files),separators=(',',':')))
print('Offline release',version,len(files),'assets',size,'bytes')
