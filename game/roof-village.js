// Coordinates are relative to the flat top of the warrior's ridge.
function roofVillage({tri,quad,box,rod,ball}) {
  let seed = 2718
  function random() {
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0
    return seed/4294967296
  }
  const timber='#322a34', ink='#182238', brass='#c58346'
  const slate=['#334760','#384f69','#30435d','#405671']
  const pick = colors => colors[Math.floor(random()*colors.length)]
  const offset = ([x,y,z],dy) => [x,y+dy,z]
  const signs=[-1,1]

  // Each face fans out from a short ridge. The outermost tiles follow the
  // same corner curve as the adjoining face, including on square towers.
  function roof(x,y,z,w,d,h,detail,tower=false) {
    const ridge=Math.max(.07,w-d), cap=detail===2?.12:.08
    const base=pick(slate)
    for(const side of signs) for(const end of [false,true]) {
      const bays=detail===2 ? (end?18:40) : detail ? (end?7:14) : 4
      const rows=detail===2?7:detail?3:2
      function point(u,t) {
        const a=ridge+(w-ridge)*t, b=d*t
        const lift=(end?1:u**4)*(.08+.3*t*t)
        const height=y+h*(lift-t*(1.65-.65*t))
        return [x+a*(end?side:u),height,z+b*(end?u:side)]
      }
      for(let i=0;i<bays;i++){
        const u=i*2/bays-1,v=(i+1)*2/bays-1
        const color=detail?pick(slate):base
        for(let j=0;j<rows;j++){
          const s=j/rows,t=(j+1)/rows
          const a=point(u,s),b=point(v,s),c=point(v,t),e=point(u,t)
          if(end && j===0)tri(a,c,e,color)
          else quad(a,b,c,e,color)
          if(detail && i>0 && (!end || j>0)){
            const r=detail===2?.046:.04
            const p=offset(a,r),q=offset(e,r)
            const spread=(pt,n)=>[pt[0]+(end?0:n),pt[1]-.006,pt[2]+(end?n:0)]
            quad(spread(a,-r),p,q,spread(e,-r),'#536984')
            quad(p,spread(a,r),spread(e,r),q,'#253650')
            if(detail===2 && j===rows-1)ball(e,[.056,.056,.056],'#506682',6)
          }
          if(j===rows-1){
            quad(e,c,offset(c,-.13),offset(e,-.13),ink)
            quad(offset(e,-.13),offset(c,-.13),offset(c,-.19),offset(e,-.19),
              tower?'#509384':'#946453')
            tri(offset(e,-.19),offset(c,-.19),[x,y-h-.2,z],timber)
          }
          if(!end && (i===0 || i===bays-1)){
            const left=i===0
            rod(left?a:b,left?e:c,cap*.82,'#243148',5)
          }
        }
      }
      if(end && detail){
        for(const k of signs){
          const tip=point(k,1)
          rod(tip,offset(tip,.19),cap,ink,6)
          if(tower){
            rod(tip,offset(tip,-.37),.018,brass,4)
            ball(offset(tip,-.39),[.072,.09,.072],brass,6)
          }
        }
      }
    }
    box([x,y,z],[2*ridge,.16,.19],ink)
    if(!tower) for(const side of signs){
      rod([x,y,z],[x+side*ridge,y+.08*h,z],cap,'#283953',6)
    }
  }

  function walls(x,y,z,w,d,height,detail,tower=false){
    const mid=y-height/2
    box([x,mid,z],[2*w,height,2*d],tower?'#853f36':'#d1bfa5')
    for(const side of signs){
      for(const k of signs)box([x+k*w,mid,z+side*d],[.15,height,.15],timber)
      for(const end of [true,false]){
        if(!detail && (end?x:z)*side>0)continue
        const n=end?2:3, span=end?d:w
        function panel(a,b,width,size,depth,color){
          const face=(end?w:d)+depth
          box([x+(end?side*face:a),y+b,z+(end?a:side*face)],
              end?[.045,size,width]:[width,size,.045],color)
        }
        panel(0,-.38,2*span,.2,.04,timber)
        for(let i=0;i<n;i++){
          const a=((2*i+1)/n-1)*span, width=1.53*span/n
          const lit=tower || random()>.32
          panel(a,-1,width+.14,.98,.03,timber)
          panel(a,-1,width,.83,.06,lit?pick(['#ffc173','#ffda90','#ed914e']):'#384256')
          if(detail){
            panel(a,-1,.055,.85,.09,timber)
            panel(a,-.84,width,.045,.09,timber)
          }
        }
      }
    }
    if(detail && !tower && random()<.55){
      const p=[x+w-.22,y-.85,z+(z>0?-1:1)*(d+.38)]
      rod(offset(p,.7),offset(p,-.4),.032,brass,5)
      ball(p,[.16,.23,.16],'#ff6834',8)
    }
  }

  walls(0,-1.32,0,3.48,1.7,6,true)
  roof(0,-.16,0,4.3,2.4,1.44,2)
  box([0,-.09,0],[3.82,.18,.54],'#344763')
  for(const side of signs)
    box([0,-.045,side*.262],[3.82,.065,.035],'#637995')

  for(let row=-3;row<=3;row++)for(let col=-3;col<=3;col++){
    if(row===0 && col===0 || row===2 && col===1)continue
    const x=col*7.8+(row%2)*1.8+random()-.5
    const z=row*7.3+random()-.5
    const distance=Math.hypot(x,z)
    const w=2.8+random()*.64,d=1.85+random()*.78
    const y=-1.8+random()*2.4+Math.max(0,distance-10)*.13
    const detail=distance<14?1:0
    walls(x,y-1,z,w-.56,d-.55,7+y,detail)
    roof(x,y,z,w,d,1.26,detail)
  }

  for(let floor=0;floor<4;floor++){
    const y=.35+floor*1.86,w=3.33-floor*.42
    walls(6,y-.75,15,w-1,w-1,floor?1.62:7,true,true)
    box([6,y-1,15],[2*w-1,.15,2*w-1],'#27615d')
    roof(6,y,15,w,w,1.19,1,true)
  }
  rod([6,5.93,15],[6,7.54,15],.055,brass)
  for(let i=0;i<5;i++){
    const radius=.32-i*.055
    ball([6,6.08+i*.26,15],[radius,.11,radius],brass,8)
  }
  // Brass straps give the camera a distinct point on the near ridge.
  for(const side of signs)
    box([side*.82,-.042,-.264],[.08,.084,.046],brass)
  return {corner:[.86,0,-.287]}
}
