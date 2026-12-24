# AGENTS.md — SIGNA a Rust

## Trabajo local y autorización de subida
Trabajar y probar únicamente en local. Mantener los cambios en el equipo y mostrar los archivos y resultados de cada lote al responsable. Esperar su revisión y una nueva indicación explícita antes de subir. No ejecutar acciones remotas de GitHub, activar CI remota ni enviar el código a servicios externos durante este trabajo local. Una autorización anterior no cubre nuevos lotes. No generar claves, configurar secretos ni publicar versiones sin autorización específica por acción.

## Mandato permanente del proyecto
Migrar SIGNA a una aplicación de escritorio independiente, denominada **SIGNA VERSION RUST**, conservando su comportamiento observable y los datos de los usuarios. La base propuesta previamente es Rust + Tauri + Angular + SQLite local; validar las versiones, diseño y esquema reales en el SDD antes de codificar.

**El SIGNA original (C#/.NET + Avalonia) es referencia de solo lectura.** Usar como referencia primaria `SIGNA-main`. Fue accesible el 22/12/2026; comprobar ruta al iniciar cada sesión y, si no hay acceso, informar sin declarar contenido verificado. El ZIP anterior queda sustituido. No editar, migrar in situ, sobrescribir, hacer commit ni push sobre el repositorio original. No usar su base de datos real para pruebas. Verificar la identidad del repositorio de destino antes de cambios de producto, especialmente operaciones Git o destructivas.

## Fuente de verdad
- Leer `docs/sdd/MASTER_SDD.md` al iniciar cualquier tarea del proyecto.
- Consultar `docs/sdd/BASELINE_REQUISITOS.md` como fuente de las 16 observaciones del recorrido. Distinguir requisitos descritos, casos no ejecutados y atributos no medidos; no ampliar alcance por suposición.
- Consultar `docs/sdd/COMPATIBILIDAD_RELEASES.md` y `docs/sdd/RESPALDOS_LIMPIEZA.md` para requisitos de plataforma, actualización y datos. Revisar `docs/sdd/CONTRASTE_ORIGINAL.md` antes de portar esos flujos, usar la carpeta local como fuente de verdad, verificando archivo/revisión y sin afirmar la identidad de todo el árbol ni pruebas no ejecutadas.
- Consultar `docs/sdd/TRACEABILITY.md` y los registros de `docs/sdd/changes/` antes de modificar funcionalidades.
- Cada instrucción del usuario se registra como intención y se contrasta con la especificación vigente. Una consulta sin cambios se registra como análisis; no simular TDD si no existe un comportamiento que modificar.
- Aplicar este proceso a funcionalidades, errores, diseño visual, persistencia, configuración, migraciones, seguridad, rendimiento, refactorizaciones, dependencias, documentación técnica y mantenimiento. Para cambios no ejecutables, definir primero comprobaciones objetivas de aceptación y registrar sus resultados; no inventar pruebas unitarias.
- Nunca implementar una petición a partir del prompt solamente. Usar el prompt como entrada para una especificación pequeña, verificable y trazable.

## Flujo obligatorio: SDD → TDD → implementación → validación → cierre
1. **Entender y especificar (SDD):** inspeccionar fuente actual y pruebas; asignar ID único `SIGNA-CHG-NNNN`; crear o actualizar un registro siguiendo `docs/sdd/CHANGE_TEMPLATE.md`. Escribir objetivo, comportamiento esperado, límites, requisitos afectados, criterios de aceptación, riesgos y plan de pruebas. Si cambia el alcance, actualizar la especificación antes de seguir.
2. **Puerta SDD:** verificar que los criterios son inequívocos, comprobables, compatibles con las reglas existentes y con los datos. No iniciar cambios productivos mientras quede una decisión material sin resolver. Preguntar solo ante una ambigüedad significativa, incompatibilidad, pérdida de datos o decisión de alcance que requiera confirmación. Si el pedido es claro, proceder sin aprobación repetitiva.
3. **TDD — RED:** escribir o adaptar primero la prueba que caracteriza el comportamiento esperado, documentar su ejecución y comprobar que falla por la razón esperada antes de cambiar código productivo. En migración, conservar correspondencia con las pruebas originales, si existen, o crear pruebas de caracterización. En refactorizaciones, ejecutar las pruebas de caracterización en GREEN antes de modificar y conservarlas verdes. Si la prueba ya pasa, investigar: puede no requerirse cambio. Un error de ambiente no demuestra RED.
4. **TDD — GREEN:** implementar únicamente lo necesario para satisfacer los criterios y hacer pasar las pruebas. No modificar expectativas para ocultar un fallo de implementación. Toda alteración de criterios vuelve a SDD y después a TDD.
5. **TDD — REFACTOR:** mejorar el diseño sin alterar comportamiento, manteniendo las pruebas verdes. Aplicar las verificaciones de estilo, tipos, construcción y seguridad que correspondan.
6. **Verificación integral:** ejecutar pruebas afectadas, regresión, controles de calidad y validación manual/visual cuando aplique; para persistencia, comprobar integridad, rollback y compatibilidad. Registrar comandos exactos y resultados observados. Si un control no se pudo ejecutar, explicarlo y marcarlo como pendiente o bloqueado.
7. **Cierre:** actualizar matriz y registro con criterios, pruebas, archivos afectados, resultados, riesgos residuales y estado final. Entregar un resumen verificable al usuario. No declarar terminada una tarea sin evidencia de las verificaciones requeridas.

## Restricciones técnicas
- Preservar reglas funcionales observadas; si hay un error o comportamiento ambiguo en el SIGNA original, documentarlo y no cambiarlo silenciosamente.
- Usar las skills `rust-port` y `rust-best-practices` en la migración; aplicar `rust-review` cuando corresponda una revisión Rust.
- Soporte objetivo exclusivo Windows 11 y macOS, conforme matriz de versiones nativas x64/ARM64. Cada cambio de producto integrado debe poder distribuirse mediante la siguiente release estable compatible, con SDD/TDD, CI, firma y pruebas de actualización; no publicar sin validación ni autorización.
- Respaldo manual/automático en carpeta predeterminada elegida, manuales fechadas únicas sin sobrescribir. Limpieza local con confirmación, sin borrar respaldo ni actualizador, drenando operaciones y recargando estado vacío; preservar archivos incluso si están en el directorio de datos.
- Código idiomático, tipos de dominio, Result/Option, errores claros, invariantes, mínimo privilegio, datos de prueba sintéticos; evitar cambios ajenos al pedido.
- La lógica de cálculo, autorización de operaciones locales, validación y persistencia debe quedar verificable en el núcleo Rust, sin depender exclusivamente de controles visuales.
- No introducir servicios remotos, telemetría, acceso a datos personales, dependencias mayores ni cambios incompatibles sin especificarlos y justificar su impacto.
- No inventar resultados; revisar el diff y no borrar cambios previos del usuario. No publicar, fusionar ni transferir información real sin autorización.

## Verificación mínima cuando exista el proyecto ejecutable
- Rust: `cargo fmt --all -- --check`, `cargo clippy --all-targets --all-features -- -D warnings`, `cargo test --all-features`, `cargo build`, desde el workspace Rust (o con manifest explícito).
- Angular: utilizar los scripts de lint, prueba no interactiva, verificación de tipos y build definidos por el repositorio; seleccionar y documentar el comando real, no asumir que existen scripts.
- Integración Tauri + SQLite: pruebas automatizadas del contrato de comandos y de persistencia, y validación de escritorio según el cambio.
- En una futura CI, hacer obligatorias las puertas aplicables para integrar al repositorio de destino y empaquetar las cuatro familias objetivo. Antes de release estable ejecutar los controles COMP/UPD y BKP/CLR correspondientes, con evidencia por matriz; no declarar compatibilidad no comprobada.

## Formato de reporte por cambio
ID · objetivo · SDD/criterios · RED (o justificación de caracterización) · GREEN/REFACTOR · validaciones · archivos · estado (completado, parcial, bloqueado o sin cambio). Responder en español, conciso y sin afirmar resultados no ejecutados.
