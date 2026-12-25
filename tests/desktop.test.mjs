import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {upgrade,manifest} from '../src/update.mjs'
const config=p=>JSON.parse(readFileSync(p,'utf8'))
test('SIZE34A DES01 perfil de instalación y salida Angular',()=>{
  const c=config('src-tauri/tauri.conf.json')
  assert.equal(c.build.frontendDist,'../dist/signa/browser')
  assert.equal(c.bundle.macOS.minimumSystemVersion,'15.0')
  assert.equal(c.bundle.windows.webviewInstallMode.type,'downloadBootstrapper')
  assert.equal(c.bundle.windows.nsis.installMode,'currentUser')
  assert.equal(config('package.json').devDependencies['@tauri-apps/cli'],'2.13.1')
  assert.equal(c.plugins.updater.endpoints[0],'https://github.com/danielpose1996-stack/SIGNA-Rust/releases/latest/download/latest.json')
})
test('DES02 no instalar sin configuración, confirmación o nueva versión',async()=>{
  const fail=()=>assert.fail('llamada inesperada')
  assert.equal(await upgrade(false,fail,fail,fail),'disabled')
  assert.equal(await upgrade(true,async()=>null,fail,fail),'current')
  for(const version of ['0.1.1-beta.1','0.1.0','0.0.9','abc']) {
    assert.equal(await upgrade(true,async()=>({version,currentVersion:'0.1.0'}),fail,fail),'current')
  }
  assert.equal(await upgrade(true,async()=>({version:'0.2.0',currentVersion:'0.1.0',close(){}}),()=>false,fail),'cancelled')
})
test('DES02 fallo de firma o red no reinicia, éxito reinicia una vez',async()=>{
  for(const failed of [true,false]){
    let count=0
    const call=upgrade(true,async()=>({version:'0.2.0',currentVersion:'0.1.0',close(){},
      async downloadAndInstall(){if(failed)throw Error('firma')}}),()=>true,()=>count++)
    if(failed) await assert.rejects(call)
    else await call
    assert.equal(count,failed?0:1)
  }
  await assert.rejects(upgrade(true,async()=>{throw Error('sin red')},()=>true,()=>assert.fail()))
})
test('DES03 cuatro paquetes estables con firma obligatoria',()=>{
  const files={}
  for(const os of ['windows','darwin']) for(const arch of ['x86_64','aarch64']){
    const target=os+'-'+arch
    files[target]={name:target+(os==='windows'?'.exe':'.app.tar.gz'),signature:'solo-prueba'}
  }
  assert.equal(Object.keys(manifest('1.0.0',files).platforms).length,4)
  assert.throws(()=>manifest('1.0.0-rc1',files))
  files['windows-aarch64'].signature=''
  assert.throws(()=>manifest('1.0.0',files))
  assert.throws(()=>manifest('1.0.0',{}))
})

test('DES04 filtro de revisión y perfil de firma inactivo',async()=>{
  const {review}=await import('../scripts/review.mjs')
  for(const p of ['real.xlsx','private.csv','data.db-wal','tests/grades.sqlite','backup.aulabk','.env','a.pem','src/.env.local','real.XLS','cert.p12','data.sig','tmp.zip'])assert.throws(()=>review(p,''))
  assert.throws(()=>review('src/test.ts','C:'+String.fromCharCode(92)+'Users'+String.fromCharCode(92)+'example'))
  assert.throws(()=>review('src/test.ts','persona'+'@'+'ejemplo.org'))
  assert.doesNotThrow(()=>review('src/test.ts','a@example.invalid'))
  const cfg=config('src-tauri/tauri.conf.json')
  assert.equal(cfg.bundle.createUpdaterArtifacts,false)
  assert.equal(config('src-tauri/release.json').bundle.createUpdaterArtifacts,true)
})

