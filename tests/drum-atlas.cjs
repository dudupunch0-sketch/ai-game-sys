const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=['studio-drum','drum-atlas'].map(name=>
  fs.readFileSync(path.join(__dirname,'../game',name+'.js'),'utf8')).join('\n')
const {mesh,atlas}=vm.runInNewContext(source+'\n;({mesh:drumMesh,atlas:drumAtlas})')
const original=JSON.stringify(mesh)
const coords=atlas.create(mesh)
assert.equal(coords.length,18456)
assert.equal(JSON.stringify(mesh),original)
assert.notEqual(coords[0],coords[3])
const text=atlas.encode(mesh,coords)
assert.deepEqual(atlas.parse(mesh,text),coords)
const vertices=new Map()
mesh.faces.flat().forEach((id,i)=>{
  if(vertices.has(id))assert.deepEqual(coords[i],vertices.get(id))
  vertices.set(id,coords[i])
})
assert.equal(vertices.size,mesh.vertices.length)
let ratio
for(let row=1;row<34;row++){
  const i=row*81
  const distance=Math.hypot(...mesh.vertices[i].map((x,k)=>x-mesh.vertices[i-81][k]))
  const r=(vertices.get(i)[1]-vertices.get(i-81)[1])/distance
  ratio??=r
  assert(Math.abs(r-ratio)<1e-10)
}
for(const center of [34*81,35*81]){
  const [u,v]=vertices.get(center)
  for(let i=1;i<=80;i++){
    const [x,y]=vertices.get(center+i)
    assert(Math.abs(Math.hypot(x-u,y-v)-.178)<1e-10)
  }
}
function reject(change,pattern){
  const data=JSON.parse(text)
  change(data)
  assert.throws(()=>atlas.parse(mesh,JSON.stringify(data)),pattern)
}
for(const patch of [{schema:'1'},{assetId:'other'},{assetVersion:2},{faceCount:1},{extra:1}])
  reject(d=>Object.assign(d,patch),/형식/)
reject(d=>d.coords.pop(),/좌표 수/)
for(const p of [[0],[-.1,0],[0,1.1],[null,0],['0',0],[0,0,0]])
  reject(d=>d.coords[0]=p,/숫자/)
assert.throws(()=>atlas.parse(mesh,text.replace('[[0.01','[[1e999')),/숫자/)
assert.throws(()=>atlas.parse(mesh,'{'),/문법/)
reject(d=>d.coords[0]=d.coords[1],/면적/)
reject(d=>d.coords.splice(0,3,[.999,.01],[.999000001,.01],[.999,.5]),/면적/)
reject(d=>d.coords.splice(3,3,...d.coords.slice(0,3).reverse()),/겹칩니다/)
const two={faces:mesh.faces.slice(0,2)}
const a=[[0,0],[1,0],[.5,1]]
for(const b of [[[0,1],[1,1],[.5,0]],[[.4,.2],[.6,.2],[.5,.4]]])
  assert.throws(()=>atlas.encode(two,[...a,...b]),/겹칩니다/)
const edited=coords.map(([u,v])=>[1-u,v])
assert.equal(JSON.stringify(atlas.parse(mesh,atlas.encode(mesh,edited))),JSON.stringify(edited))
atlas.checkGutters(mesh,coords)
atlas.checkGutters(mesh,edited)
atlas.checkGutters({...mesh,faces:mesh.faces.slice().reverse()},
  mesh.faces.map((_,i)=>coords.slice(i*3,i*3+3)).reverse().flat())

const separate={vertices:[[0,0,0],[1,0,0],[0,1,0],[1,0,1],[0,0,1],[1,-1,1]],
                faces:[[0,1,2],[3,4,5]]}
function spaced(px){
  const y=.5-px/1024
  return [[0,.5],[1,.5],[0,1],[1,y],[0,y],[1,0]]
}
const touching=atlas.parse(separate,atlas.encode(separate,spaced(0)))
assert.throws(()=>atlas.checkGutters(separate,touching),/6픽셀/)
assert.throws(()=>atlas.checkGutters(separate,spaced(5)),/6픽셀/)
atlas.checkGutters(separate,spaced(6))
const tip=[[0,.5],[1,.5],[0,1],[.5,.499],[0,0],[1,0]]
assert.throws(()=>atlas.checkGutters(separate,tip),/6픽셀/)
const joined={...separate,vertices:separate.vertices.map(([x,y])=>[x,y,0])}
atlas.checkGutters(joined,touching)
assert.throws(()=>atlas.checkGutters(joined,spaced(5)),/6픽셀/)
console.log('드럼 UV 배치, PNG 간격 및 JSON 검증 통과')
