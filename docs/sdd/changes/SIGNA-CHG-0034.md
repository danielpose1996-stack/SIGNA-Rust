# SIGNA-CHG-0034 — Instalación ligera con WebView2 bajo demanda

24/12/2026 · RF-011, RNF-009 · G1

El titular autoriza optimizar y publicar la próxima versión. La 0.1.2 anterior solo era una compilación de preparación sin firma. Repetir las cuatro compilaciones desde main, sustituir el candidato sin publicar ambos ni reutilizar firmas y conservar el número 0.1.2, superior a la 0.1.1 instalada. Aplican el procedimiento de firma local de 0031 y la retirada condicionada de 0033. La transición autorizada parte de 1e3a489. No cambiar identificador, esquema, funcionalidad académica, iconos, estilos, plataformas ni claves.

## Criterios y comprobaciones previas

- SIZE34A. En NSIS sustituir offlineInstaller por downloadBootstrapper. Usar WebView2 existente. Si falta, la primera instalación necesita internet. Documentar el fallo esperado sin red y el reintento. Mantener operación académica y respaldos locales sin conexión tras instalar. Mantener controles de versión del sistema y actualización firmada. Verificar por separado Windows con runtime disponible, ausente con y sin red, instalación previa y funcionamiento sin red. Pruebas manuales a cargo del titular.
- SIZE34B. Optimizar el perfil release de Cargo para tamaño, eliminar símbolos y usar optimización entre unidades ligera. Mantener manejo de errores y perfil de desarrollo. Fijar optimización de Angular sin dependencias web externas, mapas de fuentes ni descargas de fuentes. Comprobar el contenido y el estilo generado. Auditar recursos y dependencias antes de retirar nada.
- SIZE34C. Medir bytes de cada instalador y comparar con las descargas verificadas de v0.1.1-preview.1 antes de promover. Exigir reducción en ambos Windows, sin prometer una cifra. Construir cuatro destinos del mismo commit y verificar el conjunto completo para una sola firma local. Fallar ante artefactos ausentes o sin reducción en Windows y conservar el canal previo si falla cualquier control.

Regresión prevista. Contratos del cliente y de paquetes, pruebas de Rust, SQLite y firmas, análisis de tipos, compilación, inspección de salida web, WebView2 con datos ficticios y distribución en Actions. Los resultados de CI no prueban instalación en equipos de los usuarios.

## G2–G4 · Preparación

Antes de implementar, `node.exe --test --test-name-pattern=SIZE34 tests/desktop.test.mjs tests/icons.test.mjs` falló en los tres criterios. Tras cambiar tauri.conf.json, Cargo.toml y angular.json se detectó además que la condición de tamaño en candidate.yml no seguía la forma comprobada. Se corrigió la condición Bash. Los tres controles y `npm.cmd test` pasan (126). Pasaron `npm.cmd run typecheck`, `npm.cmd run build` y la generación `node.exe tests/bonus-ui.mjs`. Pasaron desde src-tauri `cargo fmt --all -- --check`, `cargo clippy --offline --locked --all-features --all-targets -- -D warnings`, `cargo test --offline --locked --all-features` (23 pruebas), `cargo test --offline --locked --example verify_updates` (2 pruebas) y `cargo build --offline --locked`.

La salida web contiene nueve archivos, 568 464 bytes tras compilar. Los seis PNG se usan en el icono, la cabecera y los cuatro avatares. El resto es el índice y los paquetes JS y CSS. Los complementos de Tauri revisados se usan para diálogos, instancia única, reinicio y actualización. Sin eliminar dependencias ni recursos por conjetura. El tamaño del instalador debe medirse por separado en Actions.

## G5 · Comparación previa a publicar

[Actions 51519343334](https://github.com/danielpose1996-stack/SIGNA-Rust/actions/runs/51519343334) completó la revisión 7b648f33df08f399905dc4e1897d207f1c5468ae en los cuatro destinos tras reintentar la asignación de Mac con chip de Apple. Medidas en bytes de los instaladores, sin incluir ZIP de transporte ni firmas. Referencia anterior según inventario de GitHub y candidata según [medición de los paquetes](https://github.com/danielpose1996-stack/SIGNA-Rust/actions/runs/51519343334/job/159229940449).

| Destino | 0.1.1 preliminar | 0.1.2 ligera | Reducción |
|---|---:|---:|---:|
| Windows x64 | 303 547 614 | 3 738 230 | 98,77 % |
| Windows ARM64 | 258 480 480 | 3 387 692 | 98,69 % |
| Mac Intel | 8 935 738 | 7 495 429 | 16,12 % |
| Mac Apple Silicon | 8 739 488 | 7 374 841 | 15,61 % |

La prueba WebView2 con datos ficticios y la compilación web de producción pasó a 1280 × 850 y 760 × 740. En las cuatro arquitecturas pasaron los controles de compilación y empaquetado. Quedan pendientes la comprobación manual de instalación en entorno limpio, el recorrido de actualización con datos de prueba y el escenario de WebView2 ausente sin red.

## Soporte de firma local

El operador ejecutó el comando desde otra carpeta sin que el archivo estuviera en Descargas. El asistente local debe reconocer el sufijo de descargas repetidas, ignorar archivos parciales o con huella distinta y ofrecer el enlace exacto del artefacto autorizado cuando falte la descarga. La contraseña solo se pide después de verificar los seis archivos. Probar selección con archivos sintéticos y huellas conocidas. No se incorpora el asistente ni el paquete al repositorio público.
