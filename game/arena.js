// Each instance is a tapered solid along A→B. One mesh and one dynamic upload per frame.
function arenaRenderer(canvas,config){
  let gl
  try{gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true})}catch{}
  const {sin,cos,PI,hypot}=Math
  const buf=new Float32Array(16384*12)
  let n=0,flush
  function rod(x,y,z,X,Y,Z,r,R,c,lit=1){
    if(n>=buf.length)return
    buf[n++]=x;buf[n++]=y;buf[n++]=z;buf[n++]=r
    buf[n++]=X;buf[n++]=Y;buf[n++]=Z;buf[n++]=R
    buf[n++]=(c>>16)/255;buf[n++]=(c>>8&255)/255;buf[n++]=(c&255)/255;buf[n++]=lit
  }
  if(gl){
    const program=gl.createProgram()
    function shader(type,src){
      const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
      gl.attachShader(program,sh)
    }
    shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 vertex;
    layout(location=1) in vec4 a;
    layout(location=2) in vec4 b;
    layout(location=3) in vec4 paint;
    uniform vec4 cam;
    uniform vec2 zoom;
    out vec3 pos;
    flat out vec4 color;
    void main(){
      vec3 d=normalize(b.xyz-a.xyz);
      vec3 u=normalize(cross(d,abs(d.y)>.99?vec3(0,0,1):vec3(0,1,0)));
      vec3 v=cross(d,u);
      vec4 axis=mix(a,b,vertex.z);
      pos=axis.xyz+axis.w*(u*vertex.x+v*vertex.y);
      vec2 p=pos.xz-cam.xy;
      vec2 q=vec2(dot(p,cam.zw),dot(p,vec2(-cam.w,cam.z)));
      gl_Position=vec4(q.x*zoom.x,(pos.y*.72-q.y*.694)*zoom.y-.066,-(pos.y*.694+q.y*.72)/64.,1.);
      color=paint;
    }`)
    shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 pos;
    flat in vec4 color;
    uniform sampler2D grain;
    uniform vec4 cam;
    uniform float detail;
    out vec4 pixel;
    void main(){
      vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
      vec3 c=color.rgb;
      if(color.w<0.){
        vec2 p=pos.xz;
        vec2 tile=abs(fract(p/2.)-.5);
        float h=texture(grain,p*.078).a;
        c*=.89+.14*sin(dot(floor(p/2.),vec2(17.8,3.4)))+detail*(h-.64)*.55;
        c*=1.-.29*smoothstep(.487,.5,max(tile.x,tile.y));
        float r=length(mod(p+12.,24.)-12.);
        float line=min(abs(r-6.),min(abs(r-5.78),abs(r-2.)));
        c+=vec3(.14,.135,.075)*(1.-smoothstep(.018,.06,line));
        c+=vec3(.08,.22,.21)*exp(-length(p-cam.xy)*.58);
        c+=vec3(.4,.13,.03)*exp(-length(mod(p,12.)-6.)*1.2);
      }else if(color.w>0.){
        c*=.56+.66*max(0.,dot(N,vec3(-.55,.78,-.3)));
        c+=vec3(.05,.17,.21)*max(0.,-N.z);
      }
      float dist=length(pos.xz-cam.xy);
      pixel=vec4(mix(c,vec3(.035,.065,.122),smoothstep(8.,23.,dist)*.86),1.);
    }`)
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
    const uniform=k=>gl.getUniformLocation(program,k)
    const mesh=[]
    for(let i=0;i<8;i++){
      const p=(j,h)=>[cos(j*PI/4),sin(j*PI/4),h]
      const A=p(i,0),B=p(i+1,0),C=p(i,1),D=p(i+1,1)
      mesh.push(...A,...B,...C,...B,...D,...C,0,0,0,...B,...A,0,0,1,...C,...D)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW)
    for(let i=1;i<=3;i++){
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,(i-1)*16)
      gl.vertexAttribDivisor(i,1)
    }
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,surfaceTile(config.seed))
    gl.generateMipmap(gl.TEXTURE_2D)
    flush=(x,z,yaw,k,w,h)=>{
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform4f(uniform('cam'),x,z,cos(yaw),sin(yaw))
      gl.uniform2f(uniform('zoom'),2*k/w,2*k/h)
      gl.uniform1f(uniform('detail'),config.fx.grain?1:0)
      gl.bufferSubData(gl.ARRAY_BUFFER,0,buf,0,n)
      gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.length/3,n/12)
    }
  }else{
    const ctx=canvas.getContext('2d')
    flush=(x,z,yaw,k,w,h)=>{
      ctx.fillStyle='#244454';ctx.fillRect(0,0,w,h)
      const point=(a,b,c)=>[w/2+k*((a-x)*cos(yaw)+(c-z)*sin(yaw)),h*.533+k*(.694*((c-z)*cos(yaw)-(a-x)*sin(yaw))-.72*b)]
      ctx.lineCap='round'
      for(let i=12;i<n;i+=12){
        ctx.strokeStyle='rgb('+[8,9,10].map(j=>Math.round(buf[i+j]*255)).join(',')+')'
        ctx.lineWidth=k*(buf[i+3]+buf[i+7])
        ctx.beginPath();ctx.moveTo(...point(buf[i],buf[i+1],buf[i+2]))
        ctx.lineTo(...point(buf[i+4],buf[i+5],buf[i+6]));ctx.stroke()
      }
    }
  }
  function draw(s,show,yaw){
    n=0
    const {x,z,time:t}=s,w=canvas.width,h=canvas.height,k=Math.max(w/42,Math.min(w/25.5,h/17))
    function post(x,z,y,H,r,R,c,l){rod(x,y,z,x,y+H,z,r,R,c,l)}
    function arc(x,z,y,r,a,b,c,width){
      const steps=Math.ceil((b-a)*7)
      for(let i=0;i<steps;i++){
        const A=a+(b-a)*i/steps,B=a+(b-a)*(i+1)/steps
        rod(x+r*cos(A),y,z+r*sin(A),x+r*cos(B),y,z+r*sin(B),width,width,c,0)
      }
    }
    post(x,z,-1,1,60,60,0x355768,-1)
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const X=12*(Math.floor(x/12)+i)+6,Z=12*(Math.floor(z/12)+j)+6
      if(hypot(X-x,Z-z)<2.6||hypot(X-x,Z-z)>24)continue
      post(X,Z,0,.25,.84,.69,0x162339)
      post(X,Z,.25,1.35,.44,.32,0x30344a)
      post(X,Z,1.6,.18,.52,.61,0xd58843)
      post(X,Z,1.78,.73,.37,.27,0xffac39,0)
      post(X,Z,2.51,.36,.83,.12,0x192338)
      post(X,Z,2.87,.29,.11,0,0xffcf75)
      for(let a=0;a<7;a++){
        const A=a*2.4
        post(X+cos(A),Z+sin(A),0,.18+.3*sin(a)**2,.15,.03,0xab4845)
      }
    }
    for(const u of s.units){
      const X=u.x,Z=u.z,r=u.boss?1.85:.83,b=.09*sin(8*t+u.id)
      if(u.wind>0){
        arc(X,Z,.045,3.1,0,2*PI,0xff4b39,.05)
        arc(X,Z,.055,3.1*(1-u.wind),0,2*PI,0xff9f43,.075)
      }
      post(X,Z,.01,.012,.56*r,.56*r,0x132638,0)
      post(X,Z,.1,.7*r+b,.51*r,.29*r,u.hit?0xffd888:u.boss?0xd03435:0x37253f)
      const y=.7*r+b+.1
      post(X,Z,y,.46*r,.46*r,.37*r,u.hit?0xffe4ad:0x1b142d)
      for(const side of [-1,1]){
        rod(X+side*.29*r,y+.32*r,Z,X+side*.54*r,y+.77*r,Z-.1*r,.14*r,0,u.boss?0xffcd56:0xee5947)
        rod(X+side*.06*r,y+.17*r,Z+.43*r,X+side*.29*r,y+.24*r,Z+.33*r,.055*r,.073*r,0xff924b,0)
      }
      if(u.boss)arc(X,Z,.08,1.15,0,u.hp/12*PI*2,0xffae49,.055)
    }
    for(const f of s.fx){
      if(f.kind==='bolt')rod(f.x,1,f.z,f.X,.8,f.Z,.025,.095,0x8affff,0)
      else if(f.kind==='blast')arc(f.x,f.z,.15,3.1,0,PI*2,0xff4b28,.35*f.t)
      else for(let i=0;i<5;i++){
        const a=i*2.4,r=(.31-f.t)*4,X=f.x+cos(a)*r,Z=f.z+sin(a)*r
        rod(X,.4+r,Z,X+cos(a)*.3,.6+r,Z+sin(a)*.3,.32*f.t,0,i%2?0xff8741:0xffef9c,0)
      }
    }
    const A=Math.atan2(s.dz,s.dx)
    if(s.dash){
      rod(s.fromX,.2,s.fromZ,x,.2,z,.02,.46,0xff9f21,0)
      arc(x,z,.66,s.range,A-1.85,A+1.85,0xffc143,.15)
      arc(x,z,.72,s.range+.06,A-1.5,A+1.5,0xfff6b0,.069)
    }
    if(show){
      const r=config.scale/.18,red=parseInt(config.paint.slice(1),16)
      const body=(y,H,a,b,c,l)=>post(x,z,y*r,H*r,a*r,b*r,c,l)
      body(.023,.01,.76,.76,0x102332,0)
      arc(x,z,.065,.93*r,0,2*PI,s.immune?0xffc056:0x82ffe1,.032)
      body(.12,.85,.56,.32,0x093953)
      body(.76,.53,.31,.48,0xefffff)
      body(1.27,.41,.32,.33,0x10152e)
      body(1.23,.2,.46,.46,red,0)
      for(let i=0;i<7;i++){
        const p=j=>[x-s.dx*j*r*.29,(1.35+.14*sin(t*7-j))*r,z-s.dz*j*r*.29+.13*sin(t*6-j)]
        rod(...p(i),...p(i+1),.16*r,.145*r,red,0)
      }
      body(1.64,.095,.82,.82,0xffb44f,0)
      body(1.73,.46,.82,.07,0xffffdf,0)
      body(2.19,.13,.11,.08,red,0)
      const tip=(a,d,y)=>[x+cos(a)*d*r,y*r,z+sin(a)*d*r]
      rod(...tip(A+.39,.33,.9),...tip(A+.39,2.15,1.3),.107*r,.025*r,0xdffff8,0)
      rod(...tip(A+.39,.64,.98),...tip(A+.39,.74,1),.21*r,.21*r,0xffb238,0)
    }
    flush(x,z,yaw,k,w,h)
  }
  return {draw,renderer:gl?'webgl2':'canvas'}
}
function createGame(canvas,config){
  const sim=(typeof module==='undefined'?createHorde:require('./horde.js').createHorde)(config.seed)
  const view=arenaRenderer(canvas,config)
  let yaw=0
  return Object.assign(sim,{renderer:view.renderer,turnView(a){yaw=a},
    draw(show=true){view.draw(sim.data,show,yaw);sim.hud?.(sim.data)}})
}
if(typeof module!=='undefined')module.exports={createGame}
