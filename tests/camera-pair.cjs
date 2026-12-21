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
const runs=dirs.map((dir,i)=>fork(path.join(__dirname,'renderer.cjs'),[],{
  env:{...env,DIST:dir,PAIR_RENDER:'1',BASE:'',OUT:file(i),OPTICS:'',REFLECTION_ATLAS:''}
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
  let first=0;
  const waiting=await Promise.all(runs.map(next));
  while(waiting[0]&&waiting[1]){
    for(const index of [first,1-first]){
      const pending=next(runs[index]);
      runs[index].send('draw');
      waiting[index]=await pending;
    }
    first=1-first;
  }
  assert.deepEqual(waiting,[false,false]);
  const [before,after]=runs.map((_,i)=>{
    const result=JSON.parse(fs.readFileSync(file(i),'utf8'));
    delete result.root;
    return result;
  });
  assert.deepEqual(before.settings,after.settings);
  assert.deepEqual(before.weather,after.weather);
  const both={before,after};
  fs.writeFileSync(env.OUT||'paired.json',JSON.stringify(both,null,2)+'\n');
  fs.unlinkSync(file(0));fs.unlinkSync(file(1));fs.rmdirSync(folder);
  console.table([before.overall,after.overall]);
}
compare().catch(e=>{
  console.error(e);
  runs.forEach(c=>{if(c.exitCode===null)c.kill()});
  process.exitCode=1;
});
