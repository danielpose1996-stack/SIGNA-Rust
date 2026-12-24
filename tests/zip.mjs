import { deflateRawSync, crc32 } from 'node:zlib'
export function zip(files) {
  const parts=[], index=[]
  let offset=0
  for (const [name,xml] of Object.entries(files)) {
    const data=Buffer.from(xml), packed=deflateRawSync(data)
    const h=Buffer.alloc(30)
    h.writeUInt32LE(0x04034b50)
    h.writeUInt16LE(20,4)
    h.writeUInt16LE(8,8)
    h.writeUInt32LE(crc32(data),14)
    h.writeUInt32LE(packed.length,18)
    h.writeUInt32LE(data.length,22)
    h.writeUInt16LE(name.length,26)
    const c=Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50)
    h.copy(c,6,4,30)
    c.writeUInt32LE(offset,42)
    parts.push(h,Buffer.from(name),packed)
    index.push(c,Buffer.from(name))
    offset+=30+name.length+packed.length
  }
  const end=Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(index.length/2,8)
  end.writeUInt16LE(index.length/2,10)
  end.writeUInt32LE(Buffer.concat(index).length,12)
  end.writeUInt32LE(offset,16)
  return Buffer.concat([...parts,...index,end])
}
