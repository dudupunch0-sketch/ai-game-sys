// Run against actual Blender exports from check_mask_obj.py.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const assert=require('node:assert/strict')
const game=path.join(__dirname,'../game')
const code=['assets','studio-surfaces','studio-drum','studio-chest','drum-atlas','obj-uv']
  .map(file=>fs.readFileSync(path.join(game,file+'.js'),'utf8')).join('\n')
const {models,drumAtlas,objUV}=vm.runInNewContext(code+`
;({models:{wood:plankMesh,rock:{vertices:basalt[0],faces:basalt[1]},
  drum:drumMesh,chest:createChestMesh()},drumAtlas,objUV})`,{TextEncoder,Math,Number,Array,Map})
for(const [asset,mesh] of Object.entries(models)){
  // Compare with the actual per-corner vt table sent by the browser.
  // Regenerating the layout here can change the order of nearly equal charts.
  const source=fs.readFileSync(path.join(process.argv[2],asset+'.obj'),'utf8')
  const original=source.split('\n').filter(line=>line.startsWith('vt '))
    .map(line=>line.split(' ').slice(1).map(Number))
  assert.equal(original.length,mesh.faces.length*3)
  for(const mode of ['same','flip']){
    const obj=fs.readFileSync(path.join(process.argv[2],asset+'-'+mode+'.obj'),'utf8')
    const uv=objUV.parse(mesh,obj)
    drumAtlas.validate(mesh,uv)
    drumAtlas.checkGutters(mesh,uv)
    let error=0
    for(const [i,[u,v]] of uv.entries()){
      const [x,y]=original[i]
      error=Math.max(error,Math.abs(u-(mode==='same'?x:1-x)),Math.abs(v-y))
    }
    console.log(asset,mode,uv.length,error)
    assert.ok(error<1e-6)
  }
}
