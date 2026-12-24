# SIGNA-CHG-0003 — Compatibilidad, actualizaciones, respaldos y limpieza local

- Estado: COMPLETADO
- Fecha: 2026-12-22
- Solicitud: limitar el destino a Windows 11 y Mac; cada cambio de producto debe poder llegar mediante actualizaciones; definir matriz de versiones/arquitecturas y pruebas; explicitar carpeta predeterminada común de respaldos, manuales fechados y únicos sin sobrescribir; incorporar limpieza local con confirmación, preservando respaldos y actualizador.
- Requisitos: RF-009, RF-011, RF-013, RF-014, RNF-002, RNF-003, RNF-008, RNF-009 y RNF-010.
- Fuente: nueva solicitud explícita del usuario; las observaciones O-01 a O-16 permanecen como evidencia histórica del recorrido, no se reescriben como hechos nuevos.
- Alcance: documentación de destino, matriz de compatibilidad y pruebas, política de release, especificación de respaldos/limpieza, contraste estático con original si es accesible. Excluye implementar/ejecutar limpieza, instalar, compilar o publicar el aplicativo.
- Decisión propuesta: acotar versiones soportadas iniciales de cada familia a las que reciben mantenimiento del fabricante y a equipos compatibles (Apple Silicon e Intel donde el OS los admite; Windows x64 y ARM64 donde el OS los admite). Cualquier ampliación o retirada se registra antes de publicar.
- Interpretación de cada cambio: cada modificación de producto integrada debe ser distribuible mediante la siguiente versión estable que la incluye, tras la matriz de calidad; no instalar código crudo de un commit ni publicar automáticamente una versión fallida.

## SDD — criterios
| ID | Criterio |
|---|---|
| CA-01 | Documentar solo Windows 11 y macOS; matriz explícita de versiones/arquitecturas, incluidas restricciones de hardware y estado NO VERIFICADO. |
| CA-02 | Definir CI/release por cambio y por versión, paquetes por plataforma, firma/verificación, preservación de datos y prueba de instalación, actualización y recuperación con versiones anterior y nueva. |
| CA-03 | Manuales y automáticos en carpeta predeterminada elegida, persistente y modificable; manuales con fecha y nombre único, nunca sobrescribir; carpeta no disponible genera error sin destino sustituto; preventivas tienen tratamiento diferenciado. |
| CA-04 | Añadir RF-014: limpiar catálogo y configuraciones locales con confirmación, reset de preferencias y carpeta elegida, conservar todos los archivos de respaldo y actualizador, incluso dentro del directorio local/Recovery, cancelación y exclusión de operaciones simultáneas. |
| CA-05 | Registrar evidencia exacta disponible del original y discrepancias/pendientes; distinguir revisión estática del repositorio de ZIP no inspeccionado y de pruebas no ejecutadas. |
| CA-06 | Vincular objetivos y pruebas de compatibilidad, actualizaciones y datos en maestro, matriz y registros; conservar identificadores y 16 observaciones históricas; no hacer afirmaciones de compatibilidad comprobada. |

## TDD documental
Antes de editar especificaciones, crear validador de los criterios, ejecutar RED por falta de nuevos archivos; después ejecutar GREEN y regresión del validador anterior. Los escenarios funcionales y de compatibilidad se diseñan pero no se ejecutan hasta disponer de código destino y plataformas de prueba.

## Ejecución TDD y control documental
- RED observado: `pwsh -NoProfile -File docs/sdd/validation/validate-delivery-data.ps1` código 1, por ausencia de COMPATIBILIDAD_RELEASES.md, RESPALDOS_LIMPIEZA.md y CONTRASTE_ORIGINAL.md.
- GREEN observado tras explicitar la versión anterior estable en las pruebas de actualización: código 0, CA-01 a CA-06 PASS, 12 combinaciones y 37 escenarios COMP/UPD/BKP/CLR candidatos.
- Regresión: `pwsh -NoProfile -File docs/sdd/validation/validate-baseline.ps1` código 0, 16 observaciones históricas y 51 escenarios AC conservados.
- Referencia original: lectura estática del commit 70f044766fae07fc7d9e804b5beda1d5d685bb33; al comienzo no se pudo extraer el ZIP. El usuario suministró después carpeta local accesible: cambio SIGNA-CHG-0004 sustituye fuente y verifica coincidencias exactas de archivos.
- Cierre: alcance documental completado. No se ejecutaron tests funcionales, compilación, CI, instalación, actualización, respaldo/restauración ni borrado real. No se modificó el original.
