import test from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync, crc32 } from 'node:zlib'
import { readZip, preview, accept } from '../src/excel.mjs'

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
const header=['NOMBRE COMPLETO','DOCUMENTO','PLAN','MAT','CONV','OBSERVACIÓN','CORREO','TELÉFONO']
const student=['Prueba, Ámbar','0012','X','Y','','','test@example.invalid','0034']
test('XLS01 comprimido y dañado',async()=>{
  const bytes=zip({'xl/worksheets/sheet1.xml':'<sheetData/>'})
  assert.equal((await readZip(bytes)).get('xl/worksheets/sheet1.xml'),'<sheetData/>')
  await assert.rejects(readZip(bytes.slice(0,-3)))
  bytes[60]^=1
  await assert.rejects(readZip(bytes))
})
test('XLS01 anclas, ceros y orden',()=>{
  const rows=[header,student,[],[],[],[],[],['Segundo','02']]
  const result=preview(rows,[])
  assert.deepEqual(result.map(r=>r.row),[2,8])
  assert.deepEqual(result[0].student,{name:student[0],document:'0012',email:student[6],phone:'0034'})
  assert.equal(result[1].student.phone,'')
})
test('XLS02 rechaza con causa sin duplicar',()=>{
  const result=preview([header,student,student,['','4'],['X'],['Y','5','','','','','bad'],[null,'6']],[])
  assert.deepEqual(result.map(r=>r.action),['add','skip','skip','skip','skip','skip'])
  assert.ok(result.slice(1).every(r=>r.reason))
  assert.throws(()=>preview([['Nombre completo','DOCUMENTO','DOCUMENTO']],[]))
})
test('XLS03 previsualizar no muta y confirmar conserva identidad y contacto vacío',()=>{
  const original=[{id:'a',name:'Anterior',document:'0012',email:'',phone:'09'}]
  const plan=preview([header,student.slice(0,7),['Otro','03']],original)
  assert.deepEqual(plan.map(r=>r.action),['update','add'])
  const applied=accept(original,plan)
  assert.equal(original[0].email,'')
  assert.deepEqual(applied[0],{...original[0],email:student[6]})
  assert.ok(applied[1].id)
  assert.equal(preview([header,student.slice(0,7)],applied)[0].action,'skip')
})
