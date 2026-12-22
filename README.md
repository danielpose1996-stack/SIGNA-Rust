# SIGNA-Rust

Cliente de escritorio en desarrollo para gestión académica local. **Esta revisión no está aprobada para datos reales ni para distribución.** Se trabaja sobre un proyecto independiente del SIGNA original. El catálogo nuevo no migra automáticamente archivos históricos.

## Mapa de trabajo

- [SDD maestro](docs/sdd/MASTER_SDD.md), [línea base](docs/sdd/BASELINE_REQUISITOS.md) y [trazabilidad](docs/sdd/TRACEABILITY.md).
- [Importación UNIPAZ](docs/sdd/changes/SIGNA-CHG-0005.md), [Tauri](docs/sdd/changes/SIGNA-CHG-0006.md), [paridad y persistencia](docs/sdd/changes/SIGNA-CHG-0007.md).
- [Guía de instalación y pruebas](docs/sdd/ENTREGA.md) y [evidencia local](docs/sdd/EVIDENCIA.md).

## Desarrollo

Usar Node 24.22.3 con npm, PowerShell 7 para el adaptador XML de pruebas y una cadena estable de Rust. Windows necesita las herramientas de C++ de MSVC, SDK de Windows y WebView2. En Mac instalar herramientas de Xcode. No se requiere un servidor de base de datos.

```sh
npm install
npm test
npm run typecheck
npm run build
cargo test --manifest-path src-tauri/Cargo.toml --all-features
npm run tauri -- dev
```

Primera resolución pendiente en un equipo con acceso a registros. Revisar y versionar package-lock.json y Cargo.lock una vez generados y reproducidos. Pasar a npm ci y Cargo --locked al disponer de los dos archivos. La comprobación de tipos, el build y las pruebas del cliente nativo son obligatorios antes de integrar.

## Revisión pública

Seguir AGENTS.md. Usar solo datos ficticios. Tras seleccionar rutas concretas con Git, ejecutar `node scripts/review.mjs`, `git diff --cached --check` y revisar el diff y las imágenes. El filtro es auxiliar y no sustituye la inspección. Mostrar el inventario al responsable antes de subir. La automatización solo compila y prueba. Los commits no publican versiones.
