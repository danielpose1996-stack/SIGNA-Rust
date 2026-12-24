# SIGNA-CHG-0010 — Estado funcional previo a la subida

22 de diciembre de 2026 · Consulta de avance y caracterización de los 14 apartados funcionales. No subir este lote durante el diagnóstico.

## SDD y plan de verificación

Contrastar los 51 escenarios candidatos de BASELINE_REQUISITOS.md con el código y las pruebas disponibles. Distinguir código, prueba de lógica, persistencia, vista real y cumplimiento completo. No convertir recuentos de pruebas en porcentaje de paridad.

- F01. Crear período y materia, pegar dos alumnos en orden y buscarlos. Crear un corte adicional sin redistribuir y copiar parámetros sin alumnos, registros ni asistencia. AC-02, AC-03, AC-04 y AC-05.
- F02. Capturar notas, consultar estadísticas con un pendiente, retirar y recuperar una actividad, aplicar y descartar bonificaciones, calcular 4,10 con 30/30/40 y notas 4/3/5. AC-01, AC-06 a AC-09.
- F03. Marcar presentes al crear semana, cambiar estados, retirar y recuperar, conservar datos al editar un estudiante y alternar la nota informativa. Verificar límites de color. AC-04, AC-10, AC-11 y AC-14.
- F04. Revisar la evidencia de PDF, copias y actualizaciones por separado. AC-12 a AC-14. Señalar diferencias entre simulación y prueba nativa.

Usar datos inventados, controlador real con transporte y señales simulados. Pruebas de caracterización previas a cualquier cambio de lógica. Si pasan de entrada, registrar el resultado sin inventar RED. La ejecución no acredita interacción con WebView ni persistencia real. No modificar el original ni exponer datos personales.

## F05 · Regla permanente de trabajo local

Por indicación expresa, desarrollar, revisar y ejecutar todas las pruebas únicamente en local. No realizar push, escritura en GitHub ni ejecutar CI remota hasta que el responsable vea el resultado y dé una nueva indicación explícita. Un permiso anterior o una validación verde no autoriza la subida. Comprobar que la regla está en ambas guías de trabajo y que el flujo de CI futuro no se inicia automáticamente. La verificación nativa faltante debe quedar pendiente, sin sustituirla por CI.

## Resultado parcial y límites

F01–04. Las cinco caracterizaciones en tests/controller.test.mjs pasaron de entrada mediante transporte simulado. Se comprobaron materias, notas, copia, asistencia, bonificación y colores. Pendientes la vista de escritorio, los PDF nativos, restauraciones antiguas y la actualización firmada. F05 falló por ausencia de la norma en AGENTS.md y se corrigió en ambas guías y en .github/workflows/verify.yml local. Ninguna modificación remota.

Comandos y resultados completos en [EVIDENCIA.md](../EVIDENCIA.md).
