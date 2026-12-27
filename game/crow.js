// Crowflight. Coordinates are relative to the river, with forward along +Z.
function gateAt(i){
  return {x:10*Math.sin(i*1.81),y:14+4*Math.sin(i*1.17),z:36+i*58,r:4.2}
}

function crowMesh(paint){
  const data=[], ink=0x111423,blue=parseInt(paint.slice(1),16)
  function face(color,kind,a,b,c,d){
    const rgb=[color>>16,(color>>8)&255,color&255].map(x=>x/255)
    for(const v of d?[a,b,c,a,c,d]:[a,b,c]) data.push(...v,...rgb,kind+(v.thickness||0))
  }
  function oval(x,y,z,w,h,l,col){
    let prev
    for(let i=0;i<=8;i++){
      const f=Math.PI*(i/8-.5), row=[]
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6
        row.push([x+w*Math.cos(a)*Math.cos(f),y+h*Math.sin(a)*Math.cos(f),z+l*Math.sin(f)])
      }
      if(prev)for(let j=0;j<12;j++){
        const k=(j+1)%12
        face(col,10,prev[j],row[j],row[k],prev[k])
      }
      prev=row
    }
  }
  // A central ridge on each feather catches the low light independently.
  function plume(x,y,z,u,v,w,width,col,kind){
    const dx=u-x,dz=w-z,l=Math.hypot(dx,dz)
    const p=(t,s)=>{
      const point=[x+t*dx+s*dz/l*width,y+(v-y)*t+(s===0?.014:0),z+t*dz-s*dx/l*width]
      point.thickness=.08+(s===0?.82:.24)*(1-t)
      return point
    }
    for(const s of [-1,1]){
      face(col,kind,p(0,0),p(.29,s),p(.83,s*.65),p(.76,0))
      face(s<0?ink:col,kind,p(.76,0),p(.83,s*.65),p(1,0))
    }
  }
  for(let j=-5;j<=5;j++){
    const a=.103*j
    plume(j*.008,0,-.16,.36*Math.sin(a),-.026,-.21-.38*Math.cos(a),.032,j%2?ink:blue,12)
  }
  for(const s of [-1,1]){
    // Shoulder, elbow and wrist. The vertex shader bends primary feathers after the arm.
    face(blue,11,[.04*s,.03,.19],[.42*s,.085,.17],[.63*s,.11,.21],[.55*s,.08,-.125])
    face(ink,11,[.04*s,.03,.19],[.55*s,.08,-.125],[.13*s,0,-.22],[.04*s,.01,-.14])
    for(let j=0;j<12;j++){
      const t=j/11
      plume(s*(.05+.51*t),.045+.052*t,.135,s*(.1+.62*t),-.025+.076*t,
        -.244+.065*t,.055,j%3===0?blue:0x1b2037,11)
    }
    for(let j=0;j<9;j++){
      const t=j/8
      plume(s*(.45+.12*t),.095,.075+.082*t,s*(.69+.34*Math.sin(t*1.96)),.026+.117*t,
        -.191+.437*t,.055,j%2?0x171c32:blue,11)
    }
    for(let j=0;j<10;j++){
      const t=j/10
      plume(s*(.065+.49*t),.072+.058*t,.166,s*(.13+.51*t),.049+.048*t,-.077,.051,blue,11)
    }
  }
  oval(0,0,-.027,.112,.123,.335,ink)
  oval(0,.047,.084,.108,.107,.211,blue)
  oval(0,.095,.291,.105,.109,.137,ink)
  for(const s of [-1,1]){
    oval(s*.09,.121,.339,.022,.021,.019,0x060810)
    oval(s*.102,.131,.343,.006,.005,.005,0xb7c5cb)
    face(0x101622,10,[0,.156,.379],[s*.059,.096,.362],[0,.059,.56],[0,.123,.489])
    face(0x303148,10,[s*.059,.096,.362],[0,.035,.385],[0,.059,.56])
  }
  return new Float32Array(data)
}

