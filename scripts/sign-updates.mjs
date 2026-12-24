import {execFileSync} from 'node:child_process'
import {lstatSync,readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {targets} from '../src/update.mjs'

const occupied=path=>lstatSync(path,{throwIfNoEntry:false})!==undefined

export function signUpdates(folder,key,run){
  if(!folder || !lstatSync(folder).isDirectory())throw Error('Indica una carpeta de entrega local.')
  const dir=resolve(folder)
  const version=JSON.parse(readFileSync('src-tauri/tauri.conf.json','utf8')).version
  const pinned=readFileSync('src-tauri/updater.pub','utf8').trim()
  if(readFileSync(key+'.pub','utf8').trim()!==pinned)throw Error('La clave pública local no coincide con SIGNA.')
  if(occupied(join(dir,'latest.json')))throw Error('Ya hay un manifiesto. Usa una carpeta nueva.')
  const packages=targets.map(target=>{
    const path=join(dir,target+(target.startsWith('windows')?'.exe':'.app.tar.gz'))
    const st=lstatSync(path)
    if(!st.isFile()||!st.size||occupied(path+'.sig'))throw Error('Revisa el paquete o la firma previa de '+target)
    return path
  })
  for(const path of packages){
    run(['node_modules/@tauri-apps/cli/tauri.js','signer','sign','--private-key-path',key,'--app-version',version,path])
  }
  run(['scripts/manifest.mjs',dir])
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const env={...process.env}
  for(const name of Object.keys(env))if(/^TAURI_SIGNING_/i.test(name))delete env[name]
  signUpdates(process.argv[2],join(homedir(),'.tauri','signa.key'),args=>{
    execFileSync(process.execPath,args,{stdio:'inherit',env})
  })
}
