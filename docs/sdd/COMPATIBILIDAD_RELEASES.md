# SDD — Compatibilidad de escritorio y entrega de actualizaciones
**Versión:** 1.0 | **Cambio:** SIGNA-CHG-0003 | **Fecha:** 2026-12-22
**Estado:** objetivo aprobado por la solicitud del usuario; alcance de versiones propuesto a partir de fuentes oficiales. Compatibilidad de SIGNA VERSION RUST: NO VERIFICADO. No existe build, CI ni paquete ejecutado por este cambio.

## 1. Objetivo y límites (RF-011, RNF-009)

SIGNA VERSION RUST se distribuirá exclusivamente como aplicación de escritorio para **Windows 11 y macOS**. Windows 10, Windows anteriores, Linux, iOS/iPadOS y Android quedan fuera del objetivo. No crear paquetes ni compromisos de soporte para ellos. La gama de Mac incluye Apple Silicon (ARM64) e Intel (x64) en las versiones que el fabricante permite ejecutar nativamente en cada tipo de equipo.

**Política inicial propuesta:** probar y soportar las versiones de Windows 11 mantenidas por Microsoft para las ediciones de escritorio correspondientes, y las tres generaciones actuales de macOS con actualizaciones del fabricante (15, 26 y 27 al 22/12/2026). No garantizar versiones obsoletas de estas familias ni equipos incompatibles; revisar la matriz antes de cada release y documentar cualquier ampliación o retiro de soporte, solicitando decisión del usuario si cambia el alcance. La elección de versiones y arquitecturas es un objetivo de certificación, no una certificación existente.

## 2. Matriz de versiones y arquitecturas objetivo

Cada fila es una disyunción real de sistema/arquitectura: exigir hardware nativo o VM apropiada en la versión indicada y registrar edición, build/parche, arquitectura y versión del WebView efectivamente usada. No tomar únicamente una compilación cruzada o emulación como evidencia de escritorio.

| ID | OS / generación | Arquitectura | Alcance de dispositivos y ediciones | Paquete previsto | Estado |
|---|---|---|---|---|---|
| PLAT-01 | Windows 11 24H2 | x64 (Intel/AMD) | Enterprise/Education aún mantenidas; Home/Pro fuera de garantía en 24H2 | Instalador Windows x64 | NO VERIFICADO |
| PLAT-02 | Windows 11 24H2 | ARM64 | Enterprise/Education en equipos compatibles | Instalador Windows ARM64 | NO VERIFICADO |
| PLAT-03 | Windows 11 25H2 | x64 (Intel/AMD) | Home/Pro y Enterprise/Education compatibles | Instalador Windows x64 | NO VERIFICADO |
| PLAT-04 | Windows 11 25H2 | ARM64 | Home/Pro y Enterprise/Education en hardware compatible | Instalador Windows ARM64 | NO VERIFICADO |
| PLAT-05 | Windows 11 26H1 | ARM64 | Equipos específicos de nueva generación que admitan 26H1 nativamente; no instalarlo sobre otros equipos para probar | Instalador Windows ARM64 | NO VERIFICADO |
| PLAT-06 | Windows 11 26H2 | x64 (Intel/AMD) | Ediciones de escritorio mantenidas | Instalador Windows x64 | NO VERIFICADO |
| PLAT-07 | Windows 11 26H2 | ARM64 | Ediciones de escritorio y hardware compatibles | Instalador Windows ARM64 | NO VERIFICADO |
| PLAT-08 | macOS 15 Sequoia | x64 Intel | Mac Intel que Apple admite para 15 | .app/.dmg Intel | NO VERIFICADO |
| PLAT-09 | macOS 15 Sequoia | ARM64 Apple Silicon | Mac compatible con 15 | .app/.dmg Apple Silicon | NO VERIFICADO |
| PLAT-10 | macOS 26 Tahoe | x64 Intel | Solo modelos Intel oficialmente compatibles con 26 | .app/.dmg Intel | NO VERIFICADO |
| PLAT-11 | macOS 26 Tahoe | ARM64 Apple Silicon | Mac compatible con 26 | .app/.dmg Apple Silicon | NO VERIFICADO |
| PLAT-12 | macOS 27 Golden Gate | ARM64 Apple Silicon | Mac con chip Apple compatible | .app/.dmg Apple Silicon | NO VERIFICADO |

Windows 11 de 32 bits no es objetivo; 26H1 en x64 no se incluye sin evidencia de hardware compatible. macOS 27 en Intel no es objetivo: esa generación admite Apple Silicon; Intel queda en generaciones compatibles anteriores. Windows 11 21H2/22H2/23H2 y macOS 14 o anteriores no están incluidos en la garantía inicial propuesta. Confirmar como objetivo, si el usuario solicita soportar equipos antiguos adicionales. Para Windows 11 IoT/SE/LTSC o ediciones especializadas, especificar alcance si se solicitan. Los modelos MacBook Air/Pro, iMac, Mac mini, Mac Studio, Mac Pro y otros de Apple se incluyen por compatibilidad de SO/arquitectura, no por prometer pruebas de todos los modelos físicos.

