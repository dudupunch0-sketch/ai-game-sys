const assert=require('node:assert/strict')
const {open}=require('../game/asset-presets.js')
const rows=new Map([['other','untouched']])
const store={
  get length(){return rows.size},
  key(i){return [...rows.keys()][i]??null},
  getItem(key){return rows.get(key)??null},
  setItem(key,value){rows.set(key,value)},
  removeItem(key){rows.delete(key)}
}
const a=open(store),b=open(store)
const [wood,rock,drum,chest]=['wood','rock','drum','chest'].map(id=>({id,version:1}))
const values={rough:0,wear:100}
const first=a.save(wood,'  나무  ',values)
assert.equal(first.name,'나무')
values.rough=35
const second=b.save(wood,'나무',values)
assert.notEqual(second.id,first.id)
assert.deepEqual(a.list(wood),[second,first])
assert.equal(first.values.rough,0)
const json=b.exportJSON(wood,first.id)
assert.deepEqual(JSON.parse(json),first)
const imported=a.importJSON(wood,json)
assert.notEqual(imported.id,first.id)
assert.deepEqual(imported,{...first,id:imported.id})
assert.deepEqual(b.remove(wood,second.id),second)
assert.deepEqual(a.list(wood),[imported,first])
for(const asset of [rock,drum,chest]){
  const inputs=asset===drum?{...values,metal:58}:values
  const item=a.save(asset,'표면',inputs)
  assert.deepEqual(b.list(asset),[item])
  assert.deepEqual(b.load(asset,item.id).values,inputs)
}
function rejects(fn){
  const before=[...rows]
  assert.throws(fn,/[가-힣]/)
  assert.deepEqual([...rows],before)
}
rejects(()=>a.remove(wood,second.id))
rejects(()=>b.load(rock,first.id))
rejects(()=>a.importJSON(rock,json))
rejects(()=>a.list({...wood,version:2}))
rejects(()=>a.save({id:'unknown',version:1},'표면',values))
rejects(()=>a.save(drum,'표면',values))
for(const name of [null,' ','a\nb','가'.repeat(41)])
  rejects(()=>a.save(wood,name,values))
for(const rough of [-1,101,NaN,Infinity,null,1.5,'1',true])
  rejects(()=>a.save(wood,'표면',{...values,rough}))
for(const patch of [{schema:2},{assetVersion:'1'},{id:'../'},{name:''},{extra:1},
  {values:{rough:1}},{values:{...values,metal:1}},{values:{...values,wear:'1'}}])
  rejects(()=>b.importJSON(wood,JSON.stringify({...first,...patch})))
for(const bad of ['{','null',null,'[]',' '.repeat(4096)+json])
  rejects(()=>a.importJSON(wood,bad))
const fail=()=>{throw Error('denied')}
rejects(()=>open({...store,setItem:fail}).save(wood,'표면',values))
rejects(()=>open({...store,removeItem:fail}).remove(wood,first.id))
rejects(()=>open({...store,getItem:fail}).load(wood,first.id))
const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
Object.defineProperty(globalThis,'localStorage',{configurable:true,get:fail})
try{rejects(()=>open().list(wood))}
finally{
  if(original)Object.defineProperty(globalThis,'localStorage',original)
  else delete globalThis.localStorage
}
const key=[...rows.keys()].find(k=>k.endsWith(first.id))
rows.set(key,JSON.stringify(imported))
rejects(()=>b.remove(wood,first.id))
rows.set(key,'{')
rejects(()=>a.list(wood))
assert.deepEqual(b.load(wood,imported.id),imported)
const base=key.slice(0,-first.id.length)
rows.set(base+'malformed','{}')
rows.set(base+'9999999999999-'+'a'.repeat(32),'{}')
const valid=b.save(wood,'정상',values)
const errors=[]
assert.deepEqual(a.list(wood,error=>errors.push(error)),[valid,imported])
assert.equal(errors.length,3)
rejects(()=>open({...store,getItem:fail}).list(wood,()=>{}))
assert.equal(rows.get('other'),'untouched')
console.log('재질 프리셋 검증 통과')
