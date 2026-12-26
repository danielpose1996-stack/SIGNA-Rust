# SDD MAESTRO — SIGNA VERSION RUST

**Versión:** 0.5 — cliente de escritorio en validación | **Fecha:** 2026-12-22
**Estado:** línea base incorporada; objetivos de compatibilidad, entrega y limpieza definidos. Fuente primaria local SIGNA-main accesible y revisión estática de 11 archivos de respaldos/limpieza completada; pruebas de módulos iniciadas, verificación nativa y de plataformas pendiente.
**Metodología:** Specification-Driven Development (SDD) + Test-Driven Development (TDD).

## 1. Propósito y límites
Migrar SIGNA a una aplicación de escritorio local, utilizando Rust como núcleo, Tauri como integración de escritorio, Angular como interfaz y SQLite como persistencia local. El objetivo inicial es paridad funcional verificable con el SIGNA original, no una reescritura libre ni un rediseño que elimine capacidades, excepto diferencias expresamente solicitadas. El destino será exclusivo para Windows 11 y macOS (versiones y arquitecturas de la matriz objetivo, aún no verificadas). Todo cambio de producto integrado debe llegar al cliente mediante una versión estable actualizable, después de las puertas de calidad.

El repositorio original C#/.NET + Avalonia se mantiene intacto. **Fuente primaria de solo lectura:** `SIGNA-main`, indicada por el usuario y accesible en esta sesión. Comprobar acceso en cada chat nuevo; si no está disponible informarlo y no declarar contenido verificado. El ZIP anterior deja de ser fuente requerida. Los hashes y el contraste estático se encuentran en CONTRASTE_ORIGINAL.md. Todo código nuevo vive en un proyecto/repositorio independiente. Antes de migrar datos reales se definirá un contrato de importación y respaldo, se probará con datos sintéticos y se validará la recuperación ante fallos.

## 2. Jerarquía de especificaciones
1. `AGENTS.md`: reglas obligatorias de ejecución y puertas de calidad.
2. Este SDD maestro: objetivo, alcance global, criterios transversales, secuencia y aceptación de la migración.
3. `BASELINE_REQUISITOS.md`: línea base de las 16 observaciones entregadas por el usuario, criterios candidatos y pendientes. Especificaciones de módulos y decisiones arquitectónicas se derivan de ella tras inspeccionar el original.
4. Registros de cambio (uno por intención coherente): `docs/sdd/changes/SIGNA-CHG-NNNN.md`. Contienen requisitos y criterios concretos antes de programar.
5. Pruebas automatizadas y comprobaciones de aceptación — evidencias de conformidad, no sustituyen los requisitos.
6. `TRACEABILITY.md`: relación requisito → cambio → criterio → prueba → evidencia → estado.
7. `COMPATIBILIDAD_RELEASES.md`: matriz objetivo de sistemas, arquitecturas y pruebas de actualización. `RESPALDOS_LIMPIEZA.md`: carpeta predeterminada, conservación de copias y reset explícito. `CONTRASTE_ORIGINAL.md`: evidencia estática de la carpeta local, diferencias y límites; no sustituye las pruebas de ejecución.

Las decisiones de alcance explícitas del usuario actualizan la especificación afectada. No se ajusta documentación después de programar para justificar cambios no previstos. Un diseño provisional se marca como tal hasta validarlo.

## 3. Reglas no negociables
- Ninguna modificación productiva sin especificación y criterios verificables previos.
- Ninguna implementación de comportamiento nuevo ni corrección sin prueba RED previa por causa esperada, salvo casos justificados: refactorización con caracterización GREEN inicial; cambios no ejecutables con comprobación objetiva predefinida.
- Mantener paridad observable: entradas, salidas, errores, orden, redondeo, persistencia y casos límite. Determinar comportamiento del original mediante código, tests y recorridos reproducibles.
- No sobrescribir el SIGNA original ni operar sobre datos académicos reales durante pruebas.
- No falsear pruebas, relajar aserciones arbitrariamente, deshabilitar warnings por conveniencia, declarar paridad sin evidencia ni declarar completa una operación bloqueada.
- Un prompt puede dividirse en cambios pequeños, dependientes entre sí, y cada uno sigue el ciclo completo. Una pregunta informativa sin cambios no exige ejecución de TDD ficticio.

