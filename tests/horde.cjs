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

// Camera state must stay independent of combat, even during a dash or upgrade.
const viewGame=createHorde(71,true)
viewGame.look(Math.PI/2)
viewGame.key('w',true);viewGame.key('f',true);viewGame.tick(.1)
const dash=viewGame.state()
assert(dash.x>2&&Math.abs(dash.z)<1e-8)
viewGame.key('v',true)
assert(viewGame.view().top)
assert.deepEqual(viewGame.state(),dash)
viewGame.key('v',true)
assert.equal(viewGame.view().yaw,Math.PI/2)
viewGame.key('r',true)
viewGame.key('b',true)
assert.equal(viewGame.state().stage,-1)
viewGame.key('r',true)
assert.equal(viewGame.state().stage,0)

for(const path of [0,1]){
  const run=createHorde(71,true)
  const visited=new Set()
  run.key('Enter',true);run.key('f',true)
  run.travel(path)
  assert.equal(run.state().stage,0)
  let marked=false
  for(let i=0;i<12000;i++){
    const s=run.data
    visited.add(s.stage+'-'+s.wave)
    if(s.phase==='won')break
    assert.notEqual(s.phase,'lost')
    if(s.phase==='upgrade'){
      const before=run.state()
      run.key('v',true);run.tick(.1)
      assert.deepEqual(run.state(),before)
      run.choose(s.hp<65?2:s.level%2)
    }
    if(s.trip){
      const before=run.state(),dest=s.trip.to
      run.travel(1)
      assert.equal(s.trip.to,dest)
      run.tick(.7)
      assert.deepEqual(run.state(),before)
      run.tick(1)
      assert.equal(s.stage,dest)
      run.key('f',true)
      continue
    }
    if(s.open){
      assert.equal(s.units.length,0)
      if(s.stage===0)run.travel(path)
      else{
        // Walk through the final gate using movement alone.
        if(s.mapOpen)run.key('m',true)
        run.key('f',false)
        run.move(-s.x,-s.room.h-s.z)
        run.tick(1/60)
        if(s.stage===3)run.key('f',true)
        continue
      }
    }
    if(s.meteor)marked=true
    run.move(Math.cos(i/80),Math.sin(i/80))
    run.tick(1/60)
    assert(Math.abs(s.x)<=s.room.w&&Math.abs(s.z)<=s.room.h)
    for(const [x,z] of s.room.pillars)assert(Math.hypot(x-s.x,z-s.z)>1.299)
  }
  assert.deepEqual([...visited],['0-1','0-2',(path+1)+'-1',(path+1)+'-2','3-1','3-2'])
  assert(marked)
  assert.equal(run.state().phase,'won')
  console.log(JSON.stringify({path,...run.state()}))
}
