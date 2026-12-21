import * as T from 'three'

// Build one periodic noise brick at startup. Filters do the interpolation
// between voxels. The R channel carries the broad updrafts, G and B the
// nearest-cell distance fields, A the finer turbulence.
function cells(n,random){
  const count=n*n*n
  const a=new Float32Array(3*count)
  for(let i=0;i<a.length;i++)a[i]=.075+.85*random()
  const result=new Uint8Array(64**3)
  let offset=0
  const pitch=n/64
  for(let k=0;k<64;k++){
    const z=(k+.5)*pitch,iz=Math.floor(z)
    for(let j=0;j<64;j++){
      const y=(j+.5)*pitch,iy=Math.floor(y)
      for(let i=0;i<64;i++){
        const x=(i+.5)*pitch,ix=Math.floor(x)
        let shortest=1
        for(let w=iz-1;w<=iz+1;w++){
          const layer=(w+n)%n*n
          for(let v=iy-1;v<=iy+1;v++){
            const r=(layer+(v+n)%n)*n
            for(let u=ix-1;u<=ix+1;u++){
              const l=3*(r+(u+n)%n)
              const dx=x-u-a[l],dy=y-v-a[l+1],dz=z-w-a[l+2]
              shortest=Math.min(shortest,dx*dx+dy*dy+dz*dz)
            }
          }
        }
        result[offset++]=Math.round(255*(1-Math.sqrt(shortest)))
      }
    }
  }
  return result
}
function octave(n,random){
  const field=new Float32Array(n**3)
  for(let i=0;i<field.length;i++)field[i]=random()-.5
  const p=new Float32Array(64**3)
  const lo=new Int16Array(64),hi=new Int16Array(64),mix=new Float32Array(64)
  for(let i=0;i<64;i++){
    const x=(i+.5)*n/64
    lo[i]=Math.floor(x);hi[i]=(lo[i]+1)%n
    const t=x-lo[i]
    mix[i]=t*t*t*(t*(t*6-15)+10)
  }
  let j=0
  for(let z=0;z<64;z++)for(let y=0;y<64;y++){
    const a=(lo[z]*n+lo[y])*n,b=(lo[z]*n+hi[y])*n
    const c=(hi[z]*n+lo[y])*n,d=(hi[z]*n+hi[y])*n
    const s=mix[y],t=mix[z]
    for(let x=0;x<64;x++){
      const r=lo[x],u=hi[x],v=mix[x]
      const ab=(1-s)*((1-v)*field[a+r]+v*field[a+u])+s*((1-v)*field[b+r]+v*field[b+u])
      const cd=(1-s)*((1-v)*field[c+r]+v*field[c+u])+s*((1-v)*field[d+r]+v*field[d+u])
      p[j++]=(1-t)*ab+t*cd
    }
  }
  return p
}
let cache
export function erosionField(){
  if(cache)return cache
  let seed=928703
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const broad=octave(5,rand),middle=octave(11,rand),small=octave(23,rand)
  const billow=cells(6,rand),fray=cells(13,rand)
  const data=new Uint8Array(4*64**3)
  for(let i=0;i<broad.length;i++){
    data[i*4]=Math.round(255*(.5+.64*broad[i]+.25*middle[i]+.11*small[i]))
    data[i*4+1]=billow[i];data[i*4+2]=fray[i]
    data[i*4+3]=Math.round(255*(.5+.66*middle[i]+.34*small[i]))
  }
  const map=cache=new T.Data3DTexture(data,64,64,64)
  map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping
  map.magFilter=map.minFilter=T.LinearFilter
  map.name='Cloud shape, billows, erosion and curl'
  map.needsUpdate=true
  return map
}

