// Low-poly local space: +Y up, +Z forward. All geometry is built once.
function vehicleMesh(flight,paint) {
  const data=[]
  const dark='#151729',ivory='#ffe3aa',glass='#303459'
  const rubber='#12111b',chrome='#b5adb3',lamp='#ff4434'
  const material=hex=>hex===glass?1:hex===rubber?2:hex===chrome?3:hex===lamp?4:hex===paint?5:0
  function face(hex,light,a,b,c,d) {
    const rgb=hex.slice(1).match(/../g).map(v=>Math.min(1,light*parseInt(v,16)/255))
    for(const p of d?[a,b,c,a,c,d]:[a,b,c])data.push(...p,...rgb,material(hex))
  }
  // Connect successive horizontal profiles, shading the four sides separately.
  function hull(color,sections) {
    let last
    for(const [z,w,low,high,topWidth=w] of sections){
      const next=[[-w,low,z],[w,low,z],[topWidth,high,z],[-topWidth,high,z]]
      if(!last)face(color,.91,...next)
      else for(let i=0;i<4;i++){
        const j=(i+1)%4
        face(color,[.47,.68,1.18,.94][i],last[i],last[j],next[j],next[i])
      }
      last=next
    }
    face(color,.8,...last)
  }
  function box(col,x,y,z,w,h,d) {
    const start=data.length
    hull(col,[z-d/2,z+d/2].map(t=>[t,w/2,y-h/2,y+h/2]))
    for(let i=start;i<data.length;i+=7)data[i]+=x
  }
  // Varying elliptical profiles cut across the forward or wheel axis.
  function lathe(col,x,y,z,rings,axle=false,steps=20){
    let last
    for(const [offset,w,h=w] of rings){
      const ring=Array.from({length:steps},(_,i)=>{
        const a=i*Math.PI*2/steps, u=Math.cos(a)*w, v=Math.sin(a)*h
        return axle?[x+offset,y+v,z+u]:[x+u,y+v,z+offset]
      })
      if(last)for(let i=0;i<steps;i++){
        const j=(i+1)%steps
        face(col,1,last[i],last[j],ring[j],ring[i])
      }
      last=ring
    }
  }
  if(!flight){
    for(const side of [-1,1])for(const z of [-.95,1.1]){
      lathe(rubber,.76*side,-.257,z,[[-.161,0],[-.161,.225],[-.125,.284],[.125,.284],[.161,.225],[.161,0]],true)
      lathe(chrome,.93*side,-.257,z,[[-.016,0],[-.016,.16],[.016,.16],[.016,0]],true)
    }
    hull(paint,[[-1.39,.78,-.28,.06],[-1.34,.91,-.33,.11,.85],[-1.18,.94,-.32,.16,.84],
                [.74,.9,-.33,.13],[1.57,.81,-.26,-.03]])
    hull(glass,[[-1.03,.76,.157,.16],[-.24,.74,.15,.51,.60],
                [.51,.74,.14,.51,.59],[1.02,.74,.12,.14]])
    box(paint,0,.524,.14,1.23,.052,.83)
    box(dark,0,-.086,-1.402,1.61,.19,.048)
    box(dark,0,-.312,-1.375,1.52,.087,.07)
    box(ivory,0,-.124,-1.445,.31,.129,.025)
    for(const s of [-1,1]){
      face(paint,1.2,[s*.71,.17,-1.06],[s*.8,.17,-1.06],
           [s*.63,.55,-.28],[s*.56,.55,-.28])
      for(let i=0;i<2;i++){
        lathe(lamp,s*(.44+i*.218),-.077,-1.439,[[0,0],[0,.081],[.01,.085]])
        lathe('#a8141c',s*(.44+i*.218),-.077,-1.443,[[0,0],[0,.048]])
      }
      for(let j=0;j<5;j++)box(dark,s*(.235+j*.057),-.288,-1.399,.023,.096,.068)
      lathe(chrome,s*.55,-.327,-1.45,[[0,.065],[.12,.065]])
      lathe(rubber,s*.55,-.327,-1.451,[[0,0],[0,.048]])
      box(chrome,s*.81,-.231,-1.37,.09,.035,.038)
      box(paint,s*.96,.17,.46,.19,.08,.11)
      box(dark,s*.58,.19,-1.21,.04,.11,.06)
    }
    box(paint,0,.25,-1.22,1.74,.045,.14)
    box(chrome,0,.078,-1.376,1.6,.019,.027)
    for(let i=0;i<4;i++)box(dark,0,.21+i*.049,-.939+i*.111,1.29-i*.036,.014,.036)
    box(lamp,0,.227,-1.3,.46,.044,.022)
  }else{
    // Tapered fuselage, canopy, wings, nacelles and tail surfaces.
    lathe(paint,0,0,0,[[-.93,0],[-.8,.039,.049],[-.21,.116,.129],[.31,.131,.139],[.61,.09],[.74,0]])
    lathe(glass,0,.098,0,[[-.34,0],[.01,.099,.131],[.23,.095,.12],[.48,0]])
    lathe(chrome,0,.098,0,[[.11,.102,.132],[.127,.102,.132]])
    for(const s of [-1,1]){
      const chord=(x,y,a,b)=>[[x*s,y,a],[x*s,y,b],[x*s,y-.042,b],[x*s,y-.042,a]]
      let prev=chord(.04,.017,-.184,.34)
      for(const [x,y,a,b,col] of [[.82,.079,.002,.27,ivory],[.9,.088,.021,.26,paint],
                                  [.98,.096,.049,.244,ivory],[1.05,.112,.085,.219,paint]]){
        const next=chord(x,y,a,b)
        for(let i=0;i<4;i++){
          const j=(i+1)%4
          face(col,[1,.6,.7,.68][i],prev[i],prev[j],next[j],next[i])
        }
        prev=next
      }
      face(paint,1,[0,.036,-.82],[s*.39,.078,-.78],[s*.39,.078,-.69],[0,.04,-.50])
      const engine=.39*s
      lathe(paint,engine,-.023,0,[[-.165,0],[-.1,.066],[.13,.091],[.36,.086],[.42,0]])
      lathe(chrome,engine,-.023,0,[[.32,.09],[.358,.09]])
      lathe(dark,engine,-.023,0,[[-.155,0],[-.155,.043],[-.10,.05]])
      box(lamp,1.027*s,.11,.15,.033,.02,.045)
      face(dark,1,[s*.52,.061,.01],[s*.93,.101,.092],[s*.93,.101,.098],[s*.52,.061,.017])
    }
    for(const s of [-1,1])
      face(ivory,s>0?.76:1,[s*.016,.01,-.86],[s*.016,.282,-.829],
           [s*.016,.282,-.74],[s*.016,.03,-.42])
    box(paint,0,.187,-.792,.036,.046,.11)
  }
  return new Float32Array(data)
}

