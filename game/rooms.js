// Coordinates are in the same XZ plane as the combat simulation.
const rooms=[
  {name:'외성 광장',round:1,w:16,h:16,tint:0x355768,waves:[95,78],pillars:[],doors:[[-7,1],[7,2]]},
  {name:'죽림',round:2,w:15,h:16,tint:0x255856,waves:[88,108],
    pillars:[[-8,-7],[0,-7],[8,-7],[-5,0],[5,0],[-8,7],[0,7],[8,7]],doors:[[0,3]]},
  {name:'성벽 다리',round:2,w:6,h:22,tint:0x62505c,waves:[106,138],pillars:[],doors:[[0,3]]},
  {name:'월식궁',round:3,w:15,h:15,tint:0x503653,waves:[120,96],
    pillars:[[-8,-6],[8,-6],[-8,6],[8,6]],doors:[]}
]
function confine(room,p){
  p.x=Math.max(-room.w,Math.min(room.w,p.x))
  p.z=Math.max(-room.h,Math.min(room.h,p.z))
  for(const [x,z] of room.pillars){
    const a=p.x-x,b=p.z-z,r=a*a+b*b
    if(r<1.69){
      const d=Math.sqrt(r)||1
      p.x=x+(r?a/d:1)*1.3;p.z=z+b/d*1.3
    }
  }
}
// Tangent steering around the first column along the chase path.
function detour(room,u,dx,dz,d){
  let nearest=d,side=0
  for(const [x,z] of room.pillars){
    const a=x-u.x,b=z-u.z,f=(a*dx+b*dz)/d,c=(a*dz-b*dx)/d
    if(f>0&&f<nearest&&f<3&&Math.abs(c)<1.34){
      nearest=f;side=c>=0?1:-1
    }
  }
  return side
}
if(typeof module!=='undefined')module.exports={rooms,confine,detour}
