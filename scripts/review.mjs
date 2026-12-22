import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

// Huellas de los únicos recursos binarios permitidos, reproducidos con scripts/icon.mjs.
const icons=new Map([
  ['src-tauri/icons/icon.ico','00836114ac90b36e6be32612e329a740940755f504e0117a26f03c91c10370cc'],
  ['src-tauri/icons/icon.png','89601f5d6eff13226fac299371bbfd4569c03d8dd2f561a4cb5e3ca1d00736b4']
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
  const allowed=/^(?:(?:docs\/sdd\/(?:changes\/)?[\w-]+\.md)|(?:(?:AGENTS|README)\.md)|\.gitignore|\.github\/workflows\/verify\.yml|(?:package(?:-lock)?|tsconfig|angular)\.json|(?:scripts|tests)\/[\w.-]+\.(?:mjs|ps1)|src\/[\w.-]+\.(?:ts|mjs|css|html)|src-tauri\/(?:Cargo\.(?:toml|lock)|build\.rs|tauri\.conf\.json|release\.json|icons\/icon\.(?:ico|png)|installer\/hooks\.nsh|capabilities\/main\.json|(?:src|tests)\/[\w-]+\.(?:rs|sql)))$/
  if(!allowed.test(path) || path.includes('.local.')) throw Error('Ruta fuera de revisión: '+path)
  if(mode!=='100644') throw Error('Modo inesperado: '+path)
  if(icons.has(path)){
    if(createHash('sha256').update(bytes).digest('hex')!==icons.get(path)) throw Error('Icono inesperado: '+path)
    return
  }
  const text=typeof bytes==='string'?bytes:new TextDecoder('utf-8',{fatal:true}).decode(bytes)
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
