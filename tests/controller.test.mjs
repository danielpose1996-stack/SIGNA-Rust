import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import * as excel from '../src/excel.mjs'
import * as reports from '../src/reports.mjs'
import * as core from '../src/core.mjs'

// Aísla el controlador, sustituye únicamente el arranque, las señales y los comandos nativos.
function controller(platform={}){
  const source=readFileSync('src/main.ts','utf8').replace(/^import .*$/gm,'')
    .replace(/^@Component.*$/m,'').replace('export class App','class App')
    .replace(/^bootstrapApplication.*$/m,'new App()')
  const body=JSON.stringify({terms:[{id:'t',year:2026,half:1}],courses:[{id:'c',term:'t',name:'Materia',students:[
    {id:'s',name:'Prueba',document:'01',phone:'009',email:''}],cuts:[]}],settings:{}})
  const state={revision:0,body,folder:null}
  const ipc={fail:false,writes:0,backups:0,backupFail:false,gate:null,state}
  const app=runInNewContext(stripTypeScriptTypes(source),{
    Injector:class {},inject:()=>({}),viewChild:()=>()=>undefined,afterNextRender:fn=>fn(),
    ...excel,...core,...reports,crypto,structuredClone,clearTimeout,setTimeout,confirm:async()=>true,...platform,
    signal(value){const get=()=>value;get.set=next=>value=next;return get},
    async invoke(command,args){
      if(command==='purge_retired')return ipc.purge(args)
      if(command==='backup'){
        if(ipc.backupFail)throw 'Carpeta inaccesible'
        if(args.automatic)ipc.backups++
        state.pending=false
        return 'copia'
      }
      if(command==='save'){
        if(ipc.gate)await ipc.gate
        state.pending=true
        if(ipc.fail || state.revision!==args.revision)throw 'Conflicto'
        state.body=args.body
        state.revision++
        ipc.writes++
      }
      return {...state}
    }
  })
  return {app,ipc}
}
test('XLS03 previsualización, rechazo transaccional y reintento sin duplicado',async()=>{
  const {app,ipc}=controller()
  await app.reload()
  app.plan=excel.preview([['Nombre','Documento','Correo'],['Nombre alterno','01','a@example.invalid'],['Segundo','02']],app.selected.students)
  assert.equal(ipc.writes,0)
  ipc.fail=true
  await app.importRows()
  assert.equal(app.selected.students.length,1)
  assert.equal(app.plan.length,2)
  assert.equal(app.selected.students[0].email,'')
  ipc.fail=false
  await app.importRows()
  assert.equal(ipc.writes,1)
  assert.equal(app.selected.students.length,2)
  assert.equal(app.selected.students[0].phone,'009')
  assert.equal(app.selected.students[0].name,'Prueba')
  assert.equal(app.plan.length,0)
})
test('CORE04 alta rechazada no contamina el siguiente guardado',async()=>{
  const {app,ipc}=controller()
  await app.reload()
  app.editingStudent.name='Alumno sintético'
  ipc.fail=true
  await app.addStudent()
  assert.equal(app.selected.students.length,1)
  assert.equal(app.changed,false)
})
test('CORE05 sin permiso para abrir cualquier archivo ni alias obsoleto',()=>{
  const acl=JSON.parse(readFileSync('src-tauri/capabilities/main.json','utf8'))
  assert.deepEqual(acl.permissions.filter(x=>x.startsWith('dialog:')),['dialog:allow-message'])
})

async function enrolledCourse(platform){
  const {app,ipc}=controller(platform)
  await app.reload()
  app.year=2027
  app.half=2
  await app.newTerm()
  Object.assign(app.editingCourse,{code:'F-01',name:'Curso de prueba',school:'Escuela ficticia'})
  await app.addCourse()
  app.openCourse(app.courseId)
  app.list='Prueba Alfa\nPrueba Beta'
  app.pasteStudents()
  assert.equal(app.selected.students.length,0)
  await app.importRows()
  assert.equal(app.selected.students.length,2)
  return {app,ipc,first:app.selected.students[0].id,second:app.selected.students[1].id}
}

test('F01 período, matrícula y copia de parámetros sin registros',async()=>{
  const {app,first}=await enrolledCourse()
  const source=app.selected
  app.search='beta'
  assert.equal(app.studentMatches[0].courses.length,1)
  assert.equal(app.studentMatches[0].courses[0].courseId,source.id)
  assert.equal(app.visible.length,1)
  app.addGroup()
  app.addSub(app.cut.groups[0])
  app.note(first,app.columns[0].id,{value:'3,2'})
  app.addCut()
  assert.equal(app.selected.cuts.map(c=>c.weight).join(','),'30,30,40,0')
  app.copy(source)
  Object.assign(app.editingCourse,{code:'F-02',name:'Copia de prueba',school:'Escuela ficticia'})
  app.useCopy=true
  await app.addCourse()
  assert.equal(app.selected.students.length,0)
  assert.equal(app.selected.cuts[0].groups[0].subs.length,1)
  assert.equal(Object.keys(app.selected.cuts[0].grades).length,0)
  assert.equal(app.selected.cuts[0].weeks.length,0)
  app.chooseTerm('t')
  assert.equal(app.courses.length,1)
  assert.equal(app.selected.id,'c')
})

test('F02 notas del período, estadísticas y recuperación',async()=>{
  const {app,first}=await enrolledCourse()
  for(const [i,value] of ['4,0','3','5'].entries()){
    app.changeCut(app.selected.cuts[i].id)
    app.addGroup()
    app.note(first,app.columns[0].id,{value})
  }
  await app.save()
  await app.reload()
  const stats=app.stats(app.selected,app.cut)
  assert.equal(stats.complete,1)
  assert.equal(stats.pending,1)
  assert.equal(stats.low,0)
  assert.equal(stats.high,5)
  assert.equal(stats.average,2.5)
  assert.equal(app.result(first).score,4.1)
  assert.equal(app.result(first).status,'Aprobado')
  app.cut.groups[0].removed=true
  assert.equal(app.grade(app.cut,first).score,null)
  app.cut.groups[0].removed=false
  assert.equal(app.grade(app.cut,first).score,5)
})

test('F02 bonificación grupal reemplaza, descartar conserva y vaciar retira',async()=>{
  const {app,first,second}=await enrolledCourse()
  app.addGroup()
  const key=app.columns[0].id
  app.note(first,key,{value:'4,5'})
  app.note(second,key,{value:'0'})
  app.editBonus(key)
  app.draft[first]='0,25'
  app.points='1'
  app.allBonus()
  assert.equal(app.adjusted({id:first}),5)
  assert.equal(app.adjusted({id:second}),1)
  await app.applyBonus()
  app.editBonus(key)
  app.draft[first]='2'
  app.editBonus('')
  assert.equal(app.cut.bonuses[first][key],1)
  app.editBonus(key)
  app.points=''
  app.allBonus()
  await app.applyBonus()
  assert.equal(app.grade(app.cut,first).score,4.5)
  assert.equal(app.grade(app.cut,second).score,0)
  assert.equal(app.grade(app.cut,second).complete,true)
})

