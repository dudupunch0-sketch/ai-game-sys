const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const stage=document.createElement('canvas')
function notice(msg){
  $('note').hidden=false;$('note').textContent=msg
  clearTimeout(notice.timer);notice.timer=setTimeout(()=>$('note').hidden=true,4200)
}
let render
try{render=street(stage)}catch(e){$('note').hidden=false;$('note').textContent=e.message;throw e}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function scene(t){
  const step=clamp(t-6,0,7)
  return {green:t>=2,z:-.61-3.8*Math.max(0,1-t/3.6)**2,x:2.32-1.21*step,
          walk:Math.sin(step*Math.PI*2)*Math.min(1,step*4,(7-step)*4)}
}
const camera=filmCamera({
  driver:t=>({eye:[-.58,2.12,scene(t).z-1.31],focus:[0,1.48,scene(t).z-1.7],heading:.74,tilt:-.2}),
  kid:t=>({eye:[scene(t).x-.16,.98,.72],focus:[scene(t).x,.86,.72],heading:-Math.PI/2,tilt:.035}),
  signal:()=>({eye:[-5.32,2.12,2.4],focus:[-5.83,2.1,2.4],heading:1.78,tilt:-.16})
})
let t=0,playing=false,auto=false,subtitles=true,recorder,shot='',dirty=true
function select(mode,id){
  camera.set(mode,id,t);$('target').value=id;dirty=true
}
function manual(mode,id=$('target').value){
  const prev=mode==='free'?(tracking?camera.sample(track,t):auto?direct():null):null
  tracking=false
  auto=false;select(mode,id)
  if(prev){camera.place(prev);$('target').value=camera.state.subject}
  sync()
}
function direct(){
  // Cuts use absolute time so reverse scrubbing reproduces the shot.
  const next=t<2.6?'signal':t<5.9?'look':t<8.9?'cab':t<11?'wide':'walk'
  if(next!==shot){
    shot=next
    if(next==='signal'||next==='look')select('eye','kid')
    if(next==='cab')select('eye','driver')
    if(next==='wide'||next==='walk')select('orbit','kid')
    if(next==='wide'){camera.turn(-.42,-.13);camera.zoom(.22)}
    if(next==='walk'){camera.turn(.33,.04);camera.zoom(-.17)}
    sync()
  }
  const v=camera.pose(t)
  if(next==='look')v.yaw-=.98*Math.sin(2*Math.PI*(t-2.6)/3.3)
  if(next==='walk')v.pos[2]+=.15*(t-11)
  return v
}
function sync(){
  const {mode,subject,locked,arc}=camera.state
  for(const id of ['story','driver','kid','orbit','free','eye','pin','arc'])$(id).classList.remove('on')
  if(tracking)$('route').classList.add('on')
  else if(auto)$('story').classList.add('on')
  else{
    $(mode).classList.add('on')
    if(mode==='eye'&&subject!=='signal')$(subject).classList.add('on')
  }
  $('options').hidden=tracking||auto
  $('pad').hidden=tracking||auto||mode!=='free'||locked
  for(const id of ['near','far','arc'])$(id).hidden=mode!=='orbit'||locked
  $('pin').classList.toggle('on',locked);$('pin').textContent=locked?'고정 해제':'구도 고정'
  $('arc').classList.toggle('on',arc)
  $('preview').textContent=tracking?'편집으로':'▶ 경로 재생'
  $('play').textContent=playing?'정지':'재생'
  document.querySelector('small').textContent=tracking?'경로 재생 중 · 시간 막대로 이동하거나 편집으로 돌아가세요.':auto?'교육 영상 재생 중에도 원하는 시점으로 전환할 수 있어요.':locked?'카메라 위치와 방향이 고정됐어요. 장면을 재생해 보세요.':
   '드래그로 둘러보기  ·  '+(mode==='free'?'WASD 이동  ·  Q/E 하강·상승  ·  Shift 가속':mode==='orbit'?'휠로 거리 조절  ·  자동 회전은 장면 시간에 맞춰 움직여요':'대상을 선택해 눈높이를 바꿔 보세요')+'  ·  Space 재생 / 정지'
  dirty=true
}
function draw(){
  const v=tracking?camera.sample(track,t):auto?direct():camera.pose(t),state=scene(t)
  const {mode,subject}=camera.state
  render(v,state,Math.hypot(v.pos[0]-state.x,v.pos[1]-.99,v.pos[2]-.72)<.24)
  const w=canvas.width,h=canvas.height
  ctx.drawImage(stage,0,0)
  if(auto&&shot==='cab'){
    // Same time, second projection. Do not advance the animation between renders.
    const width=w*.36,height=h*.36,x=w-width-w*.025,y=h*.13
    render({pos:[1.1,2.54,4.7],yaw:-2.94,pitch:-.31},state,false)
    ctx.fillStyle='#f8f7ec';ctx.fillRect(x-3,y-3,width+6,height+6)
    ctx.drawImage(stage,x,y,width,height)
  }
  if(subtitles){
    const view=tracking?'카메라 경로':mode==='eye'?{kid:'아이 눈높이',driver:'버스 운전석',signal:'신호등'}[subject]:mode==='orbit'?'바깥에서 보기':'자유 카메라'
    const line=t<2?'빨간불이에요. 인도에서 기다려요.':t<3.8?'초록불! 바로 뛰어도 될까요?':t<5.9?'잠깐! 좌우를 보고 차가 멈췄는지 확인해요.':t<8.9?(subject==='driver'&&mode==='eye'?'버스 앞에 있는 아이가 잘 안 보여요.':'버스 바로 앞은 운전자가 보기 어려울 수 있어요.'):t<11?'차가 멈춘 걸 확인하고 천천히 걸어요.':'건너는 동안에도 양쪽을 살펴요.'
    const size=Math.min(w*.038,h*.048)
    function label(msg,x,y,f,bg,fg){
      ctx.font='bold '+f+'px system-ui,sans-serif'
      const width=ctx.measureText(msg).width+f*1.5
      ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(x-width/2,y-f*.93,width,f*1.86,f*.46);ctx.fill()
      ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(msg,x,y,width-f)
    }
    label(line,w*.5,h-size*1.62,size,'#0c2034e8','#fff')
    label(view,w*.5,h-size*3.45,size*.63,'#72e8bd','#102d32')
  }
  $('time').value=t;document.querySelector('output').textContent=t.toFixed(1)+' / 14초'
  dirty=false
}
function resize(){
  if(recorder?.state==='recording')return
  const scale=Math.min(devicePixelRatio,1920/canvas.clientWidth,1440/canvas.clientHeight)
  stage.width=canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale))
  stage.height=canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale))
  dirty=true
}
new ResizeObserver(resize).observe(canvas)
$('story').onclick=()=>{tracking=false;auto=true;shot='';playing=true;t=0;sync()}
for(const id of ['driver','kid'])$(id).onclick=()=>manual('eye',id)
for(const id of ['eye','orbit','free'])$(id).onclick=()=>manual(id)
$('target').onchange=()=>manual(camera.state.mode==='orbit'?'orbit':'eye')
$('arc').onclick=()=>{camera.sweep(t);sync()}
$('pin').onclick=()=>{camera.pin(t);sync()}
$('near').onclick=()=>{camera.zoom(-.17);dirty=true}
$('far').onclick=()=>{camera.zoom(.17);dirty=true}
$('reset').onclick=()=>{t=0;playing=false;sync()}
$('sub').onclick=()=>{$('sub').classList.toggle('on',subtitles=!subtitles);dirty=true}
$('time').oninput=e=>{playing=false;t=+e.target.value;sync()}
$('play').onclick=()=>{if(t>=14)t=0;playing=!playing;sync()}
const keys=new Set()
onkeydown=e=>{
  if(e.target.tagName==='SELECT')return
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)$('play').click()}
  else keys.add(e.key.toLowerCase())
}
onkeyup=e=>keys.delete(e.key.toLowerCase())
onblur=()=>keys.clear()
for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)}
  b.onlostpointercapture=()=>keys.delete(b.dataset.key)
}
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{
  if(tracking||auto||!drag)return
  camera.turn((e.clientX-drag[0])*.006,(drag[1]-e.clientY)*.006)
  drag=[e.clientX,e.clientY];dirty=true
}
canvas.onwheel=e=>{if(!tracking&&!auto){camera.zoom(clamp(e.deltaY*.001,-.3,.3));dirty=true}}
function save(blob,name){
  if(!blob)return notice('파일을 만들지 못했어요.')
  const a=document.createElement('a');a.href=URL.createObjectURL(blob)
  a.download='crosswalk-'+Date.now()+'.'+name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('photo').onclick=()=>{draw();canvas.toBlob(blob=>save(blob,'png'))}
$('rec').onclick=()=>{
  if(recorder?.state==='recording'){recorder.stop();return}
  let stream
  try{
    stream=canvas.captureStream(30)
    const chunks=[],mimeType=['video/mp4','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))
    const r=recorder=new MediaRecorder(stream,mimeType?{mimeType}:{})
    r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    r.onstop=()=>{
      stream.getTracks().forEach(track=>track.stop())
      if(chunks.length)save(new Blob(chunks,{type:r.mimeType}),r.mimeType.includes('mp4')?'mp4':'webm')
      else notice('녹화된 프레임이 없어요.')
      $('rec').textContent='● 녹화';$('rec').classList.remove('on');resize()
    }
    r.start();dirty=true;$('rec').textContent='■ 저장';$('rec').classList.add('on')
  }catch{stream?.getTracks().forEach(track=>track.stop());notice('이 브라우저에서는 영상 녹화를 시작할 수 없어요.')}
}
let last=performance.now()
function frame(now){
  const dt=Math.min(.15,(now-last)/1000);last=now
  if(playing){
    t=Math.min(14,t+dt*Number($('rate').value));dirty=true
    if(t>=14){playing=false;sync()}
  }
  if(keys.size&&!tracking&&!auto){
    const speed=dt*(keys.has('shift')?9:3),axis=(a,b)=>speed*(Number(keys.has(a))-Number(keys.has(b)))
    camera.move(axis('w','s'),axis('d','a'),axis('e','q'));dirty=true
  }
  if(dirty||recorder?.state==='recording')draw()
  requestAnimationFrame(frame)
}
let track=[],tracking=false
const storageKey='crosswalk.track.v1'
function listShots(selected=-1){
  const menu=$('marks')
  menu.replaceChildren(new Option('구도 목록 ('+track.length+')',''))
  track.forEach((key,i)=>{
    const label=key.lock?'고정':key.mode==='free'?'자유':key.mode==='orbit'?'추적':{kid:'아이',driver:'운전석',signal:'신호등'}[key.subject]
    menu.add(new Option(key.time.toFixed(2)+'초 · '+label+(i&&key.transition==='cut'?' / 컷':''),i))
  })
  menu.selectedIndex=selected+1
  $('remove').disabled=selected<0
  $('preview').disabled=!track.length
  $('demo').hidden=track.length>0
}
function persist(index){
  listShots(index)
  try{localStorage.setItem(storageKey,JSON.stringify(track))}
  catch{notice('이 브라우저에서는 현재 탭에만 보관돼요.')}
}
function edit(){
  if(tracking||auto)manual('free')
  playing=false;sync()
}
$('route').onclick=()=>{
  if(tracking)edit()
  const open=$('track').hidden
  $('track').hidden=!open;$('route').classList.toggle('on',open)
  if(open){edit();listShots()}
}
$('add').onclick=()=>{
  edit()
  const time=Math.round(t*100)/100
  t=time
  const key={...camera.snapshot(),time,transition:$('blend').value}
  track=track.filter(k=>k.time!==time)
  track.push(key);track.sort((a,b)=>a.time-b.time)
  persist(track.indexOf(key))
}
$('marks').onchange=e=>{
  const i=e.target.selectedIndex-1
  $('remove').disabled=i<0
  if(i<0)return
  const key=track[i]
  auto=tracking=playing=false;t=key.time;camera.restore(key)
  $('target').value=key.subject;$('blend').value=key.transition;sync()
}
$('remove').onclick=()=>{
  const i=$('marks').selectedIndex-1
  if(i<0)return
  edit();track.splice(i,1);persist(-1)
}
function runTrack(){
  tracking=true;auto=false;t=track[0].time;playing=true;sync()
}
$('preview').onclick=()=>tracking?edit():runTrack()
$('demo').onclick=()=>{
  if(track.length)return
  for(const [time,mode,subject,turn,zoom] of [
    [0,'orbit','kid',0,.18],[3,'orbit','kid',-.78,-.33],
    [3.1,'eye','kid',-.85,0],[6,'eye','driver',0,0],
    [8.5,'orbit','kid',-.4,.22],[14,'orbit','kid',.48,-.23]]){
    camera.set(mode,subject,time);camera.turn(turn,0);camera.zoom(zoom)
    track.push({...camera.snapshot(),time,transition:time===3||time===14?'move':'cut'})
  }
  persist(-1);runTrack()
}
try{
  const saved=JSON.parse(localStorage.getItem(storageKey))
  if(Array.isArray(saved)&&saved.every((k,i)=>k.time>=0&&k.time<=14&&Number.isFinite(k.time)&&
     (!i||saved[i-1].time<k.time)&&['kid','driver','signal'].includes(k.subject)&&
     ['free','eye','orbit'].includes(k.mode)&&Number.isFinite(k.yaw)&&Number.isFinite(k.pitch)))track=saved
}catch{}
listShots()
manual('orbit','kid');resize();requestAnimationFrame(frame)
