// Exercise actual scene projection independently of native raster dependencies.
const assert = require('node:assert/strict')
const {createGame} = require('../game/scene.js')
const gradient={addColorStop(){}}
const noop=()=>{}
let ellipses=0
const ctx=new Proxy({
  createLinearGradient:()=>gradient,
  createRadialGradient:()=>gradient,
  ellipse(x,y,w,h){
    assert([x,y,w,h].every(Number.isFinite))
    assert(w>=0 && h>=0,'negative projected radius')
    ellipses++
  },
  lineTo(x,y){assert(Number.isFinite(x+y))}
},{get:(obj,key)=>obj[key]??noop})
global.atmosphere=()=>({sky:noop,finish:noop})
for(const [width,height] of [[960,540],[390,844]]){
  const g=createGame({width,height,getContext:()=>ctx},
                     {mode:'drive',title:'Coast',sun:.217,seed:87,relief:.84,scale:.2})
  g.key('ArrowRight',true)
  g.key('w',true)
  for(let i=0;i<72;i++)g.tick(1/60)
  assert.equal(g.state().hits,1)
  g.draw()
  g.key('ArrowRight',false)
  g.key('w',false)
  g.key('ArrowLeft',true)
  for(let i=0;i<55;i++)g.tick(1/60)
  assert.equal(g.state().hits,1)
  g.draw()
  g.key('r',true)
  for(let i=0;i<220;i++){
    g.tick(1/60)
    g.draw()
  }
}
assert(ellipses>0)
