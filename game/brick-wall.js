// Standalone UV mesh path. +U right, +V up (bottom-left origin), +Z outward.
// Height is linear, 0 at the backing plane, 1 = 0.05 world units at strength 1.
const createBrickWall=(()=>{
  const W=960,H=640,step=4,depth=.05
  const clamp=x=>Math.max(0,Math.min(1,x))
  const smooth=x=>x*x*(3-2*x)
  const mix=(a,b,t)=>a+(b-a)*t
  function hash(x,y){
    let a=Math.imul(x,1597334677)^Math.imul(y,3812015801)
    a=Math.imul(a^(a>>>16),2246822519)
    return ((a^(a>>>13))>>>0)/4294967296-.5
  }
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),t=smooth(x-i)
    return mix(mix(hash(i,j),hash(i+1,j),t),
      mix(hash(i,j+1),hash(i+1,j+1),t),smooth(y-j))
  }

  // Geometric relief and granular surface detail are independent of pigmentation.
  function bake(){
    const coarse=new Float32Array(W*H),fine=new Float32Array(W*H)
    const albedo=new Uint8ClampedArray(W*H*4),height=new Uint8Array(W*H)
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=y*W+x,grain=hash(x,y),sand=noise(x/2.3,y/2.3)
      const grit=noise(x/5,y/5),cloud=noise(x/36,y/30)
      const streak=noise(x/17+cloud,y/4+grit)
      const v=y+3*noise(x/47,y/40)+2*grit+sand
      const row=Math.floor(v/80)
      const u=x+120*(row&1)+5*noise(y/41,x/42)+2*grit+sand
      const col=Math.floor(u/240),tint=hash(col+13,row),kiln=hash(row-8,col)
      const dx=Math.abs(u-col*240-120)-109,dy=Math.abs(v-row*80-40)-29
      const edge=6-Math.hypot(Math.max(dx,0),Math.max(dy,0))-Math.min(Math.max(dx,dy),0)
      const chip=Math.max(0,grit+streak*.5-.24)
      const d=edge-6*chip
      const clay=smooth(clamp((d+1+grain*2)/2))
      const bevel=smooth(clamp((d+2)/10))
      coarse[i]=mix(.13+grit*.06,.83+kiln*.17+cloud*.11+streak*.04,bevel)
      const pores=Math.max(0,sand*.65+grain*.7-.39)
      fine[i]=(sand*.044+grain*.019+grit*.04+streak*.028-pores*.24)*(1.4-.4*clay)
      height[i]=Math.round(255*clamp(coarse[i]+fine[i]))
      const variation=grain*29+sand*27+cloud*55+grit*26+streak*22-pores*225
      const mortar=163+variation*1.12
      const tone=variation+tint*49+kiln*20
      albedo[i*4+3]=255
      albedo[i*4]=mix(mortar,179+tone,clay)
      albedo[i*4+1]=mix(mortar-11,82+tone*.79+kiln*29,clay)
      albedo[i*4+2]=mix(mortar-26,52+tone*.64+kiln*15,clay)
    }
    const full=Float32Array.from(coarse,(v,i)=>v+fine[i])
    return {coarse,albedo,height,normal:normals(full),detail:normals(fine)}
  }
  function slope(field,x,y,stride){
    const left=Math.max(0,x-stride),right=Math.min(W-1,x+stride)
    const bottom=Math.max(0,y-stride),top=Math.min(H-1,y+stride)
    return [(field[y*W+left]-field[y*W+right])*depth*W/3/(right-left),
      (field[bottom*W+x]-field[top*W+x])*depth*H/2/(top-bottom)]
  }
  function normals(field){
    const rgb=new Uint8Array(W*H*3)
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const [a,b]=slope(field,x,y,1),n=127.5/Math.sqrt(1+a*a+b*b),i=(y*W+x)*3
      rgb[i]=Math.round(127.5+a*n)
      rgb[i+1]=Math.round(127.5+b*n)
      rgb[i+2]=Math.round(127.5+n)
    }
    return rgb
  }
  function mesh(field,strength){
    const nx=field?W/step:1,ny=field?H/step:1
    const data=new Float32Array((nx+1)*(ny+1)*8),indices=new Uint16Array(nx*ny*6)
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny,x=Math.min(W-1,i*step),y=Math.min(H-1,j*step)
      const z=field?field[y*W+x]*depth*strength:0
      const [a,b]=field?slope(field,x,y,step):[0,0]
      const n=Math.hypot(a*strength,b*strength,1),k=j*(nx+1)+i
      data.set([3*u-1.5,2*v-1,z,u,v,a*strength/n,b*strength/n,1/n],8*k)
      if(i<nx&&j<ny)indices.set([k,k+1,k+nx+1,k+nx+1,k+1,k+nx+2],6*(j*nx+i))
    }
    return {data,indices,nx,ny}
  }
  const vertex=`#version 300 es
  layout(location=0) in vec3 pos;
  layout(location=1) in vec2 uv;
  layout(location=2) in vec3 normal;
  uniform mat3 rotation;
  uniform vec2 scale;
  out vec2 st;
  out vec3 N;
  void main(){
    st=uv;
    N=normal;
    vec3 p=rotation*pos;
    gl_Position=vec4(p.xy*scale,-p.z*.35,1.-p.z/6.);
  }`
  const fragment=`#version 300 es
  precision highp float;
  in vec2 st;
  in vec3 N;
  uniform sampler2D colorMap,heightMap,normalMap;
  uniform mat3 rotation;
  uniform int mode;
  uniform float light,strength;
  uniform vec2 grid;
  out vec4 frag;
  vec3 srgb(vec3 c){
    return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  }
  void main(){
    float h=texture(heightMap,st).r;
    vec3 c=texture(colorMap,st).rgb;
    vec3 n=texture(normalMap,st).rgb*2.-1.;
    n=normalize(vec3(n.xy*strength,n.z));
    if(mode==0){
      vec2 p=st*vec2(12,8);
      float tile=mod(floor(p.x)+floor(p.y),2.);
      c=mix(vec3(.13,.23,.29),vec3(.76,.87,.87),tile);
      c+=vec3(st*.11,0.);
    }else if(mode==2)c=vec3(h);
    else if(mode==3)c=n*.5+.5;
    else {
      vec3 base=normalize(N);
      vec3 T=normalize(vec3(base.z,0.,-base.x));
      vec3 B=cross(base,T);
      vec3 L=normalize(vec3(light*1.65,.45,1.-abs(light)*.52));
      vec3 surface=rotation*(mode==1?base:mat3(T,B,base)*n);
      float ao=mode==1?1.:mix(1.,smoothstep(.0,.68,h),min(.48,strength*.48));
      c=srgb(c*(vec3(.34,.37,.42)+vec3(1.35,1.28,1.19)*max(dot(surface,L),0.))*ao);
    }
    if(grid.x>0.){
      vec2 p=st*grid;
      vec3 q=vec3(p,p.x+p.y);
      vec3 d=abs(fract(q+.5)-.5)/max(fwidth(q),vec3(.00001));
      float line=1.-smoothstep(.12,.72,min(d.x,min(d.y,d.z)));
      c=mix(c,vec3(.18,1.,.87),line*.68);
    }
    frag=vec4(c,1.);
  }`
  let shared
  function create(canvas){
    const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:true})
    if(!gl)throw Error('WebGL 2를 사용할 수 없습니다.')
    const program=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,src)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const loc=name=>gl.getUniformLocation(program,name)
    const maps=shared??=bake(),textures=[]
    const target=gl.TEXTURE_2D
    function texture(format,data,image=false){
      const tex=gl.createTexture()
      gl.bindTexture(target,tex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,image)
      if(image)gl.texImage2D(target,0,format,gl.RGBA,gl.UNSIGNED_BYTE,data)
      else gl.texImage2D(target,0,format,W,H,0,format===gl.R8?gl.RED:format===gl.SRGB8_ALPHA8?gl.RGBA:gl.RGB,gl.UNSIGNED_BYTE,data)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
      gl.generateMipmap(target)
      textures.push(tex)
      return tex
    }
    const albedo=texture(gl.SRGB8_ALPHA8,maps.albedo),height=texture(gl.R8,maps.height)
    const normal=texture(gl.RGB8,maps.normal),detail=texture(gl.RGB8,maps.detail)
    let cachedImage,cachedTexture
    let color=albedo
    function setAlbedo(image){
      if(!image){color=albedo;return}
      if(cachedImage!==image){
        // WebGL ignores UNPACK_FLIP_Y for ImageBitmap. Use a DOM source for both paths.
        const c=document.createElement('canvas')
        c.width=image.naturalWidth||image.width
        c.height=image.naturalHeight||image.height
        c.getContext('2d').drawImage(image,0,0)
        const next=texture(gl.SRGB8_ALPHA8,c,true)
        if(cachedTexture){
          gl.deleteTexture(cachedTexture)
          textures.splice(textures.indexOf(cachedTexture),1)
        }
        cachedImage=image
        cachedTexture=next
      }
      color=cachedTexture
    }
    const vbo=gl.createBuffer(),ibo=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
    for(const [slot,size,offset] of [[0,3,0],[1,2,12],[2,3,20]]){
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot,size,gl.FLOAT,false,32,offset)
    }
    gl.enable(gl.DEPTH_TEST)
    let geometry,last
    function draw({stage='displace',yaw=0,pitch=0,zoom=1,light=0,strength=1,wire=false}={}){
      const mode=['uv','color','height','normalMap','normal','displace'].indexOf(stage)
      if(mode<0)throw Error('지원하지 않는 표면 단계')
      const key=mode===5?strength:null
      if(key!==last){
        geometry=mesh(mode===5?maps.coarse:null,strength)
        gl.bufferData(gl.ARRAY_BUFFER,geometry.data,gl.STATIC_DRAW)
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geometry.indices,gl.STATIC_DRAW)
        last=key
      }
      const {nx,ny,indices,data}=geometry
      const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch)
      const aspect=canvas.width/canvas.height,scale=.89*zoom*Math.min(1,aspect/1.5)
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix3fv(loc('rotation'),false,[a,b*d,-b*c,0,c,d,b,-a*d,a*c])
      gl.uniform2f(loc('scale'),scale/aspect,scale)
      gl.uniform2f(loc('grid'),wire?nx:0,wire?ny:0)
      gl.uniform1i(loc('mode'),mode)
      gl.uniform1f(loc('light'),light)
      gl.uniform1f(loc('strength'),strength)
      for(const [unit,name,tex] of [[0,'colorMap',color],[1,'heightMap',height],[2,'normalMap',mode===5?detail:normal]]){
        gl.activeTexture(gl.TEXTURE0+unit)
        gl.bindTexture(target,tex)
        gl.uniform1i(loc(name),unit)
      }
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
      return {vertices:data.length/8,triangles:indices.length/3}
    }
    function dispose(){
      textures.forEach(tex=>gl.deleteTexture(tex))
      cachedImage=cachedTexture=null
      gl.deleteBuffer(ibo)
      gl.deleteBuffer(vbo)
      gl.useProgram(null)
      gl.deleteProgram(program)
    }
    return {draw,setAlbedo,dispose}
  }
  if(typeof module!=='undefined')module.exports={bake,mesh,W,H,step,depth}
  return create
})()
if(typeof window!=='undefined')window.createBrickWall=createBrickWall
