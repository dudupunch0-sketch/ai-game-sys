// A small flat-shaded stage. All views draw the same solids, including the windscreen sill.
function street(canvas){
 const g=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true})
 if(!g)throw Error('WebGL 2를 지원하는 브라우저에서 열어 주세요.')
 const program=g.createProgram()
 function shader(type,src){
   const s=g.createShader(type);g.shaderSource(s,'#version 300 es\n'+src);g.compileShader(s)
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s))
   g.attachShader(program,s)
 }
 shader(g.VERTEX_SHADER,`
 in vec3 point,paint;
 uniform vec3 eye,front,right,up;
 uniform vec2 scale;
 out vec3 col,delta;
 void main(){
   vec3 v=point-eye;
   float d=dot(v,front);
   gl_Position=vec4(vec2(dot(v,right),dot(v,up))*scale,d*1.0005-.06,d);
   col=paint;delta=v;
 }`)
 shader(g.FRAGMENT_SHADER,`
 precision highp float;
 in vec3 col,delta;
 out vec4 pixel;
 void main(){pixel=vec4(mix(col,vec3(.80,.91,.98),smoothstep(9.,56.,length(delta))),1.);}`)
 g.linkProgram(program)
 if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
 g.useProgram(program);g.enable(g.DEPTH_TEST);g.clearColor(.65,.86,.98,1)
 const {sin,cos,PI}=Math, data=new Float32Array(1200000)
 let n=0
 function face(c,l,a,b,d,e){
   const r=(c>>16)*l/255,h=(c>>8&255)*l/255,k=(c&255)*l/255
   for(const v of [a,b,d,a,d,e]){
     data[n++]=v[0];data[n++]=v[1];data[n++]=v[2];data[n++]=r;data[n++]=h;data[n++]=k
   }
 }
 function box(c,x,y,z,w,h,d){
   const X=x+w/2,Y=y+h/2,Z=z+d/2
   x-=w/2;y-=h/2;z-=d/2
   const a=[x,y,z],b=[X,y,z],u=[X,Y,z],v=[x,Y,z],i=[x,y,Z],j=[X,y,Z],k=[X,Y,Z],m=[x,Y,Z]
   face(c,.83,a,b,u,v);face(c,.96,i,j,k,m);face(c,.72,b,j,k,u);face(c,.91,a,i,m,v)
   face(c,1.09,v,u,k,m);face(c,.57,a,b,j,i)
 }
 function oval(c,x,y,z,w,h=w,d=w,steps=10){
   const point=(i,j)=>{
     const a=i*2*PI/steps,b=j*PI/6
     return [x+w*sin(a)*sin(b),y+h*cos(b),z+d*cos(a)*sin(b)]
   }
   for(let i=0;i<steps;i++)for(let j=0;j<6;j++)
     face(c,.83+.21*cos((j+.5)*PI/6)+.09*cos((i+2)*2*PI/steps),
          point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1))
 }
 const ink=0x233648,white=0xfff9e9,blue=0x179ecc,gold=0xffbe24,glass=0x355468
 box(0x687887,-2,-.1,0,100,.2,120)
 for(let i=-12;i<=12;i++){
   box(white,-1.85,.01,i*4,.09,.012,2)
   for(const x of [-5.24,1.55])box(gold,x,.012,i*4,.08,.01,4)
 }
 for(let x=-5;x<1.6;x+=.8)box(white,x,.018,1.65,.46,.02,3.2)
 box(white,0,.02,-.4,3.3,.02,.26)
 for(const s of [-1,1]){
   const edge=s>0?1.72:-5.4
   box(0xe7dac6,edge+s*9,0,0,18,.22,120)
   box(0xffc649,edge+s*.39,.12,1.6,.44,.02,3.3)
   for(let i=-20;i<=20;i++)box(0xbdc6bf,edge+s*.09,.06,i*2,.18,.13,1.97)
   for(let i=-5;i<=5;i++){
     const z=i*8+1,x=edge+s*8,h=7+(i*i+7)%5
     box([0xffdbaf,0xf9eee1,0xc0dcdb,0xf2b698][(i+8)%4],x,h/2,z,6,h,7.9)
     for(let j=1.6;j<h;j+=2.7){
       for(let k=-1;k<=1;k++)box(0x698fa2,x-s*3,j,z+k*2.35,.08,1.55,1.6)
       box(white,x-s*3,j-.8,z,.26,.12,7.8)
     }
     box(i%2?0xea795b:0x299d90,x-s*3.3,2.65,z,.92,.38,7.4)
     if(i===0)continue
     const a=edge+s*1.6,b=z+4
     oval(0xbebdaa,a,.115,b,1.3,.01,1.45)
     box(0x795442,a,1.5,b,.23,3,.24)
     oval(0x509b70,a,3.2,b,1.45,1.75,1.5)
     oval(0x8bc664,a-.38,4,b+.35,1.26,1.24,1.22)
   }
 }
 const sx=-5.83,sz=2.4
 box(ink,sx,1.45,sz,.11,2.9,.11)
 box(ink,sx,2.45,sz,.36,1.54,.79)
 for(const y of [2.1,2.81])box(ink,sx+.29,y+.29,sz,.38,.055,.68)
 const fixed=n
 function light(green){
   for(const [y,c] of [[2.81,green?0x503b42:0xff4032],[2.1,green?0x14ff98:0x254c49]]){
     const part=(a,b,w,h)=>box(c,sx+.2,y+a,sz+b,.04,h,w)
     part(.18,0,.108,.105);part(.025,0,.105,.18)
     for(let i=1;i<5;i++)for(const sign of [-1,1]){
       part(-.05-i*.04,sign*i*(y<2.5?.033:.015),.064,.062)
       part(.10-i*.03,sign*(.045+i*.029),.055,.055)
     }
   }
 }
 function bus(z,view){
   box(0x465563,0,.036,z-4,2.69,.02,8.2)
   box(blue,0,.91,z-4,2.46,1.34,8)
   box(white,0,1.31,z-4,2.48,.23,8.01)
   box(ink,0,1.58,z-4,2.47,.16,8.02)
   box(ink,0,2.91,z-4,2.48,.37,8)
   box(blue,0,3.15,z-4,2.5,.15,8.05)
   box(white,0,3.31,z-4,1.72,.2,4)
   box(glass,0,2.1,z-2,2.42,1.26,.1)
   for(const s of [-1,1]){
     box(ink,s*1.16,2.13,z-.085,.16,1.39,.18)
     box(glass,s*1.19,2.18,z-5,.08,1.14,6)
     for(let i=1;i<=5;i++)box(ink,s*1.2,2.15,z-i*1.31,.09,1.26,.09)
     box(ink,s*1.39,2.66,z-.03,.51,.06,.07)
     box(ink,s*1.55,2.39,z,.23,.52,.14)
     box(0x83b9cf,s*1.55,2.39,z-.08,.19,.47,.025)
     box(ink,s*.86,.77,z,.54,.3,.08)
     box(0xfff2bd,s*.79,.77,z+.05,.34,.18,.04)
     box(gold,s*1.045,.77,z+.05,.1,.18,.04)
     for(const a of [1.6,6.5]){
       oval(0x202c39,s*1.19,.455,z-a,.16,.455,.455,16)
       oval(0x9aabb6,s*1.32,.455,z-a,.06,.26,.26,16)
     }
   }
   for(let i=0;i<4;i++)box(ink,0,.72+i*.088,z,.97,.045,.055)
   box(gold,0,.45,z,.48,.17,.07)
   box(ink,0,1.59,z-.32,2.35,.26,.65)
   box(0x445568,-.58,1.73,z-.51,.8,.07,.32)
   if(Math.hypot(view[0]+.58,view[1]-2.12,view[2]-z+1.31)>.32){
     oval(0x325887,-.58,1.75,z-1.38,.29,.35,.19)
     oval(0xffc59e,-.58,2.11,z-1.34,.157,.199,.161)
     oval(ink,-.58,2.248,z-1.34,.176,.095,.19)
     for(const s of [-1,1]){
       oval(ink,-.58+s*.066,2.117,z-1.19,.014,.023,.015)
       oval(0x325887,-.58+s*.234,1.778,z-1.12,.078,.08,.3)
       oval(0xffc59e,-.58+s*.234,1.762,z-.844,.071)
     }
   }
   for(let i=0;i<48;i++){
     const a=i*PI/24
     oval(0x172637,-.58+.25*cos(a),1.651+.204*sin(a),z-.78+.1*sin(a),.036,.036,.036,6)
   }
   box(ink,-.58,1.66,z-.78,.47,.065,.05)
   oval(0x405065,-.58,1.66,z-.8,.102,.075,.053)
   for(let i=0;i<6;i++)box(i%2?0x51daca:gold,.15+i*.09,1.73,z-.58,.068,.038,.081)
 }
 function child(x,walk){
   const skin=0xffc496,hair=0x482d2b
   const start=n
   oval(0x505b64,x,.146,.72,.29,.01,.25)
   for(const s of [-1,1]){
     const a=x+s*walk*.115
     box(ink,a,.339,.72+s*.087,.13,.36,.123)
     box(0xf55337,a-.026,.18,.72+s*.087,.19,.102,.139)
     oval(gold,x-s*walk*.076,.64,.72+s*.186,.075,.193,.071)
     oval(skin,x-s*walk*.09,.477,.72+s*.186,.061)
   }
   oval(gold,x,.645,.72,.168,.255,.19)
   box(0xd64532,x+.159,.66,.72,.155,.31,.31)
   box(0xff7351,x+.244,.613,.72,.052,.134,.231)
   oval(hair,x,.988,.72,.196,.205,.212)
   oval(skin,x-.062,.965,.72,.165,.167,.19)
   for(const s of [-1,1]){
     oval(hair,x-.21,.975,.72+s*.078,.017,.028,.018)
     oval(0xfa9075,x-.177,.926,.72+s*.124,.018,.023,.027)
   }
   oval(gold,x,1.103,.72,.222,.144,.228)
   oval(gold,x-.128,1.086,.72,.196,.025,.226)
   const drop=.093*Math.max(0,Math.min(1,(1.82-x)*4,(x+5.53)*4))
   for(let i=start+1;i<n;i+=6)data[i]-=drop
 }
 const buffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buffer)
 g.bufferData(g.ARRAY_BUFFER,data.byteLength,g.DYNAMIC_DRAW)
 g.bufferSubData(g.ARRAY_BUFFER,0,data.subarray(0,fixed))
 for(const [name,offset] of [['point',0],['paint',12]]){
   const a=g.getAttribLocation(program,name);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,g.FLOAT,false,24,offset)
 }
 const uniform=name=>g.getUniformLocation(program,name)
 return ({pos,yaw:a,pitch:b},state,inside)=>{
   n=fixed;light(state.green);bus(state.z,pos)
   if(!inside)child(state.x,state.walk)
   if(n>data.length)throw Error('장면 용량 초과')
   g.bufferSubData(g.ARRAY_BUFFER,fixed*4,data.subarray(fixed,n))
   g.viewport(0,0,canvas.width,canvas.height)
   g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
   g.uniform3fv(uniform('eye'),pos)
   g.uniform3f(uniform('front'),sin(a)*cos(b),sin(b),cos(a)*cos(b))
   g.uniform3f(uniform('right'),cos(a),0,-sin(a))
   g.uniform3f(uniform('up'),-sin(a)*sin(b),cos(b),-cos(a)*sin(b))
   const f=Math.min(1.73,1.15*canvas.width/canvas.height)
   g.uniform2f(uniform('scale'),f*canvas.height/canvas.width,f)
   g.drawArrays(g.TRIANGLES,0,n/6)
 }
}
