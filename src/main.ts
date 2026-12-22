import {Component, signal, OnInit} from '@angular/core'
import {bootstrapApplication} from '@angular/platform-browser'
import {FormsModule} from '@angular/forms'
import {invoke} from '@tauri-apps/api/core'
import {confirm} from '@tauri-apps/plugin-dialog'
import {check} from '@tauri-apps/plugin-updater'
import {relaunch} from '@tauri-apps/plugin-process'
import {readExcel,preview,accept} from './excel.mjs'
import {active,audit,attendance,backupDue,bulk,copyParameters,finalGrade,grade,groupScore,retireStudent,valid,valueOf} from './core.mjs'
import {upgrade} from './update.mjs'
import type {Catalog,Course,Cut,Group,Item,Row,Snapshot,Student,Term,Week} from './models'

const uid=()=>crypto.randomUUID()
const student=():Student=>({id:uid(),name:'',document:'',phone:'',email:''})
const course=():Course=>({id:uid(),name:'',term:'',code:'',section:'',school:'',students:[],cuts:[]})
const week=():Week=>({id:uid(),name:'',date:'',kind:'Clase',marks:{}})
const newCut=(name:string,weight:number):Cut=>({id:uid(),name,weight,locked:false,
  groups:[],grades:{},bonuses:{},weeks:[],enabled:false,points:{P:5,A:0,J:5,T:3}})
const matches=(value:string,q:string)=>value.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())
const ask=(message:string)=>confirm(message,{title:'SIGNA',kind:'warning'})

