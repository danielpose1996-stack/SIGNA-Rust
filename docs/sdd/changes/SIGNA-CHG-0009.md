# SIGNA-CHG-0009 — Desbloquear las pruebas de escritorio

22 de diciembre de 2026 · DES01, DES02, CORE01, CORE07 y PUB01–03.

## SDD

La continuación del lote 01 requiere corregir el primer fallo reproducible y verificar la construcción de los clientes. El trabajo de Windows x64 157855761991 de la ejecución 51118001626 completó las pruebas de Node, tipos, compilación Angular y cinco pruebas Rust. Clippy detectó símbolos sin uso en compilaciones duplicadas y una aserción constante. El instalador y la comprobación de formato se omitieron.

- CI01. La aplicación y los tests de integración deben usar una sola biblioteca Rust para modelo y almacenamiento. Conservar las reglas de validación de datos, bloqueo, cálculo y esquema. No desactivar avisos ni excluir tests.
- CI02. Sustituir la aserción constante por pruebas de la decisión efectiva de habilitar actualizaciones. Cubrir los cuatro pares de sistema y arquitectura admitidos, destinos excluidos y clave ausente o vacía. Probar la lectura de preferencias de un catálogo sintético a través de la misma biblioteca.
- CI03. El formato se comprueba de forma independiente, sin bloquear el diagnóstico de los demás pasos. Mantener el control de formato, Clippy estricto, los cuatro destinos y la ausencia de firma, despliegue y publicación. No fusionar en main.
- CI04. Contrastar el índice público con la rama revisada y mostrar el diferencial antes de subir. Comparar los árboles de Git. Documentar el estado real por destino, separando compilación, empaquetado, instalación y actualización.

## TDD previo a implementación

Reproducir CI01–03 como pruebas de contrato locales en tests/client.test.mjs. Usar los errores concretos del trabajo anterior como evidencia RED de Clippy. Ejecutar de nuevo pruebas locales y, en el entorno de compilación, cargo test, clippy, fmt y empaquetado. Una prueba de contrato no acredita la ejecución de Rust. Riesgo principal de cambiar el origen de los módulos. Ante un fallo, conservar el lote anterior y corregir en la rama de revisión sin tocar datos del original.

## Resultado parcial y límites

CI01–03. RED en node --test tests/client.test.mjs con tres fallos de contrato y los diagnósticos previos de Clippy. GREEN de contratos locales con src-tauri/src/lib.rs, main.rs, tests/contract.rs y storage.rs. Se separaron las comprobaciones de formato. CI04 se limita al diferencial local por instrucción posterior. Pendientes las comprobaciones nativas de esta revisión. El flujo en disco queda sin activación automática.

Comandos y resultados completos en [EVIDENCIA.md](../EVIDENCIA.md).
