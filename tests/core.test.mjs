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

test('RIE07 umbrales, normalización, ceros y cortes todavía pendientes',async()=>{
  const {earlyRisk}=await import('../src/core.mjs')
  const calc=(a,b,c)=>earlyRisk([a,b,c].map((score,i)=>({score:score??0,complete:score!=null,weight:[20,40,40][i]})))
  assert.equal(calc(),null)
  assert.equal(calc(undefined,1),null)
  assert.equal(calc(2),null)
  assert.equal(calc(0).level,'Grave')
  assert.equal(calc(1.99).level,'Grave')
  assert.equal(calc(2,2).level,'Crítico')
  assert.equal(calc(1,3).level,'Crítico')
  assert.equal(calc(1,3).average,2.33)
  assert.equal(calc(2.5,2.5).level,'Delicado')
  assert.equal(calc(3,3),null)
  assert.equal(calc(1,1,1),null)
  const zero={weight:0,complete:true,score:0}
  assert.deepEqual(earlyRisk([zero]),{average:0,level:'Grave'})
  assert.equal(earlyRisk([zero,zero]),null)
  assert.equal(calc(2.49,2.49).level,'Crítico')
  assert.equal(calc(2.99,2.99).level,'Delicado')
})
test('BON03 los detalles conservan la nota base y aplican el límite una sola vez',async()=>{
  const {bonusDetail}=await import('../src/core.mjs')
  const g={id:'g',subs:[{id:'s1'},{id:'s2'}],weight:100}
  const k={groups:[g],grades:{a:{s1:4.8,s2:3}},bonuses:{a:{s1:1,g:0.5}}}
  assert.deepEqual(bonusDetail(k,'a',g.subs[0]),{original:4.8,bonus:1,result:5})
  assert.deepEqual(bonusDetail(k,'a',g),{original:4,bonus:0.5,result:4.5})
  assert.equal(bonusDetail(k,'a',g.subs[1]),null)
  assert.equal(grade(k,'a').score,4.5)
  delete k.grades.a.s1
  assert.equal(bonusDetail(k,'a',g.subs[0]).result,null)
  assert.equal(grade(k,'a').complete,false)
})
test('VIS04 misma tonalidad y contraste del acento en colores extremos y medios',async()=>{
  const {palette}=await import('../src/core.mjs')
  const pink=palette('#cf338e')
  assert.notEqual(pink['--nav'],palette('#155ee7')['--nav'])
  assert.ok(pink['--nav'].startsWith('hsl(325'))
  assert.equal(palette('#ffffff')['--ink'],'#000')
  assert.equal(palette('#000000')['--ink'],'#fff')
})
test('PDF08 cinco informes, privacidad, tabla de semanas, gráfico y notas por actividad',async()=>{
  const {reportTree}=await import('../src/reports.mjs')
  const k={name:'Corte A',weight:100,bonuses:{},grades:{a:{t:3}},groups:[{name:'Parcial',id:'t',weight:100,subs:[{name:'Oculta',id:'u'}],direct:true}],
    points:{P:5,A:0,T:3,J:5},weeks:[{name:'Semana 1',kind:'Clase',date:'2026-09-20',marks:{a:'T',b:'A'}},{name:'Retirada',removed:true,marks:{a:'A'}}]}
  const c={name:'MATERIA',students:[{id:'a',name:'ALFA',document:'NO_PUBLICAR'},{id:'b',name:'BETA'}],cuts:[k]}
  const render=mode=>JSON.stringify(reportTree(mode,c,k,'a','DOCENTE','2026-2'))
  for(const mode of ['attendance','attendanceAll','detail','simple','final']){
    const html=render(mode)
    assert.doesNotMatch(html,/NO_PUBLICAR|Retirada|Oculta|undefined/)
    assert.match(html,/ALFA/)
    assert.match(html,/table/)
    if(mode!=='attendance')assert.match(html,/BETA/)
    if(mode.startsWith('attendance')){
      assert.match(html,/circle/)
      assert.match(html,/Semana 1/)
      assert.match(html,/2026/)
      if(mode==='attendance')assert.doesNotMatch(html,/BETA/)
    }
  }
  assert.match(render('attendanceAll'),/50,00/)
  assert.match(render('attendance'),/100,00/)
  assert.doesNotMatch(render('simple'),/Parcial/)
  assert.match(render('detail'),/Parcial/)
})

