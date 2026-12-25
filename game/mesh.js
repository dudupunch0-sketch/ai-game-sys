// Low-poly local space: +Y up, +Z forward. All geometry is built once.
function vehicleMesh(flight,paint,detail=false) {
  const data=[]
  const dark='#151729',ivory='#ffe3aa',glass='#303459'
  const rubber='#12111b',chrome='#b5adb3',lamp='#ff4434'
  const material=hex=>hex===glass?1:hex===rubber?2:hex===chrome?3:hex===lamp?4:hex===paint?5:0
  function face(hex,light,a,b,c,d) {
    const rgb=hex.slice(1).match(/../g).map(v=>Math.min(1,light*parseInt(v,16)/255))
    for(const p of d?[a,b,c,a,c,d]:[a,b,c])data.push(...p,...rgb,material(hex))
  }
  // Connect successive horizontal profiles, shading the four sides separately.
  function hull(color,sections) {
    let last
    for(const [z,w,low,high,topWidth=w] of sections){
      const next=[[-w,low,z],[w,low,z],[topWidth,high,z],[-topWidth,high,z]]
      if(!last)face(color,.91,...next)
      else for(let i=0;i<4;i++){
        const j=(i+1)%4
        face(color,[.47,.68,1.18,.94][i],last[i],last[j],next[j],next[i])
      }
      last=next
    }
    face(color,.8,...last)
  }
  function box(col,x,y,z,w,h,d) {
    const start=data.length
    hull(col,[z-d/2,z+d/2].map(t=>[t,w/2,y-h/2,y+h/2]))
    for(let i=start;i<data.length;i+=7)data[i]+=x
  }
  // Varying elliptical profiles cut across the forward or wheel axis.
  function lathe(col,x,y,z,rings,axle=false,steps=20){
    let last
    for(const [offset,w,h=w] of rings){
      const ring=Array.from({length:steps},(_,i)=>{
        const a=i*Math.PI*2/steps, u=Math.cos(a)*w, v=Math.sin(a)*h
        return axle?[x+offset,y+v,z+u]:[x+u,y+v,z+offset]
      })
      if(last)for(let i=0;i<steps;i++){
        const j=(i+1)%steps
        face(col,1,last[i],last[j],ring[j],ring[i])
      }
      last=ring
    }
  }
  if(!flight){
    for(const side of [-1,1])for(const z of [-.95,1.1]){
      lathe(rubber,.76*side,-.257,z,[[-.161,0],[-.161,.225],[-.125,.284],[.125,.284],[.161,.225],[.161,0]],true)
      if(detail){
        lathe(dark,.93*side,-.257,z,[[-.016,0],[-.016,.16],[.016,.16],[.016,0]],true)
        lathe(chrome,.95*side,-.257,z,[[0,.148],[.003,.16],[.001,.17]],true)
        for(let j=0;j<7;j++){
          const a=j*Math.PI*2/7,c=Math.cos(a),s=Math.sin(a)
          const points=spoke[0].map(([x,y,w])=>[side*(.954+x),-.257+(y+.084)*c-s*w,z+(y+.084)*s+c*w])
          for(const [i,k,l] of spoke[1])face(chrome,1,points[i],points[k],points[l])
        }
        lathe(chrome,.967*side,-.257,z,[[0,0],[0,.033]],true)
      }else lathe(chrome,.93*side,-.257,z,[[-.016,0],[-.016,.16],[.016,.16],[.016,0]],true)
    }
    hull(paint,[[-1.39,.78,-.28,.06],[-1.34,.91,-.33,.11,.85],[-1.18,.94,-.32,.16,.84],
                [.74,.9,-.33,.13],[1.57,.81,-.26,-.03]])
    hull(glass,[[-1.03,.76,.157,.16],[-.24,.74,.15,.51,.60],
                [.51,.74,.14,.51,.59],[1.02,.74,.12,.14]])
    box(paint,0,.524,.14,1.23,.052,.83)
    box(dark,0,-.086,-1.402,1.61,.19,.048)
    box(dark,0,-.312,-1.375,1.52,.087,.07)
    box(ivory,0,-.124,-1.445,.31,.129,.025)
    for(const s of [-1,1]){
      face(paint,1.2,[s*.71,.17,-1.06],[s*.8,.17,-1.06],
           [s*.63,.55,-.28],[s*.56,.55,-.28])
      for(let i=0;i<2;i++){
        lathe(lamp,s*(.44+i*.218),-.077,-1.439,[[0,0],[0,.081],[.01,.085]])
        lathe('#a8141c',s*(.44+i*.218),-.077,-1.443,[[0,0],[0,.048]])
      }
      for(let j=0;j<5;j++)box(dark,s*(.235+j*.057),-.288,-1.399,.023,.096,.068)
      lathe(chrome,s*.55,-.327,-1.45,[[0,.065],[.12,.065]])
      lathe(rubber,s*.55,-.327,-1.451,[[0,0],[0,.048]])
      box(chrome,s*.81,-.231,-1.37,.09,.035,.038)
      box(paint,s*.96,.17,.46,.19,.08,.11)
      box(dark,s*.58,.19,-1.21,.04,.11,.06)
    }
    box(paint,0,.25,-1.22,1.74,.045,.14)
    box(chrome,0,.078,-1.376,1.6,.019,.027)
    for(let i=0;i<4;i++)box(dark,0,.21+i*.049,-.939+i*.111,1.29-i*.036,.014,.036)
    box(lamp,0,.227,-1.3,.46,.044,.022)
  }else{
    // Tapered fuselage, canopy, wings, nacelles and tail surfaces.
    lathe(paint,0,0,0,[[-.93,0],[-.8,.039,.049],[-.21,.116,.129],[.31,.131,.139],[.61,.09],[.74,0]])
    lathe(glass,0,.098,0,[[-.34,0],[.01,.099,.131],[.23,.095,.12],[.48,0]])
    lathe(chrome,0,.098,0,[[.11,.102,.132],[.127,.102,.132]])
    for(const s of [-1,1]){
      const chord=(x,y,a,b)=>[[x*s,y,a],[x*s,y,b],[x*s,y-.042,b],[x*s,y-.042,a]]
      let prev=chord(.04,.017,-.184,.34)
      for(const [x,y,a,b,col] of [[.82,.079,.002,.27,ivory],[.9,.088,.021,.26,paint],
                                  [.98,.096,.049,.244,ivory],[1.05,.112,.085,.219,paint]]){
        const next=chord(x,y,a,b)
        for(let i=0;i<4;i++){
          const j=(i+1)%4
          face(col,[1,.6,.7,.68][i],prev[i],prev[j],next[j],next[i])
        }
        prev=next
      }
      face(paint,1,[0,.036,-.82],[s*.39,.078,-.78],[s*.39,.078,-.69],[0,.04,-.50])
      const engine=.39*s
      lathe(paint,engine,-.023,0,[[-.165,0],[-.1,.066],[.13,.091],[.36,.086],[.42,0]])
      lathe(chrome,engine,-.023,0,[[.32,.09],[.358,.09]])
      lathe(dark,engine,-.023,0,[[-.155,0],[-.155,.043],[-.10,.05]])
      box(lamp,1.027*s,.11,.15,.033,.02,.045)
      face(dark,1,[s*.52,.061,.01],[s*.93,.101,.092],[s*.93,.101,.098],[s*.52,.061,.017])
    }
    for(const s of [-1,1])
      face(ivory,s>0?.76:1,[s*.016,.01,-.86],[s*.016,.282,-.829],
           [s*.016,.282,-.74],[s*.016,.03,-.42])
    box(paint,0,.187,-.792,.036,.046,.11)
  }
  return new Float32Array(data)
}

