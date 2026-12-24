# SIGNA-CHG-0027 — Cliente con actualizador verificable

23/12/2026 · RF-011, RNF-009 · G1

El responsable generó y conserva su par de firma del actualizador. La edición anterior v0.1.0-preview.1 no contiene ancla de confianza. Para actualizar desde SIGNA es necesaria una instalación manual inicial del cliente con la clave pública. La firma del actualizador y los certificados del sistema operativo son independientes. No usar la clave privada ni el secreto para probar. No cambiar datos, permisos del catálogo, certificados de plataforma ni el endpoint oficial.

- UPD27A. Incorporar únicamente un recurso público de formato reconocido con huella explícita, verificable al compilar. No cargar una ruta ni una clave desde las preferencias o variables de ejecución de los usuarios. Registrar el plugin en Windows y macOS de las dos arquitecturas. Exigir versión incluida en la firma, HTTPS y sin descensos. Verificar un rechazo por clave errónea y mantener la confirmación, respaldo y bloqueo por cambios pendientes.
- UPD27B. El diálogo comunica qué requiere la consulta y que los cambios del repositorio sin una versión superior no activan la descarga. Limpiar versión candidata al reintentar. Si el canal no existe o la red falla no indicar éxito ni reiniciar.
- UPD27C. Preparar cuatro artefactos actualizables, Windows NSIS y macOS app.tar.gz. Activar exclusivamente versiones estables posteriores, acompañadas de firmas y un manifiesto de todas las arquitecturas. Bloquear archivos ausentes y no sobrescribir firmas. Antes de distribución estable se exige prueba de actualización real y recuperación por cada plataforma. Separar cualquier preliminar de la publicación estable.

Criterios verificables mediante pruebas de contratos e integración en la compilación, con dobles del flujo para cancelación y error. No atribuir a una prueba simulada la verificación criptográfica de una entrega. Una nueva distribución y la modalidad de firma quedan sujetas a la autorización específica de su titular.

## G2 · RED y alcance de la preparación de paquetes

`node.exe --test --test-name-pattern=UPD27 tests/desktop.test.mjs tests/controller.test.mjs` reprodujo la clave ausente y el candidato obsoleto tras un fallo de conexión. La compilación con clave pública fija debe continuar sin acceder a la clave privada.

Para UPD27C, verificar de nuevo los paquetes en el equipo que prepara latest.json, mediante las mismas bibliotecas de verificación de Tauri ya fijadas en Cargo.lock. Evitar que una firma de texto arbitraria o para una versión diferente produzca un manifiesto de publicación. Rechazar enlaces, firmas corruptas y claves sustituidas. Se trabaja en un directorio de preparación aislado. La firma operativa y la publicación estable son acciones distintas a la programación de este control. No se ejecutarán con la clave real como parte de las pruebas.

## Ampliación autorizada · UPD27D y PRE27

Se autoriza integrar en main la clave pública comprobada y publicar una sola preliminar v0.1.1-preview.1, con versión interna 0.1.1, después de validar Windows x64 y ARM64 y Mac Intel y Apple Silicon. La transición parte de cadc2b4. El usuario de la edición inicial debe instalar esta nueva edición manualmente. La versión estable futura deberá superar 0.1.1. Esta etapa no autoriza configurar secretos, usar la clave privada ni publicar latest.json. La publicación es solo para evaluación, sin certificado de editor ni notarización.

Mantener una ruta de firma fuera de GitHub. Un operador podrá reunir los cuatro paquetes en una carpeta local, firmarlos con la CLI de Tauri y su contraseña interactiva y generar el manifiesto tras verificación. En Mac preparar el archivo .app.tar.gz a partir de la app construida, sin distribuir ese archivo como si fuera el DMG. Nunca hacer que el equipo de un docente genere claves. El control del manifiesto rechazará entradas que no sean archivos, versiones distintas de la compilada y firmas inválidas. El verificador es una herramienta del desarrollador. No se distribuye dentro de SIGNA.

El caso UPD27C se ejecutó antes del cambio con cuatro archivos ficticios y firmas arbitrarias. El script antiguo devolvió código 0 en vez de rechazarlos. La comprobación de un candidato estable real requiere autorización separada.

## UPD27E · Operación local futura

Un solo comando de mantenimiento comprueba que estén los cuatro paquetes y que la copia pública del operador coincida. El operador revisa el origen y la versión de los paquetes antes de invocarlo. La herramienta delega la firma únicamente en la CLI instalada de Tauri con la ruta de la clave y versión del proyecto. La contraseña se solicita en el terminal, sin parámetros de contraseña ni escritura de la contraseña. No publica. Exige una carpeta nueva sin firmas o manifiesto anteriores. La prueba con ejecutor simulado comprobará que faltantes, sustituciones o fallos aborten y que solo se invoque la verificación si completan las cuatro firmas.

## G3–G6 · Evidencia y límites antes de publicar

Las pruebas PRE01, PRE27, UPD27C y UPD27D fallaron antes de actualizar el disparador, los metadatos y el manifiesto. UPD27E detectó que faltaba el comando de firma. La versión de la CLI instalada admite --private-key-path y --app-version. Se mantiene bloqueada la escritura de manifiestos duplicados. El cliente usa la clave embebida y el actualizador de Tauri exige la versión firmada.

- `npm.cmd test` pasó 121 pruebas. Pasaron `npm.cmd run typecheck` y `npm.cmd run build`. No hay script de lint. El entorno local usa Node 26 y el flujo de integración usa Node 24.
- Desde src-tauri pasaron `cargo.exe fmt --all -- --check`, `cargo.exe clippy --offline --locked --all-features --all-targets -- -D warnings`, `cargo.exe test --offline --locked --all-features` (23 pruebas), `cargo.exe test --offline --locked --example verify_updates` (2 pruebas) y `cargo.exe build --offline --locked`.
- Se comprobó la igualdad de la clave pública local, el recurso revisado y su presencia en el EXE de desarrollo. El control de publicación fija una única huella para este recurso y rechaza sustituciones. Los casos de firma usan un ejecutor simulado y entradas no válidas. No se leyó la clave privada. No se probó aún la firma positiva de una versión real, la actualización entre dos instalaciones ni la interacción de escritorio.
- Archivos de entrega y control en .github/workflows, scripts, package.json, package-lock.json, src-tauri, src/main.ts, src/app.html, tests y esta documentación. Revisar la ejecución por commit en Actions y los paquetes de Releases. La versión estable y la conservación efectiva de datos durante una actualización siguen en validación.
