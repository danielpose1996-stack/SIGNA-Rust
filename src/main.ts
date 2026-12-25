import {afterNextRender, Component, ElementRef, inject, Injector, OnInit, signal, viewChild} from '@angular/core'
import {bootstrapApplication} from '@angular/platform-browser'
import {FormsModule} from '@angular/forms'
import {getCurrentWindow} from '@tauri-apps/api/window'
import {getVersion} from '@tauri-apps/api/app'
import {invoke} from '@tauri-apps/api/core'
import {confirm} from '@tauri-apps/plugin-dialog'
import {check} from '@tauri-apps/plugin-updater'
import {relaunch} from '@tauri-apps/plugin-process'
import {readWorkbook,detectMapping,preview,accept,batchPreview} from './excel.mjs'
import {ActionGroup} from './action-group'
import {ActivityEditor} from './activity-editor'
import {BonusEditor, type BonusRow} from './bonus-editor'
import {bonusHierarchy,configured,findBonusTarget,retiredRows} from './core.mjs'
import {reportTree,mountReport} from './reports.mjs'
import {auditRisks,warningFor,bonusDetail,palette,sortedStudents,createEnrollmentSearch,ActivityDraft,attendanceSummary,active,audit,attendance,backupDue,bulk,copyParameters,finalGrade,grade,groupScore,retireStudent,valid,valueOf} from './core.mjs'
import {upgrade} from './update.mjs'
import type {Catalog,Course,Cut,Group,Item,Row,Scores,Snapshot,Student,Term,Week} from './models'

const uid=()=>crypto.randomUUID()
const student=():Student=>({id:uid(),name:'',document:'',phone:'',email:''})
const course=():Course=>({id:uid(),name:'',term:'',code:'',section:'',school:'',students:[],cuts:[]})
const week=():Week=>({id:uid(),name:'',date:'',kind:'Clase',marks:{}})
const newCut=(name:string,weight:number):Cut=>({id:uid(),name,weight,locked:false,
  groups:[],grades:{},bonuses:{},weeks:[],enabled:false,points:{P:5,A:0,J:5,T:3}})
const matches=(value:string,q:string)=>value.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())
const ask=(message:string)=>confirm(message,{title:'SIGNA',kind:'warning'})
const blankMapping=()=>({first:1,names:[] as number[],document:-1,email:-1,phone:-1})
function setScore(scores:Scores,id:string,key:string,value:number|null){
  if(value!==null){
    const row=scores[id]??={}
    row[key]=value
  }else if(scores[id]?.[key]!=null){
    delete scores[id][key]
    if(!Object.keys(scores[id]).length)delete scores[id]
  }
}
function columnLetter(index:number):string {
  return (index>=26?columnLetter(Math.floor(index/26)-1):'')+String.fromCharCode(65+index%26)
}

