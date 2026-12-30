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
  const angles=shotAngles(eye[1],targets.hero().focus[1],initial.radius,-.39)
  const sheet=el('sheet')
  const presetButtons=[]
  let saved,frame=0,roll=0,comparing=false
  const snapshot=()=>({...camera.snapshot(),roll})
  const maxPitch=(subject,radius)=>Math.asin((targets[subject]().focus[1]-.06)/radius)
  for(const angle of angles){
    const button=document.createElement('button')
    button.textContent=angle.label
    button.id='shot-'+angle.id
    button.onclick=()=>{toggleSheet(false);update(angle)}
    el('compare').before(button)
    presetButtons.push(button)
    const tile=document.createElement('button'),image=new Image(),label=document.createElement('span')
    image.alt=''
    label.textContent=angle.label
    tile.append(image,label)
    tile.onclick=()=>{button.click();button.focus()}
    sheet.append(tile)
  }
  function toggleSheet(open){
    comparing=open
    if(!open&&location.hash==="#angles")location.hash=""
    sheet.hidden=!open
    canvas.inert=open
    el('compare').setAttribute('aria-pressed',open)
    el('compare').textContent=open?'돌아가기':'모아보기'
    for(const id of ['distance','focus','points','save'])el(id).disabled=open
    el('status').textContent=open?'같은 거리에서 비교합니다. 장면을 선택하면 크게 볼 수 있습니다.':''
    if(!frame)frame=requestAnimationFrame(draw)
  }
  el('compare').onclick=()=>toggleSheet(!comparing)
  document.addEventListener('keydown',e=>{
    if(comparing&&e.key==='Escape'){toggleSheet(false);el('compare').focus()}
  })
  function renderSheet(w,h){
    // Reuse the scene and its WebGL context. No extra animation loops or persistent rigs.
    const preview=filmCamera(targets)
    const factor=Math.min(.5,900/Math.max(w,h))
    canvas.width=Math.round(w*factor)
    canvas.height=Math.round(h*factor)
    angles.forEach((angle,i)=>{
      preview.restore(angle)
      scene.draw({...preview.pose(0),roll:angle.roll})
      const image=sheet.children[i].querySelector('img')
      image.src=canvas.toDataURL('image/jpeg',.93)
    })
  }
  function valid(v){
    return v && Object.hasOwn(targets,v.subject) && ['yaw','pitch','radius'].every(k=>Number.isFinite(v[k])) &&
      Math.abs(v.yaw)<=Math.PI && v.pitch>=-.99 && v.pitch<=maxPitch(v.subject,v.radius) && (v.roll===undefined||Number.isFinite(v.roll)&&Math.abs(v.roll)<=Math.PI/2) && v.radius>=2.5 && v.radius<=8
  }
  function draw(){
    frame=0
    const ratio=Math.min(devicePixelRatio,2)
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
    if(!w||!h)return
    if(comparing){renderSheet(w,h);return}
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const pose={...camera.pose(0),roll},marks=scene.draw(pose)
    for(const [i,k] of ['eye','tip','corner'].entries()){
      const point=el('markers').children[i]
      point.style.left=100*marks[k][0]/w+'%'
      point.style.top=100*marks[k][1]/h+'%'
    }
    el('info').textContent='회전 '+Math.round(pose.yaw*180/Math.PI)+'°   ·   높이 '+pose.pos[1].toFixed(2)+' m   ·   거리 '+camera.state.radius.toFixed(2)+' m'+(roll?' · 기울기 '+Math.round(roll*180/Math.PI)+'°':'')
  }
  function update(v,message=''){
    const {yaw,pitch,subject}=v
    const radius=Math.min(8,Math.max(2.5,v.radius))
    roll=v.roll??0
    camera.restore({mode:'orbit',subject,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),
      pitch:Math.min(maxPitch(subject,radius),Math.max(-.99,pitch)),radius,arc:false})
    const current=snapshot()
    angles.forEach((angle,i)=>{
      const match=subject===angle.subject&&['yaw','pitch','roll','radius'].every(k=>Math.abs(current[k]-angle[k])<1e-8)
      presetButtons[i].setAttribute('aria-pressed',match)
    })
    el('focus').value=subject
    el('distance').value=camera.state.radius
    el('status').textContent=message
    if(!frame)frame=requestAnimationFrame(draw)
  }
  function turn(dx,dy){
    camera.turn(dx,dy)
    update(snapshot())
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
    update(snapshot())
  },{passive:false})
  el('distance').oninput=e=>update({...snapshot(),radius:+e.target.value})
  el('focus').onchange=e=>update({...snapshot(),subject:e.target.value})
  el('points').onchange=e=>{el('markers').hidden=!e.target.checked}
  for(const id of ['restore','reset'])el(id).addEventListener('click',()=>toggleSheet(false))
  el('reset').onclick=()=>update(initial,'기본 구도입니다. 저장한 구도는 유지됩니다.')
  el('restore').onclick=()=>update(saved,'저장한 구도를 불러왔습니다.')
  el('save').onclick=()=>{
    saved=snapshot()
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
  if(location.hash==="#angles")toggleSheet(true)
  new ResizeObserver(()=>{if(!frame)frame=requestAnimationFrame(draw)}).observe(canvas)
}
try{compositionLab()}catch(e){document.getElementById('status').textContent=e.message;throw e}
