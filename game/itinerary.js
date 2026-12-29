// The room graph owns connectivity. The atlas supplies positions and artwork.
function mountItinerary(game){
  const root=document.createElement('section')
  root.id='atlas'
  root.hidden=true
  root.innerHTML=`<style>
  #atlas{position:fixed;inset:0;background:#071322dc;z-index:5;display:grid;place-items:center}
  #atlas[hidden],#atlas .place em[hidden],#atlas [hidden],#atlasOpen[hidden]{display:none}
  #atlas article{width:min(96vw,940px,165dvh);height:min(95dvh,680px);position:relative;overflow:hidden;border-radius:18px;border:1px solid #ceb67a9e;box-shadow:0 20px 75px #0009;background:#09222e}
  #atlas svg{position:absolute;width:100%;height:100%;inset:0}
  #atlas h2,#atlas p{position:absolute;text-align:center;width:100%;margin:0;text-shadow:0 2px 5px #001320}
  #atlas h2{top:3%;font:800 clamp(17px,3.9dvh,26px) serif;letter-spacing:.15em;color:#ffdea2}
  #atlas p{bottom:3%;font-size:clamp(12px,2.8dvh,15px);color:#e3f1ed}
  #atlas button,#atlasOpen{max-width:none;height:auto;width:auto;font:600 14px system-ui}
  #atlas .place{position:absolute;transform:translate(-50%,-50%);padding:0;background:none;border:0;color:#fff3cd;text-align:center;white-space:nowrap;line-height:1.2;border-radius:12px}
  #atlas .place svg{position:relative;display:block;margin:auto;width:clamp(54px,12dvh,90px);height:clamp(40px,9dvh,68px);filter:drop-shadow(0 3px 3px #02131c)}
  #atlas .place b,#atlas .place em{display:block;background:#061826ed;text-shadow:0 1px 4px #001;letter-spacing:.03em;padding:4px 10px;border-radius:10px}
  #atlas .place em{font:600 12px system-ui;color:#ffdf96;margin-top:2px}
  #atlas .place:enabled b{background:#ffe1a1;color:#122736;text-shadow:none}
  #atlas .place:enabled:hover b,#atlas .place:focus-visible b{background:#a5ffe0}
  #atlas .place:enabled svg{filter:drop-shadow(0 0 8px #ffb55699)}
  #atlas .place:disabled{opacity:.57;cursor:default}
  #atlas .place.current{opacity:1;color:#92ffdc}
  #atlas .place.current b{border:1px solid #75dbbb}
  #atlasClose,#atlasOpen{position:absolute;right:2%;top:3%;padding:7px 11px;border-color:#b8c8ca80}
  #atlasOpen{position:fixed;top:24%;left:50%;right:auto;transform:translateX(-50%);background:#102737;z-index:2}
  #atlas .trail{stroke-dasharray:3 10;animation:flow 1.8s linear infinite}
  @keyframes flow{to{stroke-dashoffset:-26}}
  @media(max-height:470px){#atlas .place b,#atlas .place em{padding:2px 8px;font-size:12px}#atlas .place svg{height:33px}#atlas h2{left:3%;width:auto;top:5%}#atlas p{bottom:2%}}
  @media(prefers-reduced-motion:reduce){#atlas .trail{animation:none}}
  </style>
  <article aria-label="원정 지도">
  <svg class="terrain" viewBox="0 0 800 600" preserveAspectRatio="none" aria-hidden="true"></svg>
  <h2>원정 지도</h2><p aria-live="polite"></p>
  <button id="atlasCamp" style="position:absolute;left:3%;bottom:3%;height:34px">병영</button><button id="atlasClose">지도 접기</button></article>`
  const open=document.createElement('button')
  open.id='atlasOpen';open.textContent='원정 지도 열기';open.hidden=true
  document.body.append(root,open)
  const article=root.querySelector('article'),svg=root.querySelector('.terrain')
  const close=root.querySelector('#atlasClose'),message=root.querySelector('p')
  close.onclick=open.onclick=()=>{game.key('m',true);game.key('m',false);game.draw()}
  const camp=root.querySelector('#atlasCamp')
  camp.onclick=()=>{game.key('c',true);game.key('c',false);game.draw()}
  const points=[[400,470],[162,295],[638,295],[400,121]]
  const art=[
    '<path fill="#e15838" d="M18 26h9v43h-9zM63 26h9v43h-9zM10 37h70v5H10zM8 20h74v8H8z"/><path fill="#1a2435" stroke="#ffdb86" d="M1 12Q45 22 89 12L82 22H8Z"/><path fill="#ffd77d" d="M33 28h24v8H33zM29 44h5v10h-5zM56 44h5v10h-5z"/>',
    '<g stroke="#86d19a" fill="#39a77b" stroke-width="4"><path d="M29 67L18 14M43 66L46 4M54 67L72 10"/><path stroke="none" d="M22 35Q-2 33 1 14Q17 17 22 35M43 30Q21 24 24 5Q40 10 43 30M45 42Q48 21 66 18Q63 35 45 42M60 50Q68 28 90 35Q77 48 60 50M32 60Q14 60 7 46Q24 43 32 60"/></g>',
    '<path stroke="#65c8dd" stroke-width="3" fill="none" d="M0 60q11-6 22 0t22 0t22 0t22 0M8 67h60"/><path stroke="#ffc66d" fill="none" stroke-width="6" d="M3 55Q45 8 87 55"/><path stroke="#f37942" stroke-width="4" fill="none" d="M3 40Q45 -6 87 40M12 48V22M32 34V9M58 34V9M78 48V22"/>',
    '<circle cx="45" cy="33" r="30" fill="#ffce79"/><path fill="#c94a39" d="M20 67V45H29V31H34V21H56V31H61V45H70V67Z"/><path stroke="#ffdda3" fill="#172232" d="M45 1Q40 18 19 19L30 24H60L71 19Q50 18 45 1M31 28L11 34L21 39H69L79 34L59 28ZM25 43L2 51L15 55H75L88 51L65 43Z"/><path fill="#ffdf8a" d="M41 57h8v10h-8z"/>'
  ]
  // Ink mountain ridges, river and small groves stay fixed between rounds.
  let land=`<defs>
    <linearGradient id="valley" x2="0" y2="1"><stop stop-color="#102638"/><stop offset=".5" stop-color="#22555b"/><stop offset="1" stop-color="#0a202f"/></linearGradient>
    <radialGradient id="mist"><stop stop-color="#ffcd79" stop-opacity=".27"/><stop offset="1" stop-color="#ffcd79" stop-opacity="0"/></radialGradient>
    <g id="fir"><path d="M0 0l-8 17h4l-9 12h26L4 17h4Z" fill="#092631"/><path d="M0 0l-8 17h4l-9 12" fill="none" stroke="#93bbb2"/></g>
    <path id="river" d="M505 0 Q405 90 549 158 T576 334 Q423 384 588 454 T552 641"/>
    </defs><rect width="800" height="600" fill="url(#valley)"/><ellipse cx="400" cy="90" rx="280" ry="175" fill="url(#mist)"/>`
  for(let j=0;j<3;j++)for(let i=0;i<12;i++){
    const x=i*78-35+j*13,y=112+j*48-58*Math.sin(i*4+j*7)
    land+=`<g transform="translate(${x} ${y})" opacity=".65"><path d="M-104 104L-47 55L-27 44L0 0L32 46L51 54L101 104Z" fill="${['#31525e','#244854','#183c47'][j]}"/><path d="M0 0L-27 44L-47 55L-84 94L-9 48L-4 62Z" fill="#b2c7b5" opacity=".26"/></g>`
  }
  land+='<g fill="none"><use href="#river" stroke="#568789" stroke-width="40"/><use href="#river" stroke="#12384f" stroke-width="35"/><use href="#river" stroke="#80c7c9" stroke-dasharray="26 13 9 50" opacity=".6"/></g>'
  for(let i=0;i<104;i++){
    const x=(i*113)%800,y=205+(i*71)%370
    if(x>305&&x<510||x>510&&x<680)continue
    land+=`<use href="#fir" transform="translate(${x} ${y}) scale(${.44+(i%7)*.12})" opacity=".65"/>`
  }
  const paths=['M400 470 C328 405 178 462 162 295','M400 470 C481 385 618 471 638 295',
    'M162 295 C137 132 336 207 400 121','M638 295 C681 142 448 190 400 121']
  const links=rooms.flatMap((room,from)=>room.doors.map(([,to],index)=>({from,to,index})))
  const buttons=points.map(([x,y],id)=>{
    const b=document.createElement('button')
    b.className='place';b.style.left=x/8+'%';b.style.top=y/6+'%'
    b.innerHTML=`<svg viewBox="0 0 90 72" aria-hidden="true">${art[id]}</svg><b></b><em></em>`
    article.append(b)
    return b
  })
  let previous='',line,marker,distance
  return s=>{
    const visible=s.mapOpen&&s.phase==='play'
    open.hidden=!(s.open&&s.phase==='play'&&!visible)
    if(s.arrival>0&&s.phase==='play'){
      root.style.opacity=String(s.arrival/.42)
      return
    }
    root.hidden=!visible
    if(!visible){previous='';return}
    const target=s.trip?.to,key=s.stage+'/'+target
    if(key!==previous){
      previous=key;camp.hidden=!!s.trip;close.hidden=!!s.trip
      message.textContent=s.trip?rooms[target].name+' 이동 중':'빛나는 목적지를 선택하세요'
      let roads=''
      links.forEach(({from,to},i)=>{
        const active=from===s.stage&&(!s.trip||to===target)
        const done=to===s.stage
        roads+=`<path d="${paths[i]}" stroke="#091e2c" stroke-width="11"/>
        <path d="${paths[i]}" stroke="${active?'#ffcc6d':done?'#74dec3':'#6a9092'}" stroke-width="${active?5:3}" ${active?'class="trail"':''} id="road${i}"/>`
      })
      svg.innerHTML=land+'<g fill="none" stroke-linecap="round">'+roads+'</g><g id="traveler"><circle r="19" fill="#fff5a2" opacity=".32"/><circle r="9" fill="#fff7d1" stroke="#ffb94c" stroke-width="4"/></g>'
      buttons.forEach((b,id)=>{
        const door=s.room.doors.findIndex(([,to])=>to===id),here=id===s.stage
        b.disabled=door<0||!!s.trip
        b.classList.toggle('current',here||target===id)
        b.querySelector('b').textContent=(here?'현재 · ':door>=0?(door+1)+'　':'')+rooms[id].name
        const reward=b.querySelector('em')
        reward.hidden=door<0
        reward.textContent=['','체력 +35','비검 +2','체력 +25'][id]
        b.onclick=()=>game.travel(door)
      })
      marker=svg.querySelector('#traveler')
      marker.style.display=s.trip?'':'none'
      if(s.trip){
        line=svg.querySelector('#road'+links.findIndex(l=>l.from===s.stage&&l.to===target))
        distance=line.getTotalLength()
      }
    }
    const t=s.trip?s.trip.elapsed/s.trip.duration:0
    if(s.trip){
      const f=Math.min(1,t*1.2),p=line.getPointAtLength(distance*f)
      marker.setAttribute('transform','translate('+p.x+' '+p.y+')')
      line.style.strokeDasharray=distance*f+' '+distance
      line.style.animation='none'
      line.style.stroke='#a0ffdf'
    }
    root.style.opacity='1'
  }
}
