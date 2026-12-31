// The three views share camera position and horizontal edge rays.
// Straight lines are sampled in camera space before applying each projection.
function curveStudy(canvas,scene,panel){
  const math=perspectiveMath()
  const modes=['flat','fish','panini']
  const buttons=Array.from(panel.querySelectorAll('[data-curve]'))
  const guide=document.getElementById('ridge')
  const caption=document.getElementById('curve-note')
  const crop=document.createElement('canvas')
  crop.width=crop.height=160
  const ctx=crop.getContext('2d')
  let selected='flat',lastSize=''
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  function render(w,h){
    const size=w+'x'+h
    // Bound the corner radius even on portrait displays. Inverse sampling
    // needs a wider source frustum than the final image.
    const focal=Math.hypot(w,h)/2.64
    const tangent=w/(2*focal)
    const curved=focal*(1+Math.hypot(1,tangent))/2
    const overscan=1/(1-(Math.hypot(w,h)/(4*curved))**2)
    const yaw=-.77+Math.atan(.60*tangent)
    const axes=math.basis({yaw,pitch:0})
    const depth=Math.max(2.21,3.65*focal/h)
    const pos=[.071,1.04,0].map((v,i)=>v-depth*(axes.front[i]-.60*tangent*axes.right[i]))
    const base=math.lens(w,h).focal
    function project(point,mode){
      const [x,y]=math.project(point,pos,axes,{focal:1,cx:0,cy:0})
      const scale=mode==='flat'?focal:2*curved/(1+Math.hypot(1,x,mode==='fish'?y:0))
      return [w/2+x*scale,h/2+y*scale]
    }
    function face(mode){
      const {cheekL,cheekR,brow,chin}=scene.marks
      const a=project(cheekL,mode),b=project(cheekR,mode)
      return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,
        ratio:distance(a,b)/distance(project(brow,mode),project(chin,mode))}
    }
    const ref=face('flat')
    function show(mode){
      const flat=mode==='flat'
      scene.draw({pos,yaw,pitch:0,zoom:(flat?focal:curved/overscan)/base})
      if(!flat)scene.curve(mode,curved,overscan)
      const f=face(mode),side=.45*focal/depth
      ctx.drawImage(canvas,f.x-side/2,f.y-side/2,side,side,0,0,160,160)
      const button=buttons.find(b=>b.dataset.curve===mode)
      const image=button.querySelector('img')||new Image()
      image.alt=''
      image.src=crop.toDataURL()
      button.prepend(image)
      const delta=Math.round(100*(f.ratio/ref.ratio-1))
      button.querySelector('small').textContent=flat?'얼굴 기준':'얼굴 비율 '+(delta>0?'+':'')+delta+'%'
    }
    if(lastSize!==size){
      for(const mode of modes)if(mode!==selected)show(mode)
      lastSize=size
    }
    show(selected)
    for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.curve===selected)
    const points=Array.from({length:65},(_,i)=>project([1.91*(i/32-1),0,-.27],selected))
    const a=points[0],b=points.at(-1)
    guide.setAttribute('viewBox',`0 0 ${w} ${h}`)
    guide.children[0].setAttribute('points',points.join(' '))
    guide.children[1].setAttribute('points',[a,b].join(' '))
    caption.textContent={
      flat:'일반 광각은 직선을 유지합니다. 화면 왼쪽 검객의 얼굴과 지붕 기둥을 살펴보세요.',
      fish:'어안은 화면 중심을 지나지 않는 직선을 휘게 합니다. 기둥과 용마루가 함께 굽습니다.',
      panini:'파니니는 수직 기둥을 곧게 유지합니다. 수평선 아래 용마루는 여전히 휘어집니다.'
    }[selected]
  }
  return {render,select(mode){selected=mode}}
}
