const assert=require('node:assert/strict')
const {createHorde}=require('../game/horde.js')
const g=createHorde(71),initial=g.state()
g.tick(1)
assert.deepEqual(g.state(),initial)
g.key(' ',true);g.key(' ',false);g.tick(.15)
assert(g.state().manual>0&&g.state().auto>0)
g.key('p',true)
const paused=g.state()
g.tick(1);assert.deepEqual(g.state(),paused)
for(const build of [-1,0,1]){
  g.key('r',true)
  assert.deepEqual(g.state(),initial)
  g.key('Enter',true)
  let peak=0
  if(build>=0)g.key('f',true)
  for(let i=0;i<5500;i++){
    if(build>=0)g.move(Math.cos(i/85),Math.sin(i/85))
    if(g.data.phase==='upgrade'){
      const before=g.state()
      g.tick(.5);assert.deepEqual(g.state(),before)
      g.choose(Math.max(0,build))
    }
    g.tick(1/60)
    peak=Math.max(peak,g.data.units.length)
  }
  const s=g.state()
  assert.equal(s.score,s.auto+s.manual)
  assert.equal(s.phase,build<0?'lost':'won')
  if(build===1)assert(s.manual>s.auto)
  if(build===0)assert(s.manual<s.auto)
  assert(peak<=284)
  console.log(JSON.stringify({build,peak,...s}))
}