test('F03 edición preserva registros, semanas retiradas y nota informativa',async()=>{
  const {app,first,second}=await enrolledCourse()
  app.addGroup()
  app.note(first,app.columns[0].id,{value:'3,8'})
  app.editingWeek.name='Clase de prueba'
  app.allPresent=true
  await app.addWeek()
  const w=app.cut.weeks[0]
  assert.equal(w.marks[first],'P')
  assert.equal(w.marks[second],'P')
  w.marks[first]='A'
  app.cut.enabled=true
  app.cut.points.A=1.5
  assert.equal(app.attendance(app.cut,first).score,1.5)
  w.removed=true
  assert.equal(app.absences(first),0)
  w.removed=false
  app.cut.enabled=false
  assert.equal(app.attendance(app.cut,first).score,null)
  app.editStudent(app.selected.students[0])
  app.editingStudent.name='Prueba actualizada'
  await app.addStudent()
  await app.reload()
  assert.equal(app.absences(first),1)
  assert.equal(app.grade(app.cut,first).score,3.8)
  app.cut.enabled=true
  assert.equal(app.attendance(app.cut,first).score,1.5)
  assert.equal(app.selected.students[0].name,'PRUEBA ACTUALIZADA')
})

test('F03 colores de definitivas en los siete límites del SDD',async()=>{
  const {app}=await enrolledCourse()
  assert.equal(app.color(3),'inherit')
  app.data.settings.scale=true
  assert.deepEqual([2.99,3,3.99,4,4.59,4.6,5].map(n=>app.color(n)),
    ['#ae223a','#926000','#926000','#087245','#087245','#145cc2','#145cc2'])
})

test('XLS07 cambiar hoja, invalidar asociación, cancelar y confirmar',async()=>{
  const {app,ipc}=controller()
  await app.reload()
  const sheets=[{name:'Portada',rows:[['Título']]},{name:'Datos',rows:[['Nombre','Documento'],['Prueba Dos','02']]}]
  app.sheets=sheets
  app.selectSheet(0)
  assert.equal(app.plan.length,0)
  app.selectSheet(1)
  assert.equal(app.accepted,1)
  app.mapping.document=0
  app.remap()
  assert.equal(app.plan.length,0)
  app.cancelImport()
  assert.equal(app.sheets.length,0)
  assert.equal(ipc.writes,0)
  app.sheets=sheets
  app.selectSheet(1)
  await app.importRows()
  assert.equal(app.sheets.length,0)
  assert.equal(app.selected.students.length,2)
  assert.equal(ipc.writes,1)
})

test('UI02 abrir materia muestra Notas y cambiar período conserva Mis Materias',async()=>{
  const {app}=await enrolledCourse()
  assert.equal(app.page,'Notas')
  assert.equal(app.academic,true)
  assert.deepEqual([...app.tabs],['Notas','Asistencias','Nota consolidada','Asistencia consolidada'])
  app.go('Mis Materias')
  app.chooseTerm('t')
  assert.equal(app.page,'Mis Materias')
  assert.equal(app.openedId,'')
  app.openCourse('c')
  app.list='Prueba'
  app.pasteStudents()
  app.openCourse('sin-materia')
  assert.equal(app.page,'Mis Materias')
  assert.equal(app.plan.length,0)
})
test('UI03 cuatro columnas alineadas y una sola escritura al confirmar',async()=>{
  const {app,ipc}=controller()
  await app.reload()
  app.list='Ejemplo A\r\nEjemplo B\r\nEjemplo C\r\n'
  app.documents='0002\n\nD-3\n'
  app.emails='a@example.invalid\n\nc@example.invalid'
  app.phones='\n0004\n\n'
  app.pasteStudents()
  assert.equal(app.accepted,3)
  assert.equal(ipc.writes,0)
  assert.equal(app.plan[2].student.email,'c@example.invalid')
  assert.equal(app.plan[0].student.document,'0002')
  assert.equal(app.plan[1].student.document,'')
  assert.equal(app.plan[1].student.phone,'0004')
  await app.importRows()
  assert.equal(ipc.writes,1)
  assert.equal(app.selected.students.length,4)
  assert.equal(app.phones,'')
})
test('UI03 el pegado inválido bloquea todo el lote',async()=>{
  const {app,ipc}=controller()
  await app.reload()
  for(const [list,documents,emails,phones] of [
    ['A\nB','002','',''],['A\nB','a\nA','',''],['A\nB','01\n02','',''],
    ['A\n\nB','','',''],['A\nB','','mal\nb@example.invalid',''],['A\t123','','',''],
    ['A\nB','','','1'],['A\nB','','','x'.repeat(41)+'\n2'],['A\n'.repeat(5000),'','','']
  ]){
    Object.assign(app,{list,documents,emails,phones})
    app.pasteStudents()
    assert.equal(app.accepted,0)
    assert.ok(app.mappingError)
    await app.importRows()
    assert.equal(ipc.writes,0)
  }
  Object.assign(app,{list:'Igual\nIgual',documents:'',emails:'',phones:''})
  app.pasteStudents()
  assert.equal(app.accepted,2)
  app.invalidatePaste()
  assert.equal(app.accepted,0)
})
test('UI04 la apariencia puede descartarse y conserva el borrador al fallar',async()=>{
  const {app,ipc}=controller()
  await app.reload()
  app.openPanel('perfil')
  app.appearance.teacher='Docente de prueba'
  app.closePanel()
  assert.equal(app.data.settings.teacher,undefined)
  assert.equal(ipc.writes,0)
  app.openPanel('perfil')
  app.appearance.teacher='Docente de prueba'
  ipc.fail=true
  await app.saveAppearance()
  assert.equal(app.data.settings.teacher,undefined)
  assert.equal(app.panel(),'perfil')
  ipc.fail=false
  await app.saveAppearance()
  assert.equal(app.data.settings.teacher,'Docente de prueba')
  assert.equal(ipc.writes,1)
  assert.equal(app.panel(),'')
})

test('UI02b columnas directas y trabajos activos mantienen el orden y el promedio',async()=>{
  const {app,first}=await enrolledCourse()
  app.addGroup()
  app.addGroup()
  const [direct,group]=app.cut.groups
  direct.weight=50
  group.weight=50
  app.addSub(group)
  app.addSub(group)
  app.addSub(group)
  const [a,b,c]=group.subs
  b.removed=true
  a.weight=80
  c.weight=20
  assert.deepEqual(Array.from(app.columns,col=>col.id),[direct.id,a.id,c.id])
  for(const [item,value] of [[direct,'4'],[a,'2'],[c,'5']])app.note(first,item.id,{value})
  assert.equal(app.groupScore(app.cut,group,first),3.5)
  assert.equal(app.grade(app.cut,first).score,3.75)
  group.weighted=true
  assert.equal(app.groupScore(app.cut,group,first),2.6)
  assert.equal(app.grade(app.cut,first).score,3.3)
})

