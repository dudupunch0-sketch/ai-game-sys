// One immutable record per key so tabs never rewrite a shared index.
const assetPresets=(()=>{
  function prefix(asset){
    if(!['wood','rock','drum','chest'].includes(asset?.id)||asset.version!==1)
      throw Error('지원하지 않는 자산 또는 버전입니다.')
    return 'asset-presets:1:'+asset.id+':'+asset.version+':'
  }

  function checkKeys(record,keys){
    if(!record||typeof record!=='object'||Array.isArray(record)||
       Object.keys(record).length!==keys.length||!keys.every(k=>Object.hasOwn(record,k)))
      throw Error('프리셋 항목이 올바르지 않습니다.')
  }

  const idPattern=/^\d{13}-[a-f0-9]{32}$/
  function checkId(id){
    if(typeof id!=='string'||!idPattern.test(id))
      throw Error('프리셋 ID가 올바르지 않습니다.')
    return id
  }

  function material(asset,name,values){
    if(typeof name!=='string'||/[\u0000-\u001f\u007f-\u009f]/.test(name)||
       !name.trim()||[...name.trim()].length>40)
      throw Error('프리셋 이름을 1~40자로 입력하세요.')
    const keys=asset.id==='drum'?['rough','wear','metal']:['rough','wear']
    checkKeys(values,keys)
    const copy={}
    for(const key of keys){
      const n=values[key]
      if(!Number.isInteger(n)||n<0||n>100)throw Error('재질 값은 0~100 사이 정수여야 합니다.')
      copy[key]=n
    }
    return {name:name.trim(),assetId:asset.id,assetVersion:asset.version,schema:1,values:copy}
  }

  function parse(asset,json){
    if(typeof json!=='string'||json.length>4096||new TextEncoder().encode(json).length>4096)
      throw Error('프리셋은 4096바이트 이하의 JSON 문자열이어야 합니다.')
    let data
    try{data=JSON.parse(json)}catch{throw Error('프리셋 JSON을 읽을 수 없습니다.')}
    checkKeys(data,['id','name','assetId','assetVersion','schema','values'])
    if(data.schema!==1||data.assetId!==asset.id||data.assetVersion!==asset.version)
      throw Error('프리셋 형식 또는 자산 버전이 일치하지 않습니다.')
    return {id:checkId(data.id),...material(asset,data.name,data.values)}
  }

  function open(storage){
    function access(operation){
      try{return operation(storage===undefined?globalThis.localStorage:storage)}
      catch{throw Error('프리셋 저장소 권한과 남은 용량을 확인하세요.')}
    }

    function ids(base){
      return access(store=>{
        const found=new Set()
        const length=store.length
        for(let i=0;i<length;i++){
          const key=store.key(i)
          if(key?.startsWith(base))found.add(key.slice(base.length))
        }
        return [...found].sort().reverse()
      })
    }

    function read(asset,base,id,onInvalid){
      const key=base+id
      const json=access(store=>store.getItem(key))
      if(json===null)return null
      try{
        const item=parse(asset,json)
        if(item.id!==id)throw Error('저장된 프리셋 ID가 일치하지 않습니다.')
        return item
      }catch(error){
        if(!onInvalid)throw error
        onInvalid(error,id)
        return null
      }
    }

    function list(asset,onInvalid){
      const base=prefix(asset)
      // A different tab may have removed an item since enumeration.
      return ids(base).map(id=>read(asset,base,id,onInvalid)).filter(Boolean)
    }

    function save(asset,name,values){
      const base=prefix(asset),data=material(asset,name,values)
      const latest=ids(base).find(id=>idPattern.test(id)&&!id.startsWith('9999999999999-'))
      // Keep sequential saves ordered even within one clock tick.
      const time=Math.max(Date.now(),latest?Number(latest.slice(0,13))+1:0)
      const bytes=crypto.getRandomValues(new Uint8Array(16))
      const id=checkId(time+'-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''))
      const item={id,...data}
      if(access(store=>store.getItem(base+id))!==null)throw Error('중복된 프리셋 ID입니다.')
      access(store=>store.setItem(base+id,JSON.stringify(item)))
      return item
    }

    function load(asset,id){
      const item=read(asset,prefix(asset),checkId(id))
      if(!item)throw Error('프리셋을 찾을 수 없습니다.')
      return item
    }

    function remove(asset,id){
      const item=load(asset,id)
      access(store=>store.removeItem(prefix(asset)+id))
      return item
    }

    function exportJSON(asset,id){return JSON.stringify(load(asset,id),null,2)}
    function importJSON(asset,json){
      prefix(asset)
      const {name,values}=parse(asset,json)
      return save(asset,name,values)
    }
    return {list,save,load,remove,exportJSON,importJSON}
  }
  return {open}
})()
if(typeof module!=='undefined')module.exports=assetPresets
