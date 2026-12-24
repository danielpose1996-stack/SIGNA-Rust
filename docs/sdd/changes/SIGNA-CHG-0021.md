# SIGNA-CHG-0021 — Seguimiento, cortes, peso de asistencia y gestión de matrícula

23/12/2026 · RF-001, RF-003–007, RNF-002 y RNF-005 · O-04–07, O-09–12 · EN_VALIDACION

## G1 · Intención y contraste

El docente pide corregir una alerta ausente, hacer visibles la gestión de cortes y el borrado confirmado del grupo de una materia, e incorporar la calificación de asistencia cuando se le asigne participación. Mantiene a su cargo las pruebas manuales. Solo validación automatizada local con datos sintéticos. No se copia información personal ni se consulta el catálogo del docente.

Las capturas muestran 1,15 y 3,00, un tercero vacío, un consolidado de 1,25, mínima 3,00, estado Normal y cero alertas. Con pesos 30/30/40 es coherente con el primer corte parcialmente calificado y solo el segundo completo. El filtro exigía el primero completo. Es una hipótesis reproducible, las imágenes no prueban qué casillas faltan. La media normalizada de los dos primeros con pesos iguales es 2,075 (2,08), Crítico. La mínima de 3,00 describe otra magnitud.

Contraste estático en SIGNA-main en modo de solo lectura, sin ejecutarlo. Huellas SHA-256 abreviadas de AcademicRiskCalculator.cs 29496D9CA5F4 (mínima oficial según cortes completos), CutManagementViewModel.cs A8B2124D700B, CutDeletionTests.cs 69318E47C005 y CutNamingTests.cs C4B03C6FEE22 (conservar el último corte, renumerar etiquetas predeterminadas, conservar pesos y nombres personalizados), StudentListDeletionTests.cs D5939BC62FB8 (operación única, cancelación y fallos), AttendanceGradePolicy.cs 627AEE7B0E87. El seguimiento provisional y el nuevo aporte académico amplían la línea base. Los porcentajes de los cortes respecto a la final continúan independientes de los pesos internos.

## Criterios y TDD previo

| ID | Regla observable | Casos automatizados |
|---|---|---|
| RIE08 | Para el seguimiento de los dos primeros cortes consecutivos usar el valor actual de cada corte configurado que ya tenga alguna nota activa registrada por el estudiante, incluso cero o asistencia con peso y registro. Identificar como provisional si falta alguna nota. Excluir cortes vacíos, notas retiradas e históricas sin uso. Mantener umbrales de RIE07, normalización y fin del seguimiento al completar un corte posterior. No modificar mínima, estado ni fórmula oficial por esta alerta. | Reproducir las cifras con primer corte parcial, actualizar al editar, borrar, bonificar o cambiar pesos. Comparar las auditorías Rust y JS. |
| COR08 | Tres cortes 30/30/40 al crear sin plantilla. Acceso visible a añadir, cambiar nombre y eliminar desde Corte y su configuración. Alta al 0 %, sin redistribución. Nombre no vacío de hasta 240 caracteres en borrador. Confirmar el corte concreto y pérdida de sus registros. Impedir borrar el último o uno bloqueado. Mantener identificadores, pesos y datos ajenos. Al eliminar renumerar solo los nombres predeterminados y seleccionar un vecino. | Controlador con cancelar, bloqueo, fallo, recarga, último corte y corte personalizado. Rust protege el último al editar sin invalidar catálogos antiguos vacíos. |
| ASI08 | Al activar la rúbrica, ofrecer Asistencia en Actividades y porcentajes. Peso opcional attendanceWeight de 0 a 100, ausente equivale a 0. Cero mantiene su uso informativo. Peso positivo exige rúbrica activa y exactamente 100 % con actividades activas. Cambiar ambos pesos en un solo guardado. Para desactivar una nota ponderada primero reasignar su peso, con acceso directo al editor. No repartir pesos automáticamente. | Borrador, bloqueo, suma inválida, peso solo de asistencia, desactivación, plantilla y catálogos previos. Validación y rollback de SQLite temporal. |
| ASI09 | Media P/A/J/T según rúbrica en semanas activas. Omitir vacío, X histórica y retiradas. Sin marcas válidas con peso positivo queda pendiente y aporta 0 solo en el cálculo. Mantener aparte porcentaje de asistencia y faltas. Integrar en Notas, Inicio, consolidado, alertas y reportes, sin columna editable ni bonos de asistencia. Copiar solo configuración ponderada, nunca registros. | Previsualización y auditoría Rust, operaciones y cambios al vuelo, recarga, informe detallado y pruebas de regresión. |
| LIS08 | Añadir Eliminar lista al menú Estudiantes de Notas y Asistencias y conservar la acción de la lista. Confirmación nativa con materia, cantidad total y alcance. Abarcar filtros, todos los cortes, notas, bonos y asistencias incluso retirados. Mantener las otras materias, semanas y configuración. Ninguna escritura al cancelar, si no hay alumnos o hay bloqueo. | Reemplazar prohibición anterior de ORG01 por una sola acción destructiva agrupada. Probar cancelación, bloqueo, fallo, borrado y recarga aislada. |

