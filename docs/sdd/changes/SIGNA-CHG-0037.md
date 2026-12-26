# SIGNA-CHG-0037 · Descargas de 0.1.3

25/12/2026 · RF-011 · Extensión de REL33 a la nueva entrega

El titular autoriza retirar únicamente la publicación v0.1.2 (495700726) después de verificar 0.1.3, el canal y la portada. La etiqueta del código 0.1.2 seguirá en 7b648f33df08f399905dc4e1897d207f1c5468ae. Los enlaces directos anteriores dejarán de servir. No borrar otras versiones, etiquetas, historial ni archivos de los docentes.

## SDD y plan

- REL37A. La portada debe enlazar la versión 0.1.3, los cuatro instaladores reales con tamaños decimales, las sumas y las indicaciones de actualización y limpieza. Conservar las advertencias y la necesidad de respaldo.
- REL37B. Verificar Latest estable, commit f8d1ffd1fdbb7e85b44c8e376232ff4aa2cbaa68, doce archivos íntegros, SHA-256 del manifiesto de 0036 y las dos etiquetas. Antes de retirar, comprobar en GitHub la portada publicada, abrir los cuatro enlaces y las sumas y comparar las huellas. Ante diferencias, detenerse sin retirar.
- REL37C. Probar inventarios simulados y el real. Rechazar otra etiqueta, identificador, revisión, preliminar o borrador, inventario incompleto o enlaces desactualizados. La operación sobre el identificador concreto es idempotente. Verificar al final que queda una sola publicación y que el canal y las etiquetas se conservan. La instalación en equipos finales se valida por separado.

Ajuste previo a la implementación de REL37B. Tras el 403 se distingue el commit de publicación de la revisión de compilación. Aceptar únicamente el identificador y el destino definitivos de la entrega verificada con el mismo código fuente. Mantener la restricción exacta sobre el identificador y destino de 0.1.2.

## Controles de la portada y la retirada

Las pruebas REL37 detectaron los enlaces anteriores, la ausencia de la regla para 0.1.3 y el flujo de retirada de preliminares. Con los cambios, las 133 pruebas de `npm.cmd test` pasaron. Con el inventario de GitHub, el plan rechazó la portada anterior y devolvió exclusivamente 495700726 con los enlaces de 0.1.3.

La publicación principal comprobada es 497880403, asociada a eb32bc68a5d42f279e5eeecbe3b9cc925026bb4c. Se compararon los metadatos de los seis paquetes, las cuatro firmas y latest.json con los archivos locales. El flujo retire.yml debe comprobar además el README público, las descargas, las dos etiquetas y el inventario vigente antes de ejecutar la retirada. Debe verificar después el canal y que sigan existiendo las dos etiquetas.
