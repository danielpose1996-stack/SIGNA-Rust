import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import * as excel from '../src/excel.mjs'
import * as core from '../src/core.mjs'

// Aísla el controlador, sustitye únicamente el arranque, las señales y los comandos nativos.
function controller(){
  const source=readFileSync('src/main.ts','utf8').replace(/^import .*$/gm,'')
    .replace(/^@Component.*$/m,'').replace('export class App','class App')
    .replace(/^bootstrapApplication.*$/m,'new App()')
  const body=JSON.stringify({terms:[{id:'t',year:2026,half:1}],courses:[{id:'c',term:'t',name:'Materia',students:[
    {id:'s',name:'Prueba',document:'01',phone:'009',email:''}],cuts:[]}],settings:{}})
  const state={revision:0,body,folder:null}
  const ipc={fail:false,writes:0}
  const app=runInNewContext(stripTypeScriptTypes(source),{
    ...excel,...core,crypto,structuredClone,clearTimeout,setTimeout,confirm:async()=>true,
    signal(value){const get=()=>value;get.set=next=>value=next;return get},
    async invoke(command,args){
      if(command==='save'){
        if(ipc.fail || state.revision!==args.revision)throw 'Conflicto'
        state.body=args.body
        state.revision++
        ipc.writes++
      }
      return {...state}
    }
  })
  return {app,ipc}
}
test('XLS03 previsualización, rechazo transaccional y reintento sin duplicado',async()=>{
  const {app,ipc}=controller()
  await app.reload()
  app.plan=excel.preview([['Nombre','Documento','Correo'],['Nombre alterno','01','a@example.invalid'],['Segundo','02']],app.selected.students)
  assert.equal(ipc.writes,0)
  ipc.fail=true
  await app.importRows()
  assert.equal(app.selected.students.length,1)
  assert.equal(app.plan.length,2)
  assert.equal(app.selected.students[0].email,'')
  ipc.fail=false
  await app.importRows()
  assert.equal(ipc.writes,1)
  assert.equal(app.selected.students.length,2)
  assert.equal(app.selected.students[0].phone,'009')
  assert.equal(app.selected.students[0].name,'Prueba')
  assert.equal(app.plan.length,0)
})
test('CORE04 alta rechazada no contamina el siguiente guardado',async()=>{
  const {app,ipc}=controller()
  await app.reload()
  app.editingStudent.name='Alumno sintético'
  ipc.fail=true
  await app.addStudent()
  assert.equal(app.selected.students.length,1)
  assert.equal(app.changed,false)
})
test('CORE05 sin permiso para abrir cualquier archivo ni alias obsoleto',()=>{
  const acl=JSON.parse(readFileSync('src-tauri/capabilities/main.json','utf8'))
  assert.deepEqual(acl.permissions.filter(x=>x.startsWith('dialog:')),['dialog:allow-message'])
})
