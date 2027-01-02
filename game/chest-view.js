// Shared by the asset studio and Moonfall. Geometry is built only on first use.
function chestView(canvas,model=createChestMesh()){
  const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true})
  if(!gl)throw Error('보물상자 표시에 WebGL 2가 필요합니다.')
  const program=gl.createProgram()
  function attach(type,source){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,'#version 300 es\n'+source)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,`
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 tex;
    layout(location=3) in vec2 part;
    layout(location=4) in vec2 atlas;
    centroid out vec2 atlasUV;
    uniform bool baking;
    uniform vec3 hinge,camera;
    uniform float angle;
    out vec3 N,edge;
    out vec2 uv;
    flat out int material;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      atlasUV=atlas;
      uv=tex;
      material=int(part.x);
      if(baking){
        gl_Position=vec4(atlas*2.-1.,0.,1.);
        return;
      }
      vec3 p=position;
      N=normal;
      if(part.y>.5){
        p.yz=hinge.yz+turn(angle)*(p.yz-hinge.yz);
        N.yz=turn(angle)*N.yz;
      }
      p-=vec3(0.,.48,-.20);
      p.xz=turn(camera.x)*p.xz;
      p.yz=turn(camera.y)*p.yz;
      N.xz=turn(camera.x)*N.xz;
      N.yz=turn(camera.y)*N.yz;
      edge=mat3(1.)[gl_VertexID%3];
      gl_Position=vec4(p.xy*camera.z,-p.z*.35,1.);
    }`)
  attach(gl.FRAGMENT_SHADER,`
    precision highp float;
    in vec3 N,edge;
    in vec2 uv;
    flat in int material;
    centroid in vec2 atlasUV;
    uniform sampler2D tile,stainMap;
    uniform bool baking,hasMask;
    uniform float side,wear,rough;
    uniform bool wire;
    uniform int mode;
    out vec4 color;
    void main(){
      vec4 t=texture(tile,uv*.61);
      float stain=material==3?0.:wear*smoothstep(.57,.91,t.a);
      if(baking){
        color=vec4(vec3(stain),1.);
        return;
      }
      vec3 wood=vec3(.51,.18,.052),brass=vec3(.94,.61,.22);
      vec3 iron=vec3(.17,.195,.22),gold=vec3(1.,.72,.14);
      vec3 base=material==0?wood:material==1?brass:material==2?iron:gold;
      vec3 rgb=base;
      if(mode==2){
        float check=mod(floor(uv.x*10.)+floor(uv.y*10.),2.);
        rgb=mix(vec3(.05,.12,.16),vec3(.86,.94,.85),check);
      }else if(mode==0){
        float roughness=rough;
        if(hasMask&&material!=3)stain=texture(stainMap,vec2(atlasUV.x,1.-atlasUV.y)).r;
        if(material==0){
          float rings=sin(145.*uv.y+3.*sin(uv.x*4.+uv.y*7.)+t.a*5.);
          base*=.88+.13*rings+.32*(t.a-.6);
          base=mix(base,vec3(.54,.39,.29),stain*.75);
          roughness+=.25;
        }else if(material==1){
          base=mix(base,vec3(.13,.37,.325),stain*.86);
          roughness+=stain*.4;
        }else if(material==2){
          base=mix(base,vec3(.53,.20,.065),stain);
          roughness+=stain*.5;
        }else roughness*=.55;
        vec3 n=normalize(N);
        vec3 light=normalize(vec3(side,.95*abs(side),.72));
        float key=max(0.,dot(n,light));
        float r=clamp(roughness+.17*(t.b-.5),.06,1.);
        vec3 ray=reflect(vec3(0.,0.,-1.),n);
        float strip=1.-smoothstep(.05,.09+r*.5,abs(ray.x+.55));
        float spec=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),mix(120.,6.,r));
        float metal=material==0?0.:material==3?1.:1.-stain;
        float sheen=(spec+strip*.53+.24*max(0.,ray.y))*(1.-r*.87);
        rgb=base*(vec3(.48,.47,.49)+.63*key+.13*n.y)
          +mix(vec3(.08),base,metal)*sheen;
        if(material==3)rgb=vec3(1.,.68,.15)*(vec3(.42)+.42*key+.13*t.a+.25*sheen);
      }
      if(wire){
        vec3 d=smoothstep(vec3(0.),1.25*fwidth(edge),edge);
        rgb=mix(vec3(.42,1.,.84),rgb,min(d.x,min(d.y,d.z)));
      }
      color=vec4(rgb,1.);
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  const indices=model.faces.flat()
  for(const [slot,data] of [model.vertices,model.normals,model.uvs,model.parts].entries()){
    const width=data[0].length,values=new Float32Array(indices.length*width)
    indices.forEach((i,j)=>values.set(data[i],j*width))
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW)
    gl.enableVertexAttribArray(slot)
    gl.vertexAttribPointer(slot,width,gl.FLOAT,false,0,0)
  }
  const tile=gl.createTexture()
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D,tile)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,surfaceTile(731))
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.activeTexture(gl.TEXTURE0)
  let atlasBuffer,currentAtlas,applyMask
  const u={}
  for(const key of ['tile','stainMap','baking','hasMask','hinge','camera','angle','side','wear','rough','wire','mode'])
    u[key]=gl.getUniformLocation(program,key)
  return ({open=0,yaw=.38,pitch=.47,zoom=1,side=-1,wear=.32,rough=.35,wire=false,mode=0,
           atlas,mask,baking=false}={})=>{
    gl.useProgram(program)
    gl.bindVertexArray(vao)
    if(atlas&&atlas!==currentAtlas){
      atlasBuffer??=gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER,atlasBuffer)
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(atlas.flat()),gl.STATIC_DRAW)
      gl.enableVertexAttribArray(4)
      gl.vertexAttribPointer(4,2,gl.FLOAT,false,0,0)
      currentAtlas=atlas
    }
    // The studio shares this context with other viewers.
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D,tile)
    const data=atlas&&!baking&&mask?mask:null
    if(data&&!applyMask)applyMask=weatherMask.texture(gl,2)
    applyMask?.(data)
    gl.activeTexture(gl.TEXTURE0)
    gl.uniform1i(u.stainMap,2)
    gl.uniform1i(u.hasMask,!!data)
    gl.uniform1i(u.baking,baking)
    gl.enable(gl.DEPTH_TEST)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform1i(u.tile,1)
    gl.uniform3fv(u.hinge,model.hinge)
    gl.uniform3f(u.camera,yaw,pitch,zoom*.68)
    gl.uniform1f(u.angle,model.angle(open))
    gl.uniform1f(u.side,side)
    gl.uniform1f(u.wear,wear)
    gl.uniform1f(u.rough,rough)
    gl.uniform1i(u.wire,wire)
    gl.uniform1i(u.mode,mode)
    gl.drawArrays(gl.TRIANGLES,0,indices.length)
  }
}

// Reversal starts from the last displayed pose. Never tick while hidden.
function chestMotion(paint){
  let value=0,target=0,frame=0
  function set(v,redraw=true){
    cancelAnimationFrame(frame)
    frame=0
    target=value=Math.min(1,Math.max(0,v))
    if(redraw)paint(value)
  }
  function toggle(){
    cancelAnimationFrame(frame)
    const from=value,start=performance.now()
    target=target===1?0:1
    const duration=Math.max(1,700*Math.abs(target-from))
    function tick(now){
      const f=Math.max(0,Math.min(1,(now-start)/duration))
      value=f===1?target:from+(target-from)*f*f*(3-2*f)
      frame=f===1?0:requestAnimationFrame(tick)
      paint(value)
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)set(target)
    else frame=requestAnimationFrame(tick)
  }
  return {toggle,set,stop:()=>cancelAnimationFrame(frame)}
}
