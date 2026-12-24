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
    if(!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|styles\.xml|worksheets\/[^/]+\.xml)$/.test(name)) continue
    ensure(size<=maxFile,'Una parte del libro supera los 20 MiB.')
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
const rich=node=>all(node,'t').filter(t=>!t.closest?.('rPh')).map(t=>t.textContent).join('')

function zeroMasks(source) {
  if(!source) return []
  const doc=xml(source)
  const formats=new Map(all(doc,'numFmt').map(f=>[f.getAttribute('numFmtId'),f.getAttribute('formatCode')]))
  const styles=all(doc,'cellXfs')[0]
  return styles?all(styles,'xf').map(style=>{
    const mask=formats.get(style.getAttribute('numFmtId'))
    return /^0{1,80}$/.test(mask)?mask.length:0
  }):[]
}

// Mover la coma en texto evita redondear documentos largos al convertirlos a Number.
function numericText(raw,width=0) {
  const m=/^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(raw)
  if(!m) return raw
  const exponent=Number(m[4]??0)
  ensure(Math.abs(exponent)<=308 && raw.length<=512,'Número fuera de rango en la hoja.')
  const digits=m[2]+(m[3]??''), point=m[2].length+exponent
  const whole=(point<=0?'0':digits.slice(0,point).padEnd(point,'0')).replace(/^0+(?=\d)/,'')
  const part=('0'.repeat(Math.max(-point,0))+digits.slice(Math.max(0,point))).replace(/0+$/,'')
  const sign=m[1]==='-' && (whole!=='0'||part)?'-':''
  return sign+(part?whole+'.'+part:whole.padStart(width,'0'))
}

