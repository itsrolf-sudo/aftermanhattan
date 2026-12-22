import * as T from 'three'

const half=Math.PI/2,white=0xffffff,both=[-1,1],lead=0xd4cbb5

// One revolved wall, including the shoulder, neck and rolled lip.
// Keep a hard cap normal and share exactly the same seam normal.
function spun(path,n=10){
  const p=[],uv=[],colors=[],ii=[]
  for(let j=0;j<path.length;j++){
    const [r,h,shade=1]=path[j]
    for(let i=0;i<=n;i++){
      const theta=i*2*Math.PI/n
      p.push(r*Math.sin(theta),h,r*Math.cos(theta))
      colors.push(shade,shade,shade)
      uv.push(.3*i/n,h*1.41)
      const b=j*(n+1)+i
      if(i&&j)ii.push(b-n-2,b-n-1,b,b-n-2,b,b-1)
    }
  }
  for(const tip of [false,true]){
    const j=tip?path.length-1:0,b=p.length/3
    for(let i=0;i<n;i++){
      const q=3*(j*(n+1)+i)
      p.push(p[q],p[q+1],p[q+2])
      colors.push(1,1,1)
      uv.push(p[q]*1.4,p[q+2]*1.4)
      if(i>1)ii.push(b,b+i-(tip?1:0),b+i-(tip?0:1))
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(ii);g.computeVertexNormals()
  const a=g.attributes.normal,v=new T.Vector3(),u=new T.Vector3()
  for(let i=0;i<path.length*(n+1);i+=n+1){
    v.fromBufferAttribute(a,i).add(u.fromBufferAttribute(a,i+n)).normalize()
    for(const j of [i,i+n])a.setXYZ(j,v.x,v.y,v.z)
  }
  return g
}

export function freight(k,{decal,stamp,map,rand,atlas:legacy}){
  const {at,mesh,box,cyl,rod,plane}=k
  const atlas=stamp.material
  const print=(g,key,x,y,z,rx=0)=>{
    stamp.map(g,key)
    mesh(g,x,y,z,white,atlas,rx)
  }
  function papers(x,y,z,yaw,n=0){
    at(x,y,z,yaw,()=>{
      const w=.292,d=.374,key=['times','tide','magazine'][n]
      const turns=[rand(),rand(),rand(),rand()]
      // Real, offset folded sections. Brush darker tide lines onto
      // cut edges and dent a corner of each compressed signature.
      for(let i=0;i<8;i++){
        const t=turns[i%4],h=.01925
        const book=new T.BoxGeometry(w-.004*t,h,d-.0035*turns[3-i%4])
        const p=book.attributes.position,col=[]
        for(let j=0;j<p.count;j++){
          const hem=p.getY(j)<0,tear=p.getX(j)>0&&p.getZ(j)>0
          if(tear)p.setZ(j,p.getZ(j)-(.001+(.003+.007*t)*(hem?1:.28)))
          const v=(hem?.58:1)*(.79+.21*Math.min(1,.17*i))*(tear?.78:1)
          col.push(v,v,v*.98)
        }
        book.setAttribute('color',new T.Float32BufferAttribute(col,3))
        map(book,[3,3,n,n,3,3])
        mesh(book,.002*Math.cos(i*2.4),h*(i+.5),.0015*Math.sin(i*1.32),
          i===7?0xffedc5:0xe7d4b2,legacy,0,(t-.5)*(i<4?.044:-.031))
      }
      const ties=[-.081+.012*turns[0],.081+.01*turns[1]]
      // Curl the free edge back over itself, creasing the sheet at
      // both strings. Stitch the underside of the turn to the fold.
      const columns=[[-.147,0],[ties[0]-.01,0],[ties[0],-.0005],[ties[0]+.01,0],
        [.014,.0007],[ties[1]-.01,0],[ties[1],-.0005],[ties[1]+.01,0],
        [.119,.001],[.137,.005],[.146,.014],[.145,.022],[.138,.026],[.126,.024],[.117,.016]]
      const rows=[-.187,-.138,-.045,.046,.152,.187]
      const g=new T.PlaneGeometry(1,1,columns.length-1,rows.length-1)
      const {position:p,uv}=g.attributes,colors=[]
      for(let j=0;j<p.count;j++){
        const c=j%columns.length,r=Math.floor(j/columns.length)
        let [a,b]=columns[c],z=rows[r]
        const loose=c>=8,edge=c===0||loose
        if(edge){
          const wear=Math.sin(r*8.7+turns[0]*3+c*.56)
          a+=.002*wear
          b+=.001*wear+(loose?.0025:0)*(r%3-1)*Math.min(1,(c-8)/2)
          if(r===0||r===rows.length-1)z*=1-.044*turns[1]
        }
        const shade=(c===2||c===6?.53:1)*(c===8?.68:1)*(edge&&r===0?.7:1)
        colors.push(shade,shade,shade)
        p.setXYZ(j,a,-z,b)
        uv.setXY(j,c>10?.963-.045*(c-10):.48+a*3.26,.5-z/d)
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      // A thin sheet must show ink on either side of the roll.
      g.computeVertexNormals()
      // Reverse column order over the curl, sharing only the raised
      // strip. The rest of the reverse is flush with the stack.
      const back=new T.PlaneGeometry(1,1,6,rows.length-1)
      for(let i=0;i<back.attributes.position.count;i++){
        const j=Math.floor(i/7)*columns.length+14-i%7
        back.attributes.position.copyAt(i,p,j)
        back.attributes.uv.setXY(i,1-uv.getX(j),uv.getY(j))
      }
      back.computeVertexNormals()
      print(g,key,0,.156,0,-half)
      print(back,key,0,.156,0,-half)
      for(const a of ties){
        rod([a,.157,-d/2],[a,.157,d/2],.0024,0xe5bf88,'rope',6)
        for(const s of both){
          const b=a+s*.003*turns[2],z=s*.19
          rod([b,.002,z],[a,.149,z],.0025,0xe0b97f,'rope',5)
          rod([a,.148,z],[a,.157,s*.186],.0027,0xe6c49c,'rope',4)
        }
      }
      const tie=ties[1]
      rod([tie-.004,.045,.19],[tie+.004,.05,.19],.004,0xc39b63,'rope',5)
      rod([tie,.05,.191],[tie+.014,.022,.198],.0021,0xdbb587,'rope',4)
    })
  }
  function magazine(x,y,z,yaw){
    at(x,y,z,yaw,()=>{
      const pages=map(new T.BoxGeometry(.206,.011,.27),[3,3,2,2,3,3])
      mesh(pages,0,.0055,0,0xd7c3a0,legacy)
      stamp('magazine',0,.012,0,.206,.27,-half)
      box(-.102,.006,0,.005,.012,.27,0x2b4144,'pulp')
    })
  }

  let lot=0
  function parcel(x,y,z,yaw,w,h,d,face=7){
    const alt=(lot++*7)%11
    at(x,y,z,yaw,()=>{
      const board=[0xd4aa76,0xc29761,0xb08964,0xcfaa83][alt%4]
      // Compressed wet bottom, a softened vertical crease and panels
      // folded in from either side of a deliberately visible centre slit.
      const g=new T.BoxGeometry(w,h-.005,d,1,3,1),colors=[]
      const {position:p,uv}=g.attributes
      for(let i=0;i<p.count;i++){
        const t=p.getY(i)/(h-.005)+.5
        const dent=p.getX(i)>0&&p.getZ(i)<0
        const edge=t<.15
        const v=(edge?.33+.016*alt:t<.5?.84:.98)*(dent?.82:1)
        colors.push(v,v*(edge?.87:1),v*(edge?.69:1))
        if(dent)p.setZ(i,p.getZ(i)+.006*(1-t))
        if(edge)p.setX(i,p.getX(i)*.985)
        uv.setXY(i,alt*.11+uv.getX(i)*.67,uv.getY(i)*h*1.8)
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      g.computeVertexNormals()
      mesh(g,0,(h-.005)/2,0,board,'pulp')
      const tape=face===5?0x7a8c7f:alt%3?0xa17b50:0x886d53
      for(const s of both){
        box(0,h-.00375,(d*.25+.001)*s,w,.0025,d*.5-.002,board,'pulp')
        const drop=Math.min(h*.68,.049+.004*alt+(s>0?.018:0))
        plane(s*(w*.5+.001),h-drop*.5,0,.047,drop,tape,'metal',0,s*half)
      }
      box(0,h-.00125,0,w+.001,.0025,.047,tape,'metal')
      const key=face===5?'card':face===4?'fruit':'barcode'
      const sw=Math.min(.73*w,h*1.18),sh=sw/(key==='barcode'?1.4:1.9)
      stamp(key,0,h*.56,d*.5+.001,sw,sh)
      const bw=Math.min(.13,.32*d,.53*h)
      stamp('barcode',w*.5+.001,h*.33,d*.24,bw,bw/1.4,0,half)
      const bw2=Math.min(w*.39,d*.48)
      stamp('barcode',w*.19,h-.0012,-d*.264,bw2,bw2/1.4,-half,0,.063-.013*alt)
      decal(7,-w*.5-.001,h*.33,d*.27,bw,bw,0,-half)
    })
  }

  // Coloured glass and foil. A single shared mould per shape. Labels
  // wrap along the same facets as the wall, including on fallen refuse.
  const glass=spun([[.029,0,.31],[.035,.004,.61],[.036,.013],[.036,.167],
    [.033,.181],[.018,.204],[.014,.217,.74],[.014,.252],[.017,.254,.69],[.017,.264]])
  const tin=spun([[.028,0,.42],[.033,.009],[.033,.105],[.028,.115,.48],
    [.03,.118],[.03,.122],[.027,.122],[.026,.119,.8]])
  const badge=new T.PlaneGeometry(1,1,4)
  for(let i=0;i<badge.attributes.position.count;i++){
    const a=(i%5-2)*Math.PI*.2
    badge.attributes.position.setXYZ(i,.0367*Math.sin(a),i<5?.044:-.044,.0367*Math.cos(a))
  }
  badge.computeVertexNormals()
  stamp.map(badge,'water')
  let count=0
  function bottle(x,y,z,c=0x374733,horizontal=false,yaw=0){
    const can=c==='can',j=count++,rest=horizontal?-half:0
    // A fallen container rests on the nearest chord of its decagon.
    const X=horizontal?(can?-.06:-.09):0,Y=horizontal?(can?.0337:.036)*Math.cos(Math.PI*.1):0
    const draw=()=>at(x,y,z,yaw,()=>{
      if(can){
        mesh(tin,X,Y,0,lead,'brassware',0,0,rest)
        cyl(X+(horizontal?.057:0),Y+(horizontal?0:.057),0,.0337,.094,0xc23c21,'metal',10,0,0,rest)
        cyl(X+(horizontal?.12:0),Y+(horizontal?0:.12),.013,.009,.002,0x292725,'plain',8,0,0,rest)
        box(X+(horizontal?.121:0),Y+(horizontal?0:.121),-.006,.012,.003,.022,0xb0a893,'brassware',0,0,rest)
      }else{
        mesh(glass,X,Y,0,c,'brassware',0,0,rest)
        cyl(X+(horizontal?.259:0),Y+(horizontal?0:.259),0,.0176,.012,
          [0xa23d23,0xd2bb82,0x8f7651][j%3],'metal',10,0,0,rest)
        const labelAngle=horizontal?-.4*Math.PI:(j%5-2)*Math.PI*.2
        const turn=new T.Quaternion().setFromEuler(new T.Euler(0,labelAngle,rest,'ZYX'))
        mesh(badge,X+(horizontal?.096:0),Y+(horizontal?0:.096),0,j%3?white:0xe7d2b4,atlas,turn)
      }
    })
    // Keep the open cans and empty glass in the skips as litter.
    if(can||horizontal)draw()
    else k.serving('water',draw,'Sealed water')
  }

  const cup=spun([[.031,0,.47],[.034,.004],[.034,.01],[.048,.127],[.05,.132],[.049,.136,.38]],12)
  const cap=spun([[.051,.13,.63],[.052,.136],[.052,.14],[.046,.141],[.045,.15],[.041,.15],[.038,.146,.6]],12)
  function takeaway(x,y,z,a){
    k.serving('coffee',()=>at(x,y,z,a,()=>{
      mesh(cup,0,0,0,0xe7d5ab,'pulp')
      mesh(cap,0,0,0,0x47372e,'metal')
      cyl(0,.069,0,.0386,.059,0xb37445,'pulp',12,0,0,0,.0458)
      decal(15,0,.069,.043,.035,.035,-.12)
      box(0,.1504,.043,.012,.001,.004,0x15120f,'plain')
    }),'Takeaway coffee')
  }
  function pie(){
    for(let j=0;j<3;j++)at(0,.046*j,0,(j-1)*.044,()=>{
      box(0,.018,0,.362,.036,.362,0xb18a5d,'pulp')
      box(0,.041,0,.366,.01,.366,0xd8c39a,'pulp')
      box(0,.026,.182,.111,.023,.003,0xcda673,'pulp')
      if(j===2)stamp('slice',0,.047,0,.349,.349,-half)
      for(const s of both)cyl(s*.12,.024,.1814,.008,.0015,0x3b3022,'plain',8,half)
    })
    takeaway(.087,.139,.076,0)
  }
  return {papers,parcel,bottle,takeaway,magazine,pie}
}
