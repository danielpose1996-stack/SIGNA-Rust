# Matriz de trazabilidad — SIGNA VERSION RUST

Actualizada: 2026-12-22. Fuente: [BASELINE_REQUISITOS.md](BASELINE_REQUISITOS.md), observaciones entregadas por el usuario (SIGNA-CHG-0002). Todos los escenarios AC, COMP, UPD, BKP y CLR son criterios candidatos no ejecutados, no tests Rust todavía. SIGNA-CHG-0003 agrega objetivos expresos del usuario sin modificar evidencia histórica; ver COMPATIBILIDAD_RELEASES.md, RESPALDOS_LIMPIEZA.md y CONTRASTE_ORIGINAL.md. SIGNA-CHG-0004 fija SIGNA-main como referencia local de solo lectura, con 11 de 11 hashes coincidentes y pruebas de producto sin ejecutar. La documentación inicial no acredita paridad funcional.

## Cobertura funcional
| Requisito | Módulo | Observaciones | Especificación/cambio | Criterios candidatos | Estado |
|---|---|---|---|---|---|
| RF-001 | Inicio y períodos | O-01, O-02 | SIGNA-CHG-0002 | AC-01-01 a AC-01-02; AC-02-01 | Recorrido informado; pendiente de pruebas |
| RF-002 | Materias y copia temporal | O-02, O-03 | SIGNA-CHG-0002 | AC-02-01 a AC-02-04; AC-03-01 a AC-03-02 | Recorrido informado; borrados definitivos no ejecutados |
| RF-003 | Estudiantes | O-04 | SIGNA-CHG-0002 | AC-04-01 a AC-04-05 | Importación Excel y borrados definitivos no ejecutados |
| RF-004 | Cortes y actividades | O-05, O-06 | SIGNA-CHG-0002 | AC-05-01 a AC-05-04; AC-06-01 a AC-06-05 | Recorrido informado; pendientes de caracterización |
| RF-005 | Notas y consolidado | O-07, O-09 | SIGNA-CHG-0002 | AC-07-01 a AC-07-04; AC-09-01 a AC-09-04 | Recorrido informado; pendientes de pruebas |
| RF-006 | Asistencia | O-10, O-11 | SIGNA-CHG-0002 | AC-10-01 a AC-10-04; AC-11-01 a AC-11-03 | Recorrido informado; pendientes de caracterización |
| RF-007 | Reportes | O-12 | SIGNA-CHG-0002 | AC-12-01 a AC-12-03 | Recorrido informado; pendientes de pruebas |
| RF-008 | Personalización | O-14, O-15 | SIGNA-CHG-0002 | AC-14-01 a AC-14-02 | Recorrido informado; pendientes de pruebas |
| RF-009 | Persistencia y respaldos | O-13, O-15 | SIGNA-CHG-0002/0003 | AC-13-01 a AC-13-05; BKP-01 a BKP-11 | Revisión estática local de fuente; pruebas pendientes |
| RF-010 | Integraciones | O-16 | Pendiente | — | No observado; investigar MCP y otros en el original |
| RF-011 | Escritorio e instalación | O-15, O-16; nuevo objetivo | SIGNA-CHG-0002/0003 | COMP-01 a COMP-09; PLAT-01 a PLAT-12 | Solo Windows 11/macOS, matriz no verificada |
| RF-012 | Bonificaciones | O-08 | SIGNA-CHG-0002 | AC-08-01 a AC-08-03 | Recorrido informado; pendientes de pruebas |
| RF-013 | Actualización | O-14, O-15, O-16; nuevo objetivo | SIGNA-CHG-0002/0003 | AC-14-03; UPD-01 a UPD-10 | Actualización no ejecutada |
| RF-014 | Limpiar datos de este equipo | Solicitud nueva 0003; código original consultado | SIGNA-CHG-0003 | CLR-01 a CLR-07 | Revisión estática local de fuente; pruebas pendientes |

