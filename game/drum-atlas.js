// Version 1 follows studio-drum.js revolve order. UV origin is bottom left.
const drumAtlas=(()=>{
  function create({vertices,faces}){
    const uv=[]
    let start=0
    for(const [part,[segments,rows]] of [[80,34],[32,5],[6,3],[32,5],[6,3]].entries()){
      const stride=segments+1
      const arc=[0]
      for(let row=1;row<rows;row++){
        const i=start+row*stride
        const distance=Math.hypot(...vertices[i].map((x,k)=>x-vertices[i-stride][k]))
        arc.push(arc[row-1]+distance)
      }
      // Profile distance keeps rolled edges and horizontal lips unfolded.
      const y=.63+(part-1)*.09
      const [left,bottom,width,height]=part ? [.755,y,.135,.08] : [.01,.01,.98,.6]
      for(const distance of arc){
        for(let i=0;i<=segments;i++){
          uv.push([left+width*i/segments,bottom+height*distance/arc[rows-1]])
        }
      }
      start+=rows*stride
      for(let cap=0;cap<2;cap++){
        const [cx,,cz]=vertices[start]
        const [x,,z]=vertices[start+1]
        const scale=(part ? .02 : .178)/Math.hypot(x-cx,z-cz)
        const u=part ? .92+.05*cap : .19+.37*cap
        const v=part ? y+.04 : .805
        for(let i=0;i<=segments;i++){
          const [px,,pz]=vertices[start++]
          uv.push([u+(px-cx)*scale,v+(pz-cz)*scale*(cap ? -1 : 1)])
        }
      }
    }
    if(start!==vertices.length)throw Error('드럼 메시 버전이 다릅니다.')
    return faces.flatMap(face=>face.map(i=>uv[i].slice()))
  }

  function cross(a,b,p){
    return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
  }
  // Both triangles are counterclockwise. A shared edge or point is allowed.
  function separates(a,b){
    return a.some((p,i)=>b.every(q=>cross(p,a[(i+1)%3],q)<=0))
  }
  function validate(mesh,coords){
    if(!Array.isArray(coords)||coords.length!==mesh.faces.length*3)
      throw Error('삼각형 모서리별 UV 좌표 수가 맞지 않습니다.')
    const boxes=[]
    for(let i=0;i<coords.length;i+=3){
      const triangle=coords.slice(i,i+3)
      for(const p of triangle){
        if(!Array.isArray(p)||p.length!==2||!p.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
          throw Error('UV 좌표는 0 이상 1 이하의 숫자 쌍이어야 합니다.')
      }
      // Match the precision of the actual WebGL vertex buffer.
      const points=triangle.map(pair=>pair.map(Math.fround))
      const area=cross(...points)
      if(Math.abs(area)<1e-12)throw Error('면적이 너무 작은 UV 삼각형이 있습니다.')
      if(area<0)points.reverse()
      const [[x,y],[u,v],[s,t]]=points
      boxes.push({points,left:Math.min(x,u,s),right:Math.max(x,u,s),
                  bottom:Math.min(y,v,t),top:Math.max(y,v,t)})
    }
    boxes.sort((a,b)=>a.left-b.left)
    let budget=3000000
    for(let i=0;i<boxes.length;i++){
      const a=boxes[i]
      for(let j=i+1;j<boxes.length&&boxes[j].left<a.right;j++){
        if(--budget<0)throw Error('UV 배치가 너무 복잡해 검증할 수 없습니다.')
        const b=boxes[j]
        if(a.top<=b.bottom||b.top<=a.bottom)continue
        if(!separates(a.points,b.points)&&!separates(b.points,a.points))
          throw Error('UV 삼각형 내부가 겹칩니다.')
      }
    }
    return coords
  }
  function encode(mesh,coords){
    return JSON.stringify({schema:1,assetId:'drum',assetVersion:1,
      faceCount:mesh.faces.length,coords:validate(mesh,coords)})
  }
  function parse(mesh,text){
    if(typeof text!=='string'||text.length>4000000)throw Error('UV 파일 형식이나 크기를 확인하세요.')
    let data
    try{data=JSON.parse(text)}catch{throw Error('UV JSON 문법이 잘못되었습니다.')}
    if(data?.schema!==1||data.assetId!=='drum'||data.assetVersion!==1||
       data.faceCount!==mesh.faces.length||Object.keys(data).length!==5)
      throw Error('UV 파일 형식, 드럼 버전 또는 면 수가 맞지 않습니다.')
    return validate(mesh,data.coords)
  }
  // PNG padding needs clearance beyond the non-overlap guaranteed by parse.
  function checkGutters({vertices,faces},coords){
    const gap=6/1024,edges=new Map(),parent=faces.map((_,i)=>i)
    function root(i){
      while(parent[i]!==i)i=parent[i]=parent[parent[i]]
      return i
    }
    faces.forEach((face,i)=>{
      const uv=face.map((_,k)=>coords[i*3+k].map(Math.fround))
      // Duplicate vertex IDs at hard normals can still belong to one island.
      const keys=face.map((id,k)=>vertices[id].join(',')+'@'+uv[k].join(','))
      for(let k=0;k<3;k++){
        const j=(k+1)%3,a=uv[k],b=uv[j]
        const key=[keys[k],keys[j]].sort().join('|')
        const other=edges.get(key)
        if(other){
          parent[root(i)]=root(other.face)
          edges.delete(key)
        }else edges.set(key,{a,b,face:i,left:Math.min(a[0],b[0]),right:Math.max(a[0],b[0]),
                             bottom:Math.min(a[1],b[1]),top:Math.max(a[1],b[1])})
      }
    })
    // For disjoint triangles the closest pair includes a boundary endpoint.
    function near(p,{a,b}){
      const x=b[0]-a[0],y=b[1]-a[1],u=p[0]-a[0],v=p[1]-a[1]
      const t=Math.max(0,Math.min(1,(u*x+v*y)/(x*x+y*y)))
      return (u-t*x)**2+(v-t*y)**2<gap*gap
    }
    const boundary=[...edges.values()].sort((a,b)=>a.left-b.left)
    let budget=3000000
    for(let i=0;i<boundary.length;i++){
      const a=boundary[i]
      for(let j=i+1;j<boundary.length&&boundary[j].left<a.right+gap;j++){
        if(--budget<0)throw Error('UV 간격을 검증하기에 배치가 너무 복잡합니다.')
        const b=boundary[j]
        if(a.top+gap<=b.bottom||b.top+gap<=a.bottom||root(a.face)===root(b.face))continue
        if(near(a.a,b)||near(a.b,b)||near(b.a,a)||near(b.b,a))
          throw Error('PNG 마스크를 적용하려면 UV 섬 사이에 6픽셀 이상 간격이 필요합니다.')
      }
    }
    return coords
  }
  return {create,encode,parse,validate,checkGutters}
})()
