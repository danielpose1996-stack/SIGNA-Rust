# Instalación y actualización del cliente

**SIGNA-CHG-0006 · Especificación y procedimiento de validación. Ninguna combinación certificada.** La matriz detallada PLAT-01 a PLAT-12 y los pasos COMP/UPD están en [COMPATIBILIDAD_RELEASES.md](COMPATIBILIDAD_RELEASES.md). Los mínimos son decisiones de soporte del producto.

| Sistema previsto | CPU | Instalación inicial | Archivo de actualización |
|---|---|---|---|
| Windows 11 desde 24H2 Enterprise/Education o 25H2 Home/Pro | x64 | NSIS por usuario | windows-x86_64.exe |
| Windows 11 con los mismos mínimos y 26H1 solo en equipos adecuados | ARM64 | NSIS por usuario | windows-aarch64.exe |
| macOS 15 y 26 en equipos admitidos | Intel | DMG con .app | darwin-x86_64.app.tar.gz |
| macOS 15, 26 y 27 en equipos admitidos | Apple Silicon | DMG con .app | darwin-aarch64.app.tar.gz |

Se excluyen Windows 10, Linux, 32 bits y arquitecturas emuladas como objetivos de aceptación. En Windows el hook NSIS comprueba edición y compilaciones 26100/26200. Validar expresamente que el proceso actualizado no omita el control ni desinstale la versión previa antes de rechazar una plataforma no apta. En Mac se fija el mínimo 15.0. El empaquetado por sí solo no valida el modelo de equipo.

## Usuario final

- Windows. Descargar desde la versión estable oficial y comprobar editor y arquitectura antes de ejecutar el instalador. Se prevé incluir WebView2 Evergreen offline para una instalación por usuario. Verificar el caso de runtime ausente sin internet, fallo del instalador secundario, espacio insuficiente y políticas que impiden instalar. Conservar la versión anterior si falla y registrar el código de salida en el entorno de pruebas.
- Mac. Abrir el DMG, copiar la aplicación en Aplicaciones y ejecutarla desde un destino con permiso de actualización. Utiliza el WebKit de macOS. Comprobar Gatekeeper, cuarentena, firma Developer ID, notarización y permisos. Si la identidad falla, detenerse sin retirar protecciones.
- El usuario final no instala Node, npm, Rust, MSVC, Xcode ni SQLite. La consulta y descarga requieren internet. Los datos académicos y los respaldos se procesan localmente.

## Paquetes y canal estable

