// Secondary mask UVs, one pair per triangle corner. Keep the material UVs intact.
const surfaceAtlas=(()=>{
  // Leave a fraction of a pixel beyond the gutter for Float32 rounding.
  const size=1024,gap=6.125
  function charts(kind,{vertices,faces,uvs}){
    const groups=new Map(),edges=new Map()
    const parent=faces.map((_,i)=>i)
    function root(i){
      while(parent[i]!==i)i=parent[i]=parent[parent[i]]
      return i
    }
    if(kind===4)faces.forEach((face,i)=>{
      // Hard normals duplicate vertices. Join side strips only along edges
      // matching both the 3D positions and the original material coordinates.
      const ids=face.map(id=>vertices[id].join(',')+'@'+uvs[id].join(','))
      ids.forEach((id,j)=>{
        const side=[id,ids[(j+1)%3]].sort().join('|')
        if(edges.has(side))parent[root(i)]=root(edges.get(side))
        edges.set(side,i)
      })
    })
    faces.forEach((face,i)=>{
      // The plank emits 24 side quads followed by two interleaved cap fans.
      // Basalt has one independent chart per facet.
      const key=kind===1 ? (i<48 ? Math.floor(i/2) : face[0]+24) : root(i)
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(i)
    })
    return Array.from(groups.values(),indices=>{
      const corners=indices.flatMap(i=>[3*i,3*i+1,3*i+2])
      const ids=corners.map(c=>faces[Math.floor(c/3)][c%3])
      let points
      if(kind===4){
        points=ids.map(id=>uvs[id])
        // Back caps traverse the same material frame in reverse.
        const [[a,b],[c,d],[e,f]]=points
        if((c-a)*(f-b)<(d-b)*(e-a))points=points.map(([x,y])=>[-x,y])
      }
      else{
        const [a,b,c]=ids.map(id=>vertices[id])
        const sub=(p,q)=>p.map((x,i)=>x-q[i])
        const unit=p=>p.map(x=>x/Math.hypot(...p))
        const dot=(p,q)=>p.reduce((sum,x,i)=>sum+x*q[i],0)
        const u=unit(sub(b,a)),d=sub(c,a)
        const v=unit(sub(d,u.map(x=>x*dot(d,u))))
        points=ids.map(id=>{
          const p=sub(vertices[id],a)
          return [dot(p,u),dot(p,v)]
        })
      }
      const bounds=k=>{
        const values=points.map(p=>p[k]),min=Math.min(...values)
        return [min,Math.max(...values)-min]
      }
      const [x,w]=bounds(0),[y,h]=bounds(1)
      // Rotate tall charts by a quarter turn, preserving winding.
      const local=points.map(([a,b])=>w>=h ? [a-x,b-y] : [b-y,w-(a-x)])
      return {corners,local,width:Math.max(w,h),height:Math.min(w,h)}
    })
  }
  function create(kind,mesh){
    if(![1,2,4].includes(kind))throw Error('지원하지 않는 표면입니다.')
    const islands=charts(kind,mesh).sort((a,b)=>b.height-a.height||b.width-a.width)
    function pack(scale){
      const rows=[]
      let top=gap
      for(const island of islands){
        const w=island.width*scale,h=island.height*scale
        if(w+2*gap>size)return false
        let row=rows.find(r=>r.x+w+gap<=size)
        if(!row){
          if(top+h+gap>size)return false
          row={x:gap,y:top}
          rows.push(row)
          top+=h+gap
        }
        island.x=row.x
        island.y=row.y
        row.x+=w+gap
      }
      return true
    }
    let lo=0,hi=size/Math.max(...islands.map(i=>i.width))
    for(let i=0;i<16;i++){
      const mid=(lo+hi)/2
      if(pack(mid))lo=mid
      else hi=mid
    }
    if(!lo||!pack(lo))throw Error('표면 UV를 배치할 수 없습니다.')
    const coords=[]
    for(const {x,y,corners,local} of islands){
      // Vertical strips keep the horizontal boundary sweep inexpensive.
      corners.forEach((c,i)=>coords[c]=[(y+local[i][1]*lo)/size,1-(x+local[i][0]*lo)/size])
    }
    return coords
  }
  // Per-corner vt keeps UV seams independent from shared position indices.
  function obj(id,{vertices,faces},coords){
    if(coords.length!==faces.length*3)throw Error('저장용 UV 좌표 수가 맞지 않습니다.')
    const rows=['# Weather mask UV, Y up, closed rest pose','o '+id]
    for(const point of vertices)rows.push('v '+point.join(' '))
    for(const pair of coords)rows.push('vt '+pair.join(' '))
    faces.forEach((face,i)=>rows.push('f '+face.map((v,k)=>(v+1)+'/'+(3*i+k+1)).join(' ')))
    return rows.join('\n')+'\n'
  }
  return {create,obj}
})()
