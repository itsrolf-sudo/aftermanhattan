// node tests/compare-route.cjs v35.rgba current.rgba
// Five views with 32 warmup frames and a 48-frame walk in each.
const fs=require('node:fs'),assert=require('node:assert/strict')
const w=234,h=416,size=w*h*4
const files=process.argv.slice(2).map(path=>fs.openSync(path,'r'))
assert.equal(files.length,2)
for(const fd of files)assert.equal(fs.fstatSync(fd).size,size*400)
const a=Buffer.alloc(size),b=Buffer.alloc(size)
for(const location of ['dock','roof','bodega','cafe','shelter']){
  let same=0,peak=0,bad=0,mean=0,worst=0
  for(let j=0;j<80;j++){
    assert.equal(fs.readSync(files[0],a),size)
    assert.equal(fs.readSync(files[1],b),size)
    let over=0,sum=0
    for(let i=0;i<size;i+=4){
      const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
      if(d>30)over++
      peak=Math.max(peak,d)
      sum+=d
    }
    if(!sum)same++
    bad=Math.max(bad,over)
    worst=Math.max(worst,sum/(w*h*3))
    mean+=sum/(w*h*3*80)
  }
  console.log(JSON.stringify({location,same,peak,bad,mean,worst}))
  assert(worst<.05&&bad<=10,'Inspect lighting or visibility divergence in '+location)
}
for(const fd of files)fs.closeSync(fd)
