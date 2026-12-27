// Depth-only passes share the actual mesh buffers. Unit 3 holds camera depth,
// unit 4 holds the light's orthographic view with hardware depth comparison.
function depthTarget(gl,unit,resolution,compare){
  const fb=gl.createFramebuffer(), texture=gl.createTexture(), t=gl.TEXTURE_2D
  gl.activeTexture(gl.TEXTURE0+unit)
  gl.bindTexture(t,texture)
  gl.texImage2D(t,0,gl.DEPTH_COMPONENT24,resolution,resolution,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(t,key,compare?gl.LINEAR:gl.NEAREST)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(t,key,gl.CLAMP_TO_EDGE)
  if(compare)gl.texParameteri(t,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,t,texture,0)
  gl.drawBuffers([gl.NONE])
  gl.readBuffer(gl.NONE)
  const ready=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  return ()=>{
    if(!ready)return false
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
    gl.viewport(0,0,resolution,resolution)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    return true
  }
}

// Snap the light origin in its own plane to prevent sub-texel drift.
function sunFrame(light,target,span,resolution){
  const [x,y,z]=light,h=Math.hypot(x,z)
  const right=[z/h,0,-x/h],up=[-x*y/h,h,-z*y/h]
  const axes=[right,up,light]
  const basis=[0,1,2].flatMap(i=>axes.map(axis=>axis[i]))
  const center=axes.map((axis,i)=>{
    const dot=axis.reduce((v,n,j)=>v+n*target[j],0)
    return i===2?dot:Math.round(dot*resolution/span)*span/resolution
  })
  return {basis,center}
}

const lightSpace=`
  uniform mat3 sunBasis;
  uniform vec3 sunCenter;
  uniform float span;
  vec3 fromSun(vec3 p){
    return (sunBasis*p-sunCenter)*vec3(2./span,2./span,-1./(span*1.6));
  }
`
const depthVertex=lightSpace+`
  layout(location=0) in vec3 position;
  layout(location=2) in float kind;
  uniform mat3 model;
  uniform vec3 origin;
  uniform float sunPass;
  void main(){
    vec3 p=model*position+origin;
    vec3 q=view*(p-eye);
    gl_Position=sunPass>.5?vec4(fromSun(p),1.):vec4(q.xy*lens,clipZ(q.z),q.z);
    if(kind==13.||kind==15.)gl_Position=vec4(2.,2.,2.,1.);
  }
`

const lightingShader=lightSpace+`
  uniform highp sampler2D sceneDepth;
  uniform highp sampler2DShadow sunDepth;
  uniform vec2 lighting;
  float occlusion(vec3 p,vec3 normal){
    vec3 q=view*(p-eye);
    vec3 n=view*normal;
    vec2 uv=.5+.5*q.xy*lens/q.z;
    float radius=clamp(.064*q.z,.42,3.6);
    vec2 dir=vec2(.924,.383);
    float sum=0.;
    for(int i=0;i<12;i++){
      float r=(float(i)+1.)/12.;
      vec2 st=uv+dir*lens*(.5*radius*r/q.z);
      dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
      if(any(lessThan(st,vec2(0.)))||any(greaterThan(st,vec2(1.))))continue;
      vec2 size=vec2(textureSize(sceneDepth,0));
      st=(floor(st*size)+.5)/size;
      float z=.1/(1.00005-texture(sceneDepth,st).r);
      vec3 delta=vec3((st*2.-1.)/lens,1.)*z-q;
      float d=length(delta);
      sum+=max(0.,(dot(n,delta)-.018*radius)/max(d,.001)-.045)
          *(1.-smoothstep(.32*radius,1.5*radius,d));
    }
    return min(.54,sum*.19)*(1.-smoothstep(48.,110.,q.z));
  }
  float castShade(vec3 p,vec3 n){
    vec3 uv=fromSun(p+n*span*.0015)*.5+.5;
    float fade=1.-smoothstep(.37,.49,max(abs(uv.x-.5),abs(uv.y-.5)));
    if(fade<=0.||uv.z<0.||uv.z>1.)return 0.;
    float lit=0.;
    float stepUV=1./float(textureSize(sunDepth,0).x);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
      lit+=texture(sunDepth,uv+vec3(vec2(i,j)*stepUV,-.00065));
    return fade*(1.-lit/9.);
  }
`

// Integrate only the direct sunlight scattered toward the camera.
// The sky and world use the same ray, clipped at water or solid geometry.
const fogShader=`
  uniform float fogOn;
  vec3 shafts(vec3 ray,float distanceToHit){
    if(fogOn<.5 || mirrored>.5)return vec3(0.);
    float facing=smoothstep(.38,1.,dot(ray,light));
    if(facing<=0.)return vec3(0.);
    float reach=min(distanceToHit,span*.72);
    vec3 start=fromSun(eye);
    vec3 delta=fromSun(eye+ray*reach)-start;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
    float sum=0.;
    for(int i=0;i<12;i++){
      float t=(float(i)+jitter)/12.;
      vec3 q=start+delta*t;
      float edge=max(max(abs(q.x),abs(q.y)),abs(q.z));
      float weight=1.-smoothstep(.74,.98,edge);
      float visible=texture(sunDepth,.5+.5*q);
      sum+=visible*weight*exp(-2.*t*reach/span);
    }
    return vec3(1.,.635,.315)*(.58*facing*facing*reach/span)*(sum/12.);
  }
`
