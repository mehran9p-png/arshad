'use strict';
const $=id=>document.getElementById(id), f=TarazFinance, {subjects,collection,track,english}=config;
const fa=n=>n.toLocaleString('fa-IR',{useGrouping:false,maximumFractionDigits:5});
const el=(tag,s)=>{const e=document.createElement(tag);if(s!=null)e.textContent=s;return e};
document.documentElement.className=new URLSearchParams(location.search).get('theme');
function route(){
 const pages=Array.from(document.querySelectorAll('section'));
 const id=pages.find(p=>p.id===location.hash.slice(1))?.id??pages[0].id;
 for(const page of pages)page.hidden=page.id!==id;
 document.querySelectorAll('nav button').forEach(b=>{
  b.classList.toggle('active',b.dataset.page===id);
  b.setAttribute('aria-pressed',String(b.dataset.page===id));
  b.onclick=()=>location.hash=b.dataset.page;
 });
}
window.addEventListener('hashchange',route);route();
function fields(parent,spec,output,calculate){
 const container=el('div');container.className='fields';
 const inputs=spec.map(([name,value])=>{
  const label=el('label',name),input=el('input');input.dir='ltr';input.value=value;input.autocomplete='off';
  if(typeof value==='string')label.style.gridColumn='1 / -1';
  label.append(input);container.append(label);return input;
 });
 function draw(){
  output.replaceChildren();output.className='';
  try{
   for(const [name,value] of Object.entries(calculate(inputs.map(i=>i.value)))){
    const line=el('div',name),n=el('bdi',fa(value));n.dir='ltr';line.append(n);output.append(line);
   }
  }catch(e){output.textContent=e.message;output.className='error'}
 }
 container.oninput=draw;parent.append(container);draw();
}
const saved=new Map();
function formulas(chosen){
 const query=TarazStudy.normalize($('formulaSearch').value),list=$('tools'),area=$('calculator');
 list.replaceChildren();area.replaceChildren();
 f.cards.forEach(([name,formula,help,spec],i)=>{
  if(!TarazStudy.normalize([name,formula,help].join(' ')).includes(query))return;
  chosen??=i;
  const button=el('button',name);button.onclick=()=>formulas(i);list.append(button);
  if(chosen!==i)return;
  button.className='active';
  if(!saved.has(i)){
   const box=el('div'),out=el('output');box.append(el('h2',name),el('code',formula),el('p',help));
   fields(box,spec,out,v=>f.run(i,v));box.append(out);saved.set(i,box);
  }
  area.append(saved.get(i));
 });
 if(!area.childElementCount)area.textContent='فرمولی پیدا نشد.';
}
$('formulaSearch').oninput=()=>formulas();formulas();
fields($('inputs'),subjects.map(s=>[s.title+' · ضریب '+fa(s.weight),0]),$('average'),v=>({'میانگین موزون (٪)':f.weighted(v.map(f.number),subjects)}));
