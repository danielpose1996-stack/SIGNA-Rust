# SIGNA-CHG-0029 — Descargas al inicio del README

23/12/2026 · RF-011, O-14 · Documentación para docentes

## G1 · Alcance y aceptación

El visitante no identifica la página de versiones desde el inicio del repositorio. El README anterior muestra primero la arquitectura y una tabla de nombres de archivo sin enlace. Facilitar el acceso a Releases y a cada paquete sin depender de la barra lateral de GitHub.

- DOC29A. El primer enlace después del título debe abrir /releases del repositorio correcto e identificar Windows y Mac. Debe quedar antes de cualquier explicación técnica.
- DOC29B. Mostrar el estado preliminar y la advertencia de firma antes de las descargas directas. Indicar dónde encontrar los instaladores en Assets y ofrecer enlaces rotulados a Windows x64 y ARM64 y Mac Intel y Apple Silicon.
- DOC29C. Contrastar los cuatro destinos y las sumas con el inventario publicado de v0.1.1-preview.1. Verificar los enlaces relativos. Al promover una estable según 0028, renovar los enlaces de instalación por plataforma junto con la versión recomendada y conservar el enlace general al historial.

Sin cambios de aplicación, credenciales, flujos de compilación o paquetes. La validación es documental. Comparar el orden y los destinos en el Markdown antes y después del cambio, además de ejecutar las pruebas ya existentes relacionadas con el README.

## G2–G6 · Resultado local

La revisión inicial incumplía los tres criterios. Tras modificar el README se verificaron el enlace inicial, la advertencia anterior a la tabla, la página de la versión y los cinco archivos del inventario de GitHub ya comprobado en 0027. Los enlaces relativos tienen destino local. Se ejecutaron `node.exe --test tests/client.test.mjs tests/desktop.test.mjs` (35 pruebas correctas) y `git diff --check` sin errores. Se modificaron README.md, el maestro, la matriz y este registro. No se probó la instalación de los paquetes ni se cambió su contenido.
