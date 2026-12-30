// Each pass uses the same coordinates. The subject owns its contours and shadow masks.
window.Webtoon = (() => {
  const stages = ['선화','명암','채색','배경','보정']
  function backdrop(c) {
    const sky = c.createLinearGradient(0,0,550,1000)
    ;['#12122a','#4b4568','#cd8b88','#261935'].forEach((v,i)=>sky.addColorStop(i/3,v))
    c.fillStyle=sky
    c.fillRect(0,0,800,1000)
    c.fillStyle='#fff0ce'
    c.beginPath()
    c.arc(570,215,170,0,Math.PI*2)
    c.fill()
    for(let i=0;i<65;i++){
      c.fillStyle=i%2?'#e8bdd622':'#17173633'
      c.fillRect((i*137)%840-220,(i*97)%600,60+(i*13)%430,1+i%4)
    }
    for(let j=0;j<3;j++){
      c.fillStyle=['#564466','#372b50','#1f1b36'][j]
      c.beginPath()
      c.moveTo(0,1000)
      for(let i=0;i<=80;i++){
        c.lineTo(i*10,430+j*100+90*Math.sin(i*.11+j)+13*Math.cos(i*1.5))
      }
      c.lineTo(800,1000)
      c.fill()
    }
  }
  function finish(c){
    const vignette=c.createRadialGradient(400,410,230,400,410,670)
    vignette.addColorStop(0,'#190d3200')
    vignette.addColorStop(1,'#130d31a8')
    c.fillStyle=vignette
    c.fillRect(0,0,800,1000)
    c.shadowColor='#c27aff'
    c.shadowBlur=17
    for(const [color,d] of [
      ['#9e57eed0','M-10 960 Q235 770 455 765 L383 787 Q690 738 845 548 Q680 775 357 808 L405 790 Q140 865 -10 960'],
      ['#fff2ff','M-10 946 Q200 801 391 780 Q193 821 -10 959 M495 763 Q714 706 816 596 Q712 724 495 763'],
      ['#f2bdff','M-10 791 Q61 755 197 740 Q49 770 -10 802 M610 835 Q740 794 825 693 Q762 788 610 835']
    ]){
      c.fillStyle=color
      c.fill(new Path2D(d))
    }
    for(let i=0;i<84;i++){
      const x=(i*311)%800,y=(i*i*29+67*i)%1000
      if(x>205&&x<590&&y>220&&y<560)continue
      c.fillStyle=i%3?'#ffd598':'#fff1ff'
      c.beginPath()
      c.ellipse(x,y,2+i%10,1+i%3,-.65,0,Math.PI*2)
      c.fill()
    }
  }
  function render(canvas,subject,options){
    const c=canvas.getContext('2d')
    c.save()
    c.scale(canvas.width/800,canvas.height/1000)
    c.fillStyle='#fffaf3'
    c.fillRect(0,0,800,1000)
    if(options.stage>=3)backdrop(c)
    c.save()
    subject(c,options)
    c.restore()
    if(options.stage===4)finish(c)
    c.restore()
  }
  return {stages,render}
})()