## 4. Catálogo funcional y línea base del recorrido

La fuente detallada es [BASELINE_REQUISITOS.md](BASELINE_REQUISITOS.md), con las 16 observaciones O-01 a O-16 proporcionadas el 22/12/2026. Mantener los identificadores RF previos y crear RF-012 (bonificación), RF-013 (actualización) y RF-014 (limpieza local, nueva solicitud explícita). Se trata de evidencia del recorrido informado: no certifica los casos no ejercitados, todos los límites ni la inspección del código.

| ID | Capacidad | Observación fuente | Alcance |
|---|---|---|---|
| RF-001 | Inicio y períodos | O-01, O-02 | Período, estadísticas por materia/corte, pendientes, semestres 1 o 2. |
| RF-002 | Materias y copia temporal de parámetros | O-02, O-03 | CRUD, campos, tarjetas, búsqueda por estudiante, copia exclusivamente de parámetros hasta cerrar SIGNA. |
| RF-003 | Estudiantes | O-04 | Alta, pegado y vista previa, Excel (no ejecutado), edición sin perder registros, eliminación que conserva configuración. |
| RF-004 | Cortes y actividades | O-05, O-06 | Pesos 100 %, corte 0 %, bloqueo, refresco, directas/subactividades, pesos internos, retiro y recuperación. |
| RF-005 | Notas y consolidado | O-07, O-09 | Rango 0,0–5,0; vacío distinto de cero; pegado visible, asignación a todos, mínimo requerido, aprobación de 3,00 completa. |
| RF-006 | Asistencia | O-10, O-11 | Semanas, recuperación, P/A/J/T y pendientes, nota informativa, consolidado de faltas A en activas. |
| RF-007 | Reportes PDF | O-12 | Corte simplificado/detallado, consolidado, asistencia individual; notas del corte incluyen pendientes e identifican solo por nombre. |
| RF-008 | Personalización | O-14, O-15 | Nombre opcional, icono, color principal, persistencia y semáforo de definitivas. |
| RF-009 | Persistencia, respaldos y restauración | O-13, O-15; SIGNA-CHG-0003 | Carpeta predeterminada elegida por cliente común a manuales/automáticas; manuales únicas fechadas sin sobrescribir; 30 segundos/2 minutos, cinco automáticas propias; preventiva separada; restauración por verificar. |
| RF-010 | Integraciones | O-16 | MCP y otras interfaces no aparecen en el recorrido: investigar original; no confirmado. |
| RF-011 | Instalación y uso de escritorio | O-15, O-16; SIGNA-CHG-0003 | Exclusivamente Windows 11 x64/ARM64 y macOS Intel/Apple Silicon según COMPATIBILIDAD_RELEASES.md; todas las combinaciones NO VERIFICADO. |
| RF-012 | Bonificación | O-08 | Individual/grupal, actividad/promedio/subactividad, original + puntos, tope 5,0, guardar/descartar borrador. |
| RF-013 | Actualización | O-14, O-15, O-16; SIGNA-CHG-0003 | Cada cambio integrado de producto distribuible por actualización oficial estable firmada del repositorio nuevo; conservar datos, preferencias y respaldos, con pruebas por plataforma pendientes. |
| RF-014 | Limpiar datos de este equipo | SIGNA-CHG-0003; contraste estático original | Eliminar catálogo y configuraciones locales solo con confirmación, incluido perfil y carpeta preferida; conservar todos los archivos de respaldos y actualizador; coordinar operaciones y recargar catálogo vacío. |

Los borrados definitivos, la restauración, la importación Excel y la actualización no se ejecutaron en el recorrido. Sus diálogos son evidencia descriptiva, no pruebas aprobadas. Las fórmulas y condiciones detalladas de la línea base se conservan; las partes ambiguas y las no observadas se caracterizan antes de implementar. No agregar prestaciones por suposición.
## 5. Restricciones observadas y controles de calidad

