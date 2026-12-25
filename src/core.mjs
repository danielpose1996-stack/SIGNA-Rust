export const active=items=>items.filter(x=>!x.removed)
const round=n=>Math.round((n+1e-10)*100)/100
export const valid=items=>items.length>0 && items.every(x=>Number.isFinite(x.weight)&&x.weight>=0&&x.weight<=100) &&
  Math.abs(items.reduce((sum,x)=>sum+x.weight,0)-100)<1e-8
export function valueOf(text) {
  const clean=String(text??'').trim().replace(',','.')
  if(!clean) return null
  if(!/^\d+(\.\d+)?$/.test(clean)||Number(clean)>5) throw Error('La nota debe estar entre 0,0 y 5,0.')
  return Number(clean)
}
export function groupScore(cut,group,id,includeBonus=true) {
  const grades=cut.grades[id]??{}, bonuses=cut.bonuses[id]??{}
  const subs=group.direct?[]:active(group.subs)
  if(!group.direct && group.subs.length && (!subs.length || (group.weighted && !valid(subs)))) return null
  const original=subs.length?subs.reduce((sum,x)=>{
    const score=grades[x.id]==null?0:Math.min(5,grades[x.id]+(bonuses[x.id]??0))
    return sum+score*(group.weighted?x.weight/100:1/subs.length)
  },0):grades[group.id]??0
  return Math.min(5,original+(includeBonus?bonuses[group.id]??0:0))
}
function validDistribution(groups,weight) {
  return valid(weight===0?groups:[...groups,{weight}])
}
export function configured(cut) {
  const weight=cut.attendanceWeight??0
  return (!weight||cut.enabled)&&validDistribution(active(cut.groups),weight)
}

// Iniciado sirve para el seguimiento. Completo sigue siendo la regla de la mínima oficial.
function progress(cut,id) {
  const groups=active(cut.groups)
  const weight=cut.attendanceWeight??0
  const invalid={score:null,complete:false,started:false}
  if((weight&&!cut.enabled)||!validDistribution(groups,weight))return invalid
  const mark=weight?attendance(cut,id).score:null
  let score=(mark??0)*weight/100, complete=!weight||mark!==null, started=mark!==null
  for(const group of groups) {
    const result=groupScore(cut,group,id)
    if(result==null) return invalid
    score+=result*group.weight/100
    for(const item of !group.direct&&group.subs.length?active(group.subs):[group]){
      if(cut.grades[id]?.[item.id]==null)complete=false
      else started=true
    }
  }
  return {score,complete,started}
}
export function grade(cut,id) {
  const {score,complete}=progress(cut,id)
  return {score,complete}
}
export function finalGrade(cuts) {
  if(!valid(cuts)) return {score:null,min:null,status:'Configurar porcentajes'}
  const sum=items=>items.reduce((a,c)=>a+(c.score??0)*c.weight/100,0)
  const done=cuts.filter(c=>c.complete)
  const score=round(sum(cuts)), earned=sum(done)
  if(!done.length) return {score,min:null,status:'Sin cortes completos'}
  if(done.length===cuts.length) return {score,min:score>=3?0:null,status:score>=3?'Aprobado':'Reprobado'}
  if(earned>=3-1e-10) return {score,min:0,status:'Aprobado asegurado'}
  const remaining=cuts.filter(c=>!c.complete).reduce((s,c)=>s+c.weight,0)
  if(!remaining) return {score,min:null,status:'No alcanzable'}
  const min=Math.ceil((3-earned)*10000/remaining-1e-9)/100
  return {score,min,status:min<=3?'Normal':min<=4?'Delicado':min<=5?'Crítico':'No alcanzable'}
}
export function attendance(cut,id) {
  const counts={P:0,T:0,A:0,J:0}
  let sum=0
  for(const w of active(cut.weeks)){
    const m=w.marks[id]
    if(Object.hasOwn(counts,m)) {counts[m]++;sum+=cut.points[m]}
  }
  const present=counts.P+counts.T, total=present+counts.A
  const percent=total?present*100/total:null
  const status=percent==null?'Sin registros':percent===100?'Excelente':percent>=75?'Bueno':percent>=50?'Regular':'Bajo'
  const scored=total+counts.J
  return {counts,present,total,percent,status,absent:counts.A,score:cut.enabled&&scored?sum/scored:null}
}
export function copyParameters(cuts) {
  return cuts.map(c=>({id:crypto.randomUUID(),name:c.name,weight:c.weight,locked:false,
    enabled:!!c.attendanceWeight,attendanceWeight:c.attendanceWeight??0,
    points:c.attendanceWeight?{...c.points}:{P:5,T:3,A:0,J:5},grades:{},bonuses:{},weeks:[],
    groups:active(c.groups).map(g=>({...g,id:crypto.randomUUID(),subs:active(g.subs).map(s=>({...s,id:crypto.randomUUID()}))}))}))
}
export function retireStudent(course,id) {
  course.students=course.students.filter(s=>s.id!==id)
  for(const cut of course.cuts) {
    delete cut.grades[id]
    delete cut.bonuses[id]
    for(const week of cut.weeks) delete week.marks[id]
  }
}
export function bulk(cut,target,all,visible,text,everyone) {
  if(cut.locked) throw Error('Corte bloqueado.')
  const ids=everyone?all:visible
  const lines=text.replace(/\r/g,'').split('\n')
  if(lines.length===ids.length+1 && lines.at(-1)==='') lines.pop()
  if(lines.length!==(everyone?1:ids.length)) throw Error('Revisa el número de filas.')
  return ids.map((id,i)=>({id,value:valueOf(lines[everyone?0:i]),replace:cut.grades[id]?.[target]!=null}))
}
export function backupDue(first,last) {
  return first==null?null:Math.min(first+120000,last+30000)
}

