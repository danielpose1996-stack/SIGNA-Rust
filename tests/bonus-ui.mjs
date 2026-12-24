// Genera una prueba web autónoma tras ng build. Solo catálogo ficticio y comandos simulados.
import {readFileSync,writeFileSync} from 'node:fs'

const groups=[
  {name:'Parcial',id:'p',direct:true,weight:30,subs:[]},
  {name:'Proyecto de investigación',id:'g',weighted:true,weight:40,subs:[
    {name:'Informe',id:'g1',weight:30},{name:'Sustentación',id:'g2',weight:70}]},
  {name:'Talleres',id:'t',weighted:false,weight:30,subs:[
    {name:'Informe',id:'t1',weight:0},{name:'Análisis de resultados y conclusiones del ejercicio práctico',id:'t2',weight:0}]}
]
const cut={id:'k',name:'Corte 1',weight:100,groups,locked:false,enabled:false,weeks:[],
  points:{P:5,A:0,J:5,T:3},grades:{s0:{p:4,t1:4.6,t2:3,g1:2}},bonuses:{}}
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
    await click('Calificaciones')
    await click('Bonificación')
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
    document.body.dataset.result='OK'
  }catch(e){document.body.dataset.result='Error en '+e.message}
}

const read=file=>readFileSync(file,'utf8')
const dist='dist/signa/browser/'
const html=`<!doctype html><html lang="es"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<style>${read(dist+'styles.css')}</style>
<body><signa-app></signa-app>
<script type="module">
${read('node_modules/@tauri-apps/api/mocks.js')}
mockWindows('main')
mockIPC(cmd=>{
  if(cmd==='load')return {body:${JSON.stringify(JSON.stringify(data))},revision:0,folder:null}
  if(cmd==='plugin:dialog|message'||cmd==='updates_enabled')return false
  if(cmd==='plugin:event|listen')return 1
  throw Error('Comando inesperado '+cmd)
})
</script>
<script type="module">${read(dist+'main.js').replaceAll('</script','<\\/script')}</script>
<script type="module">(${exercise.toString()})()</script></body></html>`

writeFileSync('dist/bonus.local.html',html)
