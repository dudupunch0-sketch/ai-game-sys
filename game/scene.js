// World units are metres. Positive z points into the landscape.
function createGame(canvas, cfg) {
  const c=canvas.getContext('2d'), {sin,cos,PI,abs,min,max}=Math
  const fly=cfg.mode==='flight', keys=new Set()
  const renderMesh=typeof createVehicleRenderer==='function'
    ?createVehicleRenderer(fly,cfg.paint||'#ff3529'):null
  let x,y,z,v,bank,camera,W,H,horizon,F,impact,hits,look
  function reset(){x=z=bank=camera=impact=hits=look=0;y=fly?80:0;v=18;keys.clear()}
  reset()
  const state=()=>({x,y,z,v,bank,hits})
  function key(k,down){
    if(k==='r' && down)reset()
    else if(down)keys.add(k)
    else keys.delete(k)
  }
  const clamp=(n,a,b)=>max(a,min(b,n))
  function tick(dt){
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
    bank+=(axis('ArrowRight','ArrowLeft')-bank)*(1-Math.exp(-6*dt))
    v=clamp(v+dt*(12*clamp(axis('w','s')+(fly?0:axis('ArrowUp','ArrowDown')),-1,1)),0,52)
    if(fly)y=clamp(y+dt*axis('ArrowUp','ArrowDown')*18,25,155)
    impact=Math.max(0,impact-dt)
    const steering=impact>0 ? -Math.sign(x)*.65 : bank
    x+=steering*dt*(fly?18:v*.26)
    if(!fly){
      if(abs(x)>4.2)v=max(0,v-24*dt)
      // Barrier at 5.8 m minus half the vehicle width. A short rebound
      // prevents a held key from applying the penalty every frame.
      if(abs(x)>=4.85 && impact===0){
        hits++
        impact=.36
        v*=.62
        bank=-Math.sign(x)*.45
      }
      x=clamp(x,-4.85,4.85)
    }
    z+=v*dt
    look+=(bank-look)*(1-Math.exp(-3*dt))
    camera+=(x-camera)*(1-Math.exp(-4*dt))
  }
  function poly(fill,...pts){
    c.fillStyle=fill;c.beginPath()
    for(const p of pts)c.lineTo(...p)
    c.closePath();c.fill()
  }
  function oval(fill,a,b,r,h=r){
    c.fillStyle=fill;c.beginPath();c.ellipse(a,b,r,h,0,0,2*PI);c.fill()
  }
  function rect(fill,...args){c.fillStyle=fill;c.fillRect(...args)}
  function gradient(a,b,...colors){
    const g=c.createLinearGradient(0,a,0,b)
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    return g
  }
  const rand=i=>{let a=sin(i*127.1+cfg.seed)*43758.545;return a-Math.floor(a)}
  function sky(){
    rect(gradient(0,horizon,'#554a89','#d96c85','#ffa365','#ffe69d'),0,0,W,horizon+2)
    const sx=W*cfg.sun-bank*W*.025,sy=horizon-H*.102
    let g=c.createRadialGradient(sx,sy,0,sx,sy,H*.49)
    g.addColorStop(0,'#fff594');g.addColorStop(1,'#ff913000')
    rect(g,0,0,W,horizon)
    oval('#fffac1',sx,sy,H*.081)
    for(let i=0;i<20;i++){
      const a=rand(i)*W,b=horizon*(.24+.68*rand(i+20))
      poly('#ffe3af55',[a-85,b],[a+60,b],[a+12,b-2],[a-25,b-3])
    }
    rect(gradient(horizon,H,'#ffd085',fly?'#dd8f91':'#986097',fly?'#856399':'#28426b'),0,horizon,W,H)
    for(let j=0;j<3;j++){
      const base=horizon+j*H*.017
      let p=[[0,base+2]]
      for(let i=0;i<=40;i++){
        let u=i/40
        p.push([u*W,base-H*(.024+rand(j*60+i)*.088)*(1-abs(u-cfg.sun)*.3)*min(1,abs(u-cfg.sun)*6)])
      }
      poly(['#eb927a','#c56d79','#945374'][j],...p,[W,base+2])
    }
    if(!fly)for(let i=0;i<235;i++){
      let t=(rand(i)+z*.0007)%1
      rect(i%3?'#ffdaa888':'#fff6b4',sx+(rand(i+44)-.5)*(.08+t*.39)*W,
        horizon+H*(.04+t*.54),2+rand(i+33)*46,1+t*2)
    }
  }
  const road=t=>14*sin(t/62)+6*sin(t/31)
  function coast(){
    const origin=road(z),heading=(road(z+26)-origin)/26+.052*look
    function point(t,l,h=0){
      const d=t-z+8
      return [W/2+F*(road(t)-origin-heading*(t-z)+l-camera)/d,horizon+max(F,H*1.07)*(3.5-h)/d]
    }
    for(let i=Math.floor(z/3)+105;i>=Math.floor(z/3)-2;i--){
      let a=i*3,b=a+3,p=(l,h)=>point(a,l,h),q=(l,h)=>point(b,l,h)
      const strip=(col,l,r)=>poly(col,p(l),q(l),q(r),p(r))
      c.globalAlpha=min(1,(z+319-a)/130)
      strip('#be6960',-6.6,18)
      strip(i%2?'#433950':'#463b52',-5,5)
      for(let s of [-1,1]){
        strip('#ffd8ad',4.64*s,4.73*s)
        strip(i%4<2?'#e06050':'#ffe2b6',4.9*s,5.28*s)
      }
      if(i%3===0)strip('#ffcb76',-.075,.075)
      const cliff=n=>cfg.relief*(4+2.6*sin(n*.21)+rand(n)*1.2)
      poly(i%2?'#8f4357':'#a44e55',p(6),q(6),q(11,cliff(i+1)),p(11,cliff(i)))
      poly('#613651',p(11,cliff(i)),q(11,cliff(i+1)),q(46,14),p(46,14))
      if(i%3===0)poly('#332845',p(-5.9),p(-5.72),p(-5.72,1),p(-5.9,1))
      poly('#ffd29b',p(-5.9,.7),q(-5.9,.7),q(-5.9,.82),p(-5.9,.82))
      if(i%9===4 || i%10===3){
        const l=i%9===4?-6.2:6.6,h=6+rand(i)*3
        poly('#38223e',p(l-.16),p(l+.16),p(l+.68,h),p(l+.55,h))
        for(let j=0;j<9;j++){
          let u=cos(j*2.4)*2.35,d=sin(j*2.4)*1.55
          poly('#32203e',p(l+.6,h),p(l+.6+u*.55,h+d*.6+.55),p(l+.6+u,h+d-.55),p(l+.6+u*.48,h+d*.42))
        }
      }
    }
    c.globalAlpha=1
  }
  function clouds(){
    for(let i=Math.floor(z/10)+70;i>=Math.floor(z/10);i--){
      const d=i*10-z+18, k=F/d
      c.globalAlpha=min(1,(720-d)/430)
      for(let j=Math.round(camera/49)-4;j<=Math.round(camera/49)+4;j++){
        let n=i*23+j, cx=W/2-F*look*.096+(j*49+rand(n)*26-camera)*k,
            cy=horizon+(y-45*rand(n+90))*k
        if(cx<-45*k||cx>W+45*k||cy>H+35*k)continue
        for(let t=0;t<6;t++){
          let r=(7+rand(n*7+t)*12)*k,b=cy-r*.55
          oval(gradient(b-r,b+r,'#fff8cf','#ffd7ad','#c88aa4','#83619b'),cx+(t-3)*7*k,b,r*1.25,r)
        }
      }
    }
    c.globalAlpha=1
  }
  function vehicle(){
    c.save();c.translate(W/2+clamp((x-camera)*F/8,-W*.19,W*.19),H*.756)
    let s=min(W,H*1.65)*cfg.scale/200
    c.scale(s,s)
    if(!fly)oval('#201628aa',0,39,110,16)
    if(fly){
      c.shadowColor='#261439de'
      c.shadowBlur=2.5
      c.shadowOffsetY=1.5
    }
    if(renderMesh && renderMesh(c,bank)){c.restore();return}
    c.rotate(bank*(fly?.39:.044))
    const red=cfg.paint||'#ff3529',dark='#221f39',gold='#ffcb72'
    if(fly){
      poly('#aa3748',[-100,-8],[-96,-17],[0,-9],[96,-17],[100,-8],[0,14])
      poly(gold,[-98,-16],[0,-21],[98,-16],[82,-9],[0,1],[-82,-9])
      for(let i of [-1,1]){
        oval(dark,42*i,0,7,8);oval('#fff9dd55',42*i,0,19,19)
        rect(red,76*i-5,-16,10,9)
      }
      oval(red,0,0,15,24);oval(dark,0,-11,10,12)
      poly(red,[-36,16],[0,8],[36,16],[33,20],[-33,20])
      poly('#ffe7ac',[-4,17],[-2,-12],[2,-12],[4,17])
    }else{
      for(let i of [-1,1])rect('#16152a',i*76-16,5,32,39)
      poly(red,[-95,-7],[-62,-46],[62,-46],[95,-7])
      poly(gradient(-42,-10,'#241e3e','#814459'),[-77,-12],[-55,-42],[55,-42],[77,-12])
      poly(red,[-100,0],[-80,-14],[80,-14],[100,0],[96,31],[-96,31])
      rect('#ff9662',-96,-3,192,4);rect(dark,-91,5,182,16)
      for(let i of [-1,1])for(let j=0;j<3;j++)rect('#ff5645',i*(46+j*16)-6,8,12,9)
      rect('#fff2b9',-18,11,36,13);rect(dark,-89,30,178,7)
      for(let i of [-1,1])oval('#bf9a95',i*68,34,7,4)
    }
    c.restore()
  }
  function draw(show=true){
    W=canvas.width;H=canvas.height;F=min(W*.87,H*1.12);horizon=H*.425
    sky();fly?clouds():coast();if(show)vehicle()
    const pad=min(32,W*.05)
    c.save();c.fillStyle='#fff8df';c.shadowColor='#24152e';c.shadowBlur=6
    c.font='bold 12px sans-serif';c.fillText(fly?'02   /   CLOUDLINE':'01   /   PACIFIC',pad,35)
    c.font='italic bold '+min(32,W/19)+'px sans-serif'
    c.fillText(cfg.title,pad,70)
    c.textAlign='right';c.font='bold 23px monospace'
    c.fillText(Math.round(v*3.6)+' km/h',W-pad,40)
    c.font='bold 14px monospace';c.fillText(fly?'ALT '+Math.round(y)+' m':(z/1000).toFixed(2)+' km',W-pad,64)
    if(impact>0){
      c.fillStyle='#381727df'
      c.fillRect(W/2-63,H*.18,126,30)
      c.fillStyle='#ffce83';c.textAlign='center'
      c.fillText('GUARDRAIL',W/2,H*.18+20)
    }
    c.restore()
  }
  return {key,tick,state,draw,renderer:renderMesh?'webgl2':'canvas'}
}
if(typeof module!=='undefined')module.exports={createGame}
