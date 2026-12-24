# SIGNA-CHG-0013 · Arranque desde cualquier carpeta

22/12/2026. RF-011, RNF-003 y LOC01. El usuario encontró ENOENT desde System32 y pide corregirlo, abrir SIGNA y comprobarlo. En la copia de SIGNA-Rust se confirmó el destino por el origen local. El manifiesto está en la raíz del cliente. Tauri inicia ng serve y luego cargo run. No se cambia el cliente distribuido, su perfil, sus dependencias ni el repositorio original.

## Criterios y pruebas previas

- LOC04. Un iniciador privado de Windows en la raíz del cliente entra en su propia carpeta, incluso con espacios y desde otra ubicación. Prueba local con npm.cmd de ensayo en carpeta temporal, sin descargar paquetes. Verificar directorio, argumentos, retorno del error y que no se ejecuta npm si falta package.json. Evitar cambios permanentes del PATH, instalaciones silenciosas y privilegios elevados.
- LOC05. Ejecutar en local, comprobar la compilación de Angular, la ventana nativa y la lectura inicial del catálogo sin tocar datos reales. Si las dependencias no están disponibles, registrar el bloqueo y diferenciar expresamente una comprobación visual de Angular con IPC simulado en memoria. No cambiar la compilación entregable para el ensayo. Verificar interfaz con un semestre ficticio si es viable.
- Regresión con pruebas Node, tipos, build y controles Rust disponibles. Comprobar que archivos privados quedan fuera de Git. Sin publicación, claves, cambios del sistema ni uso de la base del original.

G1 definida. Un fallo de DNS es una limitación del entorno y no el RED del iniciador.
G2. node.exe --test tests/start.local.mjs falló en LOC04 por ausencia del iniciador. La prueba de caracterización con npm.cmd run tauri -- dev desde la raíz compiló Angular y se detuvo al intentar resolver index.crates.io.
## LOC06 · Ampliación para futuras pruebas

Petición de un único comando estable para el equipo. Conservar la misma entrada Iniciar-SIGNA.cmd junto a package.json, invocable con doble clic o desde PowerShell por ruta, documentarla y cubrirla en las pruebas habituales. El lanzador tendrá ruta relativa, nunca instalará dependencias por su cuenta, conservará el código de salida y permitirá leer los errores. Aceptar en la revisión de código únicamente ese nombre adicional, validar su contenido igual que las otras fuentes y rechazar el resto de .cmd. No crear alias globales ni cambiar el perfil. El proyecto puede moverse si se actualiza la ruta del comando.

LOC04 pasó en la prueba privada con npm simulado tras situar el directorio de ensayo en dist para evitar la redirección de la ruta temporal de Windows. Para la versión estable, repetir el ensayo en Windows y verificar la documentación y las restricciones del filtro en todas las plataformas. No incluir rutas personales ni datos en el repositorio. G1 revisada.

G2 de la ampliación. `node.exe --test --test-name-pattern=LOC0[46] tests/client.test.mjs` mostró dos fallos esperados. El filtro rechazaba la ruta y faltaba el iniciador estándar.

## Resultado y cierre parcial

- LOC04 y LOC06 en verde en Windows. El iniciador usa pushd, llama a npm.cmd con los argumentos del proyecto, vuelve a la ruta anterior y conserva el código de error. Se retiró el prototipo privado. Se incluyeron la guía y las pruebas en README.md y tests/client.test.mjs y se ajustó scripts/review.mjs para el nombre exacto del iniciador. Sin cambio del perfil ni de dependencias.
- Desde System32, con la ruta absoluta del iniciador en $launcher, se ejecutó `'' | & $launcher`. Tauri 2.13.1 encontró el proyecto, compiló Angular y llegó a cargo run. Sin ENOENT. Falló la resolución DNS de index.crates.io al solicitar chrono. La limpieza de procesos de Tauri también informó acceso CIM denegado. Se revirtieron las dos normalizaciones automáticas de Cargo.toml para mantener las versiones sin cambios.
- Con Node 26.15.1, fuera del rango declarado por el proyecto, `node.exe --test tests/excel.test.mjs tests/synthetic.test.mjs tests/desktop.test.mjs tests/core.test.mjs tests/client.test.mjs tests/controller.test.mjs` pasó 45/45. `node.exe node_modules/typescript/bin/tsc --noEmit` y `node.exe node_modules/@angular/cli/bin/ng.js build` terminaron con código 0. Los procesos envolventes de npm sin respuesta final se interrumpieron. Se reportan los resultados de los comandos directos.
- LOC05 pendiente. Desde src-tauri, `cargo fmt --all -- --check` detectó diferencias previas de formato. Sin caché de chrono, `cargo clippy --all-targets --all-features -- -D warnings`, `cargo test --all-features` y `cargo build` no pudieron continuar en modo offline. El servidor de ensayo local no resultó accesible y el navegador bloqueó la apertura del HTML de prueba. No se verificaron ventana, IPC, interacción visual ni SQLite. Se cerró el servidor de ensayo.
- Pendiente repetir el mismo iniciador desde una consola con acceso al registro de Rust. Sin publicación ni cambios del SIGNA original. Archivos de la iteración en la matriz y en este registro. El HTML de ensayo queda ignorado en Git.
