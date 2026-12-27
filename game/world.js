// Right = +X, up = +Y, road progress = +Z. World units are metres.
const routeX=t=>-16*Math.sin(t/61)-7*Math.sin(t/26)
const routeY=t=>2.9*Math.sin(t/45+2)+1.15*Math.cos(t/19)
const routeAngle=t=>Math.atan((routeX(t+1)-routeX(t-1))*.5)
function landscape(seed,flight,chunk,lane,relief,detail=false){
  const data=[]
  const {sin,cos,floor,PI}=Math
  function rand(n){const v=sin(n*127.1+seed)*43758.545;return v-floor(v)}
  function tri(a,b,c,col,kind=6){
    const r=(col>>16)/255,g=((col>>8)&255)/255,h=(col&255)/255
    for(const p of [a,b,c])data.push(...p,r,g,h,kind+(p.thickness||0))
  }
  function quad(a,b,c,d,col,kind){tri(a,b,c,col,kind);tri(a,c,d,col,kind)}
  function tube(a,b,r,s,col,sides=6){
    const d=b.map((v,i)=>v-a[i]), length=Math.hypot(...d)
    const h=Math.hypot(d[0],d[2])
    const u=h?[d[2]/h,0,-d[0]/h]:[1,0,0]
    const v=[d[1]*u[2]/length,h/length,-d[1]*u[0]/length]
    let A,B
    for(let i=0;i<=sides;i++){
      const t=2*PI*i/sides
      const n=u.map((x,j)=>x*cos(t)+v[j]*sin(t))
      const P=a.map((x,j)=>x+r*n[j]),Q=b.map((x,j)=>x+s*n[j])
      if(i)quad(A,B,Q,P,col)
      A=P;B=Q
    }
  }
  // Angular ridge rings. Adjacent triangles share vertices, producing continuous slopes.
  function peak(x,z,r,h,key){
    let prev
    for(let ring=0;ring<=6;ring++){
      const row=[],f=ring/6
      for(let k=0;k<17;k++){
        const a=k*2*PI/17
        const radius=r*Math.pow(1-f,.75)*(.64+rand(key+k)*.48)
        const y=-39+h*(f+(1-f)*rand(key+ring*37+k)*.24-.19*f*(1-f)*sin(k*3.1+key))
        row.push([x+cos(a)*radius+f*r*.16,y,z+sin(a)*radius])
      }
      if(prev)for(let k=0;k<17;k++){
        const j=(k+1)%17
        const col=flight&&ring>4?0xffe6cd:ring<3?0x463f59:0x855677
        quad(prev[k],prev[j],row[j],row[k],col,8)
      }
      prev=row
    }
  }
  if(flight){
    for(let i=chunk-2;i<chunk+10;i++)for(let j=lane-5;j<=lane+5;j++){
      const n=i*43+j
      // Keep a navigable central valley. Summits remain below the flight path.
      const x=j*143+sin(i*1.6)*43
      const height= j===0?53:110+rand(n+11)*85
      peak(x,i*135+rand(n+8)*62,131+rand(n)*80,height,n)
    }
    return new Float32Array(data)
  }
  for(let i=chunk-1;i<chunk+8;i++){
    if(i%3===2)peak(-225-rand(i+55)*90,i*104,70+rand(i)*48,37+rand(i+3)*13,i)
    peak(131,i*104,113,74+rand(i+72)*43,i+9)
  }
  const start=chunk*104-48
  for(let t=start;t<start+480;t+=2){
    const at=(z,x,y)=>[routeX(z)+x,routeY(z)+y,z]
    const a=(x,y=0)=>at(t,x,y),b=(x,y=0)=>at(t+2,x,y)
    function band(x1,x2,y,col,kind){
      quad(a(x1,y),b(x1,y),b(x2,y),a(x2,y),col,kind)
    }
    band(-5.3,5.3,0,0x534f5b,7)
    for(const s of [-1,1]){
      band(s*.06,s*.145,.015,0xffc15e)
      band(s*4.63,s*4.74,.014,0xffebc6)
      band(s*5.3,s*6.8,-.01,0xba774a)
      band(s*5.02,s*5.25,.012,0x302d3a)
      if(t%6===0){
        tube(a(s*5.76),a(s*5.76,1),.087,.087,0x413745,4)
        tube(a(s*5.76,.83),a(s*5.76,1.01),.093,.093,0xffc059,4)
      }
      if(s<0 || cos(t/29)>.27)
        tube(a(s*5.8,.7),b(s*5.8,.7),.107,.107,0xd6c4ae,5)
    }
    quad(a(-6.8),b(-6.8),b(-18,-25),a(-18,-25),0x854d44)
    function profile(z){
      const rise=relief*(8+4*sin(z/13)+2.7*cos(z/7))
      return [[6.8,0],[8.4+rand(z)*2,1+rand(z+53)*3],
              [13+rand(z+72)*2,rise*.65],[22,rise+rand(z+14)*3],[52,rise+11]]
             .map(([x,y])=>at(z,x,y))
    }
    const near=profile(t),far=profile(t+2)
    for(let i=0;i<4;i++){
      const col=[0x9c5941,0xcb794b,0xde955c,0xbc6947][i]
      quad(near[i],far[i],far[i+1],near[i+1],col)
    }
    if(detail && t%8===0 && t<start+232){
      const w=.7+rand(t+13)*1.6
      outcrop(tri,...at(t,7.05+w,.42),w,1.4*w,t,0xad6547)
    }
    if(t>start+238)continue
    // Irregular shoulder plants and reflector posts.
    for(let j=0;j<7;j++){
      const n=t*31+j,l=5.95+rand(n)*1.2,z=t+rand(n+51)*2
      const h=.18+rand(n+36)*.7
      tri(at(z,l-.2,0),at(z,l+.16,0),at(z,l-.26,h),j%2?0xffbe50:0x98412e)
      tri(at(z-.2,l,0),at(z+.16,l,0),at(z,l+.16,h),0xe89534)
    }
    if(t%32===16 || t%42===0){
      const x=t%32===16?-6.45:6.57,h=6.8+rand(t)*3.3
      tube(a(x),a(x+.54,h),.23,.11,0x573432)
      // The low sun projects long shadows onto the road.
      if(!detail&&x<0)quad(a(-5.29,.027),a(-4.94,.027),at(t-5,5.23,.03),at(t-5.56,5.23,.03),0x312b40,9)
      for(let j=0;j<18;j++){
        const ang=j*2.4,span=2+rand(j+t)*1.66,rise=sin(j*1.91)*1.12
        function leaf(f,side){
          const w=side*.39*sin(f*PI)
          const point=at(t+sin(ang)*f*span+cos(ang)*w,x+.54+cos(ang)*f*span-sin(ang)*w,
                    h+4.4*f*(1-f)+rise*f-1.52*f*f-Math.abs(w)*.75)
          point.thickness=.06+.81*(1-f)*(1-.76*Math.abs(side)*sin(f*PI))
          return point
        }
        for(let k=0;k<5;k++)for(const side of [-1,1])
          quad(leaf(k/5,0),leaf(k/5,side),leaf((k+1)/5,side),leaf((k+1)/5,0),
               side===1?0x2d3237:0x4c4931)
      }
    }
    if(t%36===8){
      tube(a(6.28),a(6.28,8.5),.16,.086,0x422733)
      tube(a(5.13,8),a(7.43,8),.087,.087,0x422733)
      for(const x of [5.31,7.2]){
        const p=a(x,8.1),q=at(t+36,x,8.1)
        const wire=u=>p.map((v,k)=>v+(q[k]-v)*u-(k===1?4*u*(1-u):0))
        for(let j=0;j<8;j++)tube(wire(j/8),wire((j+1)/8),.025,.025,0x251c2e,3)
      }
    }
  }
  return new Float32Array(data)
}

