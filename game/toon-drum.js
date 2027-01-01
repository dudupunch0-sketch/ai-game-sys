// Orthographic turntable. Keep the asset's geometry, UVs and paint in both passes.
function toonDrum(canvas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
  if(!gl)throw new Error('WebGL 2를 사용할 수 없습니다.')
  const program=gl.createProgram()
  function shader(type,source){
    const s=gl.createShader(type)
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+source)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(program,s)
    gl.deleteShader(s)
  }
  shader(gl.VERTEX_SHADER,`
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec2 texcoord;
    uniform mat3 rotation;
    uniform vec2 scale,stroke;
    out vec3 local,N;
    out vec2 uv;
    void main(){
      local=position;
      N=rotation*normal;
      uv=texcoord;
      vec3 p=rotation*position;
      // Offset copies in screen space keep even the hard cap edges closed.
      float a=float(gl_InstanceID)*6.2831853/12.;
      gl_Position=vec4(scale*p.xy+stroke*vec2(cos(a),sin(a)),-.6*p.z,1.);
    }`)
  shader(gl.FRAGMENT_SHADER,`
    in vec3 local,N;
    in vec2 uv;
    out vec4 color;
    uniform mat3 rotation;
    uniform sampler2D reliefMap;
    uniform int drumPass;
    uniform vec3 light,finish;
    uniform bool contour,rim,hatch,customFinish;
    ${drumShader}

    float band(float value,float edge){
      float w=max(.001,.65*fwidth(value));
      return smoothstep(edge-w,edge+w,value);
    }
    float strokes(){
      // Integer turns close the diagonal across the duplicated UV meridian.
      float phase=uv.x*56.-local.y*13.;
      float footprint=max(fwidth(phase),.001);
      float taper=.5+.5*sin(6.2831853*(uv.x*19.+local.y*3.));
      float width=.035+.13*taper;
      float d=abs(fract(phase)-.5);
      return (1.-smoothstep(width-.5*footprint,width+.5*footprint,d))*
             (1.-smoothstep(.45,.95,footprint));
    }
    void main(){
      vec3 ink=vec3(.065,.066,.135);
      if(contour){color=vec4(ink,1.);return;}
      vec3 n=normalize(N);
      vec3 paint=shadeDrum(local,n,light,rotation,uv,finish.x,finish.y,finish.z,true);
      if(drumPass==0){color=vec4(paint,1.);return;}

      float key=dot(n,light);
      float mid=band(key,.22),bright=band(key,.65);
      vec3 shadow=paint*vec3(.44,.39,.52)+vec3(.065,.018,.105);
      vec3 body=mix(shadow,paint*vec3(.8,.91,1.),mid);
      body=mix(body,paint*vec3(1.,1.38,1.24)+vec3(.055,.046,.022),bright);
      vec3 face=transpose(rotation)*n;
      float side=1.-smoothstep(.25,.8,abs(face.y));
      float lines=strokes()*side*(1.-bright)*(1.-.57*mid);
      if(hatch)body=mix(body,ink,.84*lines);

      // Narrow lacquer glint and a warm grazing light on the far side.
      float gloss=dot(n,normalize(light+vec3(0.,0.,1.)));
      float cutoff=customFinish?.9995-.026*drumFinish.x*drumFinish.x:.998;
      float strength=customFinish?mix(.83,.19,drumFinish.x)+.16*drumFinish.y:.68;
      body=mix(body,vec3(.81,1.,.91),strength*band(gloss,cutoff));
      float edge=1.-band(n.z,.205+.105*max(0.,-n.x*light.x));
      if(rim)body=mix(body,vec3(1.,.77,.42),edge*.96);
      color=vec4(body,1.);
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const uniform=name=>gl.getUniformLocation(program,name)
  const {vertices,normals,uvs,faces}=drumMesh
  for(const [index,data] of [vertices,normals,uvs].entries()){
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data.flat()),gl.STATIC_DRAW)
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index,data[0].length,gl.FLOAT,false,0,0)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces.flat()),gl.STATIC_DRAW)

  // Stable repeating enamel grain. Mipmaps suppress shimmer as the drum turns.
  let seed=931
  const grain=Uint8Array.from({length:256*256*4},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed>>>24
  })
  const original=gl.createTexture()
  let shared
  gl.bindTexture(gl.TEXTURE_2D,original)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,grain)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.enable(gl.CULL_FACE)
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(.985,.965,.912,1)
  const count=faces.length*3
  return function draw({finish=null,angle=0,light=0,cel=true,outline=true,rim=true,hatch=true}={}){
    const {width:w,height:h}=canvas
    if(!w||!h)return
    const scale=Math.min(w/1.62,h/2.59)*2
    const yaw=angle*Math.PI/180-.55,c=Math.cos(yaw),s=Math.sin(yaw)
    const a=Math.cos(.36),b=Math.sin(.36),l=light*Math.PI/180
    gl.viewport(0,0,w,h)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix3fv(uniform('rotation'),false,[c,b*s,-a*s,0,a,b,s,-b*c,a*c])
    gl.uniform2f(uniform('scale'),scale/w,scale/h)
    gl.uniform3f(uniform('light'),a*Math.sin(l),b,a*Math.cos(l))
    if(finish&&!shared){
      shared=gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D,shared)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,surfaceTile(731))
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    }
    gl.bindTexture(gl.TEXTURE_2D,finish?shared:original)
    gl.uniform1i(uniform('customFinish'),!!finish)
    gl.uniform3f(uniform('finish'),(finish?.rough??32)/100,(finish?.wear??34)/100,(finish?.metal??90)/100)
    gl.uniform1i(uniform('drumPass'),cel?4:0)
    gl.uniform1i(uniform('rim'),rim)
    gl.uniform1i(uniform('hatch'),hatch)
    if(cel&&outline){
      const px=2.6*w/(canvas.clientWidth||w)
      gl.uniform2f(uniform('stroke'),2*px/w,2*px/h)
      gl.uniform1i(uniform('contour'),1)
      gl.drawElementsInstanced(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0,12)
      gl.clear(gl.DEPTH_BUFFER_BIT)
    }
    gl.uniform2f(uniform('stroke'),0,0)
    gl.uniform1i(uniform('contour'),0)
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
  }
}