El recorrido original no establecía metas adicionales de rendimiento, accesibilidad, escalabilidad, multiplataforma, control de acceso ni cifrado. La nueva solicitud SIGNA-CHG-0003 introduce explícitamente compatibilidad exclusiva Windows 11/macOS y entrega continua mediante versiones estables actualizables; son objetivos del destino, no garantías ya verificadas. Los demás atributos no se amplían. La tabla diferencia propiedades descritas en el original de los controles de ingeniería internos del proyecto de migración. No convertir estos últimos en supuestas garantías o ampliar el alcance funcional sin decisión expresa.

| ID | Aspecto | Evidencia de origen | Control del trabajo de migración |
|---|---|---|---|
| RNF-001 | Paridad | O-16: recorrido parcial, no todos los casos ejecutados. | Comparar casos caracterizados con el original; divergencias deliberadas documentadas y autorizadas. |
| RNF-002 | Integridad | O-13/O-15: validación SQLite y relaciones, copia preventiva, confirmaciones y retención descritas. | Verificar con datos sintéticos relaciones, fallos, cancelación y recuperación; no declarar restauración validada aún. |
| RNF-003 | Localidad | O-15: manejo local y copias sin internet; actualizaciones consultan repositorio. | No introducir envío de información académica; datos de prueba sintéticos. |
| RNF-004 | Robustez | O-04/O-07/O-15: vistas previas, validación y advertencias observadas. | Comprobar respuestas y conservación de datos en errores según cada requisito. |
| RNF-005 | Usabilidad | O-15: búsqueda, personalización, vistas previas; accesibilidad no medida según O-16. | Preservar flujos UI descritos; no otorgar certificación de accesibilidad. |
| RNF-006 | Mantenibilidad | Norma interna SDD/TDD de la migración; no atributo observado del original. | Código verificable, contratos y pruebas trazables. |
| RNF-007 | Rendimiento y escalabilidad | O-16: no medidos. | Sin metas cuantitativas ni promesas. Medir solo cuando se especifique un cambio que lo requiera. |
| RNF-008 | Seguridad y cifrado | O-15/O-16: respaldos nuevos no cifrados ni protegidos por contraseña; control de acceso y cifrado de base de datos no verificados. | Privilegios mínimos y validación de entradas como práctica interna; no presumir cifrado ni introducirlo como característica sin especificación y aprobación. |
| RNF-009 | Compatibilidad de escritorio | Objetivo SIGNA-CHG-0003; no verificado | Ejecutar pruebas por fila de COMPATIBILIDAD_RELEASES.md; excluir OS/arch fuera de alcance. |
| RNF-010 | Entrega de cambios y actualización segura | Objetivo SIGNA-CHG-0003; no verificado | CI por cambio, release estable identificable, artefactos firmados, instalación/actualización y migración probadas sin perder datos/preferencias ni respaldos. |
## 6. Arquitectura propuesta, por validar
- **Angular:** vistas, formularios, tablas, estado de interfaz, retroalimentación y accesibilidad. No es fuente autoritativa de reglas de negocio.
- **Tauri:** frontera local de ejecución; comandos tipados y permisos necesarios, sin exponer acceso indiscriminado a archivos o ejecución de procesos.
- **Rust:** dominio de calificaciones/asistencia, casos de uso, validación de invariantes y errores; pruebas sin depender de la UI.
- **SQLite:** persistencia local, transacciones, migraciones versionadas, claves y restricciones acordes al esquema que se defina.
- **Contratos de integración:** DTO, errores, versionado y pruebas Angular ↔ comandos Tauri ↔ núcleo Rust ↔ SQLite.
- **Salida de reportes/importación/respaldo:** adaptadores definidos tras inspeccionar formatos y licencias de las dependencias.

La estructura de carpetas, crates, librerías específicas, versiones, mecanismo de reportes, instaladores para los dos sistemas objetivo y esquema de datos se decidirán mediante especificaciones y decisiones documentadas. No seleccionar dependencias ni cambiar tecnología por iniciativa propia.

## 7. Ciclo de cambios y gates

