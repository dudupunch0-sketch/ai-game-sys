// Metres, +Y up, yaw zero along +Z. Targets are sampled at scene time.
function filmCamera(targets) {
  const {sin,cos}=Math, clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
  let mode,subject,yaw,pitch,radius,origin,lock,arc=false
  function pose(time){
    if(lock)return lock
    const {eye,focus,heading=0}=targets[subject](time)
    let a=yaw, p=pitch, pos=origin
    if(mode==='eye'){pos=eye;a+=heading}
    if(mode==='orbit'){
      if(arc)a+=.56*sin(time*.48)
      pos=[focus[0]-radius*sin(a)*cos(p),focus[1]-radius*sin(p),focus[2]-radius*cos(a)*cos(p)]
    }
    return {pos,yaw:a,pitch:p}
  }
  function set(kind,id,time){
    const old=mode&&pose(time)
    mode=kind;subject=id;lock=null;arc=false
    if(kind==='free'&&old){
      origin=old.pos.slice();yaw=old.yaw;pitch=old.pitch
    }else if(kind==='orbit'){
      yaw=-2.66;pitch=-.36;radius=5.4
    }else{
      yaw=0;pitch=targets[id](time).tilt||0
    }
  }
  function move(forward,right,up){
    if(lock||mode!=='free')return
    origin[0]+=forward*sin(yaw)*cos(pitch)+right*cos(yaw)
    origin[1]+=forward*sin(pitch)+up
    origin[2]+=forward*cos(yaw)*cos(pitch)-right*sin(yaw)
  }
  function turn(x,y){
    if(lock)return
    yaw+=x;pitch=clamp(pitch+y,-1.56,1.56)
  }
  function zoom(d){
    if(lock)return
    if(mode==='orbit')radius=clamp(radius*Math.exp(d),.5,60)
    if(mode==='free')move(-d*3,0,0)
  }
  function pin(time){
    if(lock){lock=null;return}
    const v=pose(time)
    lock={...v,pos:v.pos.slice()}
  }
  function sweep(time){
    if(lock||mode!=='orbit')return
    yaw+=(arc?1:-1)*.56*sin(time*.48);arc=!arc
  }
  function place(v){origin=v.pos.slice();yaw=v.yaw;pitch=v.pitch}
  return {pose,set,place,move,turn,zoom,pin,sweep,get state(){return {mode,subject,arc,locked:!!lock,radius}}}
}