test('PUB01 archivos no regulares e iconos sustituidos quedan fuera',async()=>{
  const {review}=await import('../scripts/review.mjs')
  assert.throws(()=>review('src/main.ts','ok','120000'))
  assert.throws(()=>review('src-tauri/icons/icon.png',Buffer.from('test')))
  assert.throws(()=>review('tests/local.data.json','[]'))
  assert.doesNotThrow(()=>review('src/main.ts','const version = 1','100644'))
})
test('PUB02 patrones de credenciales sin reproducir sus valores',async()=>{
  const {review}=await import('../scripts/review.mjs')
  const sample='TEST'.repeat(10)
  const indicators=['sk-'+'proj-'+sample,'AK'+'IA'+sample.slice(0,16),'AI'+'za'+sample.slice(0,35),
    'github_'+'pat_'+sample,'Authorization: '+'Bearer '+sample,
    ['https:', '', 'user:'+sample+'@host.invalid','path'].join('/'),
    'api_key'+'="'+sample+'"','{"password":'+'"'+sample+'"}','clientSecret'+' = '+sample,
    ['-----BEGIN','OPENSSH','PRIVATE','KEY-----'].join(' '),'xox'+'b-'+sample,
    ['', 'home', 'synthetic', 'docs', 'private'].join('/'),
    'contacto'+'@'+'example.org']
  for(const [i,value] of indicators.entries()){
    assert.throws(()=>review('src/main.ts',value),e=>!e.message.includes(sample),'indicador '+i)
  }
  assert.doesNotThrow(()=>review('src/main.ts','const publicKey = process.env.PUBLIC_KEY'))
  assert.doesNotThrow(()=>review('tests/test.mjs','usuario@example.invalid'))
})

test('LIC01 licencia MIT en el árbol y en los metadatos del proyecto',async()=>{
  const license=readFileSync('LICENSE','utf8').replace(/\s+/g,' ')
  for(const term of ['Copyright (c) 2026 danielpose1996-stack','Permission is hereby granted, free of charge','included in all copies or substantial portions','WITHOUT WARRANTY OF ANY KIND']){
    assert.ok(license.includes(term),term)
  }
  assert.match(readFileSync('README.md','utf8'),/\[MIT\]\(LICENSE\)/)
  assert.equal(config('package.json').license,'MIT')
  assert.equal(config('package-lock.json').packages[''].license,'MIT')
  assert.match(readFileSync('src-tauri/Cargo.toml','utf8'),/^license = "MIT"\r?$/m)
  const {review}=await import('../scripts/review.mjs')
  review('LICENSE',license)
  assert.throws(()=>review('LICENSE','contacto'+'@'+'ejemplo.org'))
})

test('UPD27A clave pública de Tauri fijada en el cliente y versión firmada obligatoria',async()=>{
  const path='src-tauri/updater.pub'
  const {review}=await import('../scripts/review.mjs')
  const key=readFileSync(path,'utf8').trim()
  const lines=Buffer.from(key,'base64').toString('utf8').trim().split(/\r?\n/)
  assert.equal(lines.length,2)
  assert.match(lines[0],/^untrusted comment: (?:minisign |tauri )?public key[: ]+[\da-f]+$/i)
  assert.equal(Buffer.from(lines[1],'base64').length,42)
  assert.doesNotThrow(()=>review(path,key))
  assert.throws(()=>review(path,key+'A'))
  assert.throws(()=>review('src-tauri/updater.key',key))
  const cfg=config('src-tauri/tauri.conf.json').plugins.updater
  assert.equal(cfg.requireSignedVersion,true)
  assert.ok(!cfg.allowDowngrades)
  const main=readFileSync('src-tauri/src/main.rs','utf8')
  assert.ok(main.includes('include_str!("../updater.pub")'))
  assert.ok(!main.includes('option_env!("SIGNA_UPDATER_PUBLIC_KEY")'))
})

