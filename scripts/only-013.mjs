// Autorización específica de 0037. Conservar las etiquetas y el código.
const previous={id:495700726,tag_name:'v0.1.2',target_commitish:'7b648f33df08f399905dc4e1897d207f1c5468ae'}
const revision='eb32bc68a5d42f279e5eeecbe3b9cc925026bb4c'
const base='https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.3/'
const windows=['windows-x86_64.exe','windows-aarch64.exe']
const mac=['darwin-aarch64.app.tar.gz','darwin-x86_64.app.tar.gz']
const downloads=[...windows,'SIGNA-macos-x64.dmg','SIGNA-macos-arm64.dmg','SHA256SUMS.txt']
const expected=[...downloads,...mac,'latest.json',...[...windows,...mac].map(n=>n+'.sig')]
const stable=r=>r.draft===false&&r.prerelease===false
const current=r=>stable(r)&&r.tag_name==='v0.1.3'&&r.target_commitish===revision

export function retirePlan(latest,releases,readme,manifestHash){
  if(!current(latest)||!releases.some(r=>r.id===latest.id&&current(r))){
    throw Error('La nueva entrega aún no es la versión principal verificada')
  }
  const assets=latest.assets
  if(assets.length!==expected.length||!expected.every(name=>assets.some(a=>
    a.name===name&&a.state==='uploaded'&&a.size>0&&/^sha256:[a-f0-9]{64}$/.test(a.digest)
  )))throw Error('Inventario de descargas incorrecto')
  if(!/^[a-f0-9]{64}$/.test(manifestHash)||assets.find(a=>a.name==='latest.json').digest!=='sha256:'+manifestHash)
    throw Error('El manifiesto difiere del verificado')
  if(!downloads.every(name=>readme.includes(']('+base+name+')'))||readme.includes('/releases/download/v0.1.2/'))
    throw Error('La portada aún no tiene los enlaces correctos')
  const others=releases.filter(r=>r.id!==latest.id)
  if(others.length>1||others.some(r=>!stable(r)||r.id!==previous.id||r.tag_name!==previous.tag_name||r.target_commitish!==previous.target_commitish))
    throw Error('Se detectó una publicación ajena a la autorización')
  return others.map(r=>r.id)
}
