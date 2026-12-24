# SIGNA-CHG-0020 — Elegir la nota que recibe la bonificación

23/12/2026 · RF-012, RNF-005 · O-08, AC-08-01 a AC-08-03 · BON03, DOC01 · EN_VALIDACION

## G1 · Objetivo, evidencia y alcance

El docente pide diferenciar las actividades de sus subactividades al bonificar, con el mismo lenguaje visual del registro de actividades. El selector plano del cliente muestra solo el nombre. Se pueden confundir trabajos homónimos y al cambiar de destino se reemplaza el borrador sin aviso.

Referencia estática local de solo lectura. GradeBonusPanelViewModel.cs (SHA-256 abreviado 7070451FD8BE) y GradeBonusViewModel.cs (D6E435F3DAD2) distinguen los trabajos con prefijos y contemplan borradores por destino y guardado conjunto. En esta interfaz se mantiene el contrato de un destino por guardado, con confirmación al cambiar si se perderían ediciones. Sin ejecutar el original, alterar notas reales, migrar datos ni añadir guardado en lote.

Alcance local de Angular 22.3.4 y lógica de presentación. Mantener los identificadores, el orden del corte, las reglas de cálculo, las acciones de cierre y descarte, el bloqueo y la persistencia existentes. Sin cambios en Rust, SQLite, dependencias, distribución o permisos.

| ID | Criterio comprobable y riesgos | Verificación previa |
|---|---|---|
| BON04 | Una actividad por grupo activo. Diferenciar nota directa, promedio simple y ponderado. Anidar exclusivamente sus subactividades activas. Distinguir peso del corte y peso interno, incluso para reparto igual. Omitir retiradas y trabajos históricos en modo directo. Dos subactividades homónimas conservan identificadores y padres distintos. | Proyección pura con orden, pesos, homónimos y retirados. |
| BON05 | Iniciar sin elegir arbitrariamente. Seleccionar por ID y mostrar ruta, tipo y alcance junto a los puntos. Volver a pulsar el destino mantiene el borrador. Cambiar con puntos por guardar solicita confirmación, cancelar conserva los datos. Guardar afecta solo al destino elegido, mantiene pendientes, tope 5 y bonos previos. Impedir guardar si se bloqueó el corte o se retiró el destino. | Controlador con datos ficticios, confirmación simulada, vista previa, guardado y recarga, bloqueo y fallo de escritura. Repetir F02 y BON03. |
| BON06 | Dos paneles como en Actividades. Padres numerados, trabajos con sangría, selección con marca además de color, botones de teclado con nombre accesible y estado. Ruta y ayuda en la edición, tabla de original, puntos y resultado, asignación grupal, descarte y guardado. Nombres largos legibles, desplazamiento y adaptación a ancho reducido. | Contrato de plantilla y estilos, compilación Angular estricta. Validación visual y de teclado en la aplicación a cargo del docente. |

G1 superada. RED sobre los criterios anteriores antes del cambio productivo, luego regresión local, revisión de archivos y matriz.

## G2 · RED

`node.exe --test --test-name-pattern="BON0[4-6]|F02" tests/core.test.mjs tests/controller.test.mjs tests/client.test.mjs` produjo cinco fallos esperados. Faltaban bonusHierarchy, chooseBonus, el control de apertura sin destinos y el editor en la plantilla. Ambos casos F02 permanecieron verdes. G2 superada.

### Verificación complementaria de BON06

Probar además la compilación web aislada con el adaptador simulado de Tauri y un catálogo en memoria. Aceptar si el diálogo permite elegir una hija homónima, refleja la ruta y el resultado, mantiene la edición al cancelar el cambio y no desborda el diálogo a dos anchos. Comprobar también la vista de promedio y de nota directa. Esta prueba automatizada no sustituye la prueba funcional manual del docente en el cliente nativo.

### Delimitación del docente

