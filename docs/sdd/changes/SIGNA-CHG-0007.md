# SIGNA-CHG-0007 — Paridad y revisión | RF 01 a 14, BKP, CLR
Solicitud. Continuar en repositorio público SIGNA-Rust sin tocar el original. Revisar inventario y diff de cada lote antes de subir. Excluir archivos reales, datos locales, llaves y secretos. Conservar íntegra la línea base de 16 observaciones.

- CORE01. Semestres y materias independientes, estudiantes con ID estable, cortes editables y bloqueo. SQLite local con claves foráneas, WAL, espera ocupada, versión de esquema y escritura atómica por revisión. Rechazar conflictos y recuperar estado anterior.
- CORE02. Ponderaciones por nivel al 100 %, pendientes como cero solo para cálculo, bonos con techo 5, consolidado con mínima hacia arriba y aprobación a dos decimales. Asistencia P+T sobre P+A+T. J solo entra en nota informativa, ausencias activas exclusivamente A.
- CORE03. Respaldo manual y automático en carpeta elegida, creación exclusiva con fecha, agrupar 30 s hasta 120 s, rotar solo cinco automáticos. Comprobar integridad y relaciones antes de restaurar con preventiva. Limpiar exige confirmación y conserva copias y actualizador. No migrar datos reales ni aceptar un formato antiguo sin validarlo.
- TDD. tests/core.test.mjs con SQLite temporal, rollback, valores límite, reloj controlado y datos sintéticos. Contrastar con pruebas Rust, UI y original. El resto de criterios del maestro sigue abierto hasta pruebas de paridad. Riesgo de pérdida mitigado sin operaciones contra el perfil original.

2026-12-22 · G1 definida · G2–G4 parciales · G5–G6 pendientes.

### Extensión de verificación previa a revisión
- CORE04. Simular IPC en Node para probar el controlador del cliente de extremo a extremo, sin atribuirle cobertura del compilador Angular o de comandos reales. Al fallar el guardado de una importación, conservar estudiantes y vista previa. Evitar que la edición rechazada de otra ficha quede guardada accidentalmente. Seleccionar otra materia o cancelar debe descartar borradores de esa ficha.
- CORE05. Confirmar permisos mínimos de diálogo y canal, inventario Git limpio, iconos y cuatro destinos de CI. Las pruebas de contrato son auxiliares. Verificar sintaxis de TS, no equipararla con typecheck.

### Controles de integridad adicionales
- CORE06. Distinguir las cabeceras de respaldos históricos AULABK01 (cifrada) y AULABK02 (contenedor de 48 bytes más SQLite) antes de abrir SQLite. Informar sin modificar el archivo ni el catálogo. No simular compatibilidad ni pedir contraseñas que todavía no se pueden usar. Exigir origen identificable de copias Rust, rotar únicamente las automáticas marcadas internamente del mismo catálogo. Verificar con pruebas sintéticas de rechazo y rotación.
- CORE07. Volver a calcular en Rust las definitivas por estudiante y el consolidado antes de aceptar una escritura. Contrastar con la vista previa del cliente mediante valores de prueba y rechazar divergencias. Las configuraciones incompletas se guardan como borrador sin producir una definitiva válida. La validación de límites y relaciones sigue en el backend. Pruebas nativas pendientes si falta el compilador.

## Evidencia y estado parcial

CORE01–07 · RED por ausencia de src/core.mjs y aserciones posteriores de restauración, cálculo, permisos y reversión del alta. El alta rechazada dejó inicialmente dos alumnos en vez de uno. Se corrigió restaurando el estado anterior. GREEN parcial en tests/core.test.mjs, client.test.mjs y controller.test.mjs. Las pruebas en src-tauri/tests aún no se ejecutaron. Sin migración de formatos originales ni certificación de paridad.

Comandos, cobertura, limitaciones y controles sin ejecutar en [EVIDENCIA.md](../EVIDENCIA.md).
