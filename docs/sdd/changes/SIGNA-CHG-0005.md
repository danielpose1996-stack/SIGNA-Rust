# SIGNA-CHG-0005 — Excel UNIPAZ | RF de estudiantes
Solicitud y alcance. Importar el listado XLSX de clase con vista previa y confirmación. Ningún registro real en repositorio, pruebas o bitácoras. La muestra en Sheet1 tiene encabezados NOMBRE COMPLETO, DOCUMENTO, PLAN, MAT, CONV, OBSERVACIÓN, CORREO y TELÉFONO en A:H. Hay 26 bloques de seis filas combinadas y un teléfono vacío. La entrada de texto compartido sin valor no apunta al índice cero.

Contraste estático. StudentImportDetector, ExcelContracts, StudentRules, XlsxStudentReader y WorkspaceService del original detectan títulos normalizados, exigen nombre y documento para Excel y permiten contactos vacíos. Los contactos nuevos por documento pueden actualizarse sin sustituir el nombre existente. El alta manual solo requiere nombre. Quedan por contrastar en ejecución el mapeo manual, otras hojas y formatos XLS, XLSB y XLSM.

- XLS01. Con bloques combinados, importar anclas en orden, una por alumno, preservar coma, tildes, documento y teléfono como texto con ceros. Ignorar C:F. No crear filas de estilo.
- XLS02. Vacío opcional permanece vacío. Rechazar fórmulas, errores, contactos inválidos, duplicados y obligatorios ausentes con fila y causa. Longitudes máximas 240/80/254/40. Rechazar estructura ambigua, archivo dañado y exceso de tamaño.
- XLS03. Vista previa separa nuevos, actualización de contacto y omitidos. Cancelar no escribe. Confirmar guarda solo aceptados en una transacción, conserva identificadores, notas, asistencias y contactos no provistos. Rechazar revisión obsoleta.
- TDD. tests/excel.test.mjs con XLSX sintético comprimido, filas vacías y contactos. Pruebas de integración con SQLite y GUI antes de cerrar. Riesgo de información personal mitigado sin registro del contenido ni persistencia de archivos.

2026-12-22 · G1 definida · G2–G4 parciales · G5–G6 pendientes.

## Evidencia y estado parcial

XLS01–03 · RED en tests/excel.test.mjs por ausencia de src/excel.mjs. GREEN parcial en pruebas de ZIP, filas, duplicados, contactos y 26 registros ficticios, incluida la ausencia de teléfono. El controlador simulado conservó lista y vista previa al rechazar una escritura. Pendiente WebView y persistencia Rust.

Comandos, cobertura, limitaciones y controles sin ejecutar en [EVIDENCIA.md](../EVIDENCIA.md).
