const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=['studio-drum','drum-atlas','surface-atlas','obj-uv'].map(name=>
  fs.readFileSync(path.join(__dirname,'../game',name+'.js'),'utf8')).join('\n')
const {parse,drum,atlas,obj}=vm.runInNewContext(source+
  '\n;({parse:objUV.parse,drum:drumMesh,atlas:drumAtlas,obj:surfaceAtlas.obj})',{TextEncoder})
const original=atlas.create(drum)
assert.deepEqual(parse(drum,obj('drum',drum,original)),original)

const mesh={vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],faces:[[0,1,2],[0,2,3]]}
const input=`mtllib ignored.mtl
v 1e-6 0 0
v 1 0 0
v 1 1 0
v 0 1 0
vn 0 0 1
vt 1 1
vt 0 1
vt 0 0
vt 1 0
f -2/-4/-1 -1/-3/-1 -4/-2/-1 # reordered
f 1/3 2/4 3/1`
const result=parse(mesh,input.replaceAll('\n','\r\n'))
assert.deepEqual(JSON.parse(JSON.stringify(result)),[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])
assert.notEqual(result[0],result[3])
for(const [token,bad] of [
  ['1e-6','3e-6'],['1e-6','NaN'],['vt 1 1','vt 1e309 0'],['vt 1 1','vt 0x1 0'],
  ['vt 1 1','vt 1.2 0'],['1/3','1//1'],['1/3','1/0'],['1/3','1/5'],['1/3','1/3/2'],
  ['1/3','-5/3'],['1/3','1/3/1/1'],['2/4 3/1','3/1 2/4'],['3/1','3/1 4/2'],
  ['f 1/3 2/4 3/1',''],['f 1/3 2/4 3/1','f 1/3 3/1 4/2']
])assert.throws(()=>parse(mesh,input.replace(token,bad)),/OBJ/,bad)
assert.throws(()=>parse(mesh,input+'\n#'+'가'.repeat(3*1024*1024)),/8 MiB/)
