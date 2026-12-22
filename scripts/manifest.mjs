import {readFileSync,statSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {manifest,targets} from '../src/update.mjs'
const folder=process.argv[2]
if(!folder) throw Error('Falta la carpeta de paquetes firmados')
const version=JSON.parse(readFileSync('src-tauri/tauri.conf.json','utf8')).version
const files={}
for(const target of targets){
  const name=target+(target.startsWith('windows')?'.exe':'.app.tar.gz')
  const path=join(folder,name)
  if(!statSync(path).isFile()||!statSync(path).size) throw Error('Artefacto inválido')
  files[target]={name,signature:readFileSync(path+'.sig','utf8')}
}
writeFileSync(join(folder,'latest.json'),JSON.stringify(manifest(version,files),null,2),{flag:'wx'})
