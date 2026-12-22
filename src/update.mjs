const stable=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
function newer(version,current) {
  if (!stable.test(version)||!stable.test(current)) return false
  const a=version.split('.').map(BigInt), b=current.split('.').map(BigInt)
  const index=a.findIndex((n,i)=>n!==b[i])
  return index>=0 && a[index]>b[index]
}
export async function upgrade(enabled,check,confirm,restart) {
  if(!enabled) return 'disabled'
  const update=await check({timeout:15000})
  try {
    if(!update || !newer(update.version,update.currentVersion)) return 'current'
    if(!await confirm(update.version)) return 'cancelled'
    // El plugin verifica la firma antes de entregar el paquete al instalador.
    await update.downloadAndInstall()
    await restart()
    return 'installed'
  } finally {
    await update?.close?.()
  }
}
export const targets=['windows-x86_64','windows-aarch64','darwin-x86_64','darwin-aarch64']
export function manifest(version,files) {
  if(!stable.test(version)) throw Error('Se requiere una versión estable')
  const platforms={}
  for(const target of targets){
    const file=files[target]
    const suffix=target.startsWith('windows')?'.exe':'.app.tar.gz'
    if(!file?.signature?.trim() || !/^[\w.-]+$/.test(file.name) || file.name!==target+suffix)
      throw Error('Firma o artefacto ausente para '+target)
    platforms[target]={url:'https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v'+version+'/'+file.name,signature:file.signature.trim()}
  }
  return {version,platforms}
}
