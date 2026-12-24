# SIGNA-CHG-0025 — Corrección de la prueba en Mac e integración en main

23/12/2026 · Operación de repositorio, pruebas y configuración de entrega

## G1 y ajuste de alcance

El autor solicita que la última revisión sea visible directamente en main sin nuevos lotes. Se verificó la ascendencia de la rama principal y la igualdad de los 106 objetos de la revisión 92a4c4f con el árbol revisado. En la [primera ejecución](https://github.com/danielpose1996-stack/SIGNA-Rust/actions/runs/51501802610) la prueba de durabilidad falló en Mac Intel. Se detiene esa publicación. El pedido posterior de enviar directamente a main implica ejecutar la nueva validación remota sobre esa rama, después de pasar los controles locales. No forzar referencias, borrar ramas, sobrescribir cambios de terceros ni modificar el catálogo del usuario.

- MAC01. Comprobar que la ruta de respaldo recuperada es la cadena exacta que registró el padre y además resuelve al directorio del proceso hijo. Ejercitar un alias en todas las plataformas y no relajar los controles de contenido, revisión y copia. Sin cambio de producto ni esquema.
- MAIN01. Mantener el historial. Avanzar main una sola vez a partir de su punta comprobada. La única activación de la preliminar será esa transición específica, sin iniciar versiones en cada commit. Eliminar el disparador anterior. Usar macOS 26 para ejecutar la prueba de Apple Silicon ante la espera del ejecutor 15. El mínimo de despliegue no cambia. Mantener las pruebas independientes en las cuatro plataformas, sus formatos y el bloqueo de publicación ante fallos.

## G2 · RED

En Mac, cargo test falló en storage.rs al comparar el alias de la carpeta temporal y la ruta física con prefijo /private. La revisión y el cuerpo ya coincidían. La comparación textual entre la ruta guardada y el directorio del proceso no prueba que se haya conservado la ruta original del padre. El flujo de publicación anterior solo responde a la creación de una rama de revisión.

## G3–G6 · Controles locales y entrega

Se reprodujo el fallo con una carpeta temporal sintética que termina en alias/.. y se conservó el dato esperado a través de la variable de entorno privada del proceso de prueba. La prueba compara los nombres originales y las rutas físicas por separado. `cargo.exe test --manifest-path src-tauri/Cargo.toml --locked --offline --test storage catalog_is_durable_between_processes` falló antes de la corrección, igual que `node.exe --test --test-name-pattern=PRE01 tests/icons.test.mjs` para el disparador. Tras el cambio, pasaron `npm.cmd run test` (115), `npm.cmd run typecheck` y `npm.cmd run build`. En src-tauri pasaron `cargo.exe fmt --all -- --check`, `cargo.exe clippy --offline --locked --all-features --all-targets -- -D warnings`, `cargo.exe test --offline --locked --all-features` (23) y `cargo.exe build --offline --locked`. Sin cambios de SQLite ni datos de usuario.

Consultas de actualización, sin modificar producto. El original usa VelopackApplicationUpdater con GithubSource, tamaño y SHA-256. El [actualizador de Tauri](https://v2.tauri.app/plugin/updater/) requiere una firma propia de las actualizaciones. Se genera con el comando signer generate de Tauri. La clave privada permanece fuera del repositorio. No se generaron claves ni se cambió la configuración. Esta preliminar no se actualiza automáticamente.

Archivos — src-tauri/tests/storage.rs, tests/icons.test.mjs, .github/workflows/preview.yml y verify.yml, docs/sdd/ENTREGA.md, maestro, registro y trazabilidad. Estado al enviar EN_VALIDACION. El resultado remoto debe verificarse en la ejecución asociada al SHA de main y en la lista de archivos publicada.