test('DOC02 borrador independiente, pesos explícitos, cancelación y reintento',async()=>{
  const {app,ipc}=await enrolledCourse()
  const writes=ipc.writes
  app.openPanel('actividades')
  app.design.add('Parcial')
  app.design.current.weight=40
  assert.equal(app.design.remaining,60)
  await app.applyDesign()
  assert.equal(ipc.writes,writes)
  assert.equal(app.cut.groups.length,0)
  app.closePanel()
  app.openPanel('actividades')
  assert.equal(app.design.groups.length,0)
  app.design.add('Parcial')
  app.design.current.weight=40
  app.design.add('Laboratorios')
  const g=app.design.current
  assert.equal(g.weight,60)
  app.design.setMode('weighted')
  app.design.addPart()
  g.subs[0].weight=30
  g.subs[1].weight=40
  assert.ok(app.design.problem)
  await app.applyDesign()
  assert.equal(ipc.writes,writes)
  g.subs[1].weight=70
  assert.equal(app.design.impact(g.subs[1]),42)
  assert.equal(app.design.problem,'')
  ipc.fail=true
  await app.applyDesign()
  assert.equal(app.panel(),'actividades')
  assert.equal(app.cut.groups.length,0)
  assert.equal(app.design.current.name,'Laboratorios')
  ipc.fail=false
  await app.applyDesign()
  assert.equal(app.panel(),'')
  assert.equal(app.cut.groups.length,2)
  assert.equal(ipc.writes,writes+1)
})
test('DOC03 alternar, retirar y recuperar actividades preserva notas y columnas',async()=>{
  const {app,first}=await enrolledCourse()
  app.addGroup()
  const id=app.columns[0].id
  app.note(first,id,{value:'4'})
  await app.save()
  app.openPanel('actividades')
  app.design.setMode('equal')
  await app.applyDesign()
  const sub=app.columns[0].id
  app.note(first,sub,{value:'3,5'})
  await app.save()
  app.openPanel('actividades')
  app.design.setMode('direct')
  await app.applyDesign()
  await app.reload()
  assert.equal(app.columns[0].id,id)
  assert.equal(app.grade(app.cut,first).score,4)
  assert.equal(app.targets.length,1)
  app.openPanel('actividades')
  app.design.setMode('equal')
  app.design.retire(app.design.current)
  await app.applyDesign()
  assert.equal(app.columns.length,0)
  app.openPanel('actividades')
  app.design.restore(app.design.groups[0])
  await app.applyDesign()
  assert.equal(app.columns[0].id,sub)
  assert.equal(app.grade(app.cut,first).score,3.5)
})
test('DOC04 pasar lista, resumen sin filtro, recuperación y candado',async()=>{
  const {app,first,second}=await enrolledCourse()
  app.go('Asistencias')
  app.openPanel('semanas')
  app.allPresent=true
  await app.addWeek()
  const id=app.currentWeek.id
  assert.equal(app.currentWeek.marks[second],'P')
  app.search='Alfa'
  app.setMark(first,'A')
  assert.equal(app.summary.percent,50)
  assert.equal(app.summary.pending,0)
  app.setMark(second,'J')
  assert.equal(app.summary.total,1)
  app.setMark(first,'X')
  assert.equal(app.currentWeek.marks[first],'A')
  assert.equal(app.summary.percent,0)
  app.setMark(first,'')
  assert.equal(app.summary.pending,1)
  app.setMark(first,'T')
  await app.save()
  await app.toggleWeek(id)
  assert.equal(app.summary.total,0)
  assert.equal(app.currentWeek,undefined)
  await app.toggleWeek(id)
  assert.equal(app.currentWeek.marks[first],'T')
  assert.equal(app.summary.percent,100)
  app.cut.locked=true
  app.setMark(first,'A')
  await app.toggleWeek(id)
  assert.equal(app.currentWeek.marks[first],'T')
  app.openPanel('actividades')
  assert.notEqual(app.panel(),'actividades')
})
test('DOC04 edición semanal conserva estados, límite activo y nota opcional',async()=>{
  const {app,first,ipc}=await enrolledCourse()
  for(let n=0;n<9;n++){app.openPanel('semanas');await app.addWeek()}
  assert.equal(app.cut.weeks.length,9)
  app.openPanel('semanas')
  await app.addWeek()
  assert.equal(app.cut.weeks.length,9)
  app.closePanel()
  app.setMark(first,'T')
  app.editWeek(app.currentWeek)
  app.editingWeek.date='2026-09-10'
  app.editingWeek.kind='Actividad'
  await app.addWeek()
  assert.equal(app.currentWeek.marks[first],'T')
  assert.equal(app.currentWeek.date,'2026-09-10')
  app.openPanel('puntajes')
  app.rubric.enabled=true
  app.rubric.points.T=6
  const writes=ipc.writes
  await app.saveRubric()
  assert.equal(ipc.writes,writes)
  app.rubric.points.T=3.5
  await app.saveRubric()
  assert.equal(app.attendance(app.cut,first).score,3.5)
  app.openPanel('puntajes')
  app.rubric.enabled=false
  await app.saveRubric()
  assert.equal(app.cut.points.T,3.5)
  assert.equal(app.attendance(app.cut,first).score,null)
})
test('DOC05 error de persistencia al bloquear no deja al docente sin acceso',async()=>{
  const {app,ipc}=await enrolledCourse()
  ipc.fail=true
  await app.toggleLock()
  assert.equal(app.cut.locked,false)
  ipc.fail=false
  await app.toggleLock()
  assert.equal(app.cut.locked,true)
  await app.toggleLock()
  assert.equal(app.cut.locked,false)
})

test('DOC07 los campos inválidos ocultos o retirados no alcanzan la escritura',async()=>{
  const {app,ipc}=await enrolledCourse()
  const before=ipc.writes
  app.openPanel('actividades')
  const d=app.design
  d.add('Taller')
  d.setMode('weighted')
  const part=d.current.subs[0]
  part.weight=null
  d.setMode('direct')
  assert.ok(d.problem)
  await app.applyDesign()
  assert.equal(ipc.writes,before)
  part.weight=100
  d.current.name=''
  d.retire(d.current)
  assert.ok(d.problem)
  await app.applyDesign()
  assert.equal(ipc.writes,before)
})

test('ORG03 la gestión vuelve a la tabla, filtro y semana previos sin escribir',async()=>{
  const {app,ipc}=await enrolledCourse()
  app.go('Asistencias')
  for(let i=0;i<2;i++){app.openPanel('semanas');await app.addWeek()}
  const week=app.activeWeeks[0].id,writes=ipc.writes
  app.weekId=week
  app.matrix=true
  app.search='Alfa'
  for(const target of ['Estudiantes','Cortes']){
    app.manage(target)
    assert.equal(app.page,target)
    assert.equal(app.returnPage,'Asistencias')
    assert.equal(app.search,'')
    app.returnToTable()
    assert.equal(app.page,'Asistencias')
    assert.equal(app.currentWeek.id,week)
    assert.equal(app.matrix,true)
    assert.equal(app.search,'Alfa')
  }
  assert.equal(ipc.writes,writes)
  app.manage('Estudiantes')
  app.go('Mis Materias')
  app.openCourse(app.courseId)
  app.manage('Cortes')
  assert.equal(app.returnPage,'Notas')
  app.returnToTable()
  assert.equal(app.search,'')
  assert.equal(app.matrix,false)
})