// Each five-metre strip meets y=-17 at 80% of the first bank segment.
function bankRadius(seed,z,side){
  const r=Math.sin((z+side)*92.81+seed)*24368.34
  return 24+Math.sin(z*.044+side)*5+(r-Math.floor(r))*2
}
function shoreline(seed,chunk){
  const start=chunk*100-50, edges=new Float32Array(95*2)
  for(let i=0;i<95;i++){
    edges[2*i]=bankRadius(seed,start+i*5,-1)+.6
    edges[2*i+1]=bankRadius(seed,start+i*5,1)+.6
  }
  return edges
}

const shallowsShader=`
  uniform vec2 banks[95];
  uniform float bankStart,waterTime,caustics;
  // Animated cell boundaries approximate light focused by intersecting waves.
  float lightWeb(vec2 bed,float t,float distanceToEye){
    vec2 q=bed*.61;
    q+=.23*sin(q.yx*1.7+vec2(t,-.71*t))+.10*sin(q.yx*3.4-t*.8);
    vec2 cell=floor(q), f=fract(q);
    float first=5.,second=5.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 k=vec2(i,j);
      vec2 phase=6.283*fract((cell+k)*mat2(.319,.693,.717,.123));
      vec2 delta=k+.5+.32*sin(phase+vec2(t*.68,-t*.52))-f;
      float d=dot(delta,delta);
      second=min(second,max(first,d));
      first=min(first,d);
    }
    float gap=sqrt(second)-sqrt(first);
    // Broaden the line as the projected cell shrinks and fade subpixel detail.
    float farMix=smoothstep(22.,68.,distanceToEye);
    float web=exp(-gap*mix(13.,5.,farMix))+.31*exp(-gap*4.);
    return web*(1.-.76*farMix)*(1.-smoothstep(54.,92.,distanceToEye));
  }
  vec3 riverColor(vec3 water,vec3 p,vec3 ray,float d,float wave){
    if(d>145.)return water;
    float row=(p.z-bankStart)*.2;
    if(row<0. || row>=94.)return water;
    int i=int(row);
    vec2 b=mix(banks[i],banks[i+1],fract(row));
    float inset=(p.x<0.?b.x:b.y)-abs(p.x);
    if(inset<=0. || inset>=10.)return water;
    float depth=inset*(.26+.07*noise3(p*.41));
    float visible=(1.-smoothstep(.5,2.55,depth))*(1.-smoothstep(55.,145.,d))
      *smoothstep(.035,.34,-ray.y);
    vec2 bed=p.xz+refract(ray,vec3(0,1,0),.75).xz*depth+vec2(.17,.39)*(wave-.5);
    float grit=noise3(vec3(bed*2.,.6));
    vec3 sand=mix(vec3(.58,.48,.31),vec3(.11,.45,.45),smoothstep(.0,1.65,depth));
    sand*=.78+.42*grit;
    if(caustics>.5){
      float focus=lightWeb(bed-light.xz*depth,waterTime,d);
      sand+=vec3(1.,.93,.60)*focus*(.32+.32*grit)*smoothstep(.02,.48,depth);
    }
    return mix(water,sand,visible*.69);
  }
`