El JSON local admite el campo opcional sin migrar tablas ni reescribir datos al leer. Se mantienen revisión optimista, copias, integridad, permisos y contratos IPC. La versión anterior no interpreta pesos positivos, no asegurar lectura por clientes antiguos. Sin dependencias, cambios de distribución, Git remoto o publicación. G1 superada antes de implementar.

### Consulta de instalación y actualizaciones · análisis sin cambio

Durante el lote el docente pregunta por la instalación y el efecto de cambiar el repositorio. RF-011 y RF-013 permanecen vigentes. Comprobación estática local de tauri.conf.json, release.json, src/update.mjs, src-tauri/src/main.rs y verify.yml. Se prevén NSIS, APP y DMG, manifiesto de versión estable y actualización confirmada. El flujo de verificación se inicia explícitamente y un commit no entrega versiones. Falta validar las plataformas y el circuito real firmado. Sin configuración de claves, acceso remoto o publicación. No hay cambio ejecutable ni prueba RED por esta consulta.

## G2 · RED

`node.exe --test --test-name-pattern="RIE08|ASI0[89]|LIS08|COR08|ORG01" tests/core.test.mjs tests/controller.test.mjs tests/client.test.mjs` produjo nueve fallos de comportamiento. Faltaban la alerta parcial y su indicación, el reparto de asistencia, los accesos de gestión, el borrador de nombre y el alcance de la confirmación. Se mantuvieron dos caracterizaciones verdes.

Desde src-tauri se ejecutaron `cargo.exe test --offline --locked --all-features --test contract 08 -- --nocapture` y `cargo.exe test --offline --locked --all-features --test contract asi09`. Dos casos requirieron primero corregir la construcción de vectores ficticios. Al repetir fallaron RIE08 por rechazar 2,08, ASI08 por rechazar el reparto 80/20, ASI09 por discrepancia de notas y COR08 por permitir borrar el último corte. LIS08 ya conservaba las relaciones en SQLite. No hace falta modificar tablas ni el motor de guardado. G2 superada.

### Precisión de ASI08

Para evitar perder cambios de la rúbrica al ir a la distribución, ofrecer Guardar y ajustar peso. Primero validar y guardar la rúbrica, y solo al tener éxito abrir el editor del mismo corte. Un error de escritura conserva el formulario y no abre otro diálogo. Verificar bloqueo y alteración exclusiva del peso sin editar actividades en Rust.

Se repitió la orden de G2 antes del acceso guiado. ASI08 falló al faltar saveAndWeight. Se mantienen las comprobaciones de suma de distribución en Rust.

### Revisión de LIS08, COR08 y ASI08

Precisar en la confirmación de lista que también se incluyen quienes quedan ocultos por el filtro. La confirmación individual debe referirse solo a la ficha elegida. Verificar que el nombre del corte ya elegido no pueda aplicarse a otro si cambia la selección mientras se edita y que un peso de asistencia permanezca protegido al bloquear. Una plantilla ponderada debe sobrevivir el ciclo de respaldo con datos ficticios. Las comprobaciones de persistencia inicialmente verdes son caracterización.

Se repitió la orden de G2 y fallaron la advertencia de filtro y la protección ante un cambio de corte mientras se edita su nombre. La confirmación individual ya funcionaba. En la prueba temporal de respaldo, restablecer el catálogo también quitó la carpeta predeterminada, como se esperaba de la limpieza. Se volvió a elegir la carpeta ficticia antes de restaurar para permitir la copia preventiva.

