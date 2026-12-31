function shotAngles(eyeHeight,focusHeight,radius,yaw){
  const eye=Math.asin((focusHeight-eyeHeight)/radius)
  // Keep the lens above the roof even on a wide orbit.
  const low=Math.asin(Math.min(Math.sin(.18),(focusHeight-.1)/radius))
  const shot=(id,label,pitch,roll=0)=>({id,label,pitch,roll,radius,yaw,subject:'hero',mode:'orbit'})
  return [
    shot('eye','눈높이',eye),
    shot('high','하이',-.56),
    shot('low','로우',low),
    shot('dutch','더치',eye,-.30)
  ]
}

// Horizontal orbit through the subject. Keeping focal length / radius
// constant preserves the projected scale on the plane through the pivot.
function lensShots(radius){
  return [false,true].flatMap(match=>[.65,1.35].map(zoom=>({
    mode:'orbit',subject:'hero',yaw:-.94,pitch:0,roll:0,shift:0,zoom,
    radius:match?Number((radius*zoom).toFixed(3)):radius,
    label:(match?'크기 맞춤':'위치 고정')+' · '+(zoom<1?'광각':'망원')
  })))
}
