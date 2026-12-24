# SIGNA-CHG-0011 — Importación local de libros de clase

22 de diciembre de 2026 · RF de estudiantes, AC-04-04, XLS01–03. Continuación prioritaria del listado UNIPAZ.

## SDD

La revisión estática de XlsxStudentReader, StudentImportDetector, ExcelContracts y StudentImportViewModel del original muestra selección de hoja, ajuste de columnas, nombres compuestos y conservación de máscaras numéricas de ceros. El lote anterior tomaba solo la primera hoja y el número sin estilo. Conservar el flujo de vista previa y confirmación por materia.

- XLS04. Leer las hojas internas del XLSX en orden. Permitir cambiar de hoja aunque la primera no tenga una lista. Ignorar enlaces externos y no resolver URL remotas. Límite de 20 MiB por parte XML, 80 MiB expandidos, 250 000 celdas por libro y 10 000 filas por hoja.
- XLS05. Preservar texto, ceros de máscaras de hasta 80 caracteres y valores numéricos enteros con exponente sin pérdida adicional de precisión por conversión a punto flotante. No reconstruir dígitos que Excel ya descartó. Las fórmulas siguen excluidas.
- XLS06. Detectar encabezados normalizados, columnas de apellidos y nombres en orden y un documento único. Sugerir mapeo sin encabezado solo cuando exista un par inequívoco de nombre y documento contiguos con al menos 60 % de coincidencia sobre hasta 20 filas. Permitir elegir primera fila, nombres, documento y contactos opcionales. En caso de ambigüedad, solicitar revisión. No asignar una columna a varios campos.
- XLS07. Regenerar la vista previa al cambiar la configuración, invalidar el plan anterior ante un error y mostrar altas, actualizaciones y omitidos. Cancelar o cambiar de materia libera las hojas en memoria. No guardar hasta confirmar. Un error de escritura conserva la posibilidad de reintentar.

## Pruebas y límites

RED en tests/excel.test.mjs para detección manual y automática y en tests/synthetic.test.mjs con dos hojas sintéticas, formato de ceros y correo opcional. tests/controller.test.mjs para cambio, cancelación y confirmación sin archivo real. Regresión de las 26 anclas ficticias. La conducta de XLS, XLSM y XLSB permanece pendiente. Los resultados de pruebas con adaptadores no certifican el WebView. Trabajar y verificar solo localmente.

## Resultado parcial y límites

XLS04–07. RED con cinco pruebas fallidas en tests/excel.test.mjs, tests/synthetic.test.mjs y tests/controller.test.mjs. GREEN tras actualizar src/excel.mjs, src/main.ts y src/app.html. El ZIP sintético se genera con tests/zip.mjs. Comprobadas dos hojas internas, exclusión de relaciones externas, máscaras, nombres, contactos, fórmulas y cancelación con datos ficticios. Pendiente la verificación en Angular y WebView.

Comandos y resultados completos en [EVIDENCIA.md](../EVIDENCIA.md).