test('ORG02 un solo grupo abierto, Escape recupera el foco y salir cierra',()=>{
  const source=readFileSync('src/action-group.ts','utf8')
    .replace(/^[\s\S]*export class ActionGroup/,'class ActionGroup')+'\nnew ActionGroup()'
  const focused=[]
  const create=id=>runInNewContext(stripTypeScriptTypes(source),{
    ElementRef:class {},
    input:{required:()=>()=>id},
    viewChild:{required:()=>()=>({nativeElement:{focus:()=>focused.push(id)}})},
    inject:()=>({nativeElement:{contains:target=>target===id}}),
    signal(value){
      const get=()=>value
      get.set=v=>value=v
      get.update=fn=>value=fn(value)
      return get
    }
  })
  const cut=create('cut'),list=create('list')
  cut.toggle()
  cut.outside({target:'cut'})
  assert.ok(cut.expanded())
  cut.outside({target:'list'})
  list.toggle()
  assert.equal(cut.expanded(),false)
  assert.equal(list.expanded(),true)
  const event={stopPropagation:()=>focused.push('escape')}
  cut.escape(event)
  list.escape(event)
  assert.equal(list.expanded(),false)
  assert.deepEqual(focused,['escape','list'])
  list.toggle()
  list.close()
  assert.equal(list.expanded(),false)
})
test('ORG01 las acciones de calificaciones distinguen el filtro y el grupo completo',async()=>{
  let copied=''
  const {app,first,second}=await enrolledCourse({
    navigator:{clipboard:{writeText:async value=>{copied=value}}}
  })
  app.addGroup()
  app.column=app.columns[0].id
  app.note(first,app.column,{value:'3,5'})
  app.note(second,app.column,{value:'0'})
  await app.copyColumn()
  assert.equal(copied,'3.5\n0')
  app.search='Beta'
  await app.copyColumn()
  assert.equal(copied,'0')
  app.openPanel('notas')
  app.paste='4,1'
  app.previewGrades()
  assert.equal(app.pending.length,1)
  assert.equal(app.pending[0].id,second)
  app.everyone=true
  app.previewGrades()
  assert.equal(app.replacements,2)
  await app.applyGrades()
  await app.reload()
  for(const id of [first,second])assert.equal(app.grade(app.cut,id).score,4.1)
})
test('ORG01 los cinco reportes conservan destino y estudiante del historial',async()=>{
  let calls=0
  const {app,first}=await enrolledCourse({
    window:{print:()=>calls++},
    setTimeout:task=>task()
  })
  for(const mode of ['detail','simple','final','attendance','attendanceAll']){
    const id=mode==='attendance'?first:''
    app.openPanel(id?'historial':'pdf')
    app.print(mode,id)
    assert.equal(app.report,mode)
    assert.equal(app.personal,id)
    assert.equal(app.panel(),'')
  }
  assert.equal(calls,5)
  assert.ok(app.printTree)
})

test('AUT01 una edición nueva sobrevive a la respuesta anterior y el cierre vacía la cola',async()=>{
  const {app,first,ipc}=await enrolledCourse()
  app.addGroup()
  const key=app.columns[0].id
  const before=ipc.writes
  app.note(first,key,{value:'2'})
  let release
  ipc.gate=new Promise(resolve=>{release=resolve})
  const saving=app.flushEdits()
  await Promise.resolve()
  app.note(first,key,{value:'4,3'})
  release()
  await saving
  assert.ok(await app.prepareClose())
  assert.equal(app.changed,false)
  assert.equal(app.cut.grades[first][key],4.3)
  assert.ok(ipc.writes>before)
  await app.reload()
  assert.equal(app.cut.grades[first][key],4.3)
})
test('AUT01 marcas automáticas, reintento y cierre sin pérdida ante fallo local',async()=>{
  const {app,first,ipc}=await enrolledCourse()
  app.openPanel('semanas')
  await app.addWeek()
  ipc.fail=true
  app.setMark(first,'T')
  assert.equal(await app.prepareClose(),false)
  assert.ok(app.saveError())
  assert.equal(app.currentWeek.marks[first],'T')
  ipc.fail=false
  assert.equal(await app.prepareClose(),true)
  await app.reload()
  assert.equal(app.currentWeek.marks[first],'T')
})
test('AUT02 reloj de respaldo, error, cierre y segundo cierre sin cambios',async()=>{
  const tasks=new Map()
  const {app,ipc}=await enrolledCourse({
    setTimeout:(fn,ms)=>{tasks.set(fn,ms);return fn},clearTimeout:key=>tasks.delete(key),
    confirm:async()=>false
  })
  ipc.state.folder='temporal'
  await app.reload()
  app.openPanel('semanas')
  await app.addWeek()
  assert.ok([...tasks.values()].some(ms=>ms>29000&&ms<=30000))
  ipc.backupFail=true
  assert.equal(await app.prepareClose(),false)
  assert.ok([...tasks.values()].includes(60000))
  ipc.backupFail=false
  assert.equal(await app.prepareClose(),true)
  assert.equal(await app.prepareClose(),true)
  assert.equal(ipc.backups,1)
  assert.equal(tasks.size,0)
})
test('MAT05 materias y altas manuales se normalizan sin cambiar contactos',async()=>{
  const {app}=await enrolledCourse()
  assert.equal(app.selected.students[0].name,'PRUEBA ALFA')
  assert.equal(app.selected.students[1].name,'PRUEBA BETA')
  assert.equal(app.selected.school,'ESCUELA FICTICIA')
  app.sheets=[{name:'Sintética',rows:[['Nombre','Documento','Correo'],['Muestra ágil','021','Datos@example.invalid']]}]
  app.selectSheet(0)
  assert.equal(app.plan[0].student.name,'MUESTRA ÁGIL')
  await app.importRows()
  assert.equal(app.selected.students.at(-1).name,'MUESTRA ÁGIL')
  app.editCourse(app.selected)
  Object.assign(app.editingCourse,{section:' noche ',code:'abc-í'})
  await app.addCourse()
  assert.equal(app.selected.section,'NOCHE')
  assert.equal(app.selected.code,'ABC-Í')
  app.editStudent()
  Object.assign(app.editingStudent,{name:'  ñandú sintético ',email:'Caso@example.invalid'})
  await app.addStudent()
  assert.equal(app.selected.students.at(-1).name,'ÑANDÚ SINTÉTICO')
  assert.equal(app.selected.students.at(-1).email,'Caso@example.invalid')
})
test('MAT05 orden español, filtrado y pegado por identidad, sin mover la matrícula',async()=>{
  const {app,first,second}=await enrolledCourse()
  app.addGroup()
  app.column=app.columns[0].id
  app.changeOrder('desc')
  assert.equal(app.visible[0].id,second)
  app.paste='2\n4'
  app.previewGrades()
  assert.equal(app.pending[0].id,second)
  await app.applyGrades()
  assert.equal(app.selected.students[0].id,first)
  assert.equal(app.grade(app.cut,second).score,2)
  app.changeOrder('asc')
  assert.equal(app.visible[0].id,first)
  app.search='Beta'
  assert.equal(app.visible[0].id,second)
  assert.ok(!app.states.includes('X'))
})
test('AUT01 una edición simple se persiste sola después del intervalo breve',async()=>{
  const tasks=new Map()
  const {app,ipc,first}=await enrolledCourse({setTimeout:(fn,ms)=>{tasks.set(fn,ms);return fn},clearTimeout:key=>tasks.delete(key)})
  app.addGroup()
  const before=ipc.writes
  app.note(first,app.columns[0].id,{value:'3,7'})
  const scheduled=[...tasks].find(([,ms])=>ms<=500)
  assert.ok(scheduled)
  await scheduled[0]()
  assert.equal(ipc.writes,before+1)
  assert.equal(app.changed,false)
})