| Gate | Resultado exigido antes de avanzar |
|---|---|
| G0 — Identidad y alcance | Destino independiente confirmado, fuente solo lectura, estado de trabajo inspeccionado. |
| G1 — SDD | ID, requisitos, alcance, comportamiento actual/esperado, criterios de aceptación, casos límite, riesgos y plan de pruebas. |
| G2 — TDD/RED | Test ejecutado y fallo esperado observado; o caracterización GREEN/comprobación objetiva justificada. |
| G3 — TDD/GREEN | Implementación mínima; los criterios nuevos y sus pruebas pasan. |
| G4 — REFACTOR | Limpieza, revisión de código y regresión sin alterar comportamiento. |
| G5 — QA | Pruebas relevantes, build, lint, integración, validación visual o persistencia según alcance; compatibilidad y actualización de acuerdo con la matriz antes de publicar. |
| G6 — Cierre | Trazabilidad completa, comandos/resultados, archivos y pendientes; sin aprobación ficticia. Cada cambio de producto integrado debe quedar enlazado a una release futura o ya aprobada que permita actualizar al cliente. |

Si un gate falla, detener el avance, corregir en el paso correspondiente y volver a validar. Un bloqueo externo no autoriza a saltar gates ni a asegurar que la funcionalidad está lista.

## 8. Estrategia de pruebas
- **Caracterización/paridad:** extraer pruebas existentes o casos observados; mismos datos de entrada y salidas equivalentes, registrar quirks y diferencias.
- **Unidad Rust:** reglas deterministas, límites e invariantes de dominio. Ejemplos: escala de notas, ponderaciones, pendientes, estados de corte y semanas (una vez verificados).
- **Integración Rust/SQLite:** base temporal por test, migraciones, transacciones, operaciones CRUD y errores, reapertura y recuperación.
- **Contratos Tauri:** payloads válidos/erróneos, errores serializados, permisos mínimos.
- **Angular:** lógica UI, formularios, componentes y flujos de interacción con servicios simulados.
- **Escritorio/end-to-end:** recorridos usuario completos, persistencia tras reinicio, datos sintéticos, reportes e importación/exportación; verificar que la UI coincide con la especificación.
- **Visual:** comparación funcional de pantallas, legibilidad, tamaños representativos, estados vacíos, error, edición bloqueada; criterios comprobables en lugar de búsquedas subjetivas.
- **Regresión y no funcionales:** mantener pruebas históricas; medición reproducible si se cambia rendimiento; recuperación, seguridad y consumo de recursos si aplican.
- **Compatibilidad y actualización:** ejecutar casos COMP/UPD de COMPATIBILIDAD_RELEASES.md según fila de plataforma y versión de origen soportada. No publicar ni certificar filas sin evidencia. Probar migraciones de datos, firma/autenticidad, recuperación y conservación de respaldos, preferencias y actualizador.
- **Respaldos y limpieza:** ejecutar BKP/CLR con fixtures, reloj simulado, rutas temporales y SHA-256 de archivos protegidos. Verificar semántica de las copias preventivas y no operar sobre datos reales.
- **Documentación/configuración:** verificar estructura, referencias, consistencia y, cuando pueda ejecutarse, analizar/validar el archivo de configuración antes de aceptarlo.

## 9. Roadmap por entregables (sin fechas inventadas)

| Fase | Entregable | Puerta de salida |
|---|---|---|
| P0. Gobierno | AGENTS, SDD maestro, plantilla y matriz. | Documentos coherentes y política listada; no requiere código de producto. |
| P1. Ingeniería inversa funcional | Inventario del original, módulos, reglas, esquema, contratos, casos límite, test mapping. | Línea base del recorrido (recibida) contrastada con fuente real; brechas, diálogos no ejecutados y dudas listadas. |
| P2. Diseño verificable | ADR, SDD de arquitectura/datos/UI, compatibilidad Windows 11 y Mac, estrategia de actualizador y CI, repositorio nuevo y pruebas. | Compilabilidad y pruebas mínimas reproducibles; identidad de destino confirmada; estrategia de cuatro familias de artefactos. |
| P3. Núcleo y persistencia | Modelado de entidades, reglas de negocio y persistencia, por cortes verticales. | Tests de dominio e integración por requisito; datos sintéticos. |
| P4. Aplicación de escritorio | Angular + Tauri; períodos/materias/estudiantes, cortes/notas, asistencia, consolidado. | Flujo funcional por módulo y regresión; los módulos avanzados no quedan implícitamente excluidos. |
| P5. Complementos | Reportes, personalización, bonificación, respaldo/restauración, limpieza local, actualización e integraciones confirmadas. | Pruebas correspondientes, incluyendo archivos, recuperación, compatibilidad y actualización. |
| P6. Paridad y entrega | Pruebas comparativas, empaquetado, instalación, actualización y verificación de matriz Windows 11/Mac. | Matriz de paridad completa, divergencias autorizadas, pruebas por plataforma aprobadas, firmas y release estable actualizable, instrucciones de instalación/recuperación. |

