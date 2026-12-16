'use strict';
// Keep the current release across restarts. Only an explicit user message
// moves the pointer to a fully verified new set of assets.
const scope=self.registration.scope;
const prefix='taraz:'+scope+':';
const meta=prefix+'status',control=scope+'__taraz_status';
const getState=async()=>{const r=await (await caches.open(meta)).match(control);return r?r.json():{}};
async function setState(state){await (await caches.open(meta)).put(control,Response.json(state))}
async function broadcast(state){
 const tabs=await clients.matchAll({includeUncontrolled:true,type:'window'});
 tabs.filter(t=>t.url.startsWith(scope)).forEach(t=>t.postMessage({type:'taraz-status',...state}));
}
async function prepare(){
 const before=await getState(),start=Date.now();
 const response=await fetch(scope+'offline-list.json',{cache:'no-store'});
 if(!response.ok)throw Error('release list');
 const {files,version,size}=await response.json();
 if(!/^[a-f0-9]{12}$/.test(version)||!files['index.html'])throw Error('invalid release');
 if(before.active===version||before.pending===version)return before;
 const target=await caches.open(prefix+version);
 const source=before.active?await caches.open(prefix+before.active):null;
 const jobs=Object.entries(files);
 const copy=async()=>{
  while(jobs.length){
   const [path,hash]=jobs.pop(),url=new URL(path,scope).href;
   if(!url.startsWith(scope))throw Error('outside scope');
   let r;
   if(source&&before.hashes?.[path]===hash)r=await source.match(url);
   if(!r){
    // Reuse the first page load only if the bytes match this release.
    for(const cache of before.active?['no-store']:['force-cache','no-store']){
     r=await fetch(url,{cache});
     if(r.ok&&!r.redirected){
      const digest=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer());
      const hex=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
      if(hex===hash)break;
     }
     if(cache==='no-store')throw Error(path);
    }
   }
   await target.put(url,r);
  }
 };
 try{await Promise.all(Array.from({length:5},copy))}
 catch(err){jobs.length=0;await caches.delete(prefix+version);throw err}
 const state=before.active?{...before,pending:version,nextHashes:files,nextSize:size}:
  {active:version,hashes:files,size,ms:Date.now()-start};
 await setState(state);
 if(before.pending)await caches.delete(prefix+before.pending);
 return state;
}
let checking;
function check(){return checking??=prepare().finally(()=>{checking=null})}
const status=({active,pending,size,ms})=>({active,pending,size,ms});
self.addEventListener('install',event=>event.waitUntil(check()));
self.addEventListener('activate',event=>event.waitUntil(clients.claim()));
self.addEventListener('message',event=>event.waitUntil((async()=>{
 const type=event.data?.type;
 if(type==='taraz-check'){
  const state=await getState();
  if(state.active)event.source.postMessage({type:'taraz-status',...status(state)});
  try{await broadcast(status(await check()))}catch{if(!state.active)await broadcast({failed:true})}
 }else if(type==='taraz-accept'){
  if(checking)await checking.catch(()=>{});
  const state=await getState();
  if(state.pending){
   const next={active:state.pending,hashes:state.nextHashes,size:state.nextSize};
   await setState(next);
   await caches.delete(prefix+state.active);
   await broadcast(status(next));
  }
  event.source.postMessage({type:'taraz-reload'});
 }else if(type==='taraz-activate-worker')await self.skipWaiting();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||!url.href.startsWith(scope))return;
 url.search='';url.hash='';
 if(url.href===scope)url.pathname+='index.html';
 event.respondWith((async()=>{
  try{
   const {active}=await getState();
   if(active){
    const cached=await (await caches.open(prefix+active)).match(url.href);
    if(cached)return cached;
   }
  }catch{}
  return fetch(req);
 })());
});
