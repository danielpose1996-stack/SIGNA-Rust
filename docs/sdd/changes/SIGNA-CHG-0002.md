# SIGNA-CHG-0002 — Línea base entregada por el usuario

- Estado: COMPLETADO
- Fecha: 2026-12-22
- Solicitud: incorporar las 16 observaciones del recorrido de SIGNA como base de la migración.
- Fuente: texto del usuario en esta conversación (no inspección independiente del repositorio).
- Alcance: actualizar SDD maestro y matriz, conservar las 16 observaciones y establecer criterios iniciales de aceptación y pendientes por caracterizar.
- Fuera de alcance: escribir código de producto, declarar pruebas funcionales ejecutadas, verificar el código original, añadir funcionalidades o metas de rendimiento, accesibilidad, multiplataforma, control de acceso o cifrado.

## SDD

| Criterio | Resultado esperado |
|---|---|
| CA-01 | Existe una línea base con 16 observaciones únicas O-01 a O-16, trazadas a los RF/RNF y conservadas con sus condiciones y limitaciones. |
| CA-02 | El maestro y la matriz referencian la línea base; conservan los identificadores previos y distinguen capacidades pendientes no observadas. Cada observación tiene una fila trazable. |
| CA-03 | Se describen casos de aceptación candidatos por módulo, con identificadores propios, sin fingir que se ejecutaron. Los cuatro flujos no ejecutados se identifican explícitamente. |
| CA-04 | Se registran criterios y dudas de caracterización de fórmulas, límites, formato de datos, compatibilidad, actualización y otros atributos no medidos. |
| CA-05 | La especificación mantiene los números y condiciones precisas del informe (0,0; 5,0; 100 %; 3,00; 30 segundos; 2 minutos; 5 copias) y la distinción de ausencia de nota vs. cero. |

## Plan TDD documental
Crear un validador de documentación que compruebe IDs, cobertura, referencias cruzadas, términos críticos y clasificación de evidencias. Ejecutarlo antes de editar la línea base (RED esperado por ausencia de documentos nuevos), después de editar (GREEN), revisar coherencia semántica y volver a ejecutar antes de empaquetar. No sustituye las pruebas automatizadas del producto, aún no implementadas.

## TDD documental y resultados de verificación
- RED observado: `pwsh -NoProfile -File docs/sdd/validation/validate-baseline.ps1` devolvió código 1, con fallo CA-01 por ausencia de BASELINE_REQUISITOS.md, antes de actualizar documentos.
- GREEN observado: el mismo comando devolvió código 0; CA-01 a CA-05 aprobaron (16 observaciones, 21 IDs RF/RNF, 51 escenarios candidatos y términos críticos).
- REFACTOR/QA documental: comprobación de referencias de escenarios en matriz, revisión de condiciones numéricas, no ejecutados, atributos no medidos y clasificación de controles internos.
- Archivos afectados: AGENTS.md; docs/sdd/MASTER_SDD.md; docs/sdd/BASELINE_REQUISITOS.md; docs/sdd/TRACEABILITY.md; este registro; docs/sdd/validation/validate-baseline.ps1.
- Estado final: COMPLETADO en alcance documental. No hay pruebas de producto, comparación con código original ni paridad de Rust ejecutadas. No se inició implementación funcional ni se modificó el SIGNA original.
