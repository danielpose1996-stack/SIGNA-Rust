import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

// Huellas de los únicos recursos binarios permitidos, reproducidos con scripts/icon.mjs.
const icons=new Map([
  ['src-tauri/icons/128x128.png','b81e286f1ac7e252df7ae534eb02f14595aa9241f4d7fdead605da3f9412a576'],
  ['src-tauri/icons/128x128@2x.png','494242fccb48ce4cdbcb3263a56361dc17c3d2a1418ae95a3e01e34bae456cb4'],
  ['src-tauri/icons/32x32.png','5f11b4cba238b3c86e6e3ff1a5a1b1ea2e0808e40c11f235862988c6e4501f71'],
  ['src-tauri/icons/512x512.png','aaf817945068592e568cf90efe46396fcbb4cf3477b663ef660d2c38e93e2c8e'],
  ['src-tauri/icons/64x64.png','638d889b0e31c4260f79308a4971a2e905007ba65910bf13b2d4d4eb5abac41f'],
  ['src-tauri/icons/icon.icns','65bc74bdd939fce4215ef75b3203755833ad9c7e437949b5c6337fa4aefc63be'],
  ['src-tauri/icons/icon.ico','3050c78018b325518e815163e33f83e30af8d85adc069609a4cb1d8be96c666a'],
  ['src-tauri/icons/icon.png','791c950ac5247877acfc0a02228190ee952afdd3774d9994faafc2bd333b8762'],
  ['src/brand/escudo.png','0fa12460e40e804a908edccba78900f76f41c04085c477ae9a9ef2835702c9ed'],
  ['src/brand/grado.png','615d5736b6238ebd0cfe8e85487fc0b1b30c824b6f872ada626932d57cc41553'],
  ['src/brand/lectura.png','988402d1398768f6007dd3a73272d616b034109df057f62e7622b240a3176f99'],
  ['src/brand/verificado.png','6adb62f002ce626a37e46fbaaaefddd58b382d90964ed6f6ed410664d7be6c93']
])
const patterns=[
  /[A-Z]:[\\/]Users[\\/]|\/(?:Users|home)\/[^/]+\/|libfile[_-][\w-]{12,}/i,
  /-----BEGIN [^-]*PRIVATE KEY-----|(?:gh[pousr]_|github_pat_)[a-z0-9_]{24,}/i,
  /(?:sk-(?:proj-|ant-)?|xox[baprs]-|glpat-|npm_|sk_live_|rk_live_)[\w-]{16,}/i,
  /(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[\w-]{35}/,
  /\b(?:bearer|basic)\s+[\w.+/=-]{12,}|:\/\/[^/\s:@]+:[^/\s@]+@/i,
  /\b(?:api[_-]?key|client[_-]?secret|secret[_-]?key|password|passwd|access[_-]?token|auth[_-]?token|private[_-]?key|token|secret)["']?\s*[:=]\s*(?:["'][^"'\r\n]{4,}["']|[\w+/-]{12,})/i,
  /\beyJ[\w-]{6,}\.[\w-]{8,}\.[\w-]{8,}/,
  /[\w.+-]+@(?!example\.invalid\b)[\w-]+\.[a-z]{2,}\b|\b3\d{9}\b/i
]

export function review(path,bytes,mode='100644') {
  if(path==='src-tauri/updater.pub'){
    if(mode!=='100644'||createHash('sha256').update(bytes).digest('hex')!=='14a66d67e9197ba42986eecc5aaf6be541f0da2e8cfa04e12d462b9003b0aa7b'){
      throw Error('Clave pública inesperada')
    }
    return
  }
  const allowed=/^(?:(?:docs\/sdd\/(?:changes\/)?[\w-]+\.md)|(?:(?:AGENTS|README)\.md)|\.gitignore|\.github\/workflows\/(?:verify|preview|candidate|promote|retire)\.yml|(?:package(?:-lock)?|tsconfig|angular)\.json|(?:scripts|tests)\/[\w.-]+\.(?:mjs|ps1)|src\/[\w.-]+\.(?:ts|mjs|css|html)|src-tauri\/(?:Cargo\.(?:toml|lock)|build\.rs|tauri\.conf\.json|release\.json|installer\/hooks\.nsh|examples\/verify_updates\.rs|capabilities\/main\.json|(?:src|tests)\/[\w-]+\.(?:rs|sql)))$/
  if((!icons.has(path) && !allowed.test(path) && path!=='Iniciar-SIGNA.cmd' && path!=='LICENSE') || path.includes('.local.')) throw Error('Ruta fuera de revisión: '+path)
  if(mode!=='100644') throw Error('Modo inesperado: '+path)
  if(icons.has(path)){
    if(createHash('sha256').update(bytes).digest('hex')!==icons.get(path)) throw Error('Icono inesperado: '+path)
    return
  }
  let text=typeof bytes==='string'?bytes:new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  // Examinar el resto del archivo, incluso en las líneas con coincidencias conocidas.
  if(['src-tauri/tauri.conf.json','src-tauri/src/main.rs','scripts/review.mjs'].includes(path)){
    text=text.replaceAll(/(?<=icons\/)128x128@2x\.png(?=["'])/g,'icon-retina.png')
  }
  if(path==='package-lock.json'){
    text=text.replace(/^\s*"@inquirer\/pass[w]ord": "\^5\.3\.0",?\s*$/gm,'')
  }
  if(text.includes('\0') || patterns.some(re=>re.test(text))) throw Error('Contenido para inspección privada: '+path)
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const git=(...args)=>execFileSync('git',args,{maxBuffer:10*1024**2})
  const tree=git('write-tree').toString().trim()
  const entries=git('ls-tree','-r','-z',tree).toString().split('\0').filter(Boolean)
  if(!entries.length) throw Error('Índice vacío')
  const paths=[]
  for(const entry of entries){
    const [meta,path,...extra]=entry.split('\t')
    const [mode,type,sha]=meta.split(' ')
    if(extra.length || type!=='blob') throw Error('Entrada no admitida')
    review(path,git('cat-file','blob',sha),mode)
    paths.push(path)
  }
  if(git('write-tree').toString().trim()!==tree) throw Error('Índice modificado durante la revisión')
  process.stdout.write(paths.join('\n')+'\n')
}
