// Sample discrete artist-defined lighting keys. No interpolation between masks.
(()=>{
  const el=id=>document.getElementById(id)
  const names=['좌측광','정면광','우측광']
  const labels={base:'기존 명암',cel:'새 명암',mask:'영역 확인'}
  const notes={
    base:'기존 수작업 기준입니다. 볼과 코, 턱 아래의 그림자를 비교하세요.',
    cel:'같은 선화에서 앞머리의 그림자와 콧날, 턱 아래의 명암을 광원별로 그렸습니다.',
    mask:'얼굴과 목에 새로 그린 영역만 색으로 구분합니다. 눈과 칼날이 가려지지 않는지 확인하세요.'
  }
  const dialog=document.querySelector('dialog')
  let mode='cel',direction=0,comparison
  const neon=()=>el('art').value==='neon'
  const faceBox=()=>neon()?[48,214,460,520]:[140,150,460,520]
  function render(index,kind){
    const canvas=document.createElement('canvas')
    canvas.width=800
    canvas.height=1000
    Webtoon.render(canvas,neon()?drawInkPortrait:drawSwordswoman,{stage:2,light:index-1,hatch:false,rim:false,
      lightStudy:kind==='base'?undefined:kind})
    return canvas
  }
  function show(target,index,kind){
    const crop=el('face').checked?faceBox():[0,0,800,1000]
    target.width=crop[2]
    target.height=crop[3]
    target.getContext('2d').drawImage(render(index,kind),...crop,0,0,target.width,target.height)
  }
  function split(){
    const x=el('split').value
    el('old').style.clipPath='inset(0 '+(100-x)+'% 0 0)'
    el('seam').style.left=x+'%'
  }
  function inspect(i){
    direction=i
    comparison=mode==='mask'?'mask':'cel'
    el('title').textContent=names[i]+' · '+labels[comparison]
    el('pair').textContent='기존 명암  /  '+labels[comparison]
    show(el('old'),i,'base')
    show(el('selected'),i,comparison)
    el('split').value=50
    split()
    dialog.showModal()
    el('split').focus()
  }
  const views=names.map((name,i)=>{
    const button=document.createElement('button'),canvas=document.createElement('canvas')
    const label=document.createElement('span')
    label.textContent=name
    button.append(canvas,label)
    button.onclick=()=>inspect(i)
    document.querySelector('.views').append(button)
    return canvas
  })
  function paint(){
    views.forEach((c,i)=>show(c,i,mode))
    for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode)
    document.querySelector('.legend').hidden=mode!=='mask'
    el('note').textContent=notes[mode]
  }
  function save(canvas,name){
    const a=document.createElement('a')
    a.download=(neon()?'월영-Neon-':'월영-코드-')+name+'.png'
    a.href=canvas.toDataURL()
    a.click()
  }
  function board(){
    const page=document.createElement('canvas')
    page.width=1770
    page.height=1930
    const c=page.getContext('2d')
    c.fillStyle='#17171c'
    c.fillRect(0,0,page.width,page.height)
    c.fillStyle='#ffd0a5'
    c.font='bold 34px sans-serif'
    c.fillText('월영   /   광원 연구     ·     '+(neon()?'Neon 선화':'코드 작화'),42,66)
    names.forEach((name,i)=>c.fillText(name,425+i*490,136))
    Object.entries(labels).forEach(([kind,label],row)=>{
      const y=170+row*555
      c.fillStyle='#fff7ef'
      c.font='bold 30px sans-serif'
      c.fillText(label,42,y+265)
      names.forEach((_,i)=>c.drawImage(render(i,kind),...faceBox(),270+i*490,y,460,520))
    })
    c.font='26px sans-serif'
    ;['기본 그림자','짙은 그림자','반사광'].forEach((name,i)=>{
      const x=270+490*i
      c.fillStyle=['#5361c9','#822d79','#ffd375'][i]
      c.fillRect(x,1850,30,30)
      c.fillStyle='#eee'
      c.fillText(name,x+50,1875)
    })
    return page
  }
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;paint()}
  el('face').onchange=paint
  el('close').onclick=()=>dialog.close()
  el('split').oninput=split
  el('save').onclick=()=>save(render(direction,comparison),names[direction]+'-'+labels[comparison])
  el('export').onclick=()=>save(board(),'광원-비교표')
  el('art').onchange=paint
  function ready(ok){
    el("art").disabled=el("export").disabled=false
    el('art').options[0].disabled=!ok
    el('art').value=ok&&location.hash!=='#code'?'neon':'code'
    el('loading').textContent=ok?'':'Neon 원본을 열 수 없어 코드 작화를 표시합니다.'
    paint()
  }
  if(window.inkReady)window.inkReady.then(()=>ready(true),()=>ready(false))
  else ready(false)
})()
