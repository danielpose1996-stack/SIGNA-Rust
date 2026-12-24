# SIGNA-CHG-0004 — Sustituir ZIP por carpeta local de referencia

- Estado: COMPLETADO
- Fecha: 2026-12-22
- Solicitud: utilizar `SIGNA-main` como código de referencia, en lugar del ZIP; informar si no está accesible.
- Alcance: comprobar acceso en solo lectura, fijar identidad de los 11 archivos relevantes de respaldo/limpieza/actualizador comparando hashes Git con los mismos objetos leídos, registrar fuente primaria y evidencia, actualizar SDD y trazabilidad. No ejecutar ni cambiar código original, no considerar instaladores ni tests verificados por lectura.

## SDD — criterios
| ID | Criterio |
|---|---|
| CA-01 | El maestro y AGENTS.md identifican SIGNA-main como fuente primaria local de solo lectura y comprueban disponibilidad al comenzar cada sesión. |
| CA-02 | La carpeta es accesible desde esta sesión; registrar 11 rutas con hash Git local y comparación de objetos consultados al commit fijado; si hay diferencia, indicar archivos y alcance. |
| CA-03 | El contraste distingue coincidencia exacta de archivos, no prueba funcional ni identidad de todo el árbol. Los tests originales existentes leídos no se ejecutaron. |
| CA-04 | El ZIP deja de ser dependencia pendiente, se conserva solo como antecedente; referencias y estado quedan trazados a SIGNA-CHG-0004. |

## Plan TDD documental
Crear comprobación de referencia y manifiesto de archivos, ejecutar antes de cambiar los documentos (RED), aplicar cambio y ejecutar GREEN, regresión de los dos validadores previos. Verificar por separado hashes de los archivos fuente mediante git hash-object sin -w, sin alterar los bytes.

## Ejecución TDD y control documental
- Acceso en lectura comprobado: carpeta indicada, subdirectorios src/tests y archivos de referencia disponibles.
- RED observado: `pwsh -NoProfile -File docs/sdd/validation/validate-local-reference.ps1` código 1, referencias primarias y manifiesto aún ausentes.
- GREEN observado: mismo comando código 0; CA-01 a CA-04 PASS y 11 de 11 hashes de objeto Git local coinciden con los objetos consultados al commit fijado.
- Revisión: se leyeron directamente los métodos locales y los tests originales de confirmación, rollback e integridad; no se ejecutó ningún test ni proceso de la aplicación.
- Regresión: validadores baseline y delivery-data devolvieron código 0.
- Cierre: fuente local de referencia configurada; cambios solo documentales. Las pruebas funcionales y plataformas siguen NO EJECUTADO/NO VERIFICADO.