## G3–G4 · Implementación y revisión

- RIE08. Angular y Rust distinguen corte iniciado, vacío y completo, contando solo entradas activas por identificador. Se mantienen las escalas Grave por debajo de 2,00, Crítico de 2,00 a menos de 2,50 y Delicado de 2,50 a menos de 3,00 para los dos primeros y el umbral de 2,00 para el primero solo. Las alertas parciales se identifican como provisionales. La auditoría de guardado comprueba la media preventiva separada de la consolidada.
- COR08. Menú de corte y configuración con alta directa, diálogo de nombre y eliminación contextual. Los pesos finales conservan su editor y un corte nuevo se abre con peso cero. La eliminación conserva un corte como mínimo y no transfiere los registros. El renombrado guarda solo una etiqueta válida para la selección inicial. Las etiquetas iguales a la predeterminada de su posición se tratan como automáticas al renumerar.
- ASI08–09. Asistencias → Asistencia → Nota de asistencia permite guardar la rúbrica y acceder directamente a Actividades y porcentajes. La calificación se pondera solo cuando se le asigna un peso positivo. Puede consultarse en Notas y en el PDF detallado. Se aplica a la definitiva y por tanto a Inicio y consolidado. Se bloquea desactivar el cálculo ponderado mientras no se reajuste el reparto. Se conservan las marcas y valores de la rúbrica.
- LIS08. El menú Estudiantes y la vista de lista usan una única operación de confirmación. Se identifica la materia por nombre, código y grupo, con el número total, alcance y advertencia sobre los filtros. La validación de bloqueos permanece. No hay cambios de esquema, permisos ni servicios de red.

## G5–G6 · Evidencia y cierre

Pasaron los 14 casos de la orden de G2 del cliente, incluidos los añadidos en revisión. La regresión completa pasó con 106 pruebas del cliente y 23 de Rust (18 de contrato y 5 de almacenamiento). La invocación de almacenamiento en otro proceso repite un caso y no se contabiliza dos veces. Pasaron TypeScript, compilaciones, formato y Clippy. No hay script de lint de Angular. El primer comando de cliente genera una muestra local de prueba.

```powershell
node.exe tests/browser.mjs
node.exe --test tests/excel.test.mjs tests/synthetic.test.mjs tests/desktop.test.mjs tests/core.test.mjs tests/client.test.mjs tests/controller.test.mjs
node.exe node_modules/typescript/bin/tsc --noEmit
node.exe node_modules/@angular/cli/bin/ng.js build
git diff --check
Set-Location src-tauri
rustfmt.exe --edition 2021 src/model.rs tests/contract.rs
cargo.exe test --offline --locked --all-features --test contract
cargo.exe test --offline --locked --all-features --test contract asi08_locked
cargo.exe fmt --all -- --check
cargo.exe clippy --offline --locked --all-features --all-targets -- -D warnings
cargo.exe test --offline --locked --all-features
cargo.exe build --offline --locked
```

Con datos ficticios se reprodujeron 2,08 provisional y Crítico manteniendo final 1,25, mínima 3,00 y estado Normal. Se probaron la cancelación y reversión por fallo de escritura, persistencia entre aperturas, integridad de registros, bloqueo, copia manual y restauración en SQLite temporal. La prueba de notas verifica el contenido del árbol de impresión. El filtro local scripts/review.mjs se aplicó a los 16 archivos, sin hallazgos. Se revisaron diferencias sin modificar el índice Git.

Archivos del lote en el repositorio

- src/app.html
- src/main.ts
- src/styles.css
- src/activity-editor.html
- src/activity-editor.css
- src/models.ts
- src/core.mjs
- src/reports.mjs
- src-tauri/src/model.rs
- src-tauri/tests/contract.rs
- tests/core.test.mjs
- tests/controller.test.mjs
- tests/client.test.mjs
- docs/sdd/MASTER_SDD.md
- docs/sdd/TRACEABILITY.md
- docs/sdd/changes/SIGNA-CHG-0021.md

Quedan a cargo del docente las pruebas manuales de interacción, apertura, mensajes de confirmación y presentación visual. No se usaron datos reales ni se probaron instaladores, actualizaciones firmadas, distribución o compatibilidad de otras plataformas. Sin subida.