export async function readWorkbook(bytes) {
  const entries=await readZip(bytes)
  const sheets=all(xml(entries.get('xl/workbook.xml')),'sheet')
  const paths=new Map()
  for(const rel of all(xml(entries.get('xl/_rels/workbook.xml.rels')),'Relationship')){
    if((rel.getAttribute('TargetMode')??'Internal')!=='Internal') continue
    const target=rel.getAttribute('Target')?.replaceAll('\\','/')
    if(!target) continue
    const path=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'')
    if(/^xl\/worksheets\/[^/]+\.xml$/.test(path)){
      const id=rel.getAttribute('Id')
      ensure(id && !paths.has(id))
      paths.set(id,path)
    }
  }
  const shared=entries.get('xl/sharedStrings.xml')
  const strings=shared?all(xml(shared),'si').map(rich):[]
  const masks=zeroMasks(entries.get('xl/styles.xml'))
  const result=[], used=new Set()
  let count=0
  for(const descriptor of sheets){
    const path=paths.get(descriptor.getAttribute('r:id'))
    if(!path) continue
    ensure(!used.has(path))
    used.add(path)
    const sheet=xml(entries.get(path))
    const sheetData=all(sheet,'sheetData')[0]
    ensure(sheetData && all(sheetData,'row').length<=10000)
    const cells=all(sheetData,'c')
    count+=cells.length
    ensure(count<=250000,'El libro supera 250 000 celdas.')
    result.push({name:descriptor.getAttribute('name')||'Hoja',rows:sheetRows(cells,strings,masks)})
  }
  ensure(result.length,'No hay hojas de datos internas en el libro.')
  return result
}
export async function readExcel(bytes) {
  return (await readWorkbook(bytes))[0].rows
}
function sheetRows(cells,strings,masks) {
  const rows=[]
  for(const c of cells) {
    const match=/^([A-Z]{1,3})([1-9]\d*)$/.exec(c.getAttribute('r'))
    ensure(match)
    const col=[...match[1]].reduce((v,a)=>v*26+a.charCodeAt(0)-64,0)-1
    const row=Number(match[2])-1
    ensure(row<10000 && col<256)
    const type=c.getAttribute('t')
    const raw=all(c,'v')[0]?.textContent.trim()??''
    let value=raw
    if(type==='e' || all(c,'f').length) value=null
    else if(type==='s' && raw!=='') {
      ensure(/^\d+$/.test(raw) && Number(raw)<strings.length)
      value=strings[Number(raw)]
    } else if(type==='inlineStr') value=rich(c)
    else if(!type || type==='n') value=numericText(raw,masks[Number(c.getAttribute('s')??-1)])
    const line=rows[row]??=[]
    ensure(!(col in line))
    line[col]=value
  }
  return rows
}
const clean=x=>String(x??'').trim()
const norm=x=>clean(x).normalize('NFD').replace(/\p{M}/gu,'').toUpperCase().replace(/\s+/g,' ')
const looksName=s=>s.length>=5 && s.length<=240 && /^[\p{L}\s,.'’-]+$/u.test(s) && s.split(/[,\s]+/).filter(Boolean).length>=2
const looksDocument=s=>/^[\p{L}\d-]{5,20}$/u.test(s)&&/\d/.test(s)
const looksEmail=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
const looksPhone=s=>/^[+\d\s()-]+$/.test(s)&&/^\d{7,15}$/.test(s.replace(/\D/g,''))
const only=columns=>columns.length===1?columns[0]:-1
export function detectMapping(rows) {
  const lines=rows.flatMap((r,i)=>r?.length?[i]:[])
  const patterns=[/NOMBRE|APELLIDO|^(ESTUDIANTE|ALUMNO|STUDENT NAME|FULL NAME)$/,
    /DOCUMENTO|IDENTIFICACION|IDENTIDAD|CEDULA|^(CC|CED|DNI|DOCUMENT|ID)$/,
    /CORREO|E-?MAIL/,/CELULAR|TELEFONO|^(MOVIL|PHONE|MOBILE)$/]
  for(const i of lines.slice(0,50)){
    const titles=rows[i].map(x=>norm(x).replace(/[.:]+$/,''))
    const [names,docs,emails,phones]=patterns.map(re=>titles.flatMap((t,j)=>re.test(t)?[j]:[]))
    if(!names.length||!docs.length)continue
    ensure(docs.length===1 && emails.length<2 && phones.length<2,'Hay encabezados ambiguos. Corrige las columnas.')
    return {first:i+2,names,document:docs[0],email:only(emails),phone:only(phones)}
  }
  for(let n=0;n<Math.min(50,lines.length);n++){
    const sample=lines.slice(n,n+20).map(i=>rows[i].map(clean))
    const enough=fn=>sample.filter(fn).length>=Math.ceil(sample.length*0.6)
    const pairs=[]
    sample[0].forEach((s,k)=>{
      if(!looksName(s))return
      for(const j of [k-1,k+1]){
        if(looksDocument(sample[0][j]??'') && enough(r=>looksName(r[k]??'') && looksDocument(r[j]??'')))pairs.push([k,j])
      }
    })
    if(pairs.length!==1)continue
    const [name,document]=pairs[0]
    const others=Array.from({length:Math.max(...sample.map(r=>r.length))},(_,i)=>i).filter(i=>i!==name&&i!==document)
    const contact=fn=>only(others.filter(j=>enough(r=>fn(r[j]??''))))
    return {first:lines[n]+1,names:[name],document,email:contact(looksEmail),phone:contact(looksPhone)}
  }
  return null
}
export function preview(rows,students,mapping=detectMapping(rows)) {
  ensure(mapping,'Selecciona las columnas de nombre y documento.')
  const {first,names,document:doc,email:mail=-1,phone:tel=-1}=mapping
  ensure(Number.isInteger(first)&&first>=1&&first<=10000,'Revisa la primera fila de datos.')
  const columns=[...names,doc,...[mail,tel].filter(n=>n!==-1)]
  ensure(names.length && columns.every(n=>Number.isInteger(n)&&n>=0&&n<256),'Selecciona el nombre y el documento.')
  ensure(new Set(columns).size===columns.length,'Selecciona columnas distintas para cada campo.')
  const byDoc=new Map(students.map(s=>[clean(s.document).toUpperCase(),s]))
  const seen=new Set(), plan=[]
  for(let i=first-1;i<rows.length;i++) {
    const row=rows[i]
    if(!row)continue
    const raw=columns.map(k=>row[k])
    const name=names.map(k=>clean(row[k])).filter(Boolean).join(' ')
    const [document,email,phone]=[doc,mail,tel].map(k=>clean(row[k]))
    if(!name && !document && !raw.includes(null)) continue
    const key=document.toUpperCase()
    const current=byDoc.get(key)
    const item={row:i+1,student:{name,document,email,phone},action:'skip',reason:''}
    if(raw.includes(null)) item.reason='Fórmula o error de Excel'
    else if(!name || !document) item.reason='Falta nombre o documento'
    else if(name.length>240 || document.length>80 || phone.length>40 || email.length>254 || raw.some(x=>/[\u0000-\u001f\u007f]/.test(x??''))) item.reason='Dato inválido o demasiado largo'
    else if(email && !looksEmail(email)) item.reason='Correo inválido'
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

// A diferencia de XLSX, pegar columnas solo da de alta y es indivisible.
export function batchPreview(students, values) {
  const limits=[240,80,254,40]
  const labels=['Nombres','Documentos','Correos','Celulares']
  const invalid=error=>({rows:[],error})
  const columns=[]
  for(const [i,value] of values.entries()){
    if(value.length>(limits[i]+2)*5000)return invalid(labels[i]+': columna demasiado larga.')
    const lines=value.trim()?value.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n'):[]
    if(lines.length>5000)return invalid('Se admiten hasta 5000 filas.')
    columns.push(lines.map(s=>s.replace(/^[ \u00a0]+|[ \u00a0]+$/g,'')))
  }
  const count=columns[0].length
  if(!count)return invalid('Pega al menos un nombre completo.')
  if(count+students.length>5000)return invalid('La materia admite hasta 5000 estudiantes en total.')
  for(const [i,col] of columns.entries()){
    if(col.length && col.length!==count)
      return invalid(labels[i]+': hay '+col.length+' filas para '+count+' nombres. Deja una línea vacía donde falte un dato.')
  }
  const existing=new Set(students.map(s=>s.document.trim().toUpperCase()))
  const occurrences=new Map()
  for(const doc of columns[1]){
    const key=doc.toUpperCase()
    occurrences.set(key,(occurrences.get(key)??0)+1)
  }
  const rows=columns[0].map((_,i)=>{
    const fields=columns.map(c=>c[i]??'')
    const [name,document,email,phone]=fields
    const key=document.toUpperCase()
    let reason=''
    if(fields.some(s=>/\p{Cc}/u.test(s)))reason='Pega una sola columna por campo.'
    else if(!name.trim())reason='Falta el nombre.'
    else if(fields.some((s,j)=>s.length>limits[j]))reason='Dato demasiado largo.'
    else if(email&&!looksEmail(email))reason='Correo inválido.'
    else if(key&&existing.has(key))reason='Documento ya registrado en la materia.'
    else if(key&&occurrences.get(key)>1)reason='Documento repetido en la lista.'
    return {row:i+1,student:{name,document,email,phone},action:reason?'skip':'add',reason}
  })
  return {rows,error:rows.some(r=>r.reason)?'Corrige las filas señaladas y vuelve a revisar la lista.':''}
}
