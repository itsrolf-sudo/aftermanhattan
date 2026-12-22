#!/usr/bin/env node
// PAIR_DIST=/path/to/previous/dist OUT=paired.json node tests/camera-pair.cjs
// Build two independent scenes in separate processes. Alternate between
// A,B and B,A so neither consistently pays the context-switch penalty.
'use strict';
const {fork}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict');
const env=process.env;
if(!env.PAIR_DIST)throw Error('Set PAIR_DIST to the previous dist directory.');
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'after-pair-'));
const file=i=>path.join(folder,i+'.json');
const dirs=[env.PAIR_DIST,env.DIST||path.join(__dirname,'../dist')];
// Optional pre-regression reference. Keep the original comparison and
// validation between before and after, since the earlier art is different.
// Every build occupies every position equally over six consecutive frames.
if(env.REFERENCE_DIST)dirs.push(env.REFERENCE_DIST);
const orders=dirs.length===2?[[0,1],[1,0]]:
  [[0,1,2],[2,1,0],[1,2,0],[0,2,1],[2,0,1],[1,0,2]];
// A current hand comparison uses the same loading policy as each game.
// Keep older checkouts comparable by using the compatibility path on
// both sides if either predates the queue. GAME_QUEUE=0 overrides this.
const queue=env.GAME_QUEUE??(env.HANDS==='1'&&dirs.every(dir=>{
  const module=path.join(dir,'residency.js');
  return fs.existsSync(module)&&fs.readFileSync(module,'utf8').includes('function surfaceQueue(');
})?'1':'0');
const runs=dirs.map((dir,i)=>fork(path.join(__dirname,'renderer.cjs'),[],{
  env:{...env,GAME_QUEUE:queue,DIST:dir,PAIR_RENDER:'1',BASE:'',OUT:file(i),OPTICS:'',REFLECTION_ATLAS:''}
}));
function next(child){
  return new Promise((resolve,reject)=>{
    const ready=()=>{cleanup();resolve(true)};
    const done=code=>{cleanup();if(code===0)resolve(false);else reject(Error('Benchmark exit '+code))};
    function cleanup(){
      child.off('exit',done);
      child.off('message',ready);
    }
    child.once('exit',done);
    child.once('message',ready);
  });
}
async function compare(){
  let frame=0;
  const waiting=await Promise.all(runs.map(next));
  while(waiting.every(Boolean)){
    for(const index of orders[frame++%orders.length]){
      const pending=next(runs[index]);
      runs[index].send('draw');
      waiting[index]=await pending;
    }
  }
  assert.deepEqual(waiting,runs.map(()=>false));
  const [before,after,reference]=runs.map((_,i)=>{
    const result=JSON.parse(fs.readFileSync(file(i),'utf8'));
    delete result.root;
    return result;
  });
  assert.deepEqual(before.settings,after.settings);
  assert.deepEqual(before.weather,after.weather);
  // PIXELS permits removal of invisible geometry. EXACT also requires
  // identical work counts. Neither mode affects the timed render path.
  if(env.EXACT==='1'||env.PIXELS==='1'){
    assert.deepEqual(before.rows.map(r=>r.name),after.rows.map(r=>r.name));
    for(const [i,row] of after.rows.entries()){
      const ref=before.rows[i];
      assert.ok(ref.imageHash&&row.imageHash,'Missing readback at '+row.name);
      assert.equal(row.imageHash,ref.imageHash,'Changed image at '+row.name);
      assert.deepEqual(row.samples.map(x=>x.passes),ref.samples.map(x=>x.passes),row.name)
      if(env.EXACT==='1')assert.deepEqual(row.samples.map(x=>[x.triangles,x.calls,x.passes]),
                       ref.samples.map(x=>[x.triangles,x.calls,x.passes]),row.name);
    }
  }
  const both={before,after};
  if(reference){
    assert.deepEqual(reference.settings,after.settings);
    assert.deepEqual(reference.weather,after.weather);
    both.reference=reference;
  }
  fs.writeFileSync(env.OUT||'paired.json',JSON.stringify(both,null,2)+'\n');
  runs.forEach((_,i)=>fs.unlinkSync(file(i)));fs.rmdirSync(folder);
  console.table(Object.fromEntries(Object.entries(both).map(([name,r])=>[name,r.overall])));
}
compare().catch(e=>{
  console.error(e);
  runs.forEach(c=>{if(c.exitCode===null)c.kill()});
  process.exitCode=1;
});
