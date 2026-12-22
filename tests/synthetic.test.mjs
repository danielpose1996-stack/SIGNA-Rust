import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {readExcel,preview} from '../src/excel.mjs'
function element(node) {
  const children=node.children.map(element)
  return {...node,getAttribute:k=>node.attrs[k]??null,hasAttribute:k=>Object.hasOwn(node.attrs,k),
    querySelector:()=>null,
    getElementsByTagNameNS:(ns,k)=>children.flatMap(c=>[...(c.tag===k?[c]:[]),...c.getElementsByTagNameNS(ns,k)])}
}
test('XLS01 listado sintético con 208 combinaciones, XML mediante .NET',async()=>{
  globalThis.DOMParser=class {
    parseFromString(input) {
      return element(JSON.parse(execFileSync('pwsh',['-NoProfile','-File','tests/dom.ps1'],{input,encoding:'utf8'})))
    }
  }
  const fixture=readFileSync('tests/browser.local.html','utf8').match(/atob\("([^"]+)"/)[1]
  const data=preview(await readExcel(Buffer.from(fixture,'base64')),[])
  assert.equal(data.length,26)
  data.forEach(({row,student,action},i)=>{
    assert.equal(row,2+6*i)
    assert.equal(action,'add')
    assert.deepEqual(student,{name:'Ficción, Prueba '+i,document:'00'+i,email:'a'+i+'@example.invalid',phone:i===12?'':'01'+i})
  })
})
