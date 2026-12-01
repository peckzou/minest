const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const bundles=['iphone.html','index.html','ipad.html',...['iphone','iphone18.0','ipad'].map(name=>'ios/Minest/Minest/'+name+'.html')];

test('all current bundles read and update the existing cloud merge base',async()=>{
 for(const bundle of bundles){
  const html=fs.readFileSync(bundle,'utf8'),start=html.indexOf('function minestCloudBaseSet(');
  const rows=new Map([['cloudBase','[{"id":"previous"}]']]);
  const context={window:{},boardsDatabase:{read:async key=>rows.get(key),update:async(key,fn)=>rows.set(key,fn(rows.get(key)))}};
  assert.ok(start>=0,bundle);
  vm.runInNewContext(html.slice(start,html.indexOf('function minestSame(',start)),context);
  assert.equal(JSON.stringify(await context.window.MinestBoardBase()),'[{"id":"previous"}]',bundle);
  await context.minestCloudBaseSet([{id:'download'}]);
  assert.equal(rows.get('cloudBase'),'[{"id":"download"}]',bundle);
 }
});