El docente reitera que realiza las pruebas manuales de interacción. Se limita la verificación del equipo de desarrollo a revisión técnica y automatización en entornos aislados. La precisión del clic, usabilidad y sensación visual en el cliente instalado permanecen pendientes del docente. Aclaración de responsabilidades sin cambio de código ni caso RED adicional.

## G3–G4 · Implementación y revisión

- src/core.mjs proyecta las actividades y sus trabajos activos en el orden del registro, calcula la distribución interna de presentación y localiza la selección por identificador.
- src/bonus-editor.ts, src/bonus-editor.html y src/bonus-editor.css contienen el editor. La columna de actividades usa el tema de SIGNA, con ramas para los trabajos, nombre del padre en la etiqueta accesible, marca de selección, ayuda contextual y ruta. La tabla admite puntos individuales y grupales, muestra el resultado limitado y avisa de valores inválidos. En anchos reducidos el selector pasa encima de la tabla.
- src/app.html y src/main.ts integran selección, confirmación por cambio de destino, previsualización y reintento. El promedio base se obtiene con groupScore sin el bono propio, contando una sola vez la bonificación de cada trabajo. El guardado mantiene el flujo de una actividad por vez. Cerrar el diálogo o pulsar Descartar sigue descartando el borrador.
- tests/core.test.mjs, tests/controller.test.mjs, tests/client.test.mjs y tests/bonus-ui.mjs cubren BON04–06 con datos ficticios. La última prueba genera una página aislada tras compilar. Las capturas, el perfil temporal, la página generada y el ejecutor auxiliar de WebView2 quedan fuera del lote.

## G5–G6 · Evidencia

Se repitió la orden de G2. Pasaron los siete casos seleccionados. Regresión completa de 95 pruebas del cliente y 17 de Rust, sin fallos. TypeScript estricto, Angular, formato, Clippy y compilación Rust pasaron. El proyecto no tiene script de lint de Angular. La primera orden genera la página de pruebas de importación.

Comandos locales, en la raíz y luego en src-tauri.

```powershell
node.exe tests/browser.mjs
node.exe --test tests/excel.test.mjs tests/synthetic.test.mjs tests/desktop.test.mjs tests/core.test.mjs tests/client.test.mjs tests/controller.test.mjs
node.exe node_modules/typescript/bin/tsc --noEmit
node.exe node_modules/@angular/cli/bin/ng.js build
git diff --check
Set-Location src-tauri
cargo.exe fmt --all -- --check
cargo.exe clippy --offline --locked --all-features --all-targets -- -D warnings
cargo.exe test --offline --locked --all-features
cargo.exe build --offline --locked
```

BON06 adicional, después de compilar, con interfaz web local, IPC simulado y WebView2 oculto. Los primeros intentos con Chrome y Edge no dieron un resultado utilizable. La primera espera del auxiliar fue insuficiente. Tras ampliar la espera, la prueba terminó con OK a 1280 × 850 y 760 × 740. Verificó el estado inicial, selección directa, promedio ponderado, elección de Informe bajo Talleres, vista previa 4,60 + 0,50 limitada a 5,00, cancelación del cambio y ancho de botones y diálogo. El éxito de la página se indica mediante data-result="OK" en el cuerpo.

```powershell
node.exe tests/bonus-ui.mjs
$env:WEBVIEW2_USER_DATA_FOLDER=(Join-Path (Resolve-Path ../work/uiqa20).Path "profileb")
$env:CARGO_TARGET_DIR=(Join-Path (Resolve-Path ../work/uiqa20).Path "target")
cargo.exe run --offline --manifest-path ../work/uiqa20/Cargo.toml
```

Revisión local de diferencias y de los doce archivos del lote con scripts/review.mjs. Sin cambios sobre los datos del docente, publicación ni transferencia. Pendientes del docente la valoración manual de la interfaz, teclado y experiencia en el cliente nativo. Sin certificación de otras plataformas.
