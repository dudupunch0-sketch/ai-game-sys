// Packed triangle stream, Blender Z up, camera looking along +Y.
(async () => {
  const canvas=document.getElementById('view')
  const yaw=document.getElementById('yaw')
  const light=document.getElementById('light')
  const presets=document.querySelectorAll('[data-yaw]')
  const status=document.getElementById('status')
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true})
  if(!gl)throw Error('WebGL 2를 지원하는 브라우저에서 열어 주세요.')
  if(typeof DecompressionStream==='undefined')throw Error('최신 브라우저에서 입체 모델을 열어 주세요.')
  const packed=Uint8Array.from(atob(window.faceMesh),c=>c.charCodeAt(0))
  const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
  const data=new Float32Array(await new Response(stream).arrayBuffer())
  if(!data.length || data.length%27)throw Error('입체 모델 데이터가 올바르지 않습니다.')

  const program=gl.createProgram()
  function attach(type,source){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+source)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,`
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 color;
    uniform vec2 orbit;
    uniform vec4 frame;
    uniform bool contour;
    out vec3 N,paint;
    void main(){
      mat2 turn=mat2(orbit.x,-orbit.y,orbit.y,orbit.x);
      vec3 local=position-frame.xyz;
      vec2 p=turn*local.xy;
      gl_Position=vec4(p.x/frame.w,local.z/frame.w,p.y/max(300.,frame.w*2.45),1.);
      N=vec3(turn*normal.xy,normal.z);
      if(contour){
        gl_Position.xy+=vec2(N.x,N.z)*.006;
        gl_Position.z+=.004;
      }
      paint=color;
    }`)
  attach(gl.FRAGMENT_SHADER,`
    in vec3 N,paint;
    uniform vec3 key;
    uniform bool contour;
    out vec4 pixel;
    void main(){
      if(contour){pixel=vec4(.105,.057,.124,1.);return;}
      vec3 n=normalize(N);
      float d=dot(n,key);
      float edge=max(.035,fwidth(d));
      float mid=smoothstep(.12-edge,.12+edge,d);
      float bright=smoothstep(.58-edge,.58+edge,d);
      vec3 tone=mix(vec3(.77,.62,.69),vec3(.97,.92,.94),mid);
      tone=mix(tone,vec3(1.035,1.01,.995),bright);
      vec3 rgb=paint*mix(tone,vec3(1.),.15);
      float rim=step(paint.r,.65)*smoothstep(.65,.92,1.-abs(n.y))*max(0.,d);
      pixel=vec4(rgb+rim*vec3(.42,.27,.19),1.);
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)
  }
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(.99,.975,.96,1)
  const orbit=gl.getUniformLocation(program,'orbit')
  const key=gl.getUniformLocation(program,'key')
  const contour=gl.getUniformLocation(program,'contour')
  function draw(){
    for(const range of [yaw,light]){
      document.querySelector('output[for='+range.id+']').value=range.value+'°'
    }
    for(const button of presets)button.setAttribute('aria-pressed',button.dataset.yaw===yaw.value)
    const a=yaw.value*Math.PI/180,l=light.value*Math.PI/180
    gl.uniform2f(orbit,Math.cos(a),Math.sin(a))
    gl.uniform3f(key,.8*Math.sin(l),-.8*Math.cos(l),.6)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.CULL_FACE)
    gl.cullFace(gl.FRONT)
    gl.uniform1i(contour,1)
    gl.drawArrays(gl.TRIANGLES,0,data.length/9)
    gl.disable(gl.CULL_FACE)
    gl.uniform1i(contour,0)
    gl.drawArrays(gl.TRIANGLES,0,data.length/9)
  }
  for(const button of presets)button.onclick=()=>{yaw.value=button.dataset.yaw;draw()}
  yaw.oninput=light.oninput=draw
  document.getElementById('reset').onclick=()=>{
    frame(frames[0])
    yaw.value=yaw.defaultValue
    light.value=light.defaultValue
    draw()
  }
  const frames=document.querySelectorAll('[data-frame]')
  function frame(button){
    const values=button ? button.dataset.frame.split(',').map(Number) : [0,0,0,122.5]
    gl.uniform4fv(gl.getUniformLocation(program,'frame'),values)
    for(const item of frames)item.setAttribute('aria-pressed',item===button)
  }
  for(const button of frames)button.onclick=()=>{frame(button);draw()}
  frame(frames[0])
  let origin,initial
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return
    origin=e.clientX
    initial=+yaw.value
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!e.isPrimary||!canvas.hasPointerCapture(e.pointerId))return
    yaw.value=initial-(e.clientX-origin)*180/canvas.clientWidth
    draw()
  }
  draw()
  canvas.dataset.ready='true'
  status.textContent=canvas.dataset.hint||'입체 모델을 좌우로 끌어 눈매와 턱선을 확인하세요.'
})().catch(error=>{
  document.getElementById('status').textContent='입체 모델을 표시할 수 없습니다. '+error.message
  document.querySelectorAll('button,input').forEach(el=>el.disabled=true)
})