// 1 unit = ten metres. Wide periodic fields, rotated incommensurate
// octaves and height shear break up repetition at oblique angles.
export const cloudDensity=`
uniform highp sampler3D cloudNoise;
uniform vec3 sunRay;
uniform float ttCloud,ttGrowth,ttShear;
varying vec2 vUv;
vec4 shape(vec3 x){return texture(cloudNoise,x);}
float cloudDensity(vec3 pos,float lod){
  float h=(pos.y-51.)/81.;
  if(h<0.||h>1.)return 0.;
  float low=1.-smoothstep(.144,.345,h);
  vec3 motion=vec3(.611,-.041,.19)*ttShear;
  motion+=vec3(.8,-2.7*ttGrowth,-.46)+vec3(2.9,-1.6,-2.7)*(h-.4)*sin(.032*ttShear);
  vec3 p=pos+motion;
  vec3 r=vec3(p.x+.197*p.z,p.y,p.z-.197*p.x);
  vec4 weatherCell=shape(r*vec3(.00241,.00059,.00241)+vec3(.517,.267,.805));
  float anvil=smoothstep(.56,.88,h)*ttGrowth;
  vec3 q=(p+vec3(1.7,4.,-7.1))*vec3(.00545,.0052,.00545);
  q+=.094*(weatherCell.agr-.5);
  q.x+=.00194*pos.y+.047*anvil;
  vec4 n=shape(q);
  float cap=.397+.33*ttGrowth+.52*(weatherCell.r-.48);
  float base=.186+.089*(weatherCell.a-.5)-.083*ttCloud;
  float core=smoothstep(base,base+.083,h)*(1.-smoothstep(cap*.62,cap+.10,h));
  float sheet=smoothstep(.004,.097,h)*(1.-smoothstep(.105,.247,h));
  float total=.465*n.r+.214*n.g+.046*n.b+.043*n.a+.232*weatherCell.r;
  float threshold=.652-.318*ttCloud+.019*(1.-ttGrowth);
  float top=total-threshold-.263*(1.-core);
  // The low marine sheet rolls under the convective base at another velocity.
  float shelf=-1.;
  if(low>0.&&ttCloud>.24){
    vec4 layer=shape((pos+vec3(.277,-.016,.509)*ttShear)*vec3(.0081,.018,.0068)+.075*weatherCell.agr);
    shelf=.41*layer.a+.29*layer.g+.12*layer.b+.18*weatherCell.a-.833+.496*ttCloud-.344*(1.-sheet);
    shelf-=.39*(1.-smoothstep(.24,.4,ttCloud));
  }
  float body=max(top-.34*(1.-smoothstep(.057,.128,h)),shelf-.4*smoothstep(.18,.264,h));
  float envelope=1.65*smoothstep(0.,.052,h)*(1.-smoothstep(.867,1.,h));
  if(body<-.096||lod<=.001)return envelope*max(body,0.);
  vec3 curl=vec3(n.g-n.a,n.r-n.b,n.a-n.r);
  vec3 detail=r*.018+.074*curl+vec3(-.0038,.0019,.0007)*ttShear;
  vec4 lobes=shape(detail);
  float erosion=dot(lobes.gba-.443,vec3(.079,.044,.033));
  if(lod>.6)erosion+=.049*(shape(detail*3.23+.087*lobes.agr).g-.475)*smoothstep(.6,.85,lod);
  return envelope*max(body+erosion*lod,0.);
}
// The tenuous ice layer is sheared into streamers by faster winds aloft.
float ice(vec3 d){
  vec2 p=d.xz*(438./max(.074,d.y))+ttShear*vec2(1.71,-.623);
  vec3 q=vec3(.00114*p.x+.00051*p.y,.69+.00016*ttShear,.00376*p.y-.00121*p.x);
  vec4 curl=shape(q*vec3(.38,1.,.26));
  q.z+=.105*curl.r+.039*curl.a;
  vec4 w=shape(q);
  float trace=dot(w.rga,vec3(.47,.24,.29))+.122*(shape(vec3(q.x*2.,q.y,q.z*5.)).a-.5);
  return smoothstep(.51,.86,trace)*(.144+.18*ttCloud);
}
`
