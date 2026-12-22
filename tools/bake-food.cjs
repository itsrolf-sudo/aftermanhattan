// Usage: node tools/bake-food.cjs [original-square-plate.png]
// Split before resizing so cheese cannot filter into the pastry or greens.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs')
const rough=[.34,.74,.32,.28,.5,.86,.66,.58,.39,.27,.41,.29,.44,.48,.54,.47]
const strength=[.9,1,.68,.9,1.13,.8,.9,1.1,.81,.68,.62,.51,.94,.82,.8,.69]
async function bake(){
  const path='tools/kitchen-source.webp'
  if(process.argv[2]){
    const img=await loadImage(process.argv[2])
    const source=createCanvas(img.width,img.height)
    source.getContext('2d').drawImage(img,0,0)
    fs.writeFileSync(path,source.toBuffer('image/webp',95))
  }
  const image=await loadImage(path)
  const bound=n=>Math.round(n*image.width/4)
  const clip=(v,max)=>Math.min(max,Math.max(0,v))
  for(const n of [192,128]){
    const slope=n===128,margin=Math.round(n*5/128),side=n-margin*2
    const sheet=createCanvas(4*n,4*n),dst=sheet.getContext('2d')
    const patch=createCanvas(side,side).getContext('2d')
    const out=dst.createImageData(n,n),raw=out.data
    for(let t=0;t<16;t++){
      const col=t%4,row=t>>2
      patch.drawImage(image,bound(col)+5,bound(row)+5,bound(col+1)-bound(col)-10,
        bound(row+1)-bound(row)-10,0,0,side,side)
      const rgb=patch.getImageData(0,0,side,side).data
      const h=new Float32Array(side*side)
      for(let i=0;i<h.length;i++){
        const j=4*i
        h[i]=Math.log1p((rgb[j]*.32+rgb[j+1]*.58+rgb[j+2]*.1)/104)
      }
      const c=v=>clip(v,side-1),at=(x,y)=>h[c(y)*side+c(x)]
      const dx=(x,y,r)=>(at(x-r,y)-at(x+r,y))
      const dy=(x,y,r)=>(at(x,y+r)-at(x,y-r))
      for(let i=0;i<n*n;i++){
        const x=c(i%n-margin),y=c(Math.floor(i/n)-margin)
        const a=4*i,b=4*(y*side+x)
        if(slope){
          // Add broad folds and fine pores in tangent space (+v is up).
          const sx=(dx(x,y,1)+.42*dx(x,y,3))*strength[t]
          const sy=(dy(x,y,1)+.42*dy(x,y,3))*strength[t]
          const scale=127.5/Math.sqrt(1+sx*sx+sy*sy)
          raw[a]=127.5+sx*scale;raw[a+1]=127.5+sy*scale
          raw[a+2]=255*(rough[t]+(.74-at(x,y))*.29)
        }else{
          raw[a]=rgb[b];raw[a+1]=rgb[b+1];raw[a+2]=rgb[b+2]
        }
        raw[a+3]=255
      }
      dst.putImageData(out,col*n,row*n)
    }
    fs.writeFileSync('dist/assets/kitchen'+(slope?'-n':'')+'.webp',sheet.toBuffer('image/webp',slope?96:92))
  }
}
bake().catch(e=>{console.error(e);process.exitCode=1})
