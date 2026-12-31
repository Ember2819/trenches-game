// Strip superseded art from the licensed mesh pack before it enters HTML.
// The three retained batches are the receiver, furniture and moving bolt.
// Vertex records are little-endian fixed-point position / normal / UV (16 B).
export function receiver(pack){
  let offset=0
  const parts=[]
  for(const cut of [-404,-170,-Infinity]){
    const count=pack.readUInt16LE(offset),size=pack.readUInt16LE(offset+2)
    const start=offset+4,faces=start+count*16
    offset=faces+size*2
    const ids=new Map(),kept=[]
    const depth=i=>pack.readInt16LE(start+i*16+4)
    // The animated lever replaces the cast selector and stops. Remove
    // only whole faces inside the old control on the receiver.
    const oldSelector=i=>{
      const v=start+i*16,x=pack.readInt16LE(v)/64,y=pack.readInt16LE(v+2)/64,z=depth(i)/64
      return Math.abs(x)>7.4&&y>-45&&y<-30&&z>-40&&z<0
    }
    for(let f=faces;f<offset;f+=6){
      const a=pack.readUInt16LE(f),b=pack.readUInt16LE(f+2),c=pack.readUInt16LE(f+4)
      if(Math.max(depth(a),depth(b),depth(c))<=cut*64)continue
      if(!parts.length&&oldSelector(a)&&oldSelector(b)&&oldSelector(c))continue
      for(const id of [a,b,c]){
        if(!ids.has(id))ids.set(id,ids.size)
        kept.push(ids.get(id))
      }
    }
    const out=Buffer.alloc(4+ids.size*16+kept.length*2)
    out.writeUInt16LE(ids.size,0)
    out.writeUInt16LE(kept.length,2)
    for(const [id,index] of ids)pack.copy(out,4+index*16,start+id*16,start+(id+1)*16)
    kept.forEach((v,i)=>out.writeUInt16LE(v,4+ids.size*16+i*2))
    parts.push(out)
  }
  return Buffer.concat(parts)
}
