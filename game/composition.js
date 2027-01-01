function compositionLab(){
  const el=id=>document.getElementById(id)
  const canvas=document.querySelector('canvas')
  const scene=roofStage(canvas)
  const study=curveStudy(canvas,scene,el('study'))
  const thrust=thrustStudy(scene,el('thrust-study'),el('joints'))
  let studying=false,stabbing=false
  function toggleStudy(open,stab=false){
    toggleSheet(false)
    studying=open
    stabbing=open&&stab
    if(['#curves','#thrust'].includes(location.hash)&&(!open||location.hash!==(stab?'#thrust':'#curves')))location.hash=''
    document.querySelector('main').classList.toggle('studying',open)
    el('thrust-study').hidden=!stabbing
    el('study').hidden=!open||stabbing
    el('thrust').textContent=stabbing?'구도 복귀':'단축법'
    el('thrust').setAttribute('aria-pressed',stabbing)
    el('curves').textContent=open&&!stabbing?'구도 복귀':'곡선 투영'
    el('curves').setAttribute('aria-pressed',open&&!stabbing)
    el('ridge').toggleAttribute('hidden',!open||stabbing||!el('trace').checked)
    el('joints').toggleAttribute('hidden',true)
    canvas.inert=open
    if(open){
      if(stabbing)thrust.reset()
      else study.select('flat')
      el('guides-layer').toggleAttribute('hidden',true)
      el('vp-panel').hidden=true
    }
  }
  el('trace').onchange=e=>el('ridge').toggleAttribute('hidden',!e.target.checked)
  el('curves').onclick=()=>toggleStudy(!studying||stabbing)
  el('thrust').onclick=()=>toggleStudy(!stabbing,true)
  el('thrust-study').onchange=()=>{if(!frame)frame=requestAnimationFrame(draw)}
  for(const b of document.querySelectorAll('[data-curve]'))b.onclick=()=>{
    study.select(b.dataset.curve)
    if(!frame)frame=requestAnimationFrame(draw)
  }
  const eye=scene.marks.eye
  const targets={
    hero:()=>({eye,focus:[.13,.9,0]}),
    gaze:()=>({eye,focus:[.78,1.38,-.1]})
  }
  const camera=filmCamera(targets)
  const key='composition.rooftop.v1'
  const initial={mode:'orbit',subject:'hero',yaw:-.19,pitch:-.085,radius:4.3}
  const angles=shotAngles(eye[1],targets.hero().focus[1],initial.radius,-.39)
  const lenses=lensShots(initial.radius)
  const math=perspectiveMath()
  const fov=(w,h,zoom)=>Math.round(360/Math.PI*Math.atan(w/(2*math.lens(w,h,0,zoom).focal)))+'°'
  let zoom=1,lensMode=false
  const sheet=el('sheet')
  const presetButtons=[]
  const shiftChips=Array.from(document.querySelectorAll('[data-shift]'))
  let saved,frame=0,roll=0,shift=0,comparing=false,lastPose=null,lastW=0,lastH=0
  const snapshot=()=>({...camera.snapshot(),roll,shift,zoom})
  const shiftLabel=s=>Math.abs(s)<.005?'중앙':(s<0?'좌 ':'우 ')+Math.round(Math.abs(s)*100)+'%'
  const maxPitch=(subject,radius)=>Math.asin((targets[subject]().focus[1]-.06)/radius)
  const svgNs='http://www.w3.org/2000/svg'
  function node(tag,attrs,text){
    const n=document.createElementNS(svgNs,tag)
    for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
    if(text!==undefined)n.textContent=text
    return n
  }
  function renderGuides(w,h,pose){
    const layer=el('guides-layer'),panel=el('vp-panel')
    const hide=comparing||!el('guides').checked
    layer.toggleAttribute('hidden',hide)
    panel.hidden=hide
    if(hide)return
    const g=scene.guides(pose,w,h)
    const unit=Math.max(1,w/(canvas.clientWidth||w))
    layer.setAttribute('viewBox',`0 0 ${w} ${h}`)
    const frag=document.createDocumentFragment()
    // Faint rule-of-thirds grid to judge left/right subject placement
    for(const f of [1/3,2/3]){
      frag.append(node('line',{x1:w*f,y1:0,x2:w*f,y2:h,stroke:'#ffffff','stroke-opacity':.2,'stroke-width':unit}))
      frag.append(node('line',{x1:0,y1:h*f,x2:w,y2:h*f,stroke:'#ffffff','stroke-opacity':.2,'stroke-width':unit}))
    }
    // 3-point vanishing triangle edges clipped to viewport
    for(const [x1,y1,x2,y2] of g.triangle){
      frag.append(node('line',{x1,y1,x2,y2,stroke:'#fac796','stroke-opacity':.65,'stroke-width':1.6*unit,'stroke-dasharray':`${5*unit} ${4*unit}`}))
    }
    // Actual roof 3-axis perspective rays converging toward X/Y/Z vanishing points
    for(const {axis,color,seg:[x1,y1,x2,y2]} of g.lines){
      frag.append(node('line',{x1,y1,x2,y2,stroke:color,'stroke-opacity':.76,'stroke-width':1.25*unit,'data-axis':axis}))
    }
    // Exact tilted horizon line (eye level)
    if(g.horizon){
      const [x1,y1,x2,y2]=g.horizon
      frag.append(node('line',{x1,y1,x2,y2,stroke:'#ffffff','stroke-opacity':.82,'stroke-width':1.5*unit,'stroke-dasharray':`${8*unit} ${5*unit}`,'data-guide':'horizon'}))
      const narrow=w/unit<=800
      const lx=Math.min(w*(narrow?.48:.85),Math.max(12*unit,x1+14*unit))
      const t=(x2!==x1)?Math.max(0,Math.min(1,(lx-x1)/(x2-x1))):0
      const hy=y1+(y2-y1)*t
      const ly=Math.min(h-(narrow?78:20)*unit,Math.max((narrow?54:18)*unit,hy-7*unit))
      frag.append(node('text',{x:lx,y:ly,fill:'#ffffff','fill-opacity':.9,'font-size':11*unit,'font-family':'monospace','paint-order':'stroke',stroke:'#14161d','stroke-width':3*unit},'수평선'))
    }
    // Vanishing point markers (inside, outside with edge arrow, or parallel badge)
    const narrow=w/unit<=800
    let parallelIdx=0
    for(const vp of g.vps){
      if(vp.state==='inside'){
        frag.append(node('circle',{cx:vp.x,cy:vp.y,r:6*unit,fill:'#14161dc8',stroke:vp.color,'stroke-width':2*unit,'data-vp':vp.axis,'data-state':'inside'}))
        frag.append(node('circle',{cx:vp.x,cy:vp.y,r:2*unit,fill:vp.color}))
        const tx=vp.x>w-76*unit?vp.x-10*unit:vp.x+10*unit
        const anchor=vp.x>w-76*unit?'end':'start'
        const ty=vp.y<26*unit?vp.y+18*unit:vp.y-10*unit
        frag.append(node('text',{x:tx,y:ty,fill:vp.color,'font-size':11.5*unit,'font-weight':'bold','font-family':'monospace','text-anchor':anchor,'paint-order':'stroke',stroke:'#14161d','stroke-width':3.5*unit},vp.label))
      }else if(vp.state==='outside'){
        const {x:ex,y:ey,nx,ny}=vp.edge
        const x=ex,y=narrow&&ey>h-72*unit?h-72*unit:ey
        const r=7*unit,px=-ny,py=nx
        const tip=`${x+nx*r},${y+ny*r}`
        const b1=`${x-nx*r+px*r*.7},${y-ny*r+py*r*.7}`
        const b2=`${x-nx*r-px*r*.7},${y-ny*r-py*r*.7}`
        frag.append(node('polygon',{points:`${tip} ${b1} ${b2}`,fill:vp.color,stroke:'#14161d','stroke-width':1.5*unit,'data-vp':vp.axis,'data-state':'outside'}))
        const tx=Math.min(w-46*unit,Math.max(46*unit,x-nx*18*unit))
        const ty=Math.min(h-(narrow?86:16)*unit,Math.max(22*unit,y-ny*16*unit+4*unit))
        frag.append(node('text',{x:tx,y:ty,fill:vp.color,'font-size':11*unit,'font-weight':'bold','font-family':'monospace','text-anchor':'middle','paint-order':'stroke',stroke:'#14161d','stroke-width':3.5*unit},vp.label))
      }else{
        const bx=w/2,by=(22+parallelIdx*18)*unit
        parallelIdx++
        frag.append(node('text',{x:bx,y:by,fill:vp.color,'font-size':11*unit,'font-weight':'bold','font-family':'monospace','text-anchor':'middle','paint-order':'stroke',stroke:'#14161d','stroke-width':3.5*unit,'data-vp':vp.axis,'data-state':'parallel'},`${vp.label} ∥ 평행`))
      }
    }
    layer.replaceChildren(frag)
    // Compact bottom-right VP triangle mini-map (shows full slanted triangle even when VPs lie off-screen)
    const mapW=144,mapH=90,pad=10,maxDist=Math.max(w,h)*4.2
    const cx=w/2,cy=h/2
    const pts=[[0,0],[w,0],[w,h],[0,h]]
    const mapped=g.vps.map(vp=>{
      if(vp.state==='parallel')return {...vp,mx:null,my:null,clamped:false}
      const dx=vp.x-cx,dy=vp.y-cy,d=Math.hypot(dx,dy)
      const clamped=d>maxDist,s=clamped?maxDist/d:1
      const mx=cx+dx*s,my=cy+dy*s
      pts.push([mx,my])
      return {...vp,mx,my,clamped}
    })
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity
    for(const [x,y] of pts){
      if(x<minX)minX=x;if(x>maxX)maxX=x
      if(y<minY)minY=y;if(y>maxY)maxY=y
    }
    const spanX=Math.max(1,maxX-minX),spanY=Math.max(1,maxY-minY)
    const k=Math.min((mapW-pad*2)/spanX,(mapH-pad*2)/spanY)
    const ox=(mapW-spanX*k)/2-minX*k,oy=(mapH-spanY*k)/2-minY*k
    const tx=x=>x*k+ox,ty=y=>y*k+oy
    const mini=node('svg',{viewBox:`0 0 ${mapW} ${mapH}`})
    mini.append(node('rect',{x:tx(0),y:ty(0),width:w*k,height:h*k,fill:'#ffffff14',stroke:'#ffffffcc','stroke-width':1}))
    if(g.horizon){
      const [x1,y1,x2,y2]=g.horizon
      mini.append(node('line',{x1:tx(x1),y1:ty(y1),x2:tx(x2),y2:ty(y2),stroke:'#ffffff85','stroke-width':.9,'stroke-dasharray':'2 2'}))
    }
    const finite=mapped.filter(v=>v.mx!==null)
    if(finite.length===3){
      mini.append(node('polygon',{points:finite.map(v=>`${tx(v.mx).toFixed(1)},${ty(v.my).toFixed(1)}`).join(' '),fill:'#fac7961e',stroke:'#fac796cc','stroke-width':1.1,'data-mini-triangle':'true'}))
    }
    for(const v of finite){
      mini.append(node('circle',{cx:tx(v.mx),cy:ty(v.my),r:v.clamped?3:2.8,fill:v.clamped?'none':v.color,stroke:v.color,'stroke-width':1.2,'data-mini-vp':v.axis}))
    }
    const head=document.createElement('div')
    head.className='vp-head'
    head.textContent=g.mode+(g.tilted?' · 기울어짐':'')
    const list=document.createElement('div')
    list.className='vp-list'
    for(const vp of g.vps){
      const row=document.createElement('div')
      row.className='vp-row'
      const dot=document.createElement('span')
      dot.className='vp-dot'
      dot.style.background=vp.color
      const state=vp.state==='inside'?'화면 안':vp.state==='outside'?'화면 밖':'평행'
      row.append(dot,`${vp.axis} ${vp.title}: ${state}`)
      list.append(row)
    }
    panel.replaceChildren(head,mini,list)
  }
  for(const angle of angles){
    const button=document.createElement('button')
    button.textContent=angle.label
    button.id='shot-'+angle.id
    button.onclick=()=>{toggleSheet(false);update({...angle,shift:0})}
    el('compare').before(button)
    presetButtons.push(button)
    const tile=document.createElement('button'),image=new Image(),label=document.createElement('span')
    image.alt=''
    label.textContent=angle.label
    tile.append(image,label)
    tile.onclick=()=>{
      if(!lensMode){button.click();button.focus();return}
      toggleSheet(false)
      update(lenses[angles.indexOf(angle)])
      el('lenses').focus()
    }
    sheet.append(tile)
  }
  function toggleSheet(open,showLens=false){
    lensMode=open&&showLens
    sheet.classList.toggle('lens',lensMode)
    el('lesson').hidden=!lensMode
    el('lenses').setAttribute('aria-pressed',lensMode)
    el('lenses').textContent=lensMode?'돌아가기':'화각 비교'
    sheet.setAttribute('aria-label',lensMode?'거리와 수평 화각 비교':'선택한 앵글로 이동')
    comparing=open
    if(!open&&['#angles','#lens'].includes(location.hash))location.hash=""
    sheet.hidden=!open
    canvas.inert=open
    el('compare').setAttribute('aria-pressed',open&&!lensMode)
    el('compare').textContent=open&&!lensMode?'돌아가기':'모아보기'
    for(const id of ['distance','focus','points','guides','tilt','shift','save'])el(id).disabled=open
    for(const chip of shiftChips)chip.disabled=open
    if(open){el('guides-layer').toggleAttribute('hidden',true);el('vp-panel').hidden=true}
    el('status').textContent=lensMode?'수평 화각과 거리, 손 너비 ÷ 얼굴 너비를 표시합니다. 컷을 선택해 구도를 저장할 수 있습니다.':open?'같은 거리에서 비교합니다. 장면을 선택하면 크게 볼 수 있습니다.':''
    if(!frame)frame=requestAnimationFrame(draw)
  }
  el('compare').onclick=()=>toggleSheet(!comparing||lensMode)
  el('lenses').onclick=()=>toggleSheet(!lensMode,true)
  document.addEventListener('keydown',e=>{
    if(studying&&e.key==='Escape'){el(stabbing?'thrust':'curves').focus();toggleStudy(false)}
    if(comparing&&e.key==='Escape'){toggleSheet(false);el('compare').focus()}
  })
  function renderSheet(w,h){
    // Reuse the scene and its WebGL context. No extra animation loops or persistent rigs.
    const preview=filmCamera(targets)
    const factor=Math.min(.5,900/Math.max(w,h))
    canvas.width=Math.round(w*factor)
    canvas.height=Math.round(h*factor)
    const shots=lensMode?lenses:angles
    shots.forEach((angle,i)=>{
      preview.restore(angle)
      const marks=scene.draw({...preview.pose(0),roll:angle.roll,shift:0,zoom:angle.zoom})
      const tile=sheet.children[i],image=tile.querySelector('img')
      tile.querySelector('span').textContent=angle.label
      tile.querySelector('small')?.remove()
      if(lensMode){
        const width=(a,b)=>Math.hypot(marks[a][0]-marks[b][0],marks[a][1]-marks[b][1])
        const ratio=width('gripL','gripR')/width('cheekL','cheekR')
        const note=document.createElement('small')
        note.textContent=fov(w,h,angle.zoom)+' · '+angle.radius.toFixed(3).replace(/0$/,'')+' m · 손/얼굴 '+Math.round(100*ratio)+'%'
        tile.append(note)
      }
      image.src=canvas.toDataURL('image/jpeg',.93)
    })
  }
  function valid(v){
    return v && Object.hasOwn(targets,v.subject) && ['yaw','pitch','radius'].every(k=>Number.isFinite(v[k])) &&
      Math.abs(v.yaw)<=Math.PI && v.pitch>=-.99 && v.pitch<=maxPitch(v.subject,v.radius) &&
      (v.roll===undefined||Number.isFinite(v.roll)&&Math.abs(v.roll)<=Math.PI/2) &&
      (v.shift===undefined||Number.isFinite(v.shift)&&Math.abs(v.shift)<=.25) &&
      (v.zoom===undefined||Number.isFinite(v.zoom)&&v.zoom>=.65&&v.zoom<=1.35) &&
      v.radius>=2.5 && v.radius<=8
  }
  function draw(){
    frame=0
    const ratio=studying?Math.min(2,2400/Math.max(canvas.clientWidth,canvas.clientHeight)):Math.min(devicePixelRatio,2)
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
    if(!w||!h)return
    if(comparing){renderSheet(w,h);return}
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    if(studying){(stabbing?thrust:study).render(w,h);return}
    const pose={...camera.pose(0),roll,shift,zoom},marks=scene.draw(pose)
    lastPose=pose;lastW=w;lastH=h
    for(const [i,k] of ['eye','tip','corner'].entries()){
      const point=el('markers').children[i]
      point.style.left=100*marks[k][0]/w+'%'
      point.style.top=100*marks[k][1]/h+'%'
    }
    el('info').textContent='회전 '+Math.round(pose.yaw*180/Math.PI)+'°   ·   높이 '+pose.pos[1].toFixed(2)+' m   ·   거리 '+camera.state.radius.toFixed(2)+' m'+(roll?' · 기울기 '+Math.round(roll*180/Math.PI)+'°':'')+(Math.abs(shift)>=.005?' · 배치 '+shiftLabel(shift):'')
    if(zoom!==1)el('info').textContent+=' · 수평 화각 '+fov(w,h,zoom)
    renderGuides(w,h,pose)
  }
  function update(v,message=''){
    const {yaw,pitch,subject}=v
    const radius=Math.min(8,Math.max(2.5,v.radius))
    zoom=v.zoom??1
    roll=Math.max(-Math.PI/2,Math.min(Math.PI/2,v.roll??0))
    shift=Math.max(-.25,Math.min(.25,v.shift??0))
    camera.restore({mode:'orbit',subject,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),
      pitch:Math.min(maxPitch(subject,radius),Math.max(-.99,pitch)),radius,arc:false})
    const current=snapshot()
    angles.forEach((angle,i)=>{
      const match=zoom===1&&subject===angle.subject&&['yaw','pitch','roll','radius'].every(k=>Math.abs(current[k]-angle[k])<1e-8)&&Math.abs(shift-(angle.shift??0))<1e-8
      presetButtons[i].setAttribute('aria-pressed',match)
    })
    el('focus').value=subject
    el('distance').value=camera.state.radius
    const tiltDeg=Math.round(roll*180/Math.PI)
    el('tilt').value=Math.max(-45,Math.min(45,tiltDeg))
    el('tilt-val').textContent=tiltDeg+'°'
    el('shift').value=shift.toFixed(2)
    el('shift-val').textContent=shiftLabel(shift)
    for(const chip of shiftChips)chip.setAttribute('aria-pressed',Math.abs(shift-+chip.dataset.shift)<.005)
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
  el('tilt').oninput=e=>update({...snapshot(),roll:(+e.target.value)*Math.PI/180})
  el('shift').oninput=e=>update({...snapshot(),shift:+e.target.value})
  for(const chip of shiftChips)chip.onclick=()=>update({...snapshot(),shift:+chip.dataset.shift})
  el('focus').onchange=e=>update({...snapshot(),subject:e.target.value})
  el('points').onchange=e=>{el('markers').hidden=!e.target.checked}
  el('guides').onchange=()=>{if(lastPose)renderGuides(lastW,lastH,lastPose)}
  for(const id of ['restore','reset'])el(id).addEventListener('click',()=>toggleSheet(false))
  el('reset').onclick=()=>update({...initial,roll:0,shift:0},'기본 구도입니다. 저장한 구도는 유지됩니다.')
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
  if(location.hash==="#lens")toggleSheet(true,true)
  if(location.hash==="#thrust")toggleStudy(true,true)
  if(location.hash==="#curves")toggleStudy(true)
  new ResizeObserver(()=>{if(!frame)frame=requestAnimationFrame(draw)}).observe(canvas)
}
try{compositionLab()}catch(e){document.getElementById('status').textContent=e.message;throw e}
