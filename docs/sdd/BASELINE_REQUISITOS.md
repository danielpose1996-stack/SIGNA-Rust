# Línea base funcional y restricciones observadas — SIGNA VERSION RUST

**Versión:** 1.0 (línea base del recorrido) | **Fecha:** 2026-12-22 | **Cambio:** SIGNA-CHG-0002

**Fuente:** informe de recorrido entregado por el usuario el 22/12/2026. Esta línea base fija lo que debe conservarse en la migración; no equivale a una comprobación independiente del código ni a una certificación de todos los flujos.

**Evidencia:** recorrido de interfaces y comportamientos descritos. Para cada caso específico que no se ejecutó, el estado es NO EJECUTADO (descrito en diálogos). Los atributos sin medición o inspección son NO MEDIDO o PENDIENTE DE CARACTERIZACION. Los escenarios AC de este documento son especificaciones iniciales de pruebas, no pruebas aprobadas ni ejecutadas. Ninguna funcionalidad de Rust se ha implementado por este cambio.

## 1. Observaciones originales y correspondencia

### O-01 — Inicio (RF-001)
Seleccionar el período y consultar estadísticas de notas por materia y corte: promedio sobre 5,0, cantidad de completos y pendientes, mínimo y máximo. Los pendientes aportan 0,0 al cálculo. Se avisa cuando un corte no está configurado; la nota final ponderada se consulta en Nota consolidada.

### O-02 — Períodos y materias (RF-001, RF-002)
Crear semestres por año y semestre 1 o 2; seleccionar o eliminar un semestre. Crear y editar materias con semestre, código, nombre, escuela y grupo o sección opcional; abrirlas o eliminarlas. Las tarjetas muestran datos y conteos de estudiantes y cortes. Buscar por nombre o apellido encuentra las materias de un estudiante dentro del período seleccionado.

### O-03 — Copiar parámetros (RF-002)
Guardar temporalmente la configuración de una materia para pegarla al crear otra (cortes, porcentajes, evaluaciones y trabajos). No copia estudiantes, notas, semanas ni asistencias; dura hasta cerrar SIGNA.

### O-04 — Estudiantes (RF-003)
Agregar individualmente (solo nombre completo obligatorio; documento, correo y celular opcionales), o pegar listas de varios estudiantes en el mismo orden, con vista previa y validación. Importar un listado desde Excel. Buscar, ver detalles, editar datos conservando notas y asistencias, eliminar un estudiante o eliminar toda la lista. La eliminación de lista afecta todas sus notas y asistencias de la materia, incluidos registros retirados; conserva la materia y sus configuraciones.

**Límite de evidencia:** importación Excel y borrados definitivos NO EJECUTADO; comportamiento informado por interfaces/diálogos.

### O-05 — Cortes (RF-004)
Seleccionar, renombrar, agregar, eliminar y bloquear cortes para proteger notas y asistencias. Configurar su contribución a la nota final, con total de 100 %. Un corte con 0 % conserva sus datos; agregar uno no redistribuye automáticamente los porcentajes. Actualizar vuelve a leer la materia si otra instancia la modificó.

### O-06 — Actividades y porcentajes por corte (RF-004)
Agregar, renombrar, ponderar y retirar actividades, con total de 100 % del corte. Cada actividad puede tener nota directa o subactividades. Las subactividades se pueden agregar, renombrar y retirar; se promedian por igual o con porcentajes internos que suman 100 %. Su peso interno distribuye el porcentaje de la actividad, no lo sustituye. Guardar aplica la configuración; los elementos retirados pueden recuperarse con sus datos originales, ajustando porcentajes cuando corresponda.

### O-07 — Notas (RF-005)
Registrar calificaciones entre 0,0 y 5,0 por estudiante y actividad, guardar con Enter y dejar vacío como pendiente. Mostrar promedios, definitiva del corte y estado completo o pendiente. Copiar una columna al portapapeles, pegar notas por línea con vista previa y validación según el orden visible, o asignar una nota a todos, con confirmación de reemplazos. La asignación a todos incluye estudiantes ocultos por el filtro.

### O-08 — Bonificación (RF-012)
Activar puntos por actividad, promedio o subactividad para cada estudiante o para el grupo. Mostrar nota original, bonificación y resultado; el valor grupal sustituye los puntos en el borrador, vaciar quita la asignación y el resultado se limita a 5,0. Se puede guardar o descartar el borrador de la actividad.

