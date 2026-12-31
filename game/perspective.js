// Shared camera basis, screen projection, and 3-point perspective guides.
const ROOF_GUIDE_LINES=[
  // Hero ridge & wall edges (game/roof-village.js)
  {axis:'X',a:[-1.91,0,-.27],b:[1.91,0,-.27]},
  {axis:'X',a:[-1.91,0,.27],b:[1.91,0,.27]},
  {axis:'X',a:[-3.48,-1.32,-1.7],b:[3.48,-1.32,-1.7]},
  {axis:'X',a:[-3.48,-1.32,1.7],b:[3.48,-1.32,1.7]},
  {axis:'X',a:[3.67,-.4,12.67],b:[8.33,-.4,12.67]},
  // Vertical posts & pagoda tower edges
  {axis:'Y',a:[-3.48,-4.6,-1.7],b:[-3.48,-1.32,-1.7]},
  {axis:'Y',a:[3.48,-4.6,-1.7],b:[3.48,-1.32,-1.7]},
  {axis:'Y',a:[3.67,-2.2,12.67],b:[3.67,2.8,12.67]},
  {axis:'Y',a:[4.93,3.5,13.93],b:[4.93,6.2,13.93]},
  {axis:'Y',a:[7.07,3.5,13.93],b:[7.07,6.2,13.93]},
  // Depth lines along roof ends, walls, and distant village
  {axis:'Z',a:[-3.48,-1.32,-1.7],b:[-3.48,-1.32,1.7]},
  {axis:'Z',a:[3.48,-1.32,-1.7],b:[3.48,-1.32,1.7]},
  {axis:'Z',a:[-1.91,0,-.27],b:[-1.91,0,.27]},
  {axis:'Z',a:[1.91,0,-.27],b:[1.91,0,.27]},
  {axis:'Z',a:[3.67,-.4,12.67],b:[3.67,-.4,17.33]}
]
const PERSPECTIVE_AXES=[
  {axis:'X',vec:[1,0,0],label:'VP-X',title:'가로',color:'#73d2de'},
  {axis:'Y',vec:[0,1,0],label:'VP-Y',title:'수직',color:'#ff8fa3'},
  {axis:'Z',vec:[0,0,1],label:'VP-Z',title:'깊이',color:'#ffd166'}
]
function perspectiveMath(){
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  function basis({yaw,pitch,roll=0}){
    const {sin,cos}=Math
    const front=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)]
    const horizontal=[cos(yaw),0,-sin(yaw)],vertical=cross(front,horizontal)
    const c=cos(roll),s=sin(roll)
    const right=horizontal.map((v,i)=>c*v+s*vertical[i])
    const up=cross(front,right)
    return {front,right,up}
  }
  function lens(w,h,shift=0,zoom=1){
    const focal=zoom*Math.min(h*1.32,w*.98)
    return {focal,cx:w/2+shift*w,cy:h/2,scale:[2*focal/w,2*focal/h]}
  }
  function project(point,pos,axes,cam){
    const d=sub(point,pos),z=dot(d,axes.front)
    return [cam.cx+cam.focal*dot(d,axes.right)/z,cam.cy-cam.focal*dot(d,axes.up)/z,z]
  }
  function clipRect(x0,y0,x1,y1,minX,minY,maxX,maxY){
    let t0=0,t1=1
    const dx=x1-x0,dy=y1-y0
    for(const [p,q] of [[-dx,x0-minX],[dx,maxX-x0],[-dy,y0-minY],[dy,maxY-y0]]){
      if(p===0){if(q<0)return null}
      else{
        const t=q/p
        if(p<0){if(t>t1)return null;if(t>t0)t0=t}
        else{if(t<t0)return null;if(t<t1)t1=t}
      }
    }
    return [x0+t0*dx,y0+t0*dy,x0+t1*dx,y0+t1*dy]
  }
  function clipNear(a,b,pos,axes,near=.12){
    const da=sub(a,pos),db=sub(b,pos)
    const pa=[dot(da,axes.right),dot(da,axes.up),dot(da,axes.front)]
    const pb=[dot(db,axes.right),dot(db,axes.up),dot(db,axes.front)]
    if(pa[2]<near&&pb[2]<near)return null
    const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
    const p0=pa[2]<near?lerp(pa,pb,(near-pa[2])/(pb[2]-pa[2])):pa
    const p1=pb[2]<near?lerp(pa,pb,(near-pa[2])/(pb[2]-pa[2])):pb
    return [p0,p1]
  }
  function edgeAnchor(vx,vy,w,h,pad=28){
    const ox=w/2,oy=h/2,dx=vx-ox,dy=vy-oy
    let t=Infinity
    if(dx<0)t=Math.min(t,(pad-ox)/dx)
    if(dx>0)t=Math.min(t,(w-pad-ox)/dx)
    if(dy<0)t=Math.min(t,(pad-oy)/dy)
    if(dy>0)t=Math.min(t,(h-pad-oy)/dy)
    const len=Math.hypot(dx,dy)||1
    return {x:ox+dx*t,y:oy+dy*t,nx:dx/len,ny:dy/len}
  }
  function guides(pose,w,h,segments=ROOF_GUIDE_LINES){
    const shift=pose.shift??0
    const axes=basis(pose),cam=lens(w,h,shift,pose.zoom)
    const eps=.035
    const vps=PERSPECTIVE_AXES.map(info=>{
      const zRaw=dot(info.vec,axes.front)
      if(Math.abs(zRaw)<eps){
        const u=dot(info.vec,axes.right),v=-dot(info.vec,axes.up),len=Math.hypot(u,v)||1
        return {...info,state:'parallel',dir:[u/len,v/len],sign:0}
      }
      const sign=zRaw>0?1:-1
      const vec=info.vec.map(k=>k*sign),z=zRaw*sign
      const x=cam.cx+cam.focal*dot(vec,axes.right)/z
      const y=cam.cy-cam.focal*dot(vec,axes.up)/z
      const inside=x>=0&&x<=w&&y>=0&&y<=h
      const edge=inside?null:edgeAnchor(x,y,w,h)
      return {...info,state:inside?'inside':'outside',x,y,sign,edge}
    })
    const finite=vps.filter(v=>v.state!=='parallel')
    const mode=finite.length+'점 투시'
    const tilted=Math.abs(pose.roll||0)>=2*Math.PI/180
    // Exact screen-space horizon: u*right.y + v*up.y + front.y = 0
    const ha=axes.right[1],hb=-axes.up[1],hc=axes.front[1]*cam.focal
    let horizon=null
    const hDen=ha*ha+hb*hb
    if(hDen>1e-8){
      const px=cam.cx-ha*hc/hDen,py=cam.cy-hb*hc/hDen
      const hLen=Math.sqrt(hDen),dx=-hb/hLen,dy=ha/hLen,span=Math.hypot(w,h)*4
      horizon=clipRect(px-dx*span,py-dy*span,px+dx*span,py+dy*span,0,0,w,h)
    }
    const triangle=[]
    if(finite.length===3){
      for(let i=0;i<3;i++){
        const p=finite[i],q=finite[(i+1)%3]
        const seg=clipRect(p.x,p.y,q.x,q.y,0,0,w,h)
        if(seg)triangle.push(seg)
      }
    }
    const lines=[]
    for(const seg of segments){
      const vp=vps.find(v=>v.axis===seg.axis)
      const dir=PERSPECTIVE_AXES.find(a=>a.axis===seg.axis).vec
      const mid=seg.a.map((v,i)=>(v+seg.b[i])/2)
      let onScreen=null
      if(vp.state!=='parallel'){
        const s=vp.sign
        const back=clipNear(mid.map((v,i)=>v-dir[i]*s*20),mid.map((v,i)=>v+dir[i]*s*4),pose.pos,axes,.12)
        if(!back)continue
        const p0=[cam.cx+cam.focal*back[0][0]/back[0][2],cam.cy-cam.focal*back[0][1]/back[0][2]]
        onScreen=clipRect(p0[0],p0[1],vp.x,vp.y,0,0,w,h)
      }else{
        const clipped=clipNear(mid.map((v,i)=>v-dir[i]*35),mid.map((v,i)=>v+dir[i]*35),pose.pos,axes,.12)
        if(!clipped)continue
        const s0=[cam.cx+cam.focal*clipped[0][0]/clipped[0][2],cam.cy-cam.focal*clipped[0][1]/clipped[0][2]]
        const s1=[cam.cx+cam.focal*clipped[1][0]/clipped[1][2],cam.cy-cam.focal*clipped[1][1]/clipped[1][2]]
        onScreen=clipRect(s0[0],s0[1],s1[0],s1[1],0,0,w,h)
      }
      if(onScreen)lines.push({axis:seg.axis,color:vp.color,seg:onScreen})
    }
    return {mode,tilted,vps,horizon,triangle,lines,cam,finiteCount:finite.length}
  }
  return {basis,lens,project,clipRect,clipNear,guides}
}
if(typeof module!=='undefined')module.exports={perspectiveMath,ROOF_GUIDE_LINES,PERSPECTIVE_AXES}
