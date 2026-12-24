// Low-poly local space: +Y up, +Z forward. All geometry is built once.
function vehicleMesh(flight,paint) {
  const data=[]
  function face(hex,light,a,b,c,d) {
    const rgb=hex.slice(1).match(/../g).map(v=>Math.min(1,light*parseInt(v,16)/255))
    for(const p of d?[a,b,c,a,c,d]:[a,b,c])data.push(...p,...rgb)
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
    for(let i=start;i<data.length;i+=6)data[i]+=x
  }
  const dark='#1c1931',ivory='#fff3bc',glass='#343055'
  if(!flight){
    for(const side of [-1,1])for(const z of [-.95,1.1])
      box(dark,.74*side,-.27,z,.31,.51,.57)
    hull(paint,[[-1.35,.83,-.32,.07],[-1.2,.94,-.32,.16],
                [.74,.9,-.33,.13],[1.57,.81,-.26,-.03]])
    hull(glass,[[-1.03,.76,.157,.16],[-.24,.74,.15,.51,.60],
                [.51,.74,.14,.51,.59],[1.02,.74,.12,.14]])
    box(paint,0,.524,.14,1.23,.052,.83)
    box(dark,0,-.086,-1.365,1.61,.19,.048)
    box(dark,0,-.312,-1.375,1.52,.087,.07)
    box(ivory,0,-.124,-1.398,.31,.129,.025)
    for(const s of [-1,1]){
      face(paint,1.2,[s*.71,.17,-1.06],[s*.8,.17,-1.06],
           [s*.63,.55,-.28],[s*.56,.55,-.28])
      for(let i=0;i<3;i++)box('#ff5942',s*(.39+i*.14),-.064,-1.4,.105,.11,.02)
      box('#c7bfd0',s*.61,-.32,-1.42,.14,.06,.07)
      box(paint,s*.96,.17,.46,.19,.08,.11)
      box(dark,s*.58,.19,-1.21,.04,.11,.06)
    }
    box(paint,0,.25,-1.22,1.74,.045,.14)
    box('#ffa96a',0,.078,-1.36,1.62,.022,.023)
  }else{
    // Tapered fuselage, canopy, wings, nacelles and tail surfaces.
    hull(paint,[[-.88,.028,-.04,.032],[-.28,.105,-.094,.106,.08],
                [.42,.126,-.111,.126,.081],[.73,.063,-.056,.064]])
    hull(glass,[[-.3,.062,.078,.09],[.063,.087,.08,.21,.053],
                [.29,.085,.08,.191,.05],[.48,.06,.084,.09]])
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
      box(dark,.39*s,-.026,.161,.135,.14,.39)
      box(paint,.39*s,-.024,.316,.147,.154,.115)
      box(ivory,.39*s,-.018,-.045,.095,.08,.022)
    }
    for(const s of [-1,1])
      face(ivory,s>0?.76:1,[s*.016,.01,-.86],[s*.016,.282,-.829],
           [s*.016,.282,-.74],[s*.016,.03,-.42])
    box(paint,0,.187,-.792,.036,.046,.11)
  }
  return new Float32Array(data)
}

function createVehicleRenderer(flight,paint) {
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
      tint=color;
    }`)
  shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision mediump float;
    in vec3 tint;
    out vec4 rgba;
    void main(){rgba=vec4(tint,1.0);}`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  const vertices=vehicleMesh(flight,paint)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
  for(let i=0;i<2;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)
  }
  gl.enable(gl.DEPTH_TEST)
  const view=gl.getUniformLocation(program,'view')
  return (ctx,bank)=>{
    if(gl.isContextLost())return false
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform3f(view,flight?-bank*.39:-bank*.025,-bank*(flight?.14:.18),flight?.28:.21)
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/6)
    ctx.drawImage(layer,-130,-130,260,260)
    return true
  }
}