### O-09 — Nota consolidada (RF-005)
Mostrar por estudiante cada corte, nota final ponderada, nota mínima requerida en los cortes pendientes y estado académico; buscar y configurar pesos. Los vacíos cuentan como 0,0 solo en el cálculo; un corte se completa cuando todas sus notas están registradas, incluso 0,0. La aprobación es 3,00 en la nota final mostrada con dos decimales cuando todos los cortes están completos. La mínima es el promedio ponderado requerido en cortes pendientes, redondeado hacia arriba a dos decimales.

### O-10 — Asistencia por corte (RF-006)
Crear, editar o retirar semanas de clase o de actividades, con fecha opcional; al crear se puede marcar presente a todos y después cambiar cada registro. Cada estudiante puede tener P (presente), A (ausente), J (justificada), T (tarde) o sin diligenciar. Mostrar P+T/evaluables, porcentaje y estado; permitir búsqueda, resumen general y detalle individual con registros por semana y conteos de estados. Las semanas retiradas pueden recuperarse.

### O-11 — Nota de asistencia y consolidado (RF-006)
Configurar por corte valores de 0,0 a 5,0 para P/A/J/T y promediar solo semanas con esos estados, excluyendo pendientes y sin clase. Es informativa e independiente de la nota académica y del porcentaje de asistencia; al desactivarla conserva los valores guardados. Asistencia consolidada muestra ausencias A por corte y total, contando solo semanas activas; P, J, T, sin clase y pendientes no suman faltas.

### O-12 — Reportes (RF-007)
Generar PDF de notas del corte simplificado (nombre y definitiva) o detallado (actividades, subactividades, pesos, promedios y definitiva), PDF de nota consolidada y PDF individual de asistencia. Los reportes de notas del corte incluyen todos los estudiantes identificados solo por nombre, incluso pendientes; el detallado indica que los vacíos aportan 0,0 solo a los cálculos.

### O-13 — Respaldos y restauración (RF-009)
Generar copias manuales locales con nombre único y fecha; la protección automática agrupa cambios durante 30 segundos y, si continúan, genera una copia como máximo a los 2 minutos. Conserva las 5 automáticas más recientes sin rotar manuales ni preventivas; sin cambios no genera copia. Restaurar un archivo .aulabk verifica integridad SQLite y relaciones, crea una copia preventiva y reemplaza los datos actuales tras confirmación; pide cerrar otras instancias. Copias cifradas antiguas requieren contraseña.

**Límite de evidencia:** restauración NO EJECUTADO; comportamiento descrito en diálogo. El temporizador y rotación deben verificarse con reloj simulado y archivos temporales.

### O-14 — Apariencia y actualización (RF-008, RF-013)
Configurar nombre de docente opcional, icono, color principal y coloreado de notas por rendimiento. El coloreado se aplica a definitivas de corte y nota consolidada: rojo menor de 3,0, amarillo menor de 4,0, verde menor de 4,6 y azul hasta 5,0. Buscar actualizaciones consulta versiones estables del repositorio oficial; la interfaz indica que se conservan datos, preferencias y respaldos al actualizar.

**Límite de evidencia:** actualización NO EJECUTADO; la preservación de datos, preferencias y respaldos es una afirmación de la interfaz que se debe comprobar.

### O-15 — Requisitos no funcionales y restricciones observadas (RF-011, RNF-002, RNF-003, RNF-004, RNF-005, RNF-008)
SIGNA se ejecutó como aplicación de escritorio en Windows y maneja información local. Sus respaldos se hacen localmente sin internet; los nuevos no están cifrados ni protegidos por contraseña. Para proteger la integridad, se describen verificación de SQLite y relaciones antes de restaurar, copia preventiva, confirmaciones para operaciones destructivas y conservación de cinco copias automáticas. La interfaz ofrece validación, vistas previas, mensajes de advertencia, búsqueda y personalización visual. La configuración de apariencia persiste. La búsqueda de actualizaciones consulta el repositorio oficial; la interfaz afirma que las actualizaciones conservan datos, preferencias y respaldos.

**Alcance:** son restricciones observadas, no metas adicionales. No se garantiza cifrado, control de acceso, portabilidad, accesibilidad, escalabilidad o rendimiento a partir de estas observaciones.