**Producción prevista:** cuatro familias de artefactos (Windows x64, Windows ARM64, macOS x64 e macOS ARM64), con actualizador nativo para cada combinación. Elegir NSIS o MSI mediante ADR reproducible; para Mac paquetes separados por arquitectura inicialmente (un universal es posible solo si se decide y se verifica su contenido de ambas arquitecturas). Targets candidatos: `x86_64-pc-windows-msvc`, `aarch64-pc-windows-msvc`, `x86_64-apple-darwin`, `aarch64-apple-darwin`; validar dependencias nativas, toolchain, versión mínima y empaquetado real antes de fijar el instalador. Windows debe contar con WebView2 compatible y Mac con WKWebView de las versiones objetivo. Firmas de plataforma (Windows firma de código; macOS Developer ID y notarización para distribución fuera de tienda) y firma criptográfica del actualizador son puertas planificadas, no credenciales adquiridas ni artefactos ya firmados.

## 3. Actualizaciones para cada cambio del repositorio (RF-013, RNF-010)

Todo cambio de producto aceptado e integrado al repositorio independiente Rust debe poder llegar al cliente a través de una actualización de SIGNA desde la siguiente versión estable que lo incluya. No exigir reinstalación manual como único mecanismo ni entregar fuentes sin empaquetar. Cambios solo de documentación pueden no necesitar un binario; quedan registrados. No confundir commit, merge, release candidato y versión publicada. Ningún commit se publica sin puertas de calidad.

- Cambio: SDD, TDD RED/GREEN/REFACTOR, QA, trazabilidad y revisión del diff. Anotar qué versiones, datos, pantallas, contratos y plataformas afecta, y estrategia de actualización/recuperación.
- Integración/CI: construir y probar núcleo Rust, Angular, contratos e integración SQLite; ejecutar build y pruebas de empaquetado en las cuatro arquitecturas objetivo. Verificar matriz de entornos completa según la versión, con pruebas de escritorio en equipos/VM compatibles y regresión exigida. Si una fila declarada como soportada no puede comprobarse, no afirmar soporte ni liberar como certificada sin decisión explícita sobre el alcance.
- Release: versión semántica (MAJOR.MINOR.PATCH, política y compatibilidad explícitas), números monotónicos compatibles con el actualizador, etiqueta/tag, commit exacto, notas de cambios, versión del esquema, artefacto por OS/arquitectura, hashes SHA-256 y registro de pruebas. Preparar candidatos; no ofrecer prereleases en el canal estable.
- Distribución: una fuente oficial de releases del **repositorio nuevo** (no el SIGNA original). El actualizador de Tauri es el candidato técnico; debe validar manifest, versión, plataforma, arquitectura y firma de artefacto. Guardar clave privada fuera del código en secretos controlados; clave pública incluida en la aplicación, respaldo seguro de claves y plan de rotación/continuidad antes de publicar. No enviar datos académicos al endpoint.
- Cliente: buscar versiones estables; si hay una más nueva y compatible, indicar versión/cambios y permitir instalar con información suficiente. Mostrar progreso, error y reintento seguro; conservar trabajo local. Sin internet, mantiene el uso académico y no modifica datos por fallos de consulta.
- Integridad: guardar antes de cerrar, no actualizar durante una operación de datos, coordinar otras instancias y respaldo preventivo cuando pueda alterarse el esquema. Instalador/actualizador solo reemplaza archivos de aplicación; catálogo, preferencias y carpetas/archivos de respaldo viven fuera de las rutas reemplazables o se preservan explícitamente. No ejecutar reset de datos como parte de actualizar.
- Migración: versión del esquema separada de la app, migraciones idempotentes según diseño, transaccionales donde aplique, respaldo compatible validado, prueba de actualización desde la versión anterior estable y cada versión de origen soportada (incluye salto de versiones) y distinción de fallos. Rechazar downgrade incompatible y no permitir abrir un esquema de una versión futura sin un mecanismo acordado. Si falla instalar o migrar, preservar datos previos y documentar recuperación/rollback compatible con el estado; no prometer rollback binario sobre esquema ya migrado si no se ha demostrado.
- Publicación: solo después de las pruebas aplicables, firmas y aprobación de versión; conservar versiones de actualización anteriores/recovery según política. Verificar que el manifiesto no referencia artefactos faltantes, firmas incorrectas, otro OS/arch ni builds incompatibles. Mantener historial release ↔ commit ↔ requisitos ↔ pruebas.

## 4. Pruebas de compatibilidad y actualización (candidatas)

Todos estos escenarios tienen estado **NO EJECUTADO**. Aplicar COMP-01 a COMP-09 a cada fila PLAT admisible y UPD-01 a UPD-10 a las cuatro familias de artefactos y versiones de origen soportadas, registrando también versiones de OS correspondientes. Las pruebas de escritorio manuales no se sustituyen solo por CI o mocks. Pruebas destructivas únicamente con fixtures sintéticos y copias temporales.

