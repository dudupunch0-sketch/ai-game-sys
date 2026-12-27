// Deterministic XZ combat. Rendering and input devices never consume the spawn RNG.
function createHorde(seed){
  const {sin,cos,hypot,max,min,PI}=Math
  const keys=new Set()
  let s,random,spawnIn,shotIn,bossAt,serial,stick
  function spawn(radius,boss=false,angle=random()*2*PI){
    const x=s.x+cos(angle)*radius,z=s.z+sin(angle)*radius
    s.units.push({x,z,id:++serial,boss,hp:boss?12:1,speed:boss?1.9:1.3+random()*1.35+s.time*.009,
      wind:0,rest:0,hit:0})
  }
  function reset(){
    keys.clear()
    let value=seed
    random=()=>((value=Math.imul(value,1664525)+1013904223)>>>0)/4294967296
    serial=0;spawnIn=0;shotIn=0;bossAt=18;stick=[0,0]
    s={x:0,z:0,dx:1,dz:0,time:0,hp:100,score:0,auto:0,manual:0,slashes:0,
      level:1,need:16,xp:0,range:2.35,count:2,period:.47,cd:0,dash:0,immune:0,
      phase:'ready',units:[],fx:[],flash:0}
    spawn(3,false,0)
    for(let i=0;i<94;i++)spawn(4.1+random()*10,false,i*2.4)
  }
  function choose(i){
    if(i<0||s.phase!=='upgrade')return
    if(i===0)s.count++
    if(i===1){s.range+=.48;s.recharge=max(.55,(s.recharge||1.75)-.2)}
    if(i===2){s.hp=min(100,s.hp+35);s.period*=.86}
    s.phase='play'
  }
  function key(k,on){
    if(k===' ')k='f'
    if(!on){keys.delete(k);return}
    if(k==='r')return reset()
    if(k==='p'||k==='Escape'){
      if(s.phase==='play')s.phase='pause'
      else if(s.phase==='pause')s.phase='play'
      return
    }
    if(s.phase==='upgrade')return choose(['1','2','3'].indexOf(k))
    if(!['w','a','s','d','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','f','Enter'].includes(k))return
    if(s.phase==='ready')s.phase='play'
    keys.add(k)
    if(k==='f')s.request=.16
  }
  function move(x,z){
    stick=[x,z]
    if(s.phase==='ready'&&(x||z))s.phase='play'
  }
  function hurt(n){
    if(s.immune>0)return
    s.hp=max(0,s.hp-n);s.immune=.68;s.flash=.16
  }
  function strike(u,manual){
    if(u.hp<=0)return
    if(!manual)s.fx.push({kind:'bolt',x:s.x,z:s.z,X:u.x,Z:u.z,t:.145})
    u.hp-=manual?5:1;u.hit=.13
    if(u.hp>0)return
    s.score++;s.xp+=u.boss?8:1
    if(manual)s.manual++
    else s.auto++
    s.fx.push({kind:'spark',x:u.x,z:u.z,t:.3})
  }
  function tick(dt){
    if(s.phase!=='play')return
    if(dt>1/60){
      const steps=Math.ceil(dt*60)
      for(let i=0;i<steps;i++)tick(dt/steps)
      return
    }
    const down=(a,b)=>Number(keys.has(a)||keys.has(b))
    let x=stick[0]+down('ArrowRight','d')-down('ArrowLeft','a')
    let z=stick[1]+down('ArrowDown','s')-down('ArrowUp','w')
    const len=hypot(x,z)
    s.time=min(90,s.time+dt)
    for(const k of ['immune','flash','cd','request'])s[k]=max(0,(s[k]||0)-dt)
    for(const f of s.fx)f.t-=dt
    s.fx=s.fx.filter(f=>f.t>0)
    if(!s.dash&&len>.05){s.dx=x/len;s.dz=z/len}
    if(!s.cd&&(s.request||keys.has('f'))){
      s.cd=s.recharge||1.75;s.dash=.19;s.immune=max(s.immune,.38);s.slashes++
      s.fromX=s.x;s.fromZ=s.z;s.request=0
    }
    const step=s.dash?min(dt,s.dash)*28:len>.05?dt*5.4:0
    s.x+=s.dx*step;s.z+=s.dz*step
    spawnIn-=dt
    while(spawnIn<=0){
      if(s.units.length<280)spawn(11+random()*3)
      spawnIn+=1/(9+s.time*.19)
    }
    if(s.time>=bossAt&&s.time<90){
      spawn(8,true,Math.atan2(s.dz,s.dx))
      bossAt+=18
    }
    // Separate neighbours locally. A cell is wider than a grunt.
    const grid=new Map(),targets=[]
    for(const u of s.units){
      u.hit=max(0,u.hit-dt)
      let dx=s.x-u.x,dz=s.z-u.z,d=hypot(dx,dz)||.001
      if(d>23&&!u.wind){
        const a=Math.atan2(s.dz,s.dx)+(random()-.5)*2.7
        u.x=s.x+13*cos(a);u.z=s.z+13*sin(a);continue
      }
      if(s.dash&&d<s.range&&u.cut!==s.slashes){
        u.cut=s.slashes;strike(u,true)
      }
      if(u.hp<=0)continue
      if(shotIn<=dt&&d<9){u.distance=d;targets.push(u)}
      if(u.wind>0){
        u.wind-=dt
        if(u.wind<=0){
          if(d<3.1)hurt(28)
          u.rest=1.4;s.fx.push({kind:'blast',x:u.x,z:u.z,t:.24})
        }
        continue
      }
      u.rest-=dt
      if(u.boss&&d<2.6&&u.rest<=0){u.wind=1;continue}
      if(!u.boss&&d<.74)hurt(9)
      const a=Math.floor(u.x),b=Math.floor(u.z)
      let vx=dx/d*u.speed,vz=dz/d*u.speed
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
    s.dash=max(0,s.dash-dt)
    shotIn-=dt
    if(shotIn<=0&&targets.length){
      targets.sort((a,b)=>a.distance-b.distance)
      for(const u of targets.slice(0,s.count))strike(u,false)
      shotIn=s.period
    }
    s.units=s.units.filter(u=>u.hp>0)
    if(!s.hp)s.phase='lost'
    else if(s.time>=90)s.phase='won'
    else if(s.xp>=s.need){
      s.xp-=s.need;s.need+=14;s.level++;s.phase='upgrade'
    }
  }
  reset()
  return {key,move,tick,choose,get data(){return s},state(){
    const {x,z,hp,score,manual,auto,slashes,level,time,phase,units}=s
    return {x,z,hp,score,manual,auto,slashes,level,time,phase,enemies:units.length}
  }}
}
if(typeof module!=='undefined')module.exports={createHorde}
