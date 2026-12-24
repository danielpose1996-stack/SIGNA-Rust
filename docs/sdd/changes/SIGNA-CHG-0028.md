# SIGNA-CHG-0028 — Sustitución de la descarga principal por una versión firmada

23/12/2026 · RF-011, RNF-009, O-14 · Política de entrega

## G1 · Objetivo y límites

El titular solicita que los nuevos lanzamientos firmados sustituyan a los anteriores. Se sustituye la versión recomendada para descargar e instalar y la ofrecida por el actualizador. Las etiquetas y los archivos históricos se conservan para mantener la trazabilidad. El canal de 0027 consulta una dirección estable y sus paquetes apuntan a etiquetas específicas. La publicación de evaluación usa --prerelease y --latest=false.

El alcance es documental. Se excluyen publicar otra versión, manipular claves, cambiar datos de usuario, borrar entregas o reemplazar binarios bajo una etiqueta existente. La firma de Tauri protege los paquetes de actualización. La identidad del editor y la notarización se comprueban por separado.

| Criterio | Comprobación previa |
|---|---|
| REL28A | El maestro y la guía exigen versión superior, cuatro destinos firmados y comprobados, latest.json y promoción a Latest solo tras superar los controles. |
| REL28B | Se conserva el historial. Un error, una versión incompleta o una preliminar no desplaza la última estable verificada. |
| REL28C | El cliente mantiene la confirmación, los datos y el canal oficial. Revisar la exclusión de borradores y preliminares, la igualdad de las rutas y los controles existentes de rechazo de firmas. |

## G2 · Validación

Verificar los enlaces al registro, la regla en maestro y guía, los argumentos del flujo preliminar y las pruebas de contratos de entrega. No hay un cambio de código que requiera una nueva prueba unitaria. La promoción real requiere una entrega firmada y autorizada.

## G3–G6 · Comprobaciones locales

Se incorporó la regla al SDD maestro, la matriz y la guía de entrega. El control documental pasó de tres referencias ausentes a tres documentos con enlace correcto. Se comprobó también la exigencia de versión firmada, la ruta del manifiesto y la exclusión de la preliminar como Latest. Pasaron 9 casos con `node.exe --test --test-name-pattern='DES02|DES03|UPD27|PRE01' tests/desktop.test.mjs tests/icons.test.mjs tests/controller.test.mjs` y pasó `git diff --check`.

Estado especificado y revisado localmente. No se modificó GitHub ni se probaron la promoción o la actualización de una versión estable real.