export function audit(data) {
  const result=[]
  for(const c of data.courses) for(const s of c.students) {
    const scores=c.cuts.map(cut=>({...grade(cut,s.id),weight:cut.weight}))
    result.push(...scores.map(x=>x.score),finalGrade(scores).score)
  }
  return result
}

// La lista de actividades en edición no comparte referencias con el catálogo.
export class ActivityDraft {
  /** @type {number|null} */
  attendanceWeight=0
  /** @param {import('./models').Cut} cut */
  constructor(cut) {
    this.cutId=cut.id
    this.groups=structuredClone(cut.groups)
    this.attendanceEnabled=!!cut.enabled
    this.attendanceWeight=cut.attendanceWeight??0
    this.selected=this.live[0]?.id??''
  }
  get live(){return this.groups.filter(g=>!g.removed)}
  get retired(){return this.groups.filter(g=>g.removed)}
  get current(){return this.live.find(g=>g.id===this.selected)}
  get mode(){
    const g=this.current
    return !g || g.direct || !g.subs.length?'direct':g.weighted?'weighted':'equal'
  }
  get total(){return Math.round(this.live.reduce((n,g)=>n+(g.weight||0),this.attendanceWeight??0)*1e8)/1e8}
  get remaining(){return Math.round((100-this.total)*1e8)/1e8}
  get problem(){
    const missing=item=>!item.name.trim()||item.name.trim().length>240
    const invalid=item=>missing(item)||!Number.isFinite(item.weight)||item.weight<0||item.weight>100
    if(this.retired.some(g=>invalid(g)||g.subs.some(invalid)))return 'Recupera la actividad retirada para corregir su nombre o porcentaje.'
    if(this.live.some(missing))return 'Completa el nombre de cada actividad.'
    const weight=this.attendanceWeight
    if(weight===null||!Number.isFinite(weight)||weight<0||weight>100)return 'El peso de asistencia debe estar entre 0 y 100 %.'
    if(weight&&!this.attendanceEnabled)return 'Activa la nota de asistencia para asignarle un peso.'
    if((this.live.length||weight)&&!validDistribution(this.live,weight))return 'Ajusta los porcentajes del corte hasta completar el 100 %.'
    for(const group of this.live){
      if(group.subs.some(s=>s.removed&&invalid(s)))return 'Recupera el trabajo retirado de '+group.name+' para corregir sus datos.'
      if(group.subs.some(s=>!s.removed&&invalid(s)))return 'Revisa los nombres y porcentajes internos de '+group.name+'.'
      if(group.direct || !group.subs.length)continue
      const parts=active(group.subs)
      if(!parts.length)return group.name+' necesita al menos una subactividad o una nota directa.'
      if(group.weighted && !valid(parts))return 'Los porcentajes internos de '+group.name+' deben sumar 100 %.'
    }
    return ''
  }
  add(name=''){
    const group={id:crypto.randomUUID(),name:name||'Actividad '+(this.groups.length+1),
      weight:Math.max(0,this.remaining),weighted:false,subs:[]}
    this.groups.push(group)
    this.selected=group.id
  }
  setMode(mode){
    const g=this.current
    if(!g)return
    g.direct=mode==='direct'
    if(!g.direct){
      g.weighted=mode==='weighted'
      if(!g.subs.length)this.addPart()
    }
  }
  addPart(){
    const g=this.current
    if(!g)return
    const left=100-active(g.subs).reduce((n,s)=>n+s.weight,0)
    g.subs.push({id:crypto.randomUUID(),name:'Trabajo '+(g.subs.length+1),weight:Math.max(0,round(left))})
  }
  impact(part){
    const g=this.current
    if(!g || g.direct || part.removed)return 0
    return round(g.weight*(g.weighted?part.weight/100:1/active(g.subs).length))
  }
  retire(group){
    group.removed=true
    if(this.selected===group.id)this.selected=this.live[0]?.id??''
  }
  restore(group){group.removed=false;this.selected=group.id}
}

