// A floor, partition or supporting box can completely enclose the end
// faces of a fitting. The offline bake records contiguous index runs.
// Preserve the original primitive boundaries for distance and room culling.
import {insets} from './inset-mask.js'
import {reliefKey} from './relief.js'
export function insetKey(b){
  return reliefKey(b.p.subarray(0,3*b.vertices))+'-'+b.count
}
export function trimInsets(b){
  if(b.simple||b.vertices<24)return
  const encoded=insets[insetKey(b)]
  if(!encoded)return
  const bytes=atob(encoded)
  let j=0
  function read(){
    let n=0,bit=0,c
    do{c=bytes.charCodeAt(j++);n|=(c&127)<<bit;bit+=7}while(c&128)
    return n
  }
  // Compact in place so the bake adds no resident GPU buffer. Every
  // vertex that is still referenced keeps its normal, UV and colour.
  const idx=b.i,ends=b.ends,map=new Uint32Array(b.vertices)
  let end=3*read(),next=0,w=0,base=0,size=0,previous=0
  for(let i=0;i<ends.length;i+=2){
    const finish=ends[i],limit=ends[i+1]/3
    while(next<finish){
      if(next===end){
        next+=3*read()
        end=j<bytes.length?next+3*read():Infinity
      }else{
        map[idx[next]]=1
        idx[w++]=idx[next++]
      }
    }
    const level=b.shelf?.get(i)
    if(level&&w-(i?ends[i-2]:0)!==finish-(i?previous:0))b.shelf.delete(i)
    previous=finish
    ends[i]=w
    for(;base<limit;base++)if(map[base])map[base]=++size
    ends[i+1]=size*3
  }
  for(let i=0;i<w;i++)idx[i]=map[idx[i]]-1
  // The atlas is unchanged. Only remap the alternate indices of intact
  // primitives. A clipped product always uses its exact packed stream.
  if(b.shelf)for(const [i,level] of b.shelf){
    const tri=level.tri.map(v=>map[v+level.base]-1)
    if(tri.includes(-1))b.shelf.delete(i)
    else b.shelf.set(i,{base:0,tri,tray:level.tray})
  }
  function pack(a,stride){
    if(!a)return
    for(let i=0;i<base;i++){
      const dest=map[i]-1
      if(dest>=0&&dest!==i){
        for(let t=0;t<stride;t++)a[dest*stride+t]=a[i*stride+t]
      }
    }
  }
  pack(b.p,3);pack(b.c,3);pack(b.n,3);pack(b.u,2);pack(b.rim,2)
  b.vertices=size;b.count=w
}
