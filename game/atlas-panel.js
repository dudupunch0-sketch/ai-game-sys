// UV0 drives procedural shading. UV1 places and samples the baked masks.
function atlasPanel({el,draw,wear,pass,seam,viewer,chestPass,registered}){
  const tools=el('atlasTools'),file=el('uvFile'),canvas=el('bake'),mask=el('mask')
  const note=t=>el('atlasStatus').textContent=t
  const channels=[null,[['fade','목재 탈색']],[['moss','이끼']],[['chip','도장 벗겨짐'],['rust','녹']],[['stain','목재·금속 변색']]]
  const states=new Map(),png=el('maskFile')
  let kind,id,mesh,state,render,renderChest,last,request=0,show=false
  let maps={}
  const active=()=>!!(maps[5]||maps[6])
  function describe(){
    el('layoutInfo').textContent='저장용 UV · '+(state.source||'기본 전개도')

    el('clearMask').disabled=!maps[mask.value]
    el('maskInfo').textContent=active()?
      channels[kind].map(([,label],i)=>label+' · '+(maps[i+5]?.name||'자동')).join(' / '):
      '맵 종류를 고르고 같은 전개도로 저장한 PNG를 적용하세요.'
  }
  function coords(){return state.layout??=(kind===3?drumAtlas.create(mesh):surfaceAtlas.create(kind,mesh))}
  function refresh(){
    if(tools.hidden||!tools.open)return
    const key=mask.value+'-'+wear.value
    if(last===key)return
    try{
      if(kind===4){
        renderChest??=chestView(canvas,mesh)
        renderChest({baking:true,atlas:coords(),wear:wear.value/100})
      }else{
        render??=viewer(canvas,registered)
        render(kind,.35,wear.value/100,true,1,+mask.value,coords())
      }
      last=key
    }catch(e){note(e.message)}
  }
  function preview(enabled){
    show=enabled
    if(enabled){
      pass.value='3'
      seam.checked=false
    }
    el('showAtlas').textContent=show?'재질 보기':'입체 격자 보기'
  }
  function use(next,message,source){
    state.source=source
    last=null
    state.layout=next
    if(active())message+=' 기존 PNG를 해제했습니다.'
    delete maps[5]
    delete maps[6]
    describe()
    note(message)
    if(kind===3){
      preview(true)
      draw()
    }else material()
  }
  function download(name,blob){
    if(!blob)return note('파일을 만들지 못했습니다.')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=name
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  el('showAtlas').onclick=()=>{
    if(show)pass.value='0'
    preview(!show)
    draw()
  }
  el('resetUV').onclick=()=>{
    request++
    use(null,'기본 전개도를 복원했습니다.')
  }
  el('saveObj').onclick=()=>{
    try{
      const obj=surfaceAtlas.obj(id,mesh,coords())
      download(id+'-mask.obj',new Blob([obj],{type:'text/plain'}))
      note('저장용 UV와 기본 자세의 형상을 내보냈습니다. 웨더링 PNG는 별도로 저장하세요.')
    }catch(e){note(e.message)}
  }
  const objFile=el('objFile')
  el('loadObj').onclick=()=>objFile.click()
  objFile.onchange=async()=>{
    const file=objFile.files[0],ticket=++request
    objFile.value=''
    if(!file)return
    if(file.size>8*1024*1024)return note('8 MiB 이하의 OBJ를 선택하세요.')
    try{
      const text=await file.text()
      if(ticket!==request)return
      const uv=drumAtlas.validate(mesh,objUV.parse(mesh,text))
      drumAtlas.checkGutters(mesh,uv)
      // Blender rewrites vt indices and rounds to six decimal places.
      // Keep the original UVs and the associated PNG on a no-op export.
      const current=coords()
      if(uv.every(([u,v],i)=>Math.abs(u-current[i][0])<1e-6&&Math.abs(v-current[i][1])<1e-6)){
        note('같은 전개도입니다. 현재 설정을 유지했습니다.')
        return
      }
      use(uv,'OBJ의 UV를 적용했습니다. 이 전개도에 맞춰 PNG를 다시 저장하세요.',file.name)
    }catch(e){if(ticket===request)note(e.message)}
  }
  el('saveUV').onclick=()=>{
    try{
      const json=drumAtlas.encode(drumMesh,coords())
      download('drum-uv.json',new Blob([json],{type:'application/json'}))
    }catch(e){note(e.message)}
  }
  el('loadUV').onclick=()=>file.click()
  file.onchange=async()=>{
    const f=file.files[0],ticket=++request
    file.value=''
    if(!f)return
    if(f.size>4000000)return note('4 MB 이하의 전개도를 선택하세요.')
    try{
      const text=await f.text()
      if(ticket!==request)return
      const data=drumAtlas.parse(drumMesh,text)
      use(data,f.name+' 적용됨',f.name)
    }catch(e){if(ticket===request)note(e.message)}
  }
  el('saveMask').onclick=()=>{
    refresh()
    if(last!==mask.value+'-'+wear.value)return
    const name=id+'-'+channels[kind][mask.value-5][0]+'-'+wear.value+'.png'
    canvas.toBlob(blob=>download(name,blob))
  }
  function material(){
    preview(false)
    pass.value=chestPass.value='0'
    seam.checked=false
    describe()
    draw()
  }
  el('applyMask').onclick=()=>png.click()
  png.onchange=async()=>{
    const f=png.files[0],ticket=++request,channel=mask.value
    png.value=''
    if(!f)return
    try{
      const pixels=await weatherMask.decode(f)
      if(ticket!==request||!tools.open)return
      refresh()
      if(last!==channel+'-'+wear.value)return
      const ref=document.createElement('canvas')
      ref.width=canvas.width
      ref.height=canvas.height
      const ctx=ref.getContext('2d')
      ctx.drawImage(canvas,0,0)
      const rgba=ctx.getImageData(0,0,ref.width,ref.height).data
      drumAtlas.checkGutters(mesh,coords())
      const data=weatherMask.prepare(pixels,rgba,ref.width,ref.height)
      maps[channel]={name:f.name,data}
      material()
      note(kind===3?'오른쪽에 적용했습니다. 전개도를 교체하거나 복원하면 PNG가 해제됩니다.':'오른쪽에 적용했습니다. 이 탭을 새로 열면 맵이 해제됩니다.')
    }catch(e){if(ticket===request)note(e.message)}
  }
  el('clearMask').onclick=()=>{
    request++
    delete maps[mask.value]
    material()
    note('선택한 맵을 절차적 웨더링으로 복원했습니다.')
  }
  tools.ontoggle=refresh
  mask.onchange=()=>{request++;describe();refresh()}
  for(const input of [pass,seam])input.addEventListener('input',()=>preview(false))
  return {refresh,get maps(){return maps},coords,active,select(next,model,assetId){
    request++
    tools.hidden=!next
    kind=next
    id=assetId
    mesh=model
    last=null
    preview(false)
    if(!kind)return
    if(!states.has(id))states.set(id,{maps:{}})
    state=states.get(id)
    maps=state.maps
    mask.replaceChildren(...channels[kind].map(([,label],i)=>new Option(label,i+5)))
    mask.disabled=kind!==3
    for(const button of ['showAtlas','saveUV','loadUV'])el(button).hidden=kind!==3
    describe()
    note('')
  },grid(){
    if(show&&pass.value!=='3')preview(false)
    return show?coords():null
  }}
}
