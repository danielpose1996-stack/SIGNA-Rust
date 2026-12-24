# SIGNA-CHG-0019 — Localizar al estudiante en cada materia del período

23/12/2026 · RF-002, RF-003, RNF-005 · O-02, AC-02-03 · UI02, ORG01, MAT05 · EN_VALIDACION

## G1 · Objetivo, evidencia y alcance

El docente pide saber en qué materias se encuentra el estudiante, su número y cómo llegar a su lugar desde la búsqueda. En Mis Materias el filtro actual devuelve tarjetas completas de materias sin identificar al estudiante. La apertura normal borra la consulta y no sitúa al docente en la fila.

Comprobación estática del original local de solo lectura. SemesterStudentIndex.cs (SHA-256 abreviado 204337C27235) agrupa por documento no vacío en el período y separa las fichas sin documento. Compara términos de un mismo nombre sin tildes, en cualquier orden. SemesterStudentSearchViewModel.cs (BAF3F10410F7) y SemesterStudentSearchTests.cs (C26D1E13E93E) describen consulta local por período y cambio de semestre. Sin ejecutar el original ni leer bases reales. La navegación directa es una mejora solicitada.

El número incluye tanto código de materia como posición de lista, empezando en 1 según el orden vigente del curso completo. Una coincidencia con el mismo documento presenta las inscripciones de ese período, incluso si hay variaciones del nombre. Homónimos sin documento común permanecen separados. La vista es informativa. Evitar divulgar documentos o contactos y evitar ediciones, borrados y copias desde los resultados. Se conserva la lista completa al saltar a la fila para no cambiar el alcance de pegados ni acciones de grupo.

Solo Angular 22.3.4 y lógica local de lectura. Sin escrituras, nuevos permisos, dependencias, cambios de esquema, backend, instalador o red. No incluir la captura ni información real. Pruebas funcionales manuales a cargo del docente.

| ID | Comportamiento y riesgo | Prueba previa |
|---|---|---|
| BUS01 | Buscar partes del nombre o apellido sin depender de mayúsculas, acentos, espacios u orden. Agrupar por documento no vacío, distinguir homónimos. Solo la matrícula del período actual, una fila por materia con código, grupo y puesto real. | Núcleo con dos materias, alias, orden, documentos ausentes y contactos sintéticos. Controlador con otro período. |
| BUS02 | Sin texto mostrar tarjetas normales. Al consultar mostrar solo información y el botón de acceso, comunicar conteo o ausencia, permitir limpiar. Al cambiar de período recalcular. Al volver incluir cambios académicos recientes. | Plantilla, estilos y controlador. Comprobar que los resultados no exponen contactos, notas o acciones de administración. |
| BUS03 | Abrir por identificadores de materia y estudiante. En Notas, enfocar, desplazar y destacar la fila tras renderizar. Si faltan cortes, ir a la lista de Estudiantes. Mantener orden y grupo completo. Volver a resultados recupera la búsqueda. Evitar seleccionar un homónimo o navegar a coincidencias caducadas. | Controlador con interfaz de desplazamiento simulada, dos identidades iguales de nombre, cortes ausentes, retorno y consulta caducada. Sin escrituras ni cambios pendientes. |

G1 superada. Ejecutar pruebas específicas en RED, después regresión local, tipos, compilación, revisión de archivos y trazabilidad. El flujo de consulta por estudiante reemplaza la propiedad que solo filtraba materias, manteniendo el control de pertenencia de F01.

## G2 · RED

node.exe --test --test-name-pattern="BUS0|F01" tests/core.test.mjs tests/controller.test.mjs tests/client.test.mjs produjo seis fallos esperados. Faltaban la consulta agrupada createEnrollmentSearch, la proyección studentMatches, la navegación openEnrollment y la plantilla informativa. F01 conserva la verificación de una sola materia y exige además que el identificador sea el correcto. G2 superada.

## G3–G4 · Implementación y revisión

src/core.mjs agrupa las inscripciones y normaliza nombres en memoria. src/main.ts conserva el índice durante la búsqueda, lo invalida al cambiar los datos, navega por los identificadores de curso y ficha y espera al renderizado para dar foco. src/app.html y src/styles.css presentan información, acceso a la fila, vuelta a resultados y estados vacíos. Las acciones administrativas de tarjetas desaparecen durante la búsqueda. Solo se muestran datos académicos de localización.

## G5–G6 · Evidencia

Al repetir G2 pasaron las seis pruebas de núcleo, controlador y plantilla. Regresión de 90 pruebas de cliente y 17 de Rust aprobadas. Tipos, compilaciones, Clippy y formato correctos. Pruebas en tests/core.test.mjs, tests/controller.test.mjs y tests/client.test.mjs.

Comandos locales, en la raíz y luego en src-tauri.

```powershell
node.exe tests/browser.mjs
node.exe --test tests/excel.test.mjs tests/synthetic.test.mjs tests/desktop.test.mjs tests/core.test.mjs tests/client.test.mjs tests/controller.test.mjs
node.exe node_modules/typescript/bin/tsc --noEmit
node.exe node_modules/@angular/cli/bin/ng.js build
git diff --check
Set-Location src-tauri
cargo.exe fmt --all -- --check
cargo.exe clippy --offline --locked --all-features --all-targets -- -D warnings
cargo.exe test --offline --locked --all-features
cargo.exe build --offline --locked
```

BUS01–03 cubiertos con datos sintéticos. El enfoque y el desplazamiento se probaron con un elemento simulado. La primera orden prepara el documento de prueba. El proyecto no define una orden de lint de Angular. Revisión de diferencias y filtro local scripts/review.mjs sobre nueve archivos del lote. El docente conserva la verificación de escritorio. Sin cambios en el catálogo real, sincronización externa ni publicación.