function riverValley(seed,chunk,density,detail=false){
  const {sin,cos,PI,floor}=Math, data=[]
  const rand=n=>{const f=sin(n*92.81+seed)*24368.34;return f-floor(f)}
  function tri(a,b,c,col,k=6){
    for(const p of [a,b,c])data.push(...p,(col>>16)/255,((col>>8)&255)/255,(col&255)/255,k)
  }
  function quad(a,b,c,d,col,k){tri(a,b,c,col,k);tri(a,c,d,col,k)}
  function cone(x,y,z,r,h,col){
    const point=t=>[x+r*cos(t),y,z+r*sin(t)]
    for(let j=0;j<6;j++)tri(point(j*PI/3),point((j+1)*PI/3),[x,y+h,z],col)
  }
  const start=chunk*100-50
  for(let t=start;t<start+470;t+=5){
    for(const s of [-1,1]){
      const bank=v=>bankRadius(seed,v,s)
      const profile=v=>{
        const b=bank(v)
        return [[b-1,-19],[b+1,-16.5],[b+6,-14],[b+18,-11+rand(v)*7],
                [b+28,7+sin(v*.067)*10+rand(v+s)*11],[b+61,26+sin(v*.04)*22+rand(v)*9],
                [b+103,54+sin(v*.026+s)*30+rand(v)*11]].map(([x,y])=>[x*s,y,v])
      }
      const a=profile(t),b=profile(t+5)
      for(let i=0;i<6;i++)quad(a[i],b[i],b[i+1],a[i+1],
        [0xddac6d,0x91a258,0x496b46,0x455355,0x805a48,0x5b4954][i],detail&&i>=3?14:6)
      if(detail && rand(t*41+s*125)>.68){
        const key=t*31+s*53
        const w=.65+rand(key)*3.1, z=t+rand(key+7)*4
        const x=s*(bank(t)+rand(key+4)*3-1.45)
        outcrop(tri,x,-17.25,z,w,w*(.7+rand(key+6)*.64),key,0x756057)
        if(w>2.1)outcrop(tri,x-s*w*.65,-17.1,z+w,w*.49,w*.6,key+4,0x59474c)
      }
      for(let j=0;j<density*3;j++){
        const k=t*73+j*13+s,x=bank(t)+3+rand(k)*14,z=t+rand(k+2)*5
        const y=-17+(x-bank(t))*.26,h=4+rand(k+4)*11
        cone(x*s,y,z,.39,h*.74,0x512e26)
        const color=rand(k+9)<.12?0xe58c32:rand(k+3)<.5?0x22514a:0x163a38
        for(let m=0;m<3;m++)cone(x*s,y+h*(.19+m*.21),z,(.21-m*.037)*h,h*.49,color)
      }
    }
  }
  for(let i=Math.max(0,Math.ceil((start-36)/58));i<=(start+465-36)/58;i++){
    const {x,y,z,r}=gateAt(i)
    const p=(j,radius)=>[x+radius*cos(j*PI/32),y-17+radius*sin(j*PI/32),z]
    for(let j=0;j<64;j++){
      quad(p(j,r),p(j+1,r),p(j+1,r+.12),p(j,r+.12),0xffdb65,13)
      if(detail)quad(p(j,r+.12),p(j+1,r+.12),p(j+1,r+.20),p(j,r+.20),0x9c4a16,15)
      if(j%4===0)tri(p(j-.45,r+.23),p(j+.45,r+.23),p(j,r+.53),0xfff4be,13)
    }
  }
  return new Float32Array(data)
}

