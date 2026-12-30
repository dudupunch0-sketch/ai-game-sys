const assert=require('node:assert/strict')
const {bake,mesh,W,H,step,depth}=require('../game/brick-wall.js')
const {coarse,height,normal,detail}=bake()
const at=(x,y)=>y*W+x
const channel=(x,y,c)=>normal[at(x,y)*3+c]
assert(height[at(120,40)]>height[at(120,0)]+100)
assert(height[at(240,40)]<height[at(240,120)]-100,'staggered joints')
for(const [x,y,channelIndex,sign] of [[7,40,0,-1],[233,40,0,1],[120,7,1,-1],[120,73,1,1]]){
  let sum=0,residual=0
  for(let k=-3;k<=3;k++){
    const i=x+(channelIndex?0:k),j=y+(channelIndex?k:0)
    sum+=sign*(channel(i,j,channelIndex)-127.5)
    residual+=sign*(detail[3*at(i,j)+channelIndex]-127.5)
    assert(channel(i,j,2)>127)
  }
  assert(sum>200&&sum>residual+100,'outward normal, no duplicated bevel')
}
const flat=mesh(null,1)
assert.deepEqual([...flat.indices],[0,1,2,2,1,3])
assert.deepEqual([...flat.data.slice(0,8)],[-1.5,-1,0,0,0,0,0,1])
assert.deepEqual([...flat.data.slice(-8)],[1.5,1,0,1,1,0,0,1])
for(const strength of [0,1,2]){
  const {data,nx,ny,indices}=mesh(coarse,strength)
  assert.equal(indices.length,nx*ny*6)
  assert(indices.every(i=>i<data.length/8))
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const k=8*(j*(nx+1)+i),z=coarse[at(Math.min(W-1,i*step),Math.min(H-1,j*step))]
    assert(Math.abs(data[k+2]-strength*depth*z)<1e-7)
    assert(Math.abs(Math.hypot(data[k+5],data[k+6],data[k+7])-1)<1e-6)
    assert(data[k+7]>0)
  }
}
console.log('brick wall UV, height, tangent normals and displacement OK')