test('UPD27C no crear latest.json con cuatro firmas arbitrarias aunque existan cuatro archivos',async()=>{
  const {mkdtempSync,writeFileSync,existsSync,rmSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const {spawnSync}=await import('node:child_process')
  const dir=mkdtempSync(join(tmpdir(),'signa-manifest-'))
  try{
    for(const target of ['windows-x86_64','windows-aarch64','darwin-x86_64','darwin-aarch64']){
      const name=target+(target.startsWith('windows')?'.exe':'.app.tar.gz')
      writeFileSync(join(dir,name),'sintético')
      writeFileSync(join(dir,name+'.sig'),'sin-firma')
    }
    const result=spawnSync(process.execPath,['scripts/manifest.mjs',dir],{encoding:'utf8'})
    assert.notEqual(result.status,0)
    assert.match(result.stderr,/Firma inválida/)
    assert.equal(existsSync(join(dir,'latest.json')),false)
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('REL36A PRE27 versión del actualizador en todos los metadatos y clave presente',()=>{
  const version='0.1.3'
  assert.equal(config('package.json').version,version)
  assert.equal(config('package-lock.json').version,version)
  assert.equal(config('package-lock.json').packages[''].version,version)
  assert.equal(config('src-tauri/tauri.conf.json').version,version)
  assert.ok(readFileSync('src-tauri/Cargo.toml','utf8').includes('version = "'+version+'"'))
  assert.match(readFileSync('src-tauri/Cargo.lock','utf8'),/name = "signa-rust"\r?\nversion = "0\.1\.3"/)
  assert.ok(readFileSync('.github/workflows/preview.yml','utf8').includes('v0.1.1-preview.1'))
  assert.ok(readFileSync('src-tauri/build.rs','utf8').includes('rerun-if-changed=updater.pub'))
})
test('UPD27D la preparación exige el verificador nativo antes de escribir y no admite enlaces',()=>{
  const src=readFileSync('scripts/manifest.mjs','utf8')
  assert.match(src,/lstatSync/)
  assert.match(src,/verify_updates/)
  assert.ok(src.indexOf('verify_updates')<src.lastIndexOf('writeFileSync('))
  assert.match(src,/flag:\s*'wx'/)
  const rust=readFileSync('src-tauri/examples/verify_updates.rs','utf8')
  assert.match(rust,/\.verify\(/)
  assert.match(rust,/trusted_comment\(/)
  assert.ok(rust.indexOf('.verify(')<rust.indexOf('.trusted_comment('))
})

test('UPD27E firma local aislada de cuatro paquetes y sin sobrescrituras',async()=>{
  const {signUpdates}=await import('../scripts/sign-updates.mjs')
  const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const dir=mkdtempSync(join(tmpdir(),'signa-release-'))
  try{
    const key=join(dir,'test.key')
    writeFileSync(key+'.pub',readFileSync('src-tauri/updater.pub'))
    const calls=[]
    const run=args=>calls.push(args)
    assert.throws(()=>signUpdates(dir,key,run))
    assert.equal(calls.length,0)
    const names=['windows-x86_64.exe','windows-aarch64.exe','darwin-x86_64.app.tar.gz','darwin-aarch64.app.tar.gz']
    for(const name of names)writeFileSync(join(dir,name),'prueba')
    assert.throws(()=>signUpdates(dir,key,()=>{throw Error('cancelar')}),/cancelar/)
    signUpdates(dir,key,run)
    assert.equal(calls.length,5)
    for(const args of calls.slice(0,4)){
      assert.ok(args.includes('--private-key-path')&&args.includes(key))
      assert.ok(!args.includes('--password'))
      assert.equal(args[args.indexOf('--app-version')+1],config('src-tauri/tauri.conf.json').version)
    }
    assert.equal(calls[4][0],'scripts/manifest.mjs')
    writeFileSync(join(dir,names[3]+'.sig'),'anterior')
    assert.throws(()=>signUpdates(dir,key,run))
    assert.equal(calls.length,5)
    rmSync(join(dir,names[3]+'.sig'))
    writeFileSync(key+'.pub','otra')
    assert.throws(()=>signUpdates(dir,key,run))
    assert.equal(calls.length,5)
  }finally{rmSync(dir,{recursive:true,force:true})}
})

for(const [currentVersion,version] of [['0.1.1','0.1.2'],['0.1.2','0.1.3']]){
test('REL36A SIGNA '+currentVersion+' recibe '+version+' tras confirmar y rechaza errores sin reiniciar',async()=>{
  for(const outcome of ['cancelar','fallar','instalar']){
    const events=[]
    const install=upgrade(true,async()=>({
      currentVersion,version,
      downloadAndInstall:async()=>{events.push('verificar'); if(outcome==='fallar')throw Error('Firma inválida')},
      close:async()=>{events.push('cerrar')}
    }),async version=>{events.push(version); return outcome!=='cancelar'},async()=>{events.push('reiniciar')})
    if(outcome==='fallar')await assert.rejects(install,/Firma inválida/)
    else assert.equal(await install,outcome==='instalar'?'installed':'cancelled')
    assert.deepEqual(events,[version,...(outcome==='cancelar'?[]:['verificar']),...(outcome==='instalar'?['reiniciar']:[]),'cerrar'])
  }
})
}

test('SIZE34B el perfil de producción reduce tamaño sin scripts ni fuentes remotas',()=>{
  const build=config('angular.json').projects.signa.architect.build.options
  assert.deepEqual(build.optimization,{scripts:true,styles:true,fonts:false})
  assert.equal(build.sourceMap,false)
  const profile=readFileSync('src-tauri/Cargo.toml','utf8').split('[profile.release]')[1]?.split('[')[0]
  assert.match(profile,/opt-level = "s"/)
  assert.match(profile,/strip = "symbols"/)
  assert.match(profile,/lto = "thin"/)
  assert.equal(config('src-tauri/tauri.conf.json').plugins.updater.requireSignedVersion,true)
})
