# SIGNA-CHG-0024 — Instaladores de evaluación sin firma de editor

23/12/2026 · G1 · RF-011, RNF-009, alcance posterior a 0022

El autor, que aún no dispone de certificados, autoriza expresamente publicar instaladores de prueba sin firma de distribución. Sustituye la restricción de 0022 solo para v0.1.0-preview.1. No modifica los controles de la versión estable. Mantener el código fuente MIT disponible, la firma de actualizaciones inactiva y la responsabilidad de pruebas manuales en el docente. No se certifica la compatibilidad con todos los sistemas. Windows o macOS podrían bloquear la ejecución.

| Criterio | Resultado esperado y control previo |
|---|---|
| PRE01 | Solo la creación autorizada de revision/lote-02 en el repositorio de origen inicia el flujo preparatorio. La compilación reutilizable tiene lectura, sin claves, con cuatro destinos y las puertas de 0022. No subir paquetes en controles manuales ordinarios. |
| PRE02 | Seleccionar exactamente un NSIS por CPU de Windows y un DMG por CPU de macOS. Rechazar archivos ausentes, sobrantes, enlaces y formatos incorrectos. Usar nombres predecibles con plataforma y arquitectura. Probar directorios temporales únicamente con datos sintéticos. |
| PRE03 | Solo el trabajo final puede escribir, después de toda la matriz y formato. Verificar que los cuatro nombres y formatos esperados están presentes, calcular SHA-256, impedir sobrescritura y usar una versión preliminar ligada al commit. Avisar de falta de firma, notarización y actualizaciones. Sin latest.json, certificados, claves ni catálogos. Documentar fallos y comprobar la versión remota antes de declararla disponible. |

Cambian los criterios de CI03 y F05 exclusivamente para esta entrega. Restringir el permiso de publicación a un trabajo separado sin ejecución de los instaladores. Los controles y la publicación remotos requieren que GitHub permita escribir los flujos y ejecutar Actions.

## G2–G5 · Evidencia previa al envío

`node.exe --test --test-name-pattern='PRE0|CI03|F05' tests/icons.test.mjs tests/client.test.mjs` mostró cuatro fallos previstos. Faltaban la verificación reutilizable, el flujo restringido y el selector de instaladores. La prueba previa de formato permaneció verde. Se añadió el flujo con permisos de lectura durante la compilación y permiso de escritura solo para la publicación. El script comprueba la cabecera PE o el tráiler UDIF, sin ejecutar el instalador. El flujo no crea claves ni almacena secretos. Usa el permiso efímero del trabajo final.

`npm.cmd run test` aprobó 115 pruebas con archivos sintéticos. Pasaron también `npm.cmd run typecheck` y `npm.cmd run build`. Se mantuvo el código Rust validado en 0022 y 0023. Los controles locales verifican contratos, sin probar todavía instaladores nativos de las cuatro familias.

## G6 · Alcance

Archivos — .github/workflows/verify.yml, .github/workflows/preview.yml, scripts/preview.mjs, scripts/review.mjs, tests/icons.test.mjs, tests/client.test.mjs, README.md, docs/sdd/ENTREGA.md, este registro, maestro y trazabilidad. Estado previo al envío EN_VALIDACION. La evidencia de compilación y publicación se consulta en Actions y Releases por SHA. Una rama creada, por sí sola, no confirma una publicación.
