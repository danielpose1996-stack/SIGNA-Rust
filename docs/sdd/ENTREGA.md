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

- Windows. Descargar desde la versión estable oficial y comprobar editor y arquitectura antes de ejecutar el instalador. Desde 0.1.2 se usa el WebView2 disponible. Si falta, el instalador por usuario necesita internet para descargarlo. Si falla, restablecer la conexión y volver a ejecutar el instalador sin desinstalar la versión anterior. Verificar el caso de runtime ausente sin internet, fallo del instalador secundario, espacio insuficiente y políticas que impiden instalar. Conservar la versión anterior si falla y registrar el código de salida en el entorno de pruebas.
- Mac. Abrir el DMG, copiar la aplicación en Aplicaciones y ejecutarla desde un destino con permiso de actualización. Utiliza el WebKit de macOS. Comprobar Gatekeeper, cuarentena, firma Developer ID, notarización y permisos. Si la identidad falla, detenerse sin retirar protecciones.
- El usuario final no instala Node, npm, Rust, MSVC, Xcode ni SQLite. La consulta y descarga requieren internet. Los datos académicos y los respaldos se procesan localmente.

## Paquetes y canal estable

Se consultaron [catálogo Tauri](https://v2.tauri.app/releases/), [requisitos](https://v2.tauri.app/start/prerequisites/), [distribución](https://v2.tauri.app/distribute/), [actualizador](https://v2.tauri.app/plugin/updater/), [instaladores Windows](https://v2.tauri.app/distribute/windows-installer/), [Angular](https://angular.dev/reference/versions), [Windows](https://learn.microsoft.com/windows/release-health/windows11-release-information) y [ejecutores GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). La selección documental de versiones está en el cambio 0006. También se fijaron diálogo 2.9.0, proceso 2.4.0 e instancia única 2.5.5. Revalidar catálogo y compatibilidad del árbol resuelto al compilar.

1. Preparar una rama desde el main vigente de SIGNA-Rust. Revisar archivos y autorizar la subida. Asociar los cambios de SDD con el SHA y la siguiente versión semántica superior. Sincronizar package.json, Cargo.toml, tauri.conf.json y lockfiles. Registrar las verificaciones de la matriz por SHA.
2. CI de comprobación sin publicación ni credenciales de firma. El flujo de este lote instala dependencias y ejecuta pruebas, comprobaciones de tipos, compilación, Clippy, empaquetado sin artefactos del actualizador y formato en cuatro ejecutores. La compilación Windows x64 en servidor no certifica Windows cliente. Ejecutar también el conjunto en equipos de destino. Para validar localmente usar `npm run tauri -- build --bundles nsis` en Windows y `npm run tauri -- build --bundles app,dmg` en Mac, con el target nativo de la matriz.
3. El cliente 0.1.1 incorpora src-tauri/updater.pub durante la compilación. Solo se permite la clave pública comprobada. La clave privada y su contraseña se conservan fuera de los repositorios, de GitHub y del instalador. No regenerar el par entre versiones. Para distribución estable obtener y comprobar también las firmas nativas y la notarización.
4. Para una futura entrega estable, aumentar la versión interna en los metadatos y archivos de bloqueo antes de compilar. Producir los cuatro paquetes de la tabla en equipos de compilación de confianza. Usar los ejecutables NSIS finales y, para Mac, el .app.tar.gz de actualización con la aplicación final firmada y notarizada dentro del archivo. El DMG de instalación inicial no reemplaza ese archivo. En un entorno protegido, Tauri admite el perfil adicional `--config src-tauri/release.json` con generación de artefactos de actualización activa. La compilación pública de evaluación no usa secretos ni ese perfil.
5. Verificar el origen, plataforma, versión y las sumas de los cuatro paquetes. Preparar un directorio aislado fuera de Git, con los nombres exactos de la tabla. Si no tienen firma del actualizador, el titular puede ejecutar desde la raíz `npm.cmd run sign:updates -- "D:\Entregas\SIGNA"` con su par local previamente generado en la carpeta .tauri de su perfil. Introducir la contraseña únicamente en el prompt de Tauri. El script exige la misma clave pública y una carpeta sin firmas previas. Invoca a la CLI con la versión y, tras las cuatro firmas, genera latest.json. Si los cuatro paquetes ya vienen firmados, conservar los .sig junto a cada archivo y usar directamente `npm.cmd run manifest -- "D:\Entregas\SIGNA"`. El verificador de Rust, ejecutado con Cargo y las dependencias bloqueadas, comprueba las firmas, las versiones y las URL antes de crear el manifiesto sin sobrescribirlo. Si una operación queda a medias, conservar los archivos y preparar una nueva carpeta limpia. Probar una actualización en cada destino y el rechazo de un paquete alterado antes de la autorización final.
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

## Preliminar con clave pública · 0027

El responsable autorizó v0.1.1-preview.1 para evaluación en las cuatro arquitecturas desde main. El disparador de publicación está limitado al avance desde cadc2b4 y no se usa para publicaciones posteriores. El cliente 0.1.0 no puede actualizarse por sí mismo. La nueva preliminar de instalación manual prepara el canal para una versión posterior firmada, por ejemplo 0.1.2. No publicar la preliminar como estable ni reutilizar el mismo número de versión para intentar actualizar.

## Sustitución de la versión recomendada

Aplicar [SIGNA-CHG-0028](changes/SIGNA-CHG-0028.md) en cada entrega estable.

1. Preparar un borrador con versión superior a la instalada y a la última estable. Conservar el historial de código y las etiquetas. Nunca reutilizar una etiqueta para otros binarios.
2. Verificar los cuatro paquetes de actualización, sus firmas de Tauri con la versión incluida y las URL de latest.json. Verificar aparte las firmas de plataforma, la notarización de Mac, la instalación y la actualización conservando el catálogo, las preferencias y los respaldos.
3. Si falla algún control, conservar la descarga principal vigente. Si aún no existe una estable aprobada, mantener identificadas las preliminares como pruebas.
4. Tras autorización de la entrega concreta, promover la nueva estable a Latest. Dirigir la descarga principal del README a la versión estable vigente. Comprobar que /releases/latest y /releases/latest/download/latest.json identifican la misma versión y que cada arquitectura recibe el paquete correcto. Registrar versión, commit, sumas y resultados. La instalación desde SIGNA requiere confirmación del docente.

5. Tras verificar la publicación y actualizar la portada, aplicar [SIGNA-CHG-0033](changes/SIGNA-CHG-0033.md). Solo la nueva publicación debe permanecer en Releases. Conservar las etiquetas de código y registrar la verificación de las descargas retiradas.

Para 0.1.2 el titular autorizó la excepción de certificados de plataforma especificada en [SIGNA-CHG-0031](changes/SIGNA-CHG-0031.md). Los paquetes del actualizador requieren firma local de Tauri. Los instaladores carecen de certificado de editor de Windows y notarización de Apple. La prueba manual en el equipo final queda a cargo del titular.
