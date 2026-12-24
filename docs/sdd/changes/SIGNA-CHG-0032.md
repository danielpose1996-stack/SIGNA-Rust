# SIGNA-CHG-0032 — Portada para docentes

24/12/2026 · RF-011 · G1 · continuación de DOC29

El responsable pide que el visitante encuentre la descarga al llegar al repositorio y comprenda el proyecto de un vistazo. Mantener la primera llamada a Releases, mostrar los cuatro instaladores comprobados y separar el recorrido docente del desarrollo.

- DOC32A. Situar la descarga antes del detalle técnico y explicar el uso local. Incluir qué instalador corresponde a cada procesador, cómo identificarlo, versiones mínimas y avisos de distribución. Contrastar los cuatro nombres y las sumas con la publicación en GitHub.
- DOC32B. Explicar con ejemplos breves las materias, importación, notas, asistencia, alertas, reportes y respaldos. Separar instrucciones para primera instalación, usuarios de 0.1.0 y usuarios del actualizador. Conservar licencia, inicio de desarrollo y enlaces a especificaciones y pruebas.
- DOC32C. Mantener la versión realmente disponible hasta comprobar la publicación de 0.1.2. Repetir los controles documentales y cambiar las recomendaciones al promoverla. No prometer compatibilidad, migración ni protección de datos que no se hayan comprobado.

Riesgo principal — enviar al docente a una descarga inexistente o equivocada. Comparar Markdown e inventario antes y después, verificar rutas locales y ejecutar los contratos existentes del README. Solo documentación, sin migración ni cambios en el cliente.

## G2–G6 · Portada de la versión disponible

Antes de la edición faltaban la orientación para identificar el equipo, los mínimos y el resumen de tareas. Se verificaron en el Markdown el primer enlace a Releases, los dos EXE, los dos DMG y SHA256SUMS.txt de v0.1.1-preview.1 frente al inventario publicado, la vigencia de rutas locales, el recorrido docente y los tres casos de instalación. Pasaron las 36 pruebas de `node.exe --test tests/client.test.mjs tests/desktop.test.mjs`. La promoción debe conservar los enlaces anteriores hasta confirmar la nueva entrega.

Consulta sobre tamaño. El instalador de Windows incorpora WebView2 en modo offlineInstaller. Los artefactos x64 y ARM64 de la preliminar ocupan 303 547 614 y 258 480 480 bytes. La carpeta web optimizada de la 0.1.2 local sumó 568 494 bytes. El archivo específico mencionado por el usuario no se identificó. Se explica el motivo en la portada y se mantiene el modo de instalación sin conexión. No cambia el empaquetado.

## DOC32C · Versión 0.1.2

Verificada la publicación, se actualizan los cuatro enlaces directos y SHA256SUMS.txt contra el inventario de GitHub. El README indica los tamaños medidos, el cambio de instalación de WebView2 y la actualización interna de 0.1.1.