Se consultaron [catálogo Tauri](https://v2.tauri.app/releases/), [requisitos](https://v2.tauri.app/start/prerequisites/), [distribución](https://v2.tauri.app/distribute/), [actualizador](https://v2.tauri.app/plugin/updater/), [instaladores Windows](https://v2.tauri.app/distribute/windows-installer/), [Angular](https://angular.dev/reference/versions), [Windows](https://learn.microsoft.com/windows/release-health/windows11-release-information) y [ejecutores GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). La selección documental de versiones está en el cambio 0006. También se fijaron diálogo 2.9.0, proceso 2.4.0 e instancia única 2.5.5. Revalidar catálogo y compatibilidad del árbol resuelto al compilar.

1. Preparar una rama desde el main vigente de SIGNA-Rust. Revisar archivos y autorizar la subida. Asociar los cambios de SDD con el SHA y la siguiente versión semántica superior. Sincronizar package.json, Cargo.toml, tauri.conf.json y lockfiles. Registrar las verificaciones de la matriz por SHA.
2. CI de comprobación sin publicación ni credenciales de firma. El flujo de este lote instala dependencias y ejecuta pruebas, comprobaciones de tipos, compilación, Clippy, empaquetado sin artefactos del actualizador y formato en cuatro ejecutores. La compilación Windows x64 en servidor no certifica Windows cliente. Ejecutar también el conjunto en equipos de destino. Para validar localmente usar `npm run tauri -- build --bundles nsis` en Windows y `npm run tauri -- build --bundles app,dmg` en Mac, con el target nativo de la matriz.
3. Solo después de autorización específica, disponer fuera del repositorio de la identidad de firma nativa, notarización de Apple y claves del actualizador. La firma de plataforma y la firma del plugin son controles distintos. El primer cliente actualizable ya debe incorporar la clave pública correcta mediante SIGNA_UPDATER_PUBLIC_KEY en compilación. Sin ella el complemento no se registra y el cliente informa del canal inactivo. No distribuir el paquete de validación como primera versión.
4. La construcción autorizada usaría el perfil adicional `--config src-tauri/release.json` con createUpdaterArtifacts activo y la clave de firma entregada al CLI por el entorno protegido del operador. No escribir material privado en código, argumentos, logs o artefactos. La publicación pública queda fuera de esta automatización. Falta verificar la configuración firmada y el manejo de claves en el entorno autorizado.
5. Reunir en una carpeta aislada los cuatro archivos de actualización de la tabla y sus archivos de firma adjuntos con el mismo nombre más .sig. Conservar además ambos DMG. `npm run manifest -- RUTA` arma latest.json sin sobrescribir. Solo valida presencia y nombres. La comprobación criptográfica corresponde al plugin en el cliente. Validar las firmas con el cliente de pruebas y exigir que falle una copia alterada antes de aprobar el conjunto.
6. Tras autorización de publicación, preparar una release estable vX.Y.Z con esos archivos, notas, versión de esquema y el manifiesto único. Evitar que un borrador o versión preliminar se convierta en latest. No apuntar al repositorio original. El cliente consulta por HTTPS [latest.json](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/latest/download/latest.json) bajo demanda, exige versión superior estable y pide confirmación. En Windows el instalador puede terminar el proceso antes de que se ejecute relaunch. Un commit o una etiqueta por sí solos no distribuyen nada.

## Prueba repetible por destino

Utilizar perfil desechable con solo datos ficticios. Registrar sistema, compilación, CPU nativa, versión WebView, versión de origen y destino, hash de los paquetes y resultados. No guardar capturas de personas reales.

| Ensayo | Acciones | Resultado exigido |
|---|---|---|
| Instalación limpia | Instalar sin herramientas de desarrollo. Reiniciar y abrir sin red. | Se abre un catálogo vacío. Funciona en modo local. |
| Rechazo | Sistema anterior, CPU equivocada, permiso denegado, almacenamiento insuficiente. | Mensaje accionable y datos originales intactos. |
| Preservación | Crear período, materia, contactos, notas y asistencia. Cambiar apariencia, seleccionar carpeta y generar copias. Cerrar y volver a abrir. | Mismos valores, ruta y archivos. Registrar recuentos y hashes antes de actualizar. |
| N a N+1 | Consultar, cancelar, repetir y aceptar actualización firmada. Reiniciar. | Nueva versión, misma identidad app.signa.rust, catálogo y ajustes preservados. Comparar copias, datos y referencias. |
| Sin actualización | Igual versión, anterior, preliminar, plataforma ausente, sin conexión, 404 o JSON roto. | No se instala. La app sigue disponible y permite reintentar. |
| Integridad | Firma ausente o incorrecta, otro firmante, truncar descarga y modificar un paquete de ensayo. | El plugin impide instalación. No se reinicia ni se cambia el catálogo. |
| Interrupción | Cortar red o negar permisos durante instalación, segunda instancia y bloqueo de archivo. | Verificar arranque previo o recuperación documentada. No asumir reversión automática. |
| Esquema | Simular esquema superior, restauración incompleta y copia preventiva fallida. | Rechazo antes de modificar datos. Sin migraciones destructivas. |

El catálogo se ubica en app_local_data_dir bajo el identificador estable. El código de instalación no debe sustituirlo. Mantener copias verificadas antes de cambios de esquema. Ante fallo de versión, detener distribución, conservar la copia original y corregir con una versión superior. Probar cualquier recuperación en un perfil aislado antes de utilizarla en producción. No prometer downgrade ni migración del original.

## Verificación específica de la identidad visual · 0022

La verificación de la rama del lote utiliza permisos de lectura. El objetivo es compilar y comprobar los cuatro destinos sin exponer paquetes sin firmar. Se requiere evidencia independiente de instalación para cada familia. En una instalación limpia comprobar el icono del EXE, ventana, barra de tareas, accesos creados en Escritorio e Inicio y asistente NSIS. Repetir tras actualizar. En macOS comprobar el paquete de Aplicaciones y el Dock tras abrir desde Aplicaciones. Verificar en escala normal y alta, fondos claros y oscuros, sin confundir cachés de accesos anteriores con el recurso integrado.

Antes de publicar, comprobar en Windows que el ejecutable y el instalador tienen firma Authenticode válida del editor esperado con marca de tiempo. En macOS verificar la aplicación con codesign y Gatekeeper, adjuntar la notarización y validarla en el DMG. Comprobar por separado la firma del actualizador con una actualización válida y otra alterada. Si falta una identidad, una firma o una prueba crítica, detener la publicación. No subir material privado ni desactivar protecciones. Referencias oficiales de Tauri para [Windows](https://v2.tauri.app/distribute/sign/windows/), [macOS](https://v2.tauri.app/distribute/sign/macos/) y [actualizador](https://v2.tauri.app/plugin/updater/).

## Excepción de evaluación autorizada · 0024

Con la modificación 0025, el avance autorizado de main desde ef8b97c puede generar v0.1.0-preview.1. Consultar los nombres de archivo del README. La entrega pública se limita a cuatro instaladores y sus sumas. Solo usar datos ficticios, con autorización de instalación del equipo y tras comprobar la descarga. Windows puede presentar SmartScreen y Mac puede impedir la apertura del paquete. El código fuente y la licencia MIT no garantizan una instalación sin avisos. La preliminar no activa el canal de actualizaciones. El flujo normal de firma sigue siendo obligatorio para la versión estable.
