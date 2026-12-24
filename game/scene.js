// World units are metres. Positive z points into the landscape.
function createGame(canvas, cfg) {
  const c=canvas.getContext('2d'), {sin,cos,PI,abs,min,max}=Math
  const fly=cfg.mode==='flight', keys=new Set()
  const world=typeof createWorld==='function'?createWorld(cfg):null
  const air=world?null:(typeof atmosphere==='function'?atmosphere:require('./atmosphere.js'))(canvas,cfg.seed,fly,cfg.sun)
  let orbit=0
  const turnView=angle=>{orbit=Math.max(-.83,Math.min(.83,angle))}
  let x,y,z,v,bank,camera,W,H,horizon,F,impact,hits,look
  function reset(){orbit=x=z=bank=camera=impact=hits=look=0;y=fly?80:0;v=18;keys.clear()}
  reset()
  const state=()=>({x,y,z,v,bank,hits})
  function key(k,down){
    if(k==='r' && down)reset()
    else if(k==='c' && down)turnView(0)
    else if(down)keys.add(k)
    else keys.delete(k)
  }
  const clamp=(n,a,b)=>max(a,min(b,n))
  function tick(dt){
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
    turnView(orbit+axis('e','q')*dt*1.6)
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
  const road=t=>19*sin(t/58)+8*sin(t/28)
  function coast(){
    const origin=road(z),heading=(road(z+29)-origin)/29+.052*look
    const sunLeft=cfg.sun<.5
    function point(t,l,h=0){
      const d=t-z+8
      return [W/2+F*(road(t)-origin-heading*(t-z)+l-camera)/d,horizon+max(F,H*1.07)*(3.35-h)/d]
    }
    const cliff=i=>cfg.relief*(5.5+3.3*sin(i*.27)+1.8*sin(i*.73)+rand(i)*1.6)
    const shade=gradient(horizon,H,'#ce9182','#695064','#373345','#242436')
    function palm(a,l,h,n){
      const p=(w,y)=>point(a,l+w,y),lean=.4+rand(n)*.84
      poly('#342036',p(-.18,0),p(.16,0),p(lean+.08,h),p(lean-.1,h))
      poly('#a55744',p(-.18,0),p(-.13,0),p(lean-.075,h),p(lean-.1,h))
      for(let j=0;j<(a-z>65?9:18);j++){
        const span=cos(j*2.4)*(1.9+rand(j+n)*1.48),rise=sin(j*2.4)*1.5
        for(let t=0;t<10;t+=a-z>65?2:1){
          const f=t/10,g=f+(a-z>65?.2:.1)
          const leaf=(u,b)=>p(lean+span*u,h+rise*u+4.1*u*(1-u)-1.1*u*u-b)
          poly(j%3?'#201d32':'#493043',leaf(f,0),leaf(g,0),leaf(g+.03,(1-g)*(.59+rand(j+t)*.42)),leaf(f,.08))
        }
      }
    }
    for(let i=Math.floor(z/3)+65;i>=Math.floor(z/3)-2;i--){
      const a=i*3,b=a+3,p=(l,h)=>point(a,l,h),q=(l,h)=>point(b,l,h)
      const strip=(col,l,r)=>{
        const L=q(l),R=q(r)
        poly(col,p(l),[L[0],L[1]-.7],[R[0],R[1]-.7],p(r))
      }
      const distance=a-z+8
      // The next strip still covers the bottom edge at this near plane.
      if(distance<1.5)continue
      c.globalAlpha=clamp((196-distance)/74,0,1)
      strip('#c5794d',-6.7,-5.14)
      strip('#c5794d',5.14,19)
      strip(shade,-5.15,5.15)
      for(const s of [-1,1]){
        strip('#181a2c33',s*1.45,s*1.94)
        strip('#181a2c33',s*3.14,s*3.58)
        strip('#fff2c7',s*4.66,s*4.75)
        strip('#342839',s*4.94,s*5.2)
        strip('#f8b043',s*.064,s*.14)
      }
      if(distance<30){
        for(let m=0;m<32;m++){
          const k=i*143+m,l=rand(k)*10-5,t=a+rand(k+78)*2.97
          const r=point(t,l),s=point(t+.026+rand(k+3)*.12,l+.007)
          poly(m%2?'#ffe4ae14':'#100e2621',r,[r[0]+1,r[1]],s)
        }
      }
      // Slabs split into irregular facets and a sunlit shoulder.
      const hp=cliff(i),hq=cliff(i+1)
      const toe=n=>5.85+rand(n+57)*1.65
      const A=p(toe(i)),B=q(toe(i+1)),C=q(11,hq),D=p(11,hp)
      const M=point(a+3*rand(i+40),7.6+rand(i+92)*2.4,(.29+.4*rand(i+11))*hp)
      const E=p(17,hp+rand(i+1)*3.4),G=q(17,hq+rand(i+2)*3.4)
      poly('#9e5346',A,B,C,D)
      poly('#75414a',D,C,G,E)
      poly('#452c40',D,C,G)
      poly('#b86a50',D,G,E)
      const light=rand(i+5)
      poly(light>.54?'#df8b56':'#924b45',A,M,D)
      poly(light>.63?'#7b4345':'#bd714e',M,B,C)
      poly(hp>hq?'#e99e5d':'#ae6047',D,M,C)
      poly(light>.46?'#743d40':'#472e3c',A,B,M)
      if(distance<58){
        for(let t=0;t<(distance<30?15:6);t++){
          const k=i*31+t,l=5.25+rand(k)*1.75,d=a+rand(k+66)*3
          const h=.13+rand(k+14)*.78
          poly(['#6c383d','#a4512d','#faac48','#ffe182'][t%4],point(d,l),point(d,l+.17),point(d,l-.19,h))
          if(t%5===0){
            for(let j=0;j<4;j++){
              let r=.11+rand(k+j)*.28
              let [px,py]=point(d,l+(j-2)*.19,r)
              let size=F*r/(d-z+8)
              oval(j%2?'#2c2632':'#563437',px,py,size,size*1.27)
              oval('#93512c',px-size*.16,py-size*.72,size*.81,size*.56)
              oval('#d49040',px-size*.31,py-size*.98,size*.57,size*.31)
            }
            
          }
        }
      }
      if(i%3===0){
        poly('#322035',p(-5.92),p(-5.72),p(-5.72,1),p(-5.92,1))
        poly('#fff0bd',p(-5.92,.82),p(-5.72,.82),p(-5.72,1),p(-5.92,1))
        if(sunLeft && distance>2)poly('#27183565',p(-5.7),p(-5.9),point(a-1.6,-3.2),point(a-1.6,-2.9))
      }
      poly('#48384a',p(-5.85,.46),q(-5.85,.46),q(-5.85,.76),p(-5.85,.76))
      poly('#ffe6a5',p(-5.85,.76),q(-5.85,.76),q(-5.85,.83),p(-5.85,.83))
      if(i%13===6 || i%17===9){
        const l=i%13===6?-6.3:6.2,h=6.5+rand(i)*3.4
        if(l<0 && sunLeft && distance>6.5)poly('#20172c70',p(l),p(l+.39),point(a-6,5.1),point(a-6,4.35))
        palm(a,l,h,i)
      }
      if(i%12===4){
        const pole=(l,h)=>point(a,6.2+l,h)
        poly('#332236',pole(-.115,0),pole(.115,0),pole(.085,8),pole(-.085,8))
        poly('#362235',pole(-1.1,7.4),pole(1.1,7.4),pole(1.1,7.55),pole(-1.1,7.55))
        for(const side of [-.91,.91]){
          c.strokeStyle='#301c32';c.lineWidth=1;c.beginPath()
          for(let t=0;t<=16;t++){
            const u=t/16
            c.lineTo(...point(a+36*u,6.2+side,7.6-4*u*(1-u)))
          }
          c.stroke()
        }
      }
    }
    c.globalAlpha=1
    const sx=W*cfg.sun
    const light=c.createRadialGradient(sx,horizon-H*.087,0,sx,horizon-H*.087,H*.52)
    light.addColorStop(0,'#ffdc90a8');light.addColorStop(1,'#ff9d3800')
    c.globalCompositeOperation='screen';rect(light,0,0,W,H);c.globalCompositeOperation='source-over'
  }
  function clouds(){
    const haze=gradient(horizon-H*.066,horizon+H*.18,'#ffcb9400','#ffd298bb','#ffd9a600')
    rect(haze,0,horizon-H*.066,W,H*.25)
    for(let i=Math.floor(z/32)+19;i>=Math.floor(z/32)-1;i--){
      const d=i*32-z+44
      if(d<12)continue
      const k=F/d
      c.globalAlpha=min(1,(650-d)/250)*min(1,(d-12)/32)
      const count=Math.min(9,Math.ceil(W*.52/k/86)+2)
      for(let j=Math.round(camera/86)-count;j<=Math.round(camera/86)+count;j++){
        const n=i*47+j, cx=W/2-F*look*.096+(j*86+rand(n)*62-camera)*k
        const cy=horizon+(y-32*rand(n+90))*k
        const w=(96+rand(n+32)*98)*k
        if(cx<-w*.5||cx>W+w*.5||cy>H+w*.32)continue
        c.drawImage(air.clouds[Math.floor(rand(n+17)*air.clouds.length)],cx-w*.5,cy-w*.32,w,w*.52)
      }
    }
    c.globalAlpha=1
  }
  function vehicle(){
    c.save();c.translate(W/2+clamp((x-camera)*F/8,-W*.19,W*.19),H*(fly?.63:.731))
    let s=min(W,H*1.65)*cfg.scale/200
    c.scale(s,s)
    if(!fly){
      oval('#0b0c1dd9',0,52,107,16)
      oval('#100f20a8',0,49,92,10)
    }
    if(fly){
      c.shadowColor='#261439de'
      c.shadowBlur=2.5
      c.shadowOffsetY=1.5
    }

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
    if(world)world(c,{x,y,z,bank,camera,look,orbit},show)
    else {
    air.sky(c,W,H,horizon)
    fly?clouds():coast()
    if(show)vehicle()
    air.finish(c,W,H)
    }
    const pad=min(32,W*.05)
    c.save();c.fillStyle='#fff8df';c.shadowColor='#24152e';c.shadowBlur=6
    c.font='bold 12px sans-serif';c.fillStyle='#ffdb9a';c.fillText(fly?'02    /    CLOUDLINE':'01    /    PACIFIC',pad,32);c.fillStyle='#fff8df'
    c.font='bold '+min(23,W/22)+'px sans-serif'
    c.fillText(cfg.title.toUpperCase(),pad,61)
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
  return {key,tick,state,draw,turnView,renderer:world?'webgl2':'canvas'}
}
if(typeof module!=='undefined')module.exports={createGame}
