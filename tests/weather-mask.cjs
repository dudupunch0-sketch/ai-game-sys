const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../game/weather-mask.js'),'utf8')
const env={}
const {prepare,decode}=vm.runInNewContext(source+'\nweatherMask',env)
const pixels=new Uint8ClampedArray(9*8*4)
pixels.set([180,180,180,255],0)
pixels.set([0,0,0,255],4*4)
pixels.set([90,90,90,255],4*9*7)
const result=prepare(pixels,pixels,9,8)
assert.equal(result.length,72)
assert.deepEqual([...result.slice(0,5)],[180,180,180,0,0])
assert.equal(result[27],180)
assert.equal(result[28],0)
assert.equal(result[36],90)
assert.equal(result[63],90)
assert.equal(result[8],0)
const edited=pixels.slice()
edited[3]=125
assert.equal(prepare(edited,pixels,9,8)[0],180)
edited[0]++
assert.throws(()=>prepare(edited,pixels,9,8),/무채색/)
const flipped=pixels.slice()
for(let y=0;y<8;y++)flipped.set(pixels.slice(y*36,y*36+36),(7-y)*36)
assert.throws(()=>prepare(flipped,pixels,9,8),/UV/)
assert.throws(()=>prepare(pixels,pixels,8,10),/크기/)
const blank=new Uint8Array(4)
assert.throws(()=>prepare(blank,blank,1,1),/영역/)

async function testDecode(){
  const header=Buffer.alloc(33)
  let calls=0,closed=0
  env.createImageBitmap=async()=>{calls++;return {width:1024,height:1024,close(){closed++}}}
  await assert.rejects(decode({size:8388609}),/8 MB/)
  await assert.rejects(decode(new Blob([header])),/PNG/)
  header.set(Buffer.from('89504e470d0a1a0a0000000d49484452','hex'))
  header.writeUInt32BE(1024,16)
  await assert.rejects(decode(new Blob([header])),/1024/)
  header.writeUInt32BE(1024,20)
  const file=new Blob([header])
  header[12]=0
  await assert.rejects(decode(new Blob([header])),/PNG/)
  assert.equal(calls,0)
  await assert.rejects(decode(file),/해석/)
  assert.equal(closed,1)
  const ctx={drawImage(){},getImageData(){return {data:pixels}}}
  env.document={createElement:()=>({getContext:()=>ctx})}
  assert.equal(await decode(file),pixels)
  assert.equal(closed,2)
}
testDecode().catch(e=>{console.error(e);process.exitCode=1})
