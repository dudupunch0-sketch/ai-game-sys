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