@Component({selector:'signa-app',standalone:true,imports:[FormsModule,ActivityEditor,BonusEditor,ActionGroup],templateUrl:'./app.html'})
export class App implements OnInit {
  data:Catalog={terms:[],courses:[],settings:{}}
  readonly busy=signal(false)
  readonly message=signal('Abriendo catálogo…')
  readonly notice=signal('')
  readonly tabs=['Notas','Asistencias','Nota consolidada','Asistencia consolidada']
  readonly panel=signal('')
  readonly panelTitles:Record<string,string>={
    periodo:'Crear semestre',materia:'Crear materia',editar:'Editar materia',perfil:'Personalizar apariencia',
    versiones:'Actualizaciones de SIGNA',manual:'Agregar estudiante',ficha:'Detalles del estudiante',
    pegar:'Pegar listas',excel:'Importar estudiantes desde Excel',notas:'Copiar o asignar notas',
    bono:'Bonificación aplicada',puntos:'Bonificación de notas',pdf:'Generar reporte PDF',semanas:'Semanas de clase y actividades',
    actividades:'Actividades y porcentajes',puntajes:'Nota de asistencia',historial:'Historial por semana',
    nombreCorte:'Cambiar nombre del corte',limpieza:'Limpiar retirados'
  }
  private dialog?:HTMLDialogElement
  appearance:Catalog['settings']={}
  readonly avatars=[
    {id:'grado',label:'Birrete',legacy:'Σ',src:'brand/grado.png'},
    {id:'lectura',label:'Lectura',legacy:'◆',src:'brand/lectura.png'},
    {id:'escudo',label:'Escudo',legacy:'✦',src:'brand/escudo.png'},
    {id:'verificado',label:'Verificado',legacy:'◎',src:'brand/verificado.png'}
  ] as const
  avatar(value?:string){
    return this.avatars.find(item=>item.id===value||item.legacy===value)??this.avatars[0]
  }
  version=signal('')
  nextVersion=signal('')
  collapsed=false
  openedId=''
  showPhones=false
  get academic(){return this.tabs.includes(this.page)||this.page==='Estudiantes'||this.page==='Cortes'}
  get accent(){
    const color=this.panel()==='perfil'?this.appearance.color:this.data.settings.color
    return color&&/^#[a-f0-9]{6}$/i.test(color)?color:'#155ee7'
  }
  private activePalette=palette('#155ee7')
  get theme(){
    if(this.activePalette['--accent']!==this.accent)this.activePalette=palette(this.accent)
    return this.activePalette
  }
  get ink(){return this.theme['--ink']}
  readonly bonusDetail=bonusDetail
  inspected?:{title:string;original:number|null;bonus:number;result:number|null}
  inspectBonus(id:string,item:Item,modal:HTMLDialogElement){
    const detail=bonusDetail(this.cut!,id,item)
    if(!detail)return
    this.inspected={...detail,title:item.name+' · '+this.studentName(id)}
    this.openPanel('bono',modal)
  }
  get warnings(){
    return this.visible.flatMap(s=>{
      const risk=warningFor(this.selected!,s.id)
      return risk?[{id:s.id,name:s.name,...risk}]:[]
    })
  }
  openPanel(name:string,dialog?:HTMLDialogElement){
    if(this.busy())return
    if(['actividades','semanas','puntajes','puntos','nombreCorte'].includes(name)&&(!this.cut||this.cut.locked))return
    if(name==='puntos'&&!this.targets.length)return
    if(dialog)this.dialog=dialog
    this.message.set('')
    if(name==='perfil')this.appearance={...this.data.settings,color:this.data.settings.color||'#155ee7'}
    if(name==='versiones'){
      this.nextVersion.set('')
      void getVersion().then(v=>this.version.set(v)).catch(()=>this.version.set('No disponible'))
    }
    if(name==='materia'){this.editingCourse=course();this.useCopy=false}
    if(name==='manual')this.editStudent()
    if(name==='pegar'||name==='excel')this.cancelImport()
    if(name==='actividades')this.design=new ActivityDraft(this.cut!)
    if(name==='nombreCorte'){
      this.editingCutId=this.cutId
      this.cutName=this.cut!.name
    }
    if(name==='semanas')this.startWeek()
    if(name==='puntajes')this.rubric={enabled:this.cut!.enabled,points:{...this.cut!.points}}
    this.showPanel(name)
  }
  private showPanel(name:string){
    this.panel.set(name)
    if(this.dialog&&!this.dialog.open)this.dialog.showModal()
  }
  closePanel(){
    if(this.panel()==='excel'||this.panel()==='pegar')this.cancelImport()
    if(this.panel()==='notas'){this.pending=[];this.paste='';this.everyone=false}
    if(this.panel()==='puntos')this.editBonus('')
    this.design=undefined
    this.cleanup=undefined
    this.panel.set('')
    this.dialog?.close()
  }
  saveAppearance(){return this.run(async()=>{
    if(!/^#[0-9a-f]{6}$/i.test(this.appearance.color??''))throw Error('Usa un color hexadecimal de seis dígitos, por ejemplo #155EE7.')
    this.data.settings={...this.appearance}
    await this.persist()
    this.closePanel()
  })}
  readonly marks=['P','A','J','T'] as const
  readonly grade=grade
  readonly attendance=attendance
  readonly valid=valid
  readonly configured=configured
  readonly groupScore=groupScore
  readonly active=active
  private revision=-1
  private saved=''
  private initialChange:number|null=null
  private timer?:ReturnType<typeof setTimeout>
  folder:string|null=null
  termId=''
  courseId=''
  cutId=''
  page='Inicio'
  search=''
  year=new Date().getFullYear()
  half=1
  editingCourse=course()
  editingStudent=student()
  editingWeek=week()
  allPresent=false
  copied:Cut[]=[]
  useCopy=false
  list=''
  documents=''
  emails=''
  phones=''
  plan:Row[]=[]
  sheets:{name:string;rows:(string|null|undefined)[][]}[]=[]
  sheetIndex=0
  mapping=blankMapping()
  sheetColumns:{id:number;title:string}[]=[]
  mappingError=''
  get added(){return this.plan.filter(r=>r.action==='add').length}
  column=''
  paste=''
  everyone=false
  pending:{id:string;value:number|null;replace:boolean}[]=[]
  private readonly bonusId=signal('')
  get bonus(){return this.bonusId()}
  points=''
  draft:Record<string,string>={}
  report=''
  personal=''
  ready=false
  get term(){return this.data.terms.find(t=>t.id===this.termId)}
  get courses(){return this.data.courses.filter(c=>c.term===this.termId)}
  get selected(){return this.courses.find(c=>c.id===this.courseId)}
  get cut(){return this.selected?.cuts.find(c=>c.id===this.cutId)}
  order='entry'
  changeOrder(order:string){this.order=order;this.pending=[];this.periodIndex=undefined}
  get roster():Student[]{return sortedStudents(this.selected?.students??[],this.order)}
  get visible(){return this.roster.filter(s=>matches(s.name+' '+s.document,this.search))}
  private periodIndex?:ReturnType<typeof createEnrollmentSearch>
  private readonly injector=inject(Injector)
  private readonly rosterTable=viewChild<ElementRef<HTMLTableElement>>('rosterTable')
  destination?:{termId:string;courseId:string;studentId:string;query:string}
  get studentMatches(){
    if(!this.search.trim())return []
    this.periodIndex??=createEnrollmentSearch(this.courses,this.order)
    return this.periodIndex(this.search)
  }
  get changed(){return this.ready && this.saved!==JSON.stringify(this.data)}
  get columns():Item[]{return this.cut?.groups.filter(g=>!g.removed).flatMap(g=>!g.direct&&g.subs.length?g.subs.filter(x=>!x.removed):[g])??[]}
  get targets(){return bonusHierarchy(this.cut?.groups??[])}
  get accepted(){return this.mappingError?0:this.plan.filter(r=>r.action!=='skip').length}
  get replacements(){return this.pending.filter(r=>r.replace).length}
  get canEdit(){return this.ready && !this.busy()}
  async ngOnInit(){
    try{
      await getCurrentWindow().onCloseRequested(async event=>{
        if(typeof document!=='undefined' && document.activeElement instanceof HTMLElement)document.activeElement.blur()
        try{if(!await this.prepareClose())event.preventDefault()}
        catch{event.preventDefault();this.message.set('No se pudo completar el cierre. Revisa el guardado.')}
      })
    }catch{this.notice.set('No se pudo activar la protección de cierre. Reinicia SIGNA.')}
    await this.reload()
  }
  private sync(state:Snapshot){
    const data:Catalog=JSON.parse(state.body)
    if(!Array.isArray(data?.terms)||!Array.isArray(data.courses)||!data.settings)throw Error('No se pudo leer el catálogo. Revisa la copia local.')
    this.periodIndex=undefined
    this.data=data
    this.saved=JSON.stringify(this.data)
    this.revision=state.revision
    this.folder=state.folder
    this.ready=true
    if(!this.term) this.termId=this.data.terms[0]?.id??''
    if(!this.selected) this.courseId=this.courses[0]?.id??''
    if(this.openedId!==this.courseId){
      this.openedId=''
      if(this.academic)this.page='Mis Materias'
    }
    if(!this.cut) this.cutId=this.selected?.cuts[0]?.id??''
  }
  private async run(task:()=>Promise<void>,allowDiscard=false){
    if(this.busy()) return
    this.busy.set(true)
    this.message.set('')
    if((this.flight||this.editTimer||this.saveError())&&!await this.flushEdits()&&!allowDiscard){
      this.message.set(this.saveError())
      this.busy.set(false)
      return
    }
    const before=JSON.stringify(this.data), revision=this.revision
    const selection=[this.termId,this.courseId,this.cutId]
    try {await task()} catch(e) {
      if(this.revision===revision && JSON.stringify(this.data)!==before){
        this.data=JSON.parse(before)
        ;[this.termId,this.courseId,this.cutId]=selection
      }
      this.message.set(typeof e==='string'?e:e instanceof Error?e.message:'No se completó la operación.')
    }
    finally {this.busy.set(false)}
  }
  reload(){return this.run(async()=>{
    if(this.ready && this.changed && !await ask('¿Descartar cambios sin guardar y volver a leer?')) return
    const state=await invoke<Snapshot>('load')
    this.sync(state)
    this.resetDrafts()
    this.saveError.set('')
    this.message.set('')
    if(state.pending && this.initialChange===null)this.schedule()
  },true)}
  private resetDrafts(){
    this.cleanup=undefined
    this.periodIndex=undefined
    this.destination=undefined
    this.weekId='';this.matrix=false
    this.editingCutId='';this.cutName=''
    this.everyone=false;this.allPresent=false;this.useCopy=false
    this.search='';this.cancelImport();this.pending=[];this.column='';this.paste=''
    this.editingStudent=student();this.editingCourse=course();this.editingWeek=week()
    this.editBonus('');this.personal='';this.report='';this.printTree=undefined;this.inspected=undefined
  }
  private tableContext?:{page:string;course:string;cut:string;week:string;matrix:boolean;search:string}
  get returnPage(){return this.tableContext?.page??'Notas'}
  manage(target:'Estudiantes'|'Cortes'){
    const context={page:this.page,course:this.courseId,cut:this.cutId,week:this.currentWeek?.id??'',matrix:this.matrix,search:this.search}
    this.go(target)
    this.tableContext=context
  }
  returnToTable(){
    const previous=this.tableContext
    if(!previous||previous.course!==this.courseId){this.go('Notas');return}
    this.go(previous.page)
    this.search=previous.search
    if(this.cutId===previous.cut){
      this.weekId=previous.week
      this.matrix=previous.matrix
    }
  }
  go(page:string){
    const returnQuery=page==='Mis Materias'&&this.destination?.termId===this.termId
      ?this.destination.query:''
    this.tableContext=undefined
    this.resetDrafts()
    this.search=returnQuery
    this.message.set('')
    this.page=page
  }
  chooseTerm(id:string){
    const query=this.page==='Mis Materias'?this.search:''
    this.termId=id
    this.openedId=''
    this.courseId=this.courses[0]?.id??''
    this.cutId=this.selected?.cuts[0]?.id??''
    this.go(this.page==='Inicio'?'Inicio':'Mis Materias')
    this.search=query
  }
  openCourse(id:string){
    this.courseId=id
    this.openedId=this.selected?.id??''
    this.cutId=this.selected?.cuts[0]?.id??''
    this.collapsed=false
    this.go(this.selected?'Notas':'Mis Materias')
  }
  openEnrollment(courseId:string,studentId:string){
    const course=this.courses.find(c=>c.id===courseId)
    if(!course?.students.some(s=>s.id===studentId)){
      this.periodIndex=undefined
      this.message.set('Esta matrícula ya no está disponible en el período seleccionado.')
      return
    }
    const target={termId:this.termId,courseId,studentId,query:this.search}
    this.openCourse(courseId)
    if(!this.cut)this.go('Estudiantes')
    this.destination=target
    afterNextRender(()=>{
      if(this.destination!==target)return
      const row=this.rosterTable()?.nativeElement.querySelector<HTMLElement>('tr.student-target')
      row?.focus({preventScroll:true})
      row?.scrollIntoView({block:'center',inline:'nearest'})
    },{injector:this.injector})
  }
  changeCut(id:string){this.cutId=id;this.resetDrafts()}
  // Las ediciones directas comparten una cola. Un acuse jamás sobrescribe teclas posteriores.
  readonly saving=signal(false)
  readonly saveError=signal('')
  private editTimer?:ReturnType<typeof setTimeout>
  private firstEdit?:number
  private flight?:Promise<boolean>
  private closing=false

  queueEdit(){
    clearTimeout(this.editTimer)
    this.saveError.set('')
    const now=Date.now()
    this.firstEdit??=now
    const delay=Math.max(0,Math.min(250,this.firstEdit+1000-now))
    this.editTimer=setTimeout(()=>this.flushEdits(),delay)
  }
  async flushEdits():Promise<boolean>{
    clearTimeout(this.editTimer)
    this.editTimer=undefined
    this.firstEdit=undefined
    if(this.flight){
      if(!await this.flight)return false
      return this.changed?this.flushEdits():true
    }
    if(!this.changed){this.saveError.set('');return true}
    this.saving.set(true)
    this.flight=this.drain()
    try{return await this.flight}
    finally{this.flight=undefined;this.saving.set(false)}
  }
  private async drain(){
    try{
      while(this.changed)await this.persist(false)
      this.saveError.set('')
      return true
    }catch(e){
      this.saveError.set(typeof e==='string'?e:e instanceof Error?e.message:'No se pudo guardar en este equipo.')
      return false
    }
  }
  private async persist(reload=true){
    if(!this.ready)throw Error('Abre el catálogo primero.')
    if(!this.changed)return
    const body=JSON.stringify(this.data)
    const result=await invoke<Snapshot>('save',{revision:this.revision,body,scores:audit(this.data),risks:auditRisks(this.data)})
    if(reload)this.sync(result)
    else{
      this.revision=result.revision
      this.saved=body
      this.folder=result.folder
    }
    this.schedule()
  }
  save(){return this.flushEdits()}
  private schedule(){
    if(!this.folder){this.notice.set('Elige una carpeta en Respaldos para activar las copias.');return}
    const now=Date.now()
    this.initialChange??=now
    this.planBackup(Math.max(0,(backupDue(this.initialChange,now)??now)-now))
  }
  private planBackup(delay:number){
    clearTimeout(this.timer)
    this.timer=setTimeout(()=>this.automatic(),delay)
  }
  private async automatic(){
    if(this.initialChange==null)return
    if(this.busy()||this.closing){this.planBackup(300);return}
    await this.flushBackup()
  }
  private backupFlight?:Promise<boolean>
  private async flushBackup():Promise<boolean>{
    if(this.backupFlight){
      if(!await this.backupFlight)return false
      return this.initialChange===null?true:this.flushBackup()
    }
    if(this.initialChange===null||!this.folder)return true
    clearTimeout(this.timer)
    const revision=this.revision
    this.backupFlight=(async()=>{
      try{
        const name=await invoke<string>('backup',{automatic:true})
        if(this.revision===revision)this.initialChange=null
        if(name)this.notice.set('Última copia automática guardada.')
        return true
      }catch{
        this.notice.set('Respaldo pendiente. Revisa la carpeta. Se reintentará en un minuto.')
        this.planBackup(60000)
        return false
      }
    })()
    try{return await this.backupFlight}
    finally{this.backupFlight=undefined}
  }
  async prepareClose(){
    if(this.closing||this.busy()){this.message.set('Hay una operación en curso. Vuelve a cerrar cuando termine.');return false}
    this.closing=true
    this.busy.set(true)
    try{
      if(!await this.flushEdits())return false
      if(await this.flushBackup())return true
      return await ask('Los datos quedaron guardados en este equipo, pero falló la copia automática. ¿Cerrar y reintentar la copia en el próximo inicio?')
    }finally{this.busy.set(false);this.closing=false}
  }
  storage(op:string){return this.run(async()=>{
    if(this.changed)throw Error('Hay cambios pendientes. Revisa el indicador de guardado.')
    if(this.backupFlight)await this.backupFlight
    if(op==='backup'){
      this.message.set('Copia guardada · '+await invoke<string>('backup',{automatic:false}))
      return
    }
    if(!['choose_folder','clear_local','restore'].includes(op)) return
    const result=await invoke<Snapshot>(op,{revision:this.revision})
    if(result.revision!==this.revision){
      clearTimeout(this.timer);this.initialChange=null;this.copied=[];this.resetDrafts()
    }
    this.sync(result)
    this.notice.set('')
    if(result.pending)this.schedule()
  })}
  update(){return this.run(async()=>{
    this.nextVersion.set('')
    if(this.changed)throw Error('Hay cambios pendientes. Revisa el indicador de guardado.')
    try {
      const result=await upgrade(await invoke<boolean>('updates_enabled'),check,async(version:string)=>{
        this.nextVersion.set(version)
        if(!await ask('¿Instalar SIGNA '+version+' y reiniciar?'))return false
        if(!await this.flushBackup())throw Error('Respaldo pendiente.')
        return true
      },relaunch)
      const messages:Record<string,string>={disabled:'Canal sin clave pública configurada.',current:'No hay una versión estable posterior.',cancelled:'Actualización cancelada.',installed:'Instalación iniciada.'}
      this.message.set(messages[result])
      }catch{
        this.message.set(this.nextVersion()
          ? 'No se pudo instalar la actualización. Revisa la red, el respaldo, la firma y los permisos.'
          : 'No se pudo consultar el canal estable. Comprueba la conexión o vuelve a intentarlo cuando haya una versión publicada.')
      }
  })}
  newTerm(){return this.run(async()=>{
    const item:Term={id:uid(),year:this.year,half:this.half}
    if(this.data.terms.some(t=>t.year===item.year&&t.half===item.half)) throw Error('El semestre ya existe.')
    this.data.terms.push(item)
    await this.persist()
    this.chooseTerm(item.id)
    this.go('Mis Materias')
    this.closePanel()
  })}
  removeTerm(){return this.run(async()=>{
    if(!await ask('¿Eliminar el semestre, sus materias, notas y asistencias?'))return
    this.data.courses=this.data.courses.filter(c=>c.term!==this.termId)
    this.data.terms=this.data.terms.filter(t=>t.id!==this.termId)
    await this.persist();this.resetDrafts()
  })}
  editCourse(c:Course){this.editingCourse=structuredClone(c);this.useCopy=false}
  copy(c:Course){this.copied=copyParameters(c.cuts);this.message.set('Parámetros disponibles hasta cerrar SIGNA.')}
  addCourse(){return this.run(async()=>{
    const form=this.editingCourse
    const existing=this.data.courses.find(c=>c.id===form.id)
    if(!form.code.trim()||!form.name.trim()||!form.school.trim())throw Error('Completa código, nombre y escuela.')
    for(const key of ['code','name','school','section'] as const)form[key]=(form[key]??'').trim().toLocaleUpperCase('es-CO')
    form.term||=this.termId
    if(existing) Object.assign(existing,{name:form.name,code:form.code,term:form.term,section:form.section,school:form.school})
    else{
      form.cuts=this.useCopy?copyParameters(this.copied):[30,30,40].map((w,i)=>newCut('Corte '+(i+1),w))
      this.data.courses.push(form)
    }
    this.termId=form.term;this.courseId=form.id
    await this.persist();this.editingCourse=course();this.useCopy=false
    this.search='';this.closePanel()
  })}
  removeCourse(c:Course){return this.run(async()=>{
    if(!await ask('¿Eliminar la materia y todos sus registros?'))return
    this.data.courses=this.data.courses.filter(x=>x.id!==c.id)
    await this.persist();this.resetDrafts()
  })}
  editStudent(s?:Student){
    this.showPhones=false
    this.editingStudent=s?{...s}:student()
  }
  get documentConflict(){
    const form=this.editingStudent
    const key=form.document.trim().toUpperCase()
    if(!key)return undefined
    return this.selected?.students.find(s=>s.id!==form.id && s.document.trim().toUpperCase()===key)
  }
  reviewRegisteredStudent(){return this.run(async()=>{
    const registered=this.documentConflict
    if(this.panel()!=='manual'||!registered)return
    if(!await ask('¿Descartar los datos que acabas de escribir y abrir la ficha registrada? La ficha guardada se conservará intacta.')){
      this.message.set('Este documento ya está registrado en esta materia.')
      return
    }
    this.editStudent(registered)
    this.panel.set('ficha')
  })}
  addStudent(){return this.run(async()=>{
    const c=this.selected!, form=this.editingStudent
    for(const key of ['name','document','email','phone'] as const) form[key]=form[key].trim()
    if(!form.name)throw Error('Escribe el nombre completo.')
    if(this.documentConflict)throw Error('Este documento ya está registrado en esta materia.')
    form.name=form.name.toLocaleUpperCase('es-CO')
    const existing=c.students.find(s=>s.id===form.id)
    if(existing) Object.assign(existing,form)
    else c.students.push({...form})
    await this.persist();this.editStudent();this.closePanel()
  })}
  removeStudent(s?:Student){
    const course=this.selected
    return this.run(async()=>{
      if(!course?.students.length||course!==this.selected)return
      const student=s?course.students.find(x=>x.id===s.id):undefined
      if(s&&!student)return
      if(course.cuts.some(cut=>cut.locked))throw Error('Desbloquea los cortes antes de eliminar registros.')
      const title=student?'¿Eliminar a '+student.name+'?':'¿Eliminar la lista completa de '+course.students.length+' estudiantes?'
      const scope=[course.name,course.code,course.section].filter(Boolean).join(' · ')
      const affected=student?'Se eliminará su ficha.':'Se eliminarán todas las fichas, incluso las que el filtro oculta.'
      const warning=title+'\n'+scope+'\n\n'+affected+' También se borrarán sus notas, bonificaciones y asistencias de todos los cortes, incluidos los registros retirados. Se conservarán los cortes, las actividades y las semanas. No se afectarán otras materias.'
      if(!await ask(warning)||course!==this.selected)return
      if(student)retireStudent(course,student.id)
      else{
        course.students=[]
        for(const cut of course.cuts){
          cut.grades={}
          cut.bonuses={}
          for(const week of cut.weeks)week.marks={}
        }
      }
      await this.persist()
      this.resetDrafts()
      this.closePanel()
    })
  }
  excel(input:HTMLInputElement){
    const file=input.files?.[0];input.value=''
    if(!file)return
    this.cancelImport()
    return this.run(async()=>{
      if(file.size>20*1024**2 || !/\.xlsx$/i.test(file.name))throw Error('Selecciona un XLSX de hasta 20 MB.')
      this.sheets=await readWorkbook(new Uint8Array(await file.arrayBuffer()))
      this.selectSheet(0)
    })
  }
  cancelImport(){
    this.documents='';this.emails='';this.phones='';this.showPhones=false
    this.sheets=[];this.sheetIndex=0;this.sheetColumns=[];this.plan=[];this.list=''
    this.mapping=blankMapping();this.mappingError=''
  }
  selectSheet(index:number){
    this.sheetIndex=index
    this.mapping=blankMapping()
    this.plan=[]
    this.mappingError=''
    const rows=this.sheets[index].rows
    try{ this.mapping=detectMapping(rows)??blankMapping() }
    catch{ this.mappingError='Hay encabezados ambiguos. Selecciona las columnas manualmente.' }
    const width=rows.reduce((max,row)=>Math.max(max,row.length),0)
    const header=rows[this.mapping.first-2]
    this.sheetColumns=Array.from({length:width},(_,id)=>{
      const label=header?.[id]?.trim().slice(0,48)
      return {id,title:columnLetter(id)+(label?' · '+label:'')}
    })
    if(!this.mappingError)this.remap()
  }
  private normalized(rows:Row[]){
    return rows.map(row=>row.action!=='add'?row:{
      ...row,student:{...row.student,name:row.student.name.trim().toLocaleUpperCase('es-CO')}
    })
  }
  remap(){
    this.plan=[];this.mappingError=''
    try{
      this.plan=this.normalized(preview(this.sheets[this.sheetIndex].rows,this.selected!.students,this.mapping) as Row[])
      if(!this.plan.length)this.mappingError='No se encontraron estudiantes con esta selección.'
    }catch(e){this.mappingError=e instanceof Error?e.message:'Revisa las columnas elegidas.'}
  }
  invalidatePaste(){this.mappingError='';this.plan=[]}
  pasteStudents(){
    const result=batchPreview(this.selected!.students,[this.list,this.documents,this.emails,this.phones])
    this.mappingError=result.error
    this.plan=this.normalized(result.rows as Row[])
  }
  importRows(){return this.run(async()=>{
    if(!this.accepted)return
    const c=this.selected!, prior=c.students
    c.students=accept(prior,this.normalized(this.plan))
    try {await this.persist()} catch(e){c.students=prior;throw e}
    this.cancelImport()
    this.search=''
    this.closePanel()
  })}
  cutName=''
  private editingCutId=''
  addCut(){
    const c=this.selected
    if(!c||this.busy())return
    const next=newCut('Corte '+(c.cuts.length+1),0)
    c.cuts.push(next)
    this.changeCut(next.id)
    this.queueEdit()
  }
  renameCut(){return this.run(async()=>{
    const k=this.cut, name=this.cutName.trim()
    if(!k||k.locked||k.id!==this.editingCutId||this.panel()!=='nombreCorte')return
    if(!name||name.length>240||/[\x00-\x1f\x7f]/.test(name))throw Error('Escribe un nombre de hasta 240 caracteres en una sola línea.')
    k.name=name
    await this.persist()
    this.closePanel()
  })}
  removeCut(){
    const course=this.selected, cut=this.cut
    return this.run(async()=>{
      if(!course||!cut||cut.locked||cut!==this.cut||course!==this.selected)return
      if(course.cuts.length<=1)throw Error('Conserva al menos un corte en la materia.')
      const index=course.cuts.indexOf(cut)
      if(!await ask('¿Eliminar «'+cut.name+'» de '+course.name+'?\n\nSe eliminarán sus actividades, subactividades, notas, bonificaciones y registros de asistencia. Los porcentajes de los otros cortes no se redistribuirán.'))return
      if(course!==this.selected||cut!==this.cut)return
      course.cuts.splice(index,1)
      course.cuts.forEach((item,i)=>{
        if(i>=index&&item.name==='Corte '+(i+2))item.name='Corte '+(i+1)
      })
      this.cutId=course.cuts[Math.min(index,course.cuts.length-1)].id
      await this.persist()
      this.resetDrafts()
    })
  }
  addGroup(){
    const groups=this.cut!.groups
    groups.push({id:uid(),name:'Actividad '+(groups.length+1),weight:groups.length?0:100,weighted:false,subs:[]})
  }
  addSub(g:Group){g.subs.push({id:uid(),name:'Trabajo '+(g.subs.length+1),weight:g.subs.length?0:100})}
  design?:ActivityDraft
  applyDesign(){return this.run(async()=>{
    const d=this.design,k=this.cut
    if(!d||!k||k.id!==d.cutId||k.locked)throw Error('El corte ya no admite estos cambios.')
    if(d.problem)throw Error(d.problem)
    k.groups=structuredClone(d.groups)
    k.attendanceWeight=d.attendanceWeight??0
    await this.persist()
    this.closePanel()
  })}
  cleanup?:{
    course:string;cut:string;revision:number;rows:ReturnType<typeof retiredRows>
    sections:{title:string;icon:string;rows:ReturnType<typeof retiredRows>}[]
  }
  get cleanupCount(){return this.cleanup?.rows.filter(r=>r.selected).length??0}
  toggleAllRetired(checked:boolean){
    if(this.busy())return
    for(const row of this.cleanup?.rows??[])row.selected=checked
  }
  reviewRetired(dialog?:HTMLDialogElement){return this.run(async()=>{
    const k=this.cut
    if(!k||k.locked||this.panel()||this.changed)return
    const rows=retiredRows(k)
    this.cleanup={course:this.courseId,cut:k.id,revision:this.revision,rows,sections:[
      {title:'Actividades y subactividades',icon:'file',rows:rows.filter(r=>!r.week)},
      {title:'Semanas de asistencia',icon:'calendar',rows:rows.filter(r=>r.week)}
    ]}
    if(dialog)this.dialog=dialog
    this.showPanel('limpieza')
  })}
  purgeRetired(){return this.run(async()=>{
    const plan=this.cleanup
    if(!plan||this.panel()!=='limpieza'||!this.cleanupCount||this.cut?.locked)return
    if(this.backupFlight)await this.backupFlight
    const {course,cut,revision,rows}=plan
    if(this.changed||this.revision!==revision||this.courseId!==course||this.cut?.id!==cut)
      throw Error('La selección cambió. Cierra la revisión y actualiza la materia.')
    const ids=(week:boolean)=>rows.filter(r=>r.selected&&r.week===week).map(r=>r.id)
    const result=await invoke<{snapshot:Snapshot;space_pending:boolean}|null>('purge_retired',{
      revision,request:{course,cut,items:ids(false),weeks:ids(true)}
    })
    if(!result)return
    this.sync(result.snapshot)
    this.schedule()
    this.closePanel()
    this.message.set(result.space_pending
      ?'Se eliminó la selección. La compactación del archivo quedó pendiente.'
      :'Se eliminaron los elementos seleccionados del corte.')
  })}
  toggleLock(){return this.run(async()=>{
    if(!this.cut)return
    this.cut.locked=!this.cut.locked
    await this.persist()
  })}
  weekId=''
  matrix=false
  rubric:{enabled:boolean;points:Record<string,number>}={enabled:false,points:{}}
  readonly markNames:Record<string,string>={P:'Presente',A:'Ausente',J:'Justificada',T:'Tarde','':'Pendiente'}
  readonly states=[...this.marks,'']
  markOf(w:Week,id:string){const m=w.marks[id];return this.states.includes(m)?m:''}
  get activeWeeks():Week[]{return this.cut?.weeks.filter(w=>!w.removed)??[]}
  get currentWeek(){const weeks=this.activeWeeks;return weeks.find(w=>w.id===this.weekId)??weeks.at(-1)}
  get summary(){return attendanceSummary(this.cut,this.selected!.students,this.currentWeek)}
  get isEditingWeek(){return this.cut?.weeks.some(w=>w.id===this.editingWeek.id)}
  get validRubric(){return this.marks.every(m=>{
    const n=this.rubric.points[m]
    return Number.isFinite(n)&&n>=0&&n<=5
  })}
  saveRubric(){return this.run(async()=>{
    const k=this.cut
    if(!k||k.locked)return
    if(!this.validRubric)throw Error('Completa los cuatro valores entre 0 y 5.')
    if(!this.rubric.enabled&&k.attendanceWeight)throw Error('En Actividades y porcentajes, asigna 0 % a Asistencia antes de desactivarla.')
    k.enabled=this.rubric.enabled
    k.points={...this.rubric.points}
    await this.persist()
    this.closePanel()
  })}
  async saveAndWeight(){
    const id=this.cutId
    if(this.busy()||!this.rubric.enabled||this.panel()!=='puntajes')return
    await this.saveRubric()
    if(!this.panel()&&this.cut?.enabled&&this.cut.id===id)this.openPanel('actividades')
  }
  setMark(id:string,mark:string,w=this.currentWeek){
    if(!w||w.removed||this.cut?.locked||this.busy()||!this.states.includes(mark)||
      !this.cut?.weeks.includes(w)||!this.selected?.students.some(s=>s.id===id))return
    if(mark)w.marks[id]=mark
    else delete w.marks[id]
    this.message.set('')
    this.queueEdit()
  }
  startWeek(){
    let n=1
    while(this.activeWeeks.some(w=>w.name==='Semana '+n))n++
    this.editingWeek={...week(),name:'Semana '+n}
    this.allPresent=false
  }
  addWeek(){return this.run(async()=>{
    const item=this.editingWeek, c=this.cut
    if(!c||c.locked)return
    const old=c.weeks.find(w=>w.id===item.id)
    if(!item.name.trim())throw Error('Escribe el título de la semana.')
    if(old){
      if(old.removed)return
      Object.assign(old,item,{marks:old.marks})
    }else{
      if(this.activeWeeks.length>=9)throw Error('Este corte ya tiene nueve semanas activas.')
      const entry=structuredClone(item)
      if(this.allPresent)for(const s of this.selected!.students)entry.marks[s.id]='P'
      c.weeks.push(entry)
    }
    await this.persist()
    this.weekId=item.id
    this.editingWeek=week();this.allPresent=false
    this.closePanel()
  })}
  editWeek(w:Week){this.editingWeek=structuredClone(w);this.allPresent=false}
  toggleWeek(id:string){return this.run(async()=>{
    const w=this.cut?.weeks.find(item=>item.id===id)
    if(!w||this.cut?.locked)return
    if(w.removed&&this.activeWeeks.length>=9)throw Error('Retira una semana para recuperar esta.')
    if(!w.removed&&!await ask('¿Retirar «'+w.name+'»? Podrás recuperar sus registros.'))return
    w.removed=!w.removed
    await this.persist()
    if(!w.removed)this.weekId=id
    if(this.editingWeek.id===id||!this.isEditingWeek)this.startWeek()
  })}
  note(id:string,key:string,field:HTMLInputElement,typing=false){
    if(!this.cut||this.cut.locked)return
    try{
      const value=valueOf(field.value)
      setScore(this.cut.grades,id,key,value)
      this.message.set('')
      this.queueEdit()
    }catch{
      if(!typing)field.value=String(this.cut.grades[id]?.[key]??'')
      this.message.set('Usa notas de 0,0 a 5,0.')
    }
  }
  previewGrades(){
    this.pending=[]
    try{this.pending=bulk(this.cut!,this.column,this.selected!.students.map(s=>s.id),this.visible.map(s=>s.id),this.paste,this.everyone)}
    catch(e){if(e instanceof Error)this.message.set(e.message)}
  }
  studentName(id:string){return this.selected!.students.find(s=>s.id===id)?.name}
  applyGrades(){return this.run(async()=>{
    if(this.replacements && !await ask('¿Reemplazar '+this.replacements+' notas ya diligenciadas?'))return
    for(const item of this.pending)setScore(this.cut!.grades,item.id,this.column,item.value)
    await this.persist();this.pending=[];this.paste='';this.closePanel()
  })}
  copyColumn(){return this.run(async()=>{
    await navigator.clipboard.writeText(this.visible.map(s=>this.cut!.grades[s.id]?.[this.column]??'').join('\n'))
    this.message.set('Columna copiada.')
  })}
  private canBonus(key:string){
    return !!key && !this.cut?.locked && !!findBonusTarget(this.targets,key)
  }
  private get bonusDirty(){
    return !!this.points.trim() || Object.entries(this.draft).some(([id,text])=>{
      try{return valueOf(text)!==(this.cut?.bonuses[id]?.[this.bonus]??null)}
      catch{return true}
    })
  }
  async chooseBonus(key:string){
    if(this.busy()||key===this.bonus||!this.canBonus(key))return
    if(this.bonus && this.bonusDirty){
      const previous=this.bonus
      if(!await ask('¿Descartar los puntos sin guardar y cambiar de selección?'))return
      if(this.busy()||previous!==this.bonus||!this.canBonus(key))return
    }
    this.message.set('')
    this.editBonus(key)
  }
  editBonus(key:string){
    this.bonusId.set(key)
    this.points=''
    this.draft=key?Object.fromEntries(this.selected!.students.map(s=>[s.id,String(this.cut!.bonuses[s.id]?.[key]??'')])):{}
  }
  allBonus(){for(const s of this.selected!.students)this.draft[s.id]=this.points}
  applyBonus(){return this.run(async()=>{
    if(!this.canBonus(this.bonus))throw Error('El corte está bloqueado o la selección ya no está disponible.')
    const changes=Object.entries(this.draft).map(([id,text])=>({id,value:valueOf(text)}))
    for(const {id,value} of changes)setScore(this.cut!.bonuses,id,this.bonus,value)
    await this.persist();this.editBonus('');this.closePanel()
  })}
  original(s:Student){
    const c=this.cut!, group=c.groups.find(g=>g.id===this.bonus)
    if(group?.subs.length && !group.direct) return groupScore(c,group,s.id,false)
    return c.grades[s.id]?.[this.bonus]??null
  }
  private previewBonus(original:number|null,points:string){
    try{
      const extra=valueOf(points)??0
      return {result:original===null?null:Math.min(5,original+extra),invalid:false}
    }catch{return {result:null,invalid:true}}
  }
  adjusted(s:Student){return this.previewBonus(this.original(s),this.draft[s.id]).result}
  get bonusRows():BonusRow[]{
    if(!this.bonus)return []
    return this.roster.map(s=>{
      const original=this.original(s), points=this.draft[s.id]??''
      const {result,invalid}=this.previewBonus(original,points)
      return {id:s.id,name:s.name,original:this.fmt(original),points,result:this.fmt(result),invalid}
    })
  }
  result(id:string){return finalGrade(this.selected!.cuts.map(c=>({...grade(c,id),weight:c.weight})))}
  absences(id:string){return this.selected!.cuts.reduce((n,c)=>n+attendance(c,id).absent,0)}
  stats(c:Course,cut:Cut){
    const rows=c.students.map(s=>grade(cut,s.id)), values=rows.map(r=>r.score??0)
    const complete=rows.filter(r=>r.complete).length
    return {complete,pending:rows.length-complete,average:rows.length?values.reduce((a,b)=>a+b,0)/rows.length:null,
      low:values.length?Math.min(...values):null,high:values.length?Math.max(...values):null}
  }
  fmt(n:number|null|undefined){return n==null?'—':n.toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2})}
  color(n:number|null){return !this.data.settings.scale||n==null?'inherit':n<3?'#ae223a':n<4?'#926000':n<4.6?'#087245':'#145cc2'}
  printTree?:ReturnType<typeof reportTree>
  print(mode:string,id=''){
    this.closePanel()
    this.report=mode;this.personal=id
    this.printTree=reportTree(mode,{...this.selected!,students:this.roster},this.cut,id,this.data.settings.teacher??'',this.term?this.term.year+'-'+this.term.half:'')
    if(window.document)mountReport(window.document,this.printTree)
    setTimeout(()=>window.print(),100)
  }
}
bootstrapApplication(App).catch(()=>{document.body.textContent='No se pudo abrir SIGNA.'})