| ID | Verificación | Criterio de aceptación |
|---|---|---|
| COMP-01 | Build nativo/target y arquitectura de paquete | Cargo y frontend pasan; binario coincide con plataforma/arch, no depende de runtime de otra arquitectura. |
| COMP-02 | Instalación limpia con usuario estándar y dependencias soportadas | Instala correctamente; firma de plataforma verificada; arranca desde acceso/directorio esperado; errores de permisos claros. |
| COMP-03 | Inicio, reinicio, interacción Angular/Tauri y WebView | Interfaz utilizable sin errores; comunicación de comandos y estados coherente. |
| COMP-04 | Recorrido académico sintético | Materias, estudiantes, notas, asistencia, cálculos, bonificación y consolidado coinciden con criterios de la línea base. |
| COMP-05 | Persistencia y permisos locales | Cambios sobreviven cierre/reapertura; rutas de datos por usuario fuera del paquete; espacios, Unicode/rutas y errores de acceso tratados sin pérdida. |
| COMP-06 | Reportes, portapapeles e importación | Flujos integrados y archivos generados correctos, respetando formato confirmado del original. |
| COMP-07 | Respaldos locales y restauración entre equipos/OS | Copias se generan sin internet en carpeta elegida; restauración sintética válida y cambio de ruta si la guardada no existe. |
| COMP-08 | Limpiar datos de este equipo | Resulta catálogo/configuraciones vacíos solo con confirmación; archivos de respaldos y actualizador intactos. |
| COMP-09 | Cierre/reinicio/operaciones concurrentes | Guardados y operaciones críticas se coordinan; no se pierden cambios confirmados. |
| UPD-01 | Versión anterior instalada → nueva versión estable | Detecta, descarga, autentica, instala y arranca en nueva versión/arquitectura; commit/cambio esperado presente. |
| UPD-02 | Salto de una o varias versiones soportadas | Migraciones de datos aplicadas correctamente y sin pérdida; preserva contenido, preferencias y respaldos. |
| UPD-03 | Comparar hashes/datos antes y después | Catálogo conserva comportamiento/datos esperados, preferencias persisten y archivos previos de respaldo no son sobrescritos ni borrados. |
| UPD-04 | Firma/hash alterados o versión manifiesto incongruente | Rechaza artefactos no auténticos/incompatibles sin alterar la instalación ni los datos. |
| UPD-05 | Red ausente/corte durante descarga | Informa o reintenta; app y datos previos siguen operables, sin instalar fragmento. |
| UPD-06 | Prerelease, misma versión, downgrade, otra plataforma/arch | Solo candidato estable superior compatible; rechaza no correspondiente y downgrade incompatible. |
| UPD-07 | Guardado, restauración, limpieza, otra instancia activa | Coordina/bloquea actualización hasta condición segura; informa interrupciones sin pérdida silenciosa. |
| UPD-08 | Fallo controlado de instalador/migración | No destruye el catálogo; recuperación/rollback documentado y probado con fixture; evita ejecutar binario/esquema incompatibles. |
| UPD-09 | Instalación tras limpieza local | Conserva capacidad de actualizar y actualizador; inicia vacío, permite volver a configurar o restaurar. |
| UPD-10 | Validar release, rutas y artefactos de los cuatro targets | Mapa completo de versión/commit/firmas/hash/URL; canal estable publica solo artefactos aprobados. |

Registro de evidencia futuro: ID PLAT, OS/versión/build/edición, arquitectura y modelo/VM, WebView, app origen/destino, commit/tag y SHA-256, fixture, criterio, procedimiento, resultado, fecha y responsable. Estado por combinación: NO VERIFICADO / APROBADO / FALLIDO / BLOQUEADO; solo APROBADO con evidencia.

## 5. Fuentes oficiales consultadas el 22/12/2026

- Microsoft, versiones y mantenimiento Windows: https://learn.microsoft.com/windows/release-health/supported-versions-windows-client
- Microsoft, ciclo de vida Home/Pro (24H2 finalizó mantenimiento en octubre de 2026): https://learn.microsoft.com/es-es/lifecycle/products/windows-11-home-and-pro
- Microsoft, 26H1 en dispositivos específicos: https://learn.microsoft.com/en-us/windows/whats-new/windows-11-version-26h1
- Apple, versiones y compatibilidad: https://support.apple.com/en-us/108382
- Apple, Mac compatibles Sequoia 15: https://support.apple.com/en-us/120282
- Apple, Mac compatibles Tahoe 26: https://support.apple.com/en-us/122867
- Apple, Mac compatibles Golden Gate 27 (Apple Silicon): https://support.apple.com/en-us/127255
- Tauri updater, artefactos con firma requerida: https://v2.tauri.app/plugin/updater/

Estas referencias respaldan las decisiones de plataforma y el mecanismo candidato, no prueban la aplicación SIGNA.

## SIZE34 · Windows 11 x64 y ARM64

En ambas arquitecturas comprobar instalación con WebView2 presente sin red, instalación con WebView2 ausente y red disponible, fallo al faltar ambos y reintento al recuperar conexión. Confirmar que la instalación funcionando sin red permite notas y respaldos. Repetir actualización 0.1.1 a 0.1.2 con conservación de datos ficticios y ajustes. Pendiente en equipos finales. macOS usa WKWebView sin cambios.