export function attendanceSummary(cut,students,week){
  let present=0,total=0,absent=0,pending=0
  const marks={P:0,T:0,A:0,J:0}
  for(const {id} of students){
    const a=attendance(cut,id)
    present+=a.present
    total+=a.total
    absent+=a.absent
    const state=week?.marks[id]
    if(state && Object.hasOwn(marks,state))marks[state]++
    else if(week)pending++
  }
  return {present,total,absent,pending,marks,percent:total?present*100/total:null}
}

/**
 * @typedef {{ id:string, name:string, weight:number, kind:'Nota directa'|'Promedio simple'|'Promedio ponderado'|'Subactividad', parentName?:string, parentId?:string }} BonusTarget
 * @typedef {BonusTarget & { children: BonusTarget[] }} BonusActivity
 */
/** @param {import('./models').Group[]} groups @returns {BonusActivity[]} */
export function bonusHierarchy(groups) {
  return groups.filter(g=>!g.removed).map(group=>{
    const subs=group.direct?[]:group.subs.filter(s=>!s.removed)
    const direct=group.direct||!group.subs.length
    return {
      id:group.id, name:group.name, weight:group.weight,
      kind:direct?'Nota directa':group.weighted?'Promedio ponderado':'Promedio simple',
      children:subs.map(sub=>({
        id:sub.id, name:sub.name, kind:'Subactividad',
        parentId:group.id, parentName:group.name,
        weight:group.weighted?sub.weight:100/subs.length
      }))
    }
  })
}

/** @param {BonusActivity[]} activities @param {string} id @returns {BonusTarget|undefined} */
export function findBonusTarget(activities,id) {
  for(const group of activities){
    if(group.id===id)return group
    const child=group.children.find(item=>item.id===id)
    if(child)return child
  }
  return undefined
}

export function bonusDetail(cut,id,item) {
  const bonus=cut.bonuses[id]?.[item.id]
  if(!bonus)return null
  const original=!item.direct&&item.subs?.length?groupScore(cut,item,id,false):cut.grades[id]?.[item.id]??null
  return {original,bonus,result:original==null?null:Math.min(5,original+bonus)}
}

export function earlyRisk(cuts) {
  const [first,second,...later]=cuts
  if(!(first?.started??first?.complete)||later.some(c=>c.complete))return null
  const both=second?.started??second?.complete
  let score=first.score
  if(both){
    const weight=first.weight+second.weight
    if(!(weight>0))return null
    score=(first.score*first.weight+second.score*second.weight)/weight
  }
  const value=score+1e-10
  if(value>=(both?3:2))return null
  return {average:round(score),level:value<2?'Grave':value<2.5?'Crítico':'Delicado'}
}

export function warningFor(course,id){
  const cuts=course.cuts.map(k=>({...progress(k,id),weight:k.weight}))
  const risk=earlyRisk(cuts)
  return risk?{...risk,provisional:cuts.slice(0,2).some(c=>c.started&&!c.complete)}:null
}
export function auditRisks(data){
  return data.courses.flatMap(c=>c.students.map(s=>warningFor(c,s.id)?.average??null))
}
const names=new Intl.Collator('es-CO',{sensitivity:'base',numeric:true})
export function sortedStudents(students,order){
  if(order==='entry')return students
  return [...students].sort((a,b)=>names.compare(a.name,b.name)*(order==='desc'?-1:1))
}

const searchName=value=>value.normalize('NFD').replace(/\p{Mn}/gu,'').toLocaleUpperCase('es-CO')

/** @typedef {{courseId:string,studentId:string,name:string,code:string,section:string,position:number,studentName:string}} Enrollment */
/** @typedef {{key:number,name:string,courses:Enrollment[]}} PersonMatch */