## Cobertura no funcional / restricciones
| Requisito | Capacidad | Fuente | Pruebas/evidencia prevista | Estado |
|---|---|---|---|---|
| RNF-001 | Paridad | O-16 / norma interna | Comparaciones del original y pruebas por requisito | Pendiente |
| RNF-002 | Integridad | O-13, O-15 | AC-04-05; AC-13-03 a AC-13-05 | Descrita; pruebas pendientes |
| RNF-003 | Localidad | O-15 | AC-13-01; AC-14-03 | Información local observada; verificar |
| RNF-004 | Robustez | O-04, O-07, O-15 | AC-04-02; AC-07-01 a AC-07-03 | Interfaces observadas; validar |
| RNF-005 | Usabilidad | O-15, O-16 | Flujos descritos por módulo; AC-14-01 | Accesibilidad no medida |
| RNF-006 | Mantenibilidad | SIGNA-CHG-0001 y SIGNA-CHG-0002 | Verificación de documentación inicial; no cubre código | Parcial; norma interna |
| RNF-007 | Rendimiento/escalabilidad | O-16 | Sin objetivo adicional; medición si se especifica | No medidos |
| RNF-008 | Seguridad/cifrado | O-15, O-16 | AC-13-01, AC-13-04, AC-13-05 | Nuevas copias no cifradas; acceso y cifrado DB no verificados |
| RNF-009 | Compatibilidad exclusiva | SIGNA-CHG-0003 | COMP-01 a COMP-09; PLAT-01 a PLAT-12 | Matriz definida; no verificada |
| RNF-010 | Entrega segura y actualizable | SIGNA-CHG-0003 | UPD-01 a UPD-10 | CI/update pendientes |

## Observación → requisito → escenario
| Observación | Requisitos | Criterios candidatos | Evidencia / pendiente |
|---|---|---|---|
| O-01 | RF-001 | AC-01-01 a AC-01-02 | Recorrido informado |
| O-02 | RF-001, RF-002 | AC-02-01 a AC-02-04 | Borrados definitivos no ejecutados |
| O-03 | RF-002 | AC-03-01 a AC-03-02 | Recorrido informado |
| O-04 | RF-003, RNF-002, RNF-004 | AC-04-01 a AC-04-05 | Excel y borrados definitivos no ejecutados |
| O-05 | RF-004 | AC-05-01 a AC-05-04 | Recorrido informado; concurrencia pendiente |
| O-06 | RF-004 | AC-06-01 a AC-06-05 | Recorrido informado |
| O-07 | RF-005 | AC-07-01 a AC-07-04 | Recorrido informado |
| O-08 | RF-012 | AC-08-01 a AC-08-03 | Recorrido informado |
| O-09 | RF-005 | AC-09-01 a AC-09-04 | Recorrido informado; fórmulas límite pendientes |
| O-10 | RF-006 | AC-10-01 a AC-10-04 | Denominador y umbrales por caracterizar |
| O-11 | RF-006 | AC-11-01 a AC-11-03 | Recorrido informado |
| O-12 | RF-007 | AC-12-01 a AC-12-03 | Recorrido informado; validar PDFs |
| O-13 | RF-009, RNF-002, RNF-003, RNF-008 | AC-13-01 a AC-13-05 | Restauración no ejecutada |
| O-14 | RF-008, RF-013 | AC-14-01 a AC-14-03 | Actualización no ejecutada |
| O-15 | RF-011, RNF-002, RNF-003, RNF-004, RNF-005, RNF-008 | AC-13-01 a AC-13-05; AC-14-01 a AC-14-03 | Restricciones descritas, no metas nuevas |
| O-16 | RF-010, RF-011, RNF-001, RNF-007, RNF-008 | Caracterización pendiente | No medidos/no verificados; no certificar |

## Nuevos objetivos → prueba de aceptación pendiente

