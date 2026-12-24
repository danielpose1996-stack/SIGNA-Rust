import {lstatSync,readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {manifest,targets} from '../src/update.mjs'

const folder=process.argv[2]
if(!folder || !lstatSync(folder).isDirectory()) throw Error('Falta la carpeta de paquetes firmados')
const version=JSON.parse(readFileSync('src-tauri/tauri.conf.json','utf8')).version
const files={}
for(const target of targets){
  const name=target+(target.startsWith('windows')?'.exe':'.app.tar.gz')
  const path=join(folder,name)
  const pkg=lstatSync(path)
  if(!pkg.isFile()||!pkg.size)throw Error('Artefacto inválido para '+target)
  const sig=lstatSync(path+'.sig')
  if(!sig.isFile()||sig.size>16384)throw Error('Firma inválida para '+target)
  const signature=readFileSync(path+'.sig','utf8').trim()
  if(!signature || Buffer.from(signature,'base64').toString('base64')!==signature){
    throw Error('Firma inválida para '+target)
  }
  files[target]={name,signature}
}
const json=JSON.stringify(manifest(version,files),null,2)
const result=spawnSync('cargo',['run','--locked','--manifest-path','src-tauri/Cargo.toml',
  '--example','verify_updates','--',resolve(folder)],{input:json,stdio:['pipe','inherit','inherit']})
if(result.error)throw result.error
if(result.status!==0)throw Error('No se pudo verificar la entrega. No se creó latest.json.')
writeFileSync(join(folder,'latest.json'),json,{flag:'wx'})
