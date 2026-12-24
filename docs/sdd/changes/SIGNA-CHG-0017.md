# SIGNA-CHG-0017 · Guardado, seguimiento y reportes del docente

23/12/2026 · RF-001–014, BKP-01–07 y BKP-11, COMP-05/09. Solicitud de nueve mejoras a partir del recorrido y cuatro capturas. Windows y macOS siguen como objetivos. Trabajo local en SIGNA-Rust con Angular 22.3.4, Tauri 2.13.1 y SQLite por rusqlite, sin dependencias nuevas. Las capturas y los datos personales se excluyen de pruebas y documentación.

## G1 · Referencia y alcance

Revisión estática en SIGNA-main de solo lectura. Huellas SHA-256 abreviadas de AutomaticBackupCoordinator.cs 501D46B94A9A (30 s, máximo 2 min, reintento al minuto), AutomaticBackupWriter.cs DF819D8151B2, MainWindow.axaml.cs B5A931BB8181 (espera al cerrar), MainViewModel.Backups.cs A34BBCF8B2E0, AttendancePdfReport.cs 7FFA3BA13EBC, NotesPdfReport.cs CB5DF6625871, AttendancePolicyTests.cs 36813B646E4E y AcademicPerformanceProjection.cs DAC793394980. MainViewModel.cs ordena nombres conservando el número para empates. El original distingue semanas sin clase. Se retira esa opción por petición expresa. Las alertas de esta solicitud tienen umbrales propios e independientes de la mínima oficial. Sin ejecutar el original ni abrir su catálogo.

Antes del cambio la interfaz ofrecía guardado general, no drenaba el cierre, conservaba azules fijos y mostraba notas base sin marcador. Los informes del WebView eran texto o celdas con varios cálculos concatenados. Los estados del guardado y del respaldo deben mantenerse independientes.

## Criterios comprobables

- AUT01. Autoescritura local de ediciones directas válidas (nota, asistencia, corte, peso). Consolidar pulsaciones breves, conservar Enter y salir del campo, serializar escrituras sin reemplazar la edición posterior. Señalar guardando, guardado o fallo con reintento. Sin botón de guardado general. Mantener la confirmación de importaciones, operaciones destructivas y borradores cancelables. Un fallo no descarta cambios. Drenar antes de cierre normal y actualización.
- AUT02. Programar únicamente cambios confirmados, pausa de 30 s y máximo de 120 s desde el primer cambio. Reintentar en 60 s si la carpeta falla. Registro auxiliar aditivo en SQLite local de la revisión pendiente, actualizado en la misma transacción. No modificar el formato del respaldo. Al reiniciar recuperar pendientes. Al cerrar adelantar copia pendiente, esperar escritura y no repetir copia al cerrar de nuevo. Sin carpeta advertir sin elegir una ruta sustitutiva. Ante fallo de guardado impedir cierre, ante fallo solo de copia preguntar si continuar, conservando la revisión para reintentar. Reset descarta el pendiente. Cinco automáticas verificadas del dueño, preservar ajenas, manuales y preventivas. Sin migraciones en la base del original.
- BON03. Indicador discreto y consultable con teclado junto a cada nota, trabajo o promedio bonificado, con original, puntos y resultado limitado a 5. Un vacío se conserva como pendiente. No volver a bonificar al editar.
- VIS04. Derivar color de texto, superficies, bordes, degradados, lateral, activos, iconos, formularios y encabezados de la selección del docente. Contraste legible sobre el acento claro u oscuro. Preservar colores semánticos de rendimiento, alertas y asistencia. Verificar rosa, extremos, previsualización y cancelación.
- MAT05. Orden de ingreso, ascendente y descendente español, sin reordenar la matrícula almacenada. Filtro, pegado y copia respetan la vista. Mayúsculas al dar de alta, editar, pegar e importar estudiantes y en código, nombre, escuela y sección de materias. No alterar documentos, teléfonos ni correos, ni renombrar registros históricos ajenos a la edición.
- ASI06. Solo P, A, J, T y pendiente. Las X históricas se conservan sin contar y se presentan como pendientes. Rust rechaza nuevas X en edición. Mantener (P+T)/(P+T+A), nota opcional sobre P/A/J/T y faltas solo A.
- RIE07. Alerta por estudiante según cortes completos consecutivos desde el primero. Solo el primero inferior a 2,0 activa Grave. Con los dos primeros, dividir suma de notas por pesos aplicados entre suma de esos pesos. Grave <2,0, Crítico [2,0,2,5), Delicado [2,5,3,0). Sin alerta por cortes no evaluados, con dos cortes de peso total nulo o después de los dos primeros al existir un tercer corte completo. Un 0 registrado cuenta. No alterar nota oficial, mínima ni estado. Verificar cálculo también en Rust. Recalcular bajo la tabla al cambiar notas o pesos.
- PDF08. Reportes del corte de asistencia individual y general con tabla de semanas activas, fechas, P/A/J/T, porcentaje y gráfico circular de marcas válidas, además de matriz por alumno en el general. Sin denominador mostrar raya, sin datos no simular participaciones. Notas simplificadas con solo nombre y definitiva, filas grises alternas. Detalladas con columnas alineadas para actividades, trabajos, pesos internos, aportes, promedio y definitiva. Mantener consolidado. Impresión con encabezados y continuidad de página, sin contactos, datos reales ni dependencia de red. Usar la lista completa aunque haya filtro.

