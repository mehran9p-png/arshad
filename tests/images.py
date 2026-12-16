"""Decode every bundled image. Optional --samples DIRECTORY exports a manual QA sheet for each year."""
import argparse,json
from collections import Counter,defaultdict
from pathlib import Path
from PIL import Image,ImageDraw
args=argparse.ArgumentParser()
args.add_argument('--samples',type=Path)
out=args.parse_args().samples
root=Path(__file__).resolve().parents[1]
Q=json.loads((root/'data/bank.json').read_text(encoding='utf8'))['Q']
assets=Counter()
pages={}
for p in sorted((root/'pages').iterdir()):
 assets[p.suffix]+=1
 if p.suffix=='.pdf':
  assert p.read_bytes().startswith(b'%PDF-'),p
  continue
 with Image.open(p) as im:
  im.load()
  assert min(im.size)>0
  if p.suffix=='.webp':
   assert im.width==1200
   pages[p.name]=im.size
groups=defaultdict(list)
def name(q):return f"{q['y']}-{q['p']}.webp"
for q in Q:
 w,h=pages[name(q)]
 assert (root/q['keyFile']).is_file()
 if q['s']:assert 0<=q['l']<q['h']<=h,q['id']
 groups[q['y'],q['s']].append(q)
assert len(groups)==88
print('PASS all image files decoded, PDF signatures, page references, crop bounds and year/subject groups:',len(groups),dict(assets))
if out:
 out.mkdir(parents=True,exist_ok=True)
 for year in sorted(set(q['y'] for q in Q)):
  rows=[]
  for s in range(8):
   g=groups[year,s]
   row=[]
   for q in (g[0],g[-1],max(g,key=lambda q:q['h']-q['l']) if s else g[len(g)//2]):
    img=Image.open(root/'pages'/name(q)).convert('L')
    if s:img=img.crop((0,q['l'],1200,q['h']))
    img.thumbnail((600,900))
    row.append((q['id'],img))
   rows.append(row)
  heights=[max(img.height for _,img in row)+28 for row in rows]
  sheet=Image.new('L',(1812,sum(heights)),220)
  pen=ImageDraw.Draw(sheet)
  y=0
  for row,h in zip(rows,heights):
   for i,(label,img) in enumerate(row):
    pen.text((604*i,y+4),label,fill=0)
    sheet.paste(img,(604*i,y+24))
   y+=h
  sheet.save(out/f'{year}.png')
