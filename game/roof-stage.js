// Fixed dusk lighting. One static vertex buffer for the shared orbit camera.
function roofStage(canvas){
  const gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true})
  if(!gl)throw Error('이 장면은 WebGL 2가 필요합니다.')
  const data=[],colors=new Map()
  const sub=(a,b)=>a.map((v,i)=>v-b[i])
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
  const unit=v=>{const n=Math.hypot(...v)||1;return v.map(a=>a/n)}
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  function tri(a,b,c,color){
    if(!colors.has(color)){
      const value=parseInt(color.slice(1),16)
      colors.set(color,[(value>>16)/255,((value>>8)&255)/255,(value&255)/255])
    }
    const rgb=colors.get(color)
    const n=unit(cross(sub(b,a),sub(c,a)))
    for(const v of [a,b,c])data.push(...v,...rgb,...n)
  }
  function quad(a,b,c,d,color){tri(a,b,c,color);tri(c,d,a,color)}
  function box([x,y,z],[w,h,d],color){
    const p=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2])
    for(const [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[0,4,5,1],[2,6,7,3],[0,2,6,4],[1,3,7,5]])
      quad(p[a],p[b],p[c],p[d],color)
  }
  function rod(a,b,r,color,sides=8){
    const v=unit(sub(b,a)),u=unit(cross(v,Math.abs(v[1])>.95?[1,0,0]:[0,1,0])),w=cross(v,u)
    function ring(p,t){return p.map((k,i)=>k+r*(u[i]*Math.cos(t)+w[i]*Math.sin(t)))}
    let f=ring(a,0),g=ring(b,0)
    for(let i=1;i<=sides;i++){
      const angle=i*2*Math.PI/sides,h=ring(a,angle),j=ring(b,angle)
      quad(f,g,j,h,color);tri(a,f,h,color);tri(b,g,j,color)
      f=h;g=j
    }
  }
  function ball([x,y,z],[rx,ry,rz],color,sides=10){
    const rows=Math.ceil(sides/2)
    function point(i,j){
      const a=i*2*Math.PI/sides,t=Math.PI*(j/rows-.5)
      return [x+rx*Math.cos(a)*Math.cos(t),y+ry*Math.sin(t),z+rz*Math.sin(a)*Math.cos(t)]
    }
    for(let i=0;i<sides;i++)for(let j=0;j<rows;j++)
      quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),color)
  }
  const mesh={tri,quad,box,rod,ball}
  const village=roofVillage(mesh)
  const scenery=data.length/9
  function actor(pose){
    const start=data.length/9,blade=[]
    const points=roofWarrior(mesh,pose,(...triangle)=>blade.push(triangle))
    return {start,blade,count:data.length/9-start,marks:{...village,...points}}
  }
  const idle=actor(false),thrust=actor(true),bold=actor('bold')
  // Collision and joint references always come from the unscaled pose.
  const anchors=thrust.marks
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
  data.length=0
  function program(vs,fs){
    const program=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    return program
  }
  const math=perspectiveMath()
  const axes='uniform vec3 front,right,up; uniform vec2 scale; uniform float shift;'
  const sky=program(axes+`
    out vec3 ray;
    void main(){
      vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      ray=front+right*(p.x-2.*shift)/scale.x+up*p.y/scale.y;
      gl_Position=vec4(p,0.,1.);
    }`,`
    in vec3 ray;
    out vec4 outColor;
    float noise(float t){return fract(sin(t*18.143)*32134.23);}
    float ridge(float t){
      float i=floor(t);
      return mix(noise(i),noise(i+1.),smoothstep(0.,1.,fract(t)));
    }
    void main(){
      vec3 v=normalize(ray);
      float h=v.y,x=atan(v.x,v.z);
      float sun=distance(v,normalize(vec3(-.50,.164,1.)));
      vec3 c=mix(vec3(1.,.812,.591),vec3(.93,.48,.44),smoothstep(.015,.36,h));
      c=mix(c,vec3(.24,.24,.43),smoothstep(.24,.69,h));
      c+=vec3(.17,.115,.06)*exp(-5.*sun);
      c=mix(c,vec3(1.,.96,.79),1.-smoothstep(.081,.084,sun));
      float mist=ridge(x*4.+2.)+.38*ridge(x*15.-2.)+.18*ridge(x*54.);
      if(h<.009+.105*mist)c=mix(vec3(.99,.69,.55),vec3(.7,.4,.46),smoothstep(.0,.3,h));
      if(h<-.04+.132*(ridge(x*6.)+.3*ridge(x*23.)+.16*ridge(x*95.)))
        c=mix(vec3(.84,.54,.51),vec3(.43,.33,.45),smoothstep(-.07,.14,h));
      if(h<-.073+.11*ridge(x*9.+5.)+.028*ridge(x*127.))c=vec3(.4,.34,.43);
      outColor=vec4(c,1.);
    }`)
  const solids=program(axes+`
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 color;
    layout(location=2) in vec3 normal;
    uniform vec3 eye;
    out vec3 rgb,delta;
    void main(){
      vec3 d=pos-eye;
      float z=dot(d,front);
      gl_Position=vec4(vec2(dot(d,right),dot(d,up))*scale+vec2(2.*shift*z,0.),z*1.001-.101,z);
      vec3 n=dot(normal,d)>0.?-normal:normal;
      float key=max(0.,dot(n,normalize(vec3(-.65,.65,.32))));
      rgb=color*(vec3(.77,.75,.84)+max(n.y,0.)*.16+key*vec3(.45,.31,.14))
          +key*vec3(.095,.041,.017);
      delta=d;
    }`,`
    in vec3 rgb,delta;
    out vec4 outColor;
    void main(){
      float fog=1.-exp(-max(length(delta)-5.,0.)*.05);
      outColor=vec4(mix(rgb,vec3(.96,.65,.54),fog),1.);
    }`)
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,12*i)
  }
  function draw(pose,variant){
    const {start,count,marks,blade}=variant==='bold'?bold:variant==='thrust'?thrust:idle
    const {pos,shift=0}=pose
    const {front,right,up}=math.basis(pose)
    const w=canvas.width,h=canvas.height
    const cam=math.lens(w,h,shift,pose.zoom)
    gl.viewport(0,0,w,h)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    for(const shader of [sky,solids]){
      gl.useProgram(shader)
      for(const [name,v] of Object.entries({front,right,up}))
        gl.uniform3fv(gl.getUniformLocation(shader,name),v)
      gl.uniform2fv(gl.getUniformLocation(shader,'scale'),cam.scale)
      gl.uniform1f(gl.getUniformLocation(shader,'shift'),shift)
      if(shader===sky){
        gl.disable(gl.DEPTH_TEST)
        gl.drawArrays(gl.TRIANGLES,0,3)
      }else{
        gl.enable(gl.DEPTH_TEST)
        gl.uniform3fv(gl.getUniformLocation(shader,'eye'),pos)
        gl.drawArrays(gl.TRIANGLES,0,scenery)
        gl.drawArrays(gl.TRIANGLES,start,count)
      }
    }
    const projected={}
    for(const [name,point] of Object.entries(marks)){
      const [sx,sy]=math.project(point,pos,{front,right,up},cam)
      projected[name]=[sx,sy]
    }
    if(blade.length)projected.blade=blade.map(triangle=>triangle.map(p=>
      math.project(p,pos,{front,right,up},cam)))
    return projected
  }
  let warp
  function curve(mode,focal,overscan){
    warp??=curvePass(gl)
    warp(mode,focal,overscan)
  }
  return {draw,marks:idle.marks,anchors,curve,guides:(pose,w,h)=>math.guides(pose,w,h)}
}
