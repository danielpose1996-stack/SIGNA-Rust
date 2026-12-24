# SIGNA-CHG-0018 — Reingreso y diagnóstico al guardar un estudiante

23/12/2026 · RF-003, RNF-002, RNF-004 · O-04 · MAT05, AUT01 · Estado EN_VALIDACION.

## G1 · SDD

El docente informa que, tras eliminar su ficha e intentar registrarla de nuevo, aparece el aviso general sobre datos y relaciones. Determinar qué lo produce, permitir el reingreso legítimo y explicar el bloqueo sin exponer datos. La captura no identifica la validación exacta. No copiarla ni acceder al catálogo del docente.

La validación de src-tauri/src/model.rs agrupa matrícula, campos opcionales, identidad, materia y cortes en un único error. El formulario solo anticipa el nombre vacío. La eliminación de src/core.mjs quita al estudiante, notas, bonos y marcas de todas las semanas. El original local SIGNA-main de solo lectura diferencia los errores y limita la unicidad del documento a la materia, excluyendo la propia ficha al editar. Inspección estática de WorkspaceService.cs (SHA-256 abreviado A6CA821381E1) y StudentRules.cs (CFB86708ED68). Sin ejecución del original.

Angular 22.3.4 y Rust. Conservar el contrato Tauri 2.13.1, esquema SQLite, validaciones históricas, respaldos, cortes bloqueados y alcance de la eliminación. Sin dependencias, cambios de instalación o publicación. La reincorporación genera otra identidad sin vincular datos eliminados. El documento opcional identifica conflictos únicamente cuando sigue en uso. Nunca fusionar fichas por nombre ni sobrescribir contactos ante un conflicto.

| ID | Caso y criterio | Prueba prevista |
|---|---|---|
| REI01 | Tras borrar y guardar, reingresar el mismo documento y contactos. Nueva identidad, sin datos académicos anteriores y con el resto de la clase intacto tras reabrir. | Caracterizar en controlador y almacenamiento Rust temporal, con notas, bonos y asistencia. |
| REI02 | Si el documento existe en esa materia, incluso fuera del filtro, avisar qué ocurre, sin enviar una escritura, conservar el borrador y permitir corregirlo o revisar la ficha existente tras confirmar el descarte. Excluir edición propia, documentos vacíos y otras materias. | Controlador, plantilla y Rust con espacios y distintas mayúsculas. Verificar cancelación y corrección. |
| REI03 | Separar en Rust documento, nombre, celular, correo, identidad interna, datos de materia y relaciones académicas. Un rechazo no altera la revisión ni genera copia. Ningún dato de contacto en errores. | Contrato y almacenamiento con casos inválidos sintéticos y reintento. |

G1 superada. El riesgo principal es perder cambios o admitir duplicados al intentar resolver un aviso ambiguo. No se relajan reglas. Confirmar las causas reproducibles con pruebas locales antes del cambio. La revisión manual corresponde al docente.

## G2 · RED y caracterización

Con node.exe --test --test-name-pattern=REI tests/controller.test.mjs tests/client.test.mjs pasó el reingreso con una identidad nueva y fallaron dos pruebas. La interfaz enviaba el duplicado al backend y no permitía revisar la ficha en conflicto. Con cargo.exe test --offline --locked --test contract rei desde src-tauri pasó la eliminación y reincorporación en SQLite temporal tras reabrir. Fallaron dos pruebas por el aviso genérico de la captura ante documento duplicado y correo inválido. Queda comprobada la ambigüedad del mensaje, no la causa exacta en el catálogo privado. G2 superada.

## G3 y G4 · Implementación y refactorización

- src/main.ts y src/app.html comprueban el documento con la lista completa sin depender de la búsqueda. El conflicto se detecta antes de enviar la escritura. Revisión explícita de la ficha en alta con confirmación de descarte del borrador. Cancelar permite corregir. No se copian los datos del intento a la otra ficha.
- src-tauri/src/model.rs separa validación de campos, unicidad por materia, identificación de materia y validación por posición del corte. Se conservan reglas y tipos de retorno. No se cambió el algoritmo de eliminación, que superó REI01 antes y después del ajuste.
- tests/controller.test.mjs, tests/client.test.mjs y src-tauri/tests/contract.rs cubren reingreso y mensajes con datos ficticios. Las pruebas de Rust comprueban además el rechazo sin modificar contenido, revisión ni estado de respaldo.

## G5 y G6 · Verificación y cierre

Se repitieron las dos órdenes de G2. Los tres casos de cliente y los tres de Rust pasaron. Regresión local desde SIGNA-Rust con red desactivada para los gestores de paquetes.

```powershell
node.exe tests/browser.mjs
node.exe --test tests/excel.test.mjs tests/synthetic.test.mjs tests/desktop.test.mjs tests/core.test.mjs tests/client.test.mjs tests/controller.test.mjs
node.exe node_modules/typescript/bin/tsc --noEmit
node.exe node_modules/@angular/cli/bin/ng.js build
git diff --check
```

85 de 85 pruebas aprobadas, tipos y compilación correctos. La primera orden prepara la página de pruebas. El proyecto no define tarea de lint de Angular. Sin errores en las diferencias, con avisos de fin de línea de Git. El filtro local review de scripts/review.mjs se aplicó a los ocho archivos del lote, incluido este registro y la matriz, sin hallazgos.

Desde src-tauri se ejecutaron los controles siguientes.

```powershell
cargo.exe fmt --all
cargo.exe fmt --all -- --check
cargo.exe clippy --offline --locked --all-features --all-targets -- -D warnings
cargo.exe test --offline --locked --all-features
cargo.exe build --offline --locked
```

17 de 17 pruebas aprobadas, 12 de contrato y 5 de almacenamiento. Formato, Clippy y compilación correctos. REI01–03 verificados de forma automatizada. La comprobación específica del caso reportado sigue en manos del docente. No se abrió la aplicación ni la base real. Si persiste un fallo, basta el nuevo mensaje de validación sin datos personales. Sin subida ni publicación.
