import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('XLS03 y DES02 puentes de Angular y Rust',()=>{
  const ts=readFileSync('src/main.ts','utf8')
  const html=readFileSync('src/app.html','utf8')
  const rs=readFileSync('src-tauri/src/main.rs','utf8')
  for(const command of ['save','load','clear_local','choose_folder','restore','backup','updates_enabled']){
    assert.ok(rs.includes('fn '+command+'('))
    assert.ok(ts.includes("'"+command+"'"))
  }
  for(const text of ['Confirmar importación','Cancelar','Buscar actualizaciones','Limpiar datos de este equipo','Nota consolidada','Asistencia consolidada','Estudiantes']) assert.ok(html.includes(text))
  assert.doesNotMatch(ts,/localStorage|console\.log|innerHTML/)
})
test('DES01 artefactos de Windows y Mac e integración sin publicación',()=>{
  for(const format of ['ico','png']) assert.ok(readFileSync('src-tauri/icons/icon.'+format).length>100)
  const ci=readFileSync('.github/workflows/verify.yml','utf8')
  for(const target of ['x86_64-pc-windows-msvc','aarch64-pc-windows-msvc','x86_64-apple-darwin','aarch64-apple-darwin']) assert.ok(ci.includes(target))
  assert.doesNotMatch(ci,/secrets\.|gh release|contents: write/)
})
