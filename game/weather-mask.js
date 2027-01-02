// Canvas RGBA and the returned single-channel texture both start at the top row.
const weatherMask=(()=>{
  const size=1024
  async function decode(file){
    if(!file||file.size>8*1024*1024)throw Error('8 MB 이하의 PNG를 선택하세요.')
    let header
    try{header=new DataView(await file.slice(0,33).arrayBuffer())}
    catch{throw Error('PNG 파일을 읽지 못했습니다.')}
    if(header.byteLength!==33||header.getUint32(0)!==0x89504e47||
       header.getUint32(4)!==0x0d0a1a0a||header.getUint32(8)!==13||
       header.getUint32(12)!==0x49484452)throw Error('올바른 PNG 파일을 선택하세요.')
    if(header.getUint32(16)!==size||header.getUint32(20)!==size)
      throw Error('1024×1024 PNG가 필요합니다.')
    let bitmap
    try{
      bitmap=await createImageBitmap(file,{colorSpaceConversion:'none'})
      if(bitmap.width!==size||bitmap.height!==size)throw Error()
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=size
      const ctx=canvas.getContext('2d')
      ctx.drawImage(bitmap,0,0)
      return ctx.getImageData(0,0,size,size).data
    }catch{throw Error('PNG 이미지를 해석하지 못했습니다.')}
    finally{bitmap?.close()}
  }

  function prepare(pixels,reference,width,height){
    const count=width*height
    if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<=0||height<=0||
       pixels?.length!==4*count||reference?.length!==4*count)
      throw Error('마스크와 전개도 크기가 맞지 않습니다.')
    const out=new Uint8Array(count)
    let covered=0
    for(let i=0;i<count;i++){
      const k=4*i,a=pixels[k+3],b=reference[k+3]
      if(a!==b){
        // Only partial coverage on a reference boundary can differ.
        const x=i%width
        const edge=(x>0&&!!reference[k-1]!==!!b)||(x+1<width&&!!reference[k+7]!==!!b)||
          (i>=width&&!!reference[k+3-width*4]!==!!b)||
          (i+width<count&&!!reference[k+3+width*4]!==!!b)
        if(!edge||Math.abs(a-b)===255)throw Error('투명 영역이 현재 UV 전개도와 다릅니다.')
      }
      if(!a)continue
      if(pixels[k]!==pixels[k+1]||pixels[k]!==pixels[k+2])
        throw Error('무채색 마스크 PNG를 선택하세요.')
      out[i]=pixels[k]
      if(b)covered++
    }
    if(!covered)throw Error('마스크에 유효한 영역이 없습니다.')

    // Search original coverage only, so padding never propagates or wraps.
    for(let i=0;i<count;i++){
      if(pixels[4*i+3])continue
      const x=i%width,y=Math.floor(i/width)
      const left=Math.max(-3,-x),right=Math.min(3,width-1-x),bottom=Math.min(3,height-1-y)
      let best=10
      for(let dy=Math.max(-3,-y);dy<=bottom;dy++){
        for(let dx=left;dx<=right;dx++){
          const d=dx*dx+dy*dy,j=i+dy*width+dx
          if(d<best&&pixels[4*j+3]){
            best=d
            out[i]=out[j]
          }
        }
      }
    }
    return out
  }
  // A shared context may switch from the studio viewer to the chest.
  // Rebind the sampler on every draw, but upload only on data changes.
  function texture(gl,unit){
    let handle,current
    return data=>{
      if(!data){
        if(handle)gl.deleteTexture(handle)
        handle=current=null
        return
      }
      gl.activeTexture(gl.TEXTURE0+unit)
      handle??=gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D,handle)
      if(current!==data){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,size,size,0,gl.RED,gl.UNSIGNED_BYTE,data)
        for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
          gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,1)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
        gl.generateMipmap(gl.TEXTURE_2D)
        current=data
      }
      gl.activeTexture(gl.TEXTURE0)
    }
  }
  return {decode,prepare,texture}
})()