test('AUT01 volver al vacío no crea notas, puntos ni copias ficticias',async()=>{
  const {app,ipc,first}=await enrolledCourse()
  app.addGroup()
  await app.flushEdits()
  const key=app.columns[0].id, before=ipc.writes
  app.note(first,key,{value:''})
  await app.flushEdits()
  assert.equal(ipc.writes,before)
  app.note(first,key,{value:'3'})
  app.note(first,key,{value:''})
  await app.flushEdits()
  assert.equal(ipc.writes,before)
  app.editBonus(key)
  await app.applyBonus()
  assert.equal(ipc.writes,before)
})

function simulatedClock(){
  let now=0
  const tasks=new Map()
  return {
    move:ms=>{now=ms},
    next:()=>Math.min(...tasks.values()),
    async tick(){
      const [task,due]=[...tasks].sort((a,b)=>a[1]-b[1])[0]
      tasks.delete(task)
      now=due
      await task()
    },
    platform:{
      Date:class extends Date {static now(){return now}},
      setTimeout:(fn,ms)=>{tasks.set(fn,now+ms);return fn},
      clearTimeout:fn=>tasks.delete(fn)
    }
  }
}
test('AUT01 escribir continuamente no aplaza indefinidamente el guardado local',async()=>{
  const clock=simulatedClock()
  const {app,ipc,first}=await enrolledCourse(clock.platform)
  app.addGroup()
  const before=ipc.writes
  for(let i=0;i<6;i++){
    clock.move(i*190)
    app.note(first,app.columns[0].id,{value:String(i)})
  }
  assert.ok(clock.next()<=1000)
  await clock.tick()
  assert.equal(ipc.writes,before+1)
  assert.equal(app.changed,false)
})
test('AUT02 el reloj genera una única copia a los 120 s con cambios continuos',async()=>{
  const clock=simulatedClock()
  const {app,ipc,first}=await enrolledCourse(clock.platform)
  ipc.state.folder='temporal'
  await app.reload()
  app.addGroup()
  for(let i=0;i<=5;i++){
    clock.move(i*22000)
    app.note(first,app.columns[0].id,{value:String(i)})
    await app.flushEdits()
    assert.equal(clock.next(),Math.min(i*22000+30000,120000))
  }
  assert.equal(ipc.backups,0)
  await clock.tick()
  assert.equal(ipc.backups,1)
  await app.prepareClose()
  assert.equal(ipc.backups,1)
})
test('RIE07 la alerta se recalcula al editar sin modificar la nota oficial',async()=>{
  const {app,first}=await enrolledCourse()
  app.addGroup()
  const key=app.columns[0].id
  app.note(first,key,{value:'1,8'})
  assert.equal(app.warnings[0].level,'Grave')
  assert.equal(app.warnings[0].average,1.8)
  assert.equal(app.result(first).score,0.54)
  app.changeCut(app.selected.cuts[1].id)
  app.addGroup()
  app.note(first,app.columns[0].id,{value:'3,2'})
  assert.equal(app.warnings[0].level,'Delicado')
  assert.equal(app.warnings[0].average,2.5)
  assert.equal(app.result(first).score,1.5)
  app.note(first,app.columns[0].id,{value:'5'})
  assert.equal(app.warnings.length,0)
  await app.flushEdits()
  await app.reload()
  assert.equal(app.warnings.length,0)
})

test('REI01 al eliminar y reingresar se reutiliza el documento sin heredar historial',async()=>{
  const {app,first,second}=await enrolledCourse()
  const fields={name:'Ficción Ñandú',document:'PR-012',phone:'0000000000',email:'prueba@example.invalid'}
  app.editStudent(app.selected.students[0])
  Object.assign(app.editingStudent,fields)
  await app.addStudent()
  app.addGroup()
  const item=app.columns[0].id
  app.note(first,item,{value:'4'})
  app.note(second,item,{value:'3'})
  app.cut.bonuses[first]={[item]:0.5}
  app.openPanel('semanas')
  app.allPresent=true
  await app.addWeek()
  app.editStudent(app.selected.students[0])
  app.openPanel('ficha')
  await app.removeStudent(app.editingStudent)
  await app.reload()
  assert.equal(app.selected.students.length,1)
  app.openPanel('manual')
  Object.assign(app.editingStudent,fields)
  await app.addStudent()
  assert.equal(app.panel(),'')
  await app.reload()
  const current=app.selected.students.find(s=>s.document===fields.document)
  assert.ok(current)
  assert.notEqual(current.id,first)
  assert.equal(current.email,fields.email)
  assert.equal(current.phone,fields.phone)
  assert.equal(current.name,'FICCIÓN ÑANDÚ')
  for(const map of [app.cut.grades,app.cut.bonuses,app.currentWeek.marks]){
    assert.equal(map[first],undefined)
    assert.equal(map[current.id],undefined)
  }
  assert.equal(app.cut.grades[second][item],3)
  assert.equal(app.currentWeek.marks[second],'P')
})

test('REI02 documento en otra fila incluso filtrada, corrección o revisión sin sobreescribir',async()=>{
  let confirmed=false
  const {app,ipc}=controller({confirm:async()=>confirmed})
  await app.reload()
  app.editStudent(app.selected.students[0])
  app.editingStudent.document='doc-01'
  await app.addStudent()
  const before=ipc.writes
  app.search='invisible'
  app.openPanel('manual')
  Object.assign(app.editingStudent,{name:'Nuevo intento',document:' DOC-01 ',phone:'0000'})
  await app.addStudent()
  assert.equal(ipc.writes,before)
  assert.equal(app.panel(),'manual')
  assert.match(app.message(),/documento ya está registrado en esta materia/i)
  assert.equal(app.documentConflict.id,'s')
  await app.reviewRegisteredStudent()
  assert.equal(app.panel(),'manual')
  assert.equal(app.editingStudent.phone,'0000')
  confirmed=true
  await app.reviewRegisteredStudent()
  assert.equal(app.panel(),'ficha')
  assert.equal(app.editingStudent.id,'s')
  assert.equal(app.editingStudent.phone,'009')
  assert.equal(ipc.writes,before)
  app.editingStudent.phone='001'
  await app.addStudent()
  assert.equal(app.selected.students[0].phone,'001')
  app.openPanel('manual')
  Object.assign(app.editingStudent,{name:'Otro',document:'doc-01'})
  await app.addStudent()
  app.editingStudent.document='DOC-02'
  await app.addStudent()
  assert.equal(app.selected.students.length,2)
  app.editStudent(app.selected.students[1])
  app.openPanel('ficha')
  app.editingStudent.document='doc-01'
  await app.addStudent()
  assert.equal(app.selected.students[1].document,'DOC-02')
  assert.equal(app.panel(),'ficha')
  assert.equal(ipc.writes,before+2)
})

