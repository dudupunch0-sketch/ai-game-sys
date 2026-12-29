// Deterministic XZ combat. Rendering and input devices never consume the spawn RNG.
function createHorde(seed,campaign=false){
  const feedback=typeof module==='undefined'?CombatFeedback:require('./feedback.js')
  const profiles={}
  const quiet=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  function profile(name){return feedback.settings(name,profiles[name],quiet)}
  const maps=typeof module==='undefined'?{rooms,confine,detour}:require('./rooms.js')
  const defaultMode=campaign
  let yaw=0,top=false
  function look(angle){yaw=angle}
  function view(){return {yaw,top}}
  const {sin,cos,hypot,max,min,PI}=Math
  const keys=new Set()
  let s,random,spawnIn,shotIn,bossAt,serial,stick
  function spawn(radius,boss=false,angle=random()*2*PI){
    const x=s.x+cos(angle)*radius,z=s.z+sin(angle)*radius
    s.units.push({x,z,id:++serial,boss,hp:boss?12:1,speed:boss?1.9:1.3+random()*1.35+s.time*.009,
      wind:0,rest:0,hit:0})
  }
  function wave(){
    const room=s.room
    s.wave++
    const count=room.waves[s.wave-1]
    if(s.stage===0&&s.wave===1){
      spawn(2.6,false,0);spawn(2.6,false,-PI/2)
      for(let i=2;i<count;i++)spawn(4.1+random()*10,false,i*2.4)
    }else{
      for(let i=0;i<count;i++){
        // Spawn along the walls, with a safe radius around the entrance.
        const a=random()*PI*2
        spawn(0)
        const u=s.units.at(-1)
        u.x=(room.w-random()*3)*cos(a)
        u.z=(room.h-random()*3)*sin(a)
        if(hypot(u.x-s.x,u.z-s.z)<5){u.x*=-1;u.z*=-1}
        maps.confine(room,u)
      }
    }
    if(s.wave===room.waves.length){
      spawn(0,true)
      const boss=s.units.at(-1)
      Object.assign(boss,{x:0,z:s.z<0?room.h-3:3-room.h,hp:[10,18,22,48][s.stage],king:s.stage===3})
      boss.maxHp=boss.hp
      if(boss.king)boss.speed=3.4
    }
  }
  function enter(id){
    s.feedback=feedback.create();s.stage=id;s.room=maps.rooms[id];s.wave=0;s.open=false
    s.meteor=null
    s.x=0;s.z=id?s.room.h-4:0;s.dx=0;s.dz=-1
    s.dash=0;s.cd=0;s.immune=1;s.fx=[];s.units=[];shotIn=0
    if(id===1)s.hp=min(100,s.hp+35)
    if(id===2)s.count+=2
    if(id===3)s.hp=min(100,s.hp+25)
    s.army.deploy(s)
    wave()
  }
  function travel(index){
    const door=s.room?.doors[index]
    if(s.phase!=='play'||!s.open||!door||s.trip||s.army.camp)return
    s.trip={to:door[1],elapsed:0,duration:1.65}
    s.mapOpen=true
    keys.clear();stick=[0,0];s.request=0
  }
  function reset(){
    keys.clear();yaw=0
    let value=seed
    random=()=>((value=Math.imul(value,1664525)+1013904223)>>>0)/4294967296
    serial=0;spawnIn=0;shotIn=0;bossAt=18;stick=[0,0]
    s={x:0,z:0,dx:1,dz:0,time:0,hp:100,score:0,auto:0,manual:0,slashes:0,
      level:1,need:16,xp:0,range:2.35,count:0,period:.47,swings:0,blade:0,swing:null,queued:false,combo:0,chain:0,speed:1,cd:0,dash:0,immune:0,
      feedback:feedback.create(),phase:'ready',units:[],fx:[],flash:0}
    if(campaign){
      s.army=(typeof module==='undefined'?createCompany:require('./company.js').createCompany)()
      return enter(0)
    }
    spawn(3,false,0)
    for(let i=0;i<94;i++)spawn(4.1+random()*10,false,i*2.4)
  }
  function choose(i){
    if(i<0||s.phase!=='upgrade')return
    if(i===0)s.count++
    if(i===1){s.range+=.48;s.recharge=max(.55,(s.recharge||1.75)-.2)}
    if(i===2){s.hp=min(100,s.hp+35);s.speed=Math.min(1.85,s.speed*1.12)}
    s.phase='play'
  }
  function key(k,on){
    if(k===' ')k='f'
    if(!on){keys.delete(k);return}
    if(s.army?.camp){
      if(k==='Escape'||k==='m'){
        s.army.camp=false;s.mapOpen=!!s.open
        if(!s.open)s.army.deploy(s)
      }
      return
    }
    if(k==='v'){top=!top;return}
    if(k==='r'){campaign=defaultMode;return reset()}
    if(k==='b'&&s.phase==='ready'){campaign=false;reset();s.phase='play';return}
    if(s.trip)return
    if(s.army&&k==='c'&&(s.phase==='ready'||(s.phase==='play'&&s.open))){
      s.army.camp=true;s.mapOpen=false;keys.clear();stick=[0,0];return
    }
    if(s.army&&k==='g'&&s.phase==='play'&&!s.open){s.army.rally();return}
    if(s.open&&s.phase==='play'&&(k==='m'||k==='Escape')){
      s.mapOpen=!s.mapOpen
      return
    }
    if(s.open&&['1','2'].includes(k))return travel(Number(k)-1)
    if(k==='p'||k==='Escape'){
      if(s.phase==='play')s.phase='pause'
      else if(s.phase==='pause')s.phase='play'
      return
    }
    if(s.phase==='upgrade')return choose(['1','2','3'].indexOf(k))
    if(k==='q'||k==='e'){keys.add(k);return}
    if(!['j','w','a','s','d','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','f','Enter'].includes(k))return
    if(s.phase==='ready')s.phase='play'
    keys.add(k)
    if(k==='f')s.request=.16
    if(k==='j')s.queued=true
  }
  function move(x,z){
    if(s.army?.camp)return
    stick=[x,z]
    if(s.phase==='ready'&&(x||z))s.phase='play'
  }
  function hurt(n){
    if(s.immune>0)return
    s.hp=max(0,s.hp-n);s.immune=.68;s.flash=.16
  }
  function swing(dt,stationary){
    s.chain=Math.max(0,s.chain-dt)
    if(s.dash||s.open){s.swing=null;s.chain=0;return}
    if(!s.swing&&(s.queued||keys.has('j'))){
      if(stationary){
        let best=4.6
        for(const u of s.units){
          const dx=u.x-s.x,dz=u.z-s.z,d=hypot(dx,dz)
          if(d>.01&&d<best){best=d;s.dx=dx/d;s.dz=dz/d}
        }
      }
      s.combo=s.chain?(s.combo+1)%3:0
      s.queued=false;s.swings++
      const spin=s.combo===2,half=spin?PI:1.98
      s.swing={angle:Math.atan2(s.dz,s.dx),sign:s.combo===1?-1:1,half,
        reach:spin?4.25:3.55,duration:(spin ? .42 : .29)/s.speed,age:0,progress:0,previous:0}
    }
    const a=s.swing
    if(!a)return
    a.age+=dt
    a.previous=a.progress
    const t=min(1,max(0,(a.age/a.duration-.12)/.69))
    a.progress=t*t*(3-2*t)
    s.chain=.45
  }
  function strike(u,manual,ally,blade=false){
    if(u.hp<=0)return
    if(blade)s.fx.push({kind:'spark',x:u.x,z:u.z,t:.23})
    else if(ally)s.fx.push({kind:'bolt',x:ally.x,z:ally.z,X:u.x,Z:u.z,t:.13,color:s.army.types[ally.type].color})
    else if(!manual)s.fx.push({kind:'bolt',x:s.x,z:s.z,X:u.x,Z:u.z,t:.145})
    u.hp-=ally?s.army.types[ally.type].power:blade?(s.combo===2?5:2):manual?5:1;u.hit=.13
    if(blade||manual){
      const finish=u.boss&&u.hp<=0
      const name=finish?'BossFinisher':manual?'ElectricBurst':u.boss&&s.combo===2?'CriticalStrike':
        ['SwordSlash','Reverse','HeavySmash'][s.combo]
      const id=blade?'s'+s.swings:'d'+s.slashes
      s.feedback.contact(id,u,s.x,s.z,profile(name),blade?{...s.swing,id:s.swings}:null,finish)
    }
    if(u.hp>0)return
    if(u.king)s.meteor=null
    s.score++;s.xp+=u.boss?8:1
    if(s.army)s.army.gold+=u.boss?15:Number(s.score%3===0)
    if(ally)s.army.kills++
    else if(blade)s.blade++
    else if(manual)s.manual++
    else s.auto++
    s.fx.push({kind:'spark',x:u.x,z:u.z,t:.3})
  }
  function tick(dt){
    if(dt>1/60){
      const steps=Math.ceil(dt*60)
      for(let i=0;i<steps;i++)tick(dt/steps)
      return
    }
    const down=(a,b)=>Number(keys.has(a)||keys.has(b))
    if(s.phase!=='pause')s.feedback.advance(dt)
    if(s.trip){
      s.trip.elapsed+=dt
      if(s.trip.elapsed>=s.trip.duration){
        enter(s.trip.to)
        s.trip=null;s.mapOpen=false;s.arrival=.42
      }
      return
    }
    if(s.arrival>0&&s.phase==='play'){
      s.arrival=max(0,s.arrival-dt)
      return
    }
    if(s.mapOpen||s.army?.camp)return
    if(s.phase==='play'||s.phase==='ready')yaw+=dt*2.5*(Number(keys.has('e'))-Number(keys.has('q')))
    if(s.phase!=='play')return
    let x=stick[0]+down('ArrowRight','d')-down('ArrowLeft','a')
    let z=stick[1]+down('ArrowDown','s')-down('ArrowUp','w')
    const len=hypot(x,z)
    s.time=campaign?s.time+dt:min(90,s.time+dt)
    for(const k of ['immune','flash','cd','request'])s[k]=max(0,(s[k]||0)-dt)
    for(const f of s.fx)f.t-=dt
    s.fx=s.fx.filter(f=>f.t>0)
    if(!s.dash&&len>.05){s.dx=(x*cos(yaw)-z*sin(yaw))/len;s.dz=(x*sin(yaw)+z*cos(yaw))/len}
    if(!s.cd&&(s.request||keys.has('f'))){
      s.cd=s.recharge||1.75;s.dash=.19;s.immune=max(s.immune,.38);s.slashes++
      s.army?.startDash()
      s.fromX=s.x;s.fromZ=s.z;s.request=0
    }
    swing(dt,len<=.05)
    const step=s.dash?min(dt,s.dash)*28:len>.05?dt*5.4:0
    s.x+=s.dx*step;s.z+=s.dz*step
    if(campaign){
      maps.confine(s.room,s)
      if(s.dash)s.army.followDash(s,1-max(0,s.dash-dt)/.19,maps.confine)
      if(s.open){
        s.dash=max(0,s.dash-dt)
        const i=s.room.doors.findIndex(([X])=>Math.abs(X-s.x)<2.5&&s.z<1.6-s.room.h)
        if(i>=0)travel(i)
        return
      }
    }else{
      spawnIn-=dt
      while(spawnIn<=0){
        if(s.units.length<280)spawn(11+random()*3)
        spawnIn+=1/(9+s.time*.19)
      }
      if(s.time>=bossAt&&s.time<90){
        spawn(8,true,Math.atan2(s.dz,s.dx))
        bossAt+=18
      }
    }
    // The king marks the current position, giving time to move or dash.
    if(s.meteor){
      const mark=s.meteor
      mark.t-=dt
      if(mark.t<=0){
        s.army.blast(mark.x,mark.z,mark.r)
        if(hypot(mark.x-s.x,mark.z-s.z)<mark.r)hurt(21)
        s.fx.push({...mark,kind:'blast',t:.25})
        s.meteor=null
      }
    }
    // Separate neighbours locally. A cell is wider than a grunt.
    const grid=new Map(),targets=[]
    for(const u of s.units){
      if(u.king&&s.time>=(u.cast||0)){
        s.meteor={x:s.x,z:s.z,r:3.5,t:1.25}
        u.cast=s.time+(u.hp<24?2.4:3.6)
      }
      u.hit=max(0,u.hit-dt)
      let dx=s.x-u.x,dz=s.z-u.z,d=hypot(dx,dz)||.001
      if(!campaign&&d>23&&!u.wind){
        const a=Math.atan2(s.dz,s.dx)+(random()-.5)*2.7
        u.x=s.x+13*cos(a);u.z=s.z+13*sin(a);continue
      }
      const aSwing=s.swing
      if(aSwing&&d<aSwing.reach&&u.swingId!==s.swings&&aSwing.progress>aSwing.previous){
        const relative=Math.atan2(-dz,-dx)-aSwing.angle
        const angle=Math.atan2(sin(relative),cos(relative))*aSwing.sign
        // Sweep the entire interval between simulation steps, once per target.
        if(d<.78||(angle>=aSwing.half*(2*aSwing.previous-1)-.1&&angle<=aSwing.half*(2*aSwing.progress-1)+.1)){
          u.swingId=s.swings
          strike(u,false,null,true)
        }
      }
      if(s.dash&&d<s.range&&u.cut!==s.slashes){
        u.cut=s.slashes;strike(u,true)
      }
      if(u.hp<=0)continue
      if(s.count&&shotIn<=dt&&(d<9||(campaign&&(s.units.length<=6||shotIn< -1.5)))){u.distance=d;targets.push(u)}
      if(u.boss&&u.wind>0){
        u.wind-=dt
        if(u.wind<=0){
          s.army?.blast(u.x,u.z,u.king?5:3.1)
          if(d<(u.king?5:3.1))hurt(28)
          u.rest=1.4;s.fx.push({kind:'blast',r:u.king?5:3.1,x:u.x,z:u.z,t:.24})
        }
        continue
      }
      u.rest-=dt
      if(u.boss&&d<(u.king?4.6:2.6)&&u.rest<=0){u.wind=1;continue}
      if(!u.boss&&d<.74)hurt(9)
      const a=Math.floor(u.x),b=Math.floor(u.z)
      let vx=dx/d*u.speed,vz=dz/d*u.speed
      if(campaign){
        const side=maps.detour(s.room,u,dx,dz,d)
        if(side){const old=vx;vx-=vz*side*1.6;vz+=old*side*1.6}
      }
      for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
        const list=grid.get(i+j*65536)
        if(!list)continue
        for(const v of list){
          const X=u.x-v.x,Z=u.z-v.z,l=X*X+Z*Z
          if(l<.64){
            const push=(.8/Math.sqrt(l+.00001)-1)*6
            vx+=X*push;vz+=Z*push;v.x-=X*push*dt;v.z-=Z*push*dt
          }
        }
      }
      const cell=a+b*65536
      if(!grid.has(cell))grid.set(cell,[])
      grid.get(cell).push(u)
      u.x+=vx*dt;u.z+=vz*dt
    }
    if(s.swing&&s.swing.age>=s.swing.duration)s.swing=null
    if(s.count)shotIn-=dt
    if(shotIn<=0&&targets.length){
      targets.sort((a,b)=>a.distance-b.distance)
      for(const u of targets.slice(0,s.count))strike(u,false)
      shotIn=s.period
    }
    if(campaign)s.army.fight(s,dt,maps.confine,strike)
    s.dash=max(0,s.dash-dt)
    s.units=s.units.filter(u=>u.hp>0)
    if(campaign)for(const u of s.units)maps.confine(s.room,u)
    if(!s.hp){s.phase='lost';return}
    if(campaign&&!s.units.length){
      if(s.wave<s.room.waves.length)wave()
      else if(s.room.doors.length){s.swing=null;s.queued=false;s.chain=0;s.army.finish();s.open=true;s.mapOpen=false;s.dash=0;keys.clear();stick=[0,0];return}
      else{s.phase='won';return}
    }
    if(!campaign&&s.time>=90)s.phase='won'
    else if(s.xp>=s.need){
      s.xp-=s.need;s.need+=14;s.level++;s.phase='upgrade'
    }
  }
  reset()
  return {profiles,key,move,tick,choose,look,view,travel,get data(){return s},state(){
    const {x,z,hp,score,manual,auto,slashes,level,time,phase,units}=s
    return {x,z,hp,score,manual,auto,slashes,swings:s.swings,blade:s.blade,allies:s.army?.kills||0,level,time,phase,stage:s.stage??-1,wave:s.wave||0,open:!!s.open,enemies:units.length}
  }}
}
if(typeof module!=='undefined')module.exports={createHorde}
