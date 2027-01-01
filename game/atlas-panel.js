// UV0 drives procedural shading. UV1 only places those samples in the output.
function atlasPanel({el,draw,wear,pass,seam,viewer}){
  const tools=el('atlasTools'),file=el('uvFile'),canvas=el('bake'),mask=el('mask')
  const note=t=>el('atlasStatus').textContent=t
  let layout,render,last,request=0,show=false
  function coords(){return layout??=drumAtlas.create(drumMesh)}
  function refresh(){
    if(tools.hidden||!tools.open)return
    const key=mask.value+'-'+wear.value
    if(last===key)return
    try{
      render??=viewer(canvas,[])
      render(3,.35,wear.value/100,true,1,+mask.value,coords())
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
  function use(next,message){
    last=null
    layout=next
    note(message)
    preview(true)
    draw()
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
      use(data,f.name+' 적용됨')
    }catch(e){if(ticket===request)note(e.message)}
  }
  el('saveMask').onclick=()=>{
    refresh()
    if(last!==mask.value+'-'+wear.value)return
    const name='drum-'+(mask.value==='5'?'chip':'rust')+'-'+wear.value+'.png'
    canvas.toBlob(blob=>download(name,blob))
  }
  tools.ontoggle=mask.onchange=refresh
  for(const input of [pass,seam])input.addEventListener('input',()=>preview(false))
  return {refresh,select(active){
    request++
    tools.hidden=!active
    preview(false)
  },grid(){
    if(show&&pass.value!=='3')preview(false)
    return show?coords():null
  }}
}