## Pruebas y riesgos

Primero RED de acciones, contratos y cálculos en Node y Rust. Pruebas temporales de SQLite para concurrencia, reinicio, pérdida del destino, rotación y limpieza. Generar PDF sintéticos con el mismo renderizador de informes para inspección con Poppler si está disponible. Repetir suite completa, compilaciones, tipos, Clippy, formato, revisión de diferencias y filtro de datos locales. Riesgos de cierres forzados, carreras de IPC, permisos, versiones previas y diferencias de motores de impresión. No afirmar verificación de otras plataformas sin evidencia.

## G2 · RED

node.exe --test --test-name-pattern="AUT0|VIS04|MAT05|RIE07|BON03|PDF08|DOC06|DOC04|cinco reportes" tests/core.test.mjs tests/controller.test.mjs tests/client.test.mjs produjo 15 fallos esperados. Faltaban cola, estado, orden, normalización, alertas, tema derivado, detalle de bonos y proyección impresa. Los criterios antiguos sobre botón general y X se sustituyeron por las nuevas instrucciones. Desde src-tauri, cargo.exe test --offline --locked --tests --no-fail-fast falló al aceptar X y aumentar la revisión con una escritura idéntica. Las pruebas de contrato adicionales detectaron las interfaces pendientes backup_pending y verify_risks.

## G1 y G2 · Ajustes tras la primera verificación

- AUT01–02. Una nota o bonificación que ya estaba vacía no crea filas internas vacías ni inicia un respaldo. Si se borra el único valor de una fila recién creada antes de guardarla, se vuelve al estado inicial. En escritura continua limitar la espera por una escritura local a un segundo desde la primera edición, incluso sin pausa de 250 ms. Probar con reloj controlado, además de los 120 s de las copias y del recálculo preventivo.
- PDF08. Verificar impresión Carta con los estilos reales, 34 alumnos ficticios, nueve semanas y un nombre extenso. El primer renderizado con WebView2 PrintToPdf y pdfinfo mostró tres páginas de asistencia general, la última con una sola fila. Objetivo de dos páginas sin ocultar alumnos, recortar encabezados ni reducir el tamaño de letra. Comprobar todas las páginas visualmente. En otras muestras la paginación depende del contenido y de la impresora.

RED adicional con node.exe --test --test-name-pattern="AUT0|RIE07" tests/controller.test.mjs. Fallaron la escritura redundante de una nota vacía y la espera por edición continua. Pasaron seis verificaciones, incluidas las de 120 s y de recálculo frente a la definitiva oficial.

## G1 · Revisión final de casos límite

- RIE07. Con un solo primer corte completo se evalúa su nota directa, incluso cuando su peso oficial es 0 %. La condición de contar con base ponderable se limita al cálculo de dos cortes. La definitiva continúa aplicando el peso cero.
- AUT02. Dos procesos consecutivos sobre la misma base temporal deben recuperar semestre, color, destino y revisión tras el cierre, con la copia validada, sin generar una segunda copia al abrir. Caracterizarlo con procesos del ejecutable de pruebas de almacenamiento. Las sesiones independientes de Windows de este entorno reciben carpetas locales temporales distintas. El ensayo entre procesos separa esa condición de la persistencia real del catálogo.

