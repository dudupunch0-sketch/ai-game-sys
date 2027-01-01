// Studio drafts only. Mesh references point to generated [vertices, faces] pairs.
const drafts=[{
  id:'basalt',version:1,name:'현무암',category:'암석',tags:['바위','rock','stone'],
  renderer:'webgl2',status:'초안',mesh:'basalt',source:'tools/assets.py'
}]

const brickDraft={
  id:'brick',version:1,name:'벽돌 벽',category:'표면',tags:['조적','brick wall','UV','벽돌'],
  renderer:'webgl2',status:'초안',generator:'brickWall',source:'game/brick-wall.js'
}

function assetRegistry(entries,meshes,generators={}){
  const assets=new Map()
  for(const entry of entries){
    const {id,mesh}=entry
    if(assets.has(id))throw Error('중복 자산 ID · '+id)
    if(entry.generator){
      if(!Object.hasOwn(generators,entry.generator) || typeof generators[entry.generator]!=='function')
        throw Error(id+' · 생성기 참조 누락 · '+entry.generator)
      assets.set(id,{...entry,create:generators[entry.generator]})
      continue
    }
    if(!Object.hasOwn(meshes,mesh))throw Error(id+' · 메시 참조 누락 · '+mesh)
    const [vertices,faces,uvs,normals]=meshes[mesh]
    if(uvs||normals){
      for(const [data,width] of [[uvs,2],[normals,3]]){
        if(data?.length!==vertices.length||!data.every(v=>v.length===width&&v.every(Number.isFinite)))
          throw Error(id+' · UV 또는 법선 오류')
      }
    }
    if(!vertices.length || !vertices.every(v=>v.length===3 && v.every(Number.isFinite)))
      throw Error(id+' · 잘못된 정점')
    if(!faces.length)throw Error(id+' · 빈 메시')
    faces.forEach((face,index)=>{
      if(face.length!==3 || !face.every(i=>Number.isInteger(i) && i>=0 && i<vertices.length))
        throw Error(id+' · 정점 참조 오류 · 면 '+index)
      const [a,b,c]=face.map(i=>vertices[i])
      const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i])
      if(!Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u))throw Error(id+' · 퇴화 면 · '+index)
    })
    assets.set(id,{...entry,vertices,faces,uvs,normals})
  }
  return {
    select(id){
      if(!assets.has(id))throw Error('자산 참조 누락 · '+id)
      return assets.get(id)
    },
    search(query){
      const term=query.trim().toLowerCase()
      return [...assets.values()].filter(a=>[a.id,a.name,a.category,...a.tags]
        .some(s=>s.toLowerCase().includes(term)))
    }
  }
}

const drumDraft={id:'drum',name:'철제 드럼통',mesh:'drum',tags:['금속','녹','steel','barrel','원통','UV'],
  category:'재질',version:1,status:'초안',renderer:'webgl2',source:'game/studio-drum.js'}

const surfaceDrafts=[
  {id:'wood',name:'나무판자',mesh:'plank',tags:['목재','plank','나뭇결']},
  {id:'rock',name:'바위 재질',mesh:'basalt',tags:['stone','이음새','이끼']}
].map(entry=>({...entry,category:'재질',version:1,status:'초안',
  renderer:'webgl2',source:'game/studio-surfaces.js'}))

const chestDraft={id:'chest',name:'보물상자',generator:'chest',tags:['금고','황동','상자','보물','treasure'],
  category:'조립품',version:1,status:'초안',renderer:'webgl2',source:'game/studio-chest.js'}
