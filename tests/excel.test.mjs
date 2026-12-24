import test from 'node:test'
import assert from 'node:assert/strict'
import {zip} from './zip.mjs'
import { readZip, preview, accept } from '../src/excel.mjs'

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

test('XLS06 combinar apellidos, nombres y contactos en columnas distintas',()=>{
  const rows=[[],['Apellidos','Nombres','N° de identificación','E-mail','Móvil:'],['Ejemplo','Prueba','009','p@example.invalid','003']]
  const [row]=preview(rows,[])
  assert.equal(row.row,3)
  assert.deepEqual(row.student,{name:'Ejemplo Prueba',document:'009',email:'p@example.invalid',phone:'003'})
  assert.throws(()=>preview(rows,[],{first:3,names:[0],document:0,email:3,phone:4}))
  const [custom]=preview(rows,[],{first:3,names:[1,0],document:2,email:-1,phone:-1})
  assert.deepEqual(custom.student,{name:'Prueba Ejemplo',document:'009',email:'',phone:''})
})
test('XLS06 lista sin encabezados y contactos opcionales',()=>{
  const rows=[['Estudiante Uno','00001','uno@example.invalid','0000001'],['Estudiante Dos','00002','dos@example.invalid','0000002']]
  const data=preview(rows,[])
  assert.equal(data[0].row,1)
  assert.equal(data[1].student.phone,'0000002')
  assert.equal(data[1].student.email,'dos@example.invalid')
  assert.throws(()=>preview([['00001','Estudiante Dos','00002']],[]))
})
test('XLS06 no aceptar fórmulas en una de las partes del nombre',()=>{
  const [item]=preview([['Apellido','Nombre','Documento'],[null,'Prueba','003']],[])
  assert.equal(item.action,'skip')
  assert.match(item.reason,/Fórmula/)
})
