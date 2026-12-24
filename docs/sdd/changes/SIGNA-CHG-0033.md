# SIGNA-CHG-0033 — Una sola entrega en Releases

24/12/2026 · RF-011 · G1

El titular pide dejar solo la nueva entrega en GitHub Releases. Sustituye la política de conservar archivos de publicaciones anteriores de 0028 y 0031. Se conserva la trazabilidad por etiquetas Git, commits, especificaciones y pruebas. Eliminar una publicación retira sus archivos y rompe los enlaces directos anteriores. No retirar el acceso actual mientras no exista el reemplazo.

- REL33A. Exigir v0.1.2 publicada y Latest, fuera de borrador y preliminar, con manifiesto validado, cuatro firmas del actualizador, seis paquetes y sumas. La portada debe enlazar los archivos nuevos antes de retirar los anteriores.
- REL33B. En esta operación solo se autorizan las preliminares v0.1.0-preview.1 y v0.1.1-preview.1 del repositorio de destino. Validar identificador, etiqueta y estado antes de cada operación. No borrar etiquetas, código, otros lanzamientos ni archivos locales. Detenerse si cambia la identidad de la publicación.
- REL33C. Al finalizar verificar que solo quede la nueva publicación, que el canal siga sirviendo el manifiesto y que las etiquetas de código sigan disponibles. En entregas futuras repetir el control con autorización específica y el inventario de ese momento.

Pruebas previstas. Usar inventarios sintéticos con un candidato incompleto, otra versión, un borrador, nombres correctos con identificador incorrecto y una entrega completa. Verificar que ningún fallo autoriza un borrado. Antes de aplicar, comparar con los datos públicos y confirmar el resultado en GitHub. Un fallo de limpieza no debe retirar la entrega nueva.

## G2–G4 · Comprobaciones previas

`node.exe --test --test-name-pattern=REL33 tests/icons.test.mjs` falló antes de existir el control de inventario y pasó al añadir scripts/only-012.mjs. Se rechazan versiones incorrectas, un borrador, archivos ausentes o vacíos, manifiesto distinto, identidad cambiada y portada anterior. Se permite retirar únicamente las dos publicaciones públicas de evaluación identificadas. Sin ejecutar borrados durante las pruebas.

## G5 · Preparación de la retirada

Con el inventario real, retirePlan rechazó la portada antigua. Al apuntar las cinco descargas a v0.1.2 devolvió únicamente los dos identificadores permitidos. El flujo retire.yml comprueba la huella de latest.json servido públicamente, la revisión de main, la portada y las publicaciones restantes antes de cada retirada y después. La operación finaliza únicamente si la lista ya no contiene preliminares. Las etiquetas Git quedan fuera de la operación.
