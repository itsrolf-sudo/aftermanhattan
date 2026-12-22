const {createCanvas}=require('@napi-rs/canvas')
const {writeFileSync}=require('node:fs')
const {join}=require('node:path')

// Eight 305 mm tiles per repeat. The glazed edge, worn cement and chips
// share one height field. Store roughness in the normal map's spare alpha.
function ceramic(){
  const size=768,pitch=size/8,total=size*size
  let seed=31954
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const shade=new Float32Array(64),wear=new Float32Array(64)
  for(let i=0;i<64;i++){
    shade[i]=164+rand()*49-(i%8+Math.floor(i/8))%2*62
    wear[i]=.32+rand()*.23
  }
  const fault=new Float32Array(total)
  for(let i=0;i<49;i++){
    let x=pitch*Math.floor(rand()*8)+rand()*16,y=rand()*size
    const angle=(rand()-.5)*2.73,dx=Math.cos(angle),dy=Math.sin(angle)
    const length=14+rand()**2*116
    for(let j=0;j<length;j++){
      x+=dx+(rand()-.5)*.8;y+=dy+(rand()-.5)*1.33
      const a=Math.floor(y+size)%size*size,b=Math.floor(x)%size
      const bite=rand()<.098?3:1
      for(let k=-bite;k<=bite;k++)fault[a+(b+k+size)%size]=Math.max(0,.69-.62*Math.abs(k)/bite)
    }
  }
  // Gouges start on the grout where grit can get under the glaze.
  // Store a cut depth, then derive the albedo and rough rim together.
  for(let i=0;i<177;i++){
    const x0=Math.floor(rand()*8)*pitch,y0=Math.floor(rand()*size)
    const r=1+Math.floor(9*rand()**2),w=r+5
    for(let y=-w;y<=w;y++)for(let x=-r;x<=r;x++){
      const j=((y+y0+size)%size)*size+(x+x0+size)%size
      const depth=.54*(1-x*x/(r*r)-y*y/(w*w))+.23*(rand()-.5)
      fault[j]=Math.max(fault[j],depth)
    }
  }
  // Iron-rich residue settles at rough edges. Layers of dried seepage,
  // cart scuffs and fresh trampling alter the glaze and its reflection.
  const film=new Float32Array(total)
  // Broken water rims follow the mineral field instead of a repeated
  // splash stamp. Small patches of spalled glaze expose a darker body.
  const wash=new Float32Array(total),chips=new Float32Array(total)
  for(let octave=0;octave<7;octave++){
    const n=6<<octave
    const lattice=Float32Array.from({length:n*n},()=>rand()*2-1)
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x*n/size,v=y*n/size,i=u|0,j=v|0
      const fx=u-i,fy=v-j,r=(i+1)%n,s=(j+1)%n
      const a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy)
      const w=(1-b)*((1-a)*lattice[j*n+i]+a*lattice[j*n+r])+b*((1-a)*lattice[s*n+i]+a*lattice[s*n+r])
      wash[y*size+x]+=w*.57**octave
      if(octave>=2)chips[y*size+x]+=w*.79**(octave-2)
    }
  }
  for(let i=0;i<total;i++){
    const d=wash[i]+.13*chips[i]
    const band=Math.max(0,1-Math.abs(d-.34)*10)
    film[i]=Math.max(0,d-.31)*.38+.32*band*band
    const worn=chips[i]+.69*wash[i]+1.6*fault[i]
    const gap=Math.min(.88,Math.max(0,(worn-1.89)*2.31))
    fault[i]=Math.max(fault[i],gap)
  }
  for(let j=0;j<244;j++){
    const len=11+rand()**2*102,axis=Math.floor(rand()*size)
    const y0=rand()*size,step=(rand()-.5)*.69
    for(let x=0;x<len;x++){
      const p=(Math.floor(y0+x*step+size)%size)*size+(axis+x)%size
      film[p]+=.63*rand()*Math.sin(Math.PI*x/len)
    }
  }
  // A low frequency stain and pore field runs continuously across the
  // source sheet. Cache the waves during construction, never per frame.
  const a=new Float32Array(size),b=new Float32Array(size)
  for(let x=0;x<size;x++){
    a[x]=Math.sin(x*.049)+.51*Math.sin(x*.115)+.3*Math.cos(x*.27)
    b[x]=Math.cos(x*.041)+.61*Math.cos(x*.13)+.29*Math.sin(x*.385)
  }
  const relief=new Float32Array(total)
  const base=new Uint8ClampedArray(4*total),surface=new Uint8ClampedArray(4*total)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const j=y*size+x,i=4*j,id=Math.floor(y/pitch)*8+Math.floor(x/pitch)
    const d=Math.min(x%pitch,pitch-x%pitch,y%pitch,pitch-y%pitch)
    const grit=rand()-.5
    const broken=Math.max(fault[j],rand()<.004?.26:0)
    const rounded=Math.min(1,Math.max(0,(d-1+grit*.51)/1.8))
    const baked=2*a[x]+2*b[y]+2*b[(x+y)%size]+8*wash[j]+5*chips[j]
    const salt=Math.max(0,.77*a[(x+2*y)%size]+.47*b[x]+.4*a[y]+.4*grit-.59)
    const wearEdge=Math.max(0,1-d/14)*salt
    const residue=Math.min(.87,film[j]+.27*wearEdge)
    const v=shade[id]+baked+grit*26-42*wearEdge-14*salt-83*residue
    const c=(v*rounded+(1-rounded)*(72+grit*42))*(1-.54*broken)
    base[i]=c;base[i+1]=c*(.965-.14*broken-.14*residue);base[i+2]=c*(.91-.24*broken-.12*wearEdge-.23*residue);base[i+3]=255
    relief[j]=rounded*.43-.61*broken+grit*(.027+.062*salt)+baked*.005-.097*wearEdge-.19*residue
    surface[i+3]=Math.min(250,255*(wear[id]+.073*grit+.38*broken+.43*(1-rounded)+.105*salt+.45*residue))
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x
    const dx=relief[y*size+(x+size-1)%size]-relief[y*size+(x+1)%size]
    const dy=relief[(i+size)%total]-relief[(i+total-size)%total]
    const n=127/Math.sqrt(1+dx*dx+dy*dy)
    surface[i*4]=128+n*dx;surface[i*4+1]=128+n*dy;surface[i*4+2]=128+n
  }
  const canvas=createCanvas(size,size)
  const ctx=canvas.getContext('2d'),rgba=ctx.createImageData(size,size)
  for(const [file,data,quality] of [['glaze',base,91],['glaze-n',surface,94]]){
    rgba.data.set(data)
    ctx.putImageData(rgba,0,0)
    writeFileSync(join(__dirname,'../dist/assets/'+file+'.webp'),canvas.toBuffer('image/webp',quality))
  }
}
ceramic()
