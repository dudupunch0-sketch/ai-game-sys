// Each instance is a tapered solid along A→B. One mesh and one dynamic upload per frame.
function arenaRenderer(canvas,config){
  const feedback=typeof module==='undefined'?CombatFeedback:require('./feedback.js')
  let frame=0
  let gl
  try{gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true})}catch{}
  const {sin,cos,PI,hypot}=Math
  const buf=new Float32Array(16384*12)
  let n=0,flush,bridge=false,base=0
  const height=z=>bridge?Math.max(0,2.4-.16*Math.abs(z)):0
  function rod(x,y,z,X,Y,Z,r,R,c,lit=1){
    if(n>=buf.length)return
    if(frame&&lit>0)c=frame===1?0x101122:0xe5444f
    if(frame&&lit===-1)c=frame===1?0xb2cacc:0x142238
    if(bridge&&lit!==-2){y+=height(z)-base;Y+=height(Z)-base}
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
    uniform bool overhead;
    uniform float aspect;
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
      if(gl_InstanceID==0){
        pos=vec3(2.*vertex.xy,0.);
        gl_Position=vec4(pos.xy,.99999,1.);
      }else if(overhead){
        gl_Position=vec4(q.x*zoom.x,-q.y*zoom.y,-pos.y/64.,1.);
      }else{
        float pitch=mix(.77,.45,smoothstep(.45,1.2,aspect));
        float V=sin(pitch),F=cos(pitch);
        float depth=12.-F*q.y-V*pos.y;
        gl_Position=vec4(q.x*zoom.x*12.,(pos.y*F-q.y*V)*zoom.y*12.-mix(.04,.28,smoothstep(.45,1.2,aspect))*depth,
                        depth*1.003-.38,depth);
      }
      color=paint;
    }`)
    shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 pos;
    flat in vec4 color;
    uniform sampler2D grain;
    uniform vec4 cam;
    uniform float detail;
    uniform bool overhead;
    uniform vec2 field;
    uniform float aspect;
    out vec4 pixel;
    void main(){
      vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
      vec3 c=color.rgb;
      if(color.w< -1.5){
        if(overhead){pixel=vec4(.045,.066,.134,1.);return;}
        vec2 sky=vec2(pos.x*aspect,pos.y);
        float a=sky.x+atan(cam.w,cam.z);
        float r=length(sky-vec2(min(.36,aspect*.48),.68));
        vec3 haze=mix(vec3(.53,.31,.38),vec3(.035,.065,.18),smoothstep(.28,1.05,sky.y));
        haze+=vec3(.9,.66,.32)*(.7*exp(-7.*r)+1.-smoothstep(.112,.116,r));
        for(int i=0;i<3;i++){
          float j=float(i),x=a*4.+j*4.;
          float ridge=.45-.105*j+.16*sin(x)+.052*sin(3.*x)+.013*sin(14.*x);
          if(sky.y<ridge)haze=vec3(.24,.20,.32)-j*vec3(.076,.055,.065);
        }
        pixel=vec4(haze,1.);return;
      }
      if(color.w<0.){
        if(any(greaterThan(abs(pos.xz),field+.6)))discard;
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
      pixel=vec4(mix(c,vec3(.035,.065,.122),smoothstep(13.,47.,dist)*.7),1.);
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
    flush=(x,z,yaw,k,w,h,top,room)=>{
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform4f(uniform('cam'),x,z,cos(yaw),sin(yaw))
      gl.uniform2f(uniform('zoom'),2*k/w,2*k/h)
      gl.uniform1i(uniform('overhead'),top?1:0)
      gl.uniform1f(uniform('aspect'),w/h)
      gl.uniform2f(uniform('field'),room?.w||10000,room?.h||10000)
      gl.uniform1f(uniform('detail'),config.fx.grain?1:0)
      gl.bufferSubData(gl.ARRAY_BUFFER,0,buf,0,n)
      gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.length/3,n/12)
    }
  }else{
    const ctx=canvas.getContext('2d')
    flush=(x,z,yaw,k,w,h,top,room)=>{
      ctx.fillStyle='#244454';ctx.fillRect(0,0,w,h)
      function point(a,b,c){
        const u=(a-x)*cos(yaw)+(c-z)*sin(yaw),v=(c-z)*cos(yaw)-(a-x)*sin(yaw)
        if(top)return [w/2+k*u,h/2+k*v]
        const scale=k*12/Math.max(.5,12-.9*v-.436*b)
        return [w/2+scale*u,h*.64+scale*(.436*v-.9*b)]
      }
      ctx.lineCap='round'
      for(let i=24;i<n;i+=12){
        ctx.strokeStyle='rgb('+[8,9,10].map(j=>Math.round(buf[i+j]*255)).join(',')+')'
        ctx.lineWidth=k*(buf[i+3]+buf[i+7])
        ctx.beginPath();ctx.moveTo(...point(buf[i],buf[i+1],buf[i+2]))
        ctx.lineTo(...point(buf[i+4],buf[i+5],buf[i+6]));ctx.stroke()
      }
    }
  }
  function draw(s,show,{yaw,top}){
    n=0
    const {x,z,time:t}=s,w=canvas.width,h=canvas.height,k=top?Math.min(w/23,h/23):Math.min(w/13.5,h/14)
    const event=s.feedback?.main, kick=feedback.camera(event)
    frame=s.meteor||s.units.some(u=>u.wind>0)?0:kick.frame
    const room=s.room
    bridge=s.stage===2;base=height(z)
    // Suppress tall props between the chase camera and the hero.
    const hidden=(X,Z)=>!top&&(Z-z)*cos(yaw)-(X-x)*sin(yaw)>0&&Math.abs((X-x)*cos(yaw)+(Z-z)*sin(yaw))<2.5
    function post(x,z,y,H,r,R,c,l){rod(x,y,z,x,y+H,z,r,R,c,l)}
    function arc(x,z,y,r,a,b,c,width){
      const steps=Math.ceil((b-a)*7)
      for(let i=0;i<steps;i++){
        const A=a+(b-a)*i/steps,B=a+(b-a)*(i+1)/steps
        rod(x+r*cos(A),y,z+r*sin(A),x+r*cos(B),y,z+r*sin(B),width,width,c,0)
      }
    }
    post(x,z,-5,1,1,1,0,-2)
    if(bridge){
      for(let j=-room.h;j<=room.h;j++){
        const tint=j%2?0x865b48:0x754c40
        rod(-6.4,-.75,j,6.4,-.75,j,.75,.75,tint)
        for(const a of [-1,1])rod(a*6,.85,j,a*6,.85,j+1,.095,.095,0xe98d4e)
      }
    }else post(x,z,-1,1,70,70,room?.tint||0x355768,-1)
    if(room){
      const {w:W,h:H}=room
      const beam=(X,Z,Y,U,V,r,color)=>rod(X,Y,Z,U,Y,V,r,r,color)
      for(const side of [-1,1]){
        beam(-W,H*side,.1,W,H*side,.16,0xe4ae59)
        beam(W*side,-H,.1,W*side,H,.16,0xe4ae59)
        for(let i=-H;i<=H;i+=3){
          post(side*(W+.25),i,0,1,.21,.17,0x211a35)
          post(side*(W+.25),i,1,.13,.24,.16,0xffb953,0)
        }
        for(let i=-W;i<=W;i+=3){
          if(side<0&&room.doors.some(([X])=>Math.abs(i-X)<2.7))continue
          post(i,side*(H+.25),0,.85,.18,.14,0x211a35)
        }
      }
      for(const [X,Z] of room.pillars){
        post(X,Z,0,.35,1,.83,0x151a30)
        if(hidden(X,Z))continue
        if(s.stage===1){
          for(let i=0;i<5;i++){
            const a=i*2.4,A=X+.57*cos(a),B=Z+.57*sin(a)
            post(A,B,0,4+i*.6,.15,.09,0x48aa84)
            for(let j=1;j<5;j++)post(A,B,j,.08,.16,.16,0xa8c780)
            rod(A,3.4,B,A+cos(a),4.3,B+sin(a),.32,0,0x6db459)
          }
        }else{
          post(X,Z,.3,4.5,.71,.56,0xa12b34)
          for(const y of [.4,3.9,4.6])post(X,Z,y,.2,.8,.8,0xffbe5b)
          post(X,Z,4.8,.55,1.25,.28,0x171831)
        }
      }
      for(const [X] of room.doors){
        const Z=-H
        const light=s.open?0x65ffcb:0xff683e
        arc(X,Z,.12,2.4,0,PI,light,.09)
        if(hidden(X,Z)||(top&&s.open))continue
        for(const side of [-1,1]){
          const A=X+side*2.5
          post(A,Z,0,5,.34,.24,0xb63629)
          post(A,Z,0,.85,.49,.39,0x171c36)
          post(A,Z,3.7,.34,.35,.35,0xf6b549)
          post(A-side*.8,Z,2.6,.94,.33,.32,light,0)
        }
        beam(X-3.2,Z,3.9,X+3.2,Z,.16,0xca3926)
        beam(X-3.8,Z,4.85,X+3.8,Z,.32,0xbf3728)
        beam(X-4,Z,5.21,X+4,Z,.28,0x101931)
        for(const a of [-1,1])rod(X+4*a,5.21,Z,X+4.9*a,5.58,Z,.28,.06,0x101931)
        if(!s.open)for(let a=-2;a<=2;a+=.5)post(X+a,Z,0,3.85,.22,.22,0x422438)
      }
      if(s.stage===3){
        for(let i=0;i<4;i++){
          post(0,-H-4,2*i,1.6,6-i,5-i,0x931d36)
          post(0,-H-4,2*i+1.6,.6,8-i,4-i,0x111733)
          post(0,-H-4,2*i+1.48,.12,8-i,8-i,0xf6a344,0)
        }
      }
    }
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const X=12*(Math.floor(x/12)+i)+6,Z=12*(Math.floor(z/12)+j)+6
      if(room&&(Math.abs(X)<room.w-1||Math.abs(Z)>room.h+8))continue
      if(hidden(X,Z)||hypot(X-x,Z-z)<2.6||hypot(X-x,Z-z)>24)continue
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
    const hits=s.feedback?.hits||[]
    const reactions=new Map()
    for(const hit of hits)reactions.set(hit.victim.id,hit)
    const bodies=s.units.concat(hits.filter(h=>h.dead).map(h=>h.victim))
    for(const u of bodies){
      const hit=reactions.get(u.id)
      const recoil=hit&&feedback.reaction(hit)
      if(hit?.dead&&recoil.size<.01)continue
      const move=recoil&&!u.wind
      const X=move?u.x+(recoil.x-hit.x):u.x,Z=move?u.z+(recoil.z-hit.z):u.z
      const r=(u.king?2.65:u.boss?1.85:.83)*(hit?.dead?recoil.size:1)
      const b=.09*sin(8*t+u.id)+(hit?.dead?recoil.lift:0)
      if(u.wind>0){
        arc(X,Z,.045,u.king?5:3.1,0,2*PI,0xff4b39,.05)
        arc(X,Z,.055,(u.king?5:3.1)*(1-u.wind),0,2*PI,0xff9f43,.075)
      }
      post(X,Z,.01,.012,.56*r,.56*r,0x132638,0)
      post(X,Z,.1,.7*r+b,.51*r,.29*r,u.hit?0xffd888:u.boss?0xd03435:0x37253f)
      const y=.7*r+b+.1
      post(X,Z,y,.46*r,.46*r,.37*r,u.hit?0xffe4ad:0x1b142d)
      for(const side of [-1,1]){
        rod(X+side*.29*r,y+.32*r,Z,X+side*.54*r,y+.77*r,Z-.1*r,.14*r,0,u.boss?0xffcd56:0xee5947)
        rod(X+side*.06*r,y+.17*r,Z+.43*r,X+side*.29*r,y+.24*r,Z+.33*r,.055*r,.073*r,0xff924b,0)
      }
      if(u.boss&&!hit?.dead)arc(X,Z,.08,1.15,0,u.hp/(u.maxHp||12)*PI*2,0xffae49,.055)
    }
    if(s.meteor){
      const m=s.meteor
      arc(m.x,m.z,.08,m.r,0,2*PI,0xff443f,.085)
      arc(m.x,m.z,.1,m.r*m.t/1.25,0,2*PI,0xffbb54,.08)
      post(m.x,m.z,m.t*7,.85,.21,.43,0xff563a,0)
    }
    if(s.army)for(const u of s.army.slots){
      if(!u||u.hp<=0)continue
      const t=s.army.types[u.type],X=u.x,Z=u.z,H=u.type>=3?1.3:1
      const c=u.guard>.52&&s.time>1?0xffffff:t.color
      if(s.dash&&u.fromX!==undefined)rod(u.fromX,.33,u.fromZ,X,.44,Z,.01,.125,t.color,0)
      post(X,Z,.02,.04,.48,.48,0x163446)
      post(X,Z,.08,.66*H,.4,.24,c)
      post(X,Z,.66*H,.32,.24,.27,0x12354d)
      post(X,Z,.66*H+.32,t.reach>3?.45:.22,.4,.06,c,0)
      rod(X+.24,.4,Z,X+.48,1.34*H,Z,.066,.03,t.reach>3?0xffbb54:0xcafffa,0)
      rod(X-.39,1.85*H,Z,X+.39,1.85*H,Z,.049,.049,0x102031,0)
      rod(X-.39,1.85*H+.025,Z,X-.39+.78*u.hp/t.hp,1.85*H+.025,Z,.05,.05,u.hp<t.hp*.4?0xff7350:0x63ffd2,0)
    }
    for(const f of s.fx){
      if(f.kind==='bolt')rod(f.x,1,f.z,f.X,.8,f.Z,.025,.095,f.color||0x8affff,0)
      else if(f.kind==='blast')arc(f.x,f.z,.15,f.r,0,PI*2,0xff4b28,.35*f.t)
      else for(let i=0;i<5;i++){
        const a=i*2.4,r=(.31-f.t)*4,X=f.x+cos(a)*r,Z=f.z+sin(a)*r
        rod(X,.4+r,Z,X+cos(a)*.3,.6+r,Z+sin(a)*.3,.32*f.t,0,i%2?0xff8741:0xffef9c,0)
      }
    }
    for(const hit of hits)feedback.draw(hit,rod,arc)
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
      let blade=s.swing
      if(event?.pose&&!s.dash&&event.pose.id===s.swings){
        const delay=event.p.stop/1000
        const mix=Math.min(1,Math.max(0,(event.age-delay)/.09))
        if(mix<1){
          const p=event.pose
          blade={...p,progress:p.progress+((s.swing?.progress??1)-p.progress)*mix,
            age:p.age+((s.swing?.age??p.duration)-p.age)*mix}
        }
      }
      let angle=A+.39,length=2.15*r,high=1.3
      if(blade){
        const {sign,progress,half,reach}=blade
        angle=blade.angle+sign*half*(progress*2-1)
        length=reach
        high=1.32-.68*progress
        const fade=Math.min(1,(1-blade.age/blade.duration)*5)
        for(let j=0;j<20;j++){
          const start=angle-sign*j*.11,end=start-sign*.11
          if((j+1)*.11>progress*half*2)break
          const thickness=(1-j/20)*fade
          const edge=(d,a)=>[x+d*cos(a),high+.012*j,z+d*sin(a)]
          rod(...edge(reach,start),...edge(reach,end),.086*thickness,.078*thickness,0xfffeed,0)
          rod(...edge(reach-.17,start),...edge(reach-.17,end),.17*thickness,.16*thickness,s.combo===2?0xff9945:0x58e9da,0)
        }
      }
      const hand=tip(angle,.68,.97)
      rod(...tip(angle-.5,.25,1.08),...hand,.18*r,.12*r,0x1e6a88)
      rod(...hand,x+length*cos(angle),high,z+length*sin(angle),.115*r,.025*r,0xdffff8,0)
      rod(...hand,...tip(angle,.79,1),.2*r,.2*r,0xffb238,0)
    }
    flush(x+kick.x+(config.offset||0),z+kick.z,yaw,k*(config.zoom||1),w,h,top,room)
  }
  return {draw,renderer:gl?'webgl2':'canvas'}
}
function createGame(canvas,config){
  const sim=(typeof module==='undefined'?createHorde:require('./horde.js').createHorde)(config.seed,true)
  const view=arenaRenderer(canvas,config)
  return Object.assign(sim,{renderer:view.renderer,turnView(a){sim.look(a)},
    draw(show=true){view.draw(sim.data,show,sim.view());sim.hud?.(sim.data)}})
}
if(typeof module!=='undefined')module.exports={createGame}
