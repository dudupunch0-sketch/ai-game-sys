const assert=require('node:assert/strict')
const {createHorde}=require('../game/horde.js')
const g=createHorde(71),initial=g.state()
g.tick(1)
assert.deepEqual(g.state(),initial)
g.key(' ',true);g.key(' ',false);g.tick(.15)
assert(g.state().manual>0&&g.state().auto===0)
g.key('p',true)
const paused=g.state()
g.tick(1);assert.deepEqual(g.state(),paused)
for(const build of [-1,0,1]){
  g.key('r',true)
  assert.deepEqual(g.state(),initial)
  g.key('Enter',true)
  let peak=0
  if(build>=0){g.key('f',true);g.key('j',true)}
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
  assert.equal(s.score,s.auto+s.manual+s.blade)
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
  run.key('Enter',true);run.key('f',true);run.key('j',true)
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
      run.key('f',true);run.key('j',true)
      continue
    }
    if(s.open){
      if(s.army.camp)run.key("m",true)
      assert.equal(s.units.length,0)
      if(s.stage===0)run.travel(path)
      else{
        // Walk through the final gate using movement alone.
        if(s.mapOpen)run.key('m',true)
        run.key('f',false)
        run.move(-s.x,-s.room.h-s.z)
        run.tick(1/60)
        if(s.stage===3){run.key('f',true);run.key('j',true)}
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

// Equivalent recipes must cost exactly the same as manual purchases.
const {createCompany}=require('../game/company.js')
function emptyCamp(){
  const a=createCompany()
  a.slots=[];a.camp=true
  return a
}
const instant=emptyCamp(),manual=emptyCamp()
assert(instant.recruit(5))
for(let i=0;i<4;i++)assert(manual.recruit(0))
assert(manual.recruit(3,true)&&manual.recruit(3,true)&&manual.recruit(5,true))
assert.equal(instant.gold,manual.gold)
assert.deepEqual(instant.count(),manual.count())
assert.equal(instant.gold,10)
const a=createCompany()
a.camp=true
assert(a.recruit(3))
assert.deepEqual(a.count(),[2,1,0,1,0,0])
assert.deepEqual(a.quote(5,true).spent,[3,0,1])
a.camp=false
assert(!a.recruit(0))
a.deploy({x:0,z:0})
a.formation=1;a.stance=1
for(let hit=0;hit<4;hit++){
  for(const u of a.slots)u.guard=0
  a.blast(0,0,5)
}
a.finish()
a.gold=70
assert.equal(a.plan().cost,160)
assert(!a.restore('all'))
assert.equal(a.gold,70)
assert(a.restore('priority'))
assert.equal(a.gold,10)
assert.equal(a.slots[3].type,3)
assert(!a.restore(3))
a.gold=100
assert(a.restore(1))
assert(a.restore('all'))
assert(!a.restore('all'))
assert.equal(a.gold,0)
assert.equal(a.formation,1)
assert.equal(a.stance,1)
assert.deepEqual(a.count(),a.before)
const garrison=createHorde(71,true)
garrison.key('c',true)
const still=garrison.state()
garrison.tick(10)
assert.deepEqual(garrison.state(),still)
garrison.key('Escape',true)
garrison.key('Enter',true)
garrison.key('g',true)
assert(garrison.data.army.recall>0)

// Start with no spawn protection and enough enemy HP to survive automated attacks.
function encounter(boss=false,king=false){
  const sim=createHorde(71,true)
  sim.key('Enter',true)
  const s=sim.data,enemy=s.units[0]
  Object.assign(enemy,{x:0,z:0,boss,king,hp:200,maxHp:200,speed:0})
  s.units=[enemy];s.immune=0
  for(const u of s.army.slots)Object.assign(u,{x:0,z:0,guard:0,cd:10})
  return sim
}
const health=sim=>sim.data.army.slots.map(u=>u.hp)
const contact=encounter(),initialHp=health(contact)
contact.tick(2)
assert.deepEqual(health(contact),initialHp)
assert(contact.data.hp<100)
const chief=encounter(true)
chief.tick(.95)
assert(chief.data.units[0].wind>0)
assert.deepEqual(health(chief),initialHp)
chief.tick(.1)
assert.deepEqual(health(chief),initialHp.map(v=>v-24))
const protectedSquad=encounter(true)
protectedSquad.tick(.95)
protectedSquad.key('g',true)
protectedSquad.tick(.15)
assert.deepEqual(health(protectedSquad),initialHp)
const king=encounter(true,true)
king.data.units[0].rest=10
king.tick(1.2)
assert(king.data.meteor)
assert.deepEqual(health(king),initialHp)
king.data.army.slots[0].x=9
king.tick(.1)
assert.deepEqual(health(king),initialHp.map((v,i)=>i?v-24:v))

// The leader only swings on input. The queued second hit starts on the
// next tick after recovery, and holding through the third gives a full sweep.
const sword=createHorde(71)
sword.data.need=1000 // Isolate motion timing from level-up pauses.
sword.key('Enter',true);sword.tick(.5)
assert.equal(sword.state().auto,0)
assert.equal(sword.state().swings,0)
sword.key('j',true);sword.key('j',false)
sword.tick(.15)
assert.equal(sword.state().swings,1)
sword.key('j',true)
sword.tick(.16)
assert.equal(sword.state().swings,2)
sword.tick(.32)
assert.equal(sword.data.combo,2)
assert.equal(sword.data.swing.half,Math.PI)
sword.key('j',false);sword.tick(.45)
assert.equal(sword.state().swings,3)
assert.equal(sword.state().auto,0)
assert(sword.state().blade>0)
const squadDash=encounter(true)
squadDash.tick(.9)
const squad=squadDash.data.army
squad.slots[0].hp=0
const fallen=[squad.slots[0].x,squad.slots[0].z]
squadDash.key('j',true);squadDash.tick(.03)
assert(squadDash.data.swing)
squadDash.key('d',true);squadDash.key('f',true)
squadDash.tick(.1)
assert(!squadDash.data.swing)
squadDash.tick(.09)
for(const u of squad.slots.slice(1)){
  assert(u.x>4)
  assert.equal(u.hp,squad.types[u.type].hp)
}
assert.deepEqual([squad.slots[0].x,squad.slots[0].z],fallen)
assert.equal(squad.slots[0].hp,0)