Las fases pueden subdividirse, pero no se inicia una implementación de módulo cuyo comportamiento requerido siga sin estar suficientemente caracterizado.

## 10. Gestión de decisiones y cierre
Documentar decisiones de arquitectura (ADR) con contexto, alternativas, decisión, motivos, consecuencias y evidencia. Requerir aprobación expresa cuando afecten el alcance, la compatibilidad de los datos, tecnologías base, seguridad, uso de información externa o comportamiento académico. Las decisiones de bajo impacto que se desprendan del requisito se documentan sin frenar el trabajo.

Estados: PROPUESTO, ESPECIFICADO, RED_VERIFICADO, GREEN, EN_VALIDACION, COMPLETADO, BLOQUEADO, SIN_CAMBIO. El estado COMPLETADO significa que todos los controles requeridos del registro han sido satisfechos; los pendientes no verificados se reportan como tales.

**Criterio final de migración:** cada capacidad original incluida en la línea base tiene evidencia trazable de equivalencia o una diferencia autorizada, los datos sintéticos sobreviven a los flujos de guardado/restauración aplicables, el destino se construye y ejecuta, el original continúa intacto y la entrega al cliente está verificada mediante actualizaciones estables compatibles con las plataformas declaradas.


## 11. Política de distribución y operaciones de datos (decisión SIGNA-CHG-0003)

Se aplica únicamente al destino SIGNA VERSION RUST, no modifica el catálogo histórico de observaciones del original.

- **Matriz de destino:** Windows 11 24H2 (ediciones de escritorio aún mantenidas), 25H2, 26H1 donde exista hardware compatible, 26H2, y macOS 15 Sequoia, 26 Tahoe, 27 Golden Gate; arquitecturas x64/ARM64 según fabricante y matriz. Política inicial propuesta de versiones mantenidas, no afirmación de funcionamiento hoy. Véase COMPATIBILIDAD_RELEASES.md. Solo Windows 11 y Mac; Linux y Windows 10 no son objetivos.
- **Actualizaciones:** cada cambio integrado del producto pasa SDD/TDD y CI, queda trazado a versión estable y se prepara para distribución mediante el actualizador oficial del repositorio nuevo. Controlar versión, esquema, SO/arquitectura, firma, preservación de datos y reversión/recuperación segura. No publicar directamente cada commit sin aprobación ni pruebas. No certificar el canal sin una actualización nativa verificada.
- **Respaldos:** manuales y automáticas usan carpeta predeterminada persistente elegida por el cliente. Los manuales son fechados, de nombre único y nunca sobrescriben anteriores; si la carpeta no está disponible, informar sin sustituir destino. Las preventivas de restauración quedan separadas y sin rotación; mantener 5 automáticas gestionadas, no manuales/preventivas.
- **Limpiar datos de este equipo:** con confirmación explícita, reinicia catálogo y configuraciones locales (incluida preferencia de carpeta), conservando físicamente todos los archivos de respaldo, incluso los que se encuentran dentro del directorio de datos y Recovery, así como los archivos del actualizador. Cancelar no elimina nada. Coordinar escrituras, restauración, otras instancias y actualización; no borrar carpetas recursivamente. Pruebas en RESPALDOS_LIMPIEZA.md.
- **Evidencia:** CONTRASTE_ORIGINAL.md documenta coincidencias por revisión estática de la carpeta local SIGNA-main, incluyendo 11 hashes comparados con el repositorio original. El ZIP ya no es fuente requerida. Pruebas de producto, compatibilidad, actualización, respaldos y limpieza permanecen NO EJECUTADO; la verificación de la documentación no acredita funcionamiento.