test('BUS01 la consulta agrupa inscripciones, respeta homónimos y no devuelve datos de contacto',async()=>{
  const {createEnrollmentSearch}=await import('../src/core.mjs')
  const row=(id,name,document='')=>({id,name,document,phone:'NO_MOSTRAR',email:'a@example.invalid'})
  const courses=[
    {id:'b',name:'TALLER',code:'M2',section:'NOCHE',students:[
      row('t1','PRUEBA ZETA'),row('t2','PÉREZ, LUCÍA ÑANDÚ',' doc-a '),row('t3','PÉREZ, LUCÍA ÑANDÚ')]},
    {id:'a',name:'ARTE',code:'M1',section:'',students:[
      row('a1','LUCÍA PÉREZ','DOC-A'),row('a2','LUCÍA PÉREZ'),row('a3','LUCÍA PÉREZ','doc-b')]}
  ]
  const before=JSON.stringify(courses)
  const find=createEnrollmentSearch(courses,'entry')
  const matches=find('  lucia    PeReZ  ')
  assert.equal(matches.length,4)
  assert.equal(new Set(matches.map(m=>m.key)).size,4)
  const linked=matches.find(m=>m.courses.length===2)
  assert.deepEqual(linked.courses.map(c=>[c.courseId,c.studentId,c.name,c.code,c.section,c.position]),[
    ['a','a1','ARTE','M1','',1],['b','t2','TALLER','M2','NOCHE',2]
  ])
  assert.ok(linked.name.includes('PÉREZ'))
  assert.equal(find('ñan lu').find(m=>m.courses.length===2).courses.length,2)
  assert.equal(find('nandu').length,2)
  assert.equal(find('doc-a').length,0)
  assert.deepEqual(find('   '),[])
  assert.doesNotMatch(JSON.stringify(matches),/NO_MOSTRAR|example.invalid|doc-a|doc-b|"document"|"grades"/i)
  assert.equal(createEnrollmentSearch(courses,'asc')('nandu').find(m=>m.courses.length===2).courses[1].position,1)
  assert.equal(JSON.stringify(courses),before)
})

test('BON04 jerarquía por ID, reparto interno, homónimos y retiradas',async()=>{
  const {bonusHierarchy,findBonusTarget}=await import('../src/core.mjs')
  const sub=(id,weight)=>({id,name:'Informe',weight})
  const groups=[
    {id:'a',name:'Proyecto',weight:40,weighted:true,subs:[sub('x',25),sub('y',75)]},
    {id:'b',name:'Prácticas',weight:30,weighted:false,subs:[sub('z',10),{...sub('old',20),removed:true},sub('w',70)]},
    {id:'c',name:'Examen',weight:30,direct:true,subs:[sub('hidden',100)]},
    {id:'d',name:'Retirada',removed:true,subs:[sub('retired',100)]},
    {id:'e',name:'Otra',weight:0,subs:[]}
  ]
  const before=structuredClone(groups)
  const tree=bonusHierarchy(groups)
  assert.deepEqual(tree.map(g=>[g.id,g.kind,g.weight]),[['a','Promedio ponderado',40],['b','Promedio simple',30],['c','Nota directa',30],['e','Nota directa',0]])
  assert.deepEqual(tree.map(g=>g.children.map(c=>[c.id,c.weight])),[[['x',25],['y',75]],[['z',50],['w',50]],[],[]])
  assert.equal(findBonusTarget(tree,'a').parentName,undefined)
  assert.equal(findBonusTarget(tree,'x').kind,'Subactividad')
  assert.equal(findBonusTarget(tree,'x').parentName,'Proyecto')
  assert.equal(findBonusTarget(tree,'z').parentName,'Prácticas')
  for(const id of ['d','old','hidden','retired',''])assert.equal(findBonusTarget(tree,id),undefined)
  assert.deepEqual(groups,before)
})

