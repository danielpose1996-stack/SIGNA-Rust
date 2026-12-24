// Esta lista cerrada corresponde únicamente a la promoción de la versión 0.1.2.
const previous=new Map([[495598769,'v0.1.0-preview.1'],[495638933,'v0.1.1-preview.1']])
const base='https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.2/'
const windows=['windows-x86_64.exe','windows-aarch64.exe']
const mac=['darwin-aarch64.app.tar.gz','darwin-x86_64.app.tar.gz']
const downloads=[...windows,'SIGNA-macos-x64.dmg','SIGNA-macos-arm64.dmg','SHA256SUMS.txt']
const expected=[...downloads,...mac,'latest.json',...[...windows,...mac].map(n=>n+'.sig')]

export function retirePlan(latest,releases,readme,manifestHash){
  if(latest.tag_name!=='v0.1.2'||latest.draft!==false||latest.prerelease!==false||
     !releases.some(r=>r.id===latest.id&&r.tag_name===latest.tag_name&&r.draft===false&&r.prerelease===false)){
    throw Error('No se ha confirmado la versión principal')
  }
  const assets=latest.assets
  if(assets.length!==expected.length||!expected.every(name=>assets.some(a=>
    a.name===name&&a.state==='uploaded'&&a.size>0&&/^sha256:[a-f0-9]{64}$/.test(a.digest)
  )))throw Error('Faltan archivos de la entrega')
  if(!/^[a-f0-9]{64}$/.test(manifestHash)||assets.find(a=>a.name==='latest.json').digest!=='sha256:'+manifestHash)
    throw Error('El manifiesto publicado no es el verificado')
  if(!downloads.every(name=>readme.includes(']('+base+name+')'))||readme.includes('/releases/download/v0.1.1-')||readme.includes('/releases/download/v0.1.0-'))
    throw Error('La portada todavía no enlaza las descargas correctas')
  return releases.filter(r=>r.id!==latest.id).map(r=>{
    if(!previous.has(r.id)||previous.get(r.id)!==r.tag_name||r.draft!==false||r.prerelease!==true)
      throw Error('Se detectó una publicación distinta de las autorizadas')
    return r.id
  })
}