## 12. Iteración 0.5. Entrega de escritorio y paridad
- SIGNA-CHG-0005. XLS01–03. Datos de UNIPAZ, vista previa y confirmación de estudiantes. Fuente particular de solo lectura y pruebas ficticias.
- SIGNA-CHG-0006. DES01–04. Aplicación Angular con Tauri 2, instaladores y canal estable con verificación de firma. Matriz de la sección 11. La falta de clave pública debe dejar inactivo el canal.
- SIGNA-CHG-0007. CORE01–07. Continuar módulos de la línea base, persistencia SQLite y preparar revisión de archivos en SIGNA-Rust. Sin subir ni publicar. Los registros de cambio y las pruebas de la carpeta SIGNA-Rust contienen la evidencia de esta iteración.
- Decisión técnica inicial. El WebView procesa XLSX con DOMParser y descompresión local limitada sin servicios externos. Rust valida el estado y controla escritura e integridad de SQLite. Persistir un documento de catálogo versionado transaccionalmente para este corte vertical. No abrir bases del original. La paridad completa y la compatibilidad de archivos .aulabk requieren validación independiente.

Consultar [EVIDENCIA.md](EVIDENCIA.md) para el resultado parcial de la iteración y [ENTREGA.md](ENTREGA.md) para las pruebas de instalación y actualización.

## 13. Revisión de contenido para GitHub

Aplicar [SIGNA-CHG-0008](changes/SIGNA-CHG-0008.md) antes de subir el lote de código, especificación y pruebas. Ningún dato de entrada real debe formar parte del historial. Conservar la separación entre una revisión de código y la distribución del producto.

## 14. Verificación de escritorio

[SIGNA-CHG-0009](changes/SIGNA-CHG-0009.md) mantiene una única biblioteca de dominio para cliente y pruebas, y separa los resultados de verificación nativa de la validación de los instaladores.

## 15. Revisión local sin subida

Los cambios 0010–0012 mantienen el trabajo y las pruebas en el equipo. Esperar nueva autorización explícita antes de subir. Las pruebas remotas previas son evidencia histórica. Consultar los registros de cambios para los escenarios funcionales, las asociaciones de columnas XLSX y el ensayo local de cálculo y matrícula.

## 16. Edición continua y acompañamiento académico

[SIGNA-CHG-0017](changes/SIGNA-CHG-0017.md) sustituye el guardado manual general por escritura automática del catálogo y seguimiento independiente de respaldos con drenaje al cierre. Las operaciones con borrador mantienen su confirmación. Se retira Sin clase como opción nueva, conservando la lectura histórica. Se añaden alertas por cortes evaluados independientes de la nota oficial, orden de la matrícula, normalización de nombres y materias, bonificaciones visibles, tema derivado e informes de corte para impresión. Las reglas previas de integridad y autorización de publicación continúan vigentes.

## 17. Seguimiento y nota de asistencia opcional

[SIGNA-CHG-0021](changes/SIGNA-CHG-0021.md) actualiza RF-003–006. El seguimiento preventivo considera cortes iniciados e identifica promedios provisionales, preservando la regla de cortes completos para la mínima oficial. La asistencia sigue siendo informativa al 0 %. El docente puede asignarle un porcentaje del 100 % del corte sin cambiar la escala ni el cómputo de faltas. La gestión de cortes conserva al menos uno en materias ya configuradas. La eliminación de una lista exige confirmar la materia y sus registros asociados.

## 18. Identidad de escritorio y perfil

[SIGNA-CHG-0022](changes/SIGNA-CHG-0022.md) distingue el emblema de SIGNA de la elección personal del docente. Las imágenes forman parte del paquete local. Mantener los identificadores anteriores y separar cualquier versión preliminar de la actualización estable firmada.

## 19. Distribución de fuentes

[SIGNA-CHG-0023](changes/SIGNA-CHG-0023.md) declara MIT para el software propio. Mantener el aviso de licencia, la atribución y el tratamiento independiente de las licencias de dependencias. Las comprobaciones del editor de los instaladores y del actualizador siguen vigentes.

## 20. Excepción para evaluación

[SIGNA-CHG-0024](changes/SIGNA-CHG-0024.md) habilita exclusivamente la entrega preliminar v0.1.0-preview.1 sin firma de distribución, con aviso de riesgo, sumas de comprobación y sin actualización automática. Se conserva el proceso de firma para el canal estable.

## 21. Entrega en la rama principal

