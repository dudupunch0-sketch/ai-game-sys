// Textured maze with a mirrored pass under the translucent deck.
function makeRenderer(canvas) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true})
  const {sin,cos,PI}=Math
  const surface=n=>Object.assign(document.createElement('canvas'),{width:n,height:n})
  const chart=surface(1024)
  function map(s) {
    const c=chart.getContext('2d'), k=1000/s.grid.length
    c.setTransform(k,0,0,-k,12,1012)
    c.fillStyle='#0a0e24';c.fillRect(-1,-1,18,18)
    function dot(x,z,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,PI*2);c.fill()
    }
    s.grid.forEach((row,z)=>[...row].forEach((v,x)=>{
      if(v!=='#')return
      for(const [y,col] of [[0,'#373177'],[.09,'#846de6'],[.14,'#5645ad']]){
        c.fillStyle=col;c.beginPath();c.roundRect(x+.01,z+y,.98,.88,.14);c.fill()
      }
    }))
    for(const i of s.items)dot(i.x,i.z,i.power?.24:.087,i.power?'#74fff6':'#ffda97')
    for(const i of s.portals){
      dot(i.x,i.z,.45,'#fe78f6');dot(i.x,i.z,.33,'#531060')
    }
    for(const e of [...s.enemies,s.player]){
      const hero=e===s.player
      if(e.rest>s.time)continue
      c.save();c.translate(e.x,e.z)
      if(hero)c.rotate(-e.yaw)
      const col=hero?'#ffca41':s.power>0?'#6fdafa':e.color
      if(hero){
        c.fillStyle='#fff';c.beginPath();c.moveTo(-.19,.46);c.lineTo(0,.67);c.lineTo(.19,.46);c.fill()
      }
      for(const d of [-1,1])dot(d*.27,.28,.155,col)
      dot(0,0,.4,col)
      for(const d of [-1,1]){
        dot(d*.15,.04,.105,'white');dot(d*.15,.06,.064,'#10132a')
        dot(d*.24,-.105,.05,'#fe8f98')
      }
      dot(0,-.114,.046,'#251637');c.restore()
    }
    return chart
  }
  if(!gl)return s=>{
    const c=canvas.getContext('2d'),n=Math.min(canvas.width,canvas.height)
    c.fillStyle='#08091a';c.fillRect(0,0,canvas.width,canvas.height)
    c.drawImage(map(s),(canvas.width-n)/2,(canvas.height-n)/2,n,n)
  }
  const program=gl.createProgram()
  function shader(kind,src){
    const sh=gl.createShader(kind)
    gl.shaderSource(sh,src);gl.compileShader(sh)
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
    gl.attachShader(program,sh)
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 pos; attribute vec2 uv;
    uniform vec3 eye; uniform vec4 rot;
    uniform vec2 lens; uniform float pass;
    varying vec2 tex; varying float depth;
    void main(){
      tex=uv;
      vec3 q=vec3(pos.x,pos.y*pass,pos.z)-eye;
      float z=dot(q.xz,rot.xy);
      depth=q.y*rot.z+z*rot.w;
      gl_Position=vec4(dot(q.xz,vec2(rot.y,-rot.x))*lens.x,
          (q.y*rot.w-z*rot.z)*lens.y,depth*1.001-.046,depth);
      if(pass==0.){ gl_Position=vec4(pos,1.);depth=0.; }
    }`)
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    uniform sampler2D image;
    uniform vec2 size;
    uniform float pass,deck,boost;
    varying vec2 tex; varying float depth;
    void main(){
      vec4 c=texture2D(image,tex);
      if(c.a<.01)discard;
      vec2 p=gl_FragCoord.xy/size-.5;
      float r=dot(p,p);
      vec3 fog=mix(vec3(.125,.092,.244),vec3(.015,.22,.27),boost);
      vec3 rgb=mix(fog,c.rgb,exp(-.105*max(depth-1.,0.)));
      rgb*=1.08-.99*r;
      if(pass<0.)rgb*=.8;
      if(pass==0.)rgb=c.rgb;
      gl_FragColor=vec4(rgb,c.a*(1.-deck*(.245+.09*sin(gl_FragCoord.y*2.1))));
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const u=name=>gl.getUniformLocation(program,name)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  for(const [key,n,offset] of [['pos',3,0],['uv',2,12]]){
    const i=gl.getAttribLocation(program,key)
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,20,offset)
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  const textures=new Map()
  function upload(key,img){
    if(!textures.has(key))textures.set(key,gl.createTexture())
    gl.bindTexture(gl.TEXTURE_2D,textures.get(key))
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
  }
  function paint(key,fn){
    if(textures.has(key))return
    const img=surface(512),c=img.getContext('2d')
    const box=(col,...a)=>{c.fillStyle=col;c.fillRect(...a)}
    const oval=(col,x,y,w,h=w,angle=0)=>{
      c.beginPath();c.ellipse(x,y,w,h,angle,0,2*PI);c.fillStyle=col;c.fill()
    }
    const path=(col,d)=>{c.fillStyle=col;c.fill(new Path2D(d))}
    function glow(col,n,draw){
      c.save();c.shadowColor=col;c.shadowBlur=n;draw();draw();c.restore()
    }
    function metal(a,b,d){
      const g=c.createLinearGradient(0,0,0,512)
      g.addColorStop(0,a);g.addColorStop(.5,b);g.addColorStop(1,d)
      box(g,0,0,512,512)
      let seed=39
      const rand=()=>((seed=seed*16807%2147483647)/2147483647)
      for(let i=0;i<24000;i++)box(rand()<.5?'#ffffff0d':'#0000002b',512*rand(),512*rand(),rand()*12,rand()*2)
    }
    fn({c,box,oval,path,glow,metal});upload(key,img)
  }
  for(const [key,hue] of [['wall','#00e4ff'],['relay','#ff3181']]){
    paint(key,({c,box,oval,path,glow,metal})=>{
      metal('#293878','#10172c','#203365')
      path('#010714','M20 90H449L492 129V387L451 422H20Z')
      path('#192543','M25 94H443L486 131V381L447 416H25Z')
      path('#0a1023','M29 98H440L481 134V380L445 410H29Z')
      for(let i=0;i<17;i++){
        box('#172039',44,114+i*16,280,8)
        box('#2d4162',44,114+i*16,280,1)
      }
      c.font='bold 46px monospace';c.fillStyle='#647196';c.fillText(key==='wall'?'N7':'X3',360,203)
      for(let i=0;i<6;i++)box(i===0?hue:'#27324a',365+i*13,219,9,14)
      for(const x of [5,507]){
        box('#030712',x-5,0,10,512)
        for(const y of [26,116,398,491])oval('#778aab',x===5?17:495,y,4)
      }
      for(const y of [54,456]){
        box('#050717',0,y-12,512,26)
        glow(hue,39,()=>box(hue,0,y-5,512,10))
        glow(hue,10,()=>box('#eeffff',0,y-2,512,4))
        for(const x of [0,460])box('#101a32',x,y-10,52,20)
      }
      glow(hue,20,()=>box(hue,20,153,4,197))
    })
  }
  paint('deck',({metal,box,oval})=>{
    metal('#142648','#0b1228','#142648')
    for(const i of [0,256,510]){
      box('#020812',i,0,3,512);box('#374963',i+3,0,1,512)
      box('#020812',0,i,512,3);box('#344867',0,i+3,512,1)
      for(const j of [12,244,268,500])oval('#050920',j,i+13,3)
    }
  })
  paint('roof',({metal,box,glow})=>{
    metal('#090f23','#1b203c','#090f23')
    for(let i=0;i<512;i+=32)box('#020711',i,0,11,512)
    box('#0a0d1e',0,0,512,65)
    glow('#906eff',30,()=>box('#cbbfff',145,27,222,8))
  })
  for(const [key,hue] of [['food','#ffad24'],['core','#12fff5'],['gate','#ff54fc']]){
    paint(key,({oval,glow,path})=>{
      if(key==='gate'){
        glow(hue,35,()=>oval('#fff1ff',256,256,156,212))
        oval('#270b45',256,256,145,196)
        for(let i=0;i<5;i++){
          oval('#9b2798',256,256,119-i*21,162-i*29)
          oval('#180f38',256,256,115-i*21,157-i*29)
        }
      }else{
        glow(hue,90,()=>oval(hue,256,256,102))
        glow(hue,45,()=>oval('#fff9cf',256,256,67))
        if(key==='core')path('#efffff','M256 24L290 221L442 256L290 290L256 488L222 290L70 256L222 221Z')
      }
    })
  }
  paint('runner',({box,oval,glow})=>{
    for(const x of [192,320]){
      oval('#15172e',x,414,53,84);oval('#ffbc4d',x,452,53,24)
    }
    oval('#342036',256,317,133,102)
    oval('#f89219',256,176,163,158)
    oval('#ffcb44',256,143,146,117)
    oval('#181428',256,212,156,66)
    box('#412639',182,296,148,93)
    glow('#00edff',22,()=>box('#8dffff',208,325,96,17))
  })
  function predator(color) {
    paint(color,({c,oval,path,glow})=>{
      const skin=c.createRadialGradient(254,280,50,256,246,208)
      skin.addColorStop(0,'#060310');skin.addColorStop(.73,'#2f102a');skin.addColorStop(1,color)
      glow(color,25,()=>oval(skin,256,233,182,187))
      for(const dir of [-1,1]){
        c.save();c.translate(256,0);c.scale(dir,1)
        path(skin,'M-90 129Q-187 101 -206 13Q-222 208 -123 248L-168 277Q-239 335 -218 466L-190 376L-165 433L-149 371L-94 400Z')
        glow(color,26,()=>oval(color,-79,193,61,30,.47))
        oval('#fffbd3',-78,193,44,20,.47)
        oval('#30021e',-73,193,6,21)
        oval(color,-34,128,12,19,.36)
        c.restore()
      }
      path('#030009','M113 231Q256 308 399 231Q256 695 113 231')
      for(let j=-6;j<=6;j++){
        const x=256+j*20,y=269-j*j*.78,b=457-4.6*j*j
        path(j%2?'#ffeacb':'#caafc3',`M${x-10} ${y}l20 0 -10 ${j%2?70:45}Z M${x-9} ${b}l18 0 -9 -${j%2?38:57}Z`)
      }
    })
  }
  let grid,world,floor,roof
  function quad(group,key,a,b,c,d) {
    const v=group[key]??=[]
    v.push(...a,0,0,...b,1,0,...c,1,1,...a,0,0,...c,1,1,...d,0,1)
  }
  function build(rows){
    grid=rows;world={};floor={};roof={}
    rows.forEach((row,z)=>[...row].forEach((v,x)=>{
      function slab(g,k,y){
        quad(g,k,[x,y,z+1],[x+1,y,z+1],[x+1,y,z],[x,y,z])
      }
      if(v==='#'){slab(world,'deck',1.35);return}
      slab(floor,'deck',0);slab(roof,'roof',1.35)
      for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]]){
        if(rows[z+b]?.[x+a]!=='#')continue
        const p=(d,h)=>[x+.5+a*.5+b*d,h,z+.5+b*.5-a*d]
        quad(world,(x+z)%5===0?'relay':'wall',p(-.5,1.35),p(.5,1.35),p(.5,0),p(-.5,0))
      }
    }))
    for(const g of [floor,world,roof])for(const k in g)g[k]=new Float32Array(g[k])
  }
  function render(group){
    for(const [key,data] of Object.entries(group)){
      gl.bindTexture(gl.TEXTURE_2D,textures.get(key))
      gl.bufferData(gl.ARRAY_BUFFER,Array.isArray(data)?new Float32Array(data):data,gl.STREAM_DRAW)
      gl.drawArrays(gl.TRIANGLES,0,data.length/5)
    }
  }
  return function draw(s,mode,free){
    const {width:w,height:h}=canvas,p=s.player,t=s.time
    gl.viewport(0,0,w,h)
    gl.clearColor(.025,.025,.073,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.uniform2f(u('size'),w,h)
    gl.uniform1f(u('deck'),0);gl.uniform1f(u('boost'),s.power>0?1:0)
    if(mode===2){
      upload('map',map(s))
      const g={},n=Math.min(w*.98,h*.8),a=n/w,b=n/h
      quad(g,'map',[-a,b,0],[a,b,0],[a,-b,0],[-a,-b,0])
      gl.uniform1f(u('pass'),0);render(g);return
    }
    if(grid!==s.grid)build(s.grid)
    let {x,y=.52,z,yaw,pitch=-.085}=mode===3?free:p
    const dx=sin(yaw),dz=cos(yaw)
    if(mode===1){
      let back=0
      for(let i=.03;i<=1.32;i+=.03){
        if(grid[Math.floor(z-i*dz)]?.[Math.floor(x-i*dx)]!=='#')back=i
        else break
      }
      x-=dx*back;z-=dz*back;y=.68+.31*back;pitch=-.34-.65*Math.max(0,1-back)
    }
    const f=1.42*Math.min(1,w/h*1.28)
    gl.uniform2f(u('lens'),f*h/w,f)
    gl.uniform3f(u('eye'),x,y,z)
    gl.uniform4f(u('rot'),dx,dz,sin(pitch),cos(pitch))
    const sprites={}
    function sprite(k,i,width,height,base){
      const point=(d,h)=>[i.x+dz*d*width,base+h*height,i.z-dx*d*width]
      quad(sprites,k,point(-.5,1),point(.5,1),point(.5,0),point(-.5,0))
    }
    for(const i of s.items){
      const size=i.power?.46:.205
      sprite(i.power?'core':'food',i,size,size,.18+.023*sin(t*3+i.z+i.x)-size*.5)
    }
    for(const i of s.portals)sprite('gate',i,1.15,1.29,.003)
    for(const e of s.enemies){
      if(e.rest>t)continue
      const k=s.power>0?'#47faff':e.color
      predator(k);sprite(k,e,.92,1.04,.045+.04*sin(5*t+e.x))
    }
    if(mode!==0)sprite('runner',p,.54,.55,0)
    if(y>0&&y<1.35){
      gl.uniform1f(u('pass'),-1);render(world);render(sprites)
      gl.clear(gl.DEPTH_BUFFER_BIT)
    }
    gl.uniform1f(u('pass'),1);gl.uniform1f(u('deck'),1);render(floor)
    gl.uniform1f(u('deck'),0);render(world)
    if(mode!==3)render(roof)
    render(sprites)
  }
}
