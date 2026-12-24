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
