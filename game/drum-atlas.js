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
  return {create,encode,parse}
})()
