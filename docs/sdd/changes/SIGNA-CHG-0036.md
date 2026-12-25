# SIGNA-CHG-0036 · Actualización 0.1.3

25/12/2026 · RF-004 a RF-006, RF-009, RF-011 · Especificación de entrega

El titular revisó el cambio 0035 y solicita subirlo a main y hacerlo actualizable. Autoriza publicar 0.1.3 como Latest tras los controles y su firma local de Tauri. La excepción de certificados de editor Windows y notarización Apple se limita a esta entrega. Pueden aparecer advertencias. Mantener las descargas vigentes hasta validar el reemplazo.

## Criterios y plan de pruebas

- REL36A. Versión 0.1.3 en npm, Cargo, Tauri y archivos de bloqueo sin cambiar dependencias, clave pública, identificador, canal ni datos. Comprobar el paso simulado de 0.1.2 a 0.1.3, cancelación, rechazo de firma y reinicio tras éxito. Mantener cobertura anterior.
- REL36B. Revisar localmente los archivos de 0035, la versión, el flujo de compilación y la documentación. Probar la condición de main desde 1f8bf4e7b158d2b2036b8e7a657787b8da17477c, sin permisos de publicación ni secretos. Repetir pruebas Angular, controlador, compilación optimizada, WebView2, Rust, pruebas de persistencia y verificador. Revisar contenido sensible. Actualizar main solo por avance directo sobre la base comprobada.
- REL36C. GitHub Actions debe verificar y compilar Windows 11 y macOS en x64 y ARM64. El ZIP de firma contiene exactamente dos EXE, dos DMG y dos paquetes de actualización Mac. Vincular descarga a ejecución, revisión, tamaño y SHA-256. Mantener claves, contraseña, ZIP y utilidades privadas fuera de Git. El titular firma los cuatro paquetes de actualización en su equipo.
- REL36D. Verificar firmas con la clave integrada, URL, versión y sumas de los seis binarios antes de promover. Comprobar Latest, latest.json y enlaces públicos. Ante cualquier fallo conservar la entrega vigente. Registrar por separado la instalación y actualización reales con conservación de catálogo, preferencias y respaldos, pendientes del titular. No inferir compatibilidad a partir de una compilación.

## Evidencia de la candidata

- RED. `node.exe --test --test-name-pattern=REL36 tests/desktop.test.mjs tests/icons.test.mjs` detectó la versión anterior y el disparador previo. Las dos simulaciones de actualización ya pasaban.
- GREEN. Los cuatro casos pasaron después de actualizar las versiones y la condición de candidate.yml. Se preservan el canal y la clave de verificación de 0.1.2. No se modificaron dependencias ni políticas de firma.
- En local pasaron `npm.cmd test` (130), `npm.cmd run typecheck`, `npm.cmd run build`, `node.exe tests/bonus-ui.mjs` y el ejecutor WebView2 de 0035 a 1280 × 850 y 760 × 740 con datos ficticios.
- En src-tauri pasaron `cargo.exe fmt --all -- --check`, `cargo.exe clippy --offline --locked --all-features --all-targets -- -D warnings`, `cargo.exe test --offline --locked --all-features` (27), `cargo.exe test --offline --locked --example verify_updates` (2) y `cargo.exe build --offline --locked`.
- Se mantiene la portada de 0.1.2 hasta comprobar la nueva publicación. Esta revisión de la candidata no publica instaladores.