[SIGNA-CHG-0025](changes/SIGNA-CHG-0025.md) dirige la entrega autorizada a main y verifica por separado la carpeta que se eligió para respaldos y su ruta física en el proceso de prueba. No se autorizan publicaciones recurrentes en cada commit.

## 22. Cliente preparado para actualizaciones

[SIGNA-CHG-0027](changes/SIGNA-CHG-0027.md) incorpora únicamente la clave pública del titular en la compilación 0.1.1 y exige firma y versión para cada paquete. La primera instalación de esta revisión es manual. La autorización de publicación se limita a v0.1.1-preview.1. Revisar el [procedimiento de entrega](ENTREGA.md) antes de una versión estable.

## 23. Versión principal de descarga y actualización

[SIGNA-CHG-0028](changes/SIGNA-CHG-0028.md) establece que cada versión estable superior sustituye a la anterior como descarga principal y fuente de actualizaciones únicamente tras verificar los cuatro paquetes firmados, latest.json, los instaladores de plataforma y las pruebas de actualización. Marcar como Latest la nueva versión autorizada y conservar el historial de las anteriores. Una preliminar, una firma inválida o una entrega incompleta nunca desplazan la estable.

## 24. Acceso a los instaladores

[SIGNA-CHG-0029](changes/SIGNA-CHG-0029.md) establece que el primer enlace del README abra Releases. Mostrar las descargas por plataforma, el estado de la versión y los avisos de instalación antes de los detalles técnicos. Al cambiar la versión recomendada actualizar todos los enlaces directos y el archivo de sumas.

## 25. Estilos del cliente y entrega 0.1.2

[SIGNA-CHG-0030](changes/SIGNA-CHG-0030.md) exige que Angular utilice la autorización dinámica de estilos de Tauri para conservar la distribución del editor en producción. [SIGNA-CHG-0031](changes/SIGNA-CHG-0031.md) separa la compilación de los cuatro destinos de la firma local y de la promoción de los paquetes verificados a Latest. La excepción a los certificados de plataforma aplica solo a esta entrega.

## 26. Portada del repositorio

[SIGNA-CHG-0032](changes/SIGNA-CHG-0032.md) orienta la portada al docente. La tabla de descarga debe corresponder con la versión disponible. Indicar cómo elegir el procesador, los requisitos, el recorrido de instalación y las tareas académicas antes de las instrucciones de desarrollo.

## 27. Una sola versión en Releases

[SIGNA-CHG-0033](changes/SIGNA-CHG-0033.md) sustituye la conservación de descargas anteriores por la de sus etiquetas e historial Git. Retirar publicaciones anteriores solo después de verificar la nueva versión, sus instaladores, el manifiesto, el canal y la portada. La autorización actual identifica las dos preliminares de 0.1.0 y 0.1.1.

## 28. Instalación ligera

[SIGNA-CHG-0034](changes/SIGNA-CHG-0034.md) deja de integrar el instalador completo de WebView2 en 0.1.2. Si falta el runtime se requiere conexión durante la instalación. La aplicación, los datos académicos y los respaldos continúan siendo locales. La publicación usa exclusivamente los paquetes optimizados tras validarlos y firmarlos.

## 29. Limpieza de retirados en el corte

[SIGNA-CHG-0035](changes/SIGNA-CHG-0035.md) añade Corte → Limpiar retirados. La retirada ordinaria continúa siendo recuperable. La limpieza definitiva exige selección explícita y confirmación, queda limitada al corte desbloqueado y conserva los respaldos existentes. La compactación de SQLite es posterior a la escritura y depende del espacio reutilizable.

## 30. Candidata 0.1.3

[SIGNA-CHG-0036](changes/SIGNA-CHG-0036.md) prepara la distribución de Limpiar retirados mediante el canal estable. Se requieren la matriz de compilación y la firma local de Tauri antes de publicar. El titular autorizó para esta versión la excepción de certificados de editor y notarización.

## 31. Descargas de 0.1.3

[La entrega 0.1.3](changes/SIGNA-CHG-0036.md) distribuye la limpieza de retirados. [SIGNA-CHG-0037](changes/SIGNA-CHG-0037.md) limita la retirada a la publicación 0.1.2 tras comprobar las descargas nuevas y la portada. Las etiquetas de código se mantienen.