function createGame(canvas,cfg){
  const ctx=canvas.getContext('2d'), options=cfg.animal
  const world=typeof createWorld==='function'?createWorld(cfg):null
  const held=new Set(), clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
  let elapsed=0
  let x,y,z,v,bank,look,orbit,phase,beats,power,score,eyes,vertical,flash
  function reset(){
    elapsed=0
    x=z=bank=look=orbit=phase=beats=power=score=vertical=flash=0
    y=15;v=options.cruise;eyes=options.view==='eyes';held.clear()
  }
  reset()
  const state=()=>({x,y,z,v,bank,score,beats,eyes,phase})
  const turnView=a=>{orbit=clamp(a,-1.05,1.05)}
  function key(k,on){
    if(!on){held.delete(k);return}
    if(k==='r'){reset();return}
    if(k==='c')turnView(0)
    if(k==='v'&&!held.has(k))eyes=!eyes
    held.add(k)
  }
  function tick(dt){
    elapsed+=dt
    const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
    turnView(orbit+axis('e','q')*dt*1.6)
    bank+=(axis('ArrowRight','ArrowLeft')-bank)*(1-Math.exp(-5*dt))
    look+=(bank-look)*(1-Math.exp(-3*dt))
    const pitch=axis('ArrowUp','ArrowDown')
    const flap=held.has('f')||held.has(' ')||pitch>0
    power+=(Number(flap)-power)*(1-Math.exp(-9*dt))
    phase+=dt*options.wingHz*power
    beats=Math.floor(phase)
    vertical+=(pitch*6+power*options.lift-.58-vertical)*(1-Math.exp(-4*dt))
    v+=(options.cruise+4*power+8*Math.max(0,-pitch)-pitch*2-v)*(1-Math.exp(-2*dt))
    y=clamp(y+vertical*dt,3,43)
    x=clamp(x+bank*dt*v*.83,-15,15)
    const gate=gateAt(Math.max(0,Math.floor((z-36)/58)+1))
    z+=dt*v
    flash=Math.max(0,flash-dt)
    if(z>=gate.z && Math.hypot(x-gate.x,y-gate.y)<gate.r){score++;flash=.8}
  }
  function draw(show=true,waterTime=elapsed){
    const w=canvas.width,h=canvas.height
    if(world)world(ctx,{...state(),camera:x,look,orbit,power,vertical,waterTime},show)
    else{
      const bg=ctx.createLinearGradient(0,0,0,h)
      bg.addColorStop(0,'#82acc2');bg.addColorStop(.49,'#fee2ac');bg.addColorStop(1,'#244852')
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
      for(let i=0;i<12;i++){
        const d=10+(i*58-z%58+58)%696,k=w/d
        ctx.strokeStyle='#ffdf80';ctx.lineWidth=2;ctx.beginPath()
        ctx.arc(w/2-x*k,.45*h+(y-14)*k,4*k,0,2*Math.PI);ctx.stroke()
      }
      if(show&&!eyes){
        ctx.save();ctx.translate(w/2,h*.65);ctx.rotate(bank*options.roll)
        const k=Math.min(w,h*1.65)*cfg.scale/2
        ctx.scale(k,k);ctx.fillStyle='#182238'
        for(const s of [-1,1]){
          ctx.beginPath();ctx.moveTo(0,-.12);ctx.lineTo(s,-.18-Math.sin(phase*6.28)*power*.32)
          ctx.lineTo(s*.65,.06);ctx.lineTo(0,.15);ctx.fill()
        }
        ctx.beginPath();ctx.ellipse(0,0,.105,.29,0,0,Math.PI*2);ctx.fill();ctx.restore()
      }
    }
    ctx.save()
    ctx.fillStyle='#fff3d2';ctx.shadowColor='#091e2c';ctx.shadowBlur=5
    ctx.font='bold 19px sans-serif';ctx.fillText(cfg.title.toUpperCase(),18,32)
    ctx.font='bold 12px monospace';ctx.fillText(eyes?'EYE VIEW':'CHASE CAM',18,53)
    ctx.textAlign='right';ctx.fillText('RINGS  '+score, w-18,30)
    ctx.fillText(Math.round(v*3.6)+' km/h   '+Math.round(y)+' m',w-18,51)
    if(flash){ctx.textAlign='center';ctx.font='bold 23px sans-serif';ctx.fillText('+1',w/2,h*.29)}
    ctx.restore()
  }
  return {state,reset,key,tick,draw,turnView,renderer:world?'webgl2':'canvas'}
}
if(typeof module!=='undefined')module.exports={createGame}

function mountTuning(config,game){
  const box=document.createElement('details')
  box.style.cssText='position:fixed;right:14px;top:68px;color:#fff4d7;background:#0e2736df;border-radius:13px;padding:10px;max-height:55vh;overflow:auto'
  box.innerHTML='<summary style="cursor:pointer">비행 설정</summary>'
  document.body.append(box)
  const options=config.animal
  for(const [id,name,a,b,step] of [
    ['cruise','활공 속도 (m/s)',10,26,1],['wingHz','날갯짓 (Hz)',1,4,.1],
    ['lift','상승 속도 (m/s)',3,10,.5],['roll','선회 기울기 (rad)',.15,.85,.05],
    ['trees','숲 밀도',0,2,1]]){
    const row=document.createElement('label')
    row.style.cssText='display:grid;grid-template-columns:1fr auto;gap:5px;margin:12px 0'
    row.innerHTML=name+'<output></output><input style="grid-column:span 2" type="range">'
    const knob=row.querySelector('input'),output=row.querySelector('output')
    Object.assign(knob,{id,min:a,max:b,step,value:options[id]})
    output.value=knob.value
    knob.oninput=()=>{options[id]=Number(knob.value);output.value=knob.value}
    box.append(row)
  }
  const note=document.createElement('p')
  note.textContent='◉ 시점 전환 · 황금 고리 통과 +1'
  box.append(note)
  const save=document.createElement('button')
  save.style.cssText='width:100%;max-width:none;font-size:13px'
  save.textContent='현재 설정 저장 (.json)'
  save.onclick=()=>{
    const spec={...config.sourceSpec,animal:{...options,view:game.state().eyes?'eyes':'chase'}}
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(spec,null,2)],{type:'application/json'}))
    a.download='crowflight.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  box.append(save)
}