| Prueba | Requisitos | Estado |
|---|---|---|
| COMP-01 | RF-011, RNF-009 | NO EJECUTADO |
| COMP-02 | RF-011, RNF-009 | NO EJECUTADO |
| COMP-03 | RF-011, RNF-009 | NO EJECUTADO |
| COMP-04 | RF-001 a RF-008, RF-012, RNF-009 | NO EJECUTADO |
| COMP-05 | RF-009, RF-011, RNF-002, RNF-009 | NO EJECUTADO |
| COMP-06 | RF-003, RF-005, RF-007, RNF-009 | NO EJECUTADO |
| COMP-07 | RF-009, RNF-002, RNF-009 | NO EJECUTADO |
| COMP-08 | RF-014, RNF-002, RNF-009 | NO EJECUTADO |
| COMP-09 | RF-009, RF-011, RNF-002, RNF-009 | NO EJECUTADO |
| UPD-01 | RF-013, RNF-010 | NO EJECUTADO |
| UPD-02 | RF-013, RNF-010, RNF-002 | NO EJECUTADO |
| UPD-03 | RF-009, RF-013, RNF-002, RNF-010 | NO EJECUTADO |
| UPD-04 | RF-013, RNF-008, RNF-010 | NO EJECUTADO |
| UPD-05 | RF-013, RNF-010 | NO EJECUTADO |
| UPD-06 | RF-013, RNF-009, RNF-010 | NO EJECUTADO |
| UPD-07 | RF-009, RF-013, RF-014, RNF-002 | NO EJECUTADO |
| UPD-08 | RF-013, RNF-002, RNF-010 | NO EJECUTADO |
| UPD-09 | RF-013, RF-014, RNF-010 | NO EJECUTADO |
| UPD-10 | RF-013, RNF-009, RNF-010 | NO EJECUTADO |
| BKP-01 | RF-009, RNF-003 | NO EJECUTADO |
| BKP-02 | RF-009, RNF-002 | NO EJECUTADO |
| BKP-03 | RF-009, RNF-004 | NO EJECUTADO |
| BKP-04 | RF-009, RNF-002 | NO EJECUTADO |
| BKP-05 | RF-009, RNF-002 | NO EJECUTADO |
| BKP-06 | RF-009, RNF-002, RNF-008 | NO EJECUTADO |
| BKP-07 | RF-009, RNF-002, RNF-003 | NO EJECUTADO |
| BKP-08 | RF-009, RNF-002 | NO EJECUTADO |
| BKP-09 | RF-009, RNF-008 | NO EJECUTADO |
| BKP-10 | RF-009, RNF-009 | NO EJECUTADO |
| BKP-11 | RF-009, RNF-002 | NO EJECUTADO |
| CLR-01 | RF-014, RNF-002 | NO EJECUTADO |
| CLR-02 | RF-014, RNF-002 | NO EJECUTADO |
| CLR-03 | RF-014, RF-009, RF-013, RNF-002 | NO EJECUTADO |
| CLR-04 | RF-014, RNF-002 | NO EJECUTADO |
| CLR-05 | RF-014, RNF-002, RNF-004 | NO EJECUTADO |
| CLR-06 | RF-014, RNF-002, RNF-004 | NO EJECUTADO |
| CLR-07 | RF-014, RF-009, RF-013, RNF-010 | NO EJECUTADO |

## Registro de cambios
| ID | Solicitud | Artefacto | Estado |
|---|---|---|---|
| SIGNA-CHG-0001 | Configurar SDD maestro + TDD obligatorio | changes/SIGNA-CHG-0001.md | COMPLETADO |
| SIGNA-CHG-0002 | Incorporar línea base de las 16 observaciones y criterios candidatos | changes/SIGNA-CHG-0002.md | COMPLETADO |
| SIGNA-CHG-0003 | Plataforma objetivo, ciclo release actualizable, carpeta de respaldo y limpieza local | changes/SIGNA-CHG-0003.md | COMPLETADO |
| SIGNA-CHG-0004 | Establecer carpeta SIGNA-main de solo lectura como referencia; verificar hashes | changes/SIGNA-CHG-0004.md | COMPLETADO |
| SIGNA-CHG-0005 | Estudiantes XLS01–03 | changes/SIGNA-CHG-0005.md · excel, synthetic, controller | PARCIAL |
| SIGNA-CHG-0006 | Instalación y actualización DES01–04 | changes/SIGNA-CHG-0006.md · desktop, client, ENTREGA.md | PARCIAL |
| SIGNA-CHG-0007 | Paridad CORE01–07 | changes/SIGNA-CHG-0007.md · core, controller, storage y contract | PARCIAL |
| SIGNA-CHG-0008 | Revisión de contenido PUB01–03 | changes/SIGNA-CHG-0008.md · desktop, review | EN REVISIÓN |

Resultados y límites de la iteración en [EVIDENCIA.md](EVIDENCIA.md). Los casos históricos mantienen el estado inicial hasta acreditar el criterio completo.
