// Verify geometry across positive and negative chunk boundaries.
const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const scene={}
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/world.js'),'utf8'),scene)
for(const flight of [true,false]){
  for(const chunk of [-1,0,1,20]){
    const data=scene.landscape(87,flight,chunk,0,.84)
    assert(data.length>0 && data.length%21===0)
    assert(data.every(Number.isFinite))
    const kinds=new Set()
    for(let i=6;i<data.length;i+=7)kinds.add(data[i])
    assert(kinds.has(8),'missing terrain')
    if(!flight)assert(kinds.has(7),'missing road')
  }
}

// Use the same concatenation order as the offline HTML.
for(const name of ['assets','materials','mesh','crow']){
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/'+name+'.js'),'utf8'),scene)
}
const pixels=scene.surfaceTile(87)
assert.equal(pixels.length,128*128*4)
assert.deepEqual(pixels,scene.surfaceTile(87))
assert.notDeepEqual(pixels,scene.surfaceTile(88))
for(let i=0;i<4;i++)assert(new Set(pixels.filter((_,j)=>j%4===i)).size>32)
for(const generate of [
  enabled=>scene.landscape(87,false,0,0,.84,enabled),
  enabled=>scene.riverValley(37,0,1,enabled),
  enabled=>scene.vehicleMesh(false,'#de3820',enabled)
]){
  const baseline=generate(false), enhanced=generate(true)
  assert(enhanced.length>baseline.length)
  assert(enhanced.length%21===0 && enhanced.every(Number.isFinite))
}

// Bank crossings must coincide with the generated triangles on both sides.
for(const chunk of [-1,0,1,9]){
  const edges=scene.shoreline(37,chunk)
  const next=scene.shoreline(37,chunk+1)
  assert.deepEqual(edges.slice(40),next.slice(0,-40))
  const strips=scene.riverValley(37,chunk,0,false)
  for(let j=0;j<188;j++){
    const offset=6*6*7*j
    const x0=strips[offset],x1=strips[offset+35]
    const t=(-17-strips[offset+1])/(strips[offset+36]-strips[offset+1])
    assert(Math.abs(Math.abs(x0+(x1-x0)*t)-edges[j])<.00001)
  }
}

// The integer part drives animation and surface choice. Only thin sheets
// carry optical thickness in the fraction, including both ends of each plume.
function thicknessRange(data, expected){
  const ranges=new Map()
  for(let i=6;i<data.length;i+=7){
    const id=Math.floor(data[i]), t=data[i]-id
    if(!t)continue
    assert(expected.includes(id))
    const [lo,hi]=ranges.get(id)||[1,0]
    ranges.set(id,[Math.min(lo,t),Math.max(hi,t)])
  }
  for(const id of expected){
    const [lo,hi]=ranges.get(id)
    assert(lo>0 && lo<.1 && hi>.8 && hi<1)
  }
}
thicknessRange(scene.crowMesh('#121524'),[11,12])
thicknessRange(scene.landscape(87,false,0,0,.84,true),[6])
thicknessRange(scene.landscape(87,true,0,0,.84,true),[])
