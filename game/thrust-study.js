// In both fixed views the entire blade lies between the camera and the face.
function bladeCovers(eye,triangles){
  const side=(a,b)=>(b[0]-a[0])*(eye[1]-a[1])-(b[1]-a[1])*(eye[0]-a[0])
  return triangles.some(([a,b,c])=>{
    const x=side(a,b),y=side(b,c),z=side(c,a)
    return Math.abs(x+y+z)>1e-8 && (Math.min(x,y,z)>=0||Math.max(x,y,z)<=0)
  })
}
// A fixed camera pair isolates foreshortening from visible mesh thickness.
function thrustStudy(scene,panel,guide){
  const input=value=>panel.querySelector('input[value="'+value+'"]')
  const trace=panel.querySelector('#bones')
  const {lens}=perspectiveMath()
  function reset(){
    input('side').checked=input('natural').checked=true
    trace.checked=false
  }
  function render(w,h){
    const front=input('front').checked,bold=input('bold').checked
    const pos=front?[.20,1.06,-2.42]:[1.06,1.68,-2.48]
    const [x,y,z]=scene.anchors.grip.map((v,i)=>v-pos[i])
    const pose={pos,yaw:Math.atan2(x,z),pitch:Math.atan2(y,Math.hypot(x,z)),
      shift:front?.075:.19,zoom:Math.min(w*1.04,h*1.85)/lens(w,h).focal}
    const m=scene.draw(pose,bold?'bold':'thrust')
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
    const face=dist(m.cheekL,m.cheekR)
    const hidden=[m.eye,m.otherEye].filter(p=>bladeCovers(p,m.blade)).length
    const [u,v]=m.tip.map((n,i)=>n-m.guard[i])
    const t=Math.min(1,Math.max(0,((m.eye[0]-m.guard[0])*u+(m.eye[1]-m.guard[1])*v)/(u*u+v*v||1)))
    const gap=dist(m.eye,[m.guard[0]+t*u,m.guard[1]+t*v])
    panel.querySelector('#thrust-note').textContent=['두 눈 보임','한쪽 눈 가림','두 눈 가림'][hidden]+'　·　손 너비 '+Math.round(100*dist(m.gripL,m.gripR)/face)+'%　·　눈과 검의 간격 '+(gap/face).toFixed(2)+'배'
    guide.toggleAttribute('hidden',!trace.checked)
    if(!trace.checked)return
    guide.setAttribute('viewBox',`0 0 ${w} ${h}`)
    const points=[m.shoulder,m.elbow,m.grip,m.guard,m.tip]
    const unit=w/guide.clientWidth
    guide.innerHTML=`<polyline points="${points.join(' ')}" fill="none" stroke="#14313c" stroke-width="${unit*4}"/>
      <polyline points="${points.join(' ')}" fill="none" stroke="#78ffeb" stroke-width="${unit*2}"/>
      ${points.concat([m.eye,m.otherEye]).map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${unit*4}" stroke="#141822" stroke-width="${unit*1.5}" fill="${i>=5?'#ffac64':'#78ffeb'}"/>`).join('')}`
  }
  return {reset,render}
}
