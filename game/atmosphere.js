// Deterministic sky and sculpted cloud tiles. Generate once, never per frame.
function atmosphere(surface,seed,flight,sun){
  const {sin,cos,floor,min,max,exp,sqrt,abs,pow}=Math
  const sat=x=>min(1,max(0,x))
  function tile(w,h){
    const a=typeof document==='undefined'?new surface.constructor(w,h):document.createElement('canvas')
    a.width=w;a.height=h
    return a
  }
  let state=seed|0
  const random=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296
  const samples=Float32Array.from({length:65536},random)
  const mix=(a,b,f)=>a+(b-a)*f
  function noise(x,y){
    let i=floor(x),j=floor(y),a=x-i,b=y-j
    a=a*a*(3-2*a);b=b*b*(3-2*b)
    const n=(u,v)=>samples[(u&255)+((v&255)<<8)]
    return mix(mix(n(i,j),n(i+1,j),a),mix(n(i,j+1),n(i+1,j+1),a),b)
  }
  function fractal(x,y){
    return .51*noise(x,y)+.26*noise(2.1*x,2.1*y)+.14*noise(4.4*x,4.4*y)+.09*noise(9*x,9*y)
  }
  function paint(a,fn){
    const ctx=a.getContext('2d'),im=ctx.createImageData(a.width,a.height)
    for(let j=0,k=0;j<a.height;j++)for(let i=0;i<a.width;i++,k+=4)fn(im.data,k,i,j)
    ctx.putImageData(im,0,0)
  }
  let panorama,aspect
  function sky(ctx,W,H,h){
    const ratio=W/H
    if(aspect===ratio){ctx.drawImage(panorama,0,0,W,H);return}
    aspect=ratio
    const w=min(1450,max(420,Math.round(750*ratio))),height=Math.round(w/ratio)
    panorama=tile(w,height)
    const line=h/H,sy=line-(flight?.132:.087),radius=min(.057,ratio*.101)
    const hills=[]
    for(let i=0;i<w;i++){
      const u=i/w
      hills.push(Array.from({length:5},(_,j)=>{
        const slope=sat((abs(u-sun)-.062)*4.1)
        return (fractal(u*6+14,j*3.23)+.22*noise(u*76,j)+.05*noise(u*256,j))*
          (.23-j*.032)*slope
      }))
    }
    paint(panorama,(p,k,i,j)=>{
      const u=i/w,v=j/height,dx=(u-sun)*ratio,dy=v-sy
      const dist=sqrt(dx*dx+dy*dy),t=sat(v/line)
      const light=exp(-dist*4.6),hot=exp(-dist*14),shine=exp(-abs(dx)*4)
      let r=42+218*pow(t,1.24),g=68+92*t,b=119+11*t
      const n=fractal(u*4+v*2,v*22+6)
      const streak=sat((n+.10*noise(u*35,v*210)-.59)*7)*sat((line-v)*9)
      r+=streak*(94-40*t);g+=streak*39;b+=streak*21
      r+=160*light+100*hot;g+=100*light+100*hot;b+=25*light+94*hot
      if(dist<radius){r=255;g=255;b=221+31*(1-dist/radius)}
      if(v>line){
        const f=v-line
        const wave=fractal(15*u/(f+.13),3/(f+.04))-.5
        const path=exp(-abs(dx+wave*(.05+f))*(21/(1+f*4)))
        const spark=sat((wave+.5)*5-2.2)*path
        const fade=exp(-f*7)
        r=24+fade*145+wave*45+path*126+spark*168
        g=58+fade*76+wave*37+path*77+spark*137
        b=94+fade*49+wave*37+path*12+spark*80
        if(flight){r=247-177*f;g=173-161*f;b=129+46*f}
      }
      for(let l=0;l<5;l++){
        const base=line+(flight?.014:.009)*l+.014*noise(u*11,l+10)
        const height=hills[i][l]
        if(v>base || v<base-height || height<.004 || (flight && l>2))continue
        const haze=(1-l*.16),face=fractal(u*32+v*14,v*5+l)*19
        r=28+146*haze+shine*92+face
        g=35+70*haze+shine*61+face*.55
        b=66+63*haze+shine*29+face*.48
      }
      let grain=(random()-.5)*3
      p[k]=r+grain;p[k+1]=g+grain;p[k+2]=b+grain;p[k+3]=255
    })
    ctx.drawImage(panorama,0,0,W,H)
  }

  // A height field made of overlapping lobes provides consistent light and occlusion.
  function cumulus(index){
    const w=384,h=200,tileImage=tile(w,h),depth=new Float32Array(w*h)
    for(let i=0;i<62;i++){
      const u=random()*2-1, size=(1-abs(u)*.65)
      const r=(i<13?40+random()*29:9+random()*24)*size
      const x=w*.5+u*149,y=131-r*(.25+random()*.81)+random()*19
      for(let j=max(0,floor(y-r));j<min(h,y+r);j++)for(let a=max(0,floor(x-r));a<min(w,x+r);a++){
        const d=r*r-(x-a)**2-(y-j)**2
        if(d>0)depth[j*w+a]=max(depth[j*w+a],sqrt(d))
      }
    }
    const left=sun<.5?-1:1
    paint(tileImage,(p,k,i,j)=>{
      const n=fractal(i*.036,j*.047+index*19)-.5
      const x=floor(i+n*16),y=floor(j+n*15+7*noise(i*.12,j*.1))
      if(x<2||x>=w-2||y<2||y>=h-2)return
      const q=y*w+x,d=depth[q]
      if(!d)return
      const nx=(depth[q-2]-depth[q+2])*.25,ny=(depth[q-2*w]-depth[q+2*w])*.25
      const diffuse=(nx*left*.65-ny*.74+.14)/sqrt(1+nx*nx+ny*ny)
      const f=sat(1.24-y*.0068+diffuse*.43+n*.48),rim=exp(-d*.08)*sat(1.6-y*.01)
      p[k]=100+205*f+rim*80;p[k+1]=82+154*f+rim*56;p[k+2]=133+53*f+rim*43
      p[k+3]=255*sat(d*.23)*sat((h-14-j)/36)*sat(min(i,w-i)/22)
    })
    return tileImage
  }
  const clouds=flight?Array.from({length:6},(_,i)=>cumulus(i)):[]
  const grain=tile(192,192)
  paint(grain,(p,k)=>{p[k]=p[k+1]=p[k+2]=random()*255;p[k+3]=9})
  const pattern=surface.getContext('2d').createPattern(grain,'repeat')
  function finish(c,W,H){
    c.fillStyle=pattern;c.fillRect(0,0,W,H)
    const glow=c.createRadialGradient(W*.5,H*.45,0,W*.5,H*.45,Math.hypot(W,H)*.57)
    glow.addColorStop(.48,'#15162b00');glow.addColorStop(1,'#0b102859')
    c.fillStyle=glow;c.fillRect(0,0,W,H)
  }
  return {sky,clouds,finish}
}
if(typeof module!=='undefined')module.exports=atmosphere
