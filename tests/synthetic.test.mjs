import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {readExcel,preview} from '../src/excel.mjs'
function element(node) {
  const children=node.children.map(element)
  return {...node,getAttribute:k=>node.attrs[k]??null,hasAttribute:k=>Object.hasOwn(node.attrs,k),
    querySelector:()=>null,
    getElementsByTagNameNS:(ns,k)=>children.flatMap(c=>[...(c.tag===k?[c]:[]),...c.getElementsByTagNameNS(ns,k)])}
}
globalThis.DOMParser=class {
  parseFromString(input) {
    return element(JSON.parse(execFileSync('pwsh',['-NoProfile','-File','tests/dom.ps1'],{input,encoding:'utf8'})))
  }
}
test('XLS01 listado sintético con 208 combinaciones, XML mediante .NET',async()=>{
  const fixture=readFileSync('tests/browser.local.html','utf8').match(/atob\("([^"]+)"/)[1]
  const data=preview(await readExcel(Buffer.from(fixture,'base64')),[])
  assert.equal(data.length,26)
  data.forEach(({row,student,action},i)=>{
    assert.equal(row,2+6*i)
    assert.equal(action,'add')
    assert.deepEqual(student,{name:'Ficción, Prueba '+i,document:'00'+i,email:'a'+i+'@example.invalid',phone:i===12?'':'01'+i})
  })
})

test('LOC02 recálculo local y tabla con controles simulados',async()=>{
  const source=readFileSync('tests/browser.local.html','utf8')
  const script=source.split('<script type="module">')[1].split('</script>')[0]
  const inputs=['4','3','5'].map(value=>({value,validity:{valid:true},addEventListener(_,handler){this.input=handler}}))
  const rows=[]
  const elements={result:{},risk:{},status:{dataset:{}},roster:{insertRow(){
    const cells=[]
    rows.push(cells)
    return {insertCell(){const cell={};cells.push(cell);return cell}}
  }}}
  const document={getElementById:id=>elements[id],querySelectorAll:()=>inputs}
  await runInNewContext('(async()=>{'+script.replace(/^export /gm,'')+'})()',{
    document,DOMParser,atob,TextDecoder,Blob,DecompressionStream,Uint8Array,DataView
  })
  assert.equal(elements.status.dataset.state,'PASSED')
  assert.equal(rows.length,26)
  assert.equal(rows[12][3].textContent,'Sin teléfono')
  assert.equal(elements.result.textContent,'4,10 / 5,00')
  inputs[2].value=''
  inputs[2].input()
  assert.equal(elements.result.textContent,'2,10 / 5,00')
  assert.match(elements.risk.textContent,/Mínima 2,25/)
  inputs[2].value='0'
  inputs[2].input()
  assert.equal(elements.risk.textContent,'Reprobado')
})

test('XLS04–05 dos hojas internas, formato numérico y referencias externas',async()=>{
  const {zip}=await import('./zip.mjs')
  const {readWorkbook}=await import('../src/excel.mjs')
  const bytes=zip({
    'xl/workbook.xml':'<workbook xmlns:r="urn:r"><sheets><sheet name="Portada" r:id="p"/><sheet name="Externa" r:id="x"/><sheet name="Grupo" r:id="g"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="p" Target="worksheets/a.xml"/><Relationship Id="x" Target="https://example.invalid" TargetMode="External"/><Relationship Id="g" Target="/xl/worksheets/b.xml"/></Relationships>',
    'xl/styles.xml':'<styleSheet><numFmts><numFmt numFmtId="164" formatCode="000000"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/></cellXfs></styleSheet>',
    'xl/worksheets/a.xml':'<worksheet><sheetData/></worksheet>',
    'xl/worksheets/b.xml':'<worksheet><sheetData><row r="2"><c r="A2" t="inlineStr"><is><t>Prueba</t></is></c><c r="B2" s="1"><v>1.23E+2</v></c><c r="C2"><v>00010.00</v></c><c r="D2"><v>9007199254740993</v></c><c r="E2" t="s"><v> </v></c></row></sheetData></worksheet>'
  })
  const sheets=await readWorkbook(bytes)
  assert.deepEqual(sheets.map(s=>s.name),['Portada','Grupo'])
  assert.deepEqual(sheets[1].rows[1],['Prueba','000123','10','9007199254740993',''])
})
