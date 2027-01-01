// Closed pose, +Z front. Each convex extrusion shares its frame with picking.
function createChestMesh(){
  const vertices=[],faces=[],uvs=[],normals=[],parts=[],solids=[[],[]]
  const hinge=[0,.34,-.54]
  const angle=t=>-103*Math.PI/180*Math.max(0,Math.min(1,t))
  const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  const sub=(a,b)=>a.map((v,i)=>v-b[i])
  const shift=(p,n,d)=>p.map((v,i)=>v+n[i]*d)
  const front=[X,Y],side=[[0,0,-1],Y],up=[X,[0,0,-1]]
  const wood=0,brass=1,iron=2,gold=3
  function prism(mat,lid,p,frame,outline,depth,bevel=0){
    const [u,v]=frame,w=cross(u,v),h=depth/2
    const extent=i=>Math.max(...outline.map(q=>Math.abs(q[i])))
    const a=extent(0),b=extent(1)
    solids[lid].push({p,u,v,w,a,b,h,outline})
    const point=([x,y],z)=>shift(shift(shift(p,u,x),v,y),w,z)
    const phase=solids[lid].length*.317
    function face(points,uv){
      const n=cross(sub(points[1],points[0]),sub(points[2],points[0]))
      const normal=n.map(x=>x/Math.hypot(...n)),start=vertices.length
      points.forEach((q,i)=>{
        vertices.push(q)
        normals.push(normal)
        parts.push([mat,lid])
        uvs.push([uv[i][0],uv[i][1]+phase])
        if(i>=2)faces.push([start,start+i-1,start+i])
      })
    }
    const inset=outline.map(([x,y])=>[x*(1-bevel/a),y*(1-bevel/b)])
    for(const s of [-1,1]){
      const cap=s>0 ? inset : inset.slice().reverse()
      face(cap.map(q=>point(q,s*h)),cap)
    }
    const rings=[[outline,bevel-h],[outline,h-bevel]]
    if(bevel){
      rings.unshift([inset,-h])
      rings.push([inset,h])
    }
    let offset=0
    outline.forEach(([x,y],i)=>{
      const j=(i+1)%outline.length
      const end=offset+Math.hypot(outline[j][0]-x,outline[j][1]-y)
      for(let k=1;k<rings.length;k++){
        const [lo,z]=rings[k-1],[hi,t]=rings[k]
        face([point(lo[i],z),point(lo[j],z),point(hi[j],t),point(hi[i],t)],
             [[offset,z],[end,z],[end,t],[offset,t]])
      }
      offset=end
    })
  }
  function board(mat,lid,p,frame,width,height,depth,bevel=.005){
    const a=width/2,b=height/2
    prism(mat,lid,p,frame,[[-a,-b],[a,-b],[a,b],[-a,b]],depth,bevel)
  }
  function disc(mat,lid,p,frame,r,d,count=8){
    prism(mat,lid,p,frame,Array.from({length:count},(_,i)=>{
      const t=i*2*Math.PI/count
      return [r*Math.cos(t),r*Math.sin(t)]
    }),d,Math.min(r*.24,d*.35))
  }
  const straps=[-.62,.62]
  board(wood,0,[0,-.294,0],up,1.81,.99,.09)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const y=-.25+i*.165
      board(wood,0,[0,y,s*.45],front,1.8,.165,.1,.009)
      board(wood,0,[s*.85,y,0],side,.8,.165,.1,.009)
    }
    for(const y of [-.285,.295]){
      board(iron,0,[0,y,s*.503],front,1.86,.09,.042)
      board(iron,0,[s*.909,y,0],side,1.045,.09,.044)
      board(brass,0,[0,y,s*.524],front,1.84,.025,.012,.003)
    }
    for(const z of [-.482,.482]){
      board(brass,0,[s*.907,0,z],front,.078,.68,.116,.01)
      for(const y of [-.27,0,.27])disc(iron,0,[s*.908,y,Math.sign(z)*.543],front,.021,.02)
    }
    for(const x of straps){
      board(brass,0,[x,0,s*.521],front,.145,.674,.049,.009)
      for(const y of [-.278,-.105,.105,.278])disc(iron,0,[x,y,s*.547],front,.024,.025)
    }
    // Semicircular cheeks close the ends without filling the vault.
    const arch=Array.from({length:12},(_,i)=>[.492*Math.cos(i*Math.PI/11),.492*Math.sin(i*Math.PI/11)])
    prism(wood,1,[s*.85,.34,0],side,arch,.095)
    board(brass,1,[s*.905,.38,0],side,1.018,.08,.052)
    for(const z of [-.34,0,.34])disc(iron,1,[s*.933,.38,z],side,.02,.021)
  }
  // Tangential staves overlap on the inside. The outer corners meet at each seam.
  const step=Math.PI/11
  for(let i=0;i<11;i++){
    const t=(i+.5)*step,v=[0,Math.cos(t),-Math.sin(t)],n=cross(X,v)
    const pos=(x,r)=>shift([x,.34,0],n,r)
    board(wood,1,pos(0,.465),[X,v],1.8,1.02*Math.tan(step/2),.09,.007)
    for(const x of [...straps,-.894,.894]){
      board(brass,1,pos(x,.525),[X,v],Math.abs(x)>.8?.079:.145,1.09*Math.tan(step/2),.04)
      if(i%2===0)disc(iron,1,pos(x,.546),[X,v],.021,.024)
    }
  }
  for(const x of straps){
    disc(iron,0,[x,.34,-.54],side,.048,.21,12)
    disc(brass,1,[x,.34,-.54],side,.055,.107,12)
  }
  // Octagonal escutcheon and recessed-looking keyway on the fixed half.
  const plate=[[-.105,-.13],[.105,-.13],[.16,-.075],[.16,.075],[.105,.13],[-.105,.13],[-.16,.075],[-.16,-.075]]
  prism(iron,0,[0,.19,.54],front,plate,.064,.011)
  prism(brass,0,[0,.19,.576],front,plate.map(q=>q.map(a=>a*.84)),.024,.007)
  disc(iron,0,[0,.218,.589],front,.04,.01,16)
  prism(iron,0,[0,.16,.589],front,[[-.034,-.043],[.034,-.043],[.016,.039],[-.016,.039]],.009)
  for(const x of [-.1,.1])disc(iron,0,[x,.19,.59],front,.014,.017)
  board(brass,1,[0,.407,.532],front,.18,.122,.052)
  disc(iron,1,[0,.408,.556],side,.026,.217,12)

  // Staggered stacks leave room above the coins for the interior probe.
  for(let j=-1;j<=1;j++)for(let i=-3;i<=3;i++){
    const count=1+(i*7+j*3+25)%5
    for(let k=0;k<count;k++){
      disc(gold,0,[i*.21+j*.033+.009*Math.sin(k+i),-.229+.04*k,j*.215+.012*Math.cos(i+k)],up,.098,.04,12)
    }
  }
  function hit(list,point){
    return list.some(({p,u,v,w,a,b,h,outline})=>{
      const d=sub(point,p)
      if(Math.abs(dot(d,w))>h+1e-8)return false
      const x=dot(d,u),y=dot(d,v)
      if(Math.abs(x)>a+1e-8||Math.abs(y)>b+1e-8)return false
      return outline.every(([a,b],i)=>{
        const [c,d]=outline[(i+1)%outline.length]
        return (c-a)*(y-b)-(d-b)*(x-a)>=-1e-8
      })
    })
  }
  function contains(point,t=0){
    if(hit(solids[0],point))return true
    const [x,y,z]=sub(point,hinge),c=Math.cos(angle(t)),s=Math.sin(angle(t))
    return hit(solids[1],[x,hinge[1]+c*y+s*z,hinge[2]-s*y+c*z])
  }
  return {vertices,faces,uvs,normals,parts,hinge,angle,contains}
}
