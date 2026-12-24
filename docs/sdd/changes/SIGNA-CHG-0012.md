# SIGNA-CHG-0012 — Ejecución y revisión local

Objetivo del 22 de diciembre de 2026. Dar comandos PowerShell reproducibles para ejecutar el cliente de escritorio y revisar las funciones disponibles sin subir código.

- LOC01. El comando de Tauri debe coincidir con package.json, iniciar Angular automáticamente en la dirección de desarrollo y documentar los prerrequisitos y la parada. Comprobar disponibilidad sin descargar ni instalar herramientas. No confundir un navegador sin IPC con el cliente nativo.
- LOC02. Ofrecer una vista de prueba local de la importación con los datos ficticios de tests/browser.mjs y cálculo interactivo de nota usando la lógica real, sin dependencias externas ni almacenamiento. No presentar el ensayo como aplicación completa. Conservar la prueba de las 26 anclas. No aceptar archivos reales en esa vista.
- LOC03. Ejecutar pruebas sin npm usando Node y PowerShell 7. Registrar resultados de regresión y bloqueos para Angular, Tauri y Rust. No ejecutar GitHub Actions ni realizar transferencias.

Plan TDD. Comprobar configuración y documentación del arranque y estructura de la vista de prueba en tests/client.test.mjs. Verificar la generación y el cálculo con datos inventados. El entorno debe tener Node 24 compatible para generar la vista y un navegador moderno para abrirla.

## Resultado parcial y límites

LOC01–03. La falta de guía de arranque y de vista interactiva produjo dos fallos en tests/client.test.mjs. Se actualizaron README.md y tests/browser.mjs. La prueba de tests/synthetic.test.mjs ejercitó el script generado con controles simulados. Verificados 26 registros y los valores 4,10 y 2,25. La vista queda en tests/browser.local.html fuera de Git. El navegador integrado impidió abrir la URL de archivo local. Sin comprobación visual ni ejecución completa de escritorio.

Comandos y resultados completos en [EVIDENCIA.md](../EVIDENCIA.md).
