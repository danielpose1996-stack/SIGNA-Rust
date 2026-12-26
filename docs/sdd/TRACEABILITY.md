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
| SIGNA-CHG-0008 | Revisión de contenido PUB01–03 | changes/SIGNA-CHG-0008.md · desktop, review | VERIFICADO EN RAMA |
| SIGNA-CHG-0009 | CI01–04 | changes/SIGNA-CHG-0009.md · client, contract, storage, workflow | EN VALIDACIÓN |
| SIGNA-CHG-0010 | F01–05 · escenarios funcionales y trabajo local | changes/SIGNA-CHG-0010.md · controller y client | PARCIAL |
| SIGNA-CHG-0011 | XLS04–07 · hojas, columnas y formato numérico | changes/SIGNA-CHG-0011.md · excel, synthetic y controller | PARCIAL |
| SIGNA-CHG-0012 | LOC01–03 · arranque y ensayo local | changes/SIGNA-CHG-0012.md · client y synthetic | PARCIAL |
| SIGNA-CHG-0013 | LOC04-06 · iniciador de Windows | changes/SIGNA-CHG-0013.md · client y prueba desde System32 | PARCIAL · arranque observado en 0014 |
| SIGNA-CHG-0014 | UI01–04 · distribución académica y carga por columnas | changes/SIGNA-CHG-0014.md · client, controller y revisión Windows | PARCIAL · verificación visual limitada |
| SIGNA-CHG-0015 | DOC01–07 · evaluación y asistencia, protección y persistencia | changes/SIGNA-CHG-0015.md · client, controller, contract, storage y prueba Windows | PARCIAL · 60 + 9 aprobadas, falta revisión visual final |
| SIGNA-CHG-0016 | ORG01–03 · herramientas agrupadas y retorno al contexto docente | changes/SIGNA-CHG-0016.md · client y controller, regresión de 66 + 9 aprobadas | PARCIAL · falta interacción en la ventana final |
| SIGNA-CHG-0017 | AUT01–02, BON03, VIS04, MAT05, ASI06, RIE07, PDF08 · edición continua y seguimiento docente | [Registro y guía](changes/SIGNA-CHG-0017.md) · 82 pruebas de cliente y 14 de Rust aprobadas, cinco informes sintéticos revisados | PARCIAL · validación funcional manual a cargo del docente |
| SIGNA-CHG-0018 | RF-003 · REI01–03 · reingreso y diagnóstico de matrícula | [Registro](changes/SIGNA-CHG-0018.md) · 85 pruebas de cliente y 17 de Rust aprobadas | EN_VALIDACION · caso particular pendiente de comprobación por el docente |
| SIGNA-CHG-0019 | RF-002, RF-003 · BUS01–03 · búsqueda por matrícula y acceso a la fila | [Registro](changes/SIGNA-CHG-0019.md) · 90 pruebas de cliente y 17 de Rust aprobadas | EN_VALIDACION · revisión manual del docente |
| SIGNA-CHG-0020 | RF-012 · BON04–06 · jerarquía y alcance de la bonificación | [Registro](changes/SIGNA-CHG-0020.md) · 95 pruebas de cliente, 17 de Rust y WebView2 a dos anchos aprobadas | EN_VALIDACION · revisión manual del docente |
| SIGNA-CHG-0021 | RF-001, RF-003–007 · RIE08, COR08, ASI08–09, LIS08 · alerta provisional, cortes, asistencia ponderada y lista | [Registro](changes/SIGNA-CHG-0021.md) · 106 pruebas de cliente y 23 de Rust aprobadas | EN_VALIDACION · interacción a cargo del docente |
| SIGNA-CHG-0022 | RF-008, RF-011, RF-013 · ICO01–02, AVA01, PUB02–03, CI03 | [Registro](changes/SIGNA-CHG-0022.md) · iconos, perfiles y entrega · 112 casos del cliente y 23 de Rust | EN_VALIDACION · faltan instalación y firma |
| SIGNA-CHG-0023 | LIC01 · licencia MIT | [Registro](changes/SIGNA-CHG-0023.md) · metadatos, aviso y filtro · 113 casos del cliente y 23 de Rust | COMPLETADO local |
| SIGNA-CHG-0024 | RF-011 · PRE01–03 · preliminar sin firma | [Registro](changes/SIGNA-CHG-0024.md) · 115 pruebas de cliente | EN_VALIDACION · requiere evidencia de Actions y Releases |
| SIGNA-CHG-0025 | MAC01, MAIN01 · alias de ruta e integración en main | [Registro](changes/SIGNA-CHG-0025.md) · 115 pruebas de cliente y 23 de Rust locales | EN_VALIDACION · ver ejecución de main |
| SIGNA-CHG-0027 | RF-011 · UPD27A–E, PRE27 · clave pública y verificación de paquetes | [Registro](changes/SIGNA-CHG-0027.md) · 121 pruebas de cliente y 25 de Rust | EN_VALIDACION · actualización real pendiente |
| SIGNA-CHG-0028 | RF-011 · REL28A–C · promoción de versiones firmadas | [Registro](changes/SIGNA-CHG-0028.md) · política de entrega | ESPECIFICADO · publicación estable pendiente |
| SIGNA-CHG-0029 | RF-011 · DOC29A–C · enlace inicial y descargas por equipo | [Registro](changes/SIGNA-CHG-0029.md) · enlaces y regresión de documentación | VALIDADO localmente |
| SIGNA-CHG-0030 | RF-006 · UI30A · estilos en el editor empaquetado | [Registro](changes/SIGNA-CHG-0030.md) · Angular y WebView2 | VALIDADO localmente con datos sintéticos |
| SIGNA-CHG-0031 | RF-011 · REL31A–C · versión 0.1.2 | [Registro](changes/SIGNA-CHG-0031.md) · preparación y firma separadas | PUBLICADA · 0.1.2 validada en el canal, prueba en equipo pendiente |
| SIGNA-CHG-0032 | RF-011 · DOC32A–C · portada para docentes | [Registro](changes/SIGNA-CHG-0032.md) · inventario público, enlaces y requisitos | VALIDADO · enlaces a v0.1.2 |
| SIGNA-CHG-0033 | RF-011 · REL33A–C · mantener una sola entrega | [Registro](changes/SIGNA-CHG-0033.md) · control de inventarios | [Verificación tras la publicación](https://github.com/danielpose1996-stack/SIGNA-Rust/actions/workflows/retire.yml) · exige una sola entrega |
| SIGNA-CHG-0034 | RF-011 · SIZE34A–C · instaladores ligeros | [Registro](changes/SIGNA-CHG-0034.md) · WebView2 y perfiles de producción | PUBLICADA · pesos medidos, instalación manual pendiente |
| SIGNA-CHG-0035 | RF-004–006, RF-009 · RET35A–E | [Registro](changes/SIGNA-CHG-0035.md) · limpieza de retirados, aislamiento, confirmación y compactación | Validación automatizada local · interacción nativa pendiente |
| SIGNA-CHG-0036 | RF-011 · REL36A–D | [Registro](changes/SIGNA-CHG-0036.md) · actualización 0.1.3 | Publicada · canal de actualización comprobado, instalación manual pendiente |
| SIGNA-CHG-0037 | RF-011 · REL37A–C | [Registro](changes/SIGNA-CHG-0037.md) · portada y conservación de etiquetas | [Verificación de descargas y retirada](https://github.com/danielpose1996-stack/SIGNA-Rust/actions/workflows/retire.yml) |

Resultados y límites de la iteración en [EVIDENCIA.md](EVIDENCIA.md). Los casos históricos mantienen el estado inicial hasta acreditar el criterio completo.
