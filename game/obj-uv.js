// Read only UVs. The source mesh defines vertex order, topology and winding.
const objUV=(()=>{
  function parse({vertices,faces},text){
    const limit=8*1024*1024
    if(typeof text!=='string'||text.length>limit||new TextEncoder().encode(text).length>limit)
      throw Error('OBJ 파일은 8 MiB 이하의 텍스트여야 합니다.')

    const rotations=new Map(),uv=[],coords=[]
    faces.forEach(([a,b,c],i)=>{
      rotations.set([a,b,c].join(),3*i)
      rotations.set([b,c,a].join(),3*i+1)
      rotations.set([c,a,b].join(),3*i+2)
    })
    let positions=0,normals=0,count=0,line=0
    function fail(reason){throw Error(`OBJ ${line}행 · ${reason}`)}
    function index(token,size){
      const n=Number(token)
      if(!/^[+-]?\d+$/.test(token)||!n||Math.abs(n)>size)
        fail('면의 정점, UV 또는 법선 인덱스를 확인하세요.')
      return n<0?size+n:n-1
    }
    for(const raw of text.split(/\r\n?|\n/)){
      line++
      const row=raw.split('#',1)[0].trim()
      if(!row)continue
      const [kind,...args]=row.split(/\s+/,6)
      // Ignore labels and shading metadata. Never load material libraries.
      if(['o','g','s','mtllib','usemtl'].includes(kind))continue
      if(kind==='v'||kind==='vt'||kind==='vn'){
        const point=args.map(Number)
        if(args.length!==(kind==='vt'?2:3)||!point.every(Number.isFinite)||
           args.some(x=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(x)))
          fail('좌표 형식이 올바르지 않습니다.')
        if(kind==='v'){
          const expected=vertices[positions++]
          if(!expected||point.some((x,k)=>Math.abs(x-expected[k])>2e-6))
            fail('원본 정점의 위치 또는 순서가 달라졌습니다.')
        }else if(kind==='vt'){
          if(point.some(x=>x<0||x>1))fail('UV 좌표는 0 이상 1 이하여야 합니다.')
          uv.push(point)
        }else normals++
        continue
      }
      if(kind!=='f')fail('지원하지 않는 OBJ 항목입니다.')
      if(args.length!==3)fail('삼각형 면만 사용할 수 있습니다.')
      const ids=[],pairs=[]
      for(const corner of args){
        const fields=corner.split('/',4)
        if(fields.length>3||!fields[1])fail('각 꼭짓점에 UV 인덱스가 필요합니다.')
        ids.push(index(fields[0],positions))
        pairs.push(uv[index(fields[1],uv.length)])
        if(fields.length===3)index(fields[2],normals)
      }
      const start=rotations.get(ids.join())
      if(start===undefined)fail('원본과 면 구성 또는 방향이 다릅니다.')
      if(coords[start])fail('중복된 면입니다.')
      const base=start-start%3
      pairs.forEach((pair,k)=>{coords[base+(start+k)%3]=pair.slice()})
      count++
    }
    if(positions!==vertices.length||count!==faces.length)
      throw Error('OBJ 정점 또는 면 수가 원본과 다릅니다.')
    return coords
  }
  return {parse}
})()
