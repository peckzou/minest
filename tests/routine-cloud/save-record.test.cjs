const {test}=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const D=require('../../tools/storage/durable.js'),mergeBoard=require('../../tools/cloud-transport/board-merge.js');
const boardOptions={format:mergeBoard.journal};
const gate=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function stores(initial){
 const values=new Map();let data=initial,quota=false,offline=false,block=null,queue=Promise.resolve();
 return {
  storage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>{if(quota)throw Error('quota');values.set(k,v);},removeItem:k=>values.delete(k)},
  db:{read:async()=>data,update:(_k,fn)=>(queue=queue.catch(()=>{}).then(async()=>{if(block)await block.promise;if(offline)throw Error('IDB unavailable');return data=fn(data);}))},
  quota:v=>{quota=v;},offline:v=>{offline=v;},block:v=>{block=v;},data:()=>data
 };
}
test('the local journal supersedes older disk data on reload before a transaction commits',async()=>{
 const f=stores({step:1}),hold=gate();f.block(hold);
 const make=()=>D.record(f.storage,f.db,'study');const first=make();await first.ready;
 const save=first.set({step:2});const reload=make();await reload.ready;
 a.deepEqual(reload.get(),{step:2});a.deepEqual(f.data(),{step:1});
 hold.resolve();await Promise.all([save,reload.flush()]);
 a.deepEqual(f.data(),{step:2});
 await reload.set(null);
 const ended=make();await ended.ready;a.equal(ended.get(),null);
});
test('a rejected local write cannot report saved; retry commits the same draft when storage returns',async()=>{
 const f=stores();f.quota(true);f.offline(true);
 const record=D.record(f.storage,f.db,'study');await record.ready;
 await a.rejects(record.set({step:3}),/IDB unavailable/);
 a.equal(record.unsafe(),true);a.deepEqual(record.get(),{step:3});
 f.offline(false);await record.flush();
 a.equal(record.unsafe(),false);a.deepEqual(f.data(),{step:3});
});
test('an IndexedDB-only save supersedes an earlier journal-only save',async()=>{
 const f=stores(),make=()=>D.record(f.storage,f.db,'study');
 const writer=make();await writer.ready;
 f.offline(true);await writer.set({step:1});
 f.offline(false);f.quota(true);await writer.set({step:2});
 const reload=make();await reload.ready;
 a.deepEqual(reload.get(),{step:2});
});
test('committing an IndexedDB-only save does not clear a newer journal from another tab',async()=>{
 const f=stores(),make=()=>D.record(f.storage,f.db,'study');
 const writer=make();await writer.ready;
 f.offline(true);await writer.set({step:1});
 const hold=gate();f.block(hold);f.offline(false);f.quota(true);
 const committing=writer.set({step:2});
 f.quota(false);
 const other=D.record(f.storage,{...f.db,update:()=>new Promise(()=>{})},'study');
 other.set({step:3});
 hold.resolve();await committing;
 const reload=make();await reload.ready;
 a.deepEqual(reload.get(),{step:3});
 await reload.flush();
});
test('board transactions merge changes from two stale tabs, including deletion',async()=>{
 const base=[{id:'one',title:'One',columns:[]},{id:'two',title:'Two',columns:[]}],f=stores(base);
 const A=D.record(f.storage,f.db,'boards',boardOptions),B=D.record(f.storage,f.db,'boards',boardOptions);
 await Promise.all([A.ready,B.ready]);
 await Promise.all([A.set([{...base[0],title:'Edited'},base[1]],base),B.set([base[0]],base)]);
 a.deepEqual(f.data(),[{...base[0],title:'Edited'}]);
});
test('the app board record does not resurrect a permanently deleted board after a stale list rename',async()=>{
 const page=fs.readFileSync('iphone.html','utf8');
 const start=page.indexOf('var boardsRecord ='),end=page.indexOf('var minestBoardsBootDone',start);
 const keep={id:'keep',title:'Another board',columns:[]};
 const sandbox={id:'sandbox',title:'QA50 Sandbox',columns:[{id:'list',title:'Original',cards:[]}]};
 const base=[keep,sandbox],f=stores(base);
 const make=()=>{
  const context={window:{MinestDurable:D,MinestBoardMerge:mergeBoard},localStorage:f.storage,boardsDatabase:f.db,
   IDB_BOARDS_RECORD_KEY:'boards',STORAGE_BOARDS_KEY:'legacy',minestMerge3:mergeBoard};
  vm.runInNewContext(page.slice(start,end),context);
  return context.boardsRecord;
 };
 const stale=make(),deleting=make();await Promise.all([stale.ready,deleting.ready]);
 const hydratedBase=[keep,{...sandbox,workspace:'General'}];
 await deleting.set([keep],hydratedBase);a.deepEqual(f.data(),[keep]);
 await stale.set([keep,{...sandbox,columns:[{...sandbox.columns[0],title:'Stale rename'}]}],base);
 const reload=make();await reload.ready;
 a.deepEqual(reload.get(),[keep]);
});
test('a stale edit does not erase another pending edit to a board the stale tab never loaded',async()=>{
 const one={id:'one',title:'One',columns:[]},two={id:'two',title:'Two',columns:[{id:'list',title:'List',cards:[{id:'card',title:'Keep me'}]}]};
 const f=stores([one,two]),stalled={...f.db,update:()=>new Promise(()=>{})};
 const writer=D.record(f.storage,stalled,'boards',boardOptions),stale=D.record(f.storage,stalled,'boards',boardOptions);
 await Promise.all([writer.ready,stale.ready]);
 const editedTwo={...two,title:'Edited two'},editedOne={...one,title:'Edited one'};
 writer.set([one,editedTwo],[one,two]);
 stale.set([editedOne],[one]);
 const reload=D.record(f.storage,f.db,'boards',boardOptions);await reload.ready;await reload.flush();
 a.deepEqual(f.data(),[editedOne,editedTwo]);
});
test('a backup restore explicitly recreates a board that a stale journal still claims is present',async()=>{
 const keep={id:'keep',title:'Keep',columns:[]},original={id:'restored',title:'Original',columns:[]};
 const f=stores([keep]),stalled={...f.db,update:()=>new Promise(()=>{})};
 const stale=D.record(f.storage,stalled,'boards',boardOptions),restore=D.record(f.storage,f.db,'boards',boardOptions);
 await Promise.all([stale.ready,restore.ready]);
 stale.set([keep,{...original,title:'Stale Edit'}],[keep,original]);
 const backup={...original,title:'Backup'};
 await restore.set([keep,backup],[keep,original],{restore:[backup.id]});
 const reload=D.record(f.storage,f.db,'boards',boardOptions);await reload.ready;
 a.deepEqual(reload.get(),[keep,backup]);
});
test('a pending card deletion does not erase the newer baseline for deleting its list',async()=>{
 const card={id:'card',title:'Card'},list=(...cards)=>({id:'list',cards});
 const boards=(...columns)=>[{id:'board',columns}];
 await replayBoardDrafts(boards(list()),[
  [boards(list()),boards(list(card))],
  [boards(),boards(list())]
 ],boards());
});
test('moving a card back to a list uses the move’s own baseline',async()=>{
 const card={id:'card',title:'Card'},list=(id,...cards)=>({id,cards});
 const boards=(...columns)=>[{id:'board',columns}];
 const original=boards(list('former',card),list('current'));
 const moved=boards(list('former'),list('current',card));
 await replayBoardDrafts(moved,[
  [boards(list('current')),original],
  [original,moved]
 ],original);
});
async function replayBoardDrafts(disk, drafts, expected){
 const f=stores(disk),stalled={...f.db,update:()=>new Promise(()=>{})};
 const tabs=drafts.map(()=>D.record(f.storage,stalled,'boards',boardOptions));
 await Promise.all(tabs.map(tab=>tab.ready));
 drafts.forEach(([value,base],i)=>tabs[i].set(value,base));
 const reload=D.record(f.storage,f.db,'boards',boardOptions);await reload.ready;await reload.flush();
 a.deepEqual(f.data(),expected);
}
test('replaying a stale board journal merges the edit against its original base and current disk',async()=>{
 const base=[{id:'one',title:'One',columns:[]},{id:'two',title:'Two',columns:[]}],f=stores(base);
 const beforeReload=D.record(f.storage,{...f.db,update:()=>new Promise(()=>{})},'boards',boardOptions);
 await beforeReload.ready;
 beforeReload.set([{...base[0],title:'Stale tab edit'}],base);
 await f.db.update('boards',()=>[{...base[0],archived:true},base[1],{id:'three',title:'Other tab',columns:[]}]);
 const recovered=D.record(f.storage,f.db,'boards',boardOptions);await recovered.ready;
 const expect=[{...base[0],title:'Stale tab edit',archived:true},{id:'three',title:'Other tab',columns:[]}];
 a.deepEqual(recovered.get(),expect);
 await recovered.flush();a.deepEqual(f.data(),expect);
});
test('a pending stale-tab edit does not undo a deletion made from a newer board baseline',async()=>{
 const one={id:'one',title:'One',columns:[]},two={id:'two',title:'Two',columns:[]};
 const current=[one,two],f=stores(current);
 const stalled={...f.db,update:()=>new Promise(()=>{})};
 const stale=D.record(f.storage,stalled,'boards',boardOptions),newer=D.record(f.storage,stalled,'boards',boardOptions);
 await Promise.all([stale.ready,newer.ready]);
 const renamed={...one,title:'Renamed'};
 stale.set([renamed],[one]);
 newer.set([one],current);
 const recovered=D.record(f.storage,f.db,'boards',boardOptions);await recovered.ready;
 await recovered.flush();
 a.deepEqual(f.data(),[renamed]);
});
test('a failed Learning Path log retry merges a session another tab has only in its journal',async()=>{
 const page=fs.readFileSync('iphone.html','utf8'),start=page.indexOf('function learnMerge(');
 const merge=vm.runInNewContext('('+page.slice(start,page.indexOf('\nfunction gptStamp(',start))+')');
 const f=stores(),make=()=>D.record(f.storage,f.db,'study-log',{merge});
 const writer=make(),other=make();await Promise.all([writer.ready,other.ready]);
 f.offline(true);f.quota(true);
 const first={id:'first',at:1},second={id:'second',at:2};
 await a.rejects(writer.set({sessions:[first]}),/IDB unavailable/);
 f.quota(false);await other.set({sessions:[second]});
 await writer.flush();
 const reload=make();await reload.ready;
 a.deepEqual(JSON.parse(JSON.stringify(reload.get().sessions)),[first,second]);
 f.offline(false);await reload.flush();
});
test('repeated offline board edits replace the journal snapshot rather than exhausting its quota',async()=>{
 const board={id:'one',title:'Original',columns:[],cover:'x'.repeat(1700*1024)},f=stores([board]);
 const storage={...f.storage,setItem(key,value){
  if(Buffer.byteLength(key+value)>5*1024*1024)throw Error('quota');
  f.storage.setItem(key,value);
 }};
 const make=()=>D.record(storage,f.db,'boards',boardOptions);
 const original=[board],first=[{...board,title:'First'}],second=[{...board,title:'Second'}];
 const record=make();await record.ready;
 f.offline(true);await record.set(first,original);await record.set(second,first);
 const reload=make();await reload.ready;
 a.equal(reload.get()[0].title,'Second');
 f.offline(false);await reload.flush();
});
test('a rename in the shipped boards fits the fallback journal without duplicating untouched boards',async()=>{
 const page=fs.readFileSync('iphone.html','utf8');
 const start=page.indexOf('var DEFAULT_SYSTEM_BOARDS ='),end=page.indexOf('// 32.0: cloud boards',start);
 const context=vm.createContext({});vm.runInContext(page.slice(start,end),context);
 const f=stores(),base=context.DEFAULT_SYSTEM_BOARDS;
 const storage={...f.storage,setItem(key,value){
  if(Buffer.byteLength(key+value,'utf16le')>5*1024*1024)throw Error('quota');
  f.storage.setItem(key,value);
 }};
 const make=()=>D.record(storage,f.db,'boards',{...boardOptions,seed:()=>base});
 const record=make();await record.ready;
 const outline={...base[0],columns:base[0].columns.map((col,i)=>i===0?{...col,title:'Offline Outline'}:col)};
 f.offline(true);await record.set([outline,...base.slice(1)],base);
 const journal=JSON.parse(storage.getItem('minest.durable.pending:boards'));
 a.deepEqual(journal.boardEdits.map(([id])=>id),[outline.id]);
 const reload=make();await reload.ready;
 a.equal(reload.get().length,base.length);a.equal(reload.get()[0].columns[0].title,'Offline Outline');
 f.offline(false);await reload.flush();
 a.equal(f.data()[0].columns[0].title,'Offline Outline');
 a.equal(storage.getItem('minest.durable.pending:boards'),null);
});
test('Journal returns success only after a write, and retries the same entry after failure',async()=>{
 const page=fs.readFileSync('iphone.html','utf8'),rows=new Map(),jobs=[];
 const section=(start,end)=>page.slice(page.indexOf(start),page.indexOf(end,page.indexOf(start)));
 const context={KN:()=>({get:k=>rows.get(k),keys:p=>[...rows.keys()].filter(k=>k.startsWith(p)&&rows.get(k)!=null),
  set(k,v){const job=gate();jobs.push(job);return job.promise.then(()=>rows.set(k,v));}}),
  window:{},log:()=>{}};
 vm.runInNewContext(section('  function answers(id)','  function fav(')+
  section('  var pendingAnswer = new Map();','  // ================================================================== grow (explainable'),context);
 const first=context.answer('p','draft',{});jobs[0].reject(Error('quota'));await a.rejects(first,/quota/);
 let saved=false;
 const second=context.answer('p','draft',{}).then(r=>{saved=true;return r;});
 await Promise.resolve();a.equal(saved,false);
 jobs[1].resolve();const {entry}=await second;a.equal(entry.text,'draft');a.equal(context.answers('p').length,1);
 const deleting=context.unanswer('p',entry.id);jobs[2].resolve();await deleting;a.equal(context.answers('p').length,0);
 const restoring=context.saveAnswer(false,'p',entry);jobs[3].resolve();await restoring;a.equal(context.answers('p')[0].text,'draft');
});
test('exiting Learning Path offers Retry when saving fails and confirms only after both records flush',async()=>{
 const page=fs.readFileSync('iphone.html','utf8'),messages=[],coach=[],button={style:{}};
 const start=page.indexOf('  function exit() {\n    if (!S) return;\n    clearInterval(transT)');
 const toast={appendChild(el){a.equal(el,button);},click(){this.closed=true;}};
 let session=gate(),log=gate();
 const context={S:{},transT:0,clearInterval(){},closeCard(){},leaveStage(){},commit(){},emit(){},liveEnd(){},paint(){},
  save:()=>Promise.reject(Error('quota')),sessionRecord:{flush:()=>session.promise},logRecord:{flush:()=>log.promise},
  document:{createElement:()=>button},GlassUI:{toast(message){messages.push(message);return toast;}},
  coach:(_kind,message)=>coach.push(message)};
 vm.runInNewContext(page.slice(start,page.indexOf('  function pause()',start)),context);
 context.exit();log.resolve();await new Promise(resolve=>setImmediate(resolve));
 a.match(messages[0],/Progress not saved.*tap Retry/);a.equal(button.textContent,'Retry');a.deepEqual(coach,[]);
 log=gate();let retry=button.onclick({stopPropagation(){}});session.reject(Error('quota'));log.resolve();await retry;
 a.equal(button.disabled,false);a.equal(toast.closed,undefined);a.deepEqual(coach,[]);
 session=gate();log=gate();retry=button.onclick({stopPropagation(){}});
 session.resolve();await Promise.resolve();a.deepEqual(coach,[]);a.equal(button.disabled,true);
 log.resolve();await retry;
 a.equal(toast.closed,true);a.match(coach[0],/^Saved/);
});
