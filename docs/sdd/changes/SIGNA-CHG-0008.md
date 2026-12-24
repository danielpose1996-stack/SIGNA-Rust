# SIGNA-CHG-0008 — Revisión de contenido público

22 de diciembre de 2026 · Alcance de la revisión de código, SDD y TDD.

La solicitud autoriza subir el lote revisado a una rama del repositorio Rust. Mantener fuera del historial público datos personales, archivos de entrada, credenciales, bases, copias, llaves, paquetes y productos de compilación. El cambio no autoriza fusionar, configurar secretos, firmar ni distribuir versiones.

## Especificación y criterios

- PUB01. Inspeccionar las rutas, modos y contenido exactos del índice. Admitir solo código y sus archivos de construcción, especificaciones y pruebas. Rechazar enlaces, archivos locales y datos arbitrarios. Los dos iconos de aplicación deben coincidir byte a byte con la salida del generador del proyecto.
- PUB02. Bloquear credenciales de proveedores comunes, autorizaciones Bearer, asignaciones de secretos, claves privadas, URL con contraseña, rutas privadas, contactos personales y datos binarios inesperados. Mostrar solo ruta y tipo de alerta. No enviar contenido a escáneres externos ni registrar valores.
- PUB03. Mantener la revisión en una rama nueva basada en la revisión comprobada de main. Informar inventario, revisar diferencias y comparar el identificador del árbol enviado con el local. Sin cambios en el original, en main ni en el canal de actualización.
- Riesgo residual. Ningún filtro por patrones es exhaustivo. Inspeccionar coincidencias y datos sintéticos, revisar manualmente el conjunto antes de transferir y detenerse si aparece un hallazgo sin resolver.

## Plan previo a implementación

Ampliar tests/desktop.test.mjs con señales ficticias construidas en memoria, rutas rechazadas y controles positivos. Comprobar que el filtro anterior falla las nuevas pruebas. Ejecutar regresión local, revisión del índice y comparación de árboles. Separar los controles de contenido de las pruebas de escritorio pendientes.

Referencias de diseño en [GitHub](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection) y [Gitleaks](https://github.com/gitleaks/gitleaks).

## Resultados de la revisión previa

- RED. Las pruebas PUB01 y PUB02 de tests/desktop.test.mjs fallaron al comprobar el filtro previo con un modo no regular y patrones de credenciales sintéticas.
- GREEN. scripts/review.mjs inspecciona los objetos del índice, valida modos y huellas de los iconos y cubre los patrones de las pruebas. Se reprodujeron los iconos desde scripts/icon.mjs. Las pruebas construyen sus indicadores ficticios en memoria.
- Regresión. El conjunto descrito en EVIDENCIA.md pasó con 26 casos, incluidos los dos de seguridad. El control de contenido se ejecutó mediante node scripts/review.mjs y git diff --cached --check. Se revisaron las coincidencias de cadenas largas y las referencias externas. No se detectaron credenciales ni archivos de clase.
- Los resultados corresponden a la revisión local previa a la transferencia. La verificación del árbol remoto es una operación posterior. Las pruebas de instalación y firma siguen pendientes.
