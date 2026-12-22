import {zip} from './excel.test.mjs'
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
writeFileSync('tests/browser.local.html','<!doctype html><meta charset="utf-8"><body>WAIT<script type=module>'+readFileSync('src/excel.mjs','utf8')+
  '\ntry {const data=preview(await readExcel(Uint8Array.from(atob("'+file.toString('base64')+'"),c=>c.charCodeAt(0))),[]); document.body.textContent=(data.length===26 && data.every((r,i)=>r.action==="add" && r.row===2+6*i && r.student.name==="Ficción, Prueba "+i && r.student.document==="00"+i && r.student.email==="a"+i+"@example.invalid" && r.student.phone===(i===12?"":"01"+i)))?"PASSED":"FAILED"}catch(e){document.body.textContent=e.message}</script>')