### O-16 — Alcance y pendientes de verificación (RF-010, RF-011, RNF-001, RNF-007, RNF-008)
Se recorrieron las interfaces visibles, pero no todas las combinaciones ni casos límite. No se ejecutaron borrados definitivos, restauración, importación Excel ni actualización (NO EJECUTADO); sus diálogos describen esos comportamientos. No se midieron rendimiento, escalabilidad ni accesibilidad (NO MEDIDO), ni se verificaron compatibilidad con otros sistemas, control de acceso o cifrado de la base de datos. No asumir esos atributos como garantizados. No se describe MCP ni modos de asistencia adicionales en este informe: mantenerlos como investigación pendiente, sin marcarlos confirmados ni añadirlos por suposición.

## 2. Escenarios candidatos de aceptación y caracterización

Todos los casos siguientes están **pendientes de implementación y ejecución**. Antes de cada cambio: confirmar comportamiento del original (cuando haya duda), convertir los escenarios pertinentes en pruebas automatizadas, ejecutar RED por causa esperada, implementar y verificar regresión. Los ejemplos numéricos se refieren a la especificación del usuario; verificar reglas exactas del original en los casos límite.

| ID | Escenario que se debe probar | Resultado esperado / condición |
|---|---|---|
| AC-01-01 | Seleccionar semestre y corte configurado con notas completas y pendientes | Muestra promedio, conteos, mínimo y máximo del conjunto correspondiente; los pendientes aportan 0,0 al cálculo. |
| AC-01-02 | Consultar corte no configurado | Presenta aviso; nota final ponderada se consulta en Nota consolidada. |
| AC-02-01 | Crear año y semestre 1 o 2; cambiar selección | Solo semestres admitidos; materias e indicadores pertenecen al período seleccionado. |
| AC-02-02 | Crear y editar materia con campos descritos, omitiendo grupo/sección | Conserva campos, muestra conteo de estudiantes y cortes, puede abrirse. |
| AC-02-03 | Buscar por nombre o apellido de estudiante | Encuentra materias pertinentes únicamente del período actual. |
| AC-02-04 | Solicitar eliminar materia o semestre con datos sintéticos | Se solicita confirmación; verificar alcance exacto de eliminación en el original antes de implementar. |
| AC-03-01 | Copiar parámetros de materia poblada, crear otra y pegar | Copia cortes, pesos, evaluaciones y trabajos; no copia estudiantes, notas, semanas ni asistencia. |
| AC-03-02 | Cerrar y abrir SIGNA tras copiar | Los parámetros temporales no sobreviven al cierre. |
| AC-04-01 | Alta con solo nombre completo; intentar sin nombre | Se acepta nombre como único campo obligatorio; se rechaza falta del campo obligatorio. |
| AC-04-02 | Pegar lista múltiple y revisar antes de confirmar | Vista previa y validación; conserva orden de entrada. |
| AC-04-03 | Editar datos del estudiante con notas/asistencias | Conserva sus registros, asociación e identidad interna. |
| AC-04-04 | Importar Excel sintético | Prueba de caracterización pendiente, incluyendo extensiones y mapeo exactos; diálogo no basta para certificar importación. |
| AC-04-05 | Eliminar estudiante y eliminar lista completa, con datos activos y retirados | Confirmar alcance del original; para lista completa elimina todas las notas/asistencias de la materia (incluidos retirados) y conserva materia/configuraciones. |
| AC-05-01 | Agregar o renombrar corte | No redistribuye automáticamente los porcentajes de cortes existentes al agregar. |
| AC-05-02 | Configurar pesos que suman 100 % y corte de 0 % con registros | Persiste configuración válida; 0 % conserva sus datos. Caracterizar respuesta mientras total sea inválido. |
| AC-05-03 | Bloquear corte e intentar modificar calificaciones/asistencias | Protege notas y asistencias; verificar todas las rutas de modificación. |
| AC-05-04 | Otra instancia modifica materia y se pulsa Actualizar | Lee cambios persistidos; caracterizar concurrencia real y conflictos. |
| AC-06-01 | Crear y configurar actividades con pesos validados | La suma por corte es 100 %; guardar aplica configuración. |
| AC-06-02 | Actividad directa frente a subactividades | Permite una nota directa o cálculo de subactividades; confirmar transición y datos previos. |
| AC-06-03 | Actividad de 40 % con dos subactividades internas de 25 % y 75 % | Sus contribuciones al corte son 10 % y 30 %, no 25 % y 75 % del corte. |
| AC-06-04 | Subactividades de igual peso o ponderadas | Promedio equitativo o pesos internos de 100 %, según configuración; comprobar redondeo. |
| AC-06-05 | Retirar y recuperar actividad/subactividad que contiene notas | Recupera datos originales; ajusta pesos cuando corresponda; caracterizar reglas exactas. |
| AC-07-01 | Registrar 0,0, 5,0, dejar vacío y probar valores fuera de escala | Rango 0,0–5,0 inclusive; Enter guarda; vacío sigue pendiente, 0,0 es una nota registrada. |
| AC-07-02 | Copiar/pegar columna con filtro y orden visible | Vista previa y validación; pegado respeta orden visible. |
| AC-07-03 | Introducir nota a todos con alumnos ocultos y notas previas | Incluye ocultos; pide confirmar reemplazos antes de aplicarlos. |
| AC-07-04 | Llenar y dejar pendientes en un corte | Muestra promedios, definitiva y estado coherentes, sin perder distinción de vacío frente a cero. |
| AC-08-01 | Activar bonificación individual por actividad, promedio o subactividad | Muestra original, bonificación y resultado, con máximo 5,0. |
| AC-08-02 | Aplicar valor grupal tras valores individuales | Sustituye puntos en borrador; vaciar quita asignación. |
| AC-08-03 | Guardar o descartar borrador | Mantiene solo los cambios guardados; caracterizar persistencia al cambiar de actividad. |
| AC-09-01 | Calcular definitiva con cortes de pesos 30 %, 30 %, 40 % y notas 4,0; 3,0; 5,0 | Resultado ponderado esperado 4,10; preservar cálculo y visualización. |
| AC-09-02 | Todos los cortes completos, incluido un 0,0 registrado | Estado completo; evaluar aprobación con nota final mostrada de 3,00 a 2 decimales. |
| AC-09-03 | Cortes pendientes y notas previas, con pesos positivos | Vacíos valen 0,0 solo al calcular; mínima es el promedio ponderado requerido en pendientes redondeado hacia arriba. Caracterizar imposible, peso pendiente 0 y sin pendientes. |
| AC-09-04 | Buscar estudiante y editar pesos | Consolidado refleja búsqueda y pesos guardados válidos; caracteriza actualizaciones. |
| AC-10-01 | Crear semana de clase o actividad, con/sin fecha, marcar presente a todos | Registra P para todos y permite cambiar estados individualmente. |
| AC-10-02 | Registrar P, A, J, T y vacío | Distingue estados, muestra conteos y P+T/evaluables; confirmar denominador y umbrales de estado del original antes de fijarlos. |
| AC-10-03 | Editar, retirar y recuperar semana | Recupera registros originales; verificar numeración y efecto en cálculos. |
| AC-10-04 | Buscar estudiante y consultar resumen o detalle | Datos correspondientes y desglose por semana/conteos. |
| AC-11-01 | Configurar valores P/A/J/T y combinar con vacío y sin clase | Promedia solo estados P/A/J/T; excluye pendientes y sin clase. |
| AC-11-02 | Desactivar y reactivar nota de asistencia | Conserva valores, no modifica definitiva académica ni porcentaje de asistencia. |
| AC-11-03 | Consolidar varios cortes con A y otros estados, incluyendo semanas retiradas | Cuenta solo A en semanas activas por corte y total; los demás estados no suman faltas. |
| AC-12-01 | PDF simplificado de corte con estudiantes completos y pendientes | Todos incluidos, identificados solo por nombre, con definitiva. |
| AC-12-02 | PDF detallado de corte | Actividades, subactividades, pesos, promedios y definitiva; explica tratamiento de vacíos solo en cálculo. |
| AC-12-03 | Solicitar PDF consolidado y detalle individual de asistencia | Archivos válidos que muestran datos pertinentes; caracterizar campos y maquetación exactos. |
| AC-13-01 | Generar manuales consecutivos y sin red | Copias locales con nombre único y fecha, sin cifrado/contraseña nueva. |
| AC-13-02 | Simular cambios agrupados e inactividad | Agrupa cambios durante 30 segundos; con cambios continuos el máximo informado entre el inicio de la agrupación y la copia es 2 minutos; sin cambios no crea copia. Precisar disparador exacto del temporizador. |
| AC-13-03 | Crear más de cinco automáticas junto con manuales/preventivas | Conserva las 5 automáticas más recientes y no rota manuales ni preventivas. |
| AC-13-04 | Restaurar respaldo sintético válido e inválido, y simular cancelación/instancia adicional | Validación previa de integridad SQLite y relaciones; confirmación, copia preventiva y sustitución solo en restauración confirmada válida; pide cerrar instancias. |
| AC-13-05 | Restaurar copia cifrada antigua con contraseña correcta/incorrecta | Requiere contraseña; formatos/cifrado reales y manejo de fallo pendientes de inspección. |
| AC-14-01 | Configurar nombre, icono, color principal y coloreado; reiniciar | Preferencias persisten. |
| AC-14-02 | Activar/desactivar coloreado y evaluar notas a 2,99; 3,00; 3,99; 4,00; 4,59; 4,60; 5,00 | Rojo, amarillo, amarillo, verde, verde, azul, azul; solo definitivas de corte y consolidado. Desactivar elimina coloreado. Caracterizar precisión interna frente a valor mostrado. |
| AC-14-03 | Consultar versiones con respuesta simulada estable/preliminar y probar actualización aislada | Consulta repositorio oficial y usa versiones estables; verificar por separado que datos, preferencias y respaldos sobreviven a una actualización, sin darlo por hecho. |

