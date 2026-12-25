// Genera una prueba web autónoma tras ng build. Solo catálogo ficticio y comandos simulados.
import {readFileSync,writeFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'

const groups=[
  {name:'Parcial',id:'p',direct:true,weight:25,subs:[]},
  {name:'Proyecto de investigación',id:'g',weighted:true,weight:40,subs:[
    {name:'Informe',id:'g1',weight:30},{name:'Sustentación',id:'g2',weight:70}]},
  {name:'Talleres',id:'t',weighted:false,weight:30,subs:[
    {name:'Informe',id:'t1',weight:0},{name:'Análisis de resultados y conclusiones del ejercicio práctico',id:'t2',weight:0}]}
]
const cut={id:'k',name:'Corte 1',weight:100,groups,locked:false,enabled:true,attendanceWeight:5,weeks:[],
  points:{P:5,A:0,J:5,T:3},grades:{s0:{p:4,t1:4.6,t2:3,g1:2}},bonuses:{}}
groups.push({id:'ret',removed:true,weight:0,weighted:false,name:'Actividad retirada con un nombre largo '.repeat(5),subs:[]})
cut.weeks.push({id:'ret',removed:true,name:'Sesión anterior',kind:'Clase',date:'',marks:{s0:'A'}})
const students=Array.from({length:20},(_,i)=>({id:'s'+i,document:'',phone:'',email:'',
  name:i===1?'ESTUDIANTE DE PRUEBA CON NOMBRE LARGO':'ESTUDIANTE DE PRUEBA '+(i+1)}))
const data={terms:[{id:'a',year:2026,half:1}],courses:[
  {id:'m',term:'a',code:'A',school:'Ejemplo',section:'1',name:'Materia de prueba',students,cuts:[cut]}
],settings:{color:'#8532BC'}}

async function exercise(){
  const wait=()=>new Promise(resolve=>setTimeout(resolve,100))
  const check=(ok,step)=>{if(!ok)throw Error(step)}
  const one=selector=>document.querySelector(selector)
  const click=async text=>{
    const button=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===text && b.getClientRects().length)
    check(button&&!button.disabled,text)
    button.click()
    await wait()
  }
  const choose=async index=>{
    const button=document.querySelectorAll('signa-bonus-editor .choice')[index]
    button.focus()
    button.click()
    await wait()
    check(button.getAttribute('aria-pressed')==='true','selección '+index)
  }
  try{
    await wait()
    await click('Mis Materias')
    await click('Abrir materia')
    await click('Corte')
    await click('Limpiar retirados')
    const purge=one('dialog .cleanup')
    check(purge.querySelectorAll('.cleanup-row').length===2,'retirados por tipo')
    check(purge.querySelector('.danger').disabled,'nada preseleccionado')
    one('.cleanup-row input').click()
    await wait()
    check(one('.cleanup-all input').indeterminate&&!purge.querySelector('.danger').disabled,'selección parcial')
    one('.cleanup-all input').click()
    await wait()
    check(purge.querySelectorAll('.cleanup-row input:checked').length===2,'selección total')
    check(purge.scrollWidth<=purge.clientWidth+1&&one('dialog').scrollWidth<=one('dialog').clientWidth+1,'ancho de limpieza')
    await click('Cancelar')
    await click('Asistencias')
    await click('Corte')
    await click('Limpiar retirados')
    check(!one('.cleanup-row input:checked'),'descartar selección al cancelar')
    one('.cleanup-all input').click()
    await wait()
    await click('Eliminar selección (2)')
    check(!one('dialog[open]')&&one('.tabs .current').textContent.trim()==='Asistencias','mantener vista tras limpieza')
    await click('Corte')
    await click('Limpiar retirados')
    check(one('.cleanup-empty')&&!one('.cleanup .danger'),'lista limpia sin acción destructiva')
    await click('Entendido')
    await click('Notas')
    await click('Calificaciones')
    const style=selector=>getComputedStyle(one(selector))
    const columns=selector=>style(selector).gridTemplateColumns.split(' ').length
    const menu=style('signa-action-group .options:not([hidden])').position
    await click('Actividades y porcentajes')
    const plan='signa-activity-editor .plan'
    check(style(plan).display==='grid'&&columns(plan)===2,'distribución de actividades, '+style(plan).display+'; menú '+menu+'; bloqueos '+window.blockedStyles)
    check(style('.allocation').backgroundImage.includes('gradient'),'tarjeta del corte')
    check(style('.rail').display==='flex'&&one('.attendance-fill').offsetWidth>0,'barra de asistencia')
    check(one('.attendance-share input').value==='5','peso de asistencia')
    check(columns('.methods')===3,'métodos')
    one('signa-activity-editor .entries .entry:nth-child(2)').click()
    await wait()
    check(columns('.parts.weighted')===4,'columnas ponderadas')
    check(one('dialog').scrollWidth<=one('dialog').clientWidth+1,'ancho de actividades')
    check(menu==='absolute','menú superpuesto')
    await click('Cancelar')
    await click('Calificaciones')
    await click('Bonificación')
    check(style('signa-bonus-editor .workspace').display==='grid','distribución de bonificaciones')
    check(one('dialog[open] .start'),'estado inicial')
    await choose(0)
    check(one('dialog .destination .tag').textContent==='Nota directa','directa')
    await choose(1)
    check(one('dialog .destination .tag').textContent==='Promedio ponderado','promedio')
    await choose(5)
    const route=one('#bonus-target').textContent
    check(route.includes('Talleres')&&route.includes('Informe'),'ruta')
    const input=one('dialog tbody input')
    input.focus()
    input.value='0,5'
    input.dispatchEvent(new Event('input',{bubbles:true}))
    await wait()
    check(one('dialog tbody strong').textContent==='5,00','resultado')
    one('dialog .main').click()
    await wait()
    check(one('#bonus-target').textContent===route&&input.value==='0,5','cancelación')
    const modal=one('dialog')
    check(modal.scrollWidth<=modal.clientWidth+1,'ancho del diálogo')
    check([...modal.querySelectorAll('.choice')].every(b=>b.scrollWidth<=b.clientWidth+1),'nombres largos')
    check(window.blockedStyles===0,'estilos bloqueados: '+window.blockedStyles)
    document.body.dataset.result='OK'
  }catch(e){document.body.dataset.result='Error en '+e.message}
}

