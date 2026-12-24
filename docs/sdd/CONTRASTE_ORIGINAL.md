# Contraste con SIGNA original — respaldos y limpieza local

**Fecha:** 2026-12-22 | **Cambios:** SIGNA-CHG-0003, SIGNA-CHG-0004
**Alcance:** REVISIÓN ESTÁTICA de archivos del repositorio C#/.NET + Avalonia, sin ejecución ni modificación del original.

## Identidad de fuentes y límites

- **FUENTE PRIMARIA LOCAL ACCESIBLE** en esta sesión: `SIGNA-main`, carpeta de referencia explícitamente designada por el usuario. Acceso en modo solo lectura comprobado el 22/12/2026; contiene `src`, `tests`, README, CHANGELOG y solución .NET. El CHANGELOG declara 1.6.12 como versión más reciente allí documentada. No se presupone la disponibilidad en chats futuros: comprobar la ruta antes de nuevas tareas.
- ZIP sustituido por la carpeta local a petición del usuario. Antecedente: `SIGNA_VERSION_RUST.zip` localizado en Library y ZIP NO INSPECCIONADO directamente durante el cambio 0003; ya no es necesario materializarlo para usar la fuente autorizada.
- Evidencia de origen secundaria: repositorio original público [danielpose1996-stack/SIGNA](https://github.com/danielpose1996-stack/SIGNA), commit `70f044766fae07fc7d9e804b5beda1d5d685bb33`. Se contrastaron con la carpeta local 11 de 11 archivos relevantes, exactos por hash de objeto Git calculado sin filtros y sin escritura, comparado con blob SHA devuelto por GitHub en dicho commit. Esta coincidencia confirma identidad de los archivos comparados, no acredita la identidad de todo el árbol ni del ZIP. Se leyeron directamente los métodos locales de respaldo, ensamblaje, reset y pruebas.
- Los tests originales referenciados se leyeron como código, pero su estado de ejecución aquí es NO EJECUTADO. Tampoco se ejecutaron borrados, restauraciones, copias, temporizadores, instaladores ni actualizaciones reales. No se modificó, compiló ni ejecutó el original.

### Manifiesto verificable de archivos de la carpeta local

| Ruta relativa | Hash Git blob local | Hash Git blob del commit consultado | Comparación |
|---|---|---|---|
| src/GestorDocente.Infrastructure/LocalBackupService.cs | 3ec72d75ac26072f83dea87fbe38ec31d6102ec8 | 3ec72d75ac26072f83dea87fbe38ec31d6102ec8 | COINCIDE |
| src/GestorDocente.Infrastructure/AutomaticBackupWriter.cs | 64fd8585ada4be248958aba6a3c29a2d3ac3cda4 | 64fd8585ada4be248958aba6a3c29a2d3ac3cda4 | COINCIDE |
| src/GestorDocente.Application/AutomaticBackupCoordinator.cs | ab7e747bfe2623b5edd5410516796aef49b3621a | ab7e747bfe2623b5edd5410516796aef49b3621a | COINCIDE |
| src/GestorDocente.Infrastructure/SqliteLocalDataResetService.cs | e4fd14557f86c9abd8e4d09c7289f2cc104a04ba | e4fd14557f86c9abd8e4d09c7289f2cc104a04ba | COINCIDE |
| src/GestorDocente.Desktop/Views/MainWindow.axaml.cs | 3744c662e4876cc0093585c120b748e172ff93b7 | 3744c662e4876cc0093585c120b748e172ff93b7 | COINCIDE |
| src/GestorDocente.Desktop/ViewModels/MainViewModel.Backups.cs | 6dc497564357a3c32544b3cd159bcc62795cda4c | 6dc497564357a3c32544b3cd159bcc62795cda4c | COINCIDE |
| src/GestorDocente.Desktop/App.axaml.cs | d205b08f6c2396b63859b8625455d6360a238dd4 | d205b08f6c2396b63859b8625455d6360a238dd4 | COINCIDE |
| src/GestorDocente.Desktop/Views/BackupsView.axaml | 84715344e4aed5d491a2855a73154a470f080e96 | 84715344e4aed5d491a2855a73154a470f080e96 | COINCIDE |
| tests/GestorDocente.Infrastructure.Tests/SimpleLocalBackupTests.cs | 64b936d22e680ff076a259314d0e76c436a896b1 | 64b936d22e680ff076a259314d0e76c436a896b1 | COINCIDE |
| tests/GestorDocente.Infrastructure.Tests/AutomaticBackupStorageTests.cs | 7826911772ad24b6e08a9456e05ee21f416b3c26 | 7826911772ad24b6e08a9456e05ee21f416b3c26 | COINCIDE |
| README.md | 18193008e826e7ad2ea7190806d2f17eb52fd5dc | 18193008e826e7ad2ea7190806d2f17eb52fd5dc | COINCIDE |

La comprobación es reproducible con `git hash-object --no-filters -- <ruta-absoluta>`. No usa `-w`. Estos hashes Git blob no son hashes SHA-256 de archivos de respaldo, que tienen un uso distinto en las pruebas CLR/BKP.
## Comparación entre lo solicitado y la evidencia estática

| Comportamiento | Evidencia del código original consultado | Comparación / estado |
|---|---|---|
| Carpeta predeterminada elegida | `MainWindow.axaml.cs` líneas 287–315: el selector guarda preferencia y el comando manual utiliza BackupFolder; `MainViewModel.Backups.cs` líneas 33–38 guarda mediante servicio. `App.axaml.cs` líneas 53–62 inyecta al coordinador automático lectura de la misma preferencia SQLite. | Coincide con lo solicitado en revisión estática local. El recorrido anterior O-13 no había explicitado destino común y persistencia; se completa como objetivo. Ejecución pendiente. |
| Copias manuales fechadas/únicas, sin sobrescritura | `LocalBackupService.cs` líneas 18–38: fecha/hora + GUID en archivo .aulabk; rechaza carpeta inválida, coincidencia con fuente y destino existente; crea/valida temporal y lo mueve sin opción de sobrescribir; el creador privado utiliza FileMode.CreateNew (139–143). | Coincide en código. TDD BKP-01/BKP-02/BKP-03/BKP-07; no se probó concurrencia ni colisión real. |
| Temporizador automático y destino | `AutomaticBackupCoordinator.cs` líneas 12, 34–88: recibe guardados, programa intervalo de quietud 30 s y tope 2 min, no programa si no hay versión pendiente, consulta carpeta al ejecutar, avisa cuando falta, reintento ante fallo a 1 min. Líneas 118–127 permiten vaciar pendientes al cerrar normalmente si se solicita. `MainWindow.axaml.cs` líneas 21–41 coordina cierre. | Completa detalle del recorrido: los 2 minutos especifican programación bajo cambios continuos, no garantía de terminar una escritura lenta o bloqueada. Confirmar con pruebas de reloj/control de fallos. |
| Rotación segura | `AutomaticBackupWriter.cs` líneas 12–53 lleva índice de automáticos propios, excluye enlaces, verifica hashes, crea y registra nueva antes de borrar la antigua, y conserva 5 propias. Líneas 56–89 validan índice y rutas; no establece borrado por patrón general. | Coincide con solicitud previa, con precisión adicional de propiedad. No elimina manuales/preventivas ni desconocidas según diseño. TDD BKP-05/BKP-06 pendiente. |
| Restauración y preventivas | `MainWindow.axaml.cs` líneas 316–350 inspecciona, confirma y llama Restore; `LocalBackupService.cs` líneas 72–83 coloca preventiva en Recovery junto al catálogo, exige estado seguro y sustituye fuente. | La carpeta predeterminada aplica a manuales y automáticas, no a preventivas. Es importante mantener esta distinción. No se comprobó en ejecución; formato de archivo y compatibilidad efectiva requieren pruebas. |
| Limpiar datos: confirmación, catálogo/configuraciones | `BackupsView.axaml` contiene la acción. `MainWindow.axaml.cs` 352–378 solicita confirmación, cancela sin borrar, coordina copia/operaciones, aplica reset y recrea ViewModel. `SqliteLocalDataResetService.cs` 11–33 exige confirmación/estado inactivo/esquema conocido, ejecuta transacción sobre workspaces, cursos, semestres y preferencias de interfaz/respaldo; intenta compactar tras commit. | Coincide con objetivo RF-014 y el nombre exacto. La preferencia de carpeta se pierde al limpiar; los archivos físicos se conservan. No se puede afirmar recuperación completa, concurrencia o compactación efectiva sin ejecutar. |
| Limpieza conserva archivos del usuario y actualizador | `SqliteLocalDataResetService.cs` 7–33 se limita a operaciones de SQLite y no elimina directorios/archivos externos. `SimpleLocalBackupTests.cs` 59–90 contiene pruebas de confirmación, reset de preferencias, conservación de hashes de manuales, Recovery, copias externas y archivo Update.exe, restauración y fallo SQL/otra instancia. | Existe contrato codificado y pruebas originales para portar; aún NO EJECUTADO. En Rust preservar también automáticas y archivos de cualquier extensión, sin borrar directorios. |
| Exclusión de operaciones simultáneas | `MainViewModel.Backups.cs` 39–46 rechaza operaciones/guardados activos y ediciones pendientes, pausa automáticas y controla interacción; `MainWindow.axaml.cs` 21–41, 352–378 espera y protege cierre; el reset llama RequireIdle. | Preservar diseño seguro; validar races y paths reales en los destinos, no inferir bloqueo perfecto. |
| Distribución original frente a objetivo Rust | `App.axaml.cs` 60–62 compone el actualizador Velopack; README del original describe builds para Windows x64, macOS Intel/Apple Silicon y Ubuntu. | Diferencia **intencional**: Rust se limita a Windows 11/macOS, excluye Ubuntu/Linux y plantea Windows ARM64 nativo; empaquetado/actualización Tauri candidata requiere nueva validación y firmas. No se presupone actualización directa binaria de .NET a Rust ni compatibilidad de datos sin especificar estrategia. |

## Localizadores de fuente (commit fijado, lectura estática)

- [LocalBackupService.cs](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/src/GestorDocente.Infrastructure/LocalBackupService.cs)
- [AutomaticBackupWriter.cs](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/src/GestorDocente.Infrastructure/AutomaticBackupWriter.cs)
- [AutomaticBackupCoordinator.cs](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/src/GestorDocente.Application/AutomaticBackupCoordinator.cs)
- [SqliteLocalDataResetService.cs](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/src/GestorDocente.Infrastructure/SqliteLocalDataResetService.cs)
- [MainWindow.axaml.cs](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/src/GestorDocente.Desktop/Views/MainWindow.axaml.cs)
- [MainViewModel.Backups.cs](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/src/GestorDocente.Desktop/ViewModels/MainViewModel.Backups.cs)
- [App.axaml.cs](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/src/GestorDocente.Desktop/App.axaml.cs)
- [BackupsView.axaml](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/src/GestorDocente.Desktop/Views/BackupsView.axaml)
- [SimpleLocalBackupTests.cs](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/tests/GestorDocente.Infrastructure.Tests/SimpleLocalBackupTests.cs) (lectura, no ejecución)
- [AutomaticBackupStorageTests.cs](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/tests/GestorDocente.Infrastructure.Tests/AutomaticBackupStorageTests.cs) (lectura, no ejecución)
- [README.md](https://github.com/danielpose1996-stack/SIGNA/blob/70f044766fae07fc7d9e804b5beda1d5d685bb33/README.md)

## Pendiente necesario antes de portar
Usar SIGNA-main como referencia primaria en futuras especificaciones; verificar ruta y hash de los archivos que se consulten (si la carpeta cambia, registrar nueva revisión). Mapear pruebas originales de respaldo/restauración/limpieza a las pruebas Rust; ejecutar solo sobre archivos temporales en ambos sistemas. Si se detecta divergencia de comportamiento, registrar decisión de alcance y actualizar SDD antes de TDD. No modificar el original ni operar sobre datos reales. No requiere materializar el ZIP.
