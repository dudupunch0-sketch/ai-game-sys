// Only the trusted, bundled renderer runs on the host.
const fs=require('node:fs'),{createCanvas}=require('@napi-rs/canvas')
const {config,steps}=JSON.parse(fs.readFileSync(0,'utf8'))
const canvas=createCanvas(960,540)
const game=require(config.mode==='arena'?'../game/arena.js':config.mode==='crow'?'../game/crow.js':'../game/scene.js').createGame(canvas,config)
let states=[game.state()]
for(const {keys,frames} of steps){
  keys.forEach(k=>game.key(k,true))
  for(let i=0;i<frames;i++)game.tick(1/60)
  keys.forEach(k=>game.key(k,false))
  states.push(game.state())
  if(states.length<=3){
    const name=states.length===2?'start':'move'
    const restore=game.state().eyes
    if(restore){game.key('v',true);game.key('v',false)}
    for (const show of [false,true]){
      game.draw(show)
      fs.writeFileSync(name+(show?'.png':'-background.png'),canvas.toBuffer('image/png'))
    }
    if(restore){game.key('v',true);game.key('v',false)}
  }
}
console.log(JSON.stringify(states))
