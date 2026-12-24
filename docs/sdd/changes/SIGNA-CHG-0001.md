# SIGNA-CHG-0001 — Gobierno inicial SDD + TDD

- Estado: COMPLETADO
- Fecha: 2026-12-22
- Solicitud: establecer un SDD maestro y exigir SDD → TDD → implementación para cada cambio de SIGNA a Rust, desde el comienzo.
- Requisito vinculado: RNF-006 (marco inicial); restricciones de preservación y trazabilidad del SDD maestro.
- El código fuente no está presente en este directorio; no se alterará el producto ni el repositorio original.

## SDD
Crear instrucciones de agente, especificación maestra, plantilla por cambio y matriz de trazabilidad que permitan aplicar el ciclo a pedidos posteriores. Alcance: gobernanza inicial; quedan fuera la implementación de funcionalidades, CI, setup de herramientas y validación de paridad.

| Criterio | Resultado esperado |
|---|---|
| CA-01 | AGENTS.md existe y remite a SDD maestro, plantilla y matriz; exige ciclo y prohíbe modificar el original. |
| CA-02 | SDD maestro establece alcance, requisitos provisionales, gates, pruebas, roadmap y criterio de paridad. |
| CA-03 | Plantilla y matriz permiten vincular solicitud, criterio, prueba, evidencia y estado. |
| CA-04 | El registro documenta que no se ejecutaron tests de producto por falta de repositorio y que no hay CI instalada. |

## Plan de verificación
Comprobar automáticamente existencia de los cinco documentos, secciones y enlaces internos; revisar que todo requisito RF/RNF definido en el maestro aparezca en matriz y los estados reflejen la evidencia disponible. Esta es una tarea documental: la verificación objetiva sustituye al RED/GREEN de un comportamiento ejecutable.

## TDD y verificación
- No aplican tests unitarios ni RED de código de producto. Se verifican criterios documentales.
- Fuente inicial del contexto: instrucciones del usuario y catálogo provisional descrito previamente; pendiente inspección del original.
- Resultado observado: CA-01, CA-02, CA-03 y CA-04 PASS mediante comprobación PowerShell de existencia de documentos, referencias, secciones, gates y correspondencia de 19 identificadores RF/RNF. No se ejecutaron pruebas de producto ni CI porque el repositorio fuente/destino no está disponible en este directorio. Alcance documental completado.