test('RIE08 el seguimiento distingue notas parciales, cero explícito y un corte enteramente vacío',async()=>{
  const {warningFor,auditRisks}=await import('../src/core.mjs')
  const cut=(weight)=>({weight,groups:[{id:'g',weight:100,subs:[{id:'a'},{id:'b'}]}],grades:{s:{}},bonuses:{}})
  const [a,b,c]=[cut(30),cut(30),cut(40)]
  const course={cuts:[a,b,c],students:[{id:'s'}]}
  const risk=()=>warningFor(course,'s')
  a.grades.s={g:1}
  assert.equal(risk(),null)
  a.grades.s.a=0
  assert.equal(risk()?.level,'Grave')
  a.grades.s.a=2.3
  b.grades.s={a:3,b:3}
  assert.equal(risk()?.average,2.08)
  assert.equal(risk()?.level,'Crítico')
  assert.equal(risk()?.provisional,true)
  assert.deepEqual(auditRisks({courses:[course]}),[2.08])
  assert.deepEqual(finalGrade(course.cuts.map(k=>({...grade(k,'s'),weight:k.weight}))),{score:1.25,min:3,status:'Normal'})
  a.bonuses.s={a:2}
  assert.equal(risk().level,'Delicado')
  a.grades.s.b=4
  assert.equal(risk(),null)
  delete a.grades.s.b
  a.weight=50
  b.weight=10
  assert.equal(risk().average,2.29)
  b.grades.s={}
  assert.equal(risk(),null)
  a.grades.s={a:0}
  a.groups[0].subs[0].removed=true
  assert.equal(risk(),null)
})

function weightedAttendance(){
  return {id:'k',name:'Etapa',weight:100,groups:[{id:'g',name:'Parcial',direct:true,subs:[],weight:80}],
    grades:{a:{g:4},b:{g:0}},bonuses:{},enabled:true,attendanceWeight:20,points:{P:5,A:0,J:4,T:3},
    weeks:['P','A','J','T','','X','A'].map((m,i)=>({id:'w'+i,marks:{a:m},removed:i===6}))}
}
test('ASI08 editor reserva participación dentro del 100 %, mantiene el modo informativo y copia configuración sin registros',async()=>{
  const {ActivityDraft}=await import('../src/core.mjs')
  const k=weightedAttendance()
  const d=new ActivityDraft(k)
  assert.equal(d.total,100)
  assert.equal(d.problem,'')
  d.attendanceWeight=30
  assert.equal(d.remaining,-10)
  assert.match(d.problem,/100/)
  assert.equal(k.attendanceWeight,20)
  d.attendanceWeight=null
  assert.ok(d.problem)
  d.attendanceWeight=100
  d.retire(d.current)
  assert.equal(d.problem,'')
  const copied=copyParameters([k])[0]
  assert.equal(copied.attendanceWeight,20)
  assert.equal(copied.enabled,true)
  assert.deepEqual(copied.points,k.points)
  assert.notEqual(copied.points,k.points)
  assert.deepEqual(copied.weeks,[])
  assert.deepEqual(copied.grades,{})
  k.groups[0].weight=100
  delete k.attendanceWeight
  assert.deepEqual(grade(k,'a'),{score:4,complete:true})
  assert.equal(new ActivityDraft(k).attendanceWeight,0)
})
test('ASI09 la nota ponderada incorpora P/A/J/T, ignora pendientes y retiradas y distingue un cero real',async()=>{
  const {audit,warningFor}=await import('../src/core.mjs')
  const {reportTree}=await import('../src/reports.mjs')
  const k=weightedAttendance()
  const c={name:'Prueba',cuts:[k],students:[{id:'a',name:'ALFA'},{id:'b',name:'BETA'}]}
  assert.equal(attendance(k,'a').score,3)
  assert.equal(attendance(k,'a').absent,1)
  assert.ok(Math.abs(grade(k,'a').score-3.8)<1e-8)
  assert.equal(grade(k,'a').complete,true)
  assert.deepEqual(grade(k,'b'),{score:0,complete:false})
  k.weeks[0].marks.b='A'
  assert.deepEqual(grade(k,'b'),{score:0,complete:true})
  assert.equal(audit({courses:[c]})[1],3.8)
  const detailed=JSON.stringify(reportTree('detail',c,k,'','',''))
  for(const value of ['Asistencia','20 %','3,00','3,80'])assert.ok(detailed.includes(value),value)
  k.attendanceWeight=100
  k.groups=[]
  assert.deepEqual(grade(k,'a'),{score:3,complete:true})
  assert.equal(warningFor(c,'b')?.level,'Grave')
  delete k.weeks[0].marks.b
  assert.equal(warningFor(c,'b'),null)
  assert.deepEqual(grade(k,'b'),{score:0,complete:false})
  k.attendanceWeight=90
  assert.equal(grade(k,'a').score,null)
})