// El índice solo vive durante la consulta. El documento sirve para agrupar,
// nunca para identificar una fila al navegar ni para mostrarla en resultados.
/** @param {import('./models').Course[]} courses */
export function createEnrollmentSearch(courses,order){
  /** @type {Array<{result:PersonMatch,aliases:Set<string>}>} */
  const people=[]
  const byDocument=new Map()
  for(const course of courses){
    const roster=sortedStudents(course.students,order)
    roster.forEach((student,index)=>{
      const key=student.document.trim().toUpperCase()
      let person=byDocument.get(key)
      if(!person){
        person={result:{key:people.length,name:student.name,courses:[]},aliases:new Set()}
        people.push(person)
        if(key)byDocument.set(key,person)
      }
      person.aliases.add(searchName(student.name))
      person.result.courses.push({
        courseId:course.id,studentId:student.id,studentName:student.name,
        name:course.name,code:course.code,section:course.section,position:index+1
      })
    })
  }
  people.sort((a,b)=>names.compare(a.result.name,b.result.name))
  for(const {result} of people){
    result.courses.sort((a,b)=>names.compare(a.name,b.name)||names.compare(a.section,b.section))
  }
  let lastQuery=''
  /** @type {PersonMatch[]} */
  let matches=[]
  return query=>{
    const normalized=searchName(query).trim()
    if(normalized!==lastQuery){
      lastQuery=normalized
      const terms=normalized.split(/\s+/)
      matches=[]
      if(normalized)for(const {result,aliases} of people){
        for(const alias of aliases){
          if(terms.every(word=>alias.includes(word))){
            matches.push(result)
            break
          }
        }
      }
    }
    return matches
  }
}

export function palette(hex) {
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
  const [r,g,b]=rgb,high=Math.max(...rgb),low=Math.min(...rgb),span=high-low
  const sector=high===r?(g-b):high===g?(b-r):(r-g)
  const hue=span?Math.round(60*(sector/span+(high===r?0:high===g?2:4))+360)%360:0
  const saturation=span?Math.round(100*span/(1-Math.abs(high+low-1))):0
  const tone=(factor,light)=>'hsl('+hue+' '+Math.round(saturation*factor)+'% '+light+'%)'
  const channels=rgb.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  const luminance=.2126*channels[0]+.7152*channels[1]+.0722*channels[2]
  return {
    '--accent':hex,'--ink':luminance>.179?'#000':'#fff',
    '--nav':tone(.55,15),'--nav-end':tone(.7,21),'--glow':tone(.62,29),
    '--highlight':tone(.85,81),'--nav-text':tone(.69,92),'--title':tone(.36,17),
    '--text':tone(.32,26),'--muted':tone(.22,38),'--deep':tone(.81,26),
    '--canvas':tone(.38,97),'--surface':tone(.35,98),'--soft':tone(.66,95),
    '--tint':tone(.64,90),'--line':tone(.28,87),'--edge':tone(.36,80),
    '--focus':tone(.92,41)
  }
}

// La vista previa está separada del catálogo. Un padre retirado es una única selección.
/** @param {import('./models').Cut} cut */
export function retiredRows(cut){
  function countById(scores){
    const counts=new Map()
    for(const row of Object.values(scores)){
      for(const id of Object.keys(row))counts.set(id,(counts.get(id)??0)+1)
    }
    return counts
  }
  const grades=countById(cut.grades),bonuses=countById(cut.bonuses)
  const quantity=(n,singular,plural)=>n+' '+(n===1?singular:plural)
  const rows=[]
  function addItem(item,source,children=[]){
    const keys=[item,...children]
    const sum=counts=>keys.reduce((n,key)=>n+(counts.get(key.id)??0),0)
    const detail=[source,quantity(sum(grades),'nota','notas'),quantity(sum(bonuses),'bonificación','bonificaciones')]
    rows.push({id:item.id,name:item.name,detail:detail.join(' · '),week:false,selected:false})
  }
  for(const group of cut.groups){
    if(group.removed){
      const parts=group.subs.length
      addItem(group,parts?'Incluye '+quantity(parts,'subactividad','subactividades'):'Actividad',group.subs)
    }else{
      for(const part of group.subs)if(part.removed)addItem(part,'Subactividad de '+group.name)
    }
  }
  for(const w of cut.weeks){
    if(!w.removed)continue
    const marks=Object.values(w.marks).filter(Boolean).length
    const detail=[w.kind,w.date?.split('-').reverse().join('/'),quantity(marks,'registro','registros')].filter(Boolean)
    rows.push({id:w.id,name:w.name,detail:detail.join(' · '),week:true,selected:false})
  }
  return rows
}