RED con node.exe --test --test-name-pattern="RIE07" tests/core.test.mjs y cargo.exe test --offline --locked --test contract --test storage --no-fail-fast. Los dos cálculos omitían la alerta del único corte de peso cero. La comprobación de reapertura en otro proceso pasó como caracterización con almacenamiento temporal independiente.

El docente asume las pruebas funcionales manuales de la versión final. Se cierran aquí los ensayos interactivos. Esta indicación cambia la responsabilidad de la revisión, sin modificar el comportamiento del producto ni requerir una prueba unitaria.

## G3 · Implementación

- AUT01 y AUT02. El controlador serializa y reintenta las escrituras. Actualiza la revisión sin reemplazar teclas más recientes. La tabla auxiliar local auto_pending se escribe con el catálogo en la misma transacción. El respaldo se verifica y rota antes de reconocer la revisión. El cierre solicitado en Tauri espera la cola y la copia pendiente. La aplicación necesita una carpeta elegida y disponible para producir archivos. El modo de edición ignora escrituras idénticas.
- BON03 y VIS04. Botón de puntos en cada nota o promedio afectado, con detalle accesible. Paleta de superficies, tintes, degradados y contraste calculada desde el color hexadecimal. Se mantienen las convenciones semánticas de asistencia y rendimiento.
- MAT05 y ASI06. Orden español sobre una vista derivada, con la opción de volver al orden de ingreso. Mayúsculas en nombres y materias, sin alterar contactos ni renombrar al actualizar solo un contacto por documento. Se conserva lectura de X histórica sin contarla y se impide registrarla de nuevo.
- RIE07. Proyección en el consolidado por estudiante visible. Rust coteja la presencia de alerta y el promedio con los datos de cada escritura, en paralelo al control de resultados oficiales. La interfaz asigna los tres niveles al valor antes de redondear. La nota preventiva se presenta con dos decimales.
- PDF08. Tablas de impresión con encabezados repetidos, bandas grises, separación por bloques de hasta cinco columnas académicas y SVG circular para las marcas de asistencia. Los campos del usuario se insertan como texto. La exportación conserva el diálogo de impresión del sistema.

## G4 · Evidencia local del 23/12/2026

Desde la raíz de SIGNA-Rust, sin red y con las herramientas instaladas. No existe script de lint de Angular.

```powershell
node.exe tests/browser.mjs
node.exe --test tests/excel.test.mjs tests/synthetic.test.mjs tests/desktop.test.mjs tests/core.test.mjs tests/client.test.mjs tests/controller.test.mjs
node.exe node_modules/typescript/bin/tsc --noEmit
node.exe node_modules/@angular/cli/bin/ng.js build
git diff --check
```

82 de 82 pruebas aprobadas. La primera orden prepara la página de prueba y no equivale a una ejecución en un navegador. Tipos y compilación correctos. El reloj simulado verifica 30 y 120 s, reintento y salida sin copias adicionales. Los controles cubren escritura concurrente, apellidos y tildes, orden, pegado, XLSX sintético, alertas y reportes. La comprobación de espacios y el filtro local de scripts/review.mjs sobre los 23 archivos de este lote no señalaron hallazgos. Se leyó el árbol de trabajo, sin cambiar el índice.

Desde src-tauri se ejecutaron los siguientes controles tras aplicar formato.

```powershell
cargo.exe fmt --all -- --check
cargo.exe clippy --offline --locked --all-features --all-targets -- -D warnings
cargo.exe test --offline --locked --all-features
cargo.exe build --offline --locked
```

14 de 14 pruebas aprobadas, nueve de contrato y cinco de almacenamiento. Incluyen conflicto de revisión, integridad y restauración, rotación tras siete cambios, carpeta no disponible, limpieza y reapertura de la misma base SQLite temporal en un proceso nuevo. Se cuenta una sola vez el escenario que lanza el subproceso. Formato, Clippy y compilación correctos.

