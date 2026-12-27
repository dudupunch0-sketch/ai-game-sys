// Shared switches for the active scene. Settings never enter simulation state.
function graphicsOptions(mode,classic){
  const active=!classic
  return {grain:active,normal:active,rough:active,rim:true,
    fog:active&&mode!=='flight'&&mode!=='arena',transmission:active&&mode!=='flight',ao:active&&mode!=='flight',shadows:active&&mode!=='flight',
    caustics:active&&mode==='crow',reflect:active&&mode!=='flight',scale:.5,automatic:true}
}

function mountGraphics(options,mode,classic){
  const box=document.createElement('section')
  box.id='graphics'
  box.innerHTML='<button type="button" aria-expanded="false">그래픽</button><div hidden><output></output></div>'
  const panel=box.lastChild,status=panel.firstChild
  const labels={grain:'지층과 표면 결',normal:'표면 요철',rough:'거칠기 변화',rim:'가장자리 빛',
    fog:'안개 속 빛줄기',transmission:'잎과 깃의 빛 투과',ao:'접촉부 음영',shadows:'햇빛 그림자',
    reflect:'수면 반사',caustics:'물결 빛무늬',automatic:'반사 해상도 자동 조절'}
  let paused=false,start=0,count=0,slow=0,fast=0
  function toggle(key,label){
    const row=document.createElement('label'),input=document.createElement('input')
    input.type='checkbox';input.checked=options[key];input.id='fx-'+key
    input.onchange=()=>{
      options[key]=input.checked
      if(key==='automatic')options.scale=.5
      game.draw()
    }
    row.append(input,label);panel.append(row)
  }
  for(const [key,label] of Object.entries(labels)){
    if(mode==='arena'&&key==='fog')continue
    if(classic&&key!=='rim')continue
    if(key==='caustics'&&mode!=='crow')continue
    if(mode==='flight'&&['reflect','automatic','ao','shadows','transmission','fog'].includes(key))continue
    toggle(key,label)
  }
  const freeze=document.createElement('button')
  function pause(value){
    paused=value
    freeze.textContent=value?'계속 플레이':'장면 고정'
    start=count=0
    if(value)status.textContent='장면 고정 중'
  }
  freeze.onclick=()=>pause(!paused)
  pause(false);panel.append(freeze)
  const button=box.firstChild
  button.onclick=()=>{
    panel.hidden=!panel.hidden
    button.setAttribute('aria-expanded',String(!panel.hidden))
    if(panel.hidden)pause(false)
    else if(document.querySelector('details'))document.querySelector('details').open=false
  }
  document.querySelector('details')?.addEventListener('toggle',e=>{
    if(e.target.open&&!panel.hidden)button.click()
  })
  document.body.append(box)
  return t=>{
    if(paused)return false
    if(!start||t-start>2500){start=t;count=0}
    count++
    if(t-start>=1000){
      const ms=(t-start)/Math.max(1,count-1)
      if(options.automatic&&options.reflect){
        slow=ms>34?slow+1:0
        fast=ms<21?fast+1:0
        if(slow>=2)options.scale=.25
        if(fast>=5)options.scale=.5
      }
      status.textContent=Math.round(1000/ms)+' FPS · '+ms.toFixed(1)+' ms'+
        (options.reflect?' · 반사 '+options.scale*100+'%':'')
      start=t;count=1
    }
    return true
  }
}

// The same projection is used for the mirrored geometry and the water ray.
// Transparent texels leave the original sky reflection intact.
function waterTarget(gl){
  const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),color=gl.createTexture()
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D,color)
  for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.activeTexture(gl.TEXTURE0)
  let w=0,h=0,ready=false
  return (width,height,scale)=>{
    const ratio=Math.min(scale,768/Math.max(width,height))
    const W=Math.max(1,Math.round(width*ratio)),H=Math.max(1,Math.round(height*ratio))
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
    if(w!==W||h!==H){
      w=W;h=H
      gl.activeTexture(gl.TEXTURE2)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0)
      ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
    }
    if(ready)gl.viewport(0,0,w,h)
    return ready
  }
}
