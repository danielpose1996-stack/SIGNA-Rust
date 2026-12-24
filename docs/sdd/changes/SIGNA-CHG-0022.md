# SIGNA-CHG-0022 — Identidad de escritorio, avatares y entrega revisada

23/12/2026 · RF-008, RF-011, RF-013, RNF-002, RNF-005 · O-14, AC-14-01 · EN_DESARROLLO

## G1 · Especificación y límites

Sustituir el icono de la aplicación por el emblema académico facilitado. Separar esa identidad de las cuatro opciones del perfil docente. Documentar implementación y pruebas para que el lote del software sea revisable. Se solicita enviar a SIGNA-Rust y distribuir instaladores de Windows y Mac en Releases, preservando la privacidad. Esta indicación se aplica solo al lote actual. No crear claves ni configurar secretos. No publicar como estable sin firma y controles por plataforma. La generación remota y el tipo de distribución dependen de la decisión sobre firma. Mantener la revisión previa y las pruebas manuales a cargo del docente.

Referencia original SIGNA-main accesible en modo de solo lectura. No hay portación de lógica académica. Se revisaron la interfaz Angular 22.3.4, Tauri 2.13.1, las definiciones de instalación, la prueba de personalización y la protección de archivos. Los originales PNG locales coinciden visualmente con ambos diseños aportados y permiten conservar la transparencia. Antes de este cambio el generador dibujaba un símbolo a 256 px, el paquete carecía de ICNS y el perfil guardaba un carácter en settings.icon. No modificar el catálogo al abrir, las notas, los respaldos ni la ruta de datos del usuario.

| ID | Aceptación | Plan de prueba |
|---|---|---|
| ICO01 | PNG de escritorio RGBA, cuadrados y sin metadatos personales. ICO con 32 como primera capa y 16, 24, 32, 48, 64 y 256 como mínimo. ICNS multirresolución hasta 1024 px. Mantener contorno, contraste, colores y transparencia del diseño. | Analizar contenedores, tamaños internos, canales, bordes y detalle en reducciones. Comparar visualmente la hoja técnica sobre fondos claro y oscuro. |
| ICO02 | El ejecutable de Windows, ventana, instalador NSIS y accesos que crea el instalador comparten icono. APP y DMG incluyen la referencia ICNS para macOS. Marca y favicon de la interfaz usan el mismo diseño. | Contratos de Tauri, compilación y verificación de recursos embebidos disponibles. Diferenciar la inspección estática de las comprobaciones de escritorio, menú, barra y Dock pendientes. |
| AVA01 | Cuatro avatares académicos seleccionables con nombres accesibles, vista previa, guardar, cancelar y persistencia. Resolver símbolos antiguos por orden y usar un valor seguro si el identificador es desconocido. No interpretar rutas del catálogo como recursos. | Controlador aislado con recarga y cancelación, plantilla, archivos y compilación Angular. |
| PUB02 | Documentar pasos, requisitos, SDD, RED y resultados. Verificar el árbol a enviar, excluir fuentes originales con metadatos, catálogos, Excel, datos personales, credenciales, temporales y binarios ajenos. Mantener huellas explícitas para las imágenes permitidas. | Control negativo de sustitución, revisión de cada objeto y comparación con el árbol remoto. Verificar destinos, fallos de compilación y prohibición de publicar artefactos incompletos o versiones ficticias. |