function createVehicleRenderer(flight,paint,sun) {
  if(typeof document==='undefined')return null
  const layer=document.createElement('canvas')
  layer.width=layer.height=512
  const gl=layer.getContext('webgl2',{alpha:true,antialias:true})
  if(!gl)return null
  const program=gl.createProgram()
  function shader(type,src) {
    const sh=gl.createShader(type)
    gl.shaderSource(sh,src)
    gl.compileShader(sh)
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
    gl.attachShader(program,sh)
    gl.deleteShader(sh)
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 color;
    layout(location=2) in float kind;
    flat out float matId;
    out vec3 pos;
    uniform vec3 view;
    out vec3 tint;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      vec3 p=position;
      p.xy=turn(view.x)*p.xy;
      p.xz=turn(view.y)*p.xz;
      p.yz=turn(-view.z)*p.yz;
      float depth=6.0+p.z;
      gl_Position=vec4(4.5*p.xy,1.5*p.z,depth);
      tint=color;pos=p;matId=kind;
    }`)
  shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 pos;
    flat in float matId;
    uniform float sunSide;
    in vec3 tint;
    out vec4 rgba;
    void main(){
      vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
      vec3 V=normalize(vec3(0.,0.,-6.)-pos);
      if(dot(N,V)<0.)N=-N;
      vec3 L=normalize(vec3(sunSide,.43,.79));
      vec3 H=normalize(V+L);
      float ndl=max(dot(N,L),0.);
      float rim=pow(1.-max(dot(N,V),0.),3.);
      vec3 amber=vec3(1.,.71,.38);
      vec3 reflection=reflect(-V,N);
      vec3 sky=mix(vec3(.10,.09,.18),vec3(.98,.56,.35),smoothstep(-.3,.18,reflection.y));
      sky=mix(sky,vec3(.25,.42,.69),smoothstep(.2,1.,reflection.y));
      float shine=pow(max(dot(N,H),0.),38.);
      vec3 value=tint*(vec3(.63,.56,.66)+amber*ndl*.68+max(N.y,0.)*.26);
      if(matId==1.){
        float band=smoothstep(.11,.30,pos.y+.08*pos.x);
        value=mix(vec3(.048,.055,.13),sky,.28+.5*rim);
        value+=vec3(.26,.12,.11)*band;
        value+=amber*.21*smoothstep(.66,.91,reflection.y)+shine;
      }else if(matId==2.){
        value=tint*(.6+.55*ndl)+rim*.08;
      }else if(matId==3.){
        value=sky*.86+.19+shine;
      }else if(matId==4.){
        value=vec3(1.,.25,.09)+amber*.3;
      }else if(matId==5.){
        value+=sky*(.08+.32*rim)+amber*(.7*shine+.08*max(0.,N.y));
      }
      rgba=vec4(value,1.);
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  const vertices=vehicleMesh(flight,paint)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12)
  }
  gl.uniform1f(gl.getUniformLocation(program,'sunSide'),(sun-.5)*2.7)
  gl.enable(gl.DEPTH_TEST)
  const view=gl.getUniformLocation(program,'view')
  return (ctx,bank)=>{
    if(gl.isContextLost())return false
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform3f(view,flight?-bank*.39:-bank*.025,-bank*(flight?.14:.18),flight?.28:.21)
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/7)
    ctx.drawImage(layer,-130,-130,260,260)
    return true
  }
}
