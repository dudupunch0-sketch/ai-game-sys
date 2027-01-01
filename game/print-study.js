// Keep the pose, base contours and paper identical across the four ink passes.
const PrintStudy=(()=>{
  const names=['여백','먹칠','빗금','조합','채색']
  const notes=[
    '눈과 칼날을 따라가며 선만으로도 형태가 읽히는지 살펴보세요.',
    '넓은 검은 면과 그 사이에 남긴 흰 틈을 비교하세요.',
    '머리카락과 옷 주름의 방향에 따라 바뀌는 빗금을 살펴보세요.',
    '먹칠 옆의 빗금이 밝은 면으로 이어지는 부분을 확인하세요.',
    '같은 선에 색을 입혔을 때 시선이 먼저 닿는 곳을 비교하세요.'
  ]
  const modes=['paper','black','hatch','both']
  function draw(canvas,index){
    const options=index===4?{stage:2,light:.65,rim:false,hatch:false}:
      {stage:0,printMode:modes[index],hatch:false,rim:false}
    Webtoon.render(canvas,drawSwordswoman,options)
  }
  function board(){
    const page=document.createElement('canvas'),panel=document.createElement('canvas')
    panel.width=800
    panel.height=1000
    page.width=4200
    page.height=1300
    const ctx=page.getContext('2d')
    ctx.fillStyle='#16151b'
    ctx.fillRect(0,0,page.width,page.height)
    ctx.fillStyle='#f4bc90'
    ctx.font='bold 44px sans-serif'
    ctx.fillText('월영   /   흑백 표현 연구',60,87)
    ctx.font='32px monospace'
    ctx.fillText('WEBTOON LAB',3920,85)
    names.forEach((name,i)=>{
      draw(panel,i)
      const x=60+820*i
      ctx.drawImage(panel,x,145)
      ctx.font='bold 42px sans-serif'
      ctx.fillStyle='#fff7ed'
      ctx.fillText(name,x,1232)
    })
    return page
  }
  return {draw,board,names,notes}
})()