const read=file=>readFileSync(file,'utf8')
const dist='dist/signa/browser/'
// Tauri sustituye el marcador en el documento y añade el mismo nonce a style-src.
const nonce=randomBytes(16).toString('base64')
const scripts=randomBytes(16).toString('base64')
const app=read(dist+'index.html').match(/<signa-app\b[^>]*>/i)?.[0]
if(!app)throw Error('No se encontró la raíz de Angular')
const root=app.replaceAll('__TAURI_STYLE_NONCE__',nonce)
const html=`<!doctype html><html lang="es"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${scripts}'; style-src 'self' 'unsafe-inline' 'nonce-${nonce}'">
<style nonce="${nonce}">${read(dist+'styles.css')}</style>
<body>${root}</signa-app>
<script nonce="${scripts}">
window.blockedStyles=0
document.addEventListener('securitypolicyviolation',event=>{
  if(event.effectiveDirective.startsWith('style-src'))window.blockedStyles++
})
</script>
<script type="module" nonce="${scripts}">
${read('node_modules/@tauri-apps/api/mocks.js')}
mockWindows('main')
mockIPC((cmd,args)=>{
  if(cmd==='purge_retired'){
    const r=args.request
    if(args.revision!==0||r.course!=='m'||r.cut!=='k'||r.items.join()!=='ret'||r.weeks.join()!=='ret')throw Error('Selección incorrecta')
    const updated=${JSON.stringify(data)}
    const k=updated.courses[0].cuts[0]
    k.groups=k.groups.filter(g=>!g.removed)
    k.weeks=[]
    return {snapshot:{body:JSON.stringify(updated),revision:1,folder:null,pending:true},space_pending:false}
  }
  if(cmd==='load')return {body:${JSON.stringify(JSON.stringify(data))},revision:0,folder:null}
  if(cmd==='plugin:dialog|message'||cmd==='updates_enabled')return false
  if(cmd==='plugin:event|listen')return 1
  throw Error('Comando inesperado '+cmd)
})
</script>
<script type="module" nonce="${scripts}">${read(dist+'main.js').replaceAll('</script','<\\/script')}</script>
<script type="module" nonce="${scripts}">(${exercise.toString()})()</script></body></html>`

writeFileSync('dist/bonus.local.html',html)

if(!root.toLowerCase().includes('ngcspnonce=')||!root.includes(nonce))throw Error('UI30A: falta el nonce de estilo en la raíz del build')
