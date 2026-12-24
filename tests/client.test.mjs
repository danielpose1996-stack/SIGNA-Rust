import {test} from 'node:test'
import assert from 'node:assert/strict'
import {copyFileSync, mkdirSync, mkdtempDisposableSync, readFileSync, writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {review} from '../scripts/review.mjs'

const launcher='Iniciar-SIGNA.cmd'
test('LOC06 se documenta y revisa únicamente el iniciador previsto',()=>{
  assert.throws(()=>review('otro.cmd',''))
  assert.throws(()=>review('scripts/'+launcher,''))
  assert.throws(()=>review(launcher,'persona'+'@'+'example.org'))
  assert.doesNotThrow(()=>review(launcher,'@echo off'))
  assert.ok(readFileSync('README.md','utf8').includes(launcher))
  review(launcher,readFileSync(launcher))
})
test('LOC04 arranque desde otra carpeta y propagación de errores',{skip:process.platform!=='win32'},t=>{
  const temp=mkdtempDisposableSync(join(process.cwd(),'signa inicio '))
  t.after(()=>temp.remove())
  const app=join(temp.path,'Proyecto con espacios')
  mkdirSync(app)
  copyFileSync(launcher,join(app,launcher))
  writeFileSync(join(temp.path,'npm.cmd'),'@echo npm=%CD% args=%*\r\n@exit /b %RESPUESTA%\r\n')
  const run=code=>spawnSync(process.env.ComSpec,['/d','/c','call "Proyecto con espacios\\'+launcher+'"'],{
    cwd:temp.path, windowsVerbatimArguments:true, encoding:'utf8',timeout:5000,
    env:{SystemRoot:process.env.SystemRoot,Path:temp.path,RESPUESTA:String(code)}
  })
  const missing=run(0)
  assert.equal(missing.status,1,missing.stderr)
  assert.doesNotMatch(missing.stdout,/npm=/)
  writeFileSync(join(app,'package.json'),'{}')
  for(const code of [0,7]){
    const result=run(code)
    assert.equal(result.status,code,result.stderr)
    assert.ok(result.stdout.includes('npm='+app+' args=run tauri -- dev'),result.stdout)
  }
})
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

test('CI01 cliente y pruebas importan el mismo núcleo Rust',()=>{
  for(const path of ['src/main.rs','tests/contract.rs','tests/storage.rs']){
    const src=readFileSync('src-tauri/'+path,'utf8')
    assert.ok(src.includes('use signa_rust::'),path)
    assert.doesNotMatch(src,/#\[path\s*=|^mod (model|store);/m)
  }
  const lib=readFileSync('src-tauri/src/lib.rs','utf8')
  assert.match(lib,/pub mod model;/)
  assert.match(lib,/pub mod store;/)
})
test('CI02 la clave del actualizador depende de la plataforma y la configuración',()=>{
  const tests=readFileSync('src-tauri/tests/contract.rs','utf8')
  const client=readFileSync('src-tauri/src/main.rs','utf8')
  assert.doesNotMatch(tests,/assert!\(cfg!\(/)
  for(const text of [tests,client])assert.ok(text.includes('updater_key('))
  for(const target of ['windows','macos','linux','aarch64','x86_64','x86'])assert.ok(tests.includes('"'+target+'"'))
})
test('CI03 el formato es independiente y se mantiene Clippy estricto',()=>{
  const ci=readFileSync('.github/workflows/verify.yml','utf8')
  const [pre,desktop]=ci.split('\n  desktop:')
  assert.match(pre,/^  format:/m)
  assert.match(pre,/cargo fmt [^\n]*--check/)
  assert.match(desktop,/cargo clippy [^\n]*--all-targets --all-features -- -D warnings/)
  assert.doesNotMatch(ci,/continue-on-error|allow\(dead_code\)|contents: write/)
})

test('F05 trabajo local, CI solo manual o mediante el flujo autorizado',()=>{
  const rules=readFileSync('AGENTS.md','utf8')
  assert.ok(rules.includes('Trabajar y probar únicamente en local'))
  const ci=readFileSync('.github/workflows/verify.yml','utf8')
  assert.match(ci,/^on:\r?\n  workflow_dispatch:\r?\n  workflow_call:/m)
  assert.doesNotMatch(ci,/^  (?:push|pull_request|schedule):/m)
})
test('LOC01 el arranque conjunto usa los comandos del proyecto',()=>{
  const pkg=JSON.parse(readFileSync('package.json','utf8'))
  const cfg=JSON.parse(readFileSync('src-tauri/tauri.conf.json','utf8'))
  assert.equal(pkg.scripts.tauri,'tauri')
  assert.equal(cfg.build.beforeDevCommand,'npm start')
  assert.equal(cfg.build.devUrl,'http://127.0.0.1:4200')
  assert.ok(readFileSync('README.md','utf8').includes('npm.cmd run tauri -- dev'))
})
test('LOC02 ensayo local con notas editables y listado ficticio sin servicios externos',()=>{
  const page=readFileSync('tests/browser.local.html','utf8')
  for(const marker of ['Datos ficticios','type="number"','id="roster"','id="result"','finalGrade(','readExcel(','data.length===26'])assert.ok(page.includes(marker),marker)
  assert.doesNotMatch(page,/<script[^>]*\bsrc=|type="file"|fetch\(|localStorage|https?:\/\//i)
})

test('UI01 navegación global, pestañas de materia, carga y respaldo',()=>{
  const html=readFileSync('src/app.html','utf8')
  const nav=html.split('<aside>')[1].split('</aside>')[0]
  for(const text of ['Inicio','Mis Materias','Notas y Asistencias','Respaldos','Buscar actualizaciones','Personalizar apariencia'])assert.ok(nav.includes(text),text)
  assert.doesNotMatch(nav,/Estudiantes|Configurar cortes/)
  for(const text of ['<dialog','Reintentar','<progress','Abrir materia','Importar Excel','Pegar listas','Configurar cortes','Protección automática','Guardar apariencia','Versión actual'])assert.ok(html.includes(text),text)
  const css=readFileSync('src/styles.css','utf8')
  assert.match(css,/:focus-visible/)
  assert.match(css,/position:\s*sticky/)
  assert.doesNotMatch(css,/@import|https?:\/\//)
})

test('UI02b encabezados de notas distinguen pesos del corte y pesos internos',()=>{
  const html=readFileSync('src/app.html','utf8')
  const table=html.split('@let items=columns;')[1].split('</thead>')[0]
  assert.ok(table.includes('@for(g of groups;track g.id)'))
  assert.ok(table.includes('@for(item of active(g.subs);track item.id)'))
  assert.ok(table.includes('{{item.name}}<small>{{g.name}}'))
  assert.ok(table.includes('@if(g.weighted){ · {{item.weight}} % interno}'))
  assert.ok(table.includes('{{g.name}}<small>{{g.weight}} %</small>'))
  assert.doesNotMatch(table,/<small>{{item.weight}} %<\/small>/)
})

test('DOC01 controles de docente, dos vistas y configuración accesible',()=>{
  const html=readFileSync('src/app.html','utf8')
  for(const text of ['Pasar lista','Todas las semanas','Resumen de asistencia','Guardando…','Actividades y porcentajes','Nota de asistencia','aria-pressed','Historial por semana','signa-activity-editor'])assert.ok(html.includes(text),text)
  const editor=readFileSync('src/activity-editor.html','utf8')
  for(const text of ['Nota directa','Promedio simple','Porcentajes internos','Guardar actividades','Cancelar','Recuperar','Aporte al corte'])assert.ok(editor.includes(text),text)
})

test('DOC06 cabecera compacta, confirmación de lote visible y estados vigentes',()=>{
  const html=readFileSync('src/app.html','utf8')
  const css=readFileSync('src/styles.css','utf8')
  assert.match(html,/class="end import-actions"/)
  assert.match(css,/\.import-actions\s*\{[^}]*position:sticky/)
  assert.doesNotMatch(html,/sin clase|totals\.marks\.X/i)
  assert.ok(html.includes('class="backup-hint"'))
  assert.match(css,/\.academic-header\s*\{/)
})

test('ORG01 acciones de la materia agrupadas por tarea sin repetir la fila de herramientas',()=>{
  const html=readFileSync('src/app.html','utf8')
  const bar=html.split('aria-label="Herramientas de la materia"')[1]?.split('</section>')[0]
  assert.ok(bar,'Falta la barra de materia')
  for(const [group,actions] of Object.entries({
    Corte:['Configurar cortes','toggleLock()','reload()'],
    Estudiantes:['Ver lista','Agregar estudiante','Importar Excel','Pegar listas'],
    Calificaciones:['Actividades y porcentajes','Copiar o pegar notas','Bonificación','Generar reporte PDF'],
    Asistencia:['Gestionar semanas','Nota de asistencia']
  })){
    const contents=bar.split('<signa-action-group label="'+group+'"')[1]?.split('</signa-action-group>')[0]
    assert.ok(contents,group)
    for(const name of actions)assert.ok(contents.includes(name),name)
  }
  const roster=bar.split('<signa-action-group label="Estudiantes"')[1].split('</signa-action-group>')[0]
  assert.match(roster,/class="[^"]*danger[^"]*"[^>]*removeStudent\(\)[\s\S]*Eliminar lista/)
  assert.equal(bar.match(/removeStudent\(\)/g)?.length,1)
  assert.match(bar,/\[disabled\]="!columns.length\|\|k.locked"/)
  assert.match(bar,/\[disabled\]="!targets.length\|\|k.locked"/)
  assert.doesNotMatch(html,/class="actions strip"/)
  assert.ok(html.includes('Volver a {{returnPage}}'))
})
test('ORG02 despliegue accesible y cierre de acciones compartido',()=>{
  const html=readFileSync('src/action-group.html','utf8')
  const ts=readFileSync('src/action-group.ts','utf8')
  for(const token of ['<button','[attr.aria-expanded]','role="group"','[attr.aria-label]','<ng-content','(click)="close()"'])assert.ok(html.includes(token),token)
  for(const token of ['document:pointerdown','document:focusin','keydown.escape','focus()'])assert.ok(ts.includes(token),token)
})

test('AUT01 BON03 RIE07 el cliente anuncia guardado, bonos y prevención sin botón global',()=>{
  const html=readFileSync('src/app.html','utf8')
  const main=readFileSync('src/main.ts','utf8')
  assert.doesNotMatch(html,/Guardar cambios|Guardar asistencia/)
  for(const item of ['Guardando…','Reintentar','Alertas tempranas de rendimiento académico','Orden de estudiantes','Bonificación aplicada','PDF general'])assert.ok(html.includes(item),item)
  assert.match(main,/onCloseRequested/)
  assert.ok(JSON.parse(readFileSync('src-tauri/capabilities/main.json')).permissions.includes('core:window:allow-destroy'))
})
test('VIS04 la navegación y los fondos obedecen al tema',()=>{
  const css=readFileSync('src/styles.css','utf8')
  for(const name of ['--nav','--surface','--deep','--line','--canvas'])assert.ok(css.includes('var('+name+')'),name)
  assert.doesNotMatch(css,/#(?:10294b|0c213e|164664|e9eff8|f3f6fb)\b/i)
})

test('REI02 el alta ofrece revisar la ficha en conflicto y anuncia los errores',()=>{
  const html=readFileSync('src/app.html','utf8')
  assert.match(html,/documentConflict[\s\S]*?\(click\)="reviewRegisteredStudent\(\)"[^>]*>Revisar ficha existente/)
  assert.match(html,/<dialog[^>]*>[\s\S]*?role="alert"[\s\S]*?message\(\)/)
})

test('BUS02 Mis Materias separa los resultados informativos de las tarjetas de gestión',()=>{
  const html=readFileSync('src/app.html','utf8')
  const css=readFileSync('src/styles.css','utf8')
  const search=html.slice(html.indexOf('Buscar estudiante en el período'),html.indexOf('class="subject"',html.indexOf('Buscar estudiante en el período')))
  for(const text of ['studentMatches','person.name','entry.name','entry.code','entry.section','entry.position',
    'Ir al estudiante','openEnrollment(entry.courseId,entry.studentId)','Limpiar búsqueda','No hay coincidencias','role="status"'])
    assert.ok(search.includes(text),text)
  assert.doesNotMatch(search,/editCourse|removeCourse|copy\(|\.email|\.phone|\.document|\.grades/)
  assert.ok(html.includes('Volver a resultados'))
  assert.equal((html.match(/\[class.student-target\]/g)??[]).length,2)
  assert.equal((html.match(/#rosterTable/g)??[]).length,2)
  assert.match(css,/tr\.student-target\s*>\s*td/)
  assert.match(css,/\.enrollment-row/)
})

test('BON06 editor jerárquico, destino explícito, accesibilidad y adaptación al ancho',()=>{
  const app=readFileSync('src/app.html','utf8')
  const panel=app.slice(app.indexOf("@if(panel()==='puntos')"),app.indexOf("@if(panel()==='actividades' && design"))
  assert.ok(panel.includes('<signa-bonus-editor'))
  assert.doesNotMatch(panel,/<select/)
  for(const action of ['chooseBonus($event)','allBonus()','applyBonus()', "editBonus('')"])assert.ok(panel.includes(action),action)
  const view=readFileSync('src/bonus-editor.html','utf8')
  assert.match(view,/@for\(group of activities\(\);track group.id\)[\s\S]*@for\(child of group.children;track child.id\)/)
  assert.equal((view.match(/attr.aria-pressed/g)??[]).length,2)
  for(const mark of ['#i-check','aria-live="polite"','parentName','target.kind','target.name','Subactividad','del corte','de la actividad','inputmode="decimal"','[attr.aria-label]','Original','Puntos','Resultado','Descartar','Guardar bonificación'])assert.ok(view.includes(mark),mark)
  const css=readFileSync('src/bonus-editor.css','utf8')
  for(const mark of ['grid-template-columns','padding-inline-start','overflow-wrap:anywhere','var(--accent)','@media','aria-pressed=true'])assert.ok(css.includes(mark),mark)
})

test('COR08 ASI09 RIE08 las opciones y el criterio son visibles en sus contextos',()=>{
  const html=readFileSync('src/app.html','utf8')
  const editor=readFileSync('src/activity-editor.html','utf8')
  const menu=html.split('<signa-action-group label="Corte"')[1].split('</signa-action-group>')[0]
  for(const label of ['Añadir corte','Cambiar nombre','Eliminar corte'])assert.ok(menu.includes(label),label)
  assert.match(html,/renameCut\(\)/)
  assert.match(html,/c\.cuts\.length\s*<=\s*1/)
  assert.match(html,/k\.weight=\$event;queueEdit\(\)/)
  assert.match(editor,/@if\(d.attendanceEnabled\)[\s\S]*\[\(ngModel\)\]="d.attendanceWeight"/)
  assert.match(html,/r\.provisional/)
  assert.match(html,/attendanceWeight/)
  assert.doesNotMatch(html,/Se usan solo los cortes completos|ni la nota académica/)
})

test('UI30A Angular recibe el nonce dinámico de estilos de Tauri en producción',()=>{
  const index=readFileSync('src/index.html','utf8')
  assert.match(index,/<signa-app\b[^>]*\bngCspNonce="__TAURI_STYLE_NONCE__"/i)
  const {security}=JSON.parse(readFileSync('src-tauri/tauri.conf.json','utf8')).app
  assert.match(security.csp,/script-src 'self';/)
  assert.match(security.csp,/style-src 'self'/)
  assert.ok(!security.dangerousDisableAssetCspModification)
  const ci=readFileSync('.github/workflows/verify.yml','utf8')
  assert.ok(ci.indexOf('node tests/bonus-ui.mjs')>ci.indexOf('npm run build'))
})
