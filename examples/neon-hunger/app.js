'use strict'
const el=id=>document.getElementById(id), canvas=el('view')
function resize(){
  const scale=Math.min(devicePixelRatio,1500/Math.max(innerWidth,innerHeight))
  canvas.width=innerWidth*scale; canvas.height=innerHeight*scale
}
resize(); addEventListener('resize',resize)
const draw=makeRenderer(canvas), names=['1인칭','3인칭','탑뷰','자유 시점']
let sim=newMaze(),mode=0,running=false,keys={},stickId,lookId,x0,y0,lx,ly,dx=0,dy=0
const cam=filmCamera({runner:()=>({eye:[sim.player.x,.52,sim.player.z],heading:sim.player.yaw})})
function switchView(next){
  mode=next
  if(mode===3){cam.set('eye','runner',0);cam.set('free','runner',0)}
  el('camera').textContent='◉　'+names[mode]+'　›'
  el('guide').textContent=mode===3?'시간 정지 · 시선 방향으로 비행':mode===2?'화면 위로 전진':''
}
switchView(0)
if(!canvas.getContext("webgl")){switchView(2);el("camera").disabled=true;el("camera").textContent="WebGL 미지원 · 탑뷰"}
function turn(x,y){
  if(mode===3)cam.turn(x,-y)
  else if(mode!==2)sim.player.yaw+=x
}
el('camera').onclick=()=>switchView((mode+1)%4)
function release(){
  keys={}; stickId=lookId=null; dx=dy=0; el('thumb').style.transform=''
}
function stop(){
  if(!running)return
  running=false; release()
  const paused=sim.status==='playing'
  el('panel').hidden=false
  el('title').textContent=paused?'PAUSED':sim.status==='won'?'탈출 성공':'먹혔습니다'
  el('desc').textContent='수집 '+(sim.total-sim.items.length)+' / '+sim.total+'　·　'+sim.time.toFixed(1)+'초'
  el('start').textContent=paused?'계속하기':'새 미로에 도전'
}
el('pause').onclick=stop
addEventListener('blur',stop)
el('start').onclick=()=>{
  if(sim.status!=='playing'){sim=newMaze();switchView(0)}
  el('panel').hidden=true; running=true; canvas.focus()
  if(window.AudioContext){audio??=new AudioContext();audio.resume()}
}
onkeydown=e=>{
  if(!running||e.repeat)return
  keys[e.code]=1
  if(e.code==='KeyC')el('camera').click()
  if(['Escape','KeyP'].includes(e.code))stop()
}
onkeyup=e=>delete keys[e.code]
canvas.onpointerdown=e=>{
  if(!running)return
  canvas.setPointerCapture(e.pointerId)
  if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.48){
    stickId=e.pointerId;x0=e.clientX;y0=e.clientY
  }else{lookId=e.pointerId;lx=e.clientX;ly=e.clientY}
}
canvas.onpointermove=e=>{
  if(e.pointerId===stickId){
    dx=e.clientX-x0;dy=e.clientY-y0
    const r=Math.max(38,Math.hypot(dx,dy));dx/=r;dy/=r
    el('thumb').style.transform='translate('+dx*32+'px,'+dy*32+'px)'
  }else if(e.pointerId===lookId){
    turn((e.clientX-lx)*.008,(e.clientY-ly)*.006);lx=e.clientX;ly=e.clientY
  }
}
canvas.onlostpointercapture=e=>{
  if(e.pointerId===stickId){stickId=null;dx=dy=0;el('thumb').style.transform=''}
  if(e.pointerId===lookId)lookId=null
}
let audio,beat=0
function pulse(freq,volume,pan=0){
  if(!audio)return
  const o=audio.createOscillator(),g=audio.createGain(),s=audio.createStereoPanner(),t=audio.currentTime
  o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.57,t+.16)
  g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+.2)
  s.pan.value=pan;o.connect(g).connect(s).connect(audio.destination);o.start();o.stop(t+.21)
}
function update(dt){
  const p=sim.player,k=name=>keys[name]||0
  const f=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')-dy,r=k('KeyD')-k('KeyA')+dx
  turn((k('ArrowRight')-k('ArrowLeft'))*dt*2.6,0)
  if(mode===3){cam.move(f*dt*3,r*dt*3,(k('KeyE')-k('KeyQ'))*dt*3);return}
  if(mode===2&&(f||r))p.yaw=Math.atan2(r,f)
  const before=sim.items.length
  sim.tick(dt,mode===2?Math.hypot(f,r):f,mode===2?0:r)
  if(sim.items.length<before)pulse(sim.power?960:630,.09)
  const dist=e=>Math.hypot(e.x-p.x,e.z-p.z)
  const e=sim.enemies.reduce((a,b)=>dist(a)<dist(b)?a:b),d=dist(e)
  if((beat-=dt)<=0&&d<7){
    pulse(112,.32/(1+d),Math.sin(Math.atan2(e.x-p.x,e.z-p.z)-p.yaw))
    beat=.23+d*.105
  }
  el('shade').style.boxShadow='inset 0 0 12vmin rgba(255,15,70,'+(sim.power?0:Math.max(0,.65-d*.18))+')'
  if(sim.status!=='playing'){pulse(sim.status==='won'?1200:66,.4);stop()}
}
let last=performance.now()
function frame(now){
  const dt=Math.min(.06,(now-last)/1000);last=now
  if(running)update(dt)
  const v=mode===3?cam.pose(0):null
  draw(sim,mode,v&&{x:v.pos[0],y:v.pos[1],z:v.pos[2],yaw:v.yaw,pitch:v.pitch})
  el('score').textContent='◆ '+(sim.total-sim.items.length)+' / '+sim.total
  el('state').textContent=sim.power>0?'포식 중　'+sim.power.toFixed(1)+'초':''
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