// A single camera and depth attachment for scenery, vehicle and cloud layer.
function createWorld(cfg){
  if(typeof document==='undefined')return null
  const layer=document.createElement('canvas')
  const gl=layer.getContext('webgl2',{alpha:false,antialias:true})
  if(!gl)return null
  const flight=cfg.mode==='flight',bird=cfg.mode==='crow'
  const detail=new URLSearchParams(location.search).get('finish')!=='classic'
  const fx=cfg.fx
  const common=`
    precision highp float;
    uniform mat3 view;
    uniform vec3 eye,light;
    uniform vec3 car;
    uniform float heading;
    uniform vec2 lens;
    uniform highp sampler3D field;
    uniform float clockZ;
    uniform vec4 effects;
    uniform float mirrored;
    float noise3(vec3 p){return texture(field,p/48.).r;}
    float clipZ(float d){return 1.0001*d-.2;}
  `
  function link(v,f){
    const program=gl.createProgram()
    for(const [stage,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const sh=gl.createShader(stage)
      gl.shaderSource(sh,'#version 300 es\n'+common+source)
      gl.compileShader(sh)
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
      gl.attachShader(program,sh);gl.deleteShader(sh)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    const uniforms={}
    for(const name of ['eye','view','lens','light','clockZ','model','origin','car','heading','motion','reliefMap','detail','transmission','effects','mirrored','mirrorTex','reflectOn','banks[0]','bankStart','waterTime','caustics','sunBasis','sunCenter','span','sunPass','sceneDepth','sunDepth','lighting','fogOn'])
      uniforms[name]=gl.getUniformLocation(program,name)
    return {program,uniforms}
  }
  const shadowsEnabled=detail&&!flight
  const sky=link(`
    out vec2 uv;
    void main(){
      uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      gl_Position=vec4(uv,0.,1.);
    }`,`
    in vec2 uv;
    out vec4 rgba;
    ${shadowsEnabled?lightSpace+'uniform highp sampler2DShadow sunDepth;'+fogShader:''}
    uniform sampler2D mirrorTex;
    uniform float reflectOn;
    ${bird&&detail?shallowsShader:''}
    float billow(vec3 p){
      return noise3(p)*.56+noise3(p*2.12)*.27+noise3(p*4.36)*.12+noise3(p*9.)*.05;
    }
    void main(){
      vec3 ray=normalize(transpose(view)*vec3(uv/lens,1.));
      float hit=2000.;
      float day=max(ray.y,0.);
      float sun=length(ray-light);
      vec3 c=mix(vec3(1.,.62,.39),vec3(.13,.25,.49),smoothstep(0.,.58,day));
      float wisp=billow(vec3(ray.xz*6.,ray.y*39.));
      c+=vec3(.45,.24,.18)*smoothstep(.56,.79,wisp)*smoothstep(.03,.24,day);
      c+=vec3(1.,.62,.20)*exp(-sun*5.5)+vec3(1.,.88,.52)*exp(-sun*16.);
      c=mix(c,vec3(1.,1.,.91),1.-smoothstep(.048,.051,sun));
      gl_FragDepth=.999999;
      ${flight?`
      if(ray.y<.03){
        // Intersect a bounded cloud deck, then integrate density in world space.
        float down=max(.001,-ray.y);
        float nearD=max(0.,(eye.y-139.)/down);
        float farD=min(1320.,(eye.y-45.)/down);
        vec4 fog=vec4(0.);
        float stepD=max(1.,(farD-nearD)/32.);
        float jitter=.5+.09*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5);
        bool found=false;
        for(int i=0;i<32;i++){
          float d=nearD+(float(i)+jitter)*stepD;
          if(d>=farD || fog.a>.987)break;
          vec3 p=eye+ray*d;
          vec3 q=p*vec3(.017,.024,.017);
          float n=billow(q);
          float density=n-.31-abs(p.y-92.)*.009;
          if(density<.0)continue;
          float highlight=clamp((n-noise3(q+light*.47))*.86+.49+(p.y-90.)*.011,0.,1.);
          vec3 col=mix(vec3(.34,.29,.54),vec3(1.,.69,.52),smoothstep(.0,.72,highlight));
          col=mix(col,vec3(1.,.97,.78),smoothstep(.61,1.,highlight));
          col=mix(col,vec3(1.,.73,.55),smoothstep(280.,1200.,d)*.68);
          float a=1.-exp(-density*stepD*.57);
          fog+=(1.-fog.a)*vec4(col*a,a);
          if(!found && fog.a>.49){
            float depth=d*(view*ray).z;
            gl_FragDepth=min(.99999,.5+.5*clipZ(depth)/depth);
            found=true;
          }
        }
        c=mix(vec3(.62,.47,.63),c,smoothstep(-.28,.0,ray.y));
        c=fog.rgb+(1.-fog.a)*c;
      }`:`
      if(ray.y<0.){
        float d=(eye.y+17.)/-ray.y;
        hit=d;
        vec3 p=eye+ray*d;
        float wave=billow(vec3(p.x*.12,p.z*.63,clockZ*.008));
        float glint=exp(-abs(ray.x-light.x+(wave-.5)*.38)*18.);
        vec3 water=mix(vec3(.065,.19,.28),vec3(.77,.48,.43),exp(ray.y*6.));
        water+=wave*vec3(.2,.17,.22)+glint*vec3(1.,.76,.38)*(.3+smoothstep(.49,.69,wave));
        if(reflectOn>.5){
          vec2 ripple=vec2(wave-.5,noise3(p*vec3(.24,1.,1.2)+clockZ*.018)-.5);
          vec4 reflected=texture(mirrorTex,uv*.5+.5+ripple*vec2(.021,.055));
          float weight=(.77+.16*ray.y)*smoothstep(.01,.08,-ray.y);
          water=water*(1.-weight*reflected.a)+weight*reflected.rgb*vec3(.83,.93,1.);
        }
        ${bird&&detail?'water=riverColor(water,p,ray,d,wave);':''}
        c=mix(c,water,smoothstep(.0,.085,-ray.y));
        float depth=d*(view*ray).z;
        gl_FragDepth=min(.999999,.5+.5*clipZ(depth)/depth);
      }`}
      ${shadowsEnabled?'c+=shafts(ray,hit);':''}
      rgba=vec4(c,1.);
    }`)
  const depth=shadowsEnabled?link(depthVertex,'void main(){}'):null
  const solid=link(`
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 color;
    layout(location=2) in float packedKind;
    out float thickness;
    uniform vec3 motion;
    uniform mat3 model;
    uniform vec3 origin;
    out vec3 pos,tint,localPos;
    flat out float matId;
    void main(){
      // Preserve the seven-float stride. Zero fraction denotes opaque geometry.
      float kind=floor(packedKind);
      thickness=fract(packedKind);
      vec3 p0=position;
      if(kind==11.){
        float span=abs(p0.x);
        float arm=motion.y*sin(motion.x)*.79;
        float wrist=motion.y*sin(motion.x-.74)*.99;
        float inner=min(span,.55),outer=max(span-.55,0.);
        p0.y+=inner*sin(arm)+outer*sin(wrist);
        p0.x=sign(p0.x)*(inner*cos(arm)+outer*cos(wrist));
        p0.z-=outer*motion.y*.17;
      }
      if(kind==12.)p0.y-=motion.z*.06;
      pos=model*p0+origin;
      localPos=position;
      vec3 projected=pos;
      if(mirrored>.5)projected.y=-34.-pos.y;
      vec3 p=view*(projected-eye);
      gl_Position=vec4(p.xy*lens,clipZ(p.z),p.z);
      tint=color;matId=kind;
    }`,`
    in vec3 pos,tint,localPos;
    flat in float matId;
    in float thickness;
    ${surfaceShader}
    ${shadowsEnabled?lightingShader+fogShader:''}
    out vec4 rgba;
    void main(){
      vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
      if(mirrored>.5 && (pos.y< -17. || matId==13. || matId==15.))discard;
      vec3 V=normalize(eye-pos);
      if(dot(N,V)<0.)N=-N;
      vec3 H=normalize(V+light);
      float ndl=max(dot(N,light),0.);
      float rim=effects.w*pow(max(0.,1.-dot(N,V)),3.);
      vec3 amber=vec3(1.,.71,.38);
      vec3 reflection=reflect(-V,N);
      vec3 env=mix(vec3(.1,.09,.18),vec3(.98,.56,.35),smoothstep(-.3,.18,reflection.y));
      env=mix(env,vec3(.25,.42,.69),smoothstep(.2,1.,reflection.y));
      float shine=pow(max(dot(N,H),0.),38.);
      vec3 value=tint*(vec3(.64,.55,.70)+amber*ndl*.92+max(N.y,0.)*.26);
      if(matId==1.){
        value=mix(vec3(.045,.07,.14),env,.33+.55*rim)+shine;
        value+=vec3(.24,.14,.085)*smoothstep(.11,.30,localPos.y+.08*localPos.x);
      }else if(matId==2.)value=tint*(.6+.55*ndl)+rim*.08;
      else if(matId==3.)value=env*.86+.19+shine;
      else if(matId==4.)value=vec3(1.,.25,.09)+amber*.3;
      else if(matId==5.)value+=env*(.08+.32*rim)+amber*(.72*shine+.08*max(0.,N.y));
      else if(matId==7.){
        if(effects.x>.5)value*=.81+.32*noise3(pos*vec3(13.,1.,4.));
        float wear=abs(abs(fract((pos.x-(-16.*sin(pos.z/61.)-7.*sin(pos.z/26.)))/4.9)*4.9-2.45)-.94);
        value*=.83+.17*smoothstep(.04,.41,wear);
        value+=amber*.21*pow(max(dot(reflection,light),0.),15.);
      }else if(matId==9.)value=tint;
      if(matId>=10. && matId<13.){
        value=tint*(.56+.63*ndl)+vec3(.12,.18,.29)*rim+vec3(.19,.135,.085)*shine;
      }
      if(detail>.5)value=finishSurface(value,N,V);
      if(matId==15.)value=tint;
      if(matId==13.)value=vec3(1.,.82,.26);
      ${shadowsEnabled?`
      if((matId<=8.||matId==14.) && length(pos-eye)<120.){
        if(lighting.x>.5 && mirrored<.5)value*=1.-occlusion(pos,N);
        if(lighting.y>.5)value*=vec3(1.)-castShade(pos,N)*vec3(.39,.32,.23);
      }`:''}
      if((matId>=6. && matId<10.) || matId==14.){
        float dist=length(eye-pos);
        float k=dist*${flight?'0.00165':'0.0059'};
        vec3 haze=mix(vec3(.84,.53,.53),vec3(1.,.76,.45),pow(max(0.,dot(-V,light)),6.));
        value=mix(value,haze,1.-exp(-k*k));
      }
      if(detail<.5 && matId>=6. && matId<8. && abs(pos.y-car.y)<1.5){
        vec2 r=vec2(cos(heading),-sin(heading));
        vec2 d=(pos-car).xz;
        vec2 coords=vec2(dot(d,r),dot(d,vec2(-r.y,r.x)));
        float shadow=length((coords+vec2(-.26,.35))/vec2(1.38,2.12));
        value*=.31+.69*smoothstep(.68,1.1,shadow);
      }
      ${shadowsEnabled?'value+=shafts(-V,length(pos-eye));':''}
      rgba=vec4(value,1.);
    }`)
  const tex=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_3D,tex)
  let seed=cfg.seed
  const noise=Uint8Array.from({length:48**3},()=>((seed=Math.imul(seed,1664525)+1013904223)>>>24))
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,48,48,48,0,gl.RED,gl.UNSIGNED_BYTE,noise)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,surfaceTile(cfg.seed))
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.activeTexture(gl.TEXTURE0)
  gl.useProgram(solid.program)
  gl.uniform1i(solid.uniforms.reliefMap,1)
  gl.uniform1f(solid.uniforms.detail,Number(detail))
  function mesh(data){
    const vao=gl.createVertexArray(),buffer=gl.createBuffer()
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    for(let i=0;i<3;i++){
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12)
    }
    return {vao,buffer,count:data.length/7}
  }
  const vehicle=mesh(bird?crowMesh(cfg.paint):vehicleMesh(flight,cfg.paint||"#ff3529",detail))
  const mirror=flight?null:waterTarget(gl)
  const mapSize=768, span=bird?100:48
  const cameraDepth=depth&&depthTarget(gl,3,512,false)
  const lightDepth=depth&&depthTarget(gl,4,mapSize,true)
  let ground,cell
  const {sin,cos,atan,floor,min,max}=Math
  const identity=[1,0,0,0,1,0,0,0,1]
  const rotate=(a,b,s)=>[cos(a)*cos(b)*s,sin(b)*s,-sin(a)*cos(b)*s,
     -cos(a)*sin(b)*s,cos(b)*s,sin(a)*sin(b)*s,sin(a)*s,0,cos(a)*s]
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  return function render(ctx,state,show){
    const {x,y,z,bank,camera,look,orbit}=state
    const chunk=bird?floor(z/100):floor(z/(flight?135:104)),lane=flight?Math.round(x/143):0
    const id=[chunk,lane,cfg.animal?.trees].join(',')
    if(cell!==id){
      if(ground){gl.deleteVertexArray(ground.vao);gl.deleteBuffer(ground.buffer)}
      ground=mesh(bird?riverValley(cfg.seed,chunk,cfg.animal.trees,detail):landscape(cfg.seed,flight,chunk,lane,cfg.relief,detail))
      if(bird&&detail){
        gl.useProgram(sky.program)
        gl.uniform2fv(sky.uniforms['banks[0]'],shoreline(cfg.seed,chunk))
        gl.uniform1f(sky.uniforms.bankStart,chunk*100-50)
      }
      cell=id
    }
    const W=ctx.canvas.width,H=ctx.canvas.height
    if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H;gl.viewport(0,0,W,H)}
    const pov=bird&&state.eyes
    const focal=min(W*(pov?.74:.94),H*(pov?.83:1.09)),size=bird?.68:flight?4.7:1
    const distance=2.03*size*focal/(min(W,H*1.65)*cfg.scale)+(flight||bird?0:1.15)
    const yaw=bird?look*.34:flight?look*.23:routeAngle(z)
    const a=yaw+orbit+(flight?-.075:.065)*look
    const bodyYaw=yaw+bank*(flight?.18:.16)
    const height=bird?y-17+.035*state.power*sin(state.phase*6.283):flight?y+145:routeY(z)+.55
    const target=[(flight||bird?0:routeX(z))+x,height,z]
    const lag=max(-size,min(size,(camera-x)*.56))
    const pitch=bird?atan(.115*H/focal)-state.vertical*.012:atan((flight?.098:.094)*H/focal)
    const lift=distance*(bird?.31:flight?.225:.32)
    const eye=[target[0]-sin(a)*distance+lag,height+lift,z-cos(a)*distance]
    if(pov){
      eye[0]=x+.21*sin(bodyYaw)
      eye[1]=height+.079
      eye[2]=z+.21*cos(bodyYaw)
    }
    if(!flight&&!bird)eye[0]=Math.max(routeX(eye[2])-5.45,Math.min(routeX(eye[2])+5.45,eye[0]))
    const aim=pov?bodyYaw+orbit:flight||bird?a:Math.atan2(target[0]-eye[0]+lag, target[2]-eye[2])
    const ca=cos(aim),sa=sin(aim),cp=cos(pitch),sp=sin(pitch)
    const view=[ca,sa*sp,sa*cp,0,cp,-sp,-sa,ca*sp,ca*cp]
    if(pov){
      const roll=bank*cfg.animal.roll*.64
      for(let i=0;i<9;i+=3){
        const r=view[i],u=view[i+1]
        view[i]=cos(roll)*r-sin(roll)*u
        view[i+1]=sin(roll)*r+cos(roll)*u
      }
    }
    const az=(flight||bird?0:routeAngle(0))+atan((cfg.sun-.5)*1.54)
    const elev=flight?.114:.088
    const light=[sin(az)*cos(elev),sin(elev),cos(az)*cos(elev)]
    function use(pass){
      gl.useProgram(pass.program)
      const u=pass.uniforms
      gl.uniformMatrix3fv(u.view,false,view)
      gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.light,light)
      gl.uniform2f(u.lens,2*focal/W,2*focal/H)
      gl.uniform1f(u.clockZ,z)
      gl.uniform3fv(u.car,target);gl.uniform1f(u.heading,yaw)
    }
    const model=rotate(bodyYaw,-bank*(bird?cfg.animal.roll:flight?.43:.034),size)
    function draw(object,transform,origin,pass=solid){
      gl.bindVertexArray(object.vao)
      gl.uniformMatrix3fv(pass.uniforms.model,false,transform)
      gl.uniform3fv(pass.uniforms.origin,origin)
      gl.drawArrays(gl.TRIANGLES,0,object.count)
    }
    const u=solid.uniforms
    if(depth){
      const frame=sunFrame(light,target,span,mapSize)
      function setSun(uniforms){
        gl.uniformMatrix3fv(uniforms.sunBasis,false,frame.basis)
        gl.uniform3fv(uniforms.sunCenter,frame.center)
        gl.uniform1f(uniforms.span,span)
      }
      use(depth)
      setSun(depth.uniforms)
      function fill(begin,sun){
        if(!begin())return 0
        gl.uniform1f(depth.uniforms.sunPass,sun)
        draw(ground,identity,[0,0,0],depth)
        // Both silhouette-mask renders must have identical ground lighting.
        if(!bird)draw(vehicle,model,target,depth)
        return 1
      }
      const ao=fx.ao?fill(cameraDepth,0):0
      const shade=(fx.shadows||fx.fog)?fill(lightDepth,1):0
      use(sky)
      setSun(sky.uniforms)
      gl.uniform1i(sky.uniforms.sunDepth,4)
      gl.uniform1f(sky.uniforms.fogOn,fx.fog?shade:0)
      use(solid)
      setSun(u)
      gl.uniform1f(u.fogOn,fx.fog?shade:0)
      gl.uniform1i(u.sceneDepth,3)
      gl.uniform1i(u.sunDepth,4)
      gl.uniform2f(u.lighting,ao,fx.shadows?shade:0)
    }else use(solid)
    gl.uniform1f(u.transmission,+fx.transmission)
    gl.uniform4f(u.effects,+fx.grain,+fx.normal,+fx.rough,+fx.rim)
    const reflect=mirror && fx.reflect && mirror(W,H,fx.scale)
    if(reflect){
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform1f(u.mirrored,1)
      gl.uniform3f(u.eye,eye[0],eye[1],eye[2])
      draw(ground,identity,[0,0,0])
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.viewport(0,0,W,H)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    use(sky)
    if(bird&&detail){
      gl.uniform1f(sky.uniforms.waterTime,state.waterTime)
      gl.uniform1f(sky.uniforms.caustics,+fx.caustics)
    }
    gl.uniform1i(sky.uniforms.mirrorTex,2)
    gl.uniform1f(sky.uniforms.reflectOn,reflect?1:0)
    gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3)
    use(solid)
    gl.uniform1f(u.mirrored,0)
    draw(ground,identity,[0,0,0])
    if(show&&!pov){
      if(bird)gl.uniform3f(solid.uniforms.motion,state.phase*2*Math.PI,state.power,bank)
      draw(vehicle,model,target)
    }
    ctx.drawImage(layer,0,0)
  }
}
