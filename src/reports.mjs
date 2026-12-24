import {active,attendance,bonusDetail,finalGrade,grade,groupScore} from './core.mjs'

// La misma estructura alimenta el WebView y las pruebas de impresión.
// Las etiquetas y los atributos son fijos. Los datos de la materia son nodos de texto.
const node=(tag,style,...parts)=>({
  tag,attrs:typeof style==='string'?(style?{class:style}:{}):style,
  children:parts.flat(Infinity).filter(part=>part!=null)
})
const cell=(...parts)=>node('td','',...parts)
const small=text=>node('small','',text)
const heading=(title,caption)=>node('th','',title,caption?small(caption):null)
const fmt=n=>n==null?'—':n.toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2})
const pct=n=>n==null?'—':fmt(n)+' %'
const weight=n=>n.toLocaleString('es-CO',{maximumFractionDigits:2})+' %'
const table=(style,headers,rows)=>node('table','sheet '+style,
  node('thead','',node('tr','',headers.map(h=>typeof h==='string'?heading(h):h))),
  node('tbody','',rows.map(row=>node('tr','',row))))
const labels={P:'Presente',A:'Ausente',J:'Justificada',T:'Tarde'}
const codes=Object.keys(labels)
const colors=['#007e72','#be3d57','#485aab','#b77916']
const state=(w,id)=>Object.hasOwn(labels,w.marks[id])?w.marks[id]:''
const date=w=>w.date?w.date.split('-').reverse().join('/'):'—'

function distribution(counts) {
  const n=codes.reduce((sum,m)=>sum+counts[m],0)
  let offset=0
  const arcs=codes.map((m,i)=>{
    if(!counts[m])return null
    const fraction=100*counts[m]/n
    const arc=node('circle',{cx:55,cy:55,r:43,fill:'none',stroke:colors[i],'stroke-width':18,
      pathLength:100,'stroke-dasharray':fraction+' '+(100-fraction),'stroke-dashoffset':-offset,transform:'rotate(-90 55 55)'})
    offset+=fraction
    return arc
  })
  const total=counts.P+counts.T+counts.A
  const present=counts.P+counts.T
  return node('div','attendance-graphic',
    node('svg',{viewBox:'0 0 110 110',role:'img','aria-label':'Distribución de asistencias'},
      node('circle',{cx:55,cy:55,r:43,fill:'none',stroke:'#e0e6eb','stroke-width':18}),arcs,
      node('text',{x:55,y:55,'text-anchor':'middle',fill:'#172d42','font-size':19,'font-weight':700},String(n)),
      node('text',{x:55,y:69,'text-anchor':'middle',fill:'#435366','font-size':9},'registros')),
    node('div','distribution',codes.map((m,i)=>node('div','distribution-row',
      node('svg',{viewBox:'0 0 12 12','aria-hidden':'true'},node('circle',{cx:6,cy:6,r:5,fill:colors[i]})),
      labels[m],node('strong','',String(counts[m])),small(n?pct(counts[m]*100/n):'—')))),
    node('div','attendance-rate',small('Asistencia del corte'),
      node('strong','',total?pct(present*100/total):'—'),small(total?present+' de '+total+' evaluables':'Sin clases evaluables')))
}

function attendanceReport(students,k,individual){
  const weeks=active(k.weeks)
  const counts={P:0,A:0,J:0,T:0}
  const rows=weeks.map((week,i)=>{
    const values={P:0,A:0,J:0,T:0}
    for(const s of students){
      const m=state(week,s.id)
      if(m){values[m]++;counts[m]++}
    }
    const total=values.P+values.A+values.T
    const left=students.length-total-values.J
    return [cell((i+1)+'. '+week.name),cell(date(week)),cell(week.kind),
      ...individual?[cell(labels[state(week,students[0].id)]??'Pendiente')]:
      [...codes.map(m=>cell(values[m])),cell(left),cell(total?pct(100*(values.P+values.T)/total):'—')]]
  })
  const columns=['Semana','Fecha','Tipo',...individual?['Estado']:['P','A','J','T','Pend.','Asistencia']]
  const parts=[
    distribution(counts),
    node('p','print-note','El gráfico distribuye las marcas registradas. La asistencia cuenta presentes y tardanzas sobre presentes, ausencias y tardanzas.'),
    node('h3','','Registro semanal'),
    weeks.length?table(individual?'individual':'weekly',columns,rows):node('p','print-note','No hay semanas activas en este corte.')
  ]
  if(!individual&&students.length){
    parts.push(node('h3','','Asistencia por estudiante'),
      table('roll-report',['Estudiante',...weeks.map((_,i)=>'S'+(i+1)),'Faltas','Asistencia'],
        students.map(s=>{
          const a=attendance(k,s.id)
          return [cell(s.name),...weeks.map(w=>cell(state(w,s.id)||'—')),cell(a.absent),cell(pct(a.percent))]
        })),node('p','print-note','S indica el número de semana. La raya identifica los registros pendientes o sin porcentaje calculable.'))
  }
  return parts
}

