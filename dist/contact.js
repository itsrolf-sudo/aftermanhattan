import {DataTexture,LinearFilter} from 'three'

// Four independent receiver planes in one map. The footprint of a shelf
// on the shop floor cannot darken the garden above it or vice versa.
// Bake the broad penumbra here. Screen space handles small, moving contacts.
export function contactField(walls,table){
  const width=512,height=1152+Math.ceil((table?.length||0)/2048),pixels=new Uint8Array(width*height*4)
  const levels=[1,14.45,17.6,20.75]
  for(const {x,y,z,dx,dy,dz} of walls){
    if(dy<.062||dy>3||dx>5&&dz>5||dx+dz<.095)continue
    const lane=(z>18.95&&Math.abs(x)<8.7?[1.65,5.6,9.55,13.5,17.45]:levels).findIndex(h=>y-dy<h+.24&&y+dy>h+.14)
    if(lane<0)continue
    const spread=.15+Math.min(.31,.22*dy)
    const strength=Math.min(1,.48+dy,.31+1.6*Math.max(dx,dz))
    const u=8*(x+32)-.5,v=8*(z+108)-.5
    const x0=Math.max(0,Math.ceil(u-8*(dx+spread))),x1=Math.min(width-1,u+8*(dx+spread))
    const z0=Math.max(0,Math.ceil(v-8*(dz+spread))),z1=Math.min(height-1,v+8*(dz+spread))
    for(let j=z0;j<=z1;j++){
      const b=Math.max(0,Math.abs(j-v)/8-dz)
      for(let i=x0;i<=x1;i++){
        const a=Math.max(0,Math.abs(i-u)/8-dx)
        const edge=Math.max(0,1-Math.sqrt(a*a+b*b)/spread)
        const offset=(i+width*j)*4+(lane%4)
        pixels[offset]=Math.max(pixels[offset],Math.round(255*strength*edge*edge))
      }
    }
  }
  if(table)pixels.set(table,512*1152*4)
  const map=new DataTexture(pixels,width,height)
  map.name='Street and rooftop contact shadows'
  map.minFilter=map.magFilter=LinearFilter
  map.needsUpdate=true
  return map
}

export const contactGLSL=`

float contactAt(vec3 p,float up,float distanceZ){
  if(up<.08||distanceZ>25.||abs(p.x)>30.||p.z>34.||p.z< -106.)return 0.;
  vec4 base=mix(vec4(1.,14.45,17.60,20.75),vec4(p.y>15.?17.45:1.65,5.6,9.55,13.50),step(18.95,p.z)*step(abs(p.x),8.7));
  vec4 planes=abs(vec4(p.y)-base);
  vec4 coverage=1.-smoothstep(vec4(.11),vec4(.31),planes);
  if(dot(coverage,vec4(1.))<.01)return 0.;
  vec2 st=(p.xz+vec2(32.,108.))/vec2(64.,144.);
  st.y*=1152./float(textureSize(contactAtlas,0).y);
  return dot(texture2D(contactAtlas,st),coverage)*smoothstep(.08,.78,up)*(1.-smoothstep(16.,25.,distanceZ));
}
`