## 3. Reglas de dominio críticas para evitar regresiones

- Pendiente no es 0,0 registrado: distinguir ausencia, cero explícito y uso de cero únicamente para cálculos correspondientes.
- Pesos del corte y pesos de actividades/subactividades son niveles distintos; sus totales válidos son 100 % en cada nivel que se configure. Un corte de 0 % mantiene registros.
- La bonificación afecta el cálculo que corresponda, conserva nota original y no supera 5,0; borrador no equivale a persistencia.
- Aprobación académica: exige todos los cortes completos y se evalúa umbral 3,00 sobre la nota final mostrada con dos (2) decimales.
- Nota de asistencia informativa, asistencia porcentual y faltas de asistencia consolidada son tres resultados independientes.
- Retiro recuperable no es borrado definitivo. Verificar que la eliminación de la lista sí afecta registros retirados según O-04.
- El alcance de una acción masiva no es siempre el mismo: pegado usa orden visible, asignar a todos incluye estudiantes ocultos.
- Copias locales nuevas no cifradas, compatibilidad con cifradas antiguas solo tras verificar formato y alcance. Actualización estable no demuestra preservación hasta ejecutar las pruebas.

## 4. Inventario de pendientes de caracterización

**PENDIENTE DE CARACTERIZACION** antes de implementar los casos afectados:

