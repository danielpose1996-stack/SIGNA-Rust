import {zip} from './zip.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const cells=['NOMBRE COMPLETO','DOCUMENTO','PLAN','MAT','CONV','OBSERVACIÓN','CORREO','TELÉFONO']
const text=s=>'<si><t>'+s+'</t></si>'
let strings=cells.map(text), merges=[]
function cell(ref,value) {
  const v=value===''?'':'<v>'+(strings.push(text(value))-1)+'</v>'
  return '<c r="'+ref+'" t="s">'+v+'</c>'
}
let rows='<row r="1">'+cells.map((s,i)=>cell('ABCDEFGH'[i]+1,s)).join('')+'</row>'
for(let i=0;i<26;i++){
  const n=2+6*i
  rows+='<row r="'+n+'">'+cell('A'+n,'Ficción, Prueba '+i)+cell('B'+n,'00'+i)+cell('G'+n,'a'+i+'@example.invalid')+cell('H'+n,i===12?'':'01'+i)+'</row>'
  for (const col of 'ABCDEFGH') merges.push('<mergeCell ref="'+col+n+':'+col+(n+5)+'"/>')
}
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const file=zip({
  'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="urn:r"><sheets><sheet name="Sheet1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
  'xl/sharedStrings.xml':'<sst xmlns="'+ns+'">'+strings.join('')+'</sst>',
  'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ns+'"><sheetData>'+rows+'</sheetData><mergeCells>'+merges.join('')+'</mergeCells></worksheet>'
})
const source=name=>readFileSync('src/'+name+'.mjs','utf8')
const page=`<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>SIGNA · Prueba local</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f7f7;color:#163538;font:16px/1.5 system-ui,sans-serif}
header{background:#123437;color:white}header div,main{width:min(100% - 36px,1020px);margin:auto}
header div,.title,.values{display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:space-between}
header div{padding:17px 0}header strong{font-size:22px;letter-spacing:.07em}header span{color:#bbefe3}
h1{font-size:clamp(26px,4vw,36px);letter-spacing:-.04em;margin:30px 0 0}h2{font-size:20px;margin:0}
p{margin:5px 0 14px;color:#476568}section{margin:22px 0;padding:24px;border:1px solid #d5e4e2;background:white;border-radius:16px}
label{font-weight:600;flex:1;min-width:110px}input{display:block;border:1px solid #91b3ad;border-radius:7px;padding:9px;width:100%;margin-top:6px;background:#fbfdfc;font:inherit;color:#163538}
input:focus{outline:3px solid #40b89b}output{color:#0b6056;background:#dcf6ed;border-radius:10px;padding:14px 22px;font-weight:700;min-width:180px}
#result{font-size:25px}.scroll{max-height:395px;overflow:auto;margin-top:15px}table{width:100%;border-collapse:collapse;font-size:14px;text-align:left}
tr:nth-child(even){background:#f5f9f8}td,th{padding:10px;border-bottom:1px solid #e2eeeb;white-space:nowrap}th{position:sticky;top:0;background:#e1eeec}
#status{font-size:14px;font-weight:600;color:#10645b}small{color:#557273}#status[data-state="FAILED"]{color:#a92325}
</style></head>
<body><header><div><strong>SIGNA</strong><span>Datos ficticios · Prueba local</span></div></header>
<main><h1>Revisión académica</h1><p>Esta demostración usa la lógica del proyecto. No guarda cambios al cerrar.</p>
<section><h2>Nota consolidada</h2><p>Modifica una nota entre 0 y 5 o deja un corte vacío para ver la mínima requerida.</p>
<div class="values">
<label>Corte 1 · 30 %<input type="number" min="0" max="5" step="0.01" value="4"></label>
<label>Corte 2 · 30 %<input type="number" min="0" max="5" step="0.01" value="3"></label>
<label>Corte 3 · 40 %<input type="number" min="0" max="5" step="0.01" value="5"></label>
<output aria-live="polite"><small>Nota final</small><div id="result"></div><span id="risk"></span></output>
</div></section>
<section><div class="title"><h2>Lista de clase · UNIPAZ</h2><span role="status" id="status">Leyendo el ejemplo…</span></div>
<p>La muestra reproduce las celdas combinadas de Excel. Cada estudiante ocupa seis filas en el archivo de origen.</p>
<div class="scroll"><table><thead><tr><th>Fila</th><th>Nombre completo</th><th>Documento</th><th>Teléfono</th><th>Correo</th></tr></thead>
<tbody id="roster"></tbody></table></div></section></main>
<script type="module">
${source('excel')}
${source('core')}
const byId=id=>document.getElementById(id)
const fields=Array.from(document.querySelectorAll('input'))
const fmt=n=>n.toFixed(2).replace('.',',')
function updateScore(){
  if(fields.some(field=>!field.validity.valid)){
    byId('risk').textContent='Revisa las notas'
    byId('result').textContent='—'
    return
  }
  const result=finalGrade(fields.map((field,i)=>({weight:[30,30,40][i],score:valueOf(field.value),complete:field.value!==''})))
  byId('result').textContent=fmt(result.score)+' / 5,00'
  byId('risk').textContent=result.status+(result.min>0?' · Mínima '+fmt(result.min):'')
}
fields.forEach(field=>field.addEventListener('input',updateScore))
updateScore()
const statusLine=byId('status')
try{
  const bytes=Uint8Array.from(atob("${file.toString('base64')}"),c=>c.charCodeAt(0))
  const data=preview(await readExcel(bytes),[])
  const validData=data.length===26 && data.every((r,i)=>r.action==='add' && r.row===2+6*i &&
    r.student.name==='Ficción, Prueba '+i && r.student.document==='00'+i &&
    r.student.email==='a'+i+'@example.invalid' && r.student.phone===(i===12?'':'01'+i))
  if(!validData)throw Error('La lista no coincide con los 26 registros esperados.')
  for(const {row,student} of data){
    const line=byId('roster').insertRow()
    for(const value of [row,student.name,student.document,student.phone||'Sin teléfono',student.email]){
      line.insertCell().textContent=value
    }
  }
  statusLine.dataset.state='PASSED'
  statusLine.textContent='26 estudiantes · 25 teléfonos · 26 correos'
}catch(e){
  statusLine.dataset.state='FAILED'
  statusLine.textContent='No se pudo leer la muestra. '+e.message
}
</script></body></html>`
writeFileSync('tests/browser.local.html',page)
