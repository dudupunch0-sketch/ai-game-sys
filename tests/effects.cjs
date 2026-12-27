// Synthetic frame intervals test adaptation. No GPU performance is inferred.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const inputs={}
function element(){
  return {append(...nodes){for(const n of nodes)if(n.id)inputs[n.id]=n},
    set innerHTML(_){this.firstChild={};this.lastChild=element();this.lastChild.firstChild={}},
    setAttribute(){}}
}
const ctx={document:{body:element(),createElement:element,querySelector:()=>null},game:{draw(){}}}
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/effects.js'),'utf8'),ctx)
const fx=ctx.graphicsOptions('crow',false)
assert(fx.reflect)
assert(!ctx.graphicsOptions('flight',false).reflect)
assert(!ctx.graphicsOptions('drive',true).reflect)
const frame=ctx.mountGraphics(fx,'crow',false)
let t=1
frame(t)
function run(dt,count){for(let i=0;i<count;i++)frame(t+=dt)}
run(50,20)
assert.equal(fx.scale,.5)
run(50,20)
assert.equal(fx.scale,.25)
run(16,320)
assert.equal(fx.scale,.5)
inputs['fx-automatic'].checked=false
inputs['fx-automatic'].onchange()
run(50,60)
assert.equal(fx.scale,.5)
assert(fx.caustics && inputs['fx-caustics'].checked)
assert(!ctx.graphicsOptions('crow',true).caustics)
for(const mode of ['drive','flight'])assert(!ctx.graphicsOptions(mode,false).caustics)
for(const key of ['ao','shadows','transmission','fog']){
  assert(fx[key] && inputs['fx-'+key].checked)
  assert(ctx.graphicsOptions('drive',false)[key])
  assert(!ctx.graphicsOptions('flight',false)[key])
  assert(!ctx.graphicsOptions('drive',true)[key])
}
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game/lighting.js'),'utf8'),ctx)
for(const a of [-1,-.2,.7]){
  const light=[Math.sin(a)*Math.cos(.1),Math.sin(.1),Math.cos(a)*Math.cos(.1)]
  const {basis,center}=ctx.sunFrame(light,[3,7,11],48,768)
  const transform=p=>[0,1,2].map(i=>p.reduce((v,x,j)=>v+x*basis[j*3+i],0))
  const ray=transform(light)
  assert(Math.hypot(ray[0],ray[1],ray[2]-1)<1e-9)
  const q=transform([3,7,11])
  assert(q.every((x,i)=>Math.abs(x-center[i])<=24/768))
}
assert(!ctx.graphicsOptions('arena',false).fog)
