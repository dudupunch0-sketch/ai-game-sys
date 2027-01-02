const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=['assets','studio-surfaces','studio-chest','surface-atlas','drum-atlas'].map(name=>
  fs.readFileSync(path.join(__dirname,'../game',name+'.js'),'utf8')).join('\n')
const {meshes,surfaceAtlas,drumAtlas}=vm.runInNewContext(source+`
;({meshes:[[1,plankMesh],[2,{vertices:basalt[0],faces:basalt[1]}],[4,createChestMesh()]],surfaceAtlas,drumAtlas})`)
for(const [kind,mesh] of meshes){
  const before=JSON.stringify(mesh)
  const uv=surfaceAtlas.create(kind,mesh)
  assert.deepEqual(uv,surfaceAtlas.create(kind,mesh))
  assert.equal(JSON.stringify(mesh),before)
  assert.equal(uv.length,mesh.faces.length*3)
  const lines=surfaceAtlas.obj('asset',mesh,uv).trimEnd().split('\n')
  assert.deepEqual(lines.filter(line=>line.startsWith('vt ')),Array.from(uv,pair=>'vt '+pair.join(' ')))
  assert.deepEqual(lines.filter(line=>line.startsWith('f ')),Array.from(mesh.faces,(face,i)=>
    'f '+face.map((v,k)=>(v+1)+'/'+(3*i+k+1)).join(' ')))
  assert.ok(uv.flat().every(x=>x>=6/1024&&x<=1-6/1024))
  let area=0
  for(let i=0;i<uv.length;i+=3){
    const [[a,b],[c,d],[e,f]]=uv.slice(i,i+3).map(p=>p.map(Math.fround))
    const signed=((c-a)*(f-b)-(d-b)*(e-a))/2
    assert.ok(signed>0)
    area+=signed
  }
  assert.ok(area>({1:.68,2:.33,4:.5})[kind])
  drumAtlas.encode(mesh,uv)
  drumAtlas.checkGutters(mesh,uv)
  console.log({kind,corners:uv.length,area})
}