- Precisión interna, redondeo de promedios y empates; mínimo/máximo del inicio con cero registros; tratamiento de pesos transitoriamente inválidos; condiciones de corte completo en actividades directas, subdivididas, ponderación 0 y retiradas.
- Fórmula completa de mínima requerida: casos sin cortes pendientes, peso pendiente 0, resultado negativo o superior a 5,0; estado académico en esas combinaciones. El umbral y redondeo observados se conservan.
- Denominador exacto de evaluables y umbrales del estado de asistencia; diferencias entre semanas de clase, actividades y sin clase; numeración, recuperación y otros modos si existieran.
- Identidad y orden estable de estudiantes; duplicados; validación de correo/documento/celular; extensiones de Excel, formatos de pegado, error parcial y caracteres; filtros y orden aplicado al copiar, pegar y asignar a todos.
- Restricciones de corte bloqueado en todos los accesos; recuperación y ponderaciones; gestión de concurrencia, refresco y bloqueos de base de datos.
- Esquema SQLite real, migraciones, borrados y relaciones; formato .aulabk, compatibilidad de respaldos previos, cifrado heredado, opciones de contraseña, reglas de validación y rollback. Temporizador de respaldo y criterio exacto ante fallo.
- Plantillas PDF, campos de consolidado y asistencia, orden, precisión y paginación; el requisito de nombre único se refiere a identificación solo por nombre en los reportes de notas por corte, no a prohibir homónimos.
- Repositorio oficial/artefactos y mecanismo de actualizaciones, compatibilidad de datos y preferencias; integración MCP u otras no observadas.
- NO MEDIDO: rendimiento, escalabilidad, accesibilidad. NO VERIFICADO: otros sistemas operativos, instalación/actualización de principio a fin, control de acceso, cifrado de base de datos. No introducir objetivos adicionales sin decisión explícita.
