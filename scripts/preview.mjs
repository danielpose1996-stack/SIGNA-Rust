import {constants,copyFileSync,lstatSync,mkdirSync,readdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const targets=new Map([
  ['x86_64-pc-windows-msvc','windows-x64'],
  ['aarch64-pc-windows-msvc','windows-arm64'],
  ['x86_64-apple-darwin','macos-x64'],
  ['aarch64-apple-darwin','macos-arm64']
])
export function stage(target,root='src-tauri/target',dest='entrega'){
  const platform=targets.get(target)
  if(!platform)throw Error('Destino desconocido')
  const win=platform.startsWith('windows')
  const folder=join(root,target,'release','bundle',win?'nsis':'dmg')
  const candidates=readdirSync(folder).filter(p=>win?/\.exe$/i.test(p):/\.dmg$/i.test(p))
  if(candidates.length!==1 || (win&&!/-setup\.exe$/i.test(candidates[0])))throw Error('Se esperaba un instalador único')
  const src=join(folder,candidates[0])
  if(!lstatSync(src).isFile())throw Error('Se requiere un archivo regular')
  const b=readFileSync(src)
  const valid=b.length>=512&&(win
    ? b.toString('ascii',0,2)==='MZ'&&b.toString('ascii',b.readUInt32LE(60),b.readUInt32LE(60)+4)==='PE\0\0'
    : b.toString('ascii',b.length-512,b.length-508)==='koly')
  if(!valid)throw Error('Formato de instalador inesperado')
  mkdirSync(dest,{recursive:true})
  copyFileSync(src,join(dest,'SIGNA-'+platform+(win?'.exe':'.dmg')),constants.COPYFILE_EXCL)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)stage(process.argv[2])