Fuente técnica de capas en [Tauri Icons](https://v2.tauri.app/develop/icons/). G1 superada para preparación local y revisión. Los instaladores solo pueden proceder de una compilación del código revisado.

## G2 · RED

`node.exe --test --test-name-pattern='ICO0|AVA01' tests/icons.test.mjs tests/controller.test.mjs` falló en cuatro casos antes de implementar. El ICO antiguo contenía una sola capa, faltaban la referencia ICNS, los controles gráficos y el catálogo del perfil docente. Se conservará el orden de las cuatro selecciones heredadas. Cuando no exista selección se usará el birrete.

## G1 ampliada · entrega firmada y revisión previa

El responsable solicitó distribución firmada. Se autoriza verificar este lote en GitHub Actions, exclusivamente sin exponer datos ni secretos. Se descarta una preliminar sin firma. Para publicar exigir Authenticode válido, firma Developer ID y notarización en Mac, firma del actualizador y validaciones de instalación y actualización. No se autoriza generar claves, configurar credenciales ni cambiar la rama principal. La ausencia de firma impide publicar incluso cuando compilan los paquetes.

- PUB03. El filtro acepta la ruta exacta del PNG de alta densidad en el generador de la lista, Rust y la configuración y la versión semántica de la dependencia de npm en el lock. Comprueba también el resto del contenido de cada archivo. Mantener la protección ante correos de aspecto similar, credenciales y sustituciones.
- CI03. Mantener ejecución manual y permitir únicamente la creación de la rama de revisión de este lote para comprobaciones con permisos de lectura y sin publicar. Sustituye F05 solo para esa creación autorizada. Validar las cuatro arquitecturas, las dependencias bloqueadas y los controles negativos antes de intentar enviar. Documentar los límites del entorno y los pasos de instalación, firma, verificación y publicación.

## G2 ampliada y G3–G5 · Resultados

`node.exe --test --test-name-pattern='CI03|PUB03' tests/icons.test.mjs` falló por el flujo exclusivamente manual y el falso positivo de la imagen. Se acotaron dos coincidencias a sus archivos conocidos. Se confirmó que los documentos de prueba con rutas prohibidas y un fragmento numérico de una huella de código no son información de estudiantes.

- `node.exe scripts/icon.mjs` recompone las capas de 16 a 1024 px desde el maestro. El generador admite además los dos PNG originales como argumentos locales. Se usó reducción con alfa premultiplicada y recorte independiente de cada perfil. La hoja de inspección sobre fondos claro y oscuro conservó el contorno. En tamaños pequeños se pierde detalle fino de la cuadrícula. Se comprobó el contraste y el contorno por resolución.
- `npm.cmd run test` pasó 112 casos tras este cambio y 113 con LIC01. `npm.cmd run typecheck` y `npm.cmd run build` pasaron. Se encontraron en la salida los cuatro perfiles y dos tamaños del emblema. Node local 26.15.1 fuera del rango del proyecto. No hay script de lint.
- En src-tauri pasaron `cargo.exe fmt --all -- --check`, `cargo.exe clippy --offline --locked --all-features --all-targets -- -D warnings`, `cargo.exe test --offline --locked --all-features` (18 pruebas de contrato y 5 de almacenamiento) y `cargo.exe build --offline --locked`.
- `npm.cmd run tauri -- build --bundles nsis` produjo el ejecutable optimizado y falló descargando NSIS 3.13 por resolución DNS (11001). Se encontraron los diez recursos PNG del ICO en ambos ejecutables de Windows, de 16 a 256 px. `Get-AuthenticodeSignature src-tauri/target/release/signa-rust.exe` devolvió NotSigned. No distribuir este archivo.
- `git diff --check` pasó. Se seleccionan archivos de software, especificaciones, pruebas sintéticas y recursos verificados. Se revisa cada archivo con la función de scripts/review.mjs y una lista de rutas y huellas del lote. Se excluyen incluso los esquemas locales generados, registros de ejecución y archivos de trabajo.

## G6 · Alcance y pendientes

Archivos — scripts/icon.mjs, scripts/png.mjs, scripts/review.mjs, src-tauri/icons, src-tauri/tauri.conf.json, src-tauri/src/main.rs, angular.json, src/brand, src/index.html, src/app.html, src/main.ts, src/styles.css, package.json, tests/browser.mjs, tests/icons.test.mjs, tests/controller.test.mjs, tests/client.test.mjs, .github/workflows/verify.yml, README.md, guía de entrega, matriz, maestro y registro.

Estado parcial. El responsable indicó que no cuenta con certificados. No se generaron claves ni se cambiaron secretos. Pendientes de acreditar la instalación, los accesos y el icono en el escritorio real, el Dock, la interacción del perfil y el circuito firmado de distribución y actualización. Un resultado de CI válido se debe asociar al commit ejecutado.
