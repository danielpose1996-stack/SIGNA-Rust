// Conversor de recursos de compilación. Solo acepta los PNG RGB/RGBA de 8 bits sin entrelazar.
import {crc32,deflateSync,inflateSync} from 'node:zlib'
const header=Buffer.from([137,80,78,71,13,10,26,10])
export const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,data){
  const block=Buffer.concat([Buffer.from(name),data])
  return Buffer.concat([word(data.length),block,word(crc32(block))])
}
function paeth(a,b,c){
  const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c)
  if(da<=db&&da<=dc)return a
  return db<=dc?b:c
}
export function decode(bytes){
  if(!bytes.subarray(0,8).equals(header)||bytes.toString('ascii',12,16)!=='IHDR')throw Error('Se esperaba un PNG')
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20)
  const channels=bytes[25]===6?4:3
  if(!width||!height||width>4096||height>4096||bytes[24]!==8||![2,6].includes(bytes[25])||bytes[28])throw Error('Formato PNG no admitido')
  const data=[]
  for(let i=8;i<bytes.length;){
    const end=i+8+bytes.readUInt32BE(i)
    if(end+4>bytes.length||crc32(bytes.subarray(i+4,end))!==bytes.readUInt32BE(end))throw Error('CRC de imagen inválido')
    if(bytes.toString('ascii',i+4,i+8)==='IDAT')data.push(bytes.subarray(i+8,end))
    i=end+4
  }
  const stride=width*channels+1
  const raw=inflateSync(Buffer.concat(data),{maxOutputLength:height*stride})
  if(raw.length!==height*stride)throw Error('PNG incompleto')
  const pixels=Buffer.alloc(width*height*4,255)
  for(let y=0;y<height;y++){
    const filter=raw[y*stride]
    if(filter>4)throw Error('Filtro PNG no válido')
    for(let x=0;x<stride-1;x++){
      const i=y*stride+1+x
      const a=x>=channels?raw[i-channels]:0,b=y?raw[i-stride]:0,c=x>=channels&&y?raw[i-stride-channels]:0
      raw[i]+=filter===4?paeth(a,b,c):filter===3?(a+b)>>1:filter===2?b:filter===1?a:0
      pixels[4*(y*width+Math.floor(x/channels))+x%channels]=raw[i]
    }
  }
  return {width,height,pixels}
}
export function encode({width,height,pixels}){
  const raw=Buffer.alloc(height*(width*4+1))
  for(let y=0;y<height;y++){
    raw[y*(width*4+1)]=4
    for(let x=0;x<width*4;x++){
      const i=y*width*4+x
      raw[i+y+1]=pixels[i]-paeth(x>=4?pixels[i-4]:0,y?pixels[i-width*4]:0,x>=4&&y?pixels[i-width*4-4]:0)
    }
  }
  const info=Buffer.concat([word(width),word(height),Buffer.from([8,6,0,0,0])])
  return Buffer.concat([header,chunk('IHDR',info),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
