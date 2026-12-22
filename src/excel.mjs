const maxFile = 20 * 1024 ** 2
const maxExpanded = 80 * 1024 ** 2
function ensure(valid, message='El XLSX está dañado o usa un formato no admitido.') {
  if (!valid) throw new Error(message)
}
const table = Uint32Array.from({length:256}, (_,n)=>{
  for(let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0)
  return n
})
function checksum(bytes) {
  let v=0xffffffff
  for (const b of bytes) v=table[(v^b)&255]^(v>>>8)
  return (~v)>>>0
}
async function expand(input, size) {
  const output=new Uint8Array(size)
  const reader=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  let count=0
  try {
    for (;;) {
      const {value,done}=await reader.read()
      if(done) break
      ensure(count+value.length<=size)
      output.set(value,count)
      count+=value.length
    }
    ensure(count===size)
    return output
  } finally { await reader.cancel() }
}

// Solo se leen las entradas OOXML necesarias en memoria. Nunca se extraen rutas al disco.
export async function readZip(bytes) {
  ensure(bytes.length<=maxFile && bytes.length>=22)
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const u16=i=>view.getUint16(i,true), u32=i=>view.getUint32(i,true)
  let end=bytes.length-22
  while(end>=Math.max(0,bytes.length-65557) && u32(end)!==0x06054b50) end--
  ensure(end>=0 && u32(end)===0x06054b50 && end+22+u16(end+20)===bytes.length)
  const count=u16(end+10)
  let pos=u32(end+16), total=0
  ensure(count<=2048 && pos+u32(end+12)===end)
  const files=new Map(), decode=new TextDecoder('utf-8',{fatal:true})
  for(let i=0;i<count;i++) {
    ensure(pos+46<=end && u32(pos)===0x02014b50 && !(u16(pos+8)&1))
    const method=u16(pos+10), crc=u32(pos+16), packed=u32(pos+20), size=u32(pos+24)
    const len=u16(pos+28), local=u32(pos+42)
    const name=decode.decode(bytes.subarray(pos+46,pos+46+len))
    total+=size
    ensure(total<=maxExpanded)
    pos+=46+len+u16(pos+30)+u16(pos+32)
    if(!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(name)) continue
    ensure(!files.has(name) && u32(local)===0x04034b50 && [0,8].includes(method))
    const start=local+30+u16(local+26)+u16(local+28)
    ensure(start+packed<=end)
    const input=bytes.subarray(start,start+packed)
    const data=method===8?await expand(input,size):input
    ensure(data.length===size && checksum(data)===crc)
    files.set(name,decode.decode(data))
  }
  return files
}
function xml(source) {
  ensure(source && !/<!DOCTYPE/i.test(source))
  const doc=new DOMParser().parseFromString(source,'application/xml')
  ensure(!doc.querySelector('parsererror'))
  return doc
}
const all=(node,tag)=>Array.from(node.getElementsByTagNameNS('*',tag))
const rich=node=>all(node,'t').map(t=>t.textContent).join('')
export async function readExcel(bytes) {
  const entries=await readZip(bytes)
  const first=all(xml(entries.get('xl/workbook.xml')),'sheet')[0]
  const id=first?.getAttribute('r:id')
  const rel=all(xml(entries.get('xl/_rels/workbook.xml.rels')),'Relationship').find(r=>r.getAttribute('Id')===id)
  const target=rel?.getAttribute('Target')
  ensure(target && !rel.hasAttribute('TargetMode') || target && rel.getAttribute('TargetMode')==='Internal')
  const sheet=xml(entries.get(target.startsWith('/')?target.slice(1):'xl/'+target))
  const shared=entries.get('xl/sharedStrings.xml')
  const strings=shared?all(xml(shared),'si').map(rich):[]
  const rows=[], cells=all(sheet,'c')
  ensure(cells.length<=250000)
  for(const c of cells) {
    const match=/^([A-Z]{1,3})([1-9]\d*)$/.exec(c.getAttribute('r'))
    ensure(match)
    const col=[...match[1]].reduce((v,a)=>v*26+a.charCodeAt(0)-64,0)-1
    const row=Number(match[2])-1
    ensure(row<10000 && col<256)
    const type=c.getAttribute('t')
    const raw=all(c,'v')[0]?.textContent??''
    let value=raw
    if(type==='e' || all(c,'f').length) value=null
    else if(type==='s' && raw!=='') {
      ensure(/^\d+$/.test(raw) && Number(raw)<strings.length)
      value=strings[Number(raw)]
    } else if(type==='inlineStr') value=rich(c)
    const line=rows[row]??=[]
    ensure(!(col in line))
    line[col]=value
  }
  return rows
}
const clean=x=>String(x??'').trim()
const norm=x=>clean(x).normalize('NFD').replace(/\p{M}/gu,'').toUpperCase().replace(/\s+/g,' ')
export function preview(rows,students) {
  const aliases=[['NOMBRE COMPLETO','NOMBRE','APELLIDOS Y NOMBRES'],['DOCUMENTO','IDENTIFICACION','CEDULA'],['CORREO','EMAIL','CORREO ELECTRONICO'],['TELEFONO','CELULAR']]
  let indexes, start
  for(let i=0;i<Math.min(50,rows.length);i++) {
    const titles=(rows[i]??[]).map(norm)
    const found=aliases.map(names=>titles.flatMap((t,j)=>names.includes(t)?[j]:[]))
    if(!found[0].length || !found[1].length) continue
    ensure(found.every(list=>list.length<=1),'Hay encabezados ambiguos.')
    indexes=found.map(list=>list[0])
    start=i+1
    break
  }
  ensure(indexes,'Faltan los encabezados de nombre y documento.')
  const byDoc=new Map(students.map(s=>[clean(s.document).toUpperCase(),s]))
  const seen=new Set(), plan=[]
  for(let i=start;i<rows.length;i++) {
    const raw=indexes.map(k=>rows[i]?.[k])
    const [name,document,email,phone]=raw.map(clean)
    if(!name && !document && !raw.includes(null)) continue
    const key=document.toUpperCase()
    const current=byDoc.get(key)
    const item={row:i+1,student:{name,document,email,phone},action:'skip',reason:''}
    if(raw.includes(null)) item.reason='Fórmula o error de Excel'
    else if(!name || !document) item.reason='Falta nombre o documento'
    else if(name.length>240 || document.length>80 || phone.length>40 || email.length>254 || raw.some(x=>/[\u0000-\u001f\u007f]/.test(x??''))) item.reason='Dato inválido o demasiado largo'
    else if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) item.reason='Correo inválido'
    else if(seen.has(key)) item.reason='Documento repetido'
    else {
      seen.add(key)
      if(!current) item.action='add'
      else if((email && current.email!==email)||(phone && current.phone!==phone)) {
        item.action='update'
        item.student={...current,email:email||current.email,phone:phone||current.phone}
      } else item.reason=current.name===name?'Sin cambios':'Conflicto de nombre'
    }
    plan.push(item)
    ensure(plan.length<=5000,'Máximo 5000 registros.')
  }
  return plan
}
export function accept(students,plan) {
  const updates=new Map(plan.filter(r=>r.action==='update').map(r=>[r.student.id,r.student]))
  return students.map(s=>updates.get(s.id)??s).concat(plan.filter(r=>r.action==='add').map(r=>({...r.student,id:crypto.randomUUID()})))
}
