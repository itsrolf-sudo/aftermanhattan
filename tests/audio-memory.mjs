// Node 24 with node-web-audio-api. Measure the offline bank path,
// including the diffuse field streamed by the online game. Use DIST
// for a previous checkout. Run in a fresh process for each measurement.
import {createRequire,registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const base=process.env.DIST?pathToFileURL(process.env.DIST+'/'):new URL('../dist/',import.meta.url)
const three=new URL('three.module.min.js',base).href
registerHooks({resolve(id,context,next){return next(id==='three'?three:id,context)}})
const {OfflineAudioContext}=createRequire(import.meta.url)('node-web-audio-api')
const get=name=>import(new URL(name+'.js',base))
const {library}=await get('sound-mixer')
const banks=[]
for(const name of ['passage-bank','foley','water-audio','weather-bank','district-audio','plant-audio','litter-audio','survival-audio'])
  banks.push((await get(name))[name.split('-')[0]+'Bank'])
const context=new OfflineAudioContext(2,1024,48000)
global.window={}
global.fetch=async url=>{
  const file=new URL(url,base)
  assert(file.href.startsWith(base.href))
  return new Response(await readFile(file),{headers:{'content-type':'audio/mpeg'}})
}
let peak=0,active=0,bytes=0
const ctx={
  async decodeAudioData(buf){
    peak=Math.max(peak,++active)
    try{
      const data=await context.decodeAudioData(buf)
      bytes+=data.length*data.numberOfChannels*4
      return data
    }finally{active--}
  }
}
const lib=library(ctx,banks)
await lib.ready()
assert.equal(lib.errors.length,0)
assert.equal(active,0)
if(!process.env.DIST)assert(peak<=2)
assert.equal(lib.sounds.size,banks.flat().reduce((n,b)=>n+Object.keys(b.clips).length,0))
console.log(JSON.stringify({maxDecoders:peak,bytes,clips:lib.sounds.size,rssKiB:process.resourceUsage().maxRSS}))
