<img src="src-tauri/icons/128x128.png" alt="Emblema de SIGNA" width="80">

# SIGNA-Rust

## [Descargar SIGNA para Windows y Mac](https://github.com/danielpose1996-stack/SIGNA-Rust/releases)

**Sistema Integral de Gestión de Notas y Asistencias** para docentes. Gestiona tus materias, notas y asistencias desde tu equipo.

**Versión preliminar [v0.1.1-preview.1](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/tag/v0.1.1-preview.1)** · Usa datos ficticios. Los instaladores aún no cuentan con firma de editor ni notarización. Windows o macOS pueden bloquearlos.

Elige tu equipo en la tabla para descargar directamente el instalador. También puedes abrir [Releases](https://github.com/danielpose1996-stack/SIGNA-Rust/releases) y desplegar **Assets** debajo de la versión.

| Tu equipo | Descarga directa |
|---|---|
| Windows 11 con procesador Intel o AMD | [Descargar para Windows x64 (.exe)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.1-preview.1/SIGNA-windows-x64.exe) |
| Windows 11 con procesador ARM | [Descargar para Windows ARM64 (.exe)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.1-preview.1/SIGNA-windows-arm64.exe) |
| Mac con chip de Apple (serie M) | [Descargar para Mac Apple Silicon (.dmg)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.1-preview.1/SIGNA-macos-arm64.dmg) |
| Mac con procesador Intel | [Descargar para Mac Intel (.dmg)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.1-preview.1/SIGNA-macos-x64.dmg) |

[Requisitos e instalación](docs/sdd/ENTREGA.md) · [Sumas de verificación SHA-256](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.1-preview.1/SHA256SUMS.txt) · [Compatibilidad por equipo](docs/sdd/COMPATIBILIDAD_RELEASES.md)

## Instalación y actualizaciones

Si usas la preliminar 0.1.0, respalda el catálogo, cierra SIGNA e instala manualmente la versión 0.1.1 una vez. No necesitas Node ni Rust para usar el instalador.

Después, selecciona **Buscar actualizaciones** en el menú lateral. SIGNA requiere internet y una versión estable superior a 0.1.1 con paquetes firmados. Hasta que se publique la primera estable, el canal puede aparecer como no disponible. SIGNA pedirá confirmación antes de instalar.

<details>
<summary>Cómo verificar el archivo descargado</summary>

Compara el resultado con la fila de tu archivo en `SHA256SUMS.txt`. Sustituye el nombre de ejemplo por el del archivo que descargaste.

- En PowerShell usa `Get-FileHash -Algorithm SHA256 .\SIGNA-windows-x64.exe`.
- En macOS usa `shasum -a 256 SIGNA-macos-arm64.dmg`.

La suma comprueba la integridad de la descarga. La identidad del editor requiere una firma de distribución.

</details>

## Primer recorrido con datos ficticios

1. En **Mis Materias**, crea un semestre y una materia. Ábrela y agrega una lista de prueba o revisa la vista previa de la importación de Excel.
2. Configura los cortes y las actividades. Registra notas y asistencias, consulta el consolidado y revisa las alertas. Los reportes se preparan para impresión.
3. En **Docente**, selecciona Birrete, Lectura, Escudo o Verificado y guarda la apariencia. Cancelar conserva el perfil anterior. El emblema de la aplicación permanece fijo.
4. En **Respaldos**, selecciona una carpeta privada. Los nuevos archivos de respaldo locales no están cifrados. No guardes listas, copias, bases de datos, reportes ni credenciales dentro del repositorio.


**Esta revisión no está aprobada para datos reales ni para distribución.** Se trabaja sobre un proyecto independiente del SIGNA original. El catálogo nuevo no migra automáticamente archivos históricos.

## Mapa de trabajo

- [SDD maestro](docs/sdd/MASTER_SDD.md), [línea base](docs/sdd/BASELINE_REQUISITOS.md) y [trazabilidad](docs/sdd/TRACEABILITY.md).
- [Importación UNIPAZ](docs/sdd/changes/SIGNA-CHG-0005.md), [Tauri](docs/sdd/changes/SIGNA-CHG-0006.md), [paridad y persistencia](docs/sdd/changes/SIGNA-CHG-0007.md).
- [Guía de instalación y pruebas](docs/sdd/ENTREGA.md) y [evidencia local](docs/sdd/EVIDENCIA.md).

## Desarrollo

Angular presenta las materias, los cortes y los reportes. Rust valida y guarda el catálogo en SQLite local. Tauri integra la ventana y el empaquetado de escritorio. La [entrega 0027](docs/sdd/changes/SIGNA-CHG-0027.md) incluye la clave pública de verificación de actualizaciones. Consulta el [procedimiento de firma y publicación](docs/sdd/ENTREGA.md).

### Revisión local en Windows

Con los requisitos y dependencias instalados, abre **Iniciar-SIGNA.cmd** con doble clic. También puedes abrirlo desde cualquier carpeta de PowerShell con un solo comando. Sustituye la ruta de ejemplo por la de tu copia y conserva el comando para tus pruebas.

```powershell
& "D:\Proyectos\SIGNA-Rust\Iniciar-SIGNA.cmd"
```

El iniciador se sitúa en la carpeta del proyecto y ejecuta `npm.cmd run tauri -- dev`. Mantén la consola abierta durante la prueba. La primera compilación necesita acceso a crates.io. Si falla, el mensaje queda visible. Para detenerlo usa Ctrl+C.

Desde PowerShell 7, dentro de la carpeta SIGNA-Rust, ejecutar `node tests/browser.mjs` y abrir `tests/browser.local.html`. Esta vista utiliza solo una lista ficticia y la lógica de notas e importación, sin guardar registros. La batería local sin npm se ejecuta con `node --test tests/*.test.mjs` después de generar la vista.

Para abrir el cliente completo, comprobar primero `node --version`, `npm.cmd --version` y `cargo --version`. Si faltan dependencias, `npm.cmd ci --no-audit --no-fund` puede necesitar acceso a los registros de paquetes. Con el entorno listo ejecutar `npm.cmd run tauri -- dev`. Tauri inicia Angular en 127.0.0.1:4200. Usar Ctrl+C para parar. La primera construcción de Rust también puede requerir descargas. Evitar datos reales. El arranque local de escritorio sigue sin certificar.

Usar Node 24.22.3 con npm, PowerShell 7 para el adaptador XML de pruebas y una cadena estable de Rust. Windows necesita las herramientas de C++ de MSVC, SDK de Windows y WebView2. En Mac instalar herramientas de Xcode. No se requiere un servidor de base de datos.

```sh
npm ci
npm test
npm run typecheck
npm run build
cargo test --manifest-path src-tauri/Cargo.toml --locked --all-features
npm run tauri -- dev
```

Los archivos de bloqueo se incluyen para reproducir las dependencias. Usa Node 24 compatible con el rango de package.json. El equipo de desarrollo del cambio 0022 ejecutó las pruebas con Node 26 fuera de ese rango. La verificación de integración usa Node 24.

## Cómo seguir los cambios

Cada fila de la [matriz](docs/sdd/TRACEABILITY.md) conduce a un registro de requisitos, pruebas previas, implementación, resultados y pendientes. El [cambio 0022](docs/sdd/changes/SIGNA-CHG-0022.md) documenta el emblema, los avatares, la selección de archivos y la entrega. Las pruebas de cliente están en [tests](tests) y las de contrato y almacenamiento en [src-tauri/tests](src-tauri/tests).

- `npm run icons` reconstruye los derivados de escritorio a partir del PNG maestro saneado de 1024 px. Los cuatro avatares locales ya vienen separados.
- `npm test` comprueba, entre otros contratos, capas de ICO e ICNS, perfiles, datos sintéticos y filtros de publicación.
- `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check` comprueba formato. Ejecuta también `cargo clippy --manifest-path src-tauri/Cargo.toml --locked --all-targets --all-features -- -D warnings`.
- La [guía de entrega](docs/sdd/ENTREGA.md) separa las compilaciones de prueba de la firma y publicación de una versión. La verificación manual no publica paquetes.

## Revisión pública

Seguir AGENTS.md. Usar solo datos ficticios. Tras seleccionar rutas concretas con Git, ejecutar `node scripts/review.mjs`, `git diff --cached --check` y revisar el diff y las imágenes. El filtro es auxiliar y no sustituye la inspección. Mostrar el inventario al responsable antes de subir. Los commits ordinarios no publican versiones. La entrega preliminar autorizada se aísla del canal estable.

## Licencia

SIGNA-Rust es software de código abierto bajo la licencia [MIT](LICENSE). Conserva el aviso de derechos de autor y el texto de la licencia al redistribuirlo. Las dependencias conservan sus licencias respectivas. Consulta el [registro de licencia](docs/sdd/changes/SIGNA-CHG-0023.md).
