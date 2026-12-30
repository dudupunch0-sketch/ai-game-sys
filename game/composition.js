function compositionLab(){
  const el=id=>document.getElementById(id)
  const canvas=document.querySelector('canvas')
  const scene=roofStage(canvas)
  const eye=scene.marks.eye
  const targets={
    hero:()=>({eye,focus:[.13,.9,0]}),
    gaze:()=>({eye,focus:[.78,1.38,-.1]})
  }
  const camera=filmCamera(targets)
  const key='composition.rooftop.v1'
  const initial={mode:'orbit',subject:'hero',yaw:-.19,pitch:-.085,radius:4.3}
  let saved,frame=0
  function valid(v){
    return v && Object.hasOwn(targets,v.subject) && ['yaw','pitch','radius'].every(k=>Number.isFinite(v[k])) &&
      Math.abs(v.yaw)<=Math.PI && v.pitch>=-.99 && v.pitch<=.04 && v.radius>=2.5 && v.radius<=8
  }
  function draw(){
    frame=0
    const ratio=Math.min(devicePixelRatio,2)
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
    if(!w||!h)return
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const pose=camera.pose(0),marks=scene.draw(pose)
    for(const [i,k] of ['eye','tip','corner'].entries()){
      const point=el('markers').children[i]
      point.style.left=100*marks[k][0]/w+'%'
      point.style.top=100*marks[k][1]/h+'%'
    }
    el('info').textContent='회전 '+Math.round(pose.yaw*180/Math.PI)+'°   ·   높이 '+pose.pos[1].toFixed(2)+' m   ·   거리 '+camera.state.radius.toFixed(2)+' m'
  }
  function update(v,message=''){
    const {yaw,pitch,radius,subject}=v
    camera.restore({mode:'orbit',subject,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),
      pitch:Math.min(.04,Math.max(-.99,pitch)),radius:Math.min(8,Math.max(2.5,radius)),arc:false})
    el('focus').value=subject
    el('distance').value=camera.state.radius
    el('status').textContent=message
    if(!frame)frame=requestAnimationFrame(draw)
  }
  function turn(dx,dy){
    camera.turn(dx,dy)
    update(camera.snapshot())
  }
  let drag
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    drag=[e.clientX,e.clientY]
  }
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary||!canvas.hasPointerCapture(e.pointerId))return
    turn((drag[0]-e.clientX)*.006,(drag[1]-e.clientY)*.005)
    drag=[e.clientX,e.clientY]
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onkeydown=e=>{
    const d={ArrowLeft:[-.06,0],ArrowRight:[.06,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key]
    if(d){e.preventDefault();turn(...d)}
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    camera.zoom(Math.sign(e.deltaY)*.06)
    update(camera.snapshot())
  },{passive:false})
  el('distance').oninput=e=>update({...camera.snapshot(),radius:+e.target.value})
  el('focus').onchange=e=>update({...camera.snapshot(),subject:e.target.value})
  el('points').onchange=e=>{el('markers').hidden=!e.target.checked}
  el('reset').onclick=()=>update(initial,'기본 구도입니다. 저장한 구도는 유지됩니다.')
  el('restore').onclick=()=>update(saved,'저장한 구도를 불러왔습니다.')
  el('save').onclick=()=>{
    saved=camera.snapshot()
    el('restore').disabled=false
    try{
      localStorage.setItem(key,JSON.stringify(saved))
      el('status').textContent='구도를 저장했습니다. 다시 열면 이 구도에서 시작합니다.'
    }catch{el('status').textContent='브라우저 저장이 차단되어 현재 화면에서만 불러올 수 있습니다.'}
  }
  try{
    const value=JSON.parse(localStorage.getItem(key))
    if(valid(value))saved=value
  }catch{}
  el('restore').disabled=!saved
  update(saved||initial,saved?'저장한 구도로 시작합니다.':'')
  new ResizeObserver(()=>{if(!frame)frame=requestAnimationFrame(draw)}).observe(canvas)
}
try{compositionLab()}catch(e){document.getElementById('status').textContent=e.message;throw e}
