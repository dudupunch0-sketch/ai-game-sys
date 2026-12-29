// Seconds in the simulation, milliseconds in the editor. No gameplay RNG.
const CombatFeedback=(()=>{
  const preset=(stop,shake,push,count,speed,wave,flash,color,arcs)=>(
    {stop,shake,push,count,speed,wave,flash,color,arcs})
  const presets={
    SwordSlash:preset(17,2,.7,8,6,0,0,'#67ffe4',0),
    Reverse:preset(33,4,1,12,7,.7,0,'#70dfff',1),
    HeavySmash:preset(67,8,1.7,20,8,2,0,'#ffae48',3),
    CriticalStrike:preset(83,10,2,26,10,2.5,2,'#ff5367',5),
    ElectricBurst:preset(67,6,1.5,22,9,2,1,'#b491ff',7),
    BossFinisher:preset(100,12,2.4,36,10,3,2,'#ffda79',6)
  }
  const limits={stop:150,shake:16,push:3,count:48,speed:14,wave:4,flash:2,arcs:8}
  function settings(name,custom={},quiet=false){
    const p={...presets[name]}
    for(const [k,max] of Object.entries(limits)){
      const v=custom[k]
      if(Number.isFinite(v)&&v>=0&&v<=max)p[k]=['flash','count','arcs'].includes(k)?Math.round(v):v
    }
    if(/^#[0-9a-f]{6}$/i.test(custom.color))p.color=custom.color
    if(quiet)Object.assign(p,{flash:0,shake:0,arcs:0})
    return p
  }
  function create(){
    let hits=[],last,main
    return {
      get hits(){return hits},
      get main(){return main},
      contact(id,target,x,z,p,pose,finish=false){
        const dx=target.x-x,dz=target.z-z,len=Math.hypot(dx,dz)||1
        const first=id!==last
        const h={x:target.x,z:target.z,dx:dx/len,dz:dz/len,age:0,p,pose,
          victim:{...target,wind:0,hit:1},dead:target.hp<=0,first}
        if(first){main=h;last=id;h.total=1}
        else if(main){
          main.total++
          if(finish)main.p=p
        }
        hits.push(h)
        if(hits.length>48)hits.shift()
        return first
      },
      advance(dt){
        for(const h of hits)h.age+=dt
        hits=hits.filter(h=>h.age<.55)
        if(main&&!hits.includes(main))main=null
      }
    }
  }
  function reaction(h){
    const t=Math.max(0,h.age-h.p.stop/1000),u=Math.min(1,t/.29)
    const d=h.p.push*(1-(1-u)**3)*(h.dead?1:.16*(1-u))
    return {x:h.x+h.dx*d,z:h.z+h.dz*d,lift:4*u*(1-u)*h.p.push*.27,
      size:1-Math.max(0,(u-.55)/.45),held:t===0}
  }
  function camera(h){
    if(!h)return {x:0,z:0,frame:0}
    const t=h.age,p=h.p,fall=Math.max(0,1-t/.17)**2
    const k=p.shake*.017*fall*Math.min(1.35,1+(h.total-1)*.07)
    return {x:k*Math.cos(t*103),z:k*Math.sin(t*134),frame:t*60<p.flash?1+Math.floor(t*60):0}
  }
  // Renderer supplies a tapered segment and a horizontal arc.
  function draw(h,rod,arc){
    const {age:t,p,x,z}=h,c=parseInt(p.color.slice(1),16)
    const y=h.victim.boss?1.25:.8,fade=Math.max(0,1-t/.34)
    const bonus=h.first?Math.min(1.5,1+(h.total-1)*.1):1
    if(h.first&&p.wave&&t<.31){
      const r=p.wave*bonus*(1-(1-t/.31)**3)
      if(r>.01)arc(x,z,.14,r,0,Math.PI*2,c,.07*fade)
    }
    if(!fade)return
    for(let i=0;i<(h.first?p.count:Math.min(6,p.count));i++){
      const a=i*2.4+h.victim.id,dx=Math.cos(a),dz=Math.sin(a)
      const d=.08+p.speed*t*(.37+(i*13%17)/22)
      const Y=y+t*(i%7)-10*t*t
      rod(x+dx*d,Y,z+dz*d,x+dx*(d+.08+.36*fade),Y+.08*fade,z+dz*(d+.08+.36*fade),
        .064*fade,0,i%3?c:0xfff8dc,0)
    }
    if(!h.first||t>.15)return
    for(let i=0;i<p.arcs;i++){
      let prev=[x,y,z]
      const a=i*2.4+.4
      for(let j=1;j<=6;j++){
        const b=a+.23*Math.sin(i*37+j*13+Math.floor(t*30)*4)
        const q=[x+j*.34*Math.cos(b),y+j*(.16+.18*Math.sin(a))+.18*Math.cos(j*4+i),z+j*.34*Math.sin(b)]
        const w=.057*(1-t/.15)*(7-j)/6
        rod(...prev,...q,w,w*.77,c,0)
        prev=q
      }
    }
  }
  return {create,presets,settings,limits,reaction,camera,draw}
})()
if(typeof module!=='undefined')module.exports=CombatFeedback

// Optional, user-activated output. Short synthesized percussion, no external assets.
function impactOutput(){
  let audio,vibrate=false
  return {
    enable(sound,haptic){
      vibrate=haptic
      if(sound&&window.AudioContext){
        audio??=new AudioContext()
        audio.resume()
      }else audio?.suspend()
    },
    play(p,total=1){
      if(vibrate)navigator.vibrate?.(Math.max(12,p.stop))
      if(audio?.state!=='running')return
      const t=audio.currentTime
      for(const [hz,end,volume,length] of [[230,46,.19,.11+p.stop/1000],[1450,260,.04,.045]]){
        const osc=audio.createOscillator(),gain=audio.createGain()
        osc.type='triangle'
        osc.frequency.setValueAtTime(hz,t)
        osc.frequency.exponentialRampToValueAtTime(end,t+length)
        gain.gain.setValueAtTime(volume*Math.min(1.5,1+(total-1)*.1),t)
        gain.gain.exponentialRampToValueAtTime(.0001,t+length)
        osc.connect(gain).connect(audio.destination)
        osc.start(t);osc.stop(t+length)
      }
    }
  }
}
