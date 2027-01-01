// Hand-inked profiles, articulated in a 900 × 520 ring.
const Boxing = (() => {
  const ink='#0c0d1a', paper='#fff2cd'
  const red=['#ff402c','#99162b','#4a1022','#ffae62','#f49b66','#b44b39','#662835','#191428']
  const blue=['#29cbef','#1662ac','#162757','#bcffff','#cd7951','#863539','#492039','#13112a']
  const mix=(a,b,u)=>a+(b-a)*u
  const smooth=u=>Math.min(1,Math.max(0,u))**2*(3-2*Math.min(1,Math.max(0,u)))
  function arena(){
    const bg=document.createElement('canvas')
    bg.width=900;bg.height=520
    const c=bg.getContext('2d')
    const glow=c.createRadialGradient(470,190,20,470,190,540)
    glow.addColorStop(0,'#45627a');glow.addColorStop(.55,'#222744');glow.addColorStop(1,'#090c20')
    c.fillStyle=glow;c.fillRect(0,0,900,520)
    let seed=371
    const rand=()=>((seed=seed*16807%2147483647)/2147483647)
    for(const side of [-1,1]){
      c.save();c.translate(450,0);c.scale(side,1)
      c.fillStyle='#0d1126';c.fillRect(55,0,395,55)
      for(let i=0;i<7;i++){
        const x=79+i*59
        c.fillStyle='#3e5077';c.fillRect(x,0,2,55)
        c.shadowBlur=24;c.shadowColor=side<0?'#ff965d':'#96fbff'
        c.fillStyle=side<0?'#fff0cb':'#d9ffff'
        c.fillRect(x+5,18,40,12);c.fillRect(x+5,35,40,5)
        c.shadowBlur=0
        c.fillStyle=side<0?'#ff934614':'#68dafa14'
        c.fill(new Path2D('M'+x+' 43 l48 0 -95 337 -228 0Z'))
      }
      c.restore()
    }
    for(let i=0;i<820;i++){
      const x=rand()*900,y=rand()*230+240
      c.fillStyle=y>325?'#11142a':'#20223b';c.beginPath();c.arc(x,y,6+rand()*9,0,7);c.fill()
      c.fillStyle=x<450?'#ff8b6a88':'#77dfff88';c.fillRect(x,y-6,rand()*4,2)
    }
    for(const [y,color] of [[282,'#c9464d'],[373,'#c4d3df'],[464,'#378cd0']]){
      c.fillStyle='#0b1025';c.fillRect(0,y,900,15);c.fillStyle=color;c.fillRect(0,y,900,8)
      c.fillStyle='#ffffff65';c.fillRect(0,y,900,2)
    }
    for(let i=0;i<560;i++){
      c.fillStyle='#fff9d934';c.fillRect(rand()*900,rand()*500,rand()*3,1)
    }
    return bg
  }
  const backdrop=arena()
  function draw(canvas,{t,kind,result,fx,length,reduced}){
    const c=canvas.getContext('2d')
    c.lineJoin='round';c.lineCap='round'
    const hold=[72,34,0][result], hit=result===0, guard=result===1
    const attack=smooth((t-225)/150), recover=smooth((t-375-hold)/262)
    const load=smooth(t/225)*(1-attack)
    const drive=attack*(1-recover)
    const recoil=smooth((t-375-hold)/75)*(1-smooth((t-525)/210))
    const slip=smooth((t-160)/177)*(1-smooth((t-448)/233))
    const impact=(hit?1:guard ? .26:0)*recoil
    // Contact positions are authored separately for a raised guard and the chin.
    function hand(ms){
      const a=smooth((ms-225)/150), w=smooth(ms/225)*(1-a)
      const back=smooth((ms-375-hold)/262), u=a*(1-back)
      const arc=4*u*(1-u)*(1-back)
      return [321-[8,43,15][kind]*w+((guard?497:kind===2?579:567)-321)*u+
              [0,12,65][kind]*arc,
              233+[4,28,110][kind]*w+([162,175,216][kind]-233)*u+
              [0,-62,80][kind]*arc+back*(1-back)*110]
    }
    const [x,y]=hand(t)
    const path=(shape,color,line=0,stroke=ink)=>{
      const p=new Path2D(shape)
      if(color){c.fillStyle=color;c.fill(p)}
      if(line){c.strokeStyle=stroke;c.lineWidth=line;c.stroke(p)}
    }
    function local(x,y,angle,paint){
      c.save();c.translate(x,y);c.rotate(angle);paint();c.restore()
    }
    function glove(x,y,angle,p,size=1){
      const [light,mid,dark,shine]=p
      local(x,y,angle,()=>{
        c.scale(size,size)
        path('M-79 -32L-25 -38L-21 34L-76 32Z',paper,6)
        path('M-78 11L-45 16L-70 19L-43 24L-74 29Z','#a38a90')
        path('M-56 -37Q-37 -39 -22 -49Q-4 -57 28 -49Q54 -43 56 -14L54 12Q51 34 29 39Q14 59 -12 54L-56 36Z',dark,7)
        path('M-50 -32L-13 -43Q36 -56 49 -24Q57 6 36 24L-5 27L-25 13L-48 20Z',mid)
        path('M-31 -32Q-2 -55 31 -43Q53 -37 49 -5L31 11L-3 9L-14 -6L-33 2Z',light)
        path('M-22 -32Q14 -52 37 -34L15 -36L-2 -27L6 -35Z M39 -28L46 -19L44 -8Z',shine)
        path('M-25 12Q-1 35 23 24L36 19Q28 52 -4 49L-22 37L-9 38L5 35Z',mid,3)
        path('M-48 -30L-31 -33L-28 38L-48 31Z',light)
        path('M-43 -23L-34 -25L-34 8L-43 14Z',dark)
      })
    }
    function head(x,y,tilt,p){
      const [,,,rim,skin,shadow,low,hair]=p
      local(x,y,tilt,()=>{
        path('M-66 38L-40 -40L12 -70L53 -50L57 -16L51 -3L66 15L54 19L52 35L40 57L13 63L-14 48L-24 74L-76 63Z',shadow,7)
        path('M-9 -19L28 -57L52 -43L52 -17L42 -4L60 12L48 14L42 30L17 29L43 37L37 49L16 56L-8 29L3 9L-14 19Z',skin)
        path('M-20 14L-6 32L19 62L-4 57L-32 43L-57 61Z M22 11L38 3L34 15L13 22Z',low)
        path('M12 -14L47 -8L39 0L24 -2Z',paper,2)
        path('M31 -9L41 -9L39 -1L33 -2Z M3 -29L50 -15L45 -8L19 -14Z M24 27L52 24L46 29L36 29Z M53 10L46 16L41 14Z',ink)
        path('M4 8L18 2M1 14L12 9M24 40L29 43M19 41L23 44',null,2,shadow)
        path(p===red?'M-53 34L-77 7L-67 7L-91 -27L-69 -23L-85 -67L-49 -56L-50 -87L-19 -71L-1 -96L16 -75L48 -84L43 -68L72 -63L54 -44L61 -33L28 -43L31 -28L1 -38L-17 1L-29 -7Z':'M-60 26L-77 -22L-70 -58L-58 -60L-52 -80L-26 -85L-16 -93L8 -84L20 -89L36 -76L55 -74L62 -54L51 -38L13 -48L-10 -30L-18 -1L-29 -9Z',hair,6)
        path(p===red?'M-74 -56L-30 -41L-42 -74L-9 -53L2 -83L6 -55L37 -75L23 -53L47 -62L38 -52L-5 -45L-34 -23Z':'M-65 -43L-37 -66L-50 -60L-26 -80L-13 -77L10 -80L36 -67L-6 -64L-24 -53L-16 -67Z',p===red?'#613040':'#3a4166')
        path('M-37 -3Q-58 -19 -54 6Q-47 29 -28 18L-32 8L-42 10L-44 1Z',skin,4)
        path('M-60 -52L-47 -62L-23 -73L-47 -68Z M-55 -2L-57 12L-51 16Z',rim)
      })
    }
    // Two linked limb segments. The elbow bends toward the ribs on recovery.
    function arm(sx,sy,tx,ty,p,bend,fore=false){
      const dx=tx-sx,dy=ty-sy,d=Math.hypot(dx,dy)||1
      const h=Math.sqrt(Math.max(0,143**2-d*d/4))*bend
      let ex=(tx+sx)/2-dy/d*h,ey=(ty+sy)/2+dx/d*h
      if(fore && kind===1){
        const swing=smooth((t-165)/137)*(1-smooth((t-425)/174))
        ey=mix(ey,sy-12,swing)
        ex=mix(ex,sx+116,swing)
      }
      if(fore && kind===2){
        const twist=smooth((t-140)/146)*(1-smooth((t-405)/182))
        ey=mix(ey,ty+101,twist)
        ex=mix(ex,tx-95,twist)
      }
      function segment(ax,ay,bx,by,upper){
        local(ax,ay,Math.atan2(by-ay,bx-ax),()=>{
          c.scale(Math.hypot(bx-ax,by-ay)/140,upper?1:.8)
          path('M-16 -38Q20 -57 68 -36Q93 -39 142 -25Q171 -2 150 26L112 30Q56 56 9 39Q-55 29 -16 -38Z',p[5],6)
          path('M-17 -29Q12 -51 61 -30L43 -20Q85 -39 132 -20L111 -8L128 -10L77 7L50 2L12 20L-26 5Z',p[4])
          path('M-7 28L44 28L86 14L72 25L139 9L145 21L113 24Q53 48 -7 28Z',p[6])
          path('M-18 -22Q5 -47 43 -32L13 -30Z',p[3])
        })
      }
      segment(sx,sy,ex,ey,true);segment(ex,ey,tx,ty,false)
      return Math.atan2(ty-ey,tx-ex)
    }
    function body(a,b,rot,p){
    local(a,b,rot,()=>path('M-146 186L45 190L80 405L-239 405Z',p[7],7))
      local(a,b,rot,()=>{
        path('M-54 -22L0 -43L67 -35L100 -5L87 69L48 140L53 247L-155 248L-126 132L-138 49L-110 8Z',p[6],8)
        path('M-116 42L-56 -14L15 -35L61 -30L94 -4L79 56L46 82L-9 75L29 92L5 108L-58 93L-101 76Z',p[5])
        path('M-80 14L-29 -17L16 -28L-1 0L54 -21L85 0L68 16L9 29L-13 17Z M2 41L78 28L67 56L43 71L-8 63Z',p[4])
        path('M-134 51L-109 27Q-69 124 56 102L45 210L-151 209L-117 128Z',p[7],5)
        path('M-117 68L-44 127L8 122L-61 145L-34 168L-103 134L-86 161L-122 147Z',p[2])
        path('M-137 164L41 176L46 215L-151 207Z',p[1],6)
        path('M-135 169L39 181L39 192L-139 181Z',p[0])
        path('M-111 188L-38 193L-52 212L-123 206Z',paper)
      })
    }
    c.drawImage(backdrop,0,0)
    c.save()
    const duck=result===2?slip:0
    const foe=682+impact*65+duck*98, fy=161-impact*25+duck*30
    c.translate(foe,fy);c.scale(-1,1)
    const block=guard?smooth((t-130)/190)*(1-smooth((t-465)/220)):0
    const guardX=mix(60,foe-553,block), guardY=mix(99+50*drive,12,block)
    const offAngle=arm(5,97,78,181,blue,.68)
    glove(78,181,offAngle,blue,.87)
    body(-41,85,-.07+impact*.17,blue)
    path('M-62 13L-10 37L-26 102L-103 83Z',blue[6])
    head(0,0,.14-impact*.48,blue)
    const ga=arm(-66,105,guardX,guardY,blue,.94)
    glove(guardX,guardY,ga,blue)
    c.restore()
    const ax=210+drive*84-load*20,ay=158+load*[5,17,56][kind]-drive*7
    const far=arm(ax+5,ay+95,ax+79,ay+91,red,.95)
    body(ax-57,ay+92,.08+drive*.17,red)
    path(`M${ax-54} ${ay+15}l44 26 -5 53 -93 -12Z`,red[6])
    glove(ax+79,ay+91,far,red,.86)
    head(ax,ay,.18+.13*load-.1*drive,red)
    const sx=ax-34+drive*52,sy=ay+103-drive*41
    const angle=arm(sx,sy,x,y,red,1-drive*[.6,.94,.5][kind],true)
    const sweep=MotionFX.smear({time:t,peak:300,duration:48,strength:length*1.37,
      contact:375,reduced:reduced||!fx,sample:hand})
    if(sweep.length){
      const normals=sweep.map((s,i)=>{
        const [a,b]=sweep[Math.max(0,i-1)].point
        const [u,v]=sweep[Math.min(sweep.length-1,i+1)].point
        return Math.atan2(v-b,u-a)
      })
      for(const [off,w,color] of [[0,47,ink],[0,41,red[1]],[-10,29,red[0]],[-28,5,red[3]],[55,3,red[0]],[-57,2,paper]]){
        const edge=sign=>sweep.map(({point:[a,b],width:u},i)=>{
          const angle=normals[i], q=off+(sign*w*Math.sqrt(u))
          return [a-Math.sin(angle)*q,b+Math.cos(angle)*q]
        })
        path('M'+[...edge(1),...edge(-1).reverse()].join('L')+'Z',color)
      }
    }
    glove(x,y,angle,red)
    if(hit&&!reduced&&t>=375&&t<451){
      const age=(t-375)/76
      local(x+51,y,0,()=>{
        c.globalAlpha=1-age
        for(let i=0;i<18;i++){
          const a=i*2.4, l=30+(i%4)*15+age*54
          local(0,0,a,()=>path('M'+l+' -3l'+(i%3===0?63:19)+' -5 -17 6Z',i%2?paper:'#ffac59'))
        }
        path('M-34 -20L-6 -9L5 -54L8 -9L37 -25L12 3L34 28L3 12L-10 39L-9 5L-43 9L-15 -2Z',paper)
      })
    }
  }
  return {draw}
})()
