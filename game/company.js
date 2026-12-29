// One ledger for recruitment, recursive crafting and replacements.
function createCompany(){
  const types=[
    {name:'검사',price:30,hp:52,reach:2,delay:.71,power:1,color:0x53e7bd},
    {name:'궁수',price:40,hp:32,reach:8,delay:1.06,power:1,color:0x70bcff},
    {name:'술사',price:50,hp:30,reach:6,delay:1.6,power:2,color:0xc7a0ff},
    {name:'대검사',parts:[0,0],hp:91,reach:2.6,delay:.63,power:3,color:0xffb360},
    {name:'마법 궁수',parts:[1,2],hp:58,reach:10,delay:.82,power:3,color:0xf9a3e9},
    {name:'검성',parts:[3,3],hp:155,reach:3,delay:.46,power:5,color:0xffdf7a}
  ]
  for(const t of types)if(t.parts)t.price=t.parts.reduce((v,i)=>v+types[i].price,0)
  const a={types,gold:130,capacity:12,slots:[],priority:[5,4,3,2,1,0],formation:0,
    stance:0,recall:0,rest:0,kills:0,fallen:0,award:0,losses:[],before:[],camp:false}
  function soldier(type){return {type,hp:types[type].hp,cd:.3,guard:0,x:0,z:0}}
  function count(){return types.map((_,i)=>a.slots.filter(u=>u?.type===i).length)}
  function deploy(s){
    a.slots=a.slots.filter(Boolean)
    a.before=count();a.losses=[];a.recall=a.rest=a.award=0
    for(const [j,u] of a.slots.entries())if(u){
      const angle=j*2.4
      Object.assign(u,{x:s.x+Math.cos(angle)*1.65,z:s.z+Math.sin(angle)*1.65,cd:.45,guard:.7})
    }
  }
  function finish(){
    a.slots=a.slots.map((u,slot)=>{
      if(!u)return null
      if(u.hp<=0){a.losses.push({slot,type:u.type});return null}
      u.hp=types[u.type].hp;return u
    })
    a.survived=a.slots.filter(Boolean).length
    a.award=65+5*a.survived
    a.gold+=a.award;a.camp=true
  }
  function quote(type,use=false){
    const spent=[],buy=[]
    function add(i,material){
      const j=material&&use?a.slots.findIndex((u,k)=>u?.type===i&&!spent.includes(k)):-1
      if(j>=0)spent.push(j)
      else if(types[i].parts)types[i].parts.forEach(id=>add(id,true))
      else buy.push(i)
    }
    add(type,false)
    return {type,spent,buy,cost:buy.reduce((v,i)=>v+types[i].price,0)}
  }
  function recruit(type,use=false){
    if(!a.camp||!types[type])return false
    const q=quote(type,use)
    if(a.gold<q.cost||a.slots.filter(Boolean).length-q.spent.length>=a.capacity)return false
    for(const j of q.spent)a.slots[j]=null
    const slot=a.slots.findIndex((u,j)=>!u&&!a.losses.some(l=>l.slot===j))
    const j=slot>=0?slot:a.slots.length
    a.slots[j]=soldier(type);a.gold-=q.cost
    return true
  }
  function plan(mode='all'){
    let cost=0,free=a.capacity-a.slots.filter(Boolean).length
    const items=[]
    for(const type of a.priority){
      for(const l of a.losses){
        if(l.type!==type||!['all','priority',type].includes(mode))continue
        const price=types[type].price
        if(mode==='priority'&&(cost+price>a.gold||!free))continue
        items.push(l);cost+=price;free--
      }
    }
    return {items,cost,ok:items.length>0&&cost<=a.gold&&free>=0}
  }
  function restore(mode){
    if(!a.camp)return false
    const p=plan(mode)
    if(!p.ok)return false
    for(const l of p.items)a.slots[l.slot]=soldier(l.type)
    a.gold-=p.cost;a.losses=a.losses.filter(l=>!p.items.includes(l))
    return true
  }
  function damage(u,n){
    if(!u||u.hp<=0||u.guard>0)return
    u.hp=Math.max(0,u.hp-n);u.guard=.68
    if(!u.hp)a.fallen++
  }
  function blast(x,z,r){
    for(const u of a.slots)if(u&&Math.hypot(x-u.x,z-u.z)<r)damage(u,24)
  }
  function rally(){
    if(a.rest>0)return
    a.recall=1.1;a.rest=5
    for(const u of a.slots)if(u?.hp>0)u.guard=1.1
  }
  // Collapse the formation around the moving leader, then resume normal steering.
  function startDash(){
    for(const u of a.slots)if(u?.hp>0){
      u.guard=Math.max(u.guard,.38)
      u.fromX=u.x;u.fromZ=u.z
    }
  }
  function followDash(s,progress,confine){
    const alive=a.slots.filter(u=>u?.hp>0)
    alive.forEach((u,j)=>{
      const angle=j*2*Math.PI/alive.length
      u.x=u.fromX+(s.x+.76*Math.cos(angle)-u.fromX)*progress
      u.z=u.fromZ+(s.z+.76*Math.sin(angle)-u.fromZ)*progress
      confine(s.room,u)
    })
  }
  function fight(s,dt,confine,strike){
    a.rest=Math.max(0,a.rest-dt);a.recall=Math.max(0,a.recall-dt)
    const alive=a.slots.filter(u=>u?.hp>0)
    for(const [j,u] of alive.entries()){
      const t=types[u.type],angle=j*2*Math.PI/alive.length
      const row=Math.floor(j/5),offset=j%5-(Math.min(5,alive.length-row*5)-1)/2
      const spread=a.recall ? .45 : a.stance ? .75 : 1
      const across=(a.formation?offset*1.25:Math.sin(angle)*2.3)*spread
      const along=(a.formation?(t.reach>3?-1.6:1.8)-row:Math.cos(angle)*2.3)*spread
      let X=s.x+across*s.dz+along*s.dx,Z=s.z-across*s.dx+along*s.dz
      u.guard=Math.max(0,u.guard-dt);u.cd-=dt
      if(s.dash)continue
      let target=null,d=Infinity
      for(const v of s.units){
        if(v.hp<=0)continue
        const dist=(v.x-u.x)**2+(v.z-u.z)**2
        if(dist<d){target=v;d=dist}
      }
      d=Math.sqrt(d)
      if(!a.recall&&!a.stance&&d<4&&t.reach<=3&&Math.hypot(target.x-s.x,target.z-s.z)<5){
        X=target.x;Z=target.z
      }
      const step=Math.min(1,dt*(a.recall?21:8)/Math.max(.01,Math.hypot(X-u.x,Z-u.z)))
      u.x+=(X-u.x)*step;u.z+=(Z-u.z)*step;confine(s.room,u)
      if(!a.recall&&target&&u.cd<=0&&d<t.reach){
        strike(target,false,u);u.cd=t.delay
      }
    }
  }
  a.slots=[soldier(0),soldier(0),soldier(1)]
  return Object.assign(a,{deploy,finish,count,quote,recruit,plan,restore,blast,rally,startDash,followDash,fight})
}
if(typeof module!=='undefined')module.exports={createCompany}
