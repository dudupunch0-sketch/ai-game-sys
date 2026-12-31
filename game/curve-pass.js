// The scene fills the default framebuffer at focal / overscan pixels.
function curvePass(gl){
  const program=gl.createProgram()
  function attach(type,src){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER,`
    void main(){
      vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      gl_Position=vec4(p,0.,1.);
    }`)
  attach(gl.FRAGMENT_SHADER,`
    uniform sampler2D scene;
    uniform vec2 resolution;
    uniform float focal,overscan;
    uniform bool fish;
    out vec4 outColor;
    void main(){
      vec2 offset=gl_FragCoord.xy-resolution*.5;
      vec2 q=offset/focal;
      float denom=1.-.25*(fish?dot(q,q):q.x*q.x);
      outColor=texture(scene,.5+offset/(overscan*resolution*denom));
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  const loc=name=>gl.getUniformLocation(program,name)
  const resolution=loc('resolution'),focus=loc('focal'),scan=loc('overscan'),fish=loc('fish')
  const texture=gl.createTexture(),target=gl.TEXTURE_2D
  const previous=gl.getParameter(gl.TEXTURE_BINDING_2D)
  gl.bindTexture(target,texture)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.bindTexture(target,previous)
  let width=0,height=0
  return function apply(mode,focal,overscan){
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const active=gl.getParameter(gl.ACTIVE_TEXTURE),shader=gl.getParameter(gl.CURRENT_PROGRAM)
    const depth=gl.isEnabled(gl.DEPTH_TEST)
    gl.activeTexture(gl.TEXTURE0)
    const bound=gl.getParameter(gl.TEXTURE_BINDING_2D)
    gl.bindTexture(target,texture)
    if(width!==w||height!==h){
      gl.texImage2D(target,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      width=w
      height=h
    }
    gl.copyTexSubImage2D(target,0,0,0,0,0,w,h)
    gl.disable(gl.DEPTH_TEST)
    gl.useProgram(program)
    gl.uniform2f(resolution,w,h)
    gl.uniform1f(focus,focal)
    gl.uniform1f(scan,overscan)
    gl.uniform1i(fish,mode==='fish')
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(depth)gl.enable(gl.DEPTH_TEST)
    gl.useProgram(shader)
    gl.bindTexture(target,bound)
    gl.activeTexture(active)
  }
}
