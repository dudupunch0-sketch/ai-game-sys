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
