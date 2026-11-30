/* Transaction-complete persistence; never removes existing Safari data to make space. */
(function(root){'use strict';
function database(idb,name='minest.durable.v1'){let opened;function open(){return opened||(opened=new Promise((resolve,reject)=>{if(!idb)return reject(Error('IndexedDB unavailable'));let expired=false,timer=setTimeout(()=>{expired=true;opened=null;reject(Error('本机数据库打开超时'));},10000),q=idb.open(name,1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onerror=()=>{clearTimeout(timer);opened=null;reject(q.error);};q.onblocked=()=>{clearTimeout(timer);opened=null;expired=true;reject(Error('本机数据库被其他页面阻塞'));};q.onsuccess=()=>{clearTimeout(timer);if(expired){q.result.close();return;}q.result.onversionchange=()=>{q.result.close();opened=null;};resolve(q.result);};}));}
function transaction(key,reduce){return open().then(db=>new Promise((resolve,reject)=>{let tx=db.transaction('kv',reduce?'readwrite':'readonly'),store=tx.objectStore('kv'),request=store.get(key),value,timer=setTimeout(()=>{try{tx.abort();}catch(e){}reject(Error('本机保存事务超时'));},10000);request.onsuccess=()=>{try{value=reduce?reduce(request.result):request.result;if(reduce)store.put(value,key);}catch(e){reject(e);tx.abort();}};tx.oncomplete=()=>{clearTimeout(timer);resolve(value);};tx.onabort=tx.onerror=()=>{clearTimeout(timer);reject(tx.error||Error('本机事务未完成'));};}));}
return {read:key=>transaction(key),update:transaction,all:()=>open().then(db=>new Promise((resolve,reject)=>{let tx=db.transaction('kv','readonly'),out={},q=tx.objectStore('kv').openCursor();q.onsuccess=()=>{let c=q.result;if(c){out[c.key]=c.value;c.continue();}};tx.oncomplete=()=>resolve(out);tx.onabort=tx.onerror=()=>reject(tx.error||Error('读取本机数据库失败'));}))};}
function createCache(storage,db,onError){let memory=new Map(),jobs=new Set(),failed=new Map();
let ready=db.all().then(rows=>{Object.keys(rows).filter(k=>k!=='routine.envelope').forEach(k=>{if(!memory.has(k))memory.set(k,rows[k]);});}).catch(()=>{});
function getItem(key){if(memory.has(key))return memory.get(key);return storage.getItem(key);}
function setItem(key,value){value=String(value);memory.set(key,value);let localOK=false;try{storage.setItem(key,value);localOK=storage.getItem(key)===value;}catch(e){}
let job=db.update(key,()=>value).then(result=>{failed.delete(key);return result;}).catch(e=>{if(!localOK){failed.set(key,e);if(onError)onError(e);throw e;}});jobs.add(job);job.then(()=>{jobs.delete(job);},()=>jobs.delete(job));job.catch(()=>{});return job;}
return {ready,getItem,setItem,flush:async()=>{await ready;await Promise.all(Array.from(jobs));if(failed.size)throw failed.values().next().value;},database:db};}
function record(storage,db,key,{legacy=key,merge=(_old,next)=>next,format,seed,normalizeLegacy=v=>v}={}){
 const pendingKey='minest.durable.pending:'+key;
 const local=k=>{try{return JSON.parse(storage.getItem(k));}catch(e){return null;}};
 const pendingEntry=()=>{try{
  const raw=storage.getItem(pendingKey);
  if(!raw)return null;
  return {raw,journal:JSON.parse(raw)};
 }catch(e){return null;}};
 const staged=local(pendingKey);
 const legacyValue=local(legacy);
 const fallback=()=>legacyValue==null?seed?.():normalizeLegacy(legacyValue);
 const readDisk=v=>typeof v==='string'?JSON.parse(v):v;
 const replay=(disk,journal,offline=disk==null)=>format
  ?format.replay(disk??fallback(),journal,offline)
  :disk==null?journal.value:merge(disk,journal.value,journal.base);
 let value=staged&&!format?staged.value:legacyValue,dirty=false,unsafe=false,job=Promise.resolve(),retry=null;
 const unavailable=Symbol();
 const ready=db.read(key).catch(()=>unavailable).then(raw=>{
  if(dirty)return;
  if(raw===unavailable){
   const pending=format&&pendingEntry();
   if(pending)value=replay(undefined,pending.journal,true);
   return;
  }
  const pending=pendingEntry(),disk=readDisk(raw);
  if(pending){value=replay(disk,pending.journal);saveJournal(pending.journal,pending.raw,undefined,disk);}
  else if(raw!==undefined)value=disk;
 }).catch(()=>{});
 function set(next,base,options){
  return stageEdit(format?format.create(next,base,options):JSON.parse(JSON.stringify({value:next,base})),next);
 }
 function stageEdit(edit,next){
  const previous=pendingEntry();
  value=format?next:edit.value;
  const retryEdit=()=>stageEdit(edit,next);
  if(!previous)return saveJournal(edit,undefined,retryEdit,next);
  const pending=previous.journal;
  const combined=format?format.append(pending,edit):{value:replay(pending.value,edit)};
  return saveJournal(combined,previous.raw,retryEdit,next);
 }
 function saveJournal(journal,previousRaw,retryEdit,offlineBase){
  dirty=true;retry=retryEdit||(()=>saveJournal(journal,previousRaw,undefined,offlineBase));
  const raw=JSON.stringify(journal);
  let staged=false;
  try{storage.setItem(pendingKey,raw);staged=storage.getItem(pendingKey)===raw;}catch(e){}
  unsafe=!staged;
  const save=job.catch(()=>{}).then(()=>db.update(key,disk=>replay(readDisk(disk),journal))).then(saved=>{
   const committedJournal=staged?raw:previousRaw;
   try{if(committedJournal!=null&&storage.getItem(pendingKey)===committedJournal)storage.removeItem(pendingKey);}catch(e){}
   return saved;
  },error=>{if(!staged)throw error;return format?replay(offlineBase,journal,true):journal.value;});
  job=save.then(saved=>{if(job===result){value=saved;dirty=false;unsafe=false;}return saved;});
  const result=job;result.catch(()=>{});
  return result;
 }
 function flush(){
  if(dirty)return job.catch(()=>retry());
  const pending=format&&pendingEntry();
  return pending?saveJournal(pending.journal,pending.raw,undefined,value):job;
 }
 return {ready,get:()=>value,set,unsafe:()=>unsafe,flush};
}
function routine(o) {
 const E=o.envelope;
 const key='liquid-routine.envelope.v2';
 const actor=o.actor+':'+(globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2));
 let current=null,view=null,confirmed=null,queue=Promise.resolve(),error=null,writing=0,editing=0,hydrated=false;
 const migrate=x=>{if(!x)return null;let e=E.migrate(x);e.pending=!!x.pending;return e;};
 function covered(e,r){if(!r)return false;let m=E.merge(e,r);return E.stable(m.sync)===E.stable(r.sync)&&['tasks','routines','runs'].every(k=>E.stable(E.values(m.state,k))===E.stable(E.values(r.state,k)));}
 function combine(a,b){if(!a)return migrate(b);if(!b)return migrate(a);let e=E.merge(a,b);e.pending=!!(a.pending||b.pending);return e;}
 function changed(){if(o.status)o.status({saving:editing>0,error:error&&String(error.message||error)});}
 function applyState(){const raw=JSON.stringify(current.state);if(view!==raw){view=raw;if(o.apply)o.apply(raw);}return raw;}
 function readLocal(){const raw=o.storage.getItem(key);return raw?migrate(JSON.parse(raw)):null;}
 function stage(snapshot){
  let local;
  try{local=readLocal();}catch(e){}
  const out=combine(snapshot,local);
  out.pending=!covered(out,confirmed);
  const raw=JSON.stringify(out);
  o.storage.setItem(key,raw);
  if(o.storage.getItem(key)!==raw)throw Error('本机保存未确认');
  return out;
 }
 let ready=(async()=>{let legacy,localError;
  try{legacy=readLocal();if(!legacy){const raw=o.storage.getItem('liquid-routine.v1');if(raw)legacy=migrate({state:JSON.parse(raw),at:Number(o.storage.getItem('liquid-routine.savedAt'))||0,pending:true});}}catch(e){localError=e;}
  let disk;try{disk=await o.database.read('routine.envelope');}catch(e){if(localError)throw localError;}
  if(!disk&&!legacy&&localError)throw localError;
  current=combine(disk,legacy);
  if(disk&&covered(current,disk))current.pending=!!disk.pending;
  hydrated=true;if(current&&current.pending)o.notify();changed();
 })();ready.catch(e=>{error=e;changed();});
 function persist(snapshot,announce=false){
  let staged;
  try{staged=stage(snapshot);snapshot=staged;}catch(e){}
  writing++;if(announce)editing++;changed();
  let job=queue.catch(()=>{}).then(()=>o.database.update('routine.envelope',disk=>{
   let out=combine(disk,snapshot);out.pending=!covered(out,confirmed);return out;
  }).catch(()=>stage(snapshot))).then(saved=>{
   const before=E.stable(current.state);current=combine(saved,current);current.pending=!covered(current,confirmed);error=null;
   const accepted=applyState();if(current.pending&&before!==E.stable(current.state))o.notify();return accepted;
  }).catch(e=>{error=e;throw e;}).finally(()=>{writing--;if(announce)editing--;changed();});
  queue=job;job.catch(()=>{});return job;
 }
 return {
  ready,
  get(){if(!hydrated)throw Error('日程正在从本机数据库恢复');view=current?JSON.stringify(current.state):null;return view;},
  set(raw,previous){
   if(!hydrated)throw Error('日程尚未完成恢复');
   let incoming=JSON.parse(raw),before=previous?JSON.parse(previous):view?JSON.parse(view):current?.state||incoming;
   if(current&&E.stable(before)===E.stable(incoming))return JSON.stringify(current.state);
   try{current=combine(current,readLocal());}catch(e){}
   current=E.edit(current||{state:incoming},before,incoming,actor,Date.now());current.pending=true;view=JSON.stringify(current.state);
   persist(migrate(current),true);o.notify();return view;
  },
  cloud(){if(!hydrated)throw Error('日程尚未完成恢复');return current?{v:2,at:current.at,clock:current.clock,state:current.state,sync:current.sync}:null;},
  pending(){return !!error||!!current?.pending;},
  isSaving(){return writing>0||!!error;},
  async mergeCloud(remote){
   await ready;if(!remote?.state)return;
   confirmed=E.merge(confirmed,remote);
   const before=E.stable(current);const next=combine(current,remote);next.pending=!covered(next,confirmed);
   // Repeated polls/ACKs must not write the database or re-render the timeline.
   if(before===E.stable(next))return queue;
   current=next;applyState();if(current.pending)o.notify();return persist(migrate(current));
  },
  async flush(){await ready;try{await queue;}catch(e){}if(error&&current&&writing===0)await persist(migrate(current),true);if(error)throw error;},
  read(){return current;}
 };
}
const api={database,createCache,record,routine};if(typeof module==='object'&&module.exports)module.exports=api;else {root.MinestDurable=api;const db=database(root.indexedDB);root.MinestDurableStorage=createCache(root.localStorage,db);}
})(typeof window!=='undefined'?window:this);