test('BUS02 búsqueda solo del período vigente y actualización después de una edición',async()=>{
  const {app,ipc}=await enrolledCourse()
  app.go('Mis Materias')
  app.search='prueba'
  assert.equal(app.studentMatches.length,2)
  const term=app.termId
  app.chooseTerm('t')
  assert.equal(app.search,'prueba')
  assert.equal(app.studentMatches.length,1)
  assert.equal(app.studentMatches[0].courses[0].courseId,'c')
  app.chooseTerm(term)
  assert.equal(app.studentMatches.length,2)
  assert.equal(app.changed,false)
  const before=ipc.writes
  app.search='ausente'
  assert.equal(app.studentMatches.length,0)
  app.search='   '
  assert.equal(app.studentMatches.length,0)
  assert.equal(ipc.writes,before)
  app.openCourse(app.courseId)
  app.editStudent(app.selected.students[0])
  app.editingStudent.name='Primera Editada'
  await app.addStudent()
  app.go('Mis Materias')
  app.search='alfa'
  assert.equal(app.studentMatches.length,0)
  app.search='editada'
  assert.equal(app.studentMatches.length,1)
})

test('BUS03 llegar por identificador, enfocar sin filtrar y volver sin guardar',async()=>{
  const pending=[], calls=[]
  const row={focus:()=>calls.push('focus'),scrollIntoView:opts=>calls.push(opts.block)}
  const {app,ipc,first,second}=await enrolledCourse({
    afterNextRender:fn=>pending.push(fn),
    viewChild:()=>()=>({nativeElement:{querySelector:selector=>selector==='tr.student-target'?row:null}})
  })
  const id=app.courseId
  app.editStudent(app.selected.students[1])
  app.editingStudent.name=app.selected.students[0].name
  await app.addStudent()
  app.go('Mis Materias')
  app.search='alfa'
  const result=app.studentMatches.find(m=>m.courses[0].studentId===second).courses[0]
  const writes=ipc.writes
  assert.equal(result.position,2)
  app.openEnrollment(result.courseId,result.studentId)
  assert.equal(app.page,'Notas')
  assert.equal(app.courseId,id)
  assert.equal(app.destination?.studentId,second)
  assert.notEqual(app.destination?.studentId,first)
  assert.equal(app.search,'')
  assert.equal(app.visible.length,2)
  assert.equal(calls.length,0)
  pending.shift()()
  assert.deepEqual(calls,['focus','center'])
  app.go('Mis Materias')
  assert.equal(app.search,'alfa')
  assert.equal(app.studentMatches.length,2)
  assert.equal(app.destination,undefined)
  app.openEnrollment(id,'ya-no-existe')
  assert.equal(app.page,'Mis Materias')
  assert.ok(app.message())
  app.openEnrollment('c','s')
  assert.equal(app.page,'Mis Materias')
  assert.equal(ipc.writes,writes)
  assert.equal(app.changed,false)
})

test('BUS03 destino sin cortes abre Estudiantes y no deja foco atrasado al salir',async()=>{
  const pending=[]
  const {app,ipc}=controller({afterNextRender:fn=>pending.push(fn)})
  await app.reload()
  app.go('Mis Materias')
  app.search='prue'
  app.openEnrollment('c','s')
  assert.equal(app.page,'Estudiantes')
  assert.equal(app.destination.studentId,'s')
  assert.equal(app.visible[0].id,'s')
  app.go('Inicio')
  pending.shift()()
  assert.equal(app.destination,undefined)
  assert.equal(app.search,'')
  assert.equal(ipc.writes,0)
})

test('BON05 cambiar de destino protege el borrador y distingue el promedio de sus notas',async()=>{
  let accept=false,asks=0
  const {app,ipc,first,second}=await enrolledCourse({confirm:async()=>{asks++;return accept}})
  app.addGroup()
  const group=app.cut.groups[0]
  app.addSub(group)
  app.addSub(group)
  const [x,y]=group.subs
  app.note(first,x.id,{value:'4,5'})
  app.note(first,y.id,{value:'2'})
  await app.flushEdits()
  const initial=ipc.writes
  app.openPanel('puntos')
  assert.equal(app.bonus,'')
  await app.chooseBonus(x.id)
  app.points='1'
  app.allBonus()
  await app.chooseBonus(x.id)
  assert.equal(asks,0)
  await app.chooseBonus(group.id)
  assert.equal(asks,1)
  assert.equal(app.bonus,x.id)
  assert.equal(app.points,'1')
  assert.equal(app.draft[first],'1')
  assert.equal(app.bonusRows.find(r=>r.id===first).result,'5,00')
  assert.equal(app.bonusRows.find(r=>r.id===second).original,'—')
  accept=true
  await app.chooseBonus(group.id)
  assert.equal(asks,2)
  assert.equal(app.bonus,group.id)
  assert.equal(app.points,'')
  assert.equal(app.draft[first],'')
  assert.equal(ipc.writes,initial)
  await app.chooseBonus(x.id)
  assert.equal(asks,2)
  app.draft[first]='0,75'
  await app.applyBonus()
  app.openPanel('puntos')
  await app.chooseBonus(group.id)
  assert.equal(app.original({id:first}),3.5)
  app.draft[first]='0,2'
  assert.equal(app.adjusted({id:first}),3.7)
  await app.applyBonus()
  await app.reload()
  assert.equal(app.cut.bonuses[first][x.id],0.75)
  assert.equal(app.cut.bonuses[first][group.id],0.2)
  assert.equal(app.cut.bonuses[first][y.id],undefined)
  assert.equal(app.cut.bonuses[second],undefined)
  assert.equal(app.cut.grades[first][x.id],4.5)
  assert.equal(ipc.writes,initial+2)
})

test('BON05 sin destinos activos, con bloqueo o selección caducada no se escribe',async()=>{
  const {app,ipc,first}=await enrolledCourse()
  app.openPanel('puntos')
  assert.notEqual(app.panel(),'puntos')
  app.addGroup()
  const key=app.cut.groups[0].id
  app.cut.locked=true
  app.openPanel('puntos')
  assert.notEqual(app.panel(),'puntos')
  app.cut.locked=false
  app.openPanel('puntos')
  const initial=ipc.writes
  await app.chooseBonus('ausente')
  assert.equal(app.bonus,'')
  await app.chooseBonus(key)
  app.draft[first]='1'
  app.cut.locked=true
  await app.applyBonus()
  app.cut.locked=false
  app.cut.groups[0].removed=true
  await app.applyBonus()
  assert.equal(ipc.writes,initial)
  assert.equal(app.cut.bonuses[first],undefined)
})

