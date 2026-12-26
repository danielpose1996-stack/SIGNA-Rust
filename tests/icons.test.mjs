import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {review} from '../scripts/review.mjs'

const file=name=>readFileSync(name)
const text=name=>file(name).toString()
const dir='src-tauri/icons/'
const png=(bytes,size,decode)=>{
  assert.equal(bytes.subarray(1,4).toString(),'PNG')
  assert.equal(bytes.readUInt32BE(16),size)
  assert.equal(bytes.readUInt32BE(20),size)
  assert.equal(bytes[24],8)
  assert.equal(bytes[25],6)
  for(let i=8;i<bytes.length;i+=12+bytes.readUInt32BE(i)){
    assert.ok(['IHDR','IDAT','IEND'].includes(bytes.subarray(i+4,i+8).toString()))
  }
  const {pixels}=decode(bytes)
  const alpha=(x,y)=>pixels[(y*size+x)*4+3]
  for(const i of [0,size-1])for(const j of [0,size-1])assert.equal(alpha(i,j),0)
  assert.ok(alpha(size/2,size/2)>247)
  let low=255,high=0,left=size,top=size,right=0,bottom=0,edge=false,turquoise=false
  for(let i=0;i<pixels.length;i+=4){
    const a=pixels[i+3]
    if(a>0&&a<255)edge=true
    if(a<200)continue
    const x=i/4%size,y=Math.floor(i/4/size)
    left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
    low=Math.min(low,pixels[i+1]);high=Math.max(high,pixels[i+1])
    turquoise||=pixels[i+1]-pixels[i]>100&&pixels[i+2]>95
  }
  assert.ok(edge&&turquoise&&high-low>158,'contraste y borde a '+size)
  assert.ok(Math.abs((right-left)-(bottom-top))<=Math.max(1,size*0.025),'proporciones a '+size)
}
test('ICO01 capas de escritorio RGBA limpias con contraste, proporciones y transparencia',async()=>{
  const ico=file(dir+'icon.ico')
  assert.ok(ico.readUInt16LE(4)>=6)
  assert.equal(ico[6],32)
  const {decode}=await import('../scripts/png.mjs')
  const sizes=[]
  for(let i=0;i<ico.readUInt16LE(4);i++){
    const p=6+i*16,n=ico[p]||256
    const start=ico.readUInt32LE(p+12)
    assert.equal(ico[p],ico[p+1])
    assert.equal(ico.readUInt16LE(p+6),32)
    png(ico.subarray(start,start+ico.readUInt32LE(p+8)),n,decode)
    sizes.push(n)
  }
  for(const n of [16,24,32,48,64,256])assert.ok(sizes.includes(n))
  const mac=file(dir+'icon.icns')
  assert.equal(mac.toString('ascii',0,4),'icns')
  assert.equal(mac.readUInt32BE(4),mac.length)
  const expected={icp4:16,icp5:32,icp6:64,ic07:128,ic08:256,ic09:512,ic10:1024,ic11:32,ic12:64,ic13:256,ic14:512}
  for(let i=8;i<mac.length;){
    const code=mac.toString('ascii',i,i+4),length=mac.readUInt32BE(i+4)
    assert.ok(length>8&&i+length<=mac.length)
    png(mac.subarray(i+8,i+length),expected[code],decode)
    delete expected[code]
    i+=length
  }
  assert.deepEqual(expected,{})
  for(const [name,n] of Object.entries({'32x32':32,'64x64':64,'128x128':128,'128x128@2x':256,'512x512':512,icon:1024})){
    const path=dir+name+'.png'
    png(file(path),n,decode)
    review(path,file(path))
    assert.throws(()=>review(path,Buffer.from('sustitución')))
  }
})
test('ICO02 instalador, ventana, accesos del paquete y marca local',()=>{
  const {bundle}=JSON.parse(text('src-tauri/tauri.conf.json'))
  for(const ext of ['ico','icns','png']){
    const name='icons/icon.'+ext
    assert.ok(bundle.icon.includes(name),name)
    review('src-tauri/'+name,file('src-tauri/'+name))
  }
  assert.equal(bundle.windows.nsis.installerIcon,'icons/icon.ico')
  assert.equal(bundle.windows.nsis.uninstallerIcon,'icons/icon.ico')
  assert.match(text('src-tauri/src/main.rs'),/set_icon\(/)
  assert.ok(text('src/app.html').includes('brand/128x128.png'))
  assert.ok(text('src/index.html').includes('brand/32x32.png'))
  assert.ok(text('angular.json').includes('src-tauri/icons'))
})
test('AVA01 opciones separadas, recorte con alfa y selección accesible',async()=>{
  const html=text('src/app.html')
  assert.match(html,/aria-pressed.*appearance.icon/)
  assert.doesNotMatch(html,/\{\{data.settings.icon\}\}/)
  const {decode}=await import('../scripts/png.mjs')
  const images=new Set()
  for(const name of ['grado','lectura','escudo','verificado']){
    const path='src/brand/'+name+'.png'
    const bytes=file(path)
    review(path,bytes)
    assert.throws(()=>review(path,Buffer.from('otro')))
    png(bytes,256,decode)
    images.add(bytes.toString('base64'))
  }
  assert.equal(images.size,4)
})

test('PUB03 excepciones acotadas para las dependencias y el PNG de alta densidad',()=>{
  for(const path of ['scripts/review.mjs','src-tauri/tauri.conf.json','src-tauri/src/main.rs','package-lock.json']){
    review(path,file(path))
    assert.throws(()=>review(path,text(path)+'\n'+'otro'+'@'+'2x.png'))
    assert.throws(()=>review(path,text(path)+'\n'+'password'+'="dato-de-prueba"'))
  }
  assert.throws(()=>review('package-lock.json','"@inquirer/pass'+'word": "dato-de-prueba"'))
})
test('CI03 verificación reutilizable con lectura, sin permisos de publicación',()=>{
  const ci=text('.github/workflows/verify.yml')
  assert.match(ci,/workflow_call:/)
  assert.match(ci,/workflow_dispatch:/)
  assert.match(ci,/npm ci /)
  assert.match(ci,/cargo test .*--locked/)
  assert.match(ci,/if: inputs\.preview == true/)
  assert.match(ci,/path: entrega\//)
  assert.doesNotMatch(ci,/gh release|secrets\.|contents: write|pull_request/)
})
test('PRE01 y PRE03 una entrega aislada y preliminar, después de toda la matriz',()=>{
  const path='.github/workflows/preview.yml'
  const yaml=text(path)
  review(path,yaml)
  assert.match(yaml,/branches: \[main\]/)
  assert.match(yaml,/github\.event\.before == 'cadc2b43d6d0e1b6f0bded1ced75bec22fbecd75'/)
  assert.match(text('.github/workflows/verify.yml'),/macos-26, target: aarch64-apple-darwin/)
  assert.match(yaml,/github\.repository == 'danielpose1996-stack\/SIGNA-Rust'/)
  assert.match(yaml,/uses: \.\/\.github\/workflows\/verify.yml/)
  assert.match(yaml,/needs: verify/)
  assert.match(yaml,/gh release create v0\.1\.1-preview\.1 .*--prerelease .*--latest=false/)
  assert.equal(yaml.match(/contents: write/g)?.length,1)
  assert.doesNotMatch(yaml,/secrets\.|latest\.json|--clobber|continue-on-error|pull_request/)
  assert.throws(()=>review('.github/workflows/other.yml',yaml))
})
test('PRE02 selección única, binarios de plataforma y rechazo de sustituciones',async()=>{
  const {stage}=await import('../scripts/preview.mjs')
  const {mkdtempSync,writeFileSync,rmSync,mkdirSync}=await import('node:fs')
  const {join}=await import('node:path')
  const {tmpdir}=await import('node:os')
  const dir=mkdtempSync(join(tmpdir(),'signa-test-'))
  try{
    const out=join(dir,'out')
    for(const [os,cpu,prefix,ext] of [['pc-windows-msvc','x86_64','windows-x64','exe'],['apple-darwin','aarch64','macos-arm64','dmg']]){
      const target=cpu+'-'+os
      const base=join(dir,target,'release','bundle',ext==='exe'?'nsis':'dmg')
      mkdirSync(base,{recursive:true})
      const name=ext==='exe'?'prueba-setup.exe':'prueba.dmg'
      const path=join(base,name)
      assert.throws(()=>stage(target,dir,out))
      writeFileSync(path,'incorrecto')
      assert.throws(()=>stage(target,dir,out))
      const data=Buffer.alloc(1024)
      if(ext==='exe'){data.write('MZ');data.writeUInt32LE(128,60);data.write('PE\0\0',128)}
      else data.write('koly',512)
      writeFileSync(path,data)
      stage(target,dir,out)
      assert.deepEqual(file(join(out,'SIGNA-'+prefix+'.'+ext)),data)
      assert.throws(()=>stage(target,dir,out))
      writeFileSync(join(base,'otra-'+name),data)
      assert.throws(()=>stage(target,dir,join(dir,'otro')))
    }
    assert.throws(()=>stage('desconocido',dir,out))
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('SIZE34C REL36B preparación exclusiva de los seis archivos para firma local',()=>{
  const path='.github/workflows/candidate.yml'
  const yaml=text(path)
  const ci=text('.github/workflows/verify.yml')
  review(path,file(path))
  assert.ok(yaml.includes("github.event.before == '1f8bf4e7b158d2b2036b8e7a657787b8da17477c'"))
  assert.match(yaml,/branches: \[main\]/)
  assert.match(yaml,/contents: read/)
  assert.match(yaml,/candidate: true/)
  assert.match(yaml,/needs: build/)
  assert.match(yaml,/SIGNA-0\.1\.3-firma/)
  assert.doesNotMatch(yaml,/secrets\.|write|gh release|continue-on-error|pull_request/)
  for(const name of ['windows-x86_64.exe','windows-aarch64.exe','darwin-x86_64.app.tar.gz','darwin-aarch64.app.tar.gz','SIGNA-macos-x64.dmg','SIGNA-macos-arm64.dmg'])assert.ok(yaml.includes(name))
  assert.match(yaml,/diff -u/)
  assert.match(yaml,/stat -c %s/)
  assert.match(yaml,/windows-x86_64.exe"\) -lt 303547614/)
  assert.match(yaml,/windows-aarch64.exe"\) -lt 258480480/)
  assert.match(ci,/inputs.candidate == true/)
  assert.match(ci,/tar -czf/)
  assert.match(ci,/node tests\/bonus-ui.mjs/)
})

test('REL33 solo retirar preliminares identificadas tras verificar Latest y portada',async()=>{
  const {retirePlan}=await import('../scripts/only-012.mjs')
  const base='https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.2/'
  const windows=['windows-x86_64.exe','windows-aarch64.exe']
  const updates=[...windows,'darwin-aarch64.app.tar.gz','darwin-x86_64.app.tar.gz']
  const direct=[...windows,'SIGNA-macos-x64.dmg','SIGNA-macos-arm64.dmg','SHA256SUMS.txt']
  const names=[...direct,...updates.slice(2),'latest.json',...updates.map(n=>n+'.sig')]
  const readme=direct.map(n=>'[Descargar]('+base+n+')').join('\n')
  const assets=names.map(name=>({name,state:'uploaded',size:42,digest:'sha256:'+'e'.repeat(64)}))
  const latest={id:42,tag_name:'v0.1.2',draft:false,prerelease:false,assets}
  const prior=[{id:495598769,tag_name:'v0.1.0-preview.1'},{id:495638933,tag_name:'v0.1.1-preview.1'}].map(x=>({...x,prerelease:true,draft:false}))
  const check=(l=latest,old=prior,md=readme)=>retirePlan(l,[latest,...old],md,'e'.repeat(64))
  assert.deepEqual(check(),prior.map(r=>r.id))
  assert.deepEqual(check(latest,[]),[])
  for(const patch of [{tag_name:'v0.1.3'},{id:41},{draft:true},{prerelease:true},{assets:assets.slice(1)},{assets:assets.map(a=>({...a,size:0}))},{assets:assets.map(a=>({...a,digest:'sha256:'+'f'.repeat(64)}))}])assert.throws(()=>check({...latest,...patch}))
  for(const patch of [{id:12},{tag_name:'v0.1.3'},{draft:true},{prerelease:false}])assert.throws(()=>check(latest,[prior[0],{...prior[1],...patch}]))
  assert.throws(()=>check(latest,prior,readme.replace('windows-x86_64.exe','anterior.exe')))
  assert.throws(()=>check(latest,prior,readme+'\n[anterior](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.1-preview.1/old.exe)'))
})

test('REL31 y REL33 la revisión admite solo los dos flujos adicionales previstos',()=>{
  for(const name of ['promote','retire']){
    assert.doesNotThrow(()=>review('.github/workflows/'+name+'.yml','name: control'))
    assert.throws(()=>review('.github/workflows/'+name+'-extra.yml','name: control'))
  }
})

test('REL37A portada vigente y acceso a los instaladores de 0.1.3',()=>{
  const md=text('README.md')
  for(const name of ['windows-x86_64.exe','windows-aarch64.exe','SIGNA-macos-arm64.dmg','SIGNA-macos-x64.dmg','SHA256SUMS.txt']){
    assert.ok(md.includes('](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.3/'+name+')'))
  }
  assert.ok(!md.includes('/releases/download/v0.1.2/'))
  assert.ok(md.includes('Limpiar retirados')&&md.includes('Buscar actualizaciones'))
})

test('REL37B y C solo retirar 0.1.2 tras comprobar la nueva entrega',async()=>{
  const {retirePlan}=await import('../scripts/only-013.mjs')
  const digest='a'.repeat(64)
  const files=['windows-x86_64.exe','windows-aarch64.exe','darwin-aarch64.app.tar.gz','darwin-x86_64.app.tar.gz']
  const names=[...files,...files.map(x=>x+'.sig'),'SIGNA-macos-x64.dmg','SIGNA-macos-arm64.dmg','SHA256SUMS.txt','latest.json']
  const latest={id:42,tag_name:'v0.1.3',target_commitish:'eb32bc68a5d42f279e5eeecbe3b9cc925026bb4c',prerelease:false,draft:false,
    assets:names.map(name=>({name,size:100,state:'uploaded',digest:'sha256:'+digest}))}
  const old={id:495700726,tag_name:'v0.1.2',target_commitish:'7b648f33df08f399905dc4e1897d207f1c5468ae',prerelease:false,draft:false}
  const md=text('README.md')
  const check=(current=latest,previous=[old],readme=md)=>retirePlan(current,[latest,...previous],readme,digest)
  assert.deepEqual(check(),[old.id])
  assert.deepEqual(check(latest,[]),[])
  for(const patch of [{tag_name:'v9'},{id:123},{target_commitish:'otro'},{prerelease:true},{draft:true}]){
    assert.throws(()=>check({...latest,...patch}))
    assert.throws(()=>check(latest,[{...old,...patch}]))
  }
  assert.throws(()=>check(latest,[old,{...old,id:123}]))
  assert.throws(()=>check({...latest,assets:latest.assets.slice(1)}))
  assert.throws(()=>check({...latest,assets:latest.assets.map(a=>({...a,digest:'sha256:'+'b'.repeat(64)}))}))
  assert.throws(()=>check(latest,[old],md.replace('windows-x86_64.exe','incorrecto.exe')))
  assert.throws(()=>check(latest,[old],md+' /releases/download/v0.1.2/old'))
})

test('REL37C la retirada verifica las descargas, la portada y las dos etiquetas',()=>{
  const y=text('.github/workflows/retire.yml')
  review('.github/workflows/retire.yml',file('.github/workflows/retire.yml'))
  assert.ok(y.includes("github.event.before == 'eb32bc68a5d42f279e5eeecbe3b9cc925026bb4c'"))
  let index=-1
  for(const value of ['releases/latest/download/latest.json','/readme','cmp - README.md','/releases/download/v0.1.3/','sha256sum -c SHA256SUMS.txt','git/ref/tags/v0.1.2','git/ref/tags/v0.1.3','pendientes().includes(id)',"'DELETE'",'if(pendientes().length)','releases/latest/download/latest.json']){
    const pos=y.indexOf(value,index+1)
    assert.ok(pos>index,'Falta comprobar '+value)
    index=pos
  }
  assert.doesNotMatch(y,/--cleanup-tag|continue-on-error|git push|secrets\./)
})
