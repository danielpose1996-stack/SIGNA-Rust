# SIGNA-CHG-0023 — Licencia MIT del proyecto

23/12/2026 · Documentación pública y metadatos

## G1 · Especificación

El autor identifica SIGNA-Rust como software propio de código abierto bajo MIT. El árbol local carece de archivo LICENSE. Identificar el titular con el alias público de la cuenta propietaria del repositorio y año 2026. No agregar datos de contacto. Conservar los avisos y las licencias de dependencias externas. La licencia del código no sustituye la firma de distribución.

## G2 · Criterios comprobables

LIC01. Comprobar el texto MIT con aviso de autor, concesión, condición de conservación y exclusión de garantías. Exigir enlace desde el README y concordancia de identificador SPDX entre npm, su lock y Cargo. Revisar LICENSE con los mismos controles de datos que el resto de textos. Mantener la prohibición de publicación accidental en registros de paquetes.

## G3–G6 · Resultado

`node.exe --test --test-name-pattern=LIC01 tests/desktop.test.mjs` falló por ausencia de LICENSE (ENOENT). Se incorporó el texto estándar MIT, se enlazó y se sincronizaron los identificadores. La prueba y los controles negativos de datos personales pasaron. `npm.cmd run test` aprobó 113 casos. Pasaron también tipos y compilación de Angular, formato, Clippy, 23 pruebas de Rust y compilación bloqueada. Las versiones y dependencias se conservan.

Archivos afectados — LICENSE, README.md, package.json, package-lock.json, src-tauri/Cargo.toml, scripts/review.mjs, tests/desktop.test.mjs, matriz, SDD maestro y este registro. Estado local completado. La distribución firmada permanece pendiente por separado.
