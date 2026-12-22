// ROOM_ATLAS=dist/assets/room-returns.webp W=192 Q=2 node tests/renderer.cjs
// Capture with the same lighting, glazing and furniture as the playable scene.
// Each face has a 1/8 overscan on either side to keep blurred mip taps within
// a single view, even on the edges of a cube. See dist/room-light.js.
const fs=require('node:fs')
module.exports=function({gl,city,p,T,checkGL,w,createCanvas,out}){
  const plate=createCanvas(w*6,w*9),ctx=plate.getContext('2d')
  const bytes=new Uint8Array(w*w*4),frame=ctx.createImageData(w,w)
  const half=Math.PI/2, poses=[[0,0],[-half,0],[Math.PI,0],[half,0],[0,half],[0,-half]]
  const centers=[[-13.46,2.49,-5.25],[-1.38,3.16,22.54],[-4,11.28,25.15],[-3.85,15.11,27.08]]
  centers.push([-13.1,2.45,-19.6],[-17.6,2.4,-16.7],[-17.65,2.29,-21.65])
  centers.push([13.35,2.51,-18.58],[13.14,2.55,-57.08])
  const sky=city.k.weather
  city.k.returnGain.value=0
  sky.mode=4;sky.timeMode=2
  city.camera.fov=360/Math.PI*Math.atan(1.25)
  city.camera.updateProjectionMatrix()
  for(const [row,position] of centers.entries()){
    p.setView(row>0&&row<4?4:2)
    const eye=new T.Vector3(...position),feet=eye.clone()
    feet.y=[1,1.65,9.55,13.5,1,1,1,1,1][row]
    sky.advance(eye,10,15,.5)
    city.k.invalidateSky?.()
    for(const [face,[yaw,pitch]] of poses.entries()){
      city.draw(eye,yaw,pitch,feet,10,1/60,1,.5,0,true)
      gl.readPixels(0,0,w,w,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      checkGL('room reflection '+row+'/'+face)
      for(let y=0;y<w;y++)frame.data.set(bytes.subarray(y*w*4,(y+1)*w*4),(w-y-1)*w*4)
      ctx.putImageData(frame,face*w,row*w)
    }
  }
  fs.writeFileSync(out,plate.toBuffer('image/webp',86))
  console.log('Saved',out,plate.width,plate.height)
}
