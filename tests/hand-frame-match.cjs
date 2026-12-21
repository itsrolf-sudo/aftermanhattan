'use strict'
// Compare both independent HANDS=1 capture directories. The renderer
// stores quality-97 JPEGs. This catches coverage and contact regressions
// that checking for nonblank frames or valid indices alone cannot detect.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')

async function compare(before,after){
  const files=dir=>fs.readdirSync(dir).filter(f=>f.endsWith('.jpg')).sort()
  const reference=files(before)
  assert.ok(reference.length)
  assert.deepEqual(files(after),reference)
  const ctx=createCanvas(1,1).getContext('2d')
  async function pixels(bytes){
    const image=await loadImage(bytes)
    const {width,height}=image
    ctx.canvas.width=width
    ctx.canvas.height=height
    ctx.drawImage(image,0,0)
    return ctx.getImageData(0,0,width,height)
  }
  let identical=0,peakMean=0,worstArea=0
  for(const name of reference){
    const a=fs.readFileSync(path.join(before,name)),b=fs.readFileSync(path.join(after,name))
    if(a.equals(b)){identical++;continue}
    const x=await pixels(a),y=await pixels(b)
    assert.equal(x.width,y.width)
    assert.equal(x.height,y.height)
    let error=0,changed=0
    for(let i=0;i<x.data.length;i+=4){
      const r=Math.abs(x.data[i]-y.data[i])
      const g=Math.abs(x.data[i+1]-y.data[i+1])
      const b=Math.abs(x.data[i+2]-y.data[i+2])
      error+=r+g+b
      if(Math.max(r,g,b)>24)changed++
    }
    const mean=error/(x.width*x.height*3),area=changed/(x.width*x.height)
    peakMean=Math.max(peakMean,mean)
    worstArea=Math.max(worstArea,area)
    assert(mean<1&&area<.01,name+' diverged by '+mean+' levels with '+(area*100)+'% changed')
  }
  console.log({frames:reference.length,identical,peakMean,worstArea})
}
compare(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1})
