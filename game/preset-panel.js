// Both consumers pin a specific saved record. Merely saving never changes a game.
function presetPanel(root,{read,apply,consumer}){
  const store=assetPresets.open()
  const studio=!!read
  const field=name=>root.querySelector('[data-preset="'+name+'"]')
  root.innerHTML=`
    <style>
      .presets{font:14px/1.5 system-ui;min-width:0;margin:8px 0;max-width:100%}
      .presets .preset-row{display:flex;align-items:center;flex-wrap:wrap;gap:7px}
      .presets :is(input,select,button){font:inherit;min-width:0;max-width:100%;border:1px solid #617079;border-radius:7px;color:#edf3f2;background:#182531;padding:7px 10px}
      .presets :is(input,select){width:135px;flex:1 1 135px}
      .presets button:disabled{opacity:.48}
      .presets [role=status]{display:block;margin:4px 0;font:12px/1.5 system-ui;color:#abc6c8;overflow-wrap:anywhere;text-align:left}
      .presets button[data-preset=save]{background:#a4ead4;color:#0b2624;font-weight:700}
      .presets [hidden]{display:none!important}
    </style>
    <div class="preset-row">
      ${studio?'<input data-preset="name" aria-label="프리셋 이름" placeholder="프리셋 이름"><button data-preset="save">새로 저장</button>':''}
      <select data-preset="pick" aria-label="저장한 재질"></select>
      <button data-preset="load">적용</button>
      <button data-preset="import">JSON 가져오기</button>
      <input data-preset="file" type="file" accept=".json,application/json" hidden>
      ${studio?'<button data-preset="export">내보내기</button><button data-preset="remove">삭제</button>':''}
    </div>
    <output data-preset="status" role="status"></output>`
  root.classList.add('presets')
  const pick=field('pick'),file=field('file'),name=field('name')
  let asset,epoch=0,active='',hint=''
  const message=s=>field('status').textContent=s
  const key=()=>['material-choice',consumer,asset.id,asset.version].join(':')
  function guard(action){
    try{return action()}catch(e){message(e.message)}
  }
  function controls(){
    if(studio)field('export').disabled=field('remove').disabled=!pick.value
  }
  function update(id){
    hint=''
    const items=store.list(asset,()=>{hint='읽을 수 없는 저장 항목을 제외했습니다.'})
    pick.replaceChildren(new Option('기본 재질',''))
    for(const item of items){
      pick.add(new Option(item.id.slice(-6)+' · '+item.name,item.id))
    }
    pick.value=items.some(item=>item.id===id)?id:''
    controls()
    return items.find(item=>item.id===id)
  }
  function use(item,persist=true){
    const id=item?.id||''
    let notice=hint
    if(!studio&&persist){
      try{
        if(id)localStorage.setItem(key(),id)
        else localStorage.removeItem(key())
      }catch{notice='선택을 기억하지 못했습니다. 이번 화면에만 적용합니다.'}
    }
    active=id
    if(name)name.value=item?.name||''
    apply(item?.values||null)
    message((item?item.name+' · '+item.id.slice(-6):'기본 재질')+' 적용됨. '+notice)
  }
  function bind(next){
    epoch++
    asset=next
    active=''
    hint=''
    if(name)name.value=''
    pick.replaceChildren(new Option('기본 재질',''))
    controls()
    if(!studio)apply(null)
    guard(()=>{
      let id=''
      if(!studio){
        try{id=localStorage.getItem(key())||''}catch{}
      }
      const item=update(id)
      if(item)use(item,false)
      else if(id)message('저장한 버전을 찾을 수 없어 기본 재질을 사용합니다.')
      else message(hint||(studio?'이 브라우저에 저장합니다. 같은 이름도 새 버전이 됩니다.':'저장한 재질을 선택하거나 JSON을 가져오세요.'))
    })
  }
  pick.onchange=()=>{
    controls()
    message('선택한 재질은 적용을 눌러야 반영됩니다.')
  }
  field('load').onclick=()=>guard(()=>use(pick.value?store.load(asset,pick.value):null))
  field('import').onclick=()=>file.click()
  file.onchange=async()=>{
    const f=file.files[0],ticket=epoch
    file.value=''
    if(!f)return
    if(f.size>4096)return message('4 KB 이하의 재질 JSON을 선택하세요.')
    try{
      const json=await f.text()
      if(ticket!==epoch)return
      const item=store.importJSON(asset,json)
      update(item.id)
      use(item)
    }catch(e){if(ticket===epoch)message(e.message)}
  }
  if(studio){
    field('save').onclick=()=>guard(()=>{
      const item=store.save(asset,name.value,read())
      active=item.id
      update(item.id)
      message(item.name+' · '+item.id.slice(-6)+' 저장됨. 내보내기로 선택한 버전을 이동할 수 있습니다.')
    })
    field('export').onclick=()=>guard(()=>{
      const json=store.exportJSON(asset,pick.value)
      const url=URL.createObjectURL(new Blob([json],{type:'application/json'}))
      const link=document.createElement('a')
      link.href=url
      link.download=asset.id+'-v'+asset.version+'-'+pick.value.slice(-6)+'.json'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(url),30000)
      message('선택한 저장 버전을 내보냈습니다.')
    })
    field('remove').onclick=()=>guard(()=>{
      const item=store.load(asset,pick.value)
      if(!confirm(item.name+' · '+item.id.slice(-6)+' 버전을 삭제할까요?'))return
      store.remove(asset,item.id)
      if(active===item.id)active=''
      update(active)
      message('선택한 버전만 삭제했습니다. 화면의 재질 값은 유지됩니다.')
    })
  }
  window.addEventListener('storage',e=>{
    if(asset&&(!e.key||e.key.startsWith('asset-presets:')))guard(()=>{
      const id=pick.value
      update(id)
      if(id&&!pick.value)message('다른 탭에서 삭제된 버전입니다. 현재 화면의 값은 유지됩니다.')
    })
  })
  return {bind,leave(){epoch++;asset=null},changed(){
    if(studio&&asset)message('변경한 값은 새로 저장해야 유지됩니다.')
  }}
}
