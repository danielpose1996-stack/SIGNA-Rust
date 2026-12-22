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
export function groupScore(cut,group,id) {
  const grades=cut.grades[id]??{}, bonuses=cut.bonuses[id]??{}
  const subs=active(group.subs)
  if(group.subs.length && (!subs.length || (group.weighted && !valid(subs)))) return null
  const original=subs.length?subs.reduce((sum,x)=>{
    const score=grades[x.id]==null?0:Math.min(5,grades[x.id]+(bonuses[x.id]??0))
    return sum+score*(group.weighted?x.weight/100:1/subs.length)
  },0):grades[group.id]??0
  return Math.min(5,original+(bonuses[group.id]??0))
}
export function grade(cut,id) {
  const groups=active(cut.groups)
  const invalid={score:null,complete:false}
  if(!valid(groups)) return invalid
  let score=0, complete=true
  for(const group of groups) {
    const result=groupScore(cut,group,id)
    if(result==null) return invalid
    score+=result*group.weight/100
    const missing=(group.subs.length?active(group.subs):[group]).some(x=>cut.grades[id]?.[x.id]==null)
    if(missing) complete=false
  }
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
  return cuts.map(c=>({id:crypto.randomUUID(),name:c.name,weight:c.weight,locked:false,enabled:false,
    points:{P:5,T:3,A:0,J:5},grades:{},bonuses:{},weeks:[],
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