test('BON05 un fallo al guardar conserva el borrador y permite reintentar sin duplicar',async()=>{
  const {app,ipc,first}=await enrolledCourse()
  app.addGroup()
  const key=app.cut.groups[0].id
  await app.save()
  const initial=ipc.writes
  app.openPanel('puntos')
  await app.chooseBonus(key)
  app.draft[first]='0,3'
  ipc.fail=true
  await app.applyBonus()
  assert.equal(app.cut.bonuses[first],undefined)
  assert.equal(app.draft[first],'0,3')
  assert.equal(app.bonus,key)
  assert.equal(app.panel(),'puntos')
  ipc.fail=false
  await app.applyBonus()
  assert.equal(ipc.writes,initial+1)
  assert.equal(app.cut.bonuses[first][key],0.3)
})

test('RIE08 las alertas se actualizan con el corte parcial al editar, limpiar y reabrir',async()=>{
  const {app,first}=await enrolledCourse()
  const [a,b]=app.selected.cuts
  app.addGroup()
  app.addSub(a.groups[0])
  app.addSub(a.groups[0])
  const key=app.columns[0].id
  app.note(first,key,{value:'2,3'})
  app.changeCut(b.id)
  app.addGroup()
  app.note(first,app.columns[0].id,{value:'3'})
  assert.equal(app.warnings[0]?.average,2.08)
  assert.equal(app.warnings[0].level,'Crítico')
  assert.equal(app.result(first).status,'Normal')
  await app.flushEdits()
  await app.reload()
  assert.equal(app.warnings[0]?.average,2.08)
  app.changeCut(a.id)
  app.note(first,key,{value:'4,2'})
  assert.equal(app.warnings[0].level,'Delicado')
  app.note(first,key,{value:''})
  assert.equal(app.warnings.length,0)
  await app.flushEdits()
})

test('COR08 cortes personalizados, alta al cero, cancelación, selección tras eliminar y último protegido',async()=>{
  let accept=false,dialog=''
  const {app,first,ipc}=await enrolledCourse({confirm:async message=>{dialog=message;return accept}})
  const cuts=()=>app.selected.cuts
  assert.equal(cuts().map(k=>k.weight).join(','),'30,30,40')
  const [firstId,middle,last]=cuts().map(k=>k.id)
  app.addGroup()
  const key=app.columns[0].id
  app.note(first,key,{value:'4'})
  await app.flushEdits()
  app.openPanel('nombreCorte')
  app.cutName='   '
  await app.renameCut()
  assert.equal(app.cut.name,'Corte 1')
  app.cutName='  Período de diseño  '
  await app.renameCut()
  assert.equal(app.cut.name,'Período de diseño')
  assert.equal(app.cut.grades[first][key],4)
  app.addCut()
  await app.flushEdits()
  const extra=app.cut.id
  assert.equal(cuts().map(k=>k.weight).join(','),'30,30,40,0')
  app.changeCut(middle)
  const prior=ipc.writes
  await app.removeCut()
  assert.match(dialog,/Corte 2/)
  assert.equal(ipc.writes,prior)
  accept=true
  ipc.fail=true
  await app.removeCut()
  assert.equal(app.cut.id,middle)
  assert.equal(cuts().length,4)
  ipc.fail=false
  await app.removeCut()
  assert.equal(app.cut.id,last)
  assert.equal(app.cut.name,'Corte 2')
  assert.equal(cuts().map(k=>k.weight).join(','),'30,40,0')
  assert.equal(cuts()[0].name,'Período de diseño')
  assert.equal(cuts()[2].id,extra)
  await app.toggleLock()
  await app.removeCut()
  assert.equal(cuts().length,3)
  await app.toggleLock()
  await app.removeCut()
  await app.removeCut()
  await app.removeCut()
  await app.reload()
  assert.equal(cuts().length,1)
  assert.equal(app.cut.id,firstId)
  assert.equal(app.cut.grades[first][key],4)
})

test('ASI08 activar la nota ofrece un peso opcional, valida el reparto y protege la desactivación',async()=>{
  const {app,first,ipc}=await enrolledCourse()
  app.addGroup()
  app.note(first,app.columns[0].id,{value:'4'})
  await app.flushEdits()
  app.openPanel('puntajes')
  app.rubric.enabled=true
  await app.saveRubric()
  app.openPanel('actividades')
  assert.equal(app.design.attendanceEnabled,true)
  assert.equal(app.design.attendanceWeight,0)
  app.design.attendanceWeight=20
  const prior=ipc.writes
  await app.applyDesign()
  assert.equal(ipc.writes,prior)
  app.design.current.weight=80
  await app.applyDesign()
  assert.equal(app.cut.attendanceWeight,20)
  assert.equal(app.grade(app.cut,first).complete,false)
  app.editingWeek.name='Semana de prueba'
  app.allPresent=true
  await app.addWeek()
  assert.equal(app.grade(app.cut,first).score,4.2)
  app.setMark(first,'A',app.cut.weeks[0])
  assert.equal(app.stats(app.selected,app.cut).high,3.2)
  await app.flushEdits()
  await app.reload()
  assert.equal(app.result(first).score,0.96)
  app.openPanel('puntajes')
  app.rubric.enabled=false
  await app.saveRubric()
  assert.equal(app.cut.enabled,true)
  app.openPanel('actividades')
  app.design.attendanceWeight=0
  app.design.current.weight=100
  await app.applyDesign()
  app.openPanel('puntajes')
  app.rubric.enabled=false
  await app.saveRubric()
  assert.equal(app.cut.enabled,false)
  assert.equal(app.cut.weeks[0].marks[first],'A')
  assert.equal(app.grade(app.cut,first).score,4)
})

test('LIS08 eliminación completa contextual, cancelable y atómica incluso con filtro y registros retirados',async()=>{
  let accept=false,dialog='',prompts=0
  const {app,ipc,first,second}=await enrolledCourse({confirm:async message=>{prompts++;dialog=message;return accept}})
  const other=JSON.stringify(app.data.courses[0])
  app.addGroup()
  const g=app.cut.groups[0]
  app.note(first,g.id,{value:'2'})
  app.cut.bonuses[second]={[g.id]:1}
  app.cut.weeks.push({id:'w',kind:'Clase',name:'Prueba',date:'',marks:{[first]:'P',[second]:'A'},removed:true})
  g.removed=true
  await app.flushEdits()
  app.search='Alfa'
  const before=JSON.stringify(app.data),writes=ipc.writes
  await app.removeStudent()
  for(const word of [app.selected.name,'2','notas','asistencias','otras materias','filtro'])assert.ok(dialog.includes(word),word)
  assert.equal(JSON.stringify(app.data),before)
  assert.equal(ipc.writes,writes)
  app.cut.locked=true
  accept=true
  await app.removeStudent()
  assert.equal(prompts,1)
  app.cut.locked=false
  ipc.fail=true
  await app.removeStudent()
  assert.equal(JSON.stringify(app.data),before)
  ipc.fail=false
  await app.removeStudent()
  await app.reload()
  assert.equal(ipc.writes,writes+1)
  assert.equal(app.selected.students.length,0)
  assert.equal(app.cut.groups[0].removed,true)
  assert.equal(app.cut.weeks[0].removed,true)
  for(const rows of [app.cut.grades,app.cut.bonuses,app.cut.weeks[0].marks])assert.equal(Object.keys(rows).length,0)
  assert.equal(JSON.stringify(app.data.courses[0]),other)
  await app.removeStudent()
  assert.equal(prompts,3)
})

