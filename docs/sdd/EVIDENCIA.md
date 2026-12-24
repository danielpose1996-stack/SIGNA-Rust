# Evidencia de revisión local · 22 de diciembre de 2026

**Estado global parcial. Sin compilación nativa ni publicación.** Revisión de referencia en GitHub para SIGNA-Rust, rama main y commit inicial ef8b97c2d5c2fcfa37a3b9146c5090a720a4e113. El conector permitió consultar el repositorio y el cambio inicial de README.md. La carpeta local preparada carece de historial remoto. Al integrar, partir del main actualizado, comparar el README y aplicar solo el lote revisado. No sustituir el historial del remoto.

## Comandos y evidencia

- `node tests/browser.mjs` en el lote 01 ejecutaba las 4 pruebas de tests/excel.test.mjs y genera una página temporal de prueba ignorada por Git con un archivo OOXML sintético en memoria.
- `node --test tests/synthetic.test.mjs tests/desktop.test.mjs tests/core.test.mjs tests/client.test.mjs tests/controller.test.mjs` cubre importación sintética, actualización simulada, contratos de configuración, lógica de notas, asistencia, SQLite y controlador aislado. Ejecutar después del comando anterior. El adaptador XML usa .NET con PowerShell. La página del navegador no se validó en un WebView real.
- `node --experimental-transform-types --check src/main.ts` y el mismo comando sobre src/models.ts comprueban sintaxis. No equivalen a compilación Angular. El controlador de pruebas simula IPC, confirmación, señales y arranque. No se ha montado visualmente la aplicación.
- `npm run build` y `cargo test --manifest-path src-tauri/Cargo.toml` no pudieron iniciar por falta de ejecutables. Sin acceso DNS desde la terminal a GitHub, npm y crates.io. No se resolvieron dependencias ni se generaron lockfiles. Pendientes typecheck, validación de plantillas, formato, Clippy, pruebas Rust, integración, empaquetado y validación nativa en toda la matriz. Sin pruebas reales de instalación, firma, actualización, reversión o conservación.
- Ninguna clave creada, secreto configurado, versión publicada, commit enviado ni operación sobre datos reales. Original consultado solo mediante revisión estática. La muestra privada sirvió solo para caracterizar estructura y campos. No forma parte de los tests ni del lote.

## Cobertura de producto y pendientes

| Observación | Código preparado | Por verificar o completar |
|---|---|---|
| 1–3 | Inicio, estadísticas, semestres, materias, búsqueda y copia de parámetros en memoria. | UX, validación completa de campos y todos los escenarios de borrado y copia. |
| 4 | Alta, edición, búsqueda, lista pegada, preview de XLSX UNIPAZ y eliminación por identidad. | Importación nativa, todas las variantes del original, mapeo manual, otras hojas, documentos numéricos con formato especial y otros tipos de libro. |
| 5–9 | Cortes, bloqueo, grupos y trabajos, ponderación, notas, pegado, reemplazo, borrador de puntos y consolidación. | Validar el guardado de configuraciones incompletas, transiciones entre nota directa y trabajos, precisión decimal frente a C#, paridad del núcleo Rust y portapapeles nativo. Los cálculos provisionales usan números de punto flotante. |
| 10–11 | Semanas, estados, detalle por alumno, porcentajes, puntajes y faltas por corte. | Resumen general agregado, límites de semanas, cambios de estado y recuperación nativos. |
| 12 | Plantillas imprimibles simple, detallada, consolidada e individual. | La ruta actual invoca el diálogo del sistema. Falta probar exportación a PDF, paginación, contenido y salida sin impresora PDF. |
| 13 y limpieza | Código de copias locales, temporizador del cliente, rotación, limpieza, control de revisión y restauración de bases nuevas. | Ensayos Rust de disco y concurrencia. Falta completar recuperación de temporizadores tras suspensión y cierre, permisos, colisiones y migración histórica AULABK01/02. La implementación actual rechaza estos dos formatos. No usarla para migrar datos. |
| 14 | Preferencias, escala de color, configuración del canal y flujo de consulta a petición. | Persistencia tras reinicio, contraste, instaladores y actualización real. |
| 15–16 | Separación del perfil, datos locales, alcance exclusivo Windows 11 y Mac. | Ninguna certificación de plataforma, rendimiento, escalabilidad, accesibilidad, control de acceso ni cifrado de base de datos. |

Las pruebas declarativas sobre texto de archivos solo comprueban presencia y vinculación de contratos. Las pruebas de SQLite ejecutan el SQL de esquema y guardado con node:sqlite en memoria. Las restricciones relacionales dentro del catálogo JSON corresponden a la validación de Rust, que no se ejecutó. No extrapolar de una prueba de módulo a todo el requisito.

## Resultado histórico del lote 01

26 pruebas de Node aprobadas en dos ejecuciones de 4 y 22, cero fallos. Sintaxis de los dos archivos TypeScript comprobada. El inventario del índice se revisa con node scripts/review.mjs y git diff --cached --check. Véase el registro SIGNA-CHG-0008 para la revisión de contenido previa a la subida.

## Segunda revisión, solo en el equipo

La sección de 26 pruebas corresponde al lote 01. En la revisión posterior se ejecutaron desde SIGNA-Rust los comandos siguientes con Node 24.22.3 y PowerShell 7.

- node tests/browser.mjs generó la muestra independiente en tests/browser.local.html, que se excluye de Git.
- node --test tests/*.test.mjs ejecutó 43 pruebas, 43 aprobadas y cero fallidas. Incluye la ejecución simulada del script de demostración, un adaptador XML de .NET, SQLite en memoria, un controlador con IPC simulado y contratos estáticos.
- node --experimental-transform-types --check src/main.ts y el mismo comando para src/models.ts validaron sintaxis. El marcador de tipos y el compilador de plantillas de Angular requieren las dependencias del proyecto.
- No se encontró npm.cmd, cargo ni rustfmt en la terminal local. Quedan pendientes npm.cmd run typecheck, npm.cmd run build, npm.cmd run tauri -- dev y los controles Rust de AGENTS.md. No se ejecutaron pruebas en servicios remotos en esta fase. No extrapolar el resultado del lote 01 a estos cambios.
- El navegador integrado rechazó el protocolo file. La apertura visual real queda pendiente. La vista de prueba no almacena datos ni equivale a la aplicación. El cliente requiere pruebas nativas adicionales en Windows 11 y macOS.