@Component({selector:'signa-app',standalone:true,imports:[FormsModule],templateUrl:'./app.html'})
export class App implements OnInit {
  data:Catalog={terms:[],courses:[],settings:{}}
  readonly busy=signal(false)
  readonly message=signal('Abriendo catálogo…')
  readonly notice=signal('')
  readonly pages=['Inicio','Estudiantes','Cortes','Notas','Nota consolidada','Asistencia','Asistencia consolidada','Ajustes']
  readonly marks=['P','A','J','T']
  readonly grade=grade
  readonly attendance=attendance
  readonly valid=valid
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
  plan:Row[]=[]
  column=''
  paste=''
  everyone=false
  pending:{id:string;value:number|null;replace:boolean}[]=[]
  bonus=''
  points=''
  draft:Record<string,string>={}
  report=''
  personal=''
  ready=false
  get term(){return this.data.terms.find(t=>t.id===this.termId)}
  get courses(){return this.data.courses.filter(c=>c.term===this.termId)}
  get selected(){return this.courses.find(c=>c.id===this.courseId)}
  get cut(){return this.selected?.cuts.find(c=>c.id===this.cutId)}
  get visible(){return this.selected?.students.filter(s=>matches(s.name+' '+s.document,this.search))??[]}
  get filtered(){return this.courses.filter(c=>!this.search||c.students.some(s=>matches(s.name,this.search)))}
  get changed(){return this.saved!==JSON.stringify(this.data)}
  get columns():Item[]{return this.cut?.groups.filter(g=>!g.removed).flatMap(g=>g.subs.length?g.subs.filter(x=>!x.removed):[g])??[]}
  get targets():Item[]{return this.cut?.groups.filter(g=>!g.removed).flatMap(g=>[g,...g.subs.filter(x=>!x.removed)])??[]}
  get accepted(){return this.plan.filter(r=>r.action!=='skip').length}
  get replacements(){return this.pending.filter(r=>r.replace).length}
  get canEdit(){return this.ready && !this.busy()}
  ngOnInit(){void this.reload()}
  private sync(state:Snapshot){
    this.data=JSON.parse(state.body)
    this.saved=JSON.stringify(this.data)
    this.revision=state.revision
    this.folder=state.folder
    this.ready=true
    if(!this.term) this.termId=this.data.terms[0]?.id??''
    if(!this.selected) this.courseId=this.courses[0]?.id??''
    if(!this.cut) this.cutId=this.selected?.cuts[0]?.id??''
  }
  private async run(task:()=>Promise<void>){
    if(this.busy()) return
    this.busy.set(true)
    this.message.set('')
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
    this.sync(await invoke<Snapshot>('load'))
    this.resetDrafts()
    this.message.set('Catálogo actualizado.')
  })}
  private resetDrafts(){
    this.search='';this.list='';this.plan=[];this.pending=[];this.column='';this.paste=''
    this.editingStudent=student();this.editingCourse=course();this.editingWeek=week()
    this.draft={};this.bonus='';this.points='';this.personal='';this.report=''
  }
  go(page:string){this.resetDrafts();this.page=page}
  chooseTerm(id:string){this.termId=id;this.openCourse(this.courses[0]?.id??'');this.go('Inicio')}
  openCourse(id:string){this.courseId=id;this.cutId=this.selected?.cuts[0]?.id??'';this.go('Estudiantes')}
  changeCut(id:string){this.cutId=id;this.resetDrafts()}
  private async persist(){
    if(!this.ready) throw Error('Abre el catálogo primero.')
    if(!this.changed) return
    const result=await invoke<Snapshot>('save',{revision:this.revision,body:JSON.stringify(this.data),scores:audit(this.data)})
    this.sync(result)
    this.message.set('Cambios guardados.')
    this.schedule()
  }
  save(){return this.run(()=>this.persist())}
  private schedule(){
    if(!this.folder){this.notice.set('Elige una carpeta en Ajustes para activar las copias.');return}
    const now=Date.now()
    this.initialChange??=now
    const due=backupDue(this.initialChange,now)??now
    clearTimeout(this.timer)
    this.timer=setTimeout(()=>this.automatic(),Math.max(0,due-now))
  }
  private automatic(){
    if(this.initialChange==null)return
    if(this.busy()){this.timer=setTimeout(()=>this.automatic(),500);return}
    void this.run(async()=>{
      await invoke('backup',{automatic:true})
      this.initialChange=null
      this.notice.set('Última copia automática guardada.')
    })
  }
  storage(op:string){return this.run(async()=>{
    if(this.changed) throw Error('Guarda o descarta los cambios antes de continuar.')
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
  })}
  update(){return this.run(async()=>{
    if(this.changed) throw Error('Guarda los cambios antes de actualizar.')
    try {
      const result=await upgrade(await invoke<boolean>('updates_enabled'),check,async(version:string)=>{
        if(!await ask('¿Instalar SIGNA '+version+' y reiniciar?'))return false
        if(this.initialChange!==null){
          await invoke('backup',{automatic:true})
          clearTimeout(this.timer);this.initialChange=null
        }
        return true
      },relaunch)
      const messages:Record<string,string>={disabled:'Canal sin clave pública configurada.',current:'No hay una versión estable posterior.',cancelled:'Actualización cancelada.',installed:'Instalación iniciada.'}
      this.message.set(messages[result])
    }catch{this.message.set('No se pudo actualizar. Revisa la red, el respaldo, la firma y los permisos antes de reintentar.')}
  })}
  newTerm(){return this.run(async()=>{
    const item:Term={id:uid(),year:this.year,half:this.half}
    if(this.data.terms.some(t=>t.year===item.year&&t.half===item.half)) throw Error('El semestre ya existe.')
    this.data.terms.push(item);this.chooseTerm(item.id);await this.persist()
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
    form.name=form.name.trim().toLocaleUpperCase()
    form.term||=this.termId
    if(existing) Object.assign(existing,{name:form.name,code:form.code,term:form.term,section:form.section,school:form.school})
    else{
      form.cuts=this.useCopy?copyParameters(this.copied):[30,30,40].map((w,i)=>newCut('Corte '+(i+1),w))
      this.data.courses.push(form)
    }
    this.termId=form.term;this.courseId=form.id
    await this.persist();this.editingCourse=course();this.useCopy=false
  })}
  removeCourse(c:Course){return this.run(async()=>{
    if(!await ask('¿Eliminar la materia y todos sus registros?'))return
    this.data.courses=this.data.courses.filter(x=>x.id!==c.id)
    await this.persist();this.resetDrafts()
  })}
  editStudent(s?:Student){this.editingStudent=s?{...s}:student()}
  addStudent(){return this.run(async()=>{
    const c=this.selected!, form=this.editingStudent
    for(const key of ['name','document','email','phone'] as const) form[key]=form[key].trim()
    if(!form.name)throw Error('Escribe el nombre completo.')
    const existing=c.students.find(s=>s.id===form.id)
    if(existing) Object.assign(existing,form)
    else c.students.push({...form})
    await this.persist();this.editStudent()
  })}
  removeStudent(s?:Student){return this.run(async()=>{
    const c=this.selected!
    if(c.cuts.some(cut=>cut.locked))throw Error('Desbloquea los cortes antes de eliminar registros.')
    if(!await ask('¿Eliminar '+(s?s.name:'toda la lista')+' y todas sus notas y asistencias, incluso retiradas?')) return
    for(const item of s?[s]:[...c.students]) retireStudent(c,item.id)
    await this.persist();this.resetDrafts()
  })}
  excel(input:HTMLInputElement){
    const file=input.files?.[0];input.value='';this.plan=[]
    if(!file)return
    return this.run(async()=>{
      if(file.size>20*1024**2 || !/\.xlsx$/i.test(file.name))throw Error('Selecciona un XLSX de hasta 20 MB.')
      const rows=await readExcel(new Uint8Array(await file.arrayBuffer()))
      this.plan=preview(rows,this.selected!.students) as Row[]
      if(!this.plan.length) this.message.set('No se encontraron alumnos.')
    })
  }
  pasteStudents(){
    this.plan=this.list.split(/\r?\n/).map((name,i)=>({row:i+1,student:{...student(),name:name.trim()},
      action:name.trim()&&name.trim().length<=240?'add':'skip',reason:name.trim()&&name.trim().length<=240?'':'Nombre inválido'}))
  }
  importRows(){return this.run(async()=>{
    const c=this.selected!, prior=c.students
    c.students=accept(prior,this.plan)
    try {await this.persist()} catch(e){c.students=prior;throw e}
    this.plan=[];this.list=''
  })}
  addCut(){const c=this.selected!;const next=newCut('Corte '+(c.cuts.length+1),0);c.cuts.push(next);this.changeCut(next.id)}
  removeCut(){return this.run(async()=>{
    if(this.cut?.locked||!await ask('¿Eliminar el corte y todos sus registros?'))return
    const c=this.selected!
    c.cuts=c.cuts.filter(x=>x.id!==this.cutId)
    await this.persist();this.resetDrafts()
  })}
  addGroup(){
    const groups=this.cut!.groups
    groups.push({id:uid(),name:'Actividad '+(groups.length+1),weight:groups.length?0:100,weighted:false,subs:[]})
  }
  addSub(g:Group){g.subs.push({id:uid(),name:'Trabajo '+(g.subs.length+1),weight:g.subs.length?0:100})}
  addWeek(){return this.run(async()=>{
    const item=this.editingWeek, c=this.cut!
    const old=c.weeks.find(w=>w.id===item.id)
    if(!item.name.trim()) throw Error('Escribe el título de la semana.')
    if(old) Object.assign(old,item,{marks:old.marks})
    else{
      if(this.allPresent) for(const s of this.selected!.students)item.marks[s.id]='P'
      c.weeks.push(item)
    }
    await this.persist();this.editingWeek=week();this.allPresent=false
  })}
  editWeek(w:Week){this.editingWeek=structuredClone(w)}
  note(id:string,key:string,field:HTMLInputElement){
    try{
      const row=this.cut!.grades[id]??={}
      const value=valueOf(field.value)
      if(value==null)delete row[key]
      else row[key]=value
      this.message.set('')
    }catch{field.value=String(this.cut!.grades[id]?.[key]??'');this.message.set('Usa notas de 0,0 a 5,0.')}
  }
  previewGrades(){
    this.pending=[]
    try{this.pending=bulk(this.cut!,this.column,this.selected!.students.map(s=>s.id),this.visible.map(s=>s.id),this.paste,this.everyone)}
    catch(e){if(e instanceof Error)this.message.set(e.message)}
  }
  studentName(id:string){return this.selected!.students.find(s=>s.id===id)?.name}
  applyGrades(){return this.run(async()=>{
    if(this.replacements && !await ask('¿Reemplazar '+this.replacements+' notas ya diligenciadas?'))return
    for(const item of this.pending){
      const row=this.cut!.grades[item.id]??={}
      if(item.value==null) delete row[this.column]
      else row[this.column]=item.value
    }
    await this.persist();this.pending=[];this.paste=''
  })}
  copyColumn(){return this.run(async()=>{
    await navigator.clipboard.writeText(this.visible.map(s=>this.cut!.grades[s.id]?.[this.column]??'').join('\n'))
    this.message.set('Columna copiada.')
  })}
  editBonus(key:string){
    this.bonus=key;this.points=''
    this.draft=Object.fromEntries(this.selected!.students.map(s=>[s.id,String(this.cut!.bonuses[s.id]?.[key]??'')]))
  }
  allBonus(){for(const s of this.selected!.students)this.draft[s.id]=this.points}
  applyBonus(){return this.run(async()=>{
    const changes=Object.entries(this.draft).map(([id,text])=>({id,value:valueOf(text)}))
    for(const {id,value} of changes){
      const row=this.cut!.bonuses[id]??={}
      if(value===null)delete row[this.bonus]
      else row[this.bonus]=value
    }
    await this.persist();this.editBonus('')
  })}
  original(s:Student){
    const c=this.cut!, group=c.groups.find(g=>g.id===this.bonus)
    if(group?.subs.length) return groupScore({...c,bonuses:{[s.id]:{...c.bonuses[s.id],[this.bonus]:0}}},group,s.id)
    return c.grades[s.id]?.[this.bonus]??null
  }
  adjusted(s:Student){
    try{const original=this.original(s);return original===null?null:Math.min(5,original+(valueOf(this.draft[s.id])??0))}
    catch{return null}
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
  print(mode:string,id=''){
    this.report=mode;this.personal=id
    setTimeout(()=>window.print(),100)
  }
}
bootstrapApplication(App).catch(()=>{document.body.textContent='No se pudo abrir SIGNA.'})