function groupsOf(items,size){
  const groups=[]
  for(let i=0;i<items.length;i+=size)groups.push(items.slice(i,i+size))
  return groups.length?groups:[[]]
}
function gradeColumns(k){
  const columns=[]
  for(const group of active(k.groups)){
    const subs=group.direct?[]:active(group.subs)
    for(const item of subs){
      const fraction=group.weighted?item.weight:100/subs.length
      columns.push({header:heading(item.name,group.name+' · '+weight(fraction)+' interno'),item,sub:true})
    }
    columns.push({header:heading(group.name,(subs.length?'Promedio · ':'')+weight(group.weight)+' del corte'),item:group,sub:false})
  }
  if(k.enabled&&k.attendanceWeight>0)columns.push({header:heading('Asistencia',weight(k.attendanceWeight)+' del corte'),attendance:true})
  return columns
}
function gradeReport(course,cut,mode){
  const consolidated=mode==='final'
  const parts=[]
  if(mode==='detail')parts.push(node('p','print-note','Los vacíos aportan 0,0 solo a los cálculos. Los porcentajes internos distribuyen el peso de la actividad. Las bonificaciones se indican debajo del resultado.'))
  const fields=consolidated?course.cuts.map(item=>({item,header:heading(item.name,weight(item.weight))})):mode==='detail'?gradeColumns(cut):[]
  const groups=groupsOf(fields,5)
  for(const [index,columns] of groups.entries()){
    if(groups.length>1)parts.push(node('h3','','Bloque '+(index+1)+' de '+groups.length+' · '+course.name))
    const rows=course.students.map((s,num)=>{
      const scores=consolidated?course.cuts.map(k=>({...grade(k,s.id),weight:k.weight})):null
      const result=consolidated?finalGrade(scores).score:grade(cut,s.id).score
      return [cell(node('span','index',String(num+1).padStart(2,'0')),s.name),
        ...columns.map(({item,sub,attendance:isAttendance})=>{
          if(consolidated)return cell(fmt(grade(item,s.id).score))
          if(isAttendance)return cell(fmt(attendance(cut,s.id).score))
          const points=bonusDetail(cut,s.id,item)
          const score=sub||item.direct||!item.subs.length?cut.grades[s.id]?.[item.id]:groupScore(cut,item,s.id)
          return cell(fmt(points?points.result:score),points?small(fmt(points.original)+' + '+fmt(points.bonus)):null)
        }),
        node('td','result',fmt(result))]
    })
    parts.push(table(mode,['Estudiante',...columns.map(c=>c.header),'Definitiva'],rows))
  }
  return parts
}

export function reportTree(mode,course,cut,id,teacher,term){
  const titles={simple:'Notas del corte',detail:'Notas detalladas',final:'Nota consolidada',attendance:'Asistencia individual',attendanceAll:'Asistencia general'}
  const individual=mode==='attendance'
  const students=individual?course.students.filter(s=>s.id===id):course.students
  if(!titles[mode]||!students||individual&&!students.length)throw Error('Revisa el informe y el estudiante seleccionado.')
  const meta=[term,course.code,course.section&&'Grupo '+course.section,mode==='final'?null:cut.name,teacher].filter(Boolean)
  return node('div','print',
    node('div','paper-head',node('strong','','SIGNA'),node('span','',titles[mode])),
    node('h1','',course.name),node('p','paper-meta',meta.join('  ·  ')),
    individual?node('h2','',students[0].name):null,
    individual||mode==='attendanceAll'?attendanceReport(students,cut,individual):gradeReport(course,cut,mode))
}

export function mountReport(doc,tree){
  const create=(item,svg=false)=>{
    if(typeof item!=='object')return doc.createTextNode(String(item))
    const vector=svg||item.tag==='svg'
    const el=vector?doc.createElementNS('http://www.w3.org/2000/svg',item.tag):doc.createElement(item.tag)
    for(const [key,value] of Object.entries(item.attrs))el.setAttribute(key,String(value))
    for(const child of item.children)el.appendChild(create(child,vector))
    return el
  }
  doc.querySelector('body > .print')?.remove()
  const report=create(tree)
  doc.body.appendChild(report)
  doc.defaultView?.addEventListener('afterprint',()=>report.remove(),{once:true})
}
