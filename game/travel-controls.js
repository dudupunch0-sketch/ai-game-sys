const nav=document.querySelector('nav'), flight=config.mode==='flight'
const bird=config.mode==='crow'
const controls=bird?[['ArrowLeft','←'],['ArrowRight','→'],['r','↻'],['','↑ ↓ 고도 · F 날갯짓 · V 시점 · R 재시작'],['v','◉'],['ArrowDown','↓'],['ArrowUp','↑'],['f','날개']]:[['ArrowLeft','←'],['ArrowRight','→'],['r','↻'],['',flight?'↑ ↓ 고도   ·   W S 속도   ·   Q E 시점 · C 복귀 · R 재시작':'← → 조향   ·   ↑ ↓ 속도   ·   Q E 시점 · C 복귀 · R 재시작'],['ArrowDown','↓'],['ArrowUp','↑'],...(flight?[['s','−'],['w','+']]:[])]
for(const [k,s] of controls){
 const b=document.createElement(k?'button':'span');b.textContent=s;nav.append(b)
 if(k){
   b.setAttribute('aria-label',k)
   if(k==='f')b.style.fontSize='13px'
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);input(k,true)}
   b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>input(k,false)
   addEventListener('blur',()=>input(k,false))
 }
}
// Drag horizontally to inspect the scene. Release to return to chase view.
let drag=null
surface.onpointerdown=e=>{
  surface.setPointerCapture(e.pointerId)
  drag=e.clientX
}
surface.onpointermove=e=>{
  if(drag!==null)game.turnView((e.clientX-drag)*2.4/innerWidth)
}
surface.onlostpointercapture=()=>{drag=null;game.turnView(0)}
if(bird)mountTuning(config,game)
const advance=game.renderer==='webgl2'?mountGraphics(config.fx,config.mode,classic):()=>true
