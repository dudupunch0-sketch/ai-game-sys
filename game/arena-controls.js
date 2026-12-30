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

#switch{position:absolute;right:0;top:47px;width:auto!important;padding:0 14px!important;color:#fff3ca;border-color:#eaba61}
#map{position:absolute;left:4%;top:82px;width:94px;height:94px;background:#091228b8;border:1px solid #fce9bc55;border-radius:12px}
#clock{text-align:center;font:700 16px system-ui;white-space:pre-line;background:#0b183c99;border-radius:12px;padding:7px 15px}
#intro{top:auto;bottom:6%;font-size:13px;text-shadow:0 1px 5px #010511,0 1px 6px black}
#intro button{padding:0 16px;margin:9px 3px 0}
#intro #legacy{color:#fff4cd;background:#09152ddd;border:1px solid #ffdf93}


#boss{position:absolute;top:17%;left:50%;transform:translateX(-50%);text-align:center;width:min(44%,320px);color:#ffdc95}
#boss meter{height:10px}
@media(max-width:670px){#clock{font-size:12px;padding:4px 7px}#intro{bottom:17%}#map{width:70px;height:70px}#switch{height:36px}#boss{top:13%}}
@media(max-height:510px){#map{width:55px;height:55px;top:69px}#intro{bottom:2%}#intro strong{font-size:20px}#clock{font-size:12px}#boss{top:21%}#intro button{height:32px;margin-top:3px}#switch{top:37px}}
@media(max-width:510px){
  header{gap:6px}
  #life{flex:0 1 30vw;min-width:0}
  #clock{position:static;transform:none;flex:none}
  #menu{flex:none}
}
#actions{display:flex;gap:9px;align-items:center}
#attack{width:78px;height:78px;border-radius:50%;border:2px solid #97ffeb;color:#d6fff6;background:#0b4143c9}
#attack:active,#attack.slashing{background:#26766c}
#hint{font-size:12px}
@media(max-width:800px){#hint{display:none}}
@media(max-height:480px){#cut,#attack{width:60px;min-width:60px;height:60px;padding:0}}
</style>
<div id="hud">
<header><div id="life"><div id="stats"></div><meter id="hp" max="100"></meter><meter id="xp"></meter></div><div id="clock"></div><div id="menu"><button aria-label="일시정지">Ⅱ</button><button id="switch" aria-label="시점 전환">탑뷰</button><button aria-label="r">↻</button></div></header>
<canvas id="map" width="200" height="200"></canvas><div id="boss" hidden>월식의 군주<meter></meter></div>
<footer><div id="pad"><div id="nub"></div></div><div id="hint">WASD 이동　J 연속 베기　Space 동반 돌진　Q E 회전　V 시점</div><div id="actions"><button id="attack" aria-label="기본 공격">베기</button><button id="cut" aria-label="f">돌진</button></div></footer>
<div id="intro"><small>MOONFALL</small><strong>월하검무</strong>베기를 누른 채 돌진으로 밀어보세요<br><button id="campaign">원정 시작</button><button id="legacy">90초 생존</button></div>
<div id="dialog" hidden></div></div>`)
const el=id=>document.getElementById(id)
const tap=k=>{document.activeElement.blur();input(k,true);input(k,false)}
el('menu').firstChild.onclick=()=>tap('p')
el('menu').lastChild.onclick=()=>tap('r')
el('campaign').onclick=()=>tap('Enter')
el('legacy').onclick=()=>tap('b')
el('switch').onclick=()=>{tap('v');game.draw()}
const radar=el('map').getContext('2d')
function mapHUD(s){
  el('map').hidden=!s.room
  if(!s.room)return
  const {yaw}=game.view(),{w,h,doors,pillars}=s.room
  const c=radar,k=90/Math.max(w,h)
  c.clearRect(0,0,200,200)
  c.save();c.translate(100,100);c.scale(k,k)
  c.strokeStyle='#d6c9a0';c.lineWidth=.4;c.strokeRect(-w,-h,w*2,h*2)
  c.fillStyle='#759ca3'
  for(const [X,Z] of pillars)c.fillRect(X-1,Z-1,2,2)
  for(const [X] of doors){c.fillStyle=s.open?'#46ffd1':'#ffc57f';c.fillRect(X-2,-h-.6,4,1.2)}
  for(const u of s.units){
    c.fillStyle=u.boss?'#ffd365':'#ff7a68'
    const a=u.boss?1.2:.43
    c.fillRect(u.x-a,u.z-a,2*a,2*a)
  }
  c.translate(s.x,s.z);c.rotate(yaw)
  c.fillStyle='#87fff1';c.beginPath();c.moveTo(0,-2.7);c.lineTo(-1.5,1.3);c.lineTo(1.5,1.3);c.fill()
  c.restore()
}
const cut=el('cut'),pad=el('pad'),attack=el('attack')
let sliding=false
attack.onpointerdown=e=>{e.preventDefault();sliding=false;attack.setPointerCapture(e.pointerId);input('j',true)}
attack.onpointermove=e=>{
  if(!attack.hasPointerCapture(e.pointerId))return
  const r=cut.getBoundingClientRect()
  const over=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
  if(over&&!sliding)tap('f')
  sliding=over
}
attack.onpointerup=attack.onpointercancel=attack.onlostpointercapture=()=>input('j',false)
surface.oncontextmenu=e=>e.preventDefault()
let mouseAttack=null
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
    if(node===surface&&e.pointerType==='mouse'&&e.button===0){
      mouseAttack=e.pointerId;input('j',true);return
    }
    if(node===surface&&(e.pointerType==='mouse'||e.clientX>innerWidth/2)){
      drag={x:e.clientX,yaw:game.view().yaw,id:e.pointerId};return
    }
    const r=pad.getBoundingClientRect()
    origin=node===pad?[r.left+r.width/2,r.top+r.height/2]:[e.clientX,e.clientY]
    pointer=e.pointerId;steer(e)
  }
  node.onpointermove=e=>{
    if(drag?.id===e.pointerId)game.turnView(drag.yaw+(e.clientX-drag.x)*5/innerWidth)
    else steer(e)
  }
  node.onlostpointercapture=node.onpointercancel=node.onpointerup=e=>{
    if(e.pointerId===mouseAttack){input('j',false);mouseAttack=null}
    if(e.pointerId===pointer){game.move(0,0);pointer=null;el('nub').style.transform=''}
    if(drag?.id===e.pointerId)drag=null
  }
}
addEventListener('blur',()=>{
  for(const k of ['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','w','a','s','d','f','j','q','e'])input(k,false)
  game.move(0,0)
  if(game.data.phase==='play')tap('p')
})
const drawCamp=mountCamp(game)
const drawItinerary=mountItinerary(game)
let last=''
game.hud=s=>{
  const left=Math.ceil(90-s.time),phase=s.phase
  el('stats').textContent='Lv.'+s.level+'　'+s.score+' 처치'
  if(s.army)el('stats').textContent+=' · '+s.army.slots.filter(u=>u?.hp>0).length+'명'
  el('hp').value=s.hp;el('xp').max=s.need;el('xp').value=s.xp
  el('clock').textContent='0'+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
  mapHUD(s)
  el('switch').textContent=game.view().top?'3인칭':'탑뷰'
  el('switch').setAttribute('aria-pressed',String(game.view().top))
  if(s.room)el('clock').textContent=s.room.round+' / 3　'+s.room.name+'\n'+(s.open?'성문 개방':'웨이브 '+s.wave+' / 2 · '+s.units.length+' 남음')
  const king=s.units.find(u=>u.king)
  el('boss').hidden=!king
  if(king){el('boss').lastChild.max=king.maxHp;el('boss').lastChild.value=king.hp}
  drawItinerary(s)
  drawCamp(s)
  attack.classList.toggle('slashing',!!s.swing)
  attack.textContent=s.swing?['가르기','역베기','회전참'][s.combo]:'베기'
  cut.textContent=s.cd?s.cd.toFixed(1):'돌진'
  cut.style.opacity=s.cd ? .65 : 1
  el('hud').style.boxShadow=s.flash?'inset 0 0 65px #fb382d99':''
  if(phase===last)return
  last=phase
  el('intro').hidden=phase!=='ready'
  el('hint').hidden=phase!=='play'
  const panel=el('dialog')
  panel.hidden=['ready','play'].includes(phase)
  if(panel.hidden)return
  const upgrade=phase==='upgrade',pause=phase==='pause'
  panel.innerHTML='<small>MOONFALL　/　LV.'+s.level+'</small><h2>'+({upgrade:'강화 선택',pause:'일시정지',won:'새벽이 밝았다',lost:'전투 종료'})[phase]+'</h2><p>베기 '+s.blade+'　·　비검 '+s.auto+'　·　돌진 '+s.manual+(s.army?'　·　부대 '+s.army.kills:'')+' 처치</p>'
  const choices=upgrade?[s.count?'1　비검 장비 +1':'1　비검 장착 · 자동 사격','2　돌진 범위 확대 · 재사용 단축','3　체력 35 회복 · 기본 공격 가속']:[pause?'계속하기':'다시 도전']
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

const hitOutput=impactOutput()
let heard=null
try{
  const saved=JSON.parse(localStorage.getItem('moonfall.impact.v1')||'{}')
  for(const name of Object.keys(CombatFeedback.presets)){
    if(saved[name])game.profiles[name]=CombatFeedback.settings(name,saved[name])
  }
}catch{}
const soundSwitch=document.createElement('button')
soundSwitch.textContent='타격음 끔'
let soundOn=false
soundSwitch.onclick=()=>{
  soundOn=!soundOn
  hitOutput.enable(soundOn,false)
  soundSwitch.textContent=soundOn?'타격음 켬':'타격음 끔'
  soundSwitch.blur()
}
el('intro').append(soundSwitch)
const baseHUD=game.hud
game.hud=s=>{
  baseHUD(s)
  if(s.feedback.main!==heard){
    heard=s.feedback.main
    if(heard&&soundOn)hitOutput.play(heard.p,heard.total)
  }
}
