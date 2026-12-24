import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {upgrade,manifest} from '../src/update.mjs'
const config=p=>JSON.parse(readFileSync(p,'utf8'))
test('DES01 perfil de instalación y salida Angular',()=>{
  const c=config('src-tauri/tauri.conf.json')
  assert.equal(c.build.frontendDist,'../dist/signa/browser')
  assert.equal(c.bundle.macOS.minimumSystemVersion,'15.0')
  assert.equal(c.bundle.windows.webviewInstallMode.type,'offlineInstaller')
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
