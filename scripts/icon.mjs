import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {decode,encode,word} from './png.mjs'

const dir='src-tauri/icons/'
const clamp=n=>Math.max(0,Math.min(255,Math.round(n)))
const sinc=x=>Math.abs(x)<1e-8?1:Math.sin(Math.PI*x)/(Math.PI*x)
function taps(n,size,offset){
  const ratio=n/size
  return Array.from({length:size},(_,j)=>{
    const mid=(j+0.5)*ratio-0.5+offset
    let total=0
    const pairs=[]
    for(let i=Math.ceil(mid-2*ratio);i<=mid+2*ratio;i++){
      if(i<offset||i>=offset+n)continue
      const x=(i-mid)/ratio,w=sinc(x)*sinc(x/2)
      pairs.push([i,w])
      total+=w
    }
    return pairs.map(([i,w])=>[i,w/total])
  })
}
// Lanczos de dos lóbulos con alfa premultiplicado para evitar halos en el borde.
function resize(src,size,left=0,top=0,n=src.width){
  if(n<size||left<0||top<0||left+n>src.width||top+n>src.height)throw Error('Recorte inválido')
  const pixels=Buffer.alloc(size*size*4)
  const cols=taps(n,size,left),rows=taps(n,size,top)
  const temp=new Float32Array(n*size*4)
  for(let y=0;y<n;y++)for(let x=0;x<size;x++){
    const dst=(y*size+x)*4
    for(const [sx,w] of cols[x]){
      const i=((y+top)*src.width+sx)*4
      const a=src.pixels[i+3]*w
      for(let c=0;c<3;c++)temp[dst+c]+=src.pixels[i+c]*a
      temp[dst+3]+=a
    }
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const out=[0,0,0,0],dst=(y*size+x)*4
    for(const [sy,w] of rows[y]){
      const i=((sy-top)*size+x)*4
      for(let c=0;c<4;c++)out[c]+=temp[i+c]*w
    }
    if(out[3]<1)continue
    pixels[dst+3]=clamp(out[3])
    for(let c=0;c<3;c++)pixels[dst+c]=clamp(out[c]/out[3])
  }
  return {width:size,height:size,pixels}
}
function extractProfiles(sheet){
  if(sheet.width!==1312||sheet.height!==1199)throw Error('La lámina debe medir 1312 por 1199')
  mkdirSync('src/brand',{recursive:true})
  const regions=[['grado',356,317,253,257],['lectura',951,317,254,258],
    ['escudo',356,888,255,260],['verificado',950,889,256,261]]
  for(const [id,cx,cy,rx,ry] of regions){
    const n=536,left=cx-n/2,top=cy-n/2
    for(let y=top;y<top+n;y++)for(let x=left;x<left+n;x++){
      const distance=Math.hypot((x+0.5-cx)/rx,(y+0.5-cy)/ry)
      sheet.pixels[4*(y*sheet.width+x)+3]=clamp((0.5+(1-distance)*rx)*255)
    }
    writeFileSync('src/brand/'+id+'.png',encode(resize(sheet,256,left,top,n)))
  }
}
function ico(layers){
  const sizes=[32,16,20,24,40,48,64,96,128,256]
  const index=Buffer.alloc(6+16*sizes.length)
  index.writeUInt16LE(1,2)
  index.writeUInt16LE(sizes.length,4)
  let start=index.length
  const images=sizes.map((size,i)=>{
    const offset=6+16*i,bytes=layers.get(size)
    index[offset]=index[offset+1]=size%256
    index.writeUInt16LE(1,offset+4)
    index.writeUInt16LE(32,offset+6)
    index.writeUInt32LE(bytes.length,offset+8)
    index.writeUInt32LE(start,offset+12)
    start+=bytes.length
    return bytes
  })
  return Buffer.concat([index,...images])
}
function icns(layers){
  const types={icp4:16,icp5:32,icp6:64,ic07:128,ic08:256,ic09:512,ic10:1024,ic11:32,ic12:64,ic13:256,ic14:512}
  const parts=Object.entries(types).map(([key,n])=>{
    const bytes=layers.get(n)
    return Buffer.concat([Buffer.from(key),word(bytes.length+8),bytes])
  })
  return Buffer.concat([Buffer.from('icns'),word(8+parts.reduce((sum,b)=>sum+b.length,0)),...parts])
}
const [art,sheet]=process.argv.slice(2)
if(art||sheet){
  if(!art||!sheet)throw Error('Indica el emblema y la lámina de avatares en PNG.')
  const logo=decode(readFileSync(art))
  if(logo.width!==1254||logo.height!==1254)throw Error('El emblema debe medir 1254 por 1254')
  extractProfiles(decode(readFileSync(sheet)))
  for(let i=3;i<logo.pixels.length;i+=4){
    if(logo.pixels[i]<15)logo.pixels[i]=0
    else if(logo.pixels[i]>240)logo.pixels[i]=255
  }
  writeFileSync(dir+'icon.png',encode(resize(logo,1024,0,12,1242)))
}
const master=readFileSync(dir+'icon.png')
const src=decode(master)
if(src.width!==1024||src.height!==1024)throw Error('Se requiere un PNG de 1024 por 1024')
const layers=new Map([[1024,master]])
for(const n of [16,20,24,32,40,48,64,96,128,256,512])layers.set(n,encode(resize(src,n)))
for(const n of [32,64,128,256,512]){
  const name=n===256?'128x128@2x':n+'x'+n
  writeFileSync(dir+name+'.png',layers.get(n))
}
writeFileSync(dir+'icon.ico',ico(layers))
writeFileSync(dir+'icon.icns',icns(layers))
