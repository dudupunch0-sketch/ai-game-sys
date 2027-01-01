function mountCamp(game){
  const box=document.createElement('section'),command=document.createElement('button')
  box.id='camp';box.hidden=true;command.id='companyAction'
  document.body.append(box,command)
  box.innerHTML=`<style>
  #camp{position:fixed;inset:0;z-index:9;background:#05111ede;display:grid;place-items:center;color:#f9f3de;font:500 14px system-ui}
  #camp[hidden],#companyAction[hidden]{display:none}
  #camp article{width:min(720px,96vw);max-height:95dvh;display:flex;flex-direction:column;background:linear-gradient(140deg,#163442,#091927 65%);border:1px solid #917950;border-radius:18px;overflow:hidden}
  #camp main{overflow:auto;padding:14px 20px;touch-action:pan-y;overscroll-behavior:contain}
  #camp main *{touch-action:pan-y}
  #camp button,#companyAction{width:auto;max-width:none;min-width:0;flex:none;font:600 14px system-ui;padding:8px 13px;height:auto;border-radius:10px}
  #camp button:disabled{opacity:.46;cursor:default}
  #camp .bar,#camp .line{display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap}
  #camp .bar{padding:14px 20px;background:#08162599}
  #camp h2{font:800 22px serif;letter-spacing:.12em;margin:0}
  #camp p{color:#b0c7ce;line-height:1.5;margin:10px 0}
  #camp strong{color:#ffda90}
  #camp .line{padding:9px 0;border-bottom:1px solid #a4ced123}
  #camp .tabs{display:flex;gap:5px;padding:12px 16px 0}
  #camp .tabs button{flex:1;padding:9px 0}
  #camp .active{background:#30625e;border-color:#7ee9bf;color:#d7fff0}
  #camp #vault{padding:5px 10px;color:#ffda90;border-color:#ad8b52}
  #camp #vaultView{width:min(100%,340px,44dvh);height:auto;margin:auto;background:radial-gradient(ellipse,#3d3541,transparent 72%)}
  #camp .gold{background:#ffdc96;color:#172533}
  #camp .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
  #camp .card{display:grid;gap:7px;padding:12px;background:#07162190;border:1px solid #8bafbc44;border-radius:12px}
  #camp .card b{font-size:17px}
  #camp .note{color:#8de5ce;font-size:13px}
  #camp .tags{line-height:1.8;color:#bad3de}
  #companyAction{position:fixed;right:4%;top:124px;background:#0a1d2cd9;border-color:#70d1be;color:#afffe6}
  @media(max-height:500px){
  #companyAction{top:99px}
  #camp .bar{padding:5px 12px}#camp h2{font-size:17px}
  #camp main{padding:3px 12px}#camp .tabs{padding:4px 12px 0}
  #camp button,#camp .tabs button{padding:5px 10px;font-size:13px}
  #camp .card{padding:6px;gap:3px;font-size:12px}
  #camp .card b{font-size:14px}#camp p{margin:4px 0;font-size:12px}
  #camp .line{padding:4px 0}#camp .tags{font-size:12px}
  }
  @media(max-width:500px){#camp .bar,#camp main{padding:10px}#camp .cards{grid-template-columns:1fr 1fr}#camp .card{padding:8px}#camp button{padding:8px;font-size:13px}#camp h2{font-size:18px}}
  </style><article aria-label="원정 병영"><div class="bar" id="campHead"></div><div class="tabs"></div><main></main><div class="bar"><div class="note" role="status"></div><button class="gold" id="depart"></button></div></article>`
  const head=box.querySelector('#campHead'),tabs=box.querySelector('.tabs'),body=box.querySelector('main')
  const note=box.querySelector('.note'),depart=box.querySelector('#depart')
  const vault=document.createElement('canvas')
  vault.id='vaultView'
  vault.width=vault.height=520
  vault.setAttribute('aria-label','병영 금고')
  let renderVault,vaultMotion,vaultFinish={}
  const panel=document.createElement('div')
  const vaultPresets=presetPanel(panel,{consumer:'moonfall',apply:v=>{
    vaultFinish=v?{rough:v.rough/100,wear:v.wear/100}:{}
    renderVault({open:Number(vault.dataset.open||0),pitch:.73,...vaultFinish})
  }})
  function inspectVault(){
    if(tab===4)return
    try{
      if(!renderVault){
        renderVault=chestView(vault)
        vaultMotion=chestMotion(open=>{
          renderVault({open,pitch:.73,...vaultFinish})
          vault.dataset.open=String(open)
        })
      }
    }catch(error){
      note.textContent=error.message
      return
    }
    tab=4
    render()
    body.scrollTop=0
    vaultMotion.set(0)
    vaultMotion.toggle()
  }
  let tab=0,use=false,current=null
  function press(k){game.key(k,true);game.key(k,false);game.draw()}
  command.onclick=()=>press(game.data.open||game.data.phase==='ready'?'c':'g')
  depart.onclick=()=>press('m')
  function render(message=''){
    const s=game.data,a=s.army,types=a.types,counts=a.count(),size=a.slots.filter(Boolean).length
    const names=ids=>types.map((t,i)=>[t.name,ids.filter(id=>id===i).length]).filter(p=>p[1]).map(p=>p.join(' × ')).join(' · ')
    const scroll=body.scrollTop
    const btn=(label,action,style='',disabled=false)=>'<button data-do="'+action+'" class="'+style+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
    head.innerHTML='<h2>월하 병영</h2><div>병력 '+size+' / '+a.capacity+'　 <button id="vault" data-do="vault">금고 · <strong>'+a.gold+' G</strong></button></div>'
    tabs.innerHTML=['복구','모집','조합','편성'].map((t,i)=>btn(t,'tab'+i,tab===i?'active':'')).join('')
    note.textContent=message||'시간 제한 없음'
    depart.textContent=s.open?'원정 지도 →':'준비 완료'
    let html='<div class="tags">'+(names(a.slots.filter(Boolean).map(u=>u.type))||'보유 병력 없음')+'</div>'
    if(tab===0){
      if(s.open)html+='<div class="note">출전 '+a.before.reduce((x,y)=>x+y,0)+'명　·　생존 '+a.survived+'명　·　전사 '+(a.before.reduce((x,y)=>x+y,0)-a.survived)+'명</div>'
      const all=a.plan(),part=a.plan('priority')
      html+='<p>'+(s.open?'구역 보상 +'+a.award+' G　·　생존 병사 체력 회복 완료':'전투 후 손실을 여기서 복구합니다.')+'</p>'
      if(!a.losses.length)html+='<h3>복구할 병력이 없습니다</h3>'
      else{
        html+='<p>전사한 병사를 원가로 다시 모집합니다. 다음 구역에 입장하면 남은 복구 목록이 초기화됩니다.</p>'
        for(const t of a.priority){
          const p=a.plan(t)
          if(!p.items.length)continue
          html+='<div class="line"><div><b>'+types[t].name+'</b>　출전 '+a.before[t]+' · 미복구 '+p.items.length+'</div>'+btn('복구 '+p.cost+' G','restore'+t,'',!p.ok)+'</div>'
        }
        html+='<div class="line">'+btn('전체 복구　'+all.cost+' G','all','gold',!all.ok)+btn('우선 복구　'+part.cost+' G','priority','active',!part.ok)+'</div><p>우선 복구 예정　'+(names(part.items.map(l=>l.type))||'골드 또는 정원 부족')+'<br>편성에서 복구 순서를 바꿀 수 있습니다.</p>'
      }
    }else if(tab===1||tab===2){
      if(tab===2)html+='<p>'+btn(use?'보유 병사 사용 중 · 끄기':'보유 병사 사용 허용','use',use?'active':'')+'　'+(use?'표시된 병사가 소모됩니다.':'기존 전력을 보호하고 재료를 자동 구매합니다.')+'</p>'
      html+='<div class="cards">'
      types.forEach((t,i)=>{
        if(!!t.parts!==(tab===2))return
        const q=a.quote(i,use),spent=q.spent.map(j=>a.slots[j].type),full=size-q.spent.length>=a.capacity
        html+='<div class="card"><b style="color:#'+t.color.toString(16).padStart(6,'0')+'">'+t.name+'</b><div>체력 '+t.hp+' · 공격 '+t.power+'<br>사거리 '+t.reach+' · '+t.delay+'초</div>'
        if(t.parts)html+='<div>조합　'+names(t.parts)+'</div><div class="note">구매　'+(names(q.buy)||'없음')+'<br>소모　'+(names(spent)||'없음')+'</div>'
        html+=btn((full?'정원 초과':t.parts?'조합':'모집')+'　'+q.cost+' G','buy'+i,'gold',full||q.cost>a.gold)+'</div>'
      })
      html+='</div>'
    }else if(tab===3){
      html+='<div class="line"><b>진형</b><div>'+btn('원형','form0',!a.formation?'active':'')+' '+btn('전후열','form1',a.formation?'active':'')+'</div></div>'
      html+='<div class="line"><b>행동</b><div>'+btn('근접 추격','stance0',!a.stance?'active':'')+' '+btn('위치 유지','stance1',a.stance?'active':'')+'</div></div>'
      html+='<p>전후열에서는 근접 병사가 앞을 맡습니다. 전투 중 G 또는 소집으로 병력을 불러옵니다.</p><b>복구 우선순위</b><p>선택한 병종을 맨 앞으로 옮깁니다. 예산이 모자라면 다음 병종으로 넘어갑니다.</p>'
      html+=a.priority.map((t,j)=>btn((j+1)+' '+types[t].name,'rank'+t,j?'':'active')).join(' ')
    }
    if(tab===4){
      body.innerHTML='<div class="line"><strong>보유 금화 '+a.gold+' G</strong>'+btn('열기 / 닫기','lid')+'</div>'
      body.append(vault,panel)
      vaultPresets.bind({id:'chest',version:1})
    }else{
      vaultPresets.leave()
      vaultMotion?.stop()
      body.innerHTML=html
    }
    body.scrollTop=scroll
  }
  box.onclick=e=>{
    const action=e.target.closest('button')?.dataset.do
    if(!action||!game.data.army?.camp)return
    const a=game.data.army,i=Number(action.slice(-1))
    let msg=''
    if(action==='vault')return inspectVault()
    if(action==='lid')return vaultMotion.toggle()
    if(action.startsWith('tab')){tab=i;use=false;body.scrollTop=0}
    else if(action==='use')use=!use
    else if(action.startsWith('buy')){
      if(a.recruit(i,use))msg=a.types[i].name+' 합류'
      use=false
    }else if(action.startsWith('rank'))a.priority=[i,...a.priority.filter(t=>t!==i)]
    else if(action.startsWith('form'))a.formation=i
    else if(action.startsWith('stance'))a.stance=i
    else if(a.restore(action.startsWith('restore')?i:action))msg='병력 복구 완료'
    render(msg)
  }
  return s=>{
    const a=s.army
    const shopping=!!a?.camp
    command.hidden=!a||shopping||s.trip||s.mapOpen||!['ready','play'].includes(s.phase)
    if(!command.hidden)command.textContent=s.open||s.phase==='ready'?'병영 C':'소집 '+(a.rest?Math.ceil(a.rest):'G')
    box.hidden=!shopping
    if(shopping&&current!==a){current=a;use=false;tab=s.open?0:1;render()}
    if(!shopping&&current){vaultPresets.leave();vaultMotion?.stop();current=null}
  }
}
