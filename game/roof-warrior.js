// Static pose in metres. Local head coordinates follow the swordswoman's gaze.
function roofWarrior({tri,quad,box,rod,ball},thrust=false,recordBlade){
  const ink='#161526', slate='#302e42', hair='#151323', silk='#faebcf',
    gold='#f5ba55', red='#dc3025', ruby='#94172a', skin='#ffcb9f'
  const world=(x,y,z)=>[x,y,z]
  function loft(rows,color,frame=world,n=12){
    let last
    for(const [x,y,z,w,d] of rows){
      const ring=Array.from({length:n},(_,i)=>{
        const a=i*2*Math.PI/n
        return frame(x+w*Math.sin(a),y,z-d*Math.cos(a))
      })
      if(last)ring.forEach((p,i)=>{
        const j=(i+1)%n
        quad(last[i],last[j],ring[j],p,color)
      })
      else ring.forEach((p,i)=>tri(frame(x,y,z),ring[(i+1)%n],p,color))
      last=ring
    }
    const [x,y,z]=rows[rows.length-1]
    last.forEach((p,i)=>tri(frame(x,y,z),p,last[(i+1)%n],color))
  }
  // Cloth sections follow the wind. Each pair gives the two free edges.
  function ribbon(rows,color,edge){
    for(let i=1;i<rows.length;i++){
      const [a,b]=rows[i-1], [d,c]=rows[i]
      const inset=(p,q)=>p.map((v,k)=>v+.09*(q[k]-v))
      const e=inset(b,a),f=inset(c,d)
      quad(a,e,f,d,color)
      quad(e,b,c,f,edge)
    }
  }
  for(const s of [-1,1]){
    const x=s*.365, z=-s*.055, k=s>0?.365:-.24
    ball([x,.0003,z],[.19,.001,.094],"#202136")
    ball([x+s*.046,.062,z],[.135,.061,.064],ink)
    box([x+s*.045,.022,z],[.23,.032,.107],slate)
    loft([[x,.06,z,.064,.057],[x,.16,z,.051,.052],[k,.385,z,.077,.076]],ink)
    loft([[k,.36,z,.08,.079],[k,.39,z,.082,.08]],gold)
    loft([[k,.384,z,.078,.078],[k,.455,z,.102,.1],[k,.505,z,.095,.105],
      [s*.095,.865,0,.13,.133]],slate)
    rod([x,.112,z-.055],[k,.359,z-.079],.005,gold)
  }
  loft([[-.025,.72,0,.24,.16],[-.04,.88,0,.189,.139],[-.023,1,0,.117,.099]],ink)
  for(const s of [-1,1]){
    ribbon([[[-.038,.965,s*.1],[-.18,.92,s*.072]],
      [[-.21,.684,s*.16],[-.41,.715,s*.095]],
      [[-.39,.426,s*.107],[-.63,.57,s*.008]],
      [[-.67,.319,s*.04],[-.81,.49,s*.068]]],s<0?ruby:red,gold)
    ribbon([[[0,.952,s*.13],[-.082,.94,s*.131]],
      [[-.132,.62,s*.186],[-.285,.648,s*.174]],
      [[-.303,.273,s*.151],[-.464,.328,s*.147]]],silk,gold)
  }
  loft([[-.035,.82,0,.196,.15],[-.016,1.04,0,.119,.103],
    [.018,1.234,0,.176,.127],[.034,1.342,0,.201,.099],[.043,1.4,0,.077,.078]],red)
  quad([-.11,1.357,-.113],[-.057,1.39,-.109],[.083,1.253,-.142],[.05,1.206,-.14],silk)
  quad([.149,1.361,-.14],[.209,1.327,-.122],[-.078,1.047,-.157],[-.135,1.05,-.133],silk)
  rod([.148,1.362,-.148],[-.137,1.05,-.142],.008,gold)
  loft([[-.03,.91,0,.175,.141],[-.015,1.041,0,.134,.114]],ink)
  for(const y of [.921,1.025]){
    const w=y<1?.176:.143
    loft([[-.022,y,0,w,.8*w],[-.022,y+.012,0,w,.8*w]],gold)
  }
  ball([-.022,.977,-.132],[.048,.046,.017],gold)
  ball([-.022,.977,-.148],[.024,.025,.009],'#238978')
  const grip=[.73,1.245,-.19]
  // Sleeves flare below the elbow, with tight vambraces at each wrist.
  for(const s of [-1,1]){
    if(thrust && s>0)continue
    const arm=(u,h,z)=>[.029+s*h,u,z]
    const y=s>0?1.19:1.086
    loft([[1.308,.101,0,.082,.094],[1.292,.19,0,.102,.112],
      [y,.373,-.035,.119,.096],[y-.035,.449,-.07,.152,.107]],red,arm)
    loft([[y-.035,.449,-.07,.153,.108],[y-.035,.465,-.07,.154,.108]],gold,arm)
    loft([[y,.465,-.07,.1,.084],[y+.01,.51,-.09,.092,.076]],silk,arm)
    const hand=s>0?grip:[-.595,1.013,-.162]
    const elbow=arm(y,.48,-.083)
    rod(elbow,hand,.05,ink)
    for(const t of [.17,.71,.79]){
      const at=f=>elbow.map((v,i)=>v+(hand[i]-v)*f)
      rod(at(t),at(t+.044),.055,gold)
    }
    ball(hand,[.061,.051,.046],skin)
    if(s<0)for(const dy of [0,.019])rod([-.627,1.01+dy,-.16],[-.732,.97+dy,-.171],.011,skin)
  }
  rod([.04,1.34,0],[.07,1.542,0],.065,skin)
  const head=(x,y,z)=>[.071+.853*x-.523*z,y,.523*x+.853*z]
  loft([[0,1.486,-.061,.033,.042],[0,1.542,-.021,.091,.102],
    [0,1.613,0,.108,.126],[0,1.69,0,.095,.104]],skin,head,16)
  for(const s of [-1,1]){
    const h=(x,y,z)=>head(x*s,y,z)
    ball(h(.103,1.562,0),[.018,.031,.019],skin)
    rod(h(.108,1.552,-.01),h(.108,1.487,-.01),.004,gold)
    ball(h(.108,1.49,-.01),[.01,.018,.01],gold)
    tri(h(.017,1.593,-.128),h(.082,1.61,-.093),h(.048,1.58,-.125),ink)
    rod(h(.023,1.613,-.127),h(.074,1.63,-.1),.004,hair)
    rod(h(.02,1.532,-.13),h(0,1.529,-.132),.0035,ruby)
  }
  tri(head(-.012,1.56,-.126),head(0,1.593,-.126),head(0,1.556,-.145),'#e39776')
  loft([[0,1.522,.074,.092,.074],[0,1.59,.053,.119,.103],
    [0,1.648,.004,.122,.144],[0,1.717,.009,.1,.113],[0,1.748,.019,.057,.066]],hair,head)
  for(const s of [-1,1]){
    const h=(x,y,z)=>head(x*s,y,z)
    ribbon([[h(.002,1.7,-.103),h(.083,1.702,-.08)],
      [h(.08,1.619,-.108),h(.122,1.643,-.033)],
      [h(.1,1.52,-.066),h(.122,1.525,-.042)],
      [h(.129,1.454,.018),h(.136,1.45,.024)]],hair,slate)
  }
  ball(head(0,1.745,.045),[.077,.029,.075],gold)
  ball(head(0,1.805,.06),[.086,.077,.079],hair)
  rod(head(-.173,1.804,.06),head(.134,1.748,.059),.007,gold)
  ball(head(-.17,1.804,.06),[.024,.024,.024],red)
  ribbon([[[.02,1.724,.109],[-.048,1.674,.089]],[[-.18,1.62,.138],[-.19,1.505,.128]],
    [[-.423,1.578,.158],[-.392,1.485,.137]],[[-.7,1.64,.125],[-.633,1.586,.102]],
    [[-.86,1.61,.136],[-.84,1.596,.135]]],hair,slate)
  ball([.04,1.422,0],[.116,.057,.106],ruby)
  ribbon([[[.04,1.469,-.045],[.029,1.386,-.09]],[[-.204,1.478,.025],[-.18,1.36,.035]],
    [[-.48,1.442,.058],[-.477,1.32,.021]],[[-.78,1.527,.033],[-.8,1.41,.003]],
    [[-1.035,1.52,.1],[-1.026,1.437,.068]],[[-1.35,1.387,.14],[-1.216,1.37,.137]]],'#ff3921',ruby)
  ribbon([[[-.143,1.44,.081],[-.143,1.379,.089]],[[-.494,1.37,.115],[-.476,1.286,.112]],
    [[-.738,1.328,.063],[-.75,1.258,.038]],[[-1.081,1.404,.038],[-.996,1.347,.052]]],ruby,red)
  if(thrust){
    const shoulder=[.21,1.29,0], elbow=[.31,1.30,-.29], grip=[.29,1.34,-.60]
    const tip=[.12,1.25,-1.76], k=thrust==='bold'?1.55:1
    const forward=(x,d,y)=>[x,y,-d]
    loft([[.152,-.065,1.29,.073,.068],[.21,0,1.29,.113,.104],
      [.276,.158,1.284,.098,.106],[.31,.29,1.258,.122,.151]],red,forward)
    loft([[.31,.289,1.258,.123,.152],[.31,.307,1.258,.126,.155]],gold,forward)
    loft([[.31,.308,1.258,.118,.147],[.31,.312,1.258,.117,.146]],ruby,forward)
    loft([[.31,.31,1.30,.082,.086],[.308,.357,1.306,.069,.072]],silk,forward)
    loft([[.308,.354,1.306,.067,.07],[.295,.528,1.33,.045,.047],
      [.29,.59,1.34,.043,.043]],ink,forward)
    for(const d of [.36,.483,.509]){
      const t=(d-.36)/.17, r=.07-.02*t
      loft([d,d+.011].map(z=>[.308-.013*t,z,1.306+.024*t,r,r]),gold,forward)
    }
    // Blade sections are perpendicular to the line through palm and point.
    const dx=tip[0]-grip[0], dy=tip[1]-grip[1], dz=tip[2]-grip[2]
    const h=Math.hypot(dx,dz), length=Math.hypot(h,dy)
    const right=[-dz/h,0,dx/h], up=[-dx*dy/(h*length),h/length,-dz*dy/(h*length)]
    const at=(d,x=0,y=0)=>grip.map((v,i)=>v+d*(tip[i]-v)/length+k*(x*right[i]+y*up[i]))
    rod(at(-.144),at(.145),.022*k,slate)
    ball(at(-.144),[.03*k,.03*k,.03],gold)
    ball(grip,[.065*k,.054*k,.066],skin)
    for(const d of [-.045,-.015,.015,.045]){
      ball(at(d,.033,-.012),[.032*k,.046*k,.018],'#eea47c')
      ball(at(d,.036,.005),[.029*k,.036*k,.017],skin)
    }
    rod(at(.045,-.036,.026),at(.023,.024,.045),.021*k,skin)
    const guard=at(.117), guardL=at(.117,-.155), guardR=at(.117,.155)
    rod(guardL,guardR,.017*k,gold)
    for(const end of [guardL,guardR])ball(end,[.021*k,.03*k,.021],gold)
    ball(guard,[.054*k,.044*k,.031],gold)
    ball(at(.145),[.027*k,.024*k,.012],'#238978')
    for(const side of [-1,1])for(const edge of [-1,1]){
      const section=(d,w,r)=>[at(d,0,w*edge),at(d,.42*r*side,.8*w*edge),at(d,r*side)]
      const a=section(.147,.034,.014), b=section(length-.125,.019,.008)
      for(const i of [0,1]){
        const color=i===0?'#ffffff':edge>0?'#c2eafa':'#6595af'
        quad(a[i],b[i],b[i+1],a[i+1],color)
        tri(b[i],tip,b[i+1],color)
        if(recordBlade){
          recordBlade(a[i],b[i],b[i+1])
          recordBlade(b[i+1],a[i+1],a[i])
          recordBlade(b[i],tip,b[i+1])
        }
      }
    }
    return {eye:head(-.048,1.597,-.121),otherEye:head(.048,1.597,-.121),...features(),shoulder,elbow,grip,guard,tip,guardL,guardR,
      gripL:at(0,-.065),gripR:at(0,.065)}
  }
  const blade=(x,h=0,d=0)=>[.73+x-.21*h,1.245+.21*x+h,-.19+d]
  rod(blade(-.18),blade(.135),.021,ink)
  ball(blade(-.18),[.032,.031,.031],gold)
  rod(blade(.12,-.105),blade(.12,.105),.017,gold)
  ball(blade(.128),[.046,.043,.034],gold)
  const tip=blade(1.17)
  for(const s of [-1,1])for(const side of [-1,1]){
    const color=s>0?'#fafefe':'#90bdcb'
    quad(blade(.15,.029*s),blade(1.062,.018*s),blade(1.062,0,.006*side),blade(.15,0,.012*side),color)
    tri(blade(1.062,.018*s),tip,blade(1.062,0,.006*side),color)
  }
  return {eye:head(-.048,1.597,-.121),tip,
    gripL:[grip[0]-.061,grip[1],grip[2]],gripR:[grip[0]+.061,grip[1],grip[2]],
    ...features()}
  function features(){
    return {brow:head(0,1.69,-.104),chin:head(0,1.486,-.103),
      cheekL:head(-.108,1.613,0),cheekR:head(.108,1.613,0)}
  }
}
