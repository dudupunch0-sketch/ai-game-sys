document.querySelector('nav').remove()
document.body.insertAdjacentHTML('beforeend',`
<style>
body{overflow:hidden;background:#071324;font:600 14px system-ui;color:#fff9e6}
#hud{position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse,transparent 42%,#04102990);text-shadow:0 2px 5px #020819}
header,footer{position:absolute;left:4%;right:4%;display:flex;align-items:center;justify-content:space-between}
header{top:max(16px,env(safe-area-inset-top))}
footer{bottom:max(20px,env(safe-area-inset-bottom))}
button{pointer-events:auto;cursor:pointer;background:#081728ce;font:inherit;max-width:none;padding:0 14px;flex:none}
#life{width:min(30vw,220px);font-variant-numeric:tabular-nums}
meter{display:block;appearance:none;width:100%;height:8px;margin-top:5px}
meter::-webkit-meter-bar{border:0;background:#101d32;height:8px}
meter::-webkit-meter-optimum-value{background:#fa6756}
#xp::-webkit-meter-optimum-value{background:#5ef4cd}
#clock{position:absolute;left:50%;transform:translateX(-50%);font:700 23px monospace}
#menu button{padding:0;width:38px;min-width:0;height:38px;margin-left:5px}
#intro,#dialog{position:absolute;text-align:center;left:50%;transform:translateX(-50%);width:min(92%,480px)}
#intro{top:60%}
#intro strong{display:block;font:900 clamp(30px,6vh,48px) serif;letter-spacing:.15em}
small{font:bold 11px system-ui;letter-spacing:.22em;color:#ffda87}
#intro button{margin-top:12px;background:#ffda87;color:#0d2230;border:0;padding:0 28px}
#dialog{top:50%;transform:translate(-50%,-50%);padding:20px 0;background:#081929f5;border:1px solid #d7b974;border-radius:15px}
#dialog button{display:block;width:90%;margin:8px auto;border-color:#be995a}
#cut{height:70px;min-width:70px;border:2px solid #ffda87;border-radius:50%;color:#ffe3a7}
#pad{width:92px;height:92px;border-radius:50%;background:#07162760;border:1px solid #def8ff77;display:grid;place-items:center;pointer-events:auto}
#nub{width:38px;height:38px;border-radius:50%;background:#eaffff70;border:1px solid #fff}
#hint{background:#061729b0;border-radius:20px;padding:9px 16px}
@media(max-width:670px),(pointer:coarse){#hint{display:none}#intro{top:60%}#clock{font-size:18px}#life{font-size:12px}}
@media(max-height:510px){#intro{top:61%;font-size:12px}#intro small{display:none}#intro strong{font-size:23px}#intro button{margin-top:4px;height:34px}#hint{display:none}#dialog{padding:0}#menu button{height:32px}}
</style>
<div id="hud">
<header><div id="life"><div id="stats"></div><meter id="hp" max="100"></meter><meter id="xp"></meter></div><div id="clock"></div><div id="menu"><button aria-label="일시정지">Ⅱ</button><button aria-label="r">↻</button></div></header>
<footer><div id="pad"><div id="nub"></div></div><div id="hint">WASD · 방향키 이동　 SPACE 돌진 베기　 P 일시정지</div><button id="cut" aria-label="f">돌진</button></footer>
<div id="intro"><small>MOONFALL</small><strong>월하검무</strong>자동 비검과 돌진 베기로 90초 생존<br><button>전투 시작</button></div>
<div id="dialog" hidden></div></div>`)
const el=id=>document.getElementById(id)
const tap=k=>{document.activeElement.blur();input(k,true);input(k,false)}
el('menu').firstChild.onclick=()=>tap('p')
el('menu').lastChild.onclick=()=>tap('r')
el('intro').lastChild.onclick=()=>tap('Enter')
const cut=el('cut'),pad=el('pad')
cut.onpointerdown=e=>{e.preventDefault();cut.setPointerCapture(e.pointerId);input('f',true)}
cut.onpointerup=cut.onpointercancel=cut.onlostpointercapture=()=>input('f',false)
let pointer=null,origin,drag=null
function steer(e){
  if(e.pointerId!==pointer)return
  const x=e.clientX-origin[0],z=e.clientY-origin[1],d=Math.max(28,Math.hypot(x,z))
  game.move(x/d,z/d);el('nub').style.transform='translate('+28*x/d+'px,'+28*z/d+'px)'
}
for(const node of [pad,surface]){
  node.onpointerdown=e=>{
    node.setPointerCapture(e.pointerId)
    if(node===surface&&e.pointerType==='mouse'){drag=e.clientX;return}
    const r=pad.getBoundingClientRect()
    origin=node===pad?[r.left+r.width/2,r.top+r.height/2]:[e.clientX,e.clientY]
    pointer=e.pointerId;steer(e)
  }
  node.onpointermove=e=>{
    if(drag!==null)game.turnView((e.clientX-drag)*2.4/innerWidth)
    else steer(e)
  }
  node.onlostpointercapture=node.onpointercancel=node.onpointerup=e=>{
    if(e.pointerId===pointer){game.move(0,0);pointer=null;el('nub').style.transform=''}
    drag=null;game.turnView(0)
  }
}
addEventListener('blur',()=>{
  for(const k of ['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','w','a','s','d','f'])input(k,false)
  game.move(0,0)
  if(game.data.phase==='play')tap('p')
})
let last=''
game.hud=s=>{
  const left=Math.ceil(90-s.time),phase=s.phase
  el('stats').textContent='Lv.'+s.level+'　'+s.score+' 처치'
  el('hp').value=s.hp;el('xp').max=s.need;el('xp').value=s.xp
  el('clock').textContent='0'+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
  cut.textContent=s.cd?s.cd.toFixed(1):'돌진'
  cut.style.opacity=s.cd ? .65 : 1
  el('hud').style.boxShadow=s.flash?'inset 0 0 65px #fb382d99':''
  if(phase===last)return
  last=phase
  el('intro').hidden=phase!=='ready'
  const panel=el('dialog')
  panel.hidden=['ready','play'].includes(phase)
  if(panel.hidden)return
  const upgrade=phase==='upgrade',pause=phase==='pause'
  panel.innerHTML='<small>MOONFALL　/　LV.'+s.level+'</small><h2>'+({upgrade:'강화 선택',pause:'일시정지',won:'새벽이 밝았다',lost:'전투 종료'})[phase]+'</h2><p>비검 '+s.auto+'　·　돌진 '+s.manual+' 처치</p>'
  const choices=upgrade?['1　비검 한 자루 추가','2　돌진 범위 확대 · 재사용 단축','3　체력 35 회복 · 비검 가속']:[pause?'계속하기':'다시 도전']
  choices.forEach((text,i)=>{
    const b=document.createElement('button');b.textContent=text
    b.onclick=()=>upgrade?game.choose(i):tap(pause?'p':'r');panel.append(b)
  })
}
game.draw()
addEventListener('keydown',e=>{
  if(e.key===' '||e.key.startsWith('Arrow'))e.preventDefault()
})
const advance=()=>true