test('ASI08 acceso a distribución solo tras guardar la rúbrica del mismo corte',async()=>{
  const {app,ipc}=await enrolledCourse()
  app.openPanel('puntajes')
  app.rubric.enabled=true
  app.rubric.points.T=2
  ipc.fail=true
  await app.saveAndWeight()
  assert.equal(app.panel(),'puntajes')
  assert.equal(app.cut.enabled,false)
  assert.equal(app.rubric.points.T,2)
  ipc.fail=false
  await app.saveAndWeight()
  assert.equal(app.panel(),'actividades')
  assert.equal(app.cut.points.T,2)
  assert.equal(app.design.attendanceEnabled,true)
  assert.equal(app.design.cutId,app.cut.id)
})

test('COR08 el nombre en edición pertenece exclusivamente al corte seleccionado al abrir',async()=>{
  const {app,ipc}=await enrolledCourse()
  const prior=ipc.writes
  app.openPanel('nombreCorte')
  app.cutName='Período de prueba'
  app.changeCut(app.selected.cuts[1].id)
  await app.renameCut()
  assert.equal(app.cut.name,'Corte 2')
  assert.equal(ipc.writes,prior)
})
test('LIS08 la confirmación individual no anuncia ni borra la lista completa',async()=>{
  let text=''
  const {app}=await enrolledCourse({confirm:async message=>{text=message;return true}})
  const [a,b]=app.selected.students
  await app.removeStudent(a)
  assert.ok(text.includes(a.name))
  assert.doesNotMatch(text,/lista completa|filtro/)
  assert.equal(app.selected.students.length,1)
  assert.equal(app.selected.students[0].id,b.id)
})

test('AVA01 cuatro perfiles locales, traducción de símbolos, cancelación y persistencia',async()=>{
  const {app,ipc}=controller()
  await app.reload()
  assert.equal(app.avatars?.length,4)
  for(const [index,old] of ['Σ','◆','✦','◎'].entries()){
    const item=app.avatars[index]
    assert.equal(app.avatar(old).id,item.id)
    assert.match(item.src,/^brand\/(grado|lectura|escudo|verificado)\.png$/)
  }
  assert.equal(app.avatar('../archivo').id,'grado')
  const before=ipc.writes
  app.openPanel('perfil')
  app.appearance.icon='lectura'
  app.closePanel()
  assert.equal(ipc.writes,before)
  assert.equal(app.data.settings.icon,undefined)
  for(const item of app.avatars){
    app.openPanel('perfil')
    app.appearance.icon=item.id
    await app.saveAppearance()
    await app.reload()
    assert.equal(app.data.settings.icon,item.id)
  }
})

test('UPD27B un reintento sin red limpia la versión anterior y no instala',async()=>{
  const {upgrade}=await import('../src/update.mjs')
  let restarts=0,calls=0
  const {app}=controller({upgrade,ask:async()=>false,relaunch:()=>restarts++,check:async()=>{
    if(calls++)throw Error('red')
    return {version:'0.2.0',currentVersion:'0.1.0'}
  }})
  await app.reload()
  await app.update()
  assert.equal(app.nextVersion(),'0.2.0')
  await app.update()
  assert.equal(app.nextVersion(),'')
  assert.match(app.message(),/conexión|red/i)
  assert.equal(restarts,0)
})

test('RET35 selección, guardado anterior, cancelación, conflicto y respuesta confirmada',async()=>{
  const {app,ipc,first}=await enrolledCourse()
  const k=app.cut
  k.groups=[
    {id:'g',name:'Proyecto',weight:100,direct:true,weighted:false,subs:[{id:'h',name:'Oculta',weight:0},{id:'s',name:'Parte',weight:0,removed:true}]},
    {id:'r',name:'Examen',weight:0,removed:true,weighted:false,subs:[{id:'p',name:'Oral',weight:100}]}]
  k.grades[first]={g:4,p:0}
  k.bonuses[first]={r:0.5}
  k.weeks=[{id:'r',kind:'Clase',date:'',name:'Semana de prueba',removed:true,marks:{[first]:'A'}}]
  app.queueEdit()
  const writes=ipc.writes
  await app.reviewRetired()
  assert.equal(ipc.writes,writes+1)
  const persisted=ipc.state.body
  assert.equal(app.panel(),'limpieza')
  assert.equal(app.cleanupCount,0)
  const rows=app.cleanup.rows
  assert.equal(rows.length,3)
  assert.ok(rows.find(r=>r.id==='s').detail.includes('Proyecto'))
  assert.match(rows.find(r=>r.id==='r'&&!r.week).detail,/1 nota.*1 bonificación/)
  let calls=0
  ipc.purge=args=>{
    calls++
    assert.deepEqual(JSON.parse(JSON.stringify(args)),{revision:ipc.state.revision,request:{course:app.courseId,cut:k.id,items:['r'],weeks:[]}})
    return null
  }
  await app.purgeRetired()
  assert.equal(calls,0)
  app.toggleAllRetired(true)
  assert.equal(app.cleanupCount,3)
  app.toggleAllRetired(false)
  rows.find(r=>r.id==='r'&&!r.week).selected=true
  await app.purgeRetired()
  assert.equal(calls,1)
  assert.equal(app.message(),'')
  assert.equal(app.panel(),'limpieza')
  ipc.purge=()=>{throw 'Conflicto'}
  await app.purgeRetired()
  assert.equal(app.message(),'Conflicto')
  assert.equal(JSON.stringify(app.data),persisted)
  const data=JSON.parse(persisted)
  const target=data.courses.find(c=>c.id===app.courseId).cuts[0]
  target.groups.pop()
  target.grades[first]={g:4}
  target.bonuses={}
  ipc.purge=()=>({snapshot:{...ipc.state,revision:ipc.state.revision+1,pending:true,body:JSON.stringify(data)},space_pending:true})
  await app.purgeRetired()
  assert.equal(app.panel(),'')
  assert.equal(app.cut.groups.length,1)
  assert.equal(app.cut.weeks.length,1)
  assert.equal(app.changed,false)
  assert.match(app.message(),/compactación/)
})
test('RET35 sin retirados, con bloqueo y ante error de autoguardado',async()=>{
  const {app,ipc}=await enrolledCourse()
  await app.reviewRetired()
  assert.equal(app.cleanup.rows.length,0)
  app.closePanel()
  assert.equal(app.cleanup,undefined)
  app.cut.locked=true
  app.queueEdit()
  await app.reviewRetired()
  assert.equal(app.panel(),'')
  app.cut.locked=false
  ipc.fail=true
  app.queueEdit()
  await app.reviewRetired()
  assert.equal(app.panel(),'')
  assert.equal(app.message(),'Conflicto')
})
