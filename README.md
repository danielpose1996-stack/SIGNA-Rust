<div align="center">

<img src="src-tauri/icons/512x512.png" width="144" alt="Logotipo de SIGNA">

<h1>SIGNA Rust</h1>

<strong>Sistema Integral de Gestión de Notas y Asistencias</strong>

Aplicación de escritorio para docentes universitarios.<br>
Organiza tus materias, califica por cortes y acompaña el progreso de tus estudiantes.

[![Versión 0.1.3](https://img.shields.io/badge/versi%C3%B3n-0.1.3-0D9488?style=flat-square)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/latest)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-164E63?style=flat-square)](LICENSE)
![Windows 11](https://img.shields.io/badge/Windows-11-2563EB?style=flat-square)
![macOS](https://img.shields.io/badge/macOS-Intel%20%7C%20Apple%20Silicon-334155?style=flat-square)
![Datos locales](https://img.shields.io/badge/datos-locales-0F766E?style=flat-square)

[![Descargar SIGNA](https://img.shields.io/badge/Descargar_SIGNA-Windows_y_macOS-0F766E?style=for-the-badge)](#descargar-signa)

[Descargas](#descargar-signa) · [Funcionalidades](#funcionalidades) · [Instalación y actualización](#instalar-o-actualizar) · [Tecnologías](#tecnologías) · [Documentación](#documentación-del-proyecto) · [Licencia](#licencia)

</div>

---

## Descargar SIGNA

**[0.1.3 · Versión ligera](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/tag/v0.1.3)** · Prueba con datos ficticios. Los instaladores carecen de certificado de editor y notarización. Windows o macOS pueden mostrar una advertencia o bloquear la instalación.

| Tu equipo | Descarga directa | Tamaño |
|---|---|---|
| Windows 11 · Intel o AMD | [**Descargar Windows x64** (.exe)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.3/windows-x86_64.exe) | 3,75 MB |
| Windows 11 · procesador ARM | [**Descargar Windows ARM64** (.exe)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.3/windows-aarch64.exe) | 3,40 MB |
| Mac · chip de Apple (serie M) | [**Descargar Mac Apple Silicon** (.dmg)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.3/SIGNA-macos-arm64.dmg) | 7,39 MB |
| Mac · procesador Intel | [**Descargar Mac Intel** (.dmg)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.3/SIGNA-macos-x64.dmg) | 7,52 MB |

**¿Cuál elijo?** En Windows abre **Configuración → Sistema → Información → Tipo de sistema**. En Mac abre el **menú Apple → Acerca de esta Mac** y revisa el chip o procesador.

**Requisitos mínimos previstos** · Windows 11 25H2 para Home o Pro, 24H2 para Enterprise o Education, o macOS 15. El instalador ligero usa WebView2 de Windows. Si falta, necesita internet para descargarlo. Tras la instalación, las tareas académicas y los respaldos funcionan sin conexión. Consulta la [compatibilidad por equipo](docs/sdd/COMPATIBILIDAD_RELEASES.md) y la [guía de instalación](docs/sdd/ENTREGA.md).

[Sumas de verificación SHA-256](https://github.com/danielpose1996-stack/SIGNA-Rust/releases/download/v0.1.3/SHA256SUMS.txt) · [Todas las versiones y archivos (Assets)](https://github.com/danielpose1996-stack/SIGNA-Rust/releases)

**Nuevo en 0.1.3 · Limpiar retirados.** En Notas o Asistencias abre **Corte → Limpiar retirados**. Revisa las actividades, subactividades y semanas que ya no necesitas. Antes de confirmar verás cuántas notas, bonificaciones y asistencias se eliminarán. Los elementos activos y los respaldos existentes se conservan. La eliminación es definitiva.

## Instalar o actualizar

- **Primera instalación.** Abre el archivo `.exe` en Windows. En Mac, abre el `.dmg` y arrastra SIGNA a Aplicaciones. No necesitas instalar Node ni Rust.
- **Si ya tienes 0.1.1 o 0.1.2**, crea un respaldo. Con internet, selecciona **Buscar actualizaciones** en el menú lateral y confirma la instalación de 0.1.3 sin desinstalar SIGNA. La aplicación verifica la firma de Tauri antes de instalar.
- **Si tienes 0.1.0**, crea un respaldo, cierra SIGNA e instala la versión de la tabla una vez para habilitar el actualizador.

<details>
<summary>Cómo verificar el archivo descargado</summary>

Compara el resultado con la fila de tu archivo en `SHA256SUMS.txt`. Sustituye el nombre de ejemplo por el del archivo que descargaste.

- En PowerShell usa `Get-FileHash -Algorithm SHA256 .\windows-x86_64.exe`.
- En macOS usa `shasum -a 256 SIGNA-macos-arm64.dmg`.

La suma comprueba la integridad de la descarga. La identidad del editor requiere una firma de distribución.

</details>

## Funcionalidades

| En tu trabajo docente | En SIGNA |
|---|---|
| Preparar un curso | Crea semestres y materias. Agrega estudiantes o importa una lista de Excel y revisa la vista previa. |
| Calificar por cortes | Define el peso de las actividades, distribúyelo entre subactividades y consulta la nota original junto con sus bonificaciones. |
| Pasar lista | Registra presentes, ausencias, justificaciones y tardanzas por semana. Si calificas la asistencia, puedes darle un porcentaje del corte. |
| Identificar a quién apoyar | Consulta la nota consolidada, la mínima necesaria y las alertas tempranas. Los cortes sin evaluar no se cuentan como ceros para las alertas. |
| Entregar resultados | Prepara reportes de notas y asistencia para imprimir o guardar en PDF. |
| Conservar tu trabajo | Elige una carpeta privada en **Respaldos**. SIGNA conserva las cinco copias automáticas más recientes y mantiene las manuales por separado. |

### Primeros pasos

Abre **Mis Materias**, crea un semestre y una materia de prueba. En **Notas y Asistencias**, configura el primer corte y registra una nota. Vuelve a **Inicio** para ver el promedio del grupo.

### Tus datos, en tu equipo

Las tareas académicas no requieren una cuenta en la nube. Las copias nuevas se guardan sin cifrar. Protege la carpeta de respaldos y evita compartir listas o reportes en GitHub. SIGNA-Rust es un proyecto independiente y no importa automáticamente el catálogo del SIGNA original.

## Tecnologías

![Rust](https://img.shields.io/badge/Rust-backend-CE422B?style=flat-square&logo=rust)
![Tauri](https://img.shields.io/badge/Tauri-escritorio-0F766E?style=flat-square&logo=tauri)
![Angular](https://img.shields.io/badge/Angular-interfaz-DD0031?style=flat-square&logo=angular)
![SQLite](https://img.shields.io/badge/SQLite-persistencia-003B57?style=flat-square&logo=sqlite)

| Tecnología | Función |
|---|---|
| **Rust** | Reglas académicas, validación y operaciones de datos. |
| **Angular** | Interfaz de materias, calificaciones, asistencias y reportes. |
| **Tauri** | Cliente de escritorio, instaladores y actualización firmada. |
| **SQLite** | Catálogo y almacenamiento local, sin un servidor de base de datos. |

## Documentación del proyecto

- [SDD maestro](docs/sdd/MASTER_SDD.md), [línea base](docs/sdd/BASELINE_REQUISITOS.md) y [trazabilidad](docs/sdd/TRACEABILITY.md).
- [Importación UNIPAZ](docs/sdd/changes/SIGNA-CHG-0005.md), [Tauri](docs/sdd/changes/SIGNA-CHG-0006.md), [paridad y persistencia](docs/sdd/changes/SIGNA-CHG-0007.md).
- [Guía de instalación y pruebas](docs/sdd/ENTREGA.md) y [evidencia local](docs/sdd/EVIDENCIA.md).

## Desarrollo

El proceso de ingeniería sigue **SDD → TDD → implementación → validación**. La [entrega 0027](docs/sdd/changes/SIGNA-CHG-0027.md) incluye la clave pública de verificación de actualizaciones. Consulta el [procedimiento de firma y publicación](docs/sdd/ENTREGA.md).

<details>
<summary><strong>Ejecutar y probar el proyecto en local</strong></summary>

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

</details>

## Cómo seguir los cambios

Cada fila de la [matriz](docs/sdd/TRACEABILITY.md) conduce a un registro de requisitos, pruebas previas, implementación, resultados y pendientes. El [cambio 0022](docs/sdd/changes/SIGNA-CHG-0022.md) documenta el emblema, los avatares, la selección de archivos y la entrega. Las pruebas de cliente están en [tests](tests) y las de contrato y almacenamiento en [src-tauri/tests](src-tauri/tests).

- `npm run icons` reconstruye los derivados de escritorio a partir del PNG maestro saneado de 1024 px. Los cuatro avatares locales ya vienen separados.
- `npm test` comprueba, entre otros contratos, capas de ICO e ICNS, perfiles, datos sintéticos y filtros de publicación.
- `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check` comprueba formato. Ejecuta también `cargo clippy --manifest-path src-tauri/Cargo.toml --locked --all-targets --all-features -- -D warnings`.
- La [guía de entrega](docs/sdd/ENTREGA.md) separa las compilaciones de prueba de la firma y publicación de una versión. La verificación manual no publica paquetes.

<details>
<summary><strong>Controles antes de contribuir o publicar</strong></summary>

### Revisión pública

Seguir AGENTS.md. Usar solo datos ficticios. Tras seleccionar rutas concretas con Git, ejecutar `node scripts/review.mjs`, `git diff --cached --check` y revisar el diff y las imágenes. El filtro es auxiliar y no sustituye la inspección. Mostrar el inventario al responsable antes de subir. Los commits ordinarios no publican versiones. La entrega preliminar autorizada se aísla del canal estable.

</details>

---

## Licencia

SIGNA-Rust es software de código abierto bajo la licencia [MIT](LICENSE). Conserva el aviso de derechos de autor y el texto de la licencia al redistribuirlo. Las dependencias conservan sus licencias respectivas. Consulta el [registro de licencia](docs/sdd/changes/SIGNA-CHG-0023.md).