En Windows x64, con herramientas temporales fuera del repositorio, se usaron node.exe ../work/reports17.mjs y, desde la carpeta de ensayo, cargo.exe run --offline --manifest-path pdfqa17/Cargo.toml para convertir el árbol real de reportes y las hojas de estilo mediante WebView2 PrintToPdf. Los intentos iniciales con los navegadores en modo sin interfaz no generaron archivos. Se inspeccionaron las páginas con pdfinfo.exe y pdftoppm.exe. El papel efectivo fue Carta. La asistencia individual ocupa una página, la general dos, las notas simples dos, las detalladas dos y el consolidado dos. Se comprobó continuidad de los 34 registros, gráfico, fechas, porcentajes y bandas. La muestra individual dio 6 de 7 evaluables y 85,71 %, con ocho marcas al incluir una justificación. No se usaron registros reales.

Antes de delegar la revisión manual al docente, npm.cmd run tauri -- dev --config ..\work\doc17.json abrió un perfil temporal. Se observó la paleta rosada, el estado de guardado, la selección de carpeta y el cierre con el cambio de semestre. La copia automática incluyó el color y el período en la revisión 2. PRAGMA integrity_check devolvió ok y PRAGMA foreign_key_check no devolvió filas. La herramienta de desarrollo avisó de falta de acceso a CIM al finalizar. No se acreditó la reapertura desde la ventana. El entorno asignó distintas carpetas temporales en dos sesiones y la siguiente interacción no obtuvo foco. La reapertura automatizada sí usó una base compartida entre procesos.

## G5 · Archivos y estado

- `angular.json`
- `docs/sdd/MASTER_SDD.md`
- `docs/sdd/TRACEABILITY.md`
- `docs/sdd/changes/SIGNA-CHG-0017.md`
- `src-tauri/src/main.rs`
- `src-tauri/src/store.rs`
- `src-tauri/src/model.rs`
- `src-tauri/tests/contract.rs`
- `src-tauri/tests/storage.rs`
- `src-tauri/capabilities/main.json`
- `src/models.ts`
- `src/app.html`
- `src/core.mjs`
- `src/main.ts`
- `src/styles.css`
- `src/action-group.css`
- `src/activity-editor.css`
- `src/activity-editor.ts`
- `src/print.css`
- `src/reports.mjs`
- `tests/client.test.mjs`
- `tests/controller.test.mjs`
- `tests/core.test.mjs`

Implementado en local con pruebas automáticas aprobadas. Estado parcial de aceptación funcional. El docente realiza la verificación manual final. Sin acreditar impresión física, todo el diálogo nativo de impresión, cierre forzado, macOS, ARM64 ni instaladores. Se conserva el trabajo previo. Sin subida, credenciales ni publicación.

### Recorrido manual opcional para el docente

1. Elegir una carpeta de pruebas y crear una materia ficticia en minúsculas. Verificar los campos en mayúsculas al reabrirla.
2. Agregar, pegar e importar nombres ficticios con tildes. Probar ambos órdenes y volver al de ingreso. Verificar contactos y pegado de notas con filtro.
3. Editar una nota y una asistencia, observar el indicador y reiniciar. Verificar que el cierre genera una copia si estaba pendiente y que cerrar de nuevo sin cambios no duplica archivos.
4. Dejar transcurrir 30 segundos entre cambios y luego editar de forma continua durante dos minutos. Verificar el máximo de cinco automáticas y que se conservan las manuales y preventivas.
5. Sobre una nota de 4,80 aplicar 0,50 y abrir el indicador. Verificar original, puntos y límite de 5,00.
6. Cambiar el color, cancelar y volver a elegirlo. Guardar la apariencia y revisar menú, encabezados y actividades tras reiniciar.
7. En asistencia registrar P, A, J, T y un vacío. Esperar dos de tres evaluables, 66,67 % y una falta. Revisar los dos PDF y la distribución de las cuatro marcas.
8. Registrar 1,80 en el primer corte de 30 % y dejar el segundo pendiente. Esperar Grave. Con 3,20 en el segundo de 30 % esperar Delicado y promedio 2,50. Sin nota en el tercero de 40 % la definitiva oficial es 1,50. Cambiar la segunda a 5,00 para retirar la alerta.
9. Imprimir notas simplificadas y detalladas con una lista larga, revisar encabezados, bandas, nombres, pesos y definitivas.
