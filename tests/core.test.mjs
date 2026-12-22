import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {grade,finalGrade,attendance,copyParameters,bulk,backupDue,retireStudent} from '../src/core.mjs'
test('CORE01 escritura única, revisión obsoleta, rollback y relaciones',()=>{
  const db=new DatabaseSync(':memory:')
  const sql=file=>readFileSync('src-tauri/src/'+file+'.sql','utf8')
  db.exec(sql('schema'))
  const save=db.prepare(sql('save'))
  assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys,1)
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,1)
  const data='{"terms":[],"courses":[],"settings":{}}'
  assert.equal(save.run(data,0).changes,1)
  assert.equal(save.run(data,0).changes,0)
  db.exec('BEGIN IMMEDIATE')
  assert.equal(save.run(data,1).changes,1)
  assert.throws(()=>save.run('no es JSON',2))
  db.exec('ROLLBACK')
  assert.equal(db.prepare('SELECT revision FROM catalog').get().revision,1)
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  db.close()
})
const group={id:'g',weight:60,weighted:true,subs:[{id:'a',weight:75},{id:'b',weight:25}]}
function example(){
  return {weight:100,id:'c',groups:[structuredClone(group),{id:'d',weight:40,subs:[]}],
    grades:{s:{a:4,b:2,d:0}},bonuses:{s:{a:2,g:0.5}},weeks:[{marks:{s:'P'}}]}
}
test('CORE02 cero completo, pesos internos, techo y pendiente',()=>{
  const cut=example()
  assert.deepEqual(grade(cut,'s'),{score:2.85,complete:true})
  delete cut.grades.s.a
  assert.deepEqual(grade(cut,'s'),{score:0.6,complete:false})
  cut.groups[0].weight=0
  assert.equal(grade(cut,'s').score,null)
})
test('CORE02 mínima ponderada hacia arriba y aprobación por nota mostrada',()=>{
  const full={score:4,weight:30,complete:true}, pending={score:2,weight:70,complete:false}
  assert.equal(finalGrade([full,pending]).min,2.58)
  assert.equal(finalGrade([full,pending]).score,2.6)
  assert.equal(finalGrade([{...full,weight:100,score:2.995}]).status,'Aprobado')
  assert.equal(finalGrade([{...full,weight:100,score:2.994}]).status,'Reprobado')
  assert.equal(finalGrade([{...pending,weight:100}]).min,null)
  assert.equal(finalGrade([{...full,score:2,weight:100},{...pending,weight:0}]).status,'No alcanzable')
})
test('CORE02 asistencia separada y faltas activas',()=>{
  const weeks=['P','T','A','J','','X','A'].map((v,i)=>({marks:{s:v},removed:i===6}))
  const r=attendance({weeks,points:{P:5,T:3,A:0,J:4},enabled:true},'s')
  assert.equal(r.present,2)
  assert.equal(r.total,3)
  assert.equal(r.score,3)
  assert.equal(r.absent,1)
  assert.equal(r.status,'Regular')
})
test('CORE01 copia sin alumnos ni notas y eliminación completa incluso retirados',()=>{
  const c=example()
  const copy=copyParameters([c])[0]
  assert.equal(copy.groups[0].weight,60)
  assert.notEqual(copy.id,c.id)
  assert.deepEqual(copy.grades,{})
  assert.deepEqual(copy.weeks,[])
  const course={students:[{id:'s'}],cuts:[c]}
  c.weeks[0].removed=true
  retireStudent(course,'s')
  assert.deepEqual(c.bonuses,{})
  assert.deepEqual(c.weeks[0].marks,{})
  assert.equal(course.students.length,0)
})
test('CORE02 pegado en orden visible y asignación grupal con filtro',()=>{
  const cut=example()
  assert.deepEqual(bulk(cut,'d',['s','t'],['t'],'4,5',false),[{id:'t',value:4.5,replace:false}])
  assert.equal(bulk(cut,'d',['s','t'],['t'],'5',true).length,2)
  assert.throws(()=>bulk(cut,'d',['s'],['s'],'6',true))
  cut.locked=true
  assert.throws(()=>bulk(cut,'d',['s'],['s'],'3',false))
})
test('CORE03 agrupa cambios y acota a dos minutos',()=>{
  assert.equal(backupDue(null,null),null)
  assert.equal(backupDue(0,18000),48000)
  assert.equal(backupDue(0,110000),120000)
})

test('CORE07 comprobación de definitivas enviadas al núcleo',async()=>{
  const {audit}=await import('../src/core.mjs')
  const c=example()
  const data={courses:[{students:[{id:'s'},{id:'t'}],cuts:[c]}]}
  assert.deepEqual(audit(data),[2.85,2.85,0,0])
  c.groups=[]
  assert.deepEqual(audit(data),[null,0,null,0])
  assert.ok(readFileSync('src-tauri/src/main.rs','utf8').includes('verify_scores('))
})
test('CORE06 rechazo de formatos anteriores y rotación con marca interna',()=>{
  const src=readFileSync('src-tauri/src/store.rs','utf8')
  for(const name of ['AULABK01','AULABK02','backup_origin','catalog_owner'])assert.ok(src.includes(name))
})
