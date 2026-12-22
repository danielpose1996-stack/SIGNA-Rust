import {mkdirSync,writeFileSync} from 'node:fs'
import {crc32,deflateSync} from 'node:zlib'
const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
const chunk=(name,data)=>{
  const bytes=Buffer.concat([Buffer.from(name),data])
  return Buffer.concat([word(data.length),bytes,word(crc32(bytes))])
}
const size=256
const rows=[]
for(let y=0;y<size;y++){
  const row=Buffer.alloc(1+size*4)
  for(let x=0;x<size;x++){
    const l=Math.max(Math.abs(x-127.5)-79,0),t=Math.max(Math.abs(y-127.5)-79,0)
    const mark=(x>=63&&x<193&&((y>=48&&y<72)||(y>=184&&y<208)))||
      (y>=72&&y<184&&Math.abs(x-(144-Math.abs(y-128)))<17)
    row.set(mark?[190,246,229,255]:[20,82,79,l*l+t*t<46*46?255:0],1+x*4)
  }
  rows.push(row)
}
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
  chunk('IHDR',Buffer.concat([word(size),word(size),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(Buffer.concat(rows))),chunk('IEND',Buffer.alloc(0))])
const header=Buffer.alloc(22)
header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);header.writeUInt16LE(1,10)
header.writeUInt16LE(32,12);header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18)
mkdirSync('src-tauri/icons',{recursive:true})
writeFileSync('src-tauri/icons/icon.png',png)
writeFileSync('src-tauri/icons/icon.ico',Buffer.concat([header,png]))
